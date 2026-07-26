import { api, ensureSession, type ApiOverviewStats, type ApiPosition } from '../lib/api/client';
import {
  mapAlert,
  mapDevice,
  mapGeofence,
  mapTrip,
  mapVehicle,
} from '../lib/api/mappers';
import { overviewToStatCards } from '../lib/api/overview';
import type { Alert, AlertRule, Device, Trip, Vehicle } from '../data/types';
import type { Geofence } from '../data/domains';
import type { StatCard } from '../data/types';

export interface BootstrappedCore {
  vehicles: Vehicle[];
  alerts: Alert[];
  overviewStats: ApiOverviewStats;
  overviewStatCards: StatCard[];
  email: string;
  plateByVehicle: Record<string, string>;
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

/** Overview shell only: auth → vehicles → positions → stats → recent alerts. */
export async function bootstrapCoreFromApi(): Promise<BootstrappedCore> {
  const user = await ensureSession();

  const vehiclesPage = await api.listVehicles();
  const positions = await api.listPositions();
  const { byVehicle, byDevice } = indexPositions(positions.items || []);

  const plateByVehicle = platesFromVehicles(vehiclesPage.items || []);
  const vehicles = (vehiclesPage.items || []).map((v) => {
    const pos =
      byVehicle[v.id] || (v.deviceId ? byDevice[v.deviceId] : undefined);
    return mapVehicle(v, {
      position: pos,
      fleetName: v.fleetId || undefined,
      deviceSerial: v.deviceId || undefined,
    });
  });

  const stats = await api.overviewStats();
  // Overview only shows a short recent list — don't pull the whole alerts table.
  const alertsPage = await api.listAlerts(12);
  const alerts = (alertsPage.items || []).map((a) =>
    mapAlert(a, plateByVehicle),
  );

  return {
    vehicles,
    alerts,
    overviewStats: stats,
    overviewStatCards: overviewToStatCards(stats),
    email: user.email,
    plateByVehicle,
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
  pageSize = 50,
): Promise<Alert[]> {
  const res = await api.listAlerts(pageSize);
  return (res.items || []).map((a) => mapAlert(a, plateByVehicle));
}

export async function loadAlertRulesFromApi(): Promise<AlertRule[]> {
  const res = await api.listAlertRules();
  return (res.items || []).map((r) => ({
    id: r.id,
    name: r.name,
    cond: `${r.ruleType} · threshold ${r.threshold}`,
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
    const mapped = mapVehicle(
      {
        id: v.id,
        tenantId: '',
        plate: v.plate,
        model: v.model,
        status: v.status,
        deviceId: v.device,
        updatedAt: pos.recordedAt,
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
      group: v.group,
      cls: v.cls,
      odo: v.odo,
      fuel: v.fuel,
    };
  });
}

export { platesFromVehicles };
