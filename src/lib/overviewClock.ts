/** Tenant default until GET /orgs exposes timezone. Atlas / Morocco ops. */
export const ORG_TIMEZONE = 'Africa/Casablanca';

export function latestRecordedAt(
  vehicles: Array<{ recordedAt?: string }>,
): string | undefined {
  let best = 0;
  let iso: string | undefined;
  for (const v of vehicles) {
    if (!v.recordedAt) continue;
    const t = Date.parse(v.recordedAt);
    if (!Number.isNaN(t) && t >= best) {
      best = t;
      iso = v.recordedAt;
    }
  }
  return iso;
}

export type OverviewUpdated =
  | { kind: 'justNow' }
  | { kind: 'minutes'; minutes: number }
  | { kind: 'hours'; hours: number }
  | { kind: 'at'; at: string }
  | { kind: 'none' };

export function formatInOrgTimezone(
  ms: number,
  timeZone = ORG_TIMEZONE,
): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString();
  }
}

/**
 * Relative clock for Overview. “just now” only when the stamp is under ~45s old.
 */
export function overviewUpdated(
  iso: string | undefined,
  now = Date.now(),
  timeZone = ORG_TIMEZONE,
): OverviewUpdated {
  if (!iso) return { kind: 'none' };
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return { kind: 'none' };
  const sec = Math.max(0, Math.round((now - t) / 1000));
  if (sec < 45) return { kind: 'justNow' };
  if (sec < 3600) return { kind: 'minutes', minutes: Math.max(1, Math.round(sec / 60)) };
  if (sec < 86400) return { kind: 'hours', hours: Math.max(1, Math.round(sec / 3600)) };
  return { kind: 'at', at: formatInOrgTimezone(t, timeZone) };
}
