import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSession,
  EmailVerificationRequiredError,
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
  it('stores and clears token, tenant, and email', () => {
    setSession('tok-1', 'org_atlas', 'dispatcher@atlas-transport.ma');
    expect(getToken()).toBe('tok-1');
    expect(getTenantId()).toBe('org_atlas');
    expect(getStoredEmail()).toBe('dispatcher@atlas-transport.ma');
    clearSession();
    expect(getToken()).toBeNull();
    expect(getTenantId()).toBeNull();
    expect(getStoredEmail()).toBeNull();
  });
});

describe('restoreSession', () => {
  it('returns null when no token is stored', async () => {
    clearSession();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(restoreSession()).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('validates via /auth/me and does not call login', async () => {
    setSession('tok-1', 'org_atlas', 'dispatcher@atlas-transport.ma');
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
    expect(session?.notificationPrefs).toEqual({ email: false, sms: false });
    expect(session?.providers).toEqual({ email: false, sms: false });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = String(fetchMock.mock.calls[0]?.[0] ?? '');
    expect(url).toContain('/auth/me');
    expect(url).not.toContain('/auth/login');
  });

  it('clears session when /auth/me fails', async () => {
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
  it('stores the session from login response', async () => {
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
