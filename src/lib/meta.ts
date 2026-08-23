import type { CSSProperties } from 'react';
import i18n from '../i18n';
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
  'jobEditor',
  'jobTemplateEditor',
  'inbox',
  'exceptions',
  'reliability',
  'driverSafety',
  'onboarding',
  'install',
  'reports',
  'integrations',
  'vehicle',
  'device',
  'driver',
  'asset',
  'vehicles',
  'drivers',
  'devices',
  'users',
  'audit',
  'apikeys',
  'maintenance',
  'maintenancePmDue',
  'hardwareStock',
  'hardwareLifecycle',
  'warranties',
  'rma',
  'tickets',
  'rentalCustomers',
  'rentalRatePlans',
  'rentalAgreements',
  'rentalAvailability',
  'rentalOverdue',
  'rentalStolen',
  'rentalUtilization',
  'rentalCustomerHistory',
  'rentalReviewFlags',
  'immobilizeRequests',
  'schoolStudents',
  'schoolGuardians',
  'schoolAppInvites',
  'schoolRoutes',
  'schoolAssignments',
  'schoolRuns',
  'schoolCalendar',
  'schoolAttendanceReport',
  'schoolOnTimeReport',
  'schoolSafety',
  'schoolSettings',
  'coldChainLive',
  'coldChainExcursions',
  'coldChainCalibrations',
  'coldChainCompliance',
  'constructionHours',
  'constructionUtilization',
  'constructionWorksites',
  'constructionMovement',
  'fieldServiceBoard',
  'fieldServicePresets',
  'fieldServiceProofPacks',
  'fieldServiceProofTemplates',
  'fieldServiceSlaReport',
  'settings',
  'orgSettings',
  'wasteContracts',
  'wasteRoutes',
  'wasteRuns',
  'wasteMisses',
  'wasteCompletionReports',
  'fuelLogs',
  'ota',
  'otaDetail',
  'assets',
  'classes',
  'groups',
  'copairs',
  'compliance',
  'sites',
  'branches',
  'geofences',
  'webhooks',
  'models',
  'firmware',
  'sso',
  'billing',
  'flags',
  'gdpr',
  'retention',
  'dlq',
  'roles',
  'governance',
  'maintenanceVendors',
  'maintenanceTemplates',
  'complianceDocTypes',
  'maintenanceReminders',
  'driverReminders',
  'driverTraining',
  'driverIncidents',
  'jobTemplates',
  'jobSchedules',
  'jobFailureReasons',
  'jobImport',
  'dispatchSettings',
];

export const PARENT_VIEW: Partial<Record<AppView, AppView>> = {
  trip: 'trips',
  job: 'jobs',
  jobEditor: 'jobs',
  jobTemplateEditor: 'jobTemplates',
  vehicle: 'vehicles',
  device: 'devices',
  driver: 'drivers',
  asset: 'assets',
  otaDetail: 'ota',
  rentalCustomerHistory: 'rentalCustomers',
};

const SUBS_EN: Partial<Record<AppView, string>> = {
  overview: 'Live operational summary',
  map: 'Real-time fleet positions',
  trips: 'Completed and active trips',
  jobs: 'Dispatch jobs and assignments',
  inbox: 'Job-linked driver messages',
  exceptions: 'Late stops, offline units, compliance blocks',
  reliability: 'Device and position health',
  driverSafety: 'Fleet scores and coaching SLA',
  onboarding: 'Go-live checklist',
  install: 'Device installation checklist',
  reports: 'Scheduled executive reports',
  integrations: 'API keys, webhooks, and partner docs',
  alerts: 'Live alert feed and rules',
  vehicles: 'Fleet vehicle registry',
  maintenance: 'Work orders and schedules',
  maintenancePmDue: 'Overdue PM, due-soon work orders, and unm materialized schedules',
  hardwareStock: 'Trackers and SIMs at sites',
  hardwareLifecycle: 'Install-to-RMA funnel, SIM health, and accessories',
  warranties: 'Hardware warranty records',
  rma: 'Return and replacement cases',
  tickets: 'Support tickets and SLA',
  rentalCustomers: 'Rental customers and blacklist',
  rentalRatePlans: 'Daily, hourly, and excess-km rates',
  rentalAgreements: 'Agreements, checkout, and returns',
  rentalAvailability: 'Vehicle blocks and conflicts',
  rentalOverdue: 'Active agreements past end + grace',
  rentalStolen: 'Stolen / loss cases linked to immobilize',
  rentalUtilization: 'Days out, distance, and draft charges',
  rentalCustomerHistory: 'Averages, completed rentals, and prior reviews',
  rentalReviewFlags: 'Flagged renter reviews for admin moderation',
  immobilizeRequests: 'Safety-gated remote immobilize requests',
  schoolStudents: 'Students, grades, and medical notes',
  schoolGuardians: 'Guardian contacts and notification prefs',
  schoolAppInvites: 'Invite guardians to the Parent app',
  schoolRoutes: 'Named routes and ordered stops',
  schoolAssignments: 'Vehicle and driver route assignments',
  schoolRuns: "Today's runs — status + attendance board",
  schoolCalendar: 'Holidays and alternate-route exceptions',
  schoolAttendanceReport: 'Boarding outcomes by student',
  schoolOnTimeReport: 'Stop arrivals vs scheduled windows',
  schoolSafety: 'School SOS, missed pickup, and route deviation alerts',
  schoolSettings: 'Position source, precision, corridor and arrival thresholds',
  coldChainLive: 'Live probes, series charts, door correlation',
  coldChainExcursions: 'Excursion timeline with door-open correlation',
  coldChainCalibrations: 'Probe calibration register and due dates',
  coldChainCompliance: 'CSV compliance export of excursions and calibrations',
  constructionHours: 'Daily engine-hour ledger (CAN or estimated)',
  constructionUtilization: 'Working hours totals by vehicle',
  constructionWorksites: 'Worksite geofences, schedules, and asset assignments',
  constructionMovement: 'After-hours and unauthorized exit cases',
  fieldServiceBoard: 'SLA-aware field-service board (deep-links to jobs)',
  fieldServicePresets: 'Industry presets for field-service jobs',
  fieldServiceProofPacks: 'Download POD proof packs and share branded tracking links',
  fieldServiceProofTemplates: 'Reusable layouts for POD proof-pack PDFs',
  fieldServiceSlaReport: 'Weekly SLA outcomes (on-time, breached, rescued)',
  settings: 'Theme, language, notifications, and security',
  orgSettings: 'Organization profile, branding, and customer portal defaults',
  wasteContracts: 'Municipal waste contracts and SLA metadata',
  wasteRoutes: 'Collection routes with map-first ordered stops',
  wasteRuns: 'Generate and track today’s collection runs',
  wasteMisses: 'Missed collection stops after run complete or end-of-window',
  wasteCompletionReports: 'Contract completion counts and evidence export',
  fuelLogs: 'Refill logs, variance tips and odometer',
  drivers: 'Driver roster, jobs and compliance',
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
  branches: 'Depots and subsidiaries',
  geofences: 'Zones, rules and map editor',
  webhooks: 'Outbound event integrations',
  models: 'Device model catalogue (capabilities, certs, compatibility)',
  firmware: 'Firmware releases and rollouts',
  sso: 'SSO, SAML and SCIM directory sync',
  billing: 'Plan and entitlements',
  flags: 'Feature flags and targeting',
  gdpr: 'Export, deletion and retention',
  retention: 'Telemetry retention and legal hold',
  roles: 'Custom roles and permissions',
  governance: 'Break-glass access and trust summary',
  maintenanceVendors: 'Workshops and service vendors',
  maintenanceTemplates: 'Recurring service templates',
  complianceDocTypes: 'Custom compliance document types',
  maintenanceReminders: 'Maintenance due reminder windows',
  driverReminders: 'Licence and document expiry reminders',
  driverTraining: 'Driver training and certifications',
  driverIncidents: 'Manual driver incident registry',
  jobTemplates: 'Reusable job blueprints',
  jobSchedules: 'Recurring job materialization',
  jobFailureReasons: 'Catalog of job failure reasons',
  jobImport: 'Bulk create jobs from CSV',
  dispatchSettings: 'Detour alerts and route cost per km',
};

export function viewSubtitle(view: AppView): string | undefined {
  const fallback = SUBS_EN[view];
  if (!fallback) return undefined;
  return i18n.t(`subs.${view}`, { defaultValue: fallback });
}

/** Backward-compatible view: reads are translated through {@link viewSubtitle}. */
export const SUBS: Partial<Record<AppView, string>> = new Proxy(SUBS_EN, {
  get(target, prop) {
    if (typeof prop !== 'string' || !(prop in target)) return undefined;
    return viewSubtitle(prop as AppView);
  },
});

function label(key: string, fallback: string): string {
  return i18n.t(key, { defaultValue: fallback });
}

export function statusMeta(st: VehicleStatus | string): StatusMeta {
  const m: Record<VehicleStatus, StatusMeta> = {
    moving: {
      label: label('status.vehicle.moving', 'Moving'),
      color: 'var(--green)',
      bg: 'var(--green-subtle)',
      icon: 'navigation',
    },
    idling: {
      label: label('status.vehicle.idling', 'Idling'),
      color: 'var(--amber)',
      bg: 'var(--amber-subtle)',
      icon: 'clock',
    },
    parked: {
      label: label('status.vehicle.parked', 'Parked'),
      color: 'var(--blue)',
      bg: 'var(--blue-subtle)',
      icon: 'parking',
    },
    offline: {
      label: label('status.vehicle.offline', 'Offline'),
      color: 'var(--muted)',
      bg: 'var(--surface-2)',
      icon: 'wifi-off',
    },
    maintenance: {
      label: label('status.vehicle.maintenance', 'Maintenance'),
      color: 'var(--violet)',
      bg: 'var(--violet-subtle)',
      icon: 'wrench',
    },
    critical: {
      label: label('status.vehicle.critical', 'Critical'),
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
      label: label('status.severity.critical', 'Critical'),
      color: 'var(--red)',
      bg: 'var(--red-subtle)',
      icon: 'octagon-alert',
    },
    warning: {
      label: label('status.severity.warning', 'Warning'),
      color: 'var(--amber)',
      bg: 'var(--amber-subtle)',
      icon: 'triangle-alert',
    },
    info: {
      label: label('status.severity.info', 'Info'),
      color: 'var(--blue)',
      bg: 'var(--blue-subtle)',
      icon: 'info',
    },
  };
  return m[sv as AlertSeverity] ?? m.info;
}

export function compass(deg: number): string {
  const d = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const point = d[Math.round((deg % 360) / 45) % 8];
  return label(`status.compass.${point}`, point);
}

export function tripMeta(x: TripStatus | string): MetaTriple {
  const m: Record<TripStatus, MetaTriple> = {
    completed: [label('status.trip.completed', 'Completed'), 'var(--green)', 'var(--green-subtle)'],
    active: [label('status.trip.active', 'Active'), 'var(--blue)', 'var(--blue-subtle)'],
    interrupted: [
      label('status.trip.interrupted', 'Interrupted'),
      'var(--amber)',
      'var(--amber-subtle)',
    ],
    invalid: [label('status.trip.invalid', 'Invalid'), 'var(--red)', 'var(--red-subtle)'],
  };
  return m[x as TripStatus] ?? m.completed;
}

export function driverMeta(x: DriverStatus | string): MetaTriple {
  const m: Record<DriverStatus, MetaTriple> = {
    driving: [label('status.driver.driving', 'Driving'), 'var(--green)', 'var(--green-subtle)'],
    'on-duty': [label('status.driver.onDuty', 'On duty'), 'var(--blue)', 'var(--blue-subtle)'],
    rest: [label('status.driver.rest', 'Rest'), 'var(--amber)', 'var(--amber-subtle)'],
    'off-duty': [label('status.driver.offDuty', 'Off duty'), 'var(--muted)', 'var(--surface-2)'],
  };
  return m[x as DriverStatus] ?? m['off-duty'];
}

export function deviceMeta(x: DeviceState | string): MetaTriple {
  const m: Record<DeviceState, MetaTriple> = {
    online: [label('status.device.online', 'Online'), 'var(--green)', 'var(--green-subtle)'],
    delayed: [label('status.device.delayed', 'Delayed'), 'var(--amber)', 'var(--amber-subtle)'],
    offline: [label('status.device.offline', 'Offline'), 'var(--muted)', 'var(--surface-2)'],
    unassigned: [label('status.device.unassigned', 'Unassigned'), 'var(--blue)', 'var(--blue-subtle)'],
    updating: [label('status.device.updating', 'Updating'), 'var(--violet)', 'var(--violet-subtle)'],
    failed: [label('status.device.failed', 'Failed'), 'var(--red)', 'var(--red-subtle)'],
  };
  return m[x as DeviceState] ?? m.offline;
}

export function mtMeta(x: WorkOrderStatus | string): MetaTriple {
  const m: Record<WorkOrderStatus, MetaTriple> = {
    scheduled: [label('status.workOrder.scheduled', 'Scheduled'), 'var(--blue)', 'var(--blue-subtle)'],
    'due-soon': [label('status.workOrder.dueSoon', 'Due soon'), 'var(--amber)', 'var(--amber-subtle)'],
    overdue: [label('status.workOrder.overdue', 'Overdue'), 'var(--red)', 'var(--red-subtle)'],
    'in-progress': [
      label('status.workOrder.inProgress', 'In progress'),
      'var(--violet)',
      'var(--violet-subtle)',
    ],
    completed: [label('status.workOrder.completed', 'Completed'), 'var(--green)', 'var(--green-subtle)'],
    cancelled: [label('status.workOrder.cancelled', 'Cancelled'), 'var(--muted)', 'var(--surface-2)'],
  };
  return m[x as WorkOrderStatus] ?? m.scheduled;
}

export function jobMeta(x: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    draft: [label('status.job.draft', 'Draft'), 'var(--muted)', 'var(--surface-2)'],
    unassigned: [label('status.job.unassigned', 'Unassigned'), 'var(--amber)', 'var(--amber-subtle)'],
    assigned: [label('status.job.assigned', 'Assigned'), 'var(--violet)', 'var(--violet-subtle)'],
    in_progress: [label('status.job.inProgress', 'In progress'), 'var(--blue)', 'var(--blue-subtle)'],
    completed: [label('status.job.completed', 'Completed'), 'var(--green)', 'var(--green-subtle)'],
    cancelled: [label('status.job.cancelled', 'Cancelled'), 'var(--muted)', 'var(--surface-2)'],
    failed: [label('status.job.failed', 'Failed'), 'var(--red)', 'var(--red-subtle)'],
  };
  return m[x] ?? [label('status.job.unknown', 'Unknown'), 'var(--muted)', 'var(--surface-2)'];
}

export function otaMeta(x: OtaCampaignStatus | string): MetaTriple {
  const m: Record<OtaCampaignStatus, MetaTriple> = {
    scheduled: [label('status.ota.scheduled', 'Scheduled'), 'var(--blue)', 'var(--blue-subtle)'],
    running: [label('status.ota.running', 'Running'), 'var(--green)', 'var(--green-subtle)'],
    paused: [label('status.ota.paused', 'Paused'), 'var(--amber)', 'var(--amber-subtle)'],
    completed: [label('status.ota.completed', 'Completed'), 'var(--green)', 'var(--green-subtle)'],
    failed: [label('status.ota.failed', 'Failed'), 'var(--red)', 'var(--red-subtle)'],
    cancelled: [label('status.ota.cancelled', 'Cancelled'), 'var(--muted)', 'var(--surface-2)'],
  };
  return m[x as OtaCampaignStatus] ?? m.scheduled;
}

export function userMeta(x: UserStatus | string): MetaTriple {
  const m: Record<UserStatus, MetaTriple> = {
    active: [label('status.user.active', 'Active'), 'var(--green)', 'var(--green-subtle)'],
    invited: [label('status.user.invited', 'Invited'), 'var(--blue)', 'var(--blue-subtle)'],
    suspended: [label('status.user.suspended', 'Suspended'), 'var(--red)', 'var(--red-subtle)'],
  };
  return m[x as UserStatus] ?? m.active;
}

export function licenseMeta(x: LicenseStatus | string): MetaTriple {
  const m: Record<LicenseStatus, MetaTriple> = {
    valid: [label('status.license.valid', 'Valid'), 'var(--green)', 'var(--green-subtle)'],
    expiring: [label('status.license.expiring', 'Expiring'), 'var(--amber)', 'var(--amber-subtle)'],
    expired: [label('status.license.expired', 'Expired'), 'var(--red)', 'var(--red-subtle)'],
  };
  return m[x as LicenseStatus] ?? m.valid;
}

export function alertStatusMeta(x: AlertStatus | string): MetaTriple {
  const m: Record<AlertStatus, MetaTriple> = {
    active: [label('status.alert.active', 'Active'), 'var(--red)', 'var(--red-subtle)'],
    acknowledged: [
      label('status.alert.acknowledged', 'Acknowledged'),
      'var(--amber)',
      'var(--amber-subtle)',
    ],
    resolved: [label('status.alert.resolved', 'Resolved'), 'var(--green)', 'var(--green-subtle)'],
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

