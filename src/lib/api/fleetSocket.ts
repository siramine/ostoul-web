import { apiBase, getToken, getTenantId } from './client';
import type { ApiAlert, ApiPosition } from './client';

export type FleetSocketHandlers = {
  onPosition?: (p: ApiPosition) => void;
  onAlert?: (a: ApiAlert) => void;
  onError?: (err: Event | Error) => void;
};

/** Subprotocol prefix recognized by ostoul-api withAuth (avoids query JWT). */
const BEARER_PROTOCOL_PREFIX = 'bearer.';

/**
 * Multiplex fleet WebSocket (positions + alerts). Falls back is caller's job.
 *
 * Auth uses Sec-WebSocket-Protocol `bearer.<jwt>` (browsers cannot set Authorization
 * on the WS handshake). Query `access_token` is not used (IPC W3).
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
  const protocols = ['ostoul', `${BEARER_PROTOCOL_PREFIX}${token}`];
  const url = `${base}/ws/fleet?${new URLSearchParams({ org }).toString()}`;

  let ws: WebSocket | null = null;
  let closed = false;
  let opened = false;

  try {
    ws = new WebSocket(url, protocols);
  } catch {
    handlers.onError?.(new Error('WebSocket constructor failed'));
    return { close() {} };
  }

  ws.onopen = () => {
    opened = true;
  };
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
    if (!closed && opened) handlers.onError?.(ev);
  };
  ws.onclose = () => {
    if (closed || opened) return;
    handlers.onError?.(new Error('Fleet socket closed before open'));
  };

  return {
    close() {
      closed = true;
      try {
        ws?.close();
      } catch {
        /* ignore */
      }
    },
  };
}
