import { ApiError, apiBase, getTenantId, getToken } from '../api/client';
import {
  listPendingDriverMutations,
  removeDriverMutation,
  updateDriverMutation,
  type QueuedDriverMutation,
} from './queue';

const REQUESTED_WITH = 'OstoulWeb';

export type FlushResult = {
  synced: number;
  failed: number;
  remaining: number;
};

let flushInFlight: Promise<FlushResult> | null = null;

function isIdempotencyConflict(err: unknown): boolean {
  return err instanceof ApiError && err.status === 409 && err.code === 'idempotency_conflict';
}

async function replayMutation(item: QueuedDriverMutation): Promise<void> {
  const headers = new Headers({
    'Content-Type': 'application/json',
    'X-Ostoul-Requested-With': REQUESTED_WITH,
    'Idempotency-Key': item.idempotencyKey,
  });
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const tenant = getTenantId();
  if (tenant) headers.set('X-Org-Id', tenant);

  const res = await fetch(`${apiBase()}${item.path}`, {
    method: item.method,
    headers,
    credentials: 'include',
    body: JSON.stringify(item.body ?? {}),
  });
  if (res.status === 204) return;
  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!res.ok) {
    const errObj = body as { error?: { message?: string; code?: string } } | null;
    throw new ApiError(
      res.status,
      errObj?.error?.message || res.statusText || 'request failed',
      errObj?.error?.code,
    );
  }
}

/** Flush pending Driver mutations. Idempotency 409 counts as synced. */
export async function flushDriverMutationQueue(): Promise<FlushResult> {
  if (flushInFlight) return flushInFlight;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { synced: 0, failed: 0, remaining: await listPendingDriverMutations().then((x) => x.length) };
  }
  flushInFlight = (async () => {
    let synced = 0;
    let failed = 0;
    const pending = await listPendingDriverMutations();
    for (const item of pending) {
      await updateDriverMutation(item.id, { status: 'syncing', lastError: undefined });
      try {
        await replayMutation(item);
        await removeDriverMutation(item.id);
        synced += 1;
      } catch (err) {
        if (isIdempotencyConflict(err)) {
          await removeDriverMutation(item.id);
          synced += 1;
          continue;
        }
        const msg = err instanceof Error ? err.message : 'sync failed';
        // Network / 5xx: keep pending for retry. Business 4xx: fail (server wins).
        const status = err instanceof ApiError ? err.status : 0;
        if (!status || status >= 500 || status === 0) {
          await updateDriverMutation(item.id, { status: 'pending', lastError: msg });
        } else {
          await updateDriverMutation(item.id, { status: 'failed', lastError: msg });
          failed += 1;
          // Drop failed after marking so queue does not retry forever on hard conflicts.
          await removeDriverMutation(item.id);
        }
      }
    }
    const remaining = (await listPendingDriverMutations()).length;
    return { synced, failed, remaining };
  })();
  try {
    return await flushInFlight;
  } finally {
    flushInFlight = null;
  }
}
