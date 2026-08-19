import { statusRaw } from '../data/fleet';
import type { Device, StatusSegment, Vehicle, VehicleStatus } from '../data/types';

const SEGMENT_STATUS: Record<string, VehicleStatus> = {
  Moving: 'moving',
  Idling: 'idling',
  Parked: 'parked',
  Offline: 'offline',
  Maintenance: 'maintenance',
  Critical: 'critical',
};

/** Count a row as a vehicle only when it is an active vehicle record. */
export function isCountedVehicle(v: { deletedAt?: string }): boolean {
  return !v.deletedAt;
}

/** Fleet size used by Overview, Map “All”, reliability, and the donut total. */
export function fleetSize(vehicles: Array<{ deletedAt?: string }>): number {
  return vehicles.filter(isCountedVehicle).length;
}

export function hasMapPosition(v: { lat: number | null; lng: number | null }): boolean {
  return v.lat != null && v.lng != null && Number.isFinite(v.lat) && Number.isFinite(v.lng);
}

export function positionedCount(
  vehicles: Array<{ lat: number | null; lng: number | null; deletedAt?: string }>,
): number {
  return vehicles.filter((v) => isCountedVehicle(v) && hasMapPosition(v)).length;
}

/** Devices that are not paired to a vehicle — do not count them as fleet size. */
export function unpairedDeviceCount(
  devices: Array<Pick<Device, 'vehicleId' | 'mapped'>>,
): number {
  return devices.filter((d) => !d.vehicleId && d.mapped !== true).length;
}

const KNOWN_STATUS = new Set<VehicleStatus>([
  'moving',
  'idling',
  'parked',
  'offline',
  'maintenance',
  'critical',
]);

export function fleetStatusSegments(vehicles: Vehicle[]): StatusSegment[] {
  const counted = vehicles.filter(isCountedVehicle);
  const counts: Partial<Record<VehicleStatus, number>> = {};
  for (const v of counted) {
    const bucket = KNOWN_STATUS.has(v.status) ? v.status : 'offline';
    counts[bucket] = (counts[bucket] || 0) + 1;
  }
  return statusRaw.map((seg) => ({
    ...seg,
    count: counts[SEGMENT_STATUS[seg.label] || 'offline'] || 0,
  }));
}

export function fleetCountSplit(
  inView: number,
  fleet: number,
): { inView: number; fleet: number; split: boolean } {
  return { inView, fleet, split: inView !== fleet };
}

function isOfflineSegment(s: StatusSegment): boolean {
  return s.icon === 'wifi-off' || s.label.toLowerCase() === 'offline';
}

/** Center value is always the active count (0 when the fleet is all-offline). */
export function overviewDonutCenter(segments: StatusSegment[]): {
  value: number;
  labelKey: 'overview.donutActive' | 'overview.donutOffline' | 'overview.donutInFleet';
} {
  const distTotal = segments.reduce((a, s) => a + s.count, 0);
  const activeTotal = segments
    .filter((s) => !isOfflineSegment(s))
    .reduce((a, s) => a + s.count, 0);
  if (activeTotal > 0) {
    return { value: activeTotal, labelKey: 'overview.donutActive' };
  }
  if (distTotal > 0) {
    const offlineCount =
      segments.find((s) => isOfflineSegment(s))?.count ?? distTotal;
    return { value: offlineCount, labelKey: 'overview.donutOffline' };
  }
  return { value: 0, labelKey: 'overview.donutInFleet' };
}
