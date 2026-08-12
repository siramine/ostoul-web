/** Locale-aware formatting helpers (Morocco locales + configurable currency). */

import { getStoredCurrency } from '../lib/currency';

export function localeTag(lang: string): string {
  if (lang === 'fr' || lang.startsWith('fr')) return 'fr-MA';
  if (lang === 'ar' || lang.startsWith('ar')) return 'ar-MA';
  return 'en-MA';
}

export function formatDateTime(iso: string | Date | undefined, lang = 'en'): string {
  if (!iso) return '—';
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(localeTag(lang), {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d);
}

/** Format a major-unit amount in the given (or org-default) currency. */
export function formatMoney(
  amount: number,
  lang = 'en',
  currency?: string,
): string {
  const code = currency || getStoredCurrency();
  try {
    return new Intl.NumberFormat(localeTag(lang), {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${code}`;
  }
}

/** Format API integer minor units (cents) as currency. */
export function formatCents(
  cents: number | undefined | null,
  lang = 'en',
  currency?: string,
): string {
  const n = Number(cents ?? 0);
  if (!Number.isFinite(n)) return formatMoney(0, lang, currency);
  return formatMoney(n / 100, lang, currency);
}

/** @deprecated Prefer formatMoney — kept for existing call sites. */
export function formatMad(amount: number, lang = 'en'): string {
  return formatMoney(amount, lang, 'MAD');
}

export function formatNumber(n: number, lang = 'en', digits = 1): string {
  return new Intl.NumberFormat(localeTag(lang), {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(n);
}
