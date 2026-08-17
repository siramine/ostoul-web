import {
  api,
  type ApiOverviewStats,
  type ApiPosition,
  type ApiVehicle,
  type AuthUser,
} from '../lib/api/client';
import {
  mapAlert,
  mapDevice,
  mapGeofence,
  mapTrip,
  mapVehicle,
} from '../lib/api/mappers';
import { overviewToStatCards } from '../lib/api/overview';
import type { Alert, AlertRule, Device, Trip, Vehicle, VehicleStatus } from '../data/types';
import { formatAlertRuleCond } from '../lib/alerts/rules';
import type { Geofence } from '../data/domains';
import type { StatCard } from '../data/types';

export interface BootstrappedCore {
  vehicles: Vehicle[];
  alerts: Alert[];
  overviewStats: ApiOverviewStats;
  overviewStatCards: StatCard[];
  user: AuthUser;
  plateByVehicle: Record<string, string>;
  fleetNames: Record<string, string>;
}

/** fleetId → display name for map group filters and vehicle rows. */
export async function loadFleetNames(): Promise<Record<string, string>> {
  try {
    const res = await api.listFleets();
    const out: Record<string, string> = {};
    for (const f of res.items || []) {
      if (f.id && f.name) out[f.id] = f.name;
    }
    return out;
  } catch {
    return {};
  }
}

export function fleetLabel(
  fleetId: string | undefined,
  fleetNames: Record<string, string>,
): string | undefined {
  if (!fleetId) return undefined;
  return fleetNames[fleetId] || fleetId;
}

export function mapVehiclesWithFleets(
  items: ApiVehicle[],
  fleetNames: Record<string, string>,
  positions?: {
    byVehicle: Record<string, ApiPosition>;
    byDevice: Record<string, ApiPosition>;
  },
): Vehicle[] {
  return items.map((v) => {
    const pos = positions
      ? positions.byVehicle[v.id] ||
        (v.deviceId ? positions.byDevice[v.deviceId] : undefined)
      : undefined;
    return mapVehicle(v, {
      position: pos,
      fleetName: fleetLabel(v.fleetId, fleetNames),
      deviceSerial: v.deviceId || undefined,
    });
  });
}

function indexPositions(items: ApiPosition[]) {
  const byVehicle: Record<string, ApiPosition> = {};
  const byDevice: Record<string, ApiPosition> = {};
  for (const p of items) {
    if (p.vehicleId) byVehicle[p.vehicleId] = p;
    byDevice[p.deviceId] = p;
  }
  return { byVehicle, byDevice };
}

function platesFromVehicles(
  vehicles: { id: string; plate: string }[],
): Record<string, string> {
  const plateByVehicle: Record<string, string> = {};
  for (const v of vehicles) plateByVehicle[v.id] = v.plate;
  return plateByVehicle;
}

/**
 * Apply many live positions in one pass using id/device indexes.
 * Last write wins per vehicle when the batch contains duplicates.
 */
export function applyPositionsBatch(
  vehicles: Vehicle[],
  positions: Iterable<ApiPosition>,
): { vehicles: Vehicle[]; changed: boolean; updated: Vehicle[] } {
  const byId = new Map<string, number>();
  const byDevice = new Map<string, number>();
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i]!;
    byId.set(v.id, i);
    if (v.device) byDevice.set(v.device, i);
  }

  let next = vehicles;
  let changed = false;
  const updated: Vehicle[] = [];

  for (const pos of positions) {
    let idx: number | undefined;
    if (pos.vehicleId) idx = byId.get(pos.vehicleId);
    if (idx == null && pos.deviceId) idx = byDevice.get(pos.deviceId);
    if (idx == null) continue;
    if (!changed) {
      next = vehicles.slice();
      changed = true;
    }
    const applied = applyPositionToVehicle(next[idx]!, pos);
    next[idx] = applied;
    updated.push(applied);
  }

  return { vehicles: next, changed, updated };
}

/** Merge a single position onto an existing vehicle row. */
export function applyPositionToVehicle(
  v: Vehicle,
  pos: ApiPosition,
): Vehicle {
  // Live SSE has no status field — derive motion from speed unless ops override
  // or the fix itself is stale (last update aged out).
  const ign = ignitionFromPosition(pos);
  const liveStatus =
    v.status === 'maintenance' || v.status === 'critical'
      ? v.status
      : isPositionStale(pos.recordedAt)
        ? 'offline'
        : deriveStatusFromSpeed(pos.speedKmh ?? 0, ign);
  const mapped = mapVehicle(
    {
      id: v.id,
      tenantId: '',
      plate: v.plate,
      model: v.model,
      status: liveStatus,
      deviceId: v.device,
      branchId: v.branchId,
      updatedAt: pos.recordedAt,
      city: v.city !== '—' ? v.city : undefined,
      odo: v.odo || undefined,
      fuel: v.fuel || undefined,
    },
    {
      position: pos,
      fleetName: v.group,
      deviceSerial: v.device,
      driverName: v.driver,
    },
  );
  return {
    ...v,
    ...mapped,
    driver: v.driver,
    driverId: v.driverId,
    group: v.group,
    cls: v.cls,
    rentalCustomerId: pos.customerId || undefined,
    rentalAgreementId: pos.rentalAgreementId || undefined,
  };
}

function ignitionFromPosition(pos: ApiPosition): boolean | null {
  const raw = pos.attributes?.ignition;
  if (typeof raw === 'boolean') return raw;
  return null;
}

/** Matches API DefaultStaleAfter (3 minutes). */
export const POSITION_STALE_MS = 3 * 60 * 1000;

export function isPositionStale(recordedAt?: string, nowMs = Date.now()): boolean {
  if (!recordedAt) return true;
  const t = Date.parse(recordedAt);
  if (Number.isNaN(t)) return true;
  return nowMs - t > POSITION_STALE_MS;
}

/** Mirror API motion thresholds (speed > 5 → moving). */
export function deriveStatusFromSpeed(
  speedKmh: number,
  ignition?: boolean | null,
): VehicleStatus {
  if (speedKmh > 5) return 'moving';
  if (ignition === true || (ignition == null && speedKmh > 0)) return 'idling';
  return 'parked';
}

/** Overview shell only: vehicles → positions → stats → recent alerts. Caller must already be authenticated. */
export async function bootstrapCoreFromApi(
  user: AuthUser,
): Promise<BootstrappedCore> {
  const [vehiclesPage, positions, fleetNames] = await Promise.all([
    api.listAllVehicles(500),
    api.listPositions(),
    loadFleetNames(),
  ]);
  const indexed = indexPositions(positions.items || []);

  const plateByVehicle = platesFromVehicles(vehiclesPage.items || []);
  const vehicles = mapVehiclesWithFleets(
    vehiclesPage.items || [],
    fleetNames,
    indexed,
  );

  let stats: ApiOverviewStats = {
    activeVehicles: 0,
    activeTrips: 0,
    openAlerts: 0,
    distanceKm24h: 0,
  };
  try {
    stats = await api.overviewStats();
  } catch {
    /* Pro-only analytics entitlement — keep zeroed overview cards on starter */
  }
  // Overview only shows a short recent list — don't pull the whole alerts table.
  const alertsPage = await api.listAlerts({ pageSize: 12 });
  const alerts = (alertsPage.items || []).map((a) =>
    mapAlert(a, plateByVehicle),
  );

  return {
    vehicles,
    alerts,
    overviewStats: stats,
    overviewStatCards: overviewToStatCards(stats),
    user,
    plateByVehicle,
    fleetNames,
  };
}

export async function loadTripsFromApi(
  plateByVehicle: Record<string, string>,
): Promise<Trip[]> {
  const res = await api.listTrips();
  return (res.items || []).map((t) => mapTrip(t, plateByVehicle));
}

export async function loadDevicesFromApi(
  plateByVehicle: Record<string, string>,
): Promise<Device[]> {
  const res = await api.listDevices();
  return (res.items || []).map((d) => mapDevice(d, plateByVehicle));
}

export async function loadGeofencesFromApi(): Promise<Geofence[]> {
  const res = await api.listGeofences();
  return (res.items || []).map(mapGeofence);
}

export async function loadAlertsFromApi(
  plateByVehicle: Record<string, string>,
  opts: { page?: number; pageSize?: number; status?: string } = {},
): Promise<{ items: Alert[]; total: number }> {
  const res = await api.listAlerts(opts);
  return {
    items: (res.items || []).map((a) => mapAlert(a, plateByVehicle)),
    total: res.total ?? (res.items || []).length,
  };
}

export async function loadAlertRulesFromApi(): Promise<AlertRule[]> {
  const res = await api.listAlertRules();
  return (res.items || []).map((r) => ({
    id: r.id,
    name: r.name,
    cond: formatAlertRuleCond(r.ruleType, r.threshold),
    sev: 'warning' as const,
    scope: 'Fleet',
    active: r.active,
    ruleType: r.ruleType,
    threshold: r.threshold,
  }));
}

export async function refreshPositionsOnto(
  vehicles: Vehicle[],
): Promise<Vehicle[]> {
  const positions = await api.listPositions();
  const { byVehicle, byDevice } = indexPositions(positions.items || []);
  return vehicles.map((v) => {
    const pos = byVehicle[v.id] || byDevice[v.device] || byDevice[v.id];
    if (!pos) return v;
    return applyPositionToVehicle(v, pos);
  });
}

export { platesFromVehicles };
