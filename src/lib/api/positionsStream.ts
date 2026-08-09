import { apiBase } from './client';
import type { ApiPosition } from './client';
import { subscribeSSE } from './sse';

export type PositionHandler = (position: ApiPosition) => void;
export type PositionErrorHandler = (err: Event | Error) => void;

/**
 * Subscribe to live position SSE via fetch + Bearer (no access_token query).
 */
export function subscribePositions(
  onPosition: PositionHandler,
  onError?: PositionErrorHandler,
): { close(): void } {
  return subscribeSSE(`${apiBase()}/stream/positions`, {
    onEvent: (event, data) => {
      if (event !== 'position' && event !== 'message') return;
      try {
        onPosition(JSON.parse(data) as ApiPosition);
      } catch (err) {
        onError?.(err instanceof Error ? err : new Error('Invalid position event'));
      }
    },
    onError,
  });
}
