import { describe, expect, it, vi } from 'vitest';
import type { Vehicle } from '../data/types';
import type { OstoulContextValue } from './OstoulProvider';
import { buildCmdkResults } from './viewModels';

function vehicle(partial: Partial<Vehicle> & Pick<Vehicle, 'id' | 'plate'>): Vehicle {
  return {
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

function stubApp(partial: Partial<OstoulContextValue>): OstoulContextValue {
  return {
    cmdkQuery: '',
    vehicles: [],
    navigate: vi.fn(),
    openVehicle: vi.fn(),
    openJob: vi.fn(),
    toggleDensity: vi.fn(),
    toggleTheme: vi.fn(),
    closeCmdk: vi.fn(),
    apiConnected: true,
    openForm: vi.fn(),
    refreshVehicles: vi.fn(),
    pushToast: vi.fn(),
    ...partial,
  } as OstoulContextValue;
}

describe('buildCmdkResults driver persona', () => {
  it('scopes vehicles and omits dispatcher fleet actions', () => {
    const results = buildCmdkResults(
      stubApp({
        apiUser: {
          userId: 'u1',
          tenantId: 'org',
          email: 'driver@atlas-transport.ma',
          roles: ['Driver'],
          driverId: 'drv_1',
        },
        vehicles: [
          vehicle({ id: 'v1', plate: '45219-A-6', driverId: 'drv_1' }),
          vehicle({ id: 'v2', plate: 'OTHER', driverId: 'drv_2' }),
        ],
      }),
      { jobs: [{ id: 'j1', reference: 'JOB-1', vehicleId: 'v1' }] },
    );
    const labels = results.map((r) => r.label);
    expect(labels).toContain('Live Map');
    expect(labels).toContain('JOB-1');
    expect(labels.some((l) => l.includes('45219-A-6'))).toBe(true);
    expect(labels.some((l) => l.includes('OTHER'))).toBe(false);
    expect(labels).not.toContain('Add vehicle');
    expect(labels).not.toContain('Toggle density mode');
    expect(labels).not.toContain('Export overview report');
  });

  it('keeps dispatcher fleet actions', () => {
    const density = buildCmdkResults(
      stubApp({
        cmdkQuery: 'density',
        apiUser: {
          userId: 'u2',
          tenantId: 'org',
          email: 'dispatcher@atlas-transport.ma',
          roles: ['Dispatcher'],
        },
        vehicles: [vehicle({ id: 'v1', plate: '45219-A-6', driverId: 'drv_1' })],
      }),
    );
    expect(density.map((r) => r.label)).toContain('Toggle density mode');

    const add = buildCmdkResults(
      stubApp({
        cmdkQuery: 'Add vehicle',
        apiUser: {
          userId: 'u2',
          tenantId: 'org',
          email: 'dispatcher@atlas-transport.ma',
          roles: ['Dispatcher'],
        },
        vehicles: [],
      }),
    );
    expect(add.map((r) => r.label)).toContain('Add vehicle');
  });
});
