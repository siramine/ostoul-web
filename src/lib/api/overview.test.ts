import { describe, expect, it } from 'vitest';
import { overviewToStatCards } from './overview';

describe('overviewToStatCards', () => {
  it('keeps zero KPIs with i18n source keys and no live/derived noise', () => {
    const cards = overviewToStatCards({
      activeVehicles: 0,
      activeTrips: 0,
      openAlerts: 0,
      distanceKm24h: 0,
    });
    expect(cards).toHaveLength(4);
    for (const c of cards) {
      expect(c.value).toBe('0');
      expect(c.delta).toBe('');
      expect(c.label).toMatch(/^overview\.kpi\./);
      expect(c.note).toMatch(/^overview\.kpi\./);
      expect(c.note.toLowerCase()).not.toMatch(/live|derived|from ostoul api/);
    }
  });

  it('still shows non-zero values without fake live deltas', () => {
    const cards = overviewToStatCards({
      activeVehicles: 3,
      activeTrips: 1,
      openAlerts: 2,
      distanceKm24h: 40,
    });
    expect(cards[0]?.value).toBe('3');
    expect(cards[3]?.value).toBe('40');
    expect(cards.every((c) => c.delta === '')).toBe(true);
  });
});
