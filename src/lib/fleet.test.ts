import { describe, expect, it } from 'vitest';
import type { Vehicle } from '../data/types';
import {
  fleetCountSplit,
  fleetSize,
  fleetStatusSegments,
  isCountedVehicle,
  overviewDonutCenter,
  positionedCount,
  unpairedDeviceCount,
} from './fleet';

function vehicle(partial: Partial<Vehicle> & Pick<Vehicle, 'id'>): Vehicle {
  return {
    plate: partial.id,
    model: 'Truck',
    driver: '—',
    group: '—',
    cls: '—',
    status: 'offline',
    speed: 0,
    heading: 0,
    city: '—',
    odo: 0,
    fuel: 0,
    device: '—',
    addr: '—',
    updated: '—',
    lat: null,
    lng: null,
    x: 0,
    y: 0,
    ...partial,
  };
}

describe('fleetSize', () => {
  it('counts vehicles and skips deleted rows', () => {
    expect(
      fleetSize([
        vehicle({ id: 'a' }),
        vehicle({ id: 'b' }),
        vehicle({ id: 'gone', deletedAt: '2026-01-01T00:00:00Z' }),
      ]),
    ).toBe(2);
  });

  it('does not treat unpaired devices as vehicles', () => {
    expect(unpairedDeviceCount([{ vehicleId: '', mapped: false }, { vehicleId: 'v1' }])).toBe(1);
    expect(isCountedVehicle({ deletedAt: undefined })).toBe(true);
  });
});

describe('fleetStatusSegments', () => {
  it('sums to fleet size (8 vehicles stay 8, not a 9th device row)', () => {
    const vehicles = Array.from({ length: 8 }, (_, i) =>
      vehicle({ id: `v${i}`, status: 'offline' }),
    );
    const segs = fleetStatusSegments(vehicles);
    expect(segs.reduce((a, s) => a + s.count, 0)).toBe(8);
    expect(segs.find((s) => s.label === 'Offline')?.count).toBe(8);
  });

  it('buckets unknown status as offline so the donut total still matches', () => {
    const segs = fleetStatusSegments([
      vehicle({ id: 'a', status: 'moving' }),
      vehicle({ id: 'b', status: 'offline' }),
    ]);
    expect(segs.reduce((a, s) => a + s.count, 0)).toBe(2);
  });
});

describe('positionedCount', () => {
  it('only counts vehicles with a map fix', () => {
    expect(
      positionedCount([
        vehicle({ id: 'a', lat: 33.5, lng: -7.6 }),
        vehicle({ id: 'b', lat: null, lng: null }),
        vehicle({ id: 'c', lat: 33.6, lng: -7.5 }),
      ]),
    ).toBe(2);
  });
});

describe('fleetCountSplit', () => {
  it('flags list vs in-view mismatch', () => {
    expect(fleetCountSplit(5, 8)).toEqual({ inView: 5, fleet: 8, split: true });
    expect(fleetCountSplit(8, 8).split).toBe(false);
  });
});

describe('overviewDonutCenter', () => {
  it('shows 0 when every vehicle is offline (does not use distTotal as Active)', () => {
    const segs = fleetStatusSegments(
      Array.from({ length: 8 }, (_, i) => vehicle({ id: `v${i}`, status: 'offline' })),
    );
    expect(overviewDonutCenter(segs)).toEqual({
      value: 0,
      labelKey: 'overview.donutOffline',
    });
    expect(segs.reduce((a, s) => a + s.count, 0)).toBe(8);
  });
});
