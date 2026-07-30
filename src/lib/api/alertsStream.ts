import { apiBase, getTenantId, getToken } from './client';
import type { ApiAlert } from './client';

export type AlertHandler = (alert: ApiAlert) => void;
export type AlertErrorHandler = (err: Event | Error) => void;

/**
 * Subscribe to live alert SSE. Auth via access_token query (EventSource
 * cannot set Authorization headers).
 */
export function subscribeAlerts(
  onAlert: AlertHandler,
  onError?: AlertErrorHandler,
): { close(): void } {
  const token = getToken();
  if (!token) {
    const err = new Error('No access token for alerts stream');
    onError?.(err);
    return { close() {} };
  }
  const org = getTenantId();
  if (!org) {
    const err = new Error('No organization selected for alerts stream');
    onError?.(err);
    return { close() {} };
  }

  const qs = new URLSearchParams({
    access_token: token,
    org,
  });
  const url = `${apiBase()}/stream/alerts?${qs.toString()}`;
  const es = new EventSource(url);
  let closed = false;

  const handleAlert = (ev: MessageEvent) => {
    try {
      const data = JSON.parse(String(ev.data)) as ApiAlert;
      onAlert(data);
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error('Invalid alert event'));
    }
  };

  es.addEventListener('alert', handleAlert as EventListener);
  es.onmessage = handleAlert;

  es.onerror = (ev) => {
    if (closed) return;
    onError?.(ev);
  };

  return {
    close() {
      closed = true;
      es.removeEventListener('alert', handleAlert as EventListener);
      es.close();
    },
  };
}
