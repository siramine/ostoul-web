import { describe, expect, it } from 'vitest';
import {
  currentCalendarMonthDateRange,
  dateRangeToHubQuery,
  fuelCostsAligned,
  formatHubPeriod,
} from './reportingHubReconciliation';

describe('reportingHubReconciliation', () => {
  it('treats fuel costs within tolerance as aligned', () => {
    expect(fuelCostsAligned(1000, 1000.5)).toBe(true);
    expect(fuelCostsAligned(1000, 1002)).toBe(false);
  });

  it('formats hub period range with exclusive end', () => {
    const s = formatHubPeriod('2026-08-01T00:00:00Z', '2026-09-01T00:00:00Z', 'en-US');
    expect(s).toContain('2026');
    expect(s).toContain('–');
  });

  it('builds calendar month date range', () => {
    const { fromDate, toDate } = currentCalendarMonthDateRange(new Date('2026-08-19T12:00:00Z'));
    expect(fromDate).toBe('2026-08-01');
    expect(toDate).toBe('2026-08-31');
  });

  it('maps inclusive dates to exclusive hub query', () => {
    const q = dateRangeToHubQuery('2026-08-01', '2026-08-31');
    expect(q.from).toBe('2026-08-01T00:00:00.000Z');
    expect(q.to).toBe('2026-09-01T00:00:00.000Z');
  });
});
