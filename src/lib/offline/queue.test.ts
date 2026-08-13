import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client');
  return {
    ...actual,
    apiBase: () => '/api/v1',
    getToken: () => 'tok',
    getTenantId: () => 'org_a',
  };
});

import {
  enqueueDriverMutation,
  listPendingDriverMutations,
  newIdempotencyKey,
  removeDriverMutation,
} from './queue';
import { flushDriverMutationQueue } from './flush';

class MemoryIDBRequest<T> {
  result!: T;
  error: DOMException | null = null;
  onsuccess: ((ev: Event) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  succeed(value: T) {
    this.result = value;
    queueMicrotask(() => this.onsuccess?.(new Event('success')));
  }
}

describe('offline driver queue', () => {
  const store = new Map<string, unknown>();

  beforeEach(() => {
    store.clear();
    const fakeDb = {
      objectStoreNames: { contains: (n: string) => n === 'driverMutations' },
      createObjectStore() {
        return { createIndex() {} };
      },
      transaction() {
        const objectStore = {
          add(item: { id: string }) {
            const req = new MemoryIDBRequest<IDBValidKey>();
            store.set(item.id, item);
            req.succeed(item.id);
            return req;
          },
          get(id: string) {
            const req = new MemoryIDBRequest<unknown>();
            req.succeed(store.get(id));
            return req;
          },
          put(item: { id: string }) {
            const req = new MemoryIDBRequest<IDBValidKey>();
            store.set(item.id, item);
            req.succeed(item.id);
            return req;
          },
          delete(id: string) {
            const req = new MemoryIDBRequest<undefined>();
            store.delete(String(id));
            req.succeed(undefined);
            return req;
          },
          getAll() {
            const req = new MemoryIDBRequest<unknown[]>();
            req.succeed([...store.values()]);
            return req;
          },
        };
        return { objectStore: () => objectStore };
      },
      close() {},
    };

    vi.stubGlobal('indexedDB', {
      open() {
        const req = new MemoryIDBRequest<typeof fakeDb>();
        queueMicrotask(() => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (req as any).result = fakeDb;
          req.onsuccess?.(new Event('success'));
        });
        return req;
      },
    });

    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ id: 'ok' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
  });

  it('enqueues and flushes with idempotency key', async () => {
    const key = newIdempotencyKey();
    await enqueueDriverMutation({
      kind: 'job_status',
      path: '/jobs/j1/status',
      body: { status: 'in_progress' },
      idempotencyKey: key,
    });
    const pending = await listPendingDriverMutations();
    expect(pending).toHaveLength(1);
    expect(pending[0]?.idempotencyKey).toBe(key);

    const result = await flushDriverMutationQueue();
    expect(result.synced).toBe(1);
    expect(await listPendingDriverMutations()).toHaveLength(0);

    const calls = vi.mocked(fetch).mock.calls;
    expect(calls[0]?.[0]).toBe('/api/v1/jobs/j1/status');
    const headers = calls[0]?.[1]?.headers as Headers;
    expect(headers.get('Idempotency-Key')).toBe(key);
  });

  it('treats idempotency_conflict as synced', async () => {
    await enqueueDriverMutation({
      kind: 'dvir',
      path: '/dvir',
      body: { vehicleId: 'v1', status: 'passed' },
      idempotencyKey: 'dup-1',
    });
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { code: 'idempotency_conflict', message: 'dup' } }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    const result = await flushDriverMutationQueue();
    expect(result.synced).toBe(1);
    expect(result.failed).toBe(0);
  });

  it('drops hard 4xx as server-wins failure', async () => {
    await enqueueDriverMutation({
      kind: 'job_status',
      path: '/jobs/j1/status',
      body: { status: 'completed' },
      idempotencyKey: 'biz-1',
    });
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { code: 'conflict', message: 'bad transition' } }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    const result = await flushDriverMutationQueue();
    expect(result.failed).toBe(1);
    expect(await listPendingDriverMutations()).toHaveLength(0);
  });

  it('exports ApiError helper path', () => {
    const err = new ApiError(409, 'dup', 'idempotency_conflict');
    expect(err.code).toBe('idempotency_conflict');
  });

  it('removeDriverMutation clears item', async () => {
    const item = await enqueueDriverMutation({
      kind: 'dvir',
      path: '/dvir',
      body: {},
      idempotencyKey: 'x',
    });
    await removeDriverMutation(item.id);
    expect(await listPendingDriverMutations()).toHaveLength(0);
  });
});
