import { describe, expect, it } from 'vitest';
import type { ApiPosition } from '../lib/api/client';
import type { Vehicle } from '../data/types';
import { applyPositionsBatch } from './bootstrapApi';

function vehicle(partial: Partial<Vehicle> & Pick<Vehicle, 'id'>): Vehicle {
  return {
    plate: partial.id,
    driver: '—',
    status: 'parked',
    speed: 0,
    heading: 0,
    fuel: 0,
    odo: 0,
    city: '—',
    addr: '—',
    updated: '—',
    device: `dev-${partial.id}`,
    model: '—',
    group: '—',
    cls: 'van',
    lat: 33.5,
    lng: -7.6,
    x: 0,
    y: 0,
    ...partial,
  };
}

function position(
  partial: Partial<ApiPosition> & Pick<ApiPosition, 'deviceId' | 'lat' | 'lng'>,
): ApiPosition {
  return {
    id: `pos-${partial.deviceId}`,
    tenantId: 't1',
    speedKmh: 0,
    heading: 0,
    recordedAt: new Date().toISOString(),
    receivedAt: new Date().toISOString(),
    ...partial,
  };
}

describe('applyPositionsBatch', () => {
  it('applies multiple positions in one pass and skips unknowns', () => {
    const vehicles = [
      vehicle({ id: 'v1', device: 'd1', lat: 1, lng: 1 }),
      vehicle({ id: 'v2', device: 'd2', lat: 2, lng: 2 }),
    ];
    const positions = [
      position({
        deviceId: 'd1',
        vehicleId: 'v1',
        lat: 10,
        lng: 20,
        speedKmh: 40,
      }),
      position({
        deviceId: 'unknown',
        vehicleId: 'missing',
        lat: 0,
        lng: 0,
      }),
      position({
        deviceId: 'd2',
        vehicleId: 'v2',
        lat: 30,
        lng: 40,
        speedKmh: 0,
      }),
    ];

    const { vehicles: next, changed, updated } = applyPositionsBatch(
      vehicles,
      positions,
    );

    expect(changed).toBe(true);
    expect(updated).toHaveLength(2);
    expect(next[0]!.lat).toBe(10);
    expect(next[0]!.lng).toBe(20);
    expect(next[1]!.lat).toBe(30);
    expect(next[1]!.lng).toBe(40);
  });

  it('returns unchanged reference when nothing matches', () => {
    const vehicles = [vehicle({ id: 'v1' })];
    const { vehicles: next, changed } = applyPositionsBatch(vehicles, [
      position({
        deviceId: 'nope',
        vehicleId: 'nope',
        lat: 1,
        lng: 2,
      }),
    ]);
    expect(changed).toBe(false);
    expect(next).toBe(vehicles);
  });
});
