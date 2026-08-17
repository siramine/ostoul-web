import { describe, expect, it } from 'vitest';
import {
  assignedVehicleIds,
  driverMapVehicles,
  orgChromeMode,
  scopeVehiclesForDriver,
} from './driverScope';

describe('orgChromeMode', () => {
  it('hides the switcher when there is a single org', () => {
    expect(orgChromeMode(1, false)).toBe('static');
    expect(orgChromeMode(1, true)).toBe('hidden');
    expect(orgChromeMode(0, true)).toBe('hidden');
  });

  it('keeps the switcher when the user has multiple orgs', () => {
    expect(orgChromeMode(2, true)).toBe('switcher');
    expect(orgChromeMode(2, false)).toBe('switcher');
  });
});

describe('assignedVehicleIds', () => {
  const fleet = [
    { id: 'v1', driverId: 'drv_1' },
    { id: 'v2', driverId: 'drv_2' },
    { id: 'v3', driverId: 'drv_1' },
    { id: 'v4' },
  ];

  it('takes roster assignments for the signed-in driver', () => {
    expect([...assignedVehicleIds({ driverId: 'drv_1', vehicles: fleet })].sort()).toEqual([
      'v1',
      'v3',
    ]);
  });

  it('adds current job vehicles even when they are not the roster unit', () => {
    const ids = assignedVehicleIds({
      driverId: 'drv_1',
      vehicles: fleet,
      jobVehicleIds: ['v2', '', undefined],
    });
    expect([...ids].sort()).toEqual(['v1', 'v2', 'v3']);
  });

  it('does not fall back to the tenant fleet when nothing is assigned', () => {
    expect(assignedVehicleIds({ driverId: 'missing', vehicles: fleet }).size).toBe(0);
    expect(scopeVehiclesForDriver(fleet, new Set()).map((v) => v.id)).toEqual([]);
  });
});

describe('driverMapVehicles', () => {
  const fleet = [
    { id: 'v1', driverId: 'drv_1' },
    { id: 'v2', driverId: 'drv_2' },
  ];

  it('leaves dispatcher lists unchanged', () => {
    expect(driverMapVehicles(fleet, { roles: ['Dispatcher'], driverId: 'drv_1' })).toEqual(fleet);
  });

  it('hides other drivers’ trucks', () => {
    expect(
      driverMapVehicles(fleet, { roles: ['Driver'], driverId: 'drv_1' }).map((v) => v.id),
    ).toEqual(['v1']);
  });
});
