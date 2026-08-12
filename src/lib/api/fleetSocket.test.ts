import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearSession, setSession } from './client';
import { subscribeFleetSocket } from './fleetSocket';

afterEach(() => {
  clearSession();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('subscribeFleetSocket', () => {
  it('opens with Sec-WebSocket-Protocol bearer and no access_token query', () => {
    setSession('tok-ws', 'org-9', 'a@b.c');

    const instances: Array<{
      url: string;
      protocols: string | string[] | undefined;
      close: ReturnType<typeof vi.fn>;
    }> = [];

    class FakeWebSocket {
      static readonly CONNECTING = 0;
      static readonly OPEN = 1;
      static readonly CLOSING = 2;
      static readonly CLOSED = 3;
      url: string;
      protocol = '';
      onopen: ((ev: Event) => void) | null = null;
      onmessage: ((ev: MessageEvent) => void) | null = null;
      onerror: ((ev: Event) => void) | null = null;
      onclose: ((ev: CloseEvent) => void) | null = null;
      close = vi.fn();

      constructor(url: string, protocols?: string | string[]) {
        this.url = url;
        instances.push({ url, protocols, close: this.close });
      }
    }

    vi.stubGlobal('WebSocket', FakeWebSocket);

    const sub = subscribeFleetSocket({});
    expect(instances).toHaveLength(1);
    const { url, protocols } = instances[0]!;
    expect(url).toContain('/ws/fleet?');
    expect(url).toContain('org=org-9');
    expect(url).not.toContain('access_token');
    expect(protocols).toEqual(['ostoul', 'bearer.tok-ws']);
    sub.close();
  });
});
