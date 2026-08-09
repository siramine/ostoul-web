/**
 * Optional client error monitoring. No-op unless VITE_SENTRY_DSN is set at build time.
 * Keeps compile/run working without Sentry infra.
 */

type CaptureFn = (error: unknown, context?: Record<string, unknown>) => void;

let captureImpl: CaptureFn | null = null;

export function captureException(error: unknown, context?: Record<string, unknown>): void {
  captureImpl?.(error, context);
}

export async function initMonitoring(): Promise<void> {
  const dsn = String(import.meta.env.VITE_SENTRY_DSN || '').trim();
  if (!dsn) return;

  try {
    const Sentry = await import('@sentry/react');
    Sentry.init({
      dsn,
      environment: String(import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE || 'development'),
      // Keep default light — enable traces only when explicitly configured.
      tracesSampleRate: Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE || 0) || 0,
      sendDefaultPii: false,
    });
    captureImpl = (error, context) => {
      Sentry.withScope((scope) => {
        if (context) {
          for (const [k, v] of Object.entries(context)) {
            scope.setExtra(k, v);
          }
        }
        Sentry.captureException(error);
      });
    };
  } catch (err) {
    console.warn('Sentry init skipped', err);
  }
}
