import { getTenantId, getToken } from './client';

export type SSEHandlers = {
  onEvent: (event: string, data: string) => void;
  onError?: (err: Event | Error) => void;
};

/**
 * Subscribe to an SSE endpoint with Authorization + X-Org-Id headers.
 * Prefer this over EventSource so JWTs stay out of query strings / Referer logs.
 * Query-token auth remains on the API as a fallback for legacy EventSource clients.
 */
export function subscribeSSE(
  path: string,
  handlers: SSEHandlers,
): { close(): void } {
  const token = getToken();
  if (!token) {
    handlers.onError?.(new Error('No access token for stream'));
    return { close() {} };
  }
  const org = getTenantId();
  if (!org) {
    handlers.onError?.(new Error('No organization selected for stream'));
    return { close() {} };
  }

  const ac = new AbortController();
  let closed = false;

  const run = async () => {
    try {
      const res = await fetch(path, {
        method: 'GET',
        headers: {
          Accept: 'text/event-stream',
          Authorization: `Bearer ${token}`,
          'X-Org-Id': org,
        },
        signal: ac.signal,
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`Stream HTTP ${res.status}`);
      }
      if (!res.body) {
        throw new Error('Stream response missing body');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let eventName = 'message';
      let dataLines: string[] = [];

      const dispatch = () => {
        if (dataLines.length === 0) {
          eventName = 'message';
          return;
        }
        const data = dataLines.join('\n');
        dataLines = [];
        const name = eventName;
        eventName = 'message';
        handlers.onEvent(name, data);
      };

      while (!closed) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf('\n')) >= 0) {
          let line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line === '') {
            dispatch();
            continue;
          }
          if (line.startsWith(':')) continue;
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim() || 'message';
            continue;
          }
          if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).replace(/^ /, ''));
          }
        }
      }
    } catch (err) {
      if (closed || (err instanceof DOMException && err.name === 'AbortError')) {
        return;
      }
      handlers.onError?.(err instanceof Error ? err : new Error('Stream failed'));
    }
  };

  void run();

  return {
    close() {
      closed = true;
      ac.abort();
    },
  };
}
