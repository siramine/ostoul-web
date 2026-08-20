import { describe, expect, it } from 'vitest';
import { hasNavEntitlement, navItemEntitlement } from './navEntitlements';

describe('navEntitlements', () => {
  it('maps core nav items to D12 entitlements', () => {
    expect(navItemEntitlement('map')).toBe('fleet');
    expect(navItemEntitlement('alerts')).toBe('alerts');
    expect(navItemEntitlement('trips')).toBe('trips');
    expect(navItemEntitlement('jobs')).toBe('dispatch');
    expect(navItemEntitlement('dispatchSettings')).toBe('dispatch');
    expect(navItemEntitlement('overview')).toBeUndefined();
  });

  it('allows items without a gate and denies missing entitlements', () => {
    expect(hasNavEntitlement(['fleet'], 'overview')).toBe(true);
    expect(hasNavEntitlement(['fleet'], 'map')).toBe(true);
    expect(hasNavEntitlement(['alerts'], 'map')).toBe(false);
    expect(hasNavEntitlement(undefined, 'jobs')).toBe(false);
  });
});
