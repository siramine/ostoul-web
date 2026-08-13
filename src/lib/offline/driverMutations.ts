import { ApiError, api } from '../api/client';
import { enqueueDriverMutation, newIdempotencyKey } from './queue';

export type MutationOutcome<T> =
  | { queued: false; result: T }
  | { queued: true; idempotencyKey: string };

function isLikelyNetworkError(err: unknown): boolean {
  if (err instanceof TypeError) return true;
  if (err instanceof ApiError && (err.status === 0 || err.status >= 500)) return true;
  if (err instanceof Error && /failed to fetch|network|offline/i.test(err.message)) return true;
  return false;
}

export function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

/** Driver job status: online with Idempotency-Key, or enqueue when offline/network fail. */
export async function setJobStatusQueued(
  id: string,
  status: string,
  reason?: string,
): Promise<MutationOutcome<Record<string, unknown>>> {
  const idempotencyKey = newIdempotencyKey();
  const body = { status, reason };
  const path = `/jobs/${id}/status`;

  if (isBrowserOffline()) {
    await enqueueDriverMutation({
      kind: 'job_status',
      path,
      body,
      idempotencyKey,
    });
    return { queued: true, idempotencyKey };
  }

  try {
    const result = await api.setJobStatus(id, status, reason, idempotencyKey);
    return { queued: false, result };
  } catch (err) {
    if (isLikelyNetworkError(err) || isBrowserOffline()) {
      await enqueueDriverMutation({
        kind: 'job_status',
        path,
        body,
        idempotencyKey,
      });
      return { queued: true, idempotencyKey };
    }
    throw err;
  }
}

/** Driver DVIR submit: online with Idempotency-Key, or enqueue when offline/network fail. */
export async function submitDVIRQueued(
  body: Record<string, unknown>,
): Promise<MutationOutcome<Record<string, unknown>>> {
  const idempotencyKey = newIdempotencyKey();
  const path = '/dvir';

  if (isBrowserOffline()) {
    await enqueueDriverMutation({
      kind: 'dvir',
      path,
      body,
      idempotencyKey,
    });
    return { queued: true, idempotencyKey };
  }

  try {
    const result = await api.submitDVIR(body, idempotencyKey);
    return { queued: false, result };
  } catch (err) {
    if (isLikelyNetworkError(err) || isBrowserOffline()) {
      await enqueueDriverMutation({
        kind: 'dvir',
        path,
        body,
        idempotencyKey,
      });
      return { queued: true, idempotencyKey };
    }
    throw err;
  }
}
