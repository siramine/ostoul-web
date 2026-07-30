import { apiBase, getTenantId, getToken } from './client';
import type { ApiPosition } from './client';

export type PositionHandler = (position: ApiPosition) => void;
export type PositionErrorHandler = (err: Event | Error) => void;

/**
 * Subscribe to live position SSE. Auth via access_token query (EventSource
 * cannot set Authorization headers).
 */
export function subscribePositions(
  onPosition: PositionHandler,
  onError?: PositionErrorHandler,
): { close(): void } {
  const token = getToken();
  if (!token) {
    const err = new Error('No access token for positions stream');
    onError?.(err);
    return { close() {} };
  }
  const org = getTenantId();
  if (!org) {
    const err = new Error('No organization selected for positions stream');
    onError?.(err);
    return { close() {} };
  }

  const qs = new URLSearchParams({
    access_token: token,
    org,
  });
  const url = `${apiBase()}/stream/positions?${qs.toString()}`;
  const es = new EventSource(url);
  let closed = false;

  const handlePosition = (ev: MessageEvent) => {
    try {
      const data = JSON.parse(String(ev.data)) as ApiPosition;
      onPosition(data);
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error('Invalid position event'));
    }
  };

  es.addEventListener('position', handlePosition as EventListener);
  es.onmessage = handlePosition;

  es.onerror = (ev) => {
    if (closed) return;
    onError?.(ev);
  };

  return {
    close() {
      closed = true;
      es.removeEventListener('position', handlePosition as EventListener);
      es.close();
    },
  };
}
