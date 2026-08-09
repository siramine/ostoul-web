import { apiBase, getToken, getTenantId } from './client';
import type { ApiAlert, ApiPosition } from './client';

export type FleetSocketHandlers = {
  onPosition?: (p: ApiPosition) => void;
  onAlert?: (a: ApiAlert) => void;
  onError?: (err: Event | Error) => void;
};

/** Subprotocol prefix recognized by ostoul-api withAuth (avoids query JWT when possible). */
const BEARER_PROTOCOL_PREFIX = 'bearer.';

/**
 * Multiplex fleet WebSocket (positions + alerts). Falls back is caller's job.
 *
 * Auth prefers Sec-WebSocket-Protocol `bearer.<jwt>` (browsers cannot set Authorization
 * on the WS handshake). Falls back to query `access_token` if the protocol handshake fails.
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

  let ws: WebSocket | null = null;
  let closed = false;
  let opened = false;
  let usedQueryFallback = false;

  const attach = (socket: WebSocket) => {
    ws = socket;
    socket.onopen = () => {
      opened = true;
    };
    socket.onmessage = (ev) => {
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
    socket.onerror = (ev) => {
      if (!closed && opened) handlers.onError?.(ev);
    };
    socket.onclose = () => {
      if (closed || opened) return;
      if (!usedQueryFallback) {
        usedQueryFallback = true;
        connect(true);
        return;
      }
      handlers.onError?.(new Error('Fleet socket closed before open'));
    };
  };

  const connect = (useQueryToken: boolean) => {
    if (closed) return;
    const qs = new URLSearchParams({ org });
    if (useQueryToken) qs.set('access_token', token);
    const url = `${base}/ws/fleet?${qs.toString()}`;
    try {
      attach(
        useQueryToken
          ? new WebSocket(url)
          : new WebSocket(url, protocols),
      );
    } catch {
      if (!useQueryToken && !usedQueryFallback) {
        usedQueryFallback = true;
        connect(true);
        return;
      }
      handlers.onError?.(new Error('WebSocket constructor failed'));
    }
  };

  connect(false);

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
