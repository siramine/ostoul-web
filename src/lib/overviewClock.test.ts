import { describe, expect, it } from 'vitest';
import { ORG_TIMEZONE, latestRecordedAt, overviewUpdated } from './overviewClock';

describe('overviewUpdated', () => {
  const now = Date.parse('2026-08-17T15:00:00Z');

  it('says just now only when the stamp is under 45s old', () => {
    expect(overviewUpdated('2026-08-17T14:59:30Z', now).kind).toBe('justNow');
    expect(overviewUpdated('2026-08-17T14:58:00Z', now)).toEqual({
      kind: 'minutes',
      minutes: 2,
    });
  });

  it('does not invent just now when there is no stamp', () => {
    expect(overviewUpdated(undefined, now)).toEqual({ kind: 'none' });
  });

  it('uses org timezone constant (not a hardcoded just-now subtitle)', () => {
    expect(ORG_TIMEZONE).toBe('Africa/Casablanca');
  });
});

describe('latestRecordedAt', () => {
  it('picks the newest vehicle position', () => {
    expect(
      latestRecordedAt([
        { recordedAt: '2026-08-17T10:00:00Z' },
        { recordedAt: '2026-08-17T12:00:00Z' },
        {},
      ]),
    ).toBe('2026-08-17T12:00:00Z');
  });
});
