import type { CSSProperties } from 'react';
import type {
  AlertSeverity,
  AlertStatus,
  AppView,
  DeviceState,
  DriverStatus,
  LicenseStatus,
  MetaTriple,
  OtaCampaignStatus,
  StatusMeta,
  TripStatus,
  UserStatus,
  VehicleStatus,
  WorkOrderStatus,
} from '../data/types';

export const BUILT_VIEWS: AppView[] = [
  'overview',
  'map',
  'alerts',
  'trips',
  'trip',
  'jobs',
  'job',
  'inbox',
  'exceptions',
  'reliability',
  'onboarding',
  'install',
  'reports',
  'vehicle',
  'device',
  'driver',
  'vehicles',
  'drivers',
  'devices',
  'users',
  'audit',
  'apikeys',
  'maintenance',
  'fuelLogs',
  'ota',
  'otaDetail',
  'assets',
  'classes',
  'groups',
  'copairs',
  'compliance',
  'sites',
  'geofences',
  'webhooks',
  'models',
  'firmware',
  'sso',
  'billing',
  'flags',
  'gdpr',
  'dlq',
];

export const PARENT_VIEW: Partial<Record<AppView, AppView>> = {
  trip: 'trips',
  job: 'jobs',
  vehicle: 'vehicles',
  device: 'devices',
  driver: 'drivers',
  otaDetail: 'ota',
};

export const SUBS: Partial<Record<AppView, string>> = {
  overview: 'Live operational summary',
  map: 'Real-time fleet positions',
  trips: 'Completed and active trips',
  jobs: 'Dispatch jobs and assignments',
  inbox: 'Job-linked driver messages',
  exceptions: 'Late stops, offline units, compliance blocks',
  reliability: 'Device and position health',
  onboarding: 'Go-live checklist',
  install: 'Device installation checklist',
  reports: 'Scheduled executive reports',
  alerts: 'Live alert feed and rules',
  vehicles: 'Fleet vehicle registry',
  maintenance: 'Work orders and schedules',
  fuelLogs: 'Refill logs, variance tips and odometer',
  drivers: 'Driver roster, jobs and safety',
  devices: 'Telematics device fleet',
  ota: 'Over-the-air firmware rollouts',
  users: 'Users, roles and access',
  audit: 'System activity log',
  apikeys: 'Programmatic access keys',
  assets: 'Trailers, equipment and tracked assets',
  classes: 'Vehicle class definitions',
  groups: 'Operational vehicle groups',
  copairs: 'Co-driver pairings and history',
  compliance: 'IFTA, documents and compliance',
  sites: 'Depots, hubs and yards',
  geofences: 'Zones, rules and map editor',
  webhooks: 'Outbound event integrations',
  models: 'Device model catalog',
  firmware: 'Firmware releases and rollouts',
  sso: 'SSO, SAML and SCIM directory sync',
  billing: 'Plan and entitlements',
  flags: 'Feature flags and targeting',
  gdpr: 'Export, deletion and retention',
};

export function statusMeta(st: VehicleStatus | string): StatusMeta {
  const m: Record<VehicleStatus, StatusMeta> = {
    moving: {
      label: 'Moving',
      color: 'var(--green)',
      bg: 'var(--green-subtle)',
      icon: 'navigation',
    },
    idling: {
      label: 'Idling',
      color: 'var(--amber)',
      bg: 'var(--amber-subtle)',
      icon: 'clock',
    },
    parked: {
      label: 'Parked',
      color: 'var(--blue)',
      bg: 'var(--blue-subtle)',
      icon: 'parking',
    },
    offline: {
      label: 'Offline',
      color: 'var(--muted)',
      bg: 'var(--surface-2)',
      icon: 'wifi-off',
    },
    maintenance: {
      label: 'Maintenance',
      color: 'var(--violet)',
      bg: 'var(--violet-subtle)',
      icon: 'wrench',
    },
    critical: {
      label: 'Critical',
      color: 'var(--red)',
      bg: 'var(--red-subtle)',
      icon: 'triangle-alert',
    },
  };
  return m[st as VehicleStatus] ?? m.parked;
}

export function sevMeta(sv: AlertSeverity | string): StatusMeta {
  const m: Record<AlertSeverity, StatusMeta> = {
    critical: {
      label: 'Critical',
      color: 'var(--red)',
      bg: 'var(--red-subtle)',
      icon: 'octagon-alert',
    },
    warning: {
      label: 'Warning',
      color: 'var(--amber)',
      bg: 'var(--amber-subtle)',
      icon: 'triangle-alert',
    },
    info: {
      label: 'Info',
      color: 'var(--blue)',
      bg: 'var(--blue-subtle)',
      icon: 'info',
    },
  };
  return m[sv as AlertSeverity] ?? m.info;
}

export function compass(deg: number): string {
  const d = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return d[Math.round((deg % 360) / 45) % 8];
}

export function tripMeta(x: TripStatus | string): MetaTriple {
  const m: Record<TripStatus, MetaTriple> = {
    completed: ['Completed', 'var(--green)', 'var(--green-subtle)'],
    active: ['Active', 'var(--blue)', 'var(--blue-subtle)'],
    interrupted: ['Interrupted', 'var(--amber)', 'var(--amber-subtle)'],
    invalid: ['Invalid', 'var(--red)', 'var(--red-subtle)'],
  };
  return m[x as TripStatus] ?? m.completed;
}

export function driverMeta(x: DriverStatus | string): MetaTriple {
  const m: Record<DriverStatus, MetaTriple> = {
    driving: ['Driving', 'var(--green)', 'var(--green-subtle)'],
    'on-duty': ['On duty', 'var(--blue)', 'var(--blue-subtle)'],
    rest: ['Rest', 'var(--amber)', 'var(--amber-subtle)'],
    'off-duty': ['Off duty', 'var(--muted)', 'var(--surface-2)'],
  };
  return m[x as DriverStatus] ?? m['off-duty'];
}

export function deviceMeta(x: DeviceState | string): MetaTriple {
  const m: Record<DeviceState, MetaTriple> = {
    online: ['Online', 'var(--green)', 'var(--green-subtle)'],
    delayed: ['Delayed', 'var(--amber)', 'var(--amber-subtle)'],
    offline: ['Offline', 'var(--muted)', 'var(--surface-2)'],
    unassigned: ['Unassigned', 'var(--blue)', 'var(--blue-subtle)'],
    updating: ['Updating', 'var(--violet)', 'var(--violet-subtle)'],
    failed: ['Failed', 'var(--red)', 'var(--red-subtle)'],
  };
  return m[x as DeviceState] ?? m.offline;
}

export function mtMeta(x: WorkOrderStatus | string): MetaTriple {
  const m: Record<WorkOrderStatus, MetaTriple> = {
    scheduled: ['Scheduled', 'var(--blue)', 'var(--blue-subtle)'],
    'due-soon': ['Due soon', 'var(--amber)', 'var(--amber-subtle)'],
    overdue: ['Overdue', 'var(--red)', 'var(--red-subtle)'],
    'in-progress': ['In progress', 'var(--violet)', 'var(--violet-subtle)'],
    completed: ['Completed', 'var(--green)', 'var(--green-subtle)'],
    cancelled: ['Cancelled', 'var(--muted)', 'var(--surface-2)'],
  };
  return m[x as WorkOrderStatus] ?? m.scheduled;
}

export function jobMeta(x: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    draft: ['Draft', 'var(--muted)', 'var(--surface-2)'],
    unassigned: ['Unassigned', 'var(--amber)', 'var(--amber-subtle)'],
    assigned: ['Assigned', 'var(--violet)', 'var(--violet-subtle)'],
    in_progress: ['In progress', 'var(--blue)', 'var(--blue-subtle)'],
    completed: ['Completed', 'var(--green)', 'var(--green-subtle)'],
    cancelled: ['Cancelled', 'var(--muted)', 'var(--surface-2)'],
    failed: ['Failed', 'var(--red)', 'var(--red-subtle)'],
  };
  return m[x] ?? ['Unknown', 'var(--muted)', 'var(--surface-2)'];
}

export function otaMeta(x: OtaCampaignStatus | string): MetaTriple {
  const m: Record<OtaCampaignStatus, MetaTriple> = {
    scheduled: ['Scheduled', 'var(--blue)', 'var(--blue-subtle)'],
    running: ['Running', 'var(--green)', 'var(--green-subtle)'],
    paused: ['Paused', 'var(--amber)', 'var(--amber-subtle)'],
    completed: ['Completed', 'var(--green)', 'var(--green-subtle)'],
    failed: ['Failed', 'var(--red)', 'var(--red-subtle)'],
    cancelled: ['Cancelled', 'var(--muted)', 'var(--surface-2)'],
  };
  return m[x as OtaCampaignStatus] ?? m.scheduled;
}

export function userMeta(x: UserStatus | string): MetaTriple {
  const m: Record<UserStatus, MetaTriple> = {
    active: ['Active', 'var(--green)', 'var(--green-subtle)'],
    invited: ['Invited', 'var(--blue)', 'var(--blue-subtle)'],
    suspended: ['Suspended', 'var(--red)', 'var(--red-subtle)'],
  };
  return m[x as UserStatus] ?? m.active;
}

export function licenseMeta(x: LicenseStatus | string): MetaTriple {
  const m: Record<LicenseStatus, MetaTriple> = {
    valid: ['Valid', 'var(--green)', 'var(--green-subtle)'],
    expiring: ['Expiring', 'var(--amber)', 'var(--amber-subtle)'],
    expired: ['Expired', 'var(--red)', 'var(--red-subtle)'],
  };
  return m[x as LicenseStatus] ?? m.valid;
}

export function alertStatusMeta(x: AlertStatus | string): MetaTriple {
  const m: Record<AlertStatus, MetaTriple> = {
    active: ['Active', 'var(--red)', 'var(--red-subtle)'],
    acknowledged: ['Acknowledged', 'var(--amber)', 'var(--amber-subtle)'],
    resolved: ['Resolved', 'var(--green)', 'var(--green-subtle)'],
  };
  return m[x as AlertStatus] ?? m.active;
}

export function pill(color: string, bg: string): CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    height: '22px',
    padding: '0 9px',
    borderRadius: '6px',
    fontSize: '11.5px',
    fontWeight: 600,
    color,
    background: bg,
    whiteSpace: 'nowrap',
  };
}

export function segStyle(active: boolean): CSSProperties {
  return {
    height: '26px',
    padding: '0 11px',
    borderRadius: '7px',
    fontSize: '12px',
    fontWeight: 600,
    border: 'none',
    cursor: 'pointer',
    background: active ? 'var(--surface)' : 'transparent',
    color: active ? 'var(--text)' : 'var(--text-2)',
    boxShadow: active ? '0 1px 2px rgba(41,38,32,.1)' : 'none',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
  };
}
