import { apiBase, getToken, getTenantId } from './client';
import type { ApiAlert, ApiPosition } from './client';

export type FleetSocketHandlers = {
  onPosition?: (p: ApiPosition) => void;
  onAlert?: (a: ApiAlert) => void;
  onError?: (err: Event | Error) => void;
};

/**
 * Multiplex fleet WebSocket (positions + alerts). Falls back is caller's job.
 */
export function subscribeFleetSocket(handlers: FleetSocketHandlers): {
  close(): void;
} {
  const token = getToken();
  if (!token || typeof WebSocket === 'undefined') {
    handlers.onError?.(new Error('WebSocket unavailable'));
    return { close() {} };
  }
  const org = getTenantId();
  if (!org) {
    handlers.onError?.(new Error('No organization selected for fleet socket'));
    return { close() {} };
  }

  const base = apiBase().replace(/^http/, 'ws');
  const qs = new URLSearchParams({
    access_token: token,
    org,
  });

  const ws = new WebSocket(`${base}/ws/fleet?${qs.toString()}`);
  let closed = false;

  ws.onmessage = (ev) => {
    try {
      const msg = JSON.parse(String(ev.data)) as {
        type?: string;
        payload?: unknown;
      };
      if (msg.type === 'position' && msg.payload) {
        handlers.onPosition?.(msg.payload as ApiPosition);
      } else if (msg.type === 'alert' && msg.payload) {
        handlers.onAlert?.(msg.payload as ApiAlert);
      }
    } catch (err) {
      handlers.onError?.(
        err instanceof Error ? err : new Error('Invalid fleet socket message'),
      );
    }
  };

  ws.onerror = (ev) => {
    if (!closed) handlers.onError?.(ev);
  };

  return {
    close() {
      closed = true;
      try {
        ws.close();
      } catch {
        /* ignore */
      }
    },
  };
}
