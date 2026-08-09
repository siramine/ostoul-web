const SSO_EXACT_HOSTS = new Set([
  'accounts.google.com',
  'login.microsoftonline.com',
]);

const SSO_SUFFIX_HOSTS = [
  '.okta.com',
  '.oktapreview.com',
  '.auth0.com',
  '.microsoftonline.com',
];

function envSsoHosts(): string[] {
  const raw = import.meta.env.VITE_SSO_ALLOWED_HOSTS as string | undefined;
  if (!raw) return [];
  return raw
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
}

function isStripeHost(host: string): boolean {
  return (
    host === 'checkout.stripe.com' ||
    host === 'billing.stripe.com' ||
    host.endsWith('.stripe.com')
  );
}

function isSsoHost(host: string): boolean {
  if (SSO_EXACT_HOSTS.has(host)) return true;
  if (SSO_SUFFIX_HOSTS.some((suffix) => host.endsWith(suffix))) return true;
  return envSsoHosts().includes(host);
}

/** Allowlist external redirects used after SSO start or Stripe checkout/portal. */
export function isAllowedExternalRedirect(
  url: string,
  kind: 'sso' | 'stripe',
): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:')) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') return false;
  if (!parsed.hostname) return false;
  if (parsed.username || parsed.password) return false;

  const host = parsed.hostname.toLowerCase();
  if (kind === 'stripe') return isStripeHost(host);
  return isSsoHost(host);
}
