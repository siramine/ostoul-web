import type {
  Alert,
  AlertSeverity,
  AlertStatus,
  Device,
  DeviceState,
  Trip,
  TripStatus,
  Vehicle,
  VehicleStatus,
} from '../../data/types';
import type { Geofence } from '../../data/domains';
import type {
  ApiAlert,
  ApiDevice,
  ApiGeofence,
  ApiPosition,
  ApiTrip,
  ApiVehicle,
} from './client';

/** Project WGS84 approx Morocco bbox into the prototype map's 0–100 plane. */
export function latLngToMap(lat: number, lng: number): { x: number; y: number } {
  const latMin = 27.5;
  const latMax = 36.0;
  const lngMin = -10.0;
  const lngMax = -1.0;
  const x = ((lng - lngMin) / (lngMax - lngMin)) * 100;
  const y = ((latMax - lat) / (latMax - latMin)) * 100;
  return {
    x: Math.min(95, Math.max(5, x)),
    y: Math.min(95, Math.max(5, y)),
  };
}

/** Inverse of latLngToMap — used when catalog rows only carry prototype x/y. */
export function mapToLatLng(x: number, y: number): { lat: number; lng: number } {
  const latMin = 27.5;
  const latMax = 36.0;
  const lngMin = -10.0;
  const lngMax = -1.0;
  const lng = lngMin + (x / 100) * (lngMax - lngMin);
  const lat = latMax - (y / 100) * (latMax - latMin);
  return { lat, lng };
}

function hashUnit(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return (h % 1000) / 1000;
}

function relativeTime(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '—';
  const sec = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.round(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.round(sec / 3600)}h ago`;
  return `${Math.round(sec / 86400)}d ago`;
}

const VEHICLE_STATUSES: VehicleStatus[] = [
  'moving',
  'idling',
  'parked',
  'offline',
  'maintenance',
  'critical',
];

function attrNumber(
  attrs: Record<string, unknown> | undefined,
  ...keys: string[]
): number | undefined {
  if (!attrs) return undefined;
  for (const key of keys) {
    const raw = attrs[key];
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    if (typeof raw === 'string' && raw.trim() !== '') {
      const n = Number(raw);
      if (Number.isFinite(n)) return n;
    }
  }
  return undefined;
}

function attrString(
  attrs: Record<string, unknown> | undefined,
  ...keys: string[]
): string | undefined {
  if (!attrs) return undefined;
  for (const key of keys) {
    const raw = attrs[key];
    if (typeof raw === 'string' && raw.trim()) return raw;
  }
  return undefined;
}

export function mapVehicle(
  v: ApiVehicle,
  opts?: {
    position?: ApiPosition;
    fleetName?: string;
    driverName?: string;
    deviceSerial?: string;
  },
): Vehicle {
  const status = (VEHICLE_STATUSES.includes(v.status as VehicleStatus)
    ? v.status
    : 'offline') as VehicleStatus;
  const pos = opts?.position;
  const attrs = pos?.attributes;
  const lat = pos ? pos.lat : null;
  const lng = pos ? pos.lng : null;
  // Keep prototype x/y for any remaining %-based panes.
  const { x, y } =
    lat != null && lng != null
      ? latLngToMap(lat, lng)
      : {
          x: 8 + hashUnit(v.id) * 12,
          y: 88 + hashUnit(v.id + 'y') * 6,
        };
  const city =
    v.city ||
    pos?.city ||
    attrString(attrs, 'city') ||
    '—';
  const odo =
    v.odo ??
    pos?.odo ??
    attrNumber(attrs, 'odometer', 'odo') ??
    0;
  const fuel =
    v.fuel ??
    pos?.fuel ??
    attrNumber(attrs, 'fuel') ??
    0;
  const recordedAt = pos?.recordedAt;
  return {
    id: v.id,
    plate: v.plate,
    model: v.model || '—',
    vin: v.vin || undefined,
    fuelType: v.fuelType || undefined,
    year: v.year || undefined,
    color: v.color || undefined,
    notes: v.notes || undefined,
    photoUrl: v.photoUrl || undefined,
    classId: v.classId || undefined,
    groupId: v.groupId || undefined,
    driver: opts?.driverName || '—',
    driverId: v.driverId || undefined,
    group: opts?.fleetName || '—',
    cls: '—',
    status,
    speed: pos?.speedKmh ?? 0,
    heading: pos?.heading ?? 0,
    city,
    odo,
    fuel,
    device: opts?.deviceSerial || v.deviceId || '—',
    addr: pos ? `${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}` : '—',
    updated: relativeTime(recordedAt || v.updatedAt),
    recordedAt,
    lat,
    lng,
    x,
    y,
    hitchAssetId: v.hitchAssetId || undefined,
    schoolPositionSource: v.schoolPositionSource || undefined,
    deletedAt: v.deletedAt || undefined,
    branchId: v.branchId || undefined,
  };
}

export function mapAlert(
  a: ApiAlert,
  plateByVehicle: Record<string, string> = {},
): Alert {
  const plate =
    a.plate ||
    (a.vehicleId && plateByVehicle[a.vehicleId]) ||
    a.vehicleId ||
    '—';
  const fleetDriver = a.driverName?.trim() || '';
  const driver =
    fleetDriver ||
    (a.customerId?.trim() ? a.customerId.trim() : '') ||
    '—';
  const city = a.city?.trim() || '—';
  const location = a.location?.trim() || city || a.vehicleId || '—';
  return {
    id: a.id,
    sev: a.severity as AlertSeverity,
    type: a.type,
    plate,
    driver,
    city,
    location,
    time: relativeTime(a.time || a.createdAt),
    status: a.status as AlertStatus,
    assigned: a.assignedTo || null,
    createdAt: a.createdAt || a.time,
    acknowledgedAt: a.acknowledgedAt ?? null,
    resolvedAt: a.resolvedAt ?? null,
    acknowledgedBy: a.acknowledgedBy ?? null,
    resolvedBy: a.resolvedBy ?? null,
    notes: a.notes || '',
    vehicleId: a.vehicleId || undefined,
    rentalAgreementId: a.rentalAgreementId || undefined,
    customerId: a.customerId || undefined,
  };
}

export function mapTrip(
  t: ApiTrip,
  plateByVehicle: Record<string, string> = {},
): Trip {
  const status = (['active', 'completed', 'interrupted', 'invalid'].includes(t.status)
    ? t.status
    : 'completed') as TripStatus;
  const plate = t.plate || plateByVehicle[t.vehicleId] || t.vehicleId;
  const dur =
    t.duration ||
    formatDurationMs(
      Number.isFinite(Date.parse(t.endedAt || ''))
        ? Date.parse(t.endedAt!) - Date.parse(t.startedAt)
        : status === 'active'
          ? Date.now() - Date.parse(t.startedAt)
          : Number.NaN,
    );
  const maxSpeed =
    t.maxSpeedKmh != null && t.maxSpeedKmh > 0
      ? `${Math.round(t.maxSpeedKmh)} km/h`
      : '—';
  const fleetDriver = t.driverName?.trim() || '';
  const driver =
    fleetDriver ||
    (t.customerId?.trim() ? t.customerId.trim() : '') ||
    '—';
  return {
    id: t.id,
    plate,
    driver,
    from: t.from?.trim() || '—',
    to: t.to?.trim() || '—',
    start: relativeTime(t.startedAt),
    dist: `${(t.distanceKm ?? 0).toFixed(1)} km`,
    dur,
    maxSpeed,
    harsh: t.harshEvents ?? 0,
    status,
    startedAt: t.startedAt,
    endedAt: t.endedAt,
    rentalAgreementId: t.rentalAgreementId || undefined,
    customerId: t.customerId || undefined,
  };
}

function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const totalMin = Math.round(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  const s = Math.max(0, Math.round(ms / 1000));
  return `${s}s`;
}

const DEVICE_STATES: DeviceState[] = [
  'online',
  'delayed',
  'offline',
  'unassigned',
  'updating',
  'failed',
];

export function mapDevice(
  d: ApiDevice,
  plateByVehicle: Record<string, string> = {},
): Device {
  const state = (DEVICE_STATES.includes(d.state as DeviceState)
    ? d.state
    : 'offline') as DeviceState;
  return {
    id: d.id,
    imei: d.imei,
    serial: d.serial || d.id,
    model: d.model || '—',
    vehicle: (d.vehicleId && plateByVehicle[d.vehicleId]) || d.vehicleId || '—',
    vehicleId: d.vehicleId || '',
    state,
    mapped: Boolean(d.mapped),
    lastMsg: d.lastMessageAt ? relativeTime(d.lastMessageAt) : '—',
    firmware: d.firmware || '—',
    // VCS-backed only — never invent client-side values.
    signal: typeof d.signal === 'number' ? d.signal : null,
    battery: typeof d.battery === 'number' ? d.battery : null,
    extPower: typeof d.extPower === 'boolean' ? d.extPower : null,
    diagUpdatedAt: typeof d.diagUpdatedAt === 'string' ? d.diagUpdatedAt : null,
  };
}

export function mapGeofence(g: ApiGeofence): Geofence {
  const lat = g.centerLat ?? null;
  const lng = g.centerLng ?? null;
  const { x, y } =
    lat != null && lng != null ? latLngToMap(lat, lng) : { x: 50, y: 50 };
  const fallback = mapToLatLng(x, y);
  return {
    id: g.id,
    name: g.name,
    category: 'ops',
    shape: g.shape,
    groups: '—',
    entryRule: 'notify',
    exitRule: 'notify',
    active: g.active,
    x,
    y,
    lat: lat ?? fallback.lat,
    lng: lng ?? fallback.lng,
    radius: g.radiusM,
    ring: g.ring?.map((p) => ({ lat: p.lat, lng: p.lng })),
  };
}
