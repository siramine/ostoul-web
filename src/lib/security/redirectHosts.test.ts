import { afterEach, describe, expect, it, vi } from 'vitest';
import { isAllowedExternalRedirect } from './redirectHosts';

describe('isAllowedExternalRedirect', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('allows Stripe checkout and billing hosts over https', () => {
    expect(
      isAllowedExternalRedirect('https://checkout.stripe.com/c/pay/cs_test', 'stripe'),
    ).toBe(true);
    expect(
      isAllowedExternalRedirect('https://billing.stripe.com/p/session/test', 'stripe'),
    ).toBe(true);
    expect(
      isAllowedExternalRedirect('https://pay.stripe.com/something', 'stripe'),
    ).toBe(true);
  });

  it('rejects non-https and non-Stripe hosts for stripe kind', () => {
    expect(
      isAllowedExternalRedirect('http://checkout.stripe.com/c/pay/cs_test', 'stripe'),
    ).toBe(false);
    expect(isAllowedExternalRedirect('https://evil.example/pay', 'stripe')).toBe(false);
    expect(isAllowedExternalRedirect('javascript:alert(1)', 'stripe')).toBe(false);
    expect(isAllowedExternalRedirect('data:text/html,x', 'stripe')).toBe(false);
    expect(
      isAllowedExternalRedirect('https://user:pass@checkout.stripe.com/c', 'stripe'),
    ).toBe(false);
  });

  it('allows common SSO IdP hosts', () => {
    expect(
      isAllowedExternalRedirect(
        'https://accounts.google.com/o/oauth2/v2/auth?client_id=x',
        'sso',
      ),
    ).toBe(true);
    expect(
      isAllowedExternalRedirect(
        'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
        'sso',
      ),
    ).toBe(true);
    expect(
      isAllowedExternalRedirect('https://myorg.okta.com/oauth2/v1/authorize', 'sso'),
    ).toBe(true);
    expect(
      isAllowedExternalRedirect(
        'https://myorg.oktapreview.com/oauth2/v1/authorize',
        'sso',
      ),
    ).toBe(true);
    expect(
      isAllowedExternalRedirect('https://tenant.auth0.com/authorize', 'sso'),
    ).toBe(true);
    expect(
      isAllowedExternalRedirect(
        'https://contoso.microsoftonline.com/oauth2/authorize',
        'sso',
      ),
    ).toBe(true);
  });

  it('allows extra SSO hosts from VITE_SSO_ALLOWED_HOSTS', () => {
    vi.stubEnv('VITE_SSO_ALLOWED_HOSTS', 'sso.example.com, idp.partner.test');
    expect(
      isAllowedExternalRedirect('https://sso.example.com/authorize', 'sso'),
    ).toBe(true);
    expect(
      isAllowedExternalRedirect('https://idp.partner.test/oauth', 'sso'),
    ).toBe(true);
    expect(isAllowedExternalRedirect('https://other.example/oauth', 'sso')).toBe(
      false,
    );
  });

  it('rejects unsafe SSO URLs', () => {
    expect(isAllowedExternalRedirect('http://accounts.google.com/x', 'sso')).toBe(
      false,
    );
    expect(isAllowedExternalRedirect('https://evil.example/oauth', 'sso')).toBe(
      false,
    );
    expect(isAllowedExternalRedirect('', 'sso')).toBe(false);
    expect(
      isAllowedExternalRedirect('https://user:pass@accounts.google.com/x', 'sso'),
    ).toBe(false);
  });
});
