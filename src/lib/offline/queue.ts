/** IndexedDB offline mutation queue for Driver DVIR / job status (IPC W9). */

const DB_NAME = 'ostoul-offline';
const DB_VERSION = 1;
const STORE = 'driverMutations';

export type DriverMutationKind = 'job_status' | 'dvir';

export interface QueuedDriverMutation {
  id: string;
  kind: DriverMutationKind;
  path: string;
  method: 'POST';
  body: unknown;
  idempotencyKey: string;
  createdAt: number;
  status: 'pending' | 'syncing' | 'failed';
  lastError?: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error ?? new Error('indexedDB open failed'));
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('status', 'status', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
  });
}

function idbReq<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('indexedDB request failed'));
  });
}

export function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function enqueueDriverMutation(
  input: Omit<QueuedDriverMutation, 'id' | 'createdAt' | 'status' | 'method'> & {
    method?: 'POST';
  },
): Promise<QueuedDriverMutation> {
  const item: QueuedDriverMutation = {
    id: newIdempotencyKey(),
    kind: input.kind,
    path: input.path,
    method: 'POST',
    body: input.body,
    idempotencyKey: input.idempotencyKey,
    createdAt: Date.now(),
    status: 'pending',
  };
  const db = await openDb();
  try {
    await idbReq(db.transaction(STORE, 'readwrite').objectStore(STORE).add(item));
  } finally {
    db.close();
  }
  try {
    const reg = await navigator.serviceWorker?.ready;
    const syncManager = (
      reg as ServiceWorkerRegistration & {
        sync?: { register: (tag: string) => Promise<void> };
      }
    )?.sync;
    if (syncManager) {
      await syncManager.register('ostoul-driver-queue');
    }
  } catch {
    /* Background Sync optional */
  }
  return item;
}

export async function listPendingDriverMutations(): Promise<QueuedDriverMutation[]> {
  const db = await openDb();
  try {
    const all = await idbReq(
      db.transaction(STORE, 'readonly').objectStore(STORE).getAll(),
    );
    return (all as QueuedDriverMutation[])
      .filter((m) => m.status === 'pending' || m.status === 'failed')
      .sort((a, b) => a.createdAt - b.createdAt);
  } finally {
    db.close();
  }
}

export async function updateDriverMutation(
  id: string,
  patch: Partial<Pick<QueuedDriverMutation, 'status' | 'lastError'>>,
): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const cur = (await idbReq(store.get(id))) as QueuedDriverMutation | undefined;
    if (!cur) return;
    await idbReq(store.put({ ...cur, ...patch }));
  } finally {
    db.close();
  }
}

export async function removeDriverMutation(id: string): Promise<void> {
  const db = await openDb();
  try {
    await idbReq(db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id));
  } finally {
    db.close();
  }
}

export async function pendingDriverMutationCount(): Promise<number> {
  const items = await listPendingDriverMutations();
  return items.length;
}
