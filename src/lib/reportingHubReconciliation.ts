/** Compare dashboard fuel spend to hub executive snapshot for the same period. */
export function fuelCostsAligned(dashboardCostMad: number, hubCostMad: number, toleranceMad = 1): boolean {
  return Math.abs(dashboardCostMad - hubCostMad) <= toleranceMad;
}

/** Inclusive calendar-month date range for `<input type="date">` (UTC). */
export function currentCalendarMonthDateRange(ref = new Date()): { fromDate: string; toDate: string } {
  const y = ref.getUTCFullYear();
  const m = ref.getUTCMonth();
  const fromDate = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const toDate = new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10);
  return { fromDate, toDate };
}

/** Map inclusive date inputs to hub API query (`to` is exclusive next-day UTC). */
export function dateRangeToHubQuery(fromDate: string, toDate: string): { from: string; to: string } {
  const from = new Date(`${fromDate}T00:00:00.000Z`).toISOString();
  const end = new Date(`${toDate}T00:00:00.000Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  return { from, to: end.toISOString() };
}

export function formatHubPeriod(start?: string, end?: string, locale?: string): string {
  if (!start || !end) return '';
  const loc = locale || undefined;
  const a = new Date(start).toLocaleDateString(loc);
  const endInclusive = new Date(end);
  endInclusive.setUTCDate(endInclusive.getUTCDate() - 1);
  const b = endInclusive.toLocaleDateString(loc);
  return `${a} – ${b}`;
}

export interface HubSpendSummary {
  totalCostMad: number;
  fuelCostMad: number;
  maintenanceCostMad?: number;
  currency: string;
  source: string;
  periodStart?: string;
  periodEnd?: string;
}

export interface HubFuelReconciliation {
  dashboardCostMad: number;
  hubCostMad: number;
  currency: string;
  source: string;
  periodStart?: string;
  periodEnd?: string;
  aligned: boolean;
}

export interface HubMaintenanceReconciliation {
  hubTotalMad: number;
  workOrderCount: number;
  currency: string;
  source: string;
  periodStart?: string;
  periodEnd?: string;
  monthTotalMad?: number;
  monthLabel?: string;
}
