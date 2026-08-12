/** Top circulating currencies for org settings (ISO 4217 code → English name). */
export const CURRENCY_OPTIONS: ReadonlyArray<{ code: string; name: string }> = [
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'CNY', name: 'Chinese Yuan' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'CHF', name: 'Swiss Franc' },
  { code: 'HKD', name: 'Hong Kong Dollar' },
  { code: 'SGD', name: 'Singapore Dollar' },
  { code: 'SEK', name: 'Swedish Krona' },
  { code: 'KRW', name: 'South Korean Won' },
  { code: 'NOK', name: 'Norwegian Krone' },
  { code: 'NZD', name: 'New Zealand Dollar' },
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'MXN', name: 'Mexican Peso' },
  { code: 'TWD', name: 'New Taiwan Dollar' },
  { code: 'ZAR', name: 'South African Rand' },
  { code: 'BRL', name: 'Brazilian Real' },
  { code: 'DKK', name: 'Danish Krone' },
  { code: 'PLN', name: 'Polish Złoty' },
  { code: 'THB', name: 'Thai Baht' },
  { code: 'ILS', name: 'Israeli Shekel' },
  { code: 'IDR', name: 'Indonesian Rupiah' },
  { code: 'CZK', name: 'Czech Koruna' },
  { code: 'AED', name: 'UAE Dirham' },
  { code: 'TRY', name: 'Turkish Lira' },
  { code: 'HUF', name: 'Hungarian Forint' },
  { code: 'CLP', name: 'Chilean Peso' },
  { code: 'SAR', name: 'Saudi Riyal' },
  { code: 'PHP', name: 'Philippine Peso' },
  { code: 'MYR', name: 'Malaysian Ringgit' },
  { code: 'COP', name: 'Colombian Peso' },
  { code: 'RUB', name: 'Russian Ruble' },
  { code: 'RON', name: 'Romanian Leu' },
  { code: 'PEN', name: 'Peruvian Sol' },
  { code: 'BHD', name: 'Bahraini Dinar' },
  { code: 'BGN', name: 'Bulgarian Lev' },
  { code: 'ARS', name: 'Argentine Peso' },
  { code: 'MAD', name: 'Moroccan Dirham' },
  { code: 'EGP', name: 'Egyptian Pound' },
  { code: 'QAR', name: 'Qatari Riyal' },
  { code: 'KWD', name: 'Kuwaiti Dinar' },
  { code: 'OMR', name: 'Omani Rial' },
  { code: 'JOD', name: 'Jordanian Dinar' },
  { code: 'TND', name: 'Tunisian Dinar' },
  { code: 'DZD', name: 'Algerian Dinar' },
  { code: 'NGN', name: 'Nigerian Naira' },
  { code: 'KES', name: 'Kenyan Shilling' },
  { code: 'VND', name: 'Vietnamese Dong' },
] as const;

export type CurrencyCode = (typeof CURRENCY_OPTIONS)[number]['code'];

const STORAGE_KEY = 'ostoul_currency';
const SYNCED_KEY = 'ostoul_currency_org_synced';
const DEFAULT_CURRENCY: CurrencyCode = 'MAD';

const CODE_SET = new Set(CURRENCY_OPTIONS.map((c) => c.code));

export function isCurrencyCode(value: string): value is CurrencyCode {
  return CODE_SET.has(value as CurrencyCode);
}

function readLocalCurrency(): CurrencyCode | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return isCurrencyCode(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function getStoredCurrency(): CurrencyCode {
  return readLocalCurrency() || DEFAULT_CURRENCY;
}

export function setStoredCurrency(code: CurrencyCode) {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* ignore quota */
  }
}

function markCurrencySynced() {
  try {
    localStorage.setItem(SYNCED_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function isCurrencySynced(): boolean {
  try {
    return localStorage.getItem(SYNCED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Apply tenant currency to the local cache used by formatMoney/formatCents.
 * Before the first org sync, prefer a prior localStorage value as a one-time fallback.
 */
export function resolveOrgCurrency(orgCurrency?: string | null): CurrencyCode {
  const fromOrg =
    orgCurrency && isCurrencyCode(orgCurrency) ? orgCurrency : null;
  if (isCurrencySynced()) {
    const code = fromOrg || DEFAULT_CURRENCY;
    setStoredCurrency(code);
    return code;
  }
  const local = readLocalCurrency();
  if (local && local !== (fromOrg || DEFAULT_CURRENCY)) {
    return local;
  }
  const code = fromOrg || local || DEFAULT_CURRENCY;
  setStoredCurrency(code);
  return code;
}

/** After a successful org currency write (or confirming org value), lock the cache. */
export function commitOrgCurrency(code: CurrencyCode) {
  setStoredCurrency(code);
  markCurrencySynced();
}

/**
 * One-time migrate: if localStorage has a currency and it differs from the org
 * default, return it so the caller can PATCH the tenant. Otherwise sync cache.
 */
export function pendingCurrencyMigration(
  orgCurrency?: string | null,
): CurrencyCode | null {
  if (isCurrencySynced()) {
    resolveOrgCurrency(orgCurrency);
    return null;
  }
  const local = readLocalCurrency();
  const fromOrg =
    orgCurrency && isCurrencyCode(orgCurrency) ? orgCurrency : DEFAULT_CURRENCY;
  if (local && local !== fromOrg) {
    return local;
  }
  commitOrgCurrency(fromOrg);
  return null;
}

export function currencySelectOptions(): Array<{ value: string; label: string }> {
  return CURRENCY_OPTIONS.map((c) => ({
    value: c.code,
    label: `${c.code} — ${c.name}`,
  }));
}

/** Major units (e.g. 45.5 MAD) → integer minor units for API. */
export function majorToCents(major: string | number | undefined | null): number {
  const n = typeof major === 'number' ? major : Number(major ?? 0);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

/** Integer minor units → major units string for form defaults. */
export function centsToMajorInput(cents: number | undefined | null): string {
  const n = Number(cents ?? 0);
  if (!Number.isFinite(n) || n === 0) return '0';
  const major = n / 100;
  return Number.isInteger(major) ? String(major) : major.toFixed(2);
}
