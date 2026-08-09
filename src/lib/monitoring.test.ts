import { afterEach, describe, expect, it, vi } from 'vitest';

describe('monitoring', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('is a no-op when VITE_SENTRY_DSN is unset', async () => {
    vi.stubEnv('VITE_SENTRY_DSN', '');
    const mod = await import('./monitoring');
    await expect(mod.initMonitoring()).resolves.toBeUndefined();
    expect(() => mod.captureException(new Error('x'))).not.toThrow();
  });
});
