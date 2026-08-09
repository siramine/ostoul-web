/** ISO date (YYYY-MM-DD) offset from today (local calendar day). */
export function dateOffset(days: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return toDateInputValue(d.toISOString());
}

/** Local datetime-local value (YYYY-MM-DDTHH:mm) offset from now. */
export function datetimeOffset(days: number, hour = 17, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return toDateTimeLocalValue(d.toISOString());
}

/** Normalize any ISO / date string for `<input type="date">`. */
export function toDateInputValue(value: string): string {
  const v = value.trim();
  if (!v) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v.slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Normalize any ISO / local string for `<input type="datetime-local">`. */
export function toDateTimeLocalValue(value: string): string {
  const v = value.trim();
  if (!v) return '';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return v;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(v) && !/[zZ]|[+-]\d{2}:\d{2}$/.test(v)) {
    return v.slice(0, 16);
  }
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v.slice(0, 16);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${h}:${min}`;
}

/**
 * Convert a date input (YYYY-MM-DD) or datetime-local value to RFC3339 for the API.
 * Date-only values use local start or end of day.
 */
export function dateInputToRFC3339(
  value: string,
  bound: 'start' | 'end' = 'start',
): string {
  const v = value.trim();
  if (!v) return '';
  if (v.includes('T')) {
    return datetimeLocalToRFC3339(v);
  }
  const parts = v.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return v;
  const [y, m, day] = parts;
  const d =
    bound === 'end'
      ? new Date(y, m - 1, day, 23, 59, 59, 999)
      : new Date(y, m - 1, day, 0, 0, 0, 0);
  return d.toISOString();
}

/** Convert `<input type="datetime-local">` value to RFC3339. */
export function datetimeLocalToRFC3339(value: string): string {
  const v = value.trim();
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toISOString();
}
