import { apiBase } from './client';
import type { ApiAlert } from './client';
import { subscribeSSE } from './sse';

export type AlertHandler = (alert: ApiAlert) => void;
export type AlertErrorHandler = (err: Event | Error) => void;

/**
 * Subscribe to live alert SSE via fetch + Bearer (no access_token query).
 */
export function subscribeAlerts(
  onAlert: AlertHandler,
  onError?: AlertErrorHandler,
): { close(): void } {
  return subscribeSSE(`${apiBase()}/stream/alerts`, {
    onEvent: (event, data) => {
      if (event !== 'alert' && event !== 'message') return;
      try {
        onAlert(JSON.parse(data) as ApiAlert);
      } catch (err) {
        onError?.(err instanceof Error ? err : new Error('Invalid alert event'));
      }
    },
    onError,
  });
}
