import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  api,
  clearSession,
  EmailVerificationRequiredError,
  getRefreshToken,
  getStoredEmail,
  getTenantId,
  getToken,
  loginWithCredentials,
  restoreSession,
  setSession,
  signupWithCredentials,
} from './client';

afterEach(() => {
  clearSession();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('session storage', () => {
  it('keeps access in memory and refresh in localStorage', () => {
    setSession('tok-1', 'org_atlas', 'dispatcher@atlas-transport.ma', 'ref-1');
    expect(getToken()).toBe('tok-1');
    expect(localStorage.getItem('ostoul_token')).toBeNull();
    expect(getRefreshToken()).toBe('ref-1');
    expect(getTenantId()).toBe('org_atlas');
    expect(getStoredEmail()).toBe('dispatcher@atlas-transport.ma');
    clearSession();
    expect(getToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(getTenantId()).toBeNull();
    expect(getStoredEmail()).toBeNull();
  });
});

describe('restoreSession', () => {
  it('returns null when no access or refresh is stored', async () => {
    clearSession();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(restoreSession()).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refreshes then validates via /auth/me when only refresh is stored', async () => {
    localStorage.setItem('ostoul_refresh', 'ref-old');
    localStorage.setItem('ostoul_tenant', 'org_atlas');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        text: async () =>
          JSON.stringify({
            accessToken: 'jwt-restored',
            tokenType: 'Bearer',
            expiresIn: 3600,
            refreshToken: 'ref-new',
            user: {
              userId: 'user_dispatcher',
              tenantId: 'org_atlas',
              email: 'dispatcher@atlas-transport.ma',
              roles: ['Dispatcher'],
            },
          }),
      })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        text: async () =>
          JSON.stringify({
            user: {
              userId: 'user_dispatcher',
              tenantId: 'org_atlas',
              email: 'dispatcher@atlas-transport.ma',
              name: 'Amine Kaabouch',
              roles: ['Dispatcher'],
            },
            roles: ['Dispatcher'],
          }),
      });
    vi.stubGlobal('fetch', fetchMock);
    const session = await restoreSession();
    expect(session?.user.userId).toBe('user_dispatcher');
    expect(getToken()).toBe('jwt-restored');
    expect(getRefreshToken()).toBe('ref-new');
    expect(String(fetchMock.mock.calls[0]?.[0] ?? '')).toContain('/auth/refresh');
    expect(String(fetchMock.mock.calls[1]?.[0] ?? '')).toContain('/auth/me');
  });

  it('validates via /auth/me and does not call login', async () => {
    setSession('tok-1', 'org_atlas', 'dispatcher@atlas-transport.ma', 'ref-1');
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      text: async () =>
        JSON.stringify({
          user: {
            userId: 'user_dispatcher',
            tenantId: 'org_atlas',
            email: 'dispatcher@atlas-transport.ma',
            name: 'Amine Kaabouch',
            roles: ['Dispatcher'],
          },
          roles: ['Dispatcher'],
        }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const session = await restoreSession();
    expect(session?.user.userId).toBe('user_dispatcher');
    expect(session?.user.roles).toEqual(['Dispatcher']);
    expect(session?.notificationPrefs).toEqual({ email: false, sms: false, webpush: false });
    expect(session?.providers).toEqual({ email: false, sms: false, webpush: false });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = String(fetchMock.mock.calls[0]?.[0] ?? '');
    expect(url).toContain('/auth/me');
    expect(url).not.toContain('/auth/login');
  });

  it('clears session when /auth/me fails and refresh is unavailable', async () => {
    setSession('bad', 'org_atlas', 'x@y.z');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 401,
        ok: false,
        statusText: 'Unauthorized',
        text: async () =>
          JSON.stringify({ error: { message: 'unauthorized' } }),
      }),
    );
    await expect(restoreSession()).resolves.toBeNull();
    expect(getToken()).toBeNull();
  });
});

describe('loginWithCredentials', () => {
  it('stores access in memory and refresh in localStorage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 200,
        ok: true,
        text: async () =>
          JSON.stringify({
            accessToken: 'jwt-new',
            tokenType: 'Bearer',
            expiresIn: 3600,
            refreshToken: 'ref-login',
            refreshExpiresIn: 2592000,
            user: {
              userId: 'user_dispatcher',
              tenantId: 'org_atlas',
              email: 'dispatcher@atlas-transport.ma',
              name: 'Amine Kaabouch',
              roles: ['Dispatcher'],
            },
          }),
      }),
    );
    const user = await loginWithCredentials(
      'dispatcher@atlas-transport.ma',
      'password',
    );
    expect(user.roles[0]).toBe('Dispatcher');
    expect(getToken()).toBe('jwt-new');
    expect(getRefreshToken()).toBe('ref-login');
    expect(localStorage.getItem('ostoul_token')).toBeNull();
    expect(getTenantId()).toBe('org_atlas');
    expect(getStoredEmail()).toBe('dispatcher@atlas-transport.ma');
  });

  it('rejects login responses without tenantId', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 200,
        ok: true,
        text: async () =>
          JSON.stringify({
            accessToken: 'jwt-new',
            tokenType: 'Bearer',
            expiresIn: 3600,
            user: {
              userId: 'user_orphan',
              email: 'orphan@example.com',
              roles: ['Dispatcher'],
            },
          }),
      }),
    );
    await expect(
      loginWithCredentials('orphan@example.com', 'password'),
    ).rejects.toMatchObject({ status: 403 });
    expect(getToken()).toBeNull();
  });
});

describe('signupWithCredentials', () => {
  it('stores the session from signup response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 201,
        ok: true,
        text: async () =>
          JSON.stringify({
            accessToken: 'jwt-signup',
            tokenType: 'Bearer',
            expiresIn: 3600,
            refreshToken: 'ref-signup',
            user: {
              userId: 'usr_1',
              tenantId: 'org_acme',
              email: 'admin@acme.test',
              name: 'Ada',
              roles: ['Admin'],
            },
          }),
      }),
    );
    const user = await signupWithCredentials({
      orgName: 'Acme Fleet',
      email: 'admin@acme.test',
      name: 'Ada',
      password: 'a-very-long-secret',
      acceptTerms: true,
    });
    expect(user.tenantId).toBe('org_acme');
    expect(getToken()).toBe('jwt-signup');
    expect(getRefreshToken()).toBe('ref-signup');
    expect(getTenantId()).toBe('org_acme');
    expect(getStoredEmail()).toBe('admin@acme.test');
  });

  it('throws EmailVerificationRequiredError without storing session', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 201,
        ok: true,
        text: async () =>
          JSON.stringify({
            requiresEmailVerification: true,
            email: 'admin@acme.test',
            user: {
              userId: 'usr_1',
              tenantId: 'org_acme',
              email: 'admin@acme.test',
            },
          }),
      }),
    );
    await expect(
      signupWithCredentials({
        orgName: 'Acme Fleet',
        email: 'admin@acme.test',
        name: 'Ada',
        password: 'a-very-long-secret',
        acceptTerms: true,
      }),
    ).rejects.toBeInstanceOf(EmailVerificationRequiredError);
    expect(getToken()).toBeNull();
    expect(getTenantId()).toBeNull();
  });
});

describe('401 refresh interceptor', () => {
  it('single-flights refresh and retries the original request', async () => {
    setSession('expired', 'org_atlas', 'dispatcher@atlas-transport.ma', 'ref-1');
    let refreshCalls = 0;
    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const u = String(url);
      if (u.includes('/auth/refresh')) {
        refreshCalls += 1;
        await new Promise((r) => setTimeout(r, 20));
        return {
          status: 200,
          ok: true,
          text: async () =>
            JSON.stringify({
              accessToken: 'jwt-rotated',
              tokenType: 'Bearer',
              expiresIn: 3600,
              refreshToken: 'ref-2',
              user: {
                userId: 'user_dispatcher',
                tenantId: 'org_atlas',
                email: 'dispatcher@atlas-transport.ma',
                roles: ['Dispatcher'],
              },
            }),
        };
      }
      if (u.includes('/auth/me')) {
        const headers = new Headers(init?.headers);
        if (headers.get('Authorization') === 'Bearer jwt-rotated') {
          return {
            status: 200,
            ok: true,
            text: async () =>
              JSON.stringify({
                user: {
                  userId: 'user_dispatcher',
                  tenantId: 'org_atlas',
                  email: 'dispatcher@atlas-transport.ma',
                  roles: ['Dispatcher'],
                },
              }),
          };
        }
        return {
          status: 401,
          ok: false,
          statusText: 'Unauthorized',
          text: async () =>
            JSON.stringify({ error: { message: 'unauthorized' } }),
        };
      }
      throw new Error(`unexpected url ${u}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const [a, b] = await Promise.all([api.me(), api.me()]);
    expect(a.user.userId).toBe('user_dispatcher');
    expect(b.user.userId).toBe('user_dispatcher');
    expect(refreshCalls).toBe(1);
    expect(getToken()).toBe('jwt-rotated');
    expect(getRefreshToken()).toBe('ref-2');
  });

  it('logs out when refresh fails', async () => {
    setSession('expired', 'org_atlas', 'x@y.z', 'ref-bad');
    const onUnauth = vi.fn();
    const { onUnauthorized } = await import('./client');
    onUnauthorized(onUnauth);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: string) => {
        if (String(url).includes('/auth/refresh')) {
          return {
            status: 401,
            ok: false,
            statusText: 'Unauthorized',
            text: async () =>
              JSON.stringify({ error: { message: 'invalid refresh' } }),
          };
        }
        return {
          status: 401,
          ok: false,
          statusText: 'Unauthorized',
          text: async () =>
            JSON.stringify({ error: { message: 'unauthorized' } }),
        };
      }),
    );
    await expect(api.me()).rejects.toMatchObject({ status: 401 });
    expect(getToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(onUnauth).toHaveBeenCalled();
    onUnauthorized(null);
  });
});
