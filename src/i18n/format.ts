/** Locale-aware formatting helpers for Morocco (MAD, ar-MA / fr-MA / en-MA). */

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

export function formatMad(amount: number, lang = 'en'): string {
  return new Intl.NumberFormat(localeTag(lang), {
    style: 'currency',
    currency: 'MAD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(n: number, lang = 'en', digits = 1): string {
  return new Intl.NumberFormat(localeTag(lang), {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(n);
}
