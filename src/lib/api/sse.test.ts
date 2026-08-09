import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearSession, setSession } from './client';
import { subscribeSSE } from './sse';

afterEach(() => {
  clearSession();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('subscribeSSE', () => {
  it('sends Authorization and X-Org-Id (no access_token query)', async () => {
    setSession('tok-abc', 'org-1', 'a@b.c');

    const chunks = [
      new TextEncoder().encode('event: position\ndata: {"id":"p1"}\n\n'),
    ];
    let i = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (i < chunks.length) {
          controller.enqueue(chunks[i++]!);
          return;
        }
        controller.close();
      },
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      body,
    });
    vi.stubGlobal('fetch', fetchMock);

    const events: Array<{ event: string; data: string }> = [];
    const sub = subscribeSSE('/api/v1/stream/positions', {
      onEvent: (event, data) => events.push({ event, data }),
    });

    await vi.waitFor(() => {
      expect(events.length).toBeGreaterThan(0);
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('/api/v1/stream/positions');
    expect(String(url)).not.toContain('access_token');
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer tok-abc');
    expect(headers['X-Org-Id']).toBe('org-1');
    expect(events[0]).toEqual({ event: 'position', data: '{"id":"p1"}' });

    sub.close();
  });
});
