import type { AppView, Vehicle, MaintenancePmDueItem } from '../data/types';
import type {
  DataTableCell,
  DataTableColumn,
  DataTableRow,
} from '../components/ui/DataTable';
import type { RowAction } from '../components/ui/RowActions';
import type { FilterMenuOption } from '../components/ui/FilterMenu';
import {
  assetMeta,
  firmwareMeta,
  gdprMeta,
  inventoryStatusMeta,
  pairMeta,
  rmaStatusMeta,
  rentalAgreementStatusMeta,
  immobilizeStatusMeta,
  schoolStudentStatusMeta,
  schoolAssignmentStatusMeta,
  schoolRunStatusMeta,
  schoolPositionSourceMeta,
  schoolSafetyTypeMeta,
  stolenCaseStatusMeta,
  ticketSeverityMeta,
  ticketStatusMeta,
  warrantyStatusMeta,
  type RentalAgreement,
} from '../data/domains';
import {
  deviceMeta,
  driverMeta,
  licenseMeta,
  mtMeta,
  otaMeta,
  statusMeta,
  tripMeta,
  userMeta,
} from '../lib/meta';
import i18n from '../i18n';
import { formatCents } from '../i18n/format';
import { getStoredCurrency } from '../lib/currency';
import { vehicleDisplayName } from '../lib/vehicles';
import type { OstoulContextValue } from './OstoulProvider';
import { linkDriver, linkVehicle } from './entityLinks';
import { api } from '../lib/api/client';
import {
  manageCoPair,
  manageMaintenanceReminders,
  manageDriverReminders,
  manageRetention,
  manageSchoolSettings,
  restoreVehicleRow,
  manageRentalCustomer,
  manageRentalRatePlan,
  manageUser,
  manageWarranty,
  manageRentalAgreement,
  manageStolenCase,
  manageImmobilizeRequest,
  manageSchoolStudent,
  linkSchoolStudentGuardian,
  createSchoolStudentShareLink,
  manageSchoolStudentShareLinks,
  manageSchoolGuardian,
  inviteSchoolGuardian,
  manageSchoolAssignment,
  manageSchoolRun,
  manageSchoolCalendarException,
  manageRentalBlock,
  manageInventoryItem,
  manageRma,
  manageTicket,
  manageWorkOrder,
  manageAsset,
  manageClass,
  manageGroup,
  manageWebhook,
  manageModel,
  manageFlag,
  manageBranch,
  manageRole,
  manageMaintenanceVendor,
  manageMaintenanceTemplate,
  manageComplianceDocType,
  manageDriverTraining,
  manageDriverIncident,
  manageJobTemplate,
  manageJobSchedule,
  manageJobFailureReason,
} from './catalogActions';
import {
  apiKeyRowActions,
  assetRowActions,
  branchRowActions,
  classRowActions,
  complianceDocTypeRowActions,
  driverIncidentRowActions,
  driverTrainingRowActions,
  flagRowActions,
  groupRowActions,
  immobilizeRequestRowActions,
  inventoryItemRowActions,
  jobFailureReasonRowActions,
  jobScheduleRowActions,
  jobTemplateRowActions,
  maintenanceTemplateRowActions,
  modelRowActions,
  rentalAgreementRowActions,
  rentalCustomerRowActions,
  roleRowActions,
  rmaRowActions,
  stolenCaseRowActions,
  ticketRowActions,
  vendorRowActions,
  webhookRowActions,
  workOrderRowActions,
} from './catalogRowActions';

function tt(key: string, fallback: string, opts?: Record<string, unknown>): string {
  return String(i18n.t(key, { defaultValue: fallback, ...opts }));
}

function openPmDueItem(app: OstoulContextValue, item: MaintenancePmDueItem) {
  if (item.kind === 'work_order' && item.workOrderId) {
    const wo = app.catalog.maintenance.find((w) => w.id === item.workOrderId);
    if (wo) {
      void manageWorkOrder(app, wo, 'edit');
      return;
    }
  }
  if (item.vehicle) {
    linkVehicle(app, item.vehicle)?.();
  }
}

const LIST_VIEWS: AppView[] = [
  'trips',
  'vehicles',
  'drivers',
  'devices',
  'users',
  'audit',
  'apikeys',
  'maintenance',
  'maintenancePmDue',
  'hardwareStock',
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
  'immobilizeRequests',
  'schoolStudents',
  'schoolGuardians',
  'schoolAppInvites',
  'schoolAssignments',
  'schoolRuns',
  'schoolCalendar',
  'schoolAttendanceReport',
  'schoolOnTimeReport',
  'schoolSafety',
  'schoolSettings',
  'branches',
  'roles',
  'maintenanceVendors',
  'maintenanceTemplates',
  'complianceDocTypes',
  'maintenanceReminders',
  'driverReminders',
  'retention',
  'driverTraining',
  'driverIncidents',
  'jobTemplates',
  'jobSchedules',
  'jobFailureReasons',
  'jobImport',
  'ota',
  'assets',
  'classes',
  'groups',
  'copairs',
  'webhooks',
  'models',
  'firmware',
  'flags',
  'gdpr',
];

export function isListView(view: AppView): boolean {
  return LIST_VIEWS.includes(view);
}

function text(
  value: string,
  o?: { mono?: boolean; color?: string; weight?: number },
): DataTableCell {
  return {
    kind: 'text',
    value,
    mono: o?.mono,
    color: o?.color,
    weight: o?.weight,
  };
}

function link(
  value: string,
  onClick: () => void,
  o?: { mono?: boolean },
): DataTableCell {
  return {
    kind: 'link',
    value,
    mono: o?.mono,
    onClick,
  };
}

function two(primary: string, secondary: string): DataTableCell {
  return { kind: 'two-line', primary, secondary };
}

function badge(m: [string, string, string], dot = true): DataTableCell {
  return {
    kind: 'badge',
    label: m[0],
    color: m[1],
    background: m[2],
    dot,
  };
}

function bar(pct: number, label: string, color: string): DataTableCell {
  return { kind: 'bar', pct, label, color };
}

function apiSubtitle(connected: boolean, count: number, nounKey: string, nounFallback: string): string {
  const noun = tt(`list.noun.${nounKey}`, nounFallback);
  if (!connected) return tt('list.apiUnavailable', 'API unavailable — no {{noun}} loaded', { noun });
  return tt('list.fromApi', '{{count}} {{noun}} from API', { count, noun });
}

export interface ListFilterDef {
  id: string;
  label: string;
  options: FilterMenuOption[];
}

function humanize(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function optsFrom(values: Iterable<string>): FilterMenuOption[] {
  return [
    ...new Set(
      [...values].map((v) => String(v || '').trim()).filter(Boolean),
    ),
  ]
    .sort((a, b) => a.localeCompare(b))
    .map((value) => ({ value, label: humanize(value) }));
}

function dateRangeOpts(): FilterMenuOption[] {
  return [
    { value: '7d', label: tt('list.date.7d', 'Last 7 days') },
    { value: '30d', label: tt('list.date.30d', 'Last 30 days') },
    { value: '90d', label: tt('list.date.90d', 'Last 90 days') },
  ];
}

function inDateRange(filterVal: string | undefined, dateStr: string): boolean {
  if (!filterVal || filterVal === 'all') return true;
  const t = Date.parse(dateStr);
  if (!Number.isFinite(t)) return true;
  const days =
    filterVal === '7d' ? 7 : filterVal === '30d' ? 30 : filterVal === '90d' ? 90 : null;
  if (days == null) return true;
  return Date.now() - t <= days * 86_400_000;
}

function passFilter(
  active: Record<string, string>,
  id: string,
  value: string,
): boolean {
  const sel = active[id];
  if (!sel || sel === 'all') return true;
  return sel === value;
}

export interface ListModel {
  title: string;
  subtitle: string;
  primaryLabel: string | null;
  searchPlaceholder: string;
  filters: ListFilterDef[];
  columns: DataTableColumn[];
  rows: DataTableRow[];
  count: number;
}

export function buildListModel(
  app: OstoulContextValue,
  vehicles: Vehicle[],
): ListModel | null {
  const view = app.view;
  if (!isListView(view)) return null;
  const q = (app.listQuery || '').toLowerCase().trim();
  const activeFilters = app.listFilters || {};
  const cols = (...labels: Array<string | [string, 'right']>): DataTableColumn[] =>
    labels.map((l, i) =>
      typeof l === 'string'
        ? { id: `c${i}`, label: l }
        : { id: `c${i}`, label: l[0], align: l[1] },
    );

  let title = '';
  let subtitle = '';
  let primaryLabel: string | null = null;
  let ph = tt('list.searchDefault', 'Search…');
  let filterDefs: ListFilterDef[] = [];
  let columns: DataTableColumn[] = [];
  const rows: DataTableRow[] = [];
  const cat = app.catalog;

  const add = (
    id: string,
    searchText: string,
    cells: DataTableCell[],
    onClick?: () => void,
    filterVals?: Record<string, string>,
    rowActions?: RowAction[],
  ) => {
    if (q && !searchText.toLowerCase().includes(q)) return;
    if (filterVals) {
      for (const [fid, fval] of Object.entries(filterVals)) {
        if (fid === 'dateRange') {
          if (!inDateRange(activeFilters[fid], fval)) return;
        } else if (fid === 'event') {
          const sel = activeFilters[fid];
          if (sel && sel !== 'all' && !fval.split(/[,\s]+/).includes(sel)) return;
        } else if (!passFilter(activeFilters, fid, fval)) {
          return;
        }
      }
    }
    const cellMap: Record<string, DataTableCell> = {};
    cells.forEach((c, i) => {
      cellMap[`c${i}`] = c;
    });
    const actions =
      rowActions && rowActions.length > 0
        ? rowActions
        : onClick
          ? [
              {
                id: 'open',
                label: tt('common.edit', 'Edit'),
                icon: 'pencil' as const,
                tone: 'accent' as const,
                onClick,
              },
            ]
          : [];
    if (actions.length > 0) {
      cellMap.actions = { kind: 'actions', actions };
    }
    rows.push({ id, cells: cellMap, onClick });
  };

  if (view === 'trips') {
    title = tt('list.trips.title', 'Trips');
    subtitle = apiSubtitle(app.apiConnected, app.trips.length, 'trips', 'trips');
    ph = tt('list.trips.search', 'Search trip, plate, driver, city…');
    filterDefs = [
      { id: 'dateRange', label: tt('list.filter.dateRange', 'Date range'), options: dateRangeOpts() },
      { id: 'vehicle', label: tt('list.filter.vehicle', 'Vehicle'), options: optsFrom(app.trips.map((t) => t.plate)) },
      { id: 'status', label: tt('list.filter.status', 'Status'), options: optsFrom(app.trips.map((t) => t.status)) },
    ];
    columns = cols(
      'Vehicle',
      'Driver',
      'Route',
      'Start',
      ['Distance (km)', 'right'],
      ['Duration', 'right'],
      ['Max (km/h)', 'right'],
      ['Harsh', 'right'],
      'Status',
    );
    app.trips.forEach((t) => {
      const tm = tripMeta(t.status);
      add(
        t.id,
        [t.plate, t.driver, t.from, t.to, t.id, t.customerId || '', t.rentalAgreementId || ''].join(' '),
        [
          text(t.plate, { weight: 600, mono: true }),
          text(t.driver, { color: 'var(--text-2)' }),
          text(`${t.from} → ${t.to}`, { color: 'var(--text-2)' }),
          text(t.start, { color: 'var(--text-2)' }),
          text(t.dist, { mono: true }),
          text(t.dur, { mono: true, color: 'var(--text-2)' }),
          text(t.maxSpeed, { mono: true }),
          text(String(t.harsh), {
            mono: true,
            color: t.harsh > 0 ? 'var(--red)' : 'var(--muted)',
            weight: t.harsh > 0 ? 700 : 400,
          }),
          badge(tm),
        ],
        () => app.openTrip(t),
        {
          dateRange: t.startedAt || t.start,
          vehicle: t.plate,
          status: t.status,
        },
      );
    });
  } else if (view === 'vehicles') {
    title = tt('list.vehicles.title', 'Vehicles');
    subtitle = apiSubtitle(app.apiConnected, vehicles.length, 'vehicles', 'vehicles');
    primaryLabel = tt('list.vehicles.primary', 'Add vehicle');
    ph = tt('list.vehicles.search', 'Search plate, VIN, driver, device…');
    filterDefs = [
      { id: 'status', label: tt('list.filter.status', 'Status'), options: optsFrom(vehicles.map((v) => v.status)) },
      { id: 'group', label: tt('list.filter.group', 'Group'), options: optsFrom(vehicles.map((v) => v.group)) },
      { id: 'class', label: tt('list.filter.class', 'Class'), options: optsFrom(vehicles.map((v) => v.cls)) },
      ...((app.entitlements || []).includes('data_governance')
        ? [
            {
              id: 'deleted',
              label: tt('list.filter.deleted', 'Deleted'),
              options: [
                { value: 'include', label: tt('list.filter.deletedInclude', 'Include deleted') },
              ],
            },
          ]
        : []),
    ];
    columns = cols(
      tt('list.vehicles.col.vehicle', 'Vehicle'),
      tt('list.vehicles.col.class', 'Class'),
      tt('list.vehicles.col.group', 'Group'),
      tt('list.vehicles.col.driver', 'Driver'),
      tt('list.vehicles.col.device', 'Device'),
      tt('list.vehicles.col.status', 'Status'),
      [tt('list.vehicles.col.odometer', 'Odometer (km)'), 'right'],
      tt('list.vehicles.col.fuel', 'Fuel'),
      tt('list.vehicles.col.updated', 'Updated'),
    );
    vehicles.forEach((v) => {
      const m = statusMeta(v.status);
      const odoLabel = v.odo ? v.odo.toLocaleString('en-US') : '—';
      const deleted = !!v.deletedAt;
      add(
        v.id,
        [v.plate, v.driver, v.device, v.group, v.cls, deleted ? 'deleted' : ''].join(' '),
        [
          two(v.plate, deleted ? 'Soft-deleted' : v.model || '—'),
          text(v.cls, { color: 'var(--text-2)' }),
          text(v.group, { color: 'var(--text-2)' }),
          text(v.driver, { color: 'var(--text-2)' }),
          text(v.device, { mono: true, color: 'var(--text-2)' }),
          badge([
            deleted ? 'Deleted' : m.label,
            deleted ? 'var(--muted)' : m.color,
            deleted ? 'var(--surface-2)' : m.bg,
          ]),
          text(odoLabel, { mono: true }),
          v.fuel
            ? bar(
                v.fuel,
                `${v.fuel}%`,
                v.fuel < 20 ? 'var(--red)' : v.fuel < 50 ? 'var(--amber)' : 'var(--green)',
              )
            : text('—', { color: 'var(--muted)' }),
          text(v.updated, { color: 'var(--muted)' }),
        ],
        deleted
          ? () => void restoreVehicleRow(app, v.id, v.plate)
          : () => app.openVehicleDetail(v),
        { status: v.status, group: v.group, class: v.cls },
      );
    });
  } else if (view === 'devices') {
    title = tt('list.devices.title', 'Devices');
    subtitle = apiSubtitle(app.apiConnected, app.devices.length, 'devices', 'devices');
    primaryLabel = tt('list.devices.primary', 'Provision device');
    ph = tt('list.devices.search', 'Search IMEI, serial, vehicle…');
    filterDefs = [
      { id: 'state', label: tt('list.filter.state', 'State'), options: optsFrom(app.devices.map((d) => d.state)) },
      { id: 'model', label: tt('list.filter.model', 'Model'), options: optsFrom(app.devices.map((d) => d.model)) },
    ];
    columns = cols(
      tt('list.devices.col.device', 'Device'),
      tt('list.devices.col.ostoulId', 'Ostoul ID'),
      tt('list.devices.col.model', 'Model'),
      tt('list.devices.col.vehicle', 'Vehicle'),
      tt('list.devices.col.mapping', 'Mapping'),
      tt('list.devices.col.state', 'State'),
      tt('list.devices.col.firmware', 'Firmware'),
      tt('list.devices.col.lastMessage', 'Last message'),
    );
    app.devices.forEach((d) => {
      const openVeh = linkVehicle(app, d.vehicleId || d.vehicle);
      add(
        d.serial,
        [d.serial, d.imei, d.id, d.vehicle, d.model].join(' '),
        [
          two(d.serial, d.imei),
          text(d.id || '—', { mono: true, color: 'var(--text-2)' }),
          text(d.model, { color: 'var(--text-2)' }),
          openVeh && d.vehicle && d.vehicle !== '—'
            ? link(d.vehicle, openVeh, { mono: true })
            : text(d.vehicle || '—', { mono: true }),
          text(d.mapped ? tt('list.device.mapped', 'Mapped') : tt('list.device.unmapped', 'Unmapped'), {
            color: d.mapped ? 'var(--green)' : 'var(--muted)',
          }),
          badge(deviceMeta(d.state)),
          text(d.firmware, { mono: true, color: 'var(--text-2)' }),
          text(d.lastMsg, { color: 'var(--muted)' }),
        ],
        () => app.openDevice(d),
        { state: d.state, model: d.model },
      );
    });
  } else if (view === 'drivers') {
    title = tt('list.drivers.title', 'Driver Roster');
    subtitle = apiSubtitle(app.apiConnected, cat.drivers.length, 'drivers', 'drivers');
    primaryLabel = tt('list.drivers.primary', 'Add driver');
    ph = tt('list.drivers.search', 'Search driver, vehicle, phone…');
    filterDefs = [
      { id: 'status', label: tt('list.filter.status', 'Status'), options: optsFrom(cat.drivers.map((d) => d.status)) },
      { id: 'license', label: tt('list.filter.license', 'License'), options: optsFrom(cat.drivers.map((d) => d.license)) },
    ];
    columns = cols(
      tt('list.drivers.col.driver', 'Driver'),
      tt('list.drivers.col.status', 'Status'),
      tt('list.drivers.col.vehicle', 'Vehicle'),
      tt('list.drivers.col.license', 'License'),
      tt('list.drivers.col.lastTrip', 'Last trip'),
    );
    cat.drivers.forEach((d) => {
      const openVeh = linkVehicle(app, d.vehicle);
      add(
        d.id,
        [d.name, d.vehicle, d.phone, d.id].join(' '),
        [
          two(d.name, d.id),
          badge(driverMeta(d.status)),
          openVeh && d.vehicle && d.vehicle !== '—'
            ? link(d.vehicle, openVeh, { mono: true })
            : text(d.vehicle || '—', { mono: true }),
          badge(licenseMeta(d.license)),
          text(d.lastTrip || '—', { color: 'var(--text-2)' }),
        ],
        () => app.openDriver(d),
        { status: d.status, license: d.license },
      );
    });
  } else if (view === 'users') {
    title = tt('list.users.title', 'Users & Roles');
    subtitle = apiSubtitle(app.apiConnected, cat.users.length, 'users', 'users');
    primaryLabel = tt('list.users.primary', 'Invite user');
    ph = tt('list.users.search', 'Search name, email, role…');
    filterDefs = [
      { id: 'role', label: tt('list.filter.role', 'Role'), options: optsFrom(cat.users.map((u) => u.role)) },
      { id: 'status', label: tt('list.filter.status', 'Status'), options: optsFrom(cat.users.map((u) => u.status)) },
    ];
    columns = cols('User', 'Role', 'Status', 'MFA', 'Last active');
    cat.users.forEach((u) => {
      add(
        u.email,
        [u.name, u.email, u.role].join(' '),
        [
          two(u.name, u.email),
          text(u.role, { color: 'var(--text-2)' }),
          badge(userMeta(u.status)),
          u.mfa
            ? badge([tt('badge.mfa.on', 'MFA'), 'var(--green)', 'var(--green-subtle)'])
            : text('—', { color: 'var(--muted)' }),
          text(u.lastActive || '—', { color: 'var(--muted)' }),
        ],
        () => void manageUser(app, u),
        { role: u.role, status: u.status },
      );
    });
  } else if (view === 'audit') {
    title = tt('list.audit.title', 'Audit Log');
    subtitle = apiSubtitle(app.apiConnected, cat.audit.length, 'auditEntries', 'audit entries');
    ph = tt('list.audit.search', 'Search actor, action, entity…');
    filterDefs = [
      { id: 'dateRange', label: tt('list.filter.dateRange', 'Date range'), options: dateRangeOpts() },
      { id: 'actor', label: tt('list.filter.actor', 'Actor'), options: optsFrom(cat.audit.map((a) => a.actor)) },
      { id: 'action', label: tt('list.filter.action', 'Action'), options: optsFrom(cat.audit.map((a) => a.action)) },
    ];
    columns = cols('Actor', 'Action', 'Entity', 'Time', 'IP address');
    cat.audit.forEach((a, i) => {
      const sys = a.actor === 'system';
      add(
        `${a.time}-${i}`,
        [a.actor, a.action, a.entity, a.ip].join(' '),
        [
          text(a.actor, {
            weight: sys ? 400 : 600,
            color: sys ? 'var(--muted)' : 'var(--text)',
          }),
          text(a.action, { color: 'var(--text-2)' }),
          text(a.entity, { mono: true, color: 'var(--text-2)' }),
          text(a.time, { mono: true, color: 'var(--text-2)' }),
          text(a.ip, { mono: true, color: 'var(--muted)' }),
        ],
        undefined,
        { dateRange: a.time, actor: a.actor, action: a.action },
      );
    });
  } else if (view === 'apikeys') {
    title = tt('list.apikeys.title', 'API Keys');
    subtitle = apiSubtitle(app.apiConnected, cat.apiKeys.length, 'apiKeys', 'API keys');
    primaryLabel = tt('list.apikeys.primary', 'Create key');
    ph = tt('list.apikeys.search', 'Search key name…');
    filterDefs = [
      { id: 'status', label: tt('list.filter.status', 'Status'), options: optsFrom(cat.apiKeys.map((k) => k.status)) },
    ];
    columns = cols('Name', 'Key', 'Scopes', 'Created', 'Last used', 'Status');
    cat.apiKeys.forEach((k) => {
      add(
        k.id || k.prefix,
        [k.name, k.prefix, k.scopes].join(' '),
        [
          text(k.name, { weight: 600 }),
          text(k.prefix, { mono: true, color: 'var(--text-2)' }),
          text(k.scopes, { color: 'var(--text-2)' }),
          text(k.created, { mono: true, color: 'var(--text-2)' }),
          text(k.lastUsed || '—', { color: 'var(--muted)' }),
          k.status === 'active'
            ? badge(['Active', 'var(--green)', 'var(--green-subtle)'])
            : badge(['Revoked', 'var(--muted)', 'var(--surface-2)'], false),
        ],
        undefined,
        { status: k.status },
        apiKeyRowActions(app, k),
      );
    });
  } else if (view === 'maintenance') {
    title = tt('list.maintenance.title', 'Maintenance');
    subtitle = apiSubtitle(app.apiConnected, cat.maintenance.length, 'workOrders', 'work orders');
    primaryLabel = tt('list.maintenance.primary', 'New work order');
    ph = tt('list.maintenance.search', 'Search work order, vehicle, service…');
    filterDefs = [
      { id: 'status', label: tt('list.filter.status', 'Status'), options: optsFrom(cat.maintenance.map((w) => w.status)) },
      { id: 'priority', label: tt('list.filter.priority', 'Priority'), options: optsFrom(cat.maintenance.map((w) => w.priority)) },
      { id: 'vehicle', label: tt('list.filter.vehicle', 'Vehicle'), options: optsFrom(cat.maintenance.map((w) => w.vehicle)) },
    ];
    columns = cols(
      'Work order',
      'Vehicle',
      'Service',
      'Priority',
      'Due',
      'Assignee',
      ['Cost', 'right'],
      'Status',
    );
    cat.maintenance.forEach((w) => {
      const pc =
        w.priority === 'High'
          ? 'var(--red)'
          : w.priority === 'Medium'
            ? 'var(--amber)'
            : 'var(--muted)';
      const openVeh = linkVehicle(app, w.vehicle);
      add(
        w.id,
        [w.id, w.vehicle, w.type, w.assignee].join(' '),
        [
          text(w.id, { weight: 600, mono: true }),
          openVeh && w.vehicle
            ? link(w.vehicle, openVeh, { mono: true })
            : text(w.vehicle || '—', { mono: true }),
          text(w.type, { color: 'var(--text-2)' }),
          text(w.priority, { color: pc, weight: 600 }),
          text(w.due, { color: 'var(--text-2)' }),
          text(w.assignee, { color: 'var(--text-2)' }),
          text(w.cost || '—', { mono: true }),
          badge(mtMeta(w.status)),
        ],
        () => void manageWorkOrder(app, w, 'edit'),
        { status: w.status, priority: w.priority, vehicle: w.vehicle },
        workOrderRowActions(app, w),
      );
    });
  } else if (view === 'maintenancePmDue') {
    title = tt('list.maintenancePmDue.title', 'PM due');
    const pmSummary = cat.maintenancePmDueSummary;
    subtitle = pmSummary
      ? tt('list.maintenancePmDue.subtitleCounts', '{{overdue}} overdue · {{dueSoon}} due soon · {{gaps}} schedule gaps', {
          overdue: pmSummary.overdue,
          dueSoon: pmSummary.dueSoon,
          gaps: pmSummary.scheduleGap,
        })
      : apiSubtitle(app.apiConnected, cat.maintenancePmDue.length, 'items', 'items');
    ph = tt('list.maintenancePmDue.search', 'Search vehicle, service, template…');
    filterDefs = [
      {
        id: 'urgency',
        label: tt('list.filter.urgency', 'Urgency'),
        options: optsFrom(cat.maintenancePmDue.map((i) => i.urgency)),
      },
      {
        id: 'kind',
        label: tt('list.filter.kind', 'Kind'),
        options: optsFrom(cat.maintenancePmDue.map((i) => i.kind)),
      },
    ];
    columns = cols('Vehicle', 'Service', 'Due', 'Urgency', 'Kind', 'Detail');
    cat.maintenancePmDue.forEach((item) => {
      const openVeh = linkVehicle(app, item.vehicle);
      const urgencyMeta =
        item.urgency === 'overdue'
          ? badge(['Overdue', 'var(--red)', 'var(--red-subtle)'])
          : badge(['Due soon', 'var(--amber)', 'var(--amber-subtle)']);
      const kindLabel =
        item.kind === 'schedule_gap'
          ? tt('list.maintenancePmDue.kindScheduleGap', 'Schedule gap')
          : tt('list.maintenancePmDue.kindWorkOrder', 'Work order');
      add(
        item.id,
        [item.vehicle, item.serviceType, item.templateName, item.detail].filter(Boolean).join(' '),
        [
          openVeh && item.vehicle
            ? link(item.vehicle, openVeh, { mono: true })
            : text(item.vehicle || '—', { mono: true }),
          text(item.serviceType || item.templateName || '—', { color: 'var(--text-2)' }),
          text(item.due || '—', { color: 'var(--text-2)' }),
          urgencyMeta,
          text(kindLabel, { color: 'var(--text-2)' }),
          text(item.detail || (item.blocksDispatch ? tt('list.maintenancePmDue.blocksDispatch', 'Blocks dispatch') : '—'), {
            color: 'var(--text-2)',
          }),
        ],
        () => openPmDueItem(app, item),
        { urgency: item.urgency, kind: item.kind },
      );
    });
  } else if (view === 'ota') {
    title = tt('list.ota.title', 'OTA Campaigns');
    subtitle = apiSubtitle(app.apiConnected, cat.ota.length, 'campaigns', 'campaigns');
    primaryLabel = tt('list.ota.primary', 'New campaign');
    ph = tt('list.ota.search', 'Search campaign, model…');
    filterDefs = [
      { id: 'status', label: tt('list.filter.status', 'Status'), options: optsFrom(cat.ota.map((c) => c.status)) },
      { id: 'model', label: tt('list.filter.model', 'Model'), options: optsFrom(cat.ota.map((c) => c.model)) },
    ];
    columns = cols(
      'Campaign',
      'Model',
      'Firmware',
      'Progress',
      ['Success', 'right'],
      ['Failed', 'right'],
      'Status',
      'Created by',
    );
    cat.ota.forEach((c) => {
      add(
        c.id,
        [c.id, c.name, c.model].join(' '),
        [
          two(c.name, c.id),
          text(c.model, { color: 'var(--text-2)' }),
          text(c.firmware, { mono: true }),
          bar(c.progress, `${c.progress}%`, 'var(--accent)'),
          text(String(c.success), { mono: true, color: 'var(--green)' }),
          text(String(c.failed), {
            mono: true,
            color: c.failed > 0 ? 'var(--red)' : 'var(--muted)',
          }),
          badge(otaMeta(c.status)),
          text(c.by || '—', { color: 'var(--text-2)' }),
        ],
        () => app.openOta(c),
        { status: c.status, model: c.model },
      );
    });
  } else if (view === 'assets') {
    title = tt('list.assets.title', 'Assets');
    subtitle = apiSubtitle(app.apiConnected, cat.assets.length, 'assets', 'assets');
    primaryLabel = tt('list.assets.primary', 'Add asset');
    ph = tt('list.assets.search', 'Search asset, type, site…');
    filterDefs = [
      { id: 'type', label: tt('list.filter.type', 'Type'), options: optsFrom(cat.assets.map((a) => a.type)) },
      { id: 'status', label: tt('list.filter.status', 'Status'), options: optsFrom(cat.assets.map((a) => a.status)) },
      { id: 'site', label: tt('list.filter.site', 'Site'), options: optsFrom(cat.assets.map((a) => a.site)) },
    ];
    columns = cols('Asset', 'Type', 'Linked vehicle', 'Site', 'Plate', 'Status');
    cat.assets.forEach((a) => {
      const openLinked = a.assignedVehicle
        ? linkVehicle(app, a.assignedVehicle)
        : undefined;
      add(
        a.id,
        [a.id, a.name, a.type, a.site, a.plate].join(' '),
        [
          two(a.name, a.id),
          text(a.type, { color: 'var(--text-2)' }),
          openLinked
            ? link(a.assignedVehicle!, openLinked, { mono: true })
            : text('—', { mono: true, color: 'var(--muted)' }),
          text(a.site, { color: 'var(--text-2)' }),
          text(a.plate ?? '—', { mono: true, color: 'var(--muted)' }),
          badge(assetMeta(a.status)),
        ],
        () => void manageAsset(app, a, 'edit'),
        { type: a.type, status: a.status, site: a.site },
        assetRowActions(app, a),
      );
    });
  } else if (view === 'hardwareStock') {
    title = tt('list.hardwareStock.title', 'Hardware stock');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.hardwareStockItems.length,
      'units',
      'units',
    );
    primaryLabel = tt('list.hardwareStock.primary', 'Receive stock');
    ph = tt('list.hardwareStock.search', 'Search IMEI, serial, model…');
    filterDefs = [
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: optsFrom(cat.hardwareStockItems.map((i) => i.status)),
      },
      {
        id: 'site',
        label: tt('list.filter.site', 'Site'),
        options: optsFrom(cat.hardwareStockItems.map((i) => i.siteId)),
      },
    ];
    columns = cols('Item', 'Model', 'IMEI', 'Site', 'Vehicle', 'Status');
    cat.hardwareStockItems.forEach((it) => {
      const siteName =
        cat.sites.find((s) => s.id === it.siteId)?.name || it.siteId;
      add(
        it.id,
        [it.id, it.model, it.sku, it.serial, it.imei, siteName].join(' '),
        [
          two(it.model || it.sku || it.id, it.serial || it.id),
          text(it.model || '—', { color: 'var(--text-2)' }),
          text(it.imei || '—', { mono: true }),
          text(siteName, { color: 'var(--text-2)' }),
          text(it.vehicleId || '—', { mono: true }),
          badge(inventoryStatusMeta(it.status)),
        ],
        () => void manageInventoryItem(app, it, 'edit'),
        { status: it.status, site: it.siteId },
        inventoryItemRowActions(app, it),
      );
    });
  } else if (view === 'warranties') {
    title = tt('list.warranties.title', 'Warranties');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.warranties.length,
      'warranties',
      'warranties',
    );
    primaryLabel = tt('list.warranties.primary', 'Add warranty');
    ph = tt('list.warranties.search', 'Search device, provider…');
    filterDefs = [
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: optsFrom(cat.warranties.map((w) => w.status)),
      },
    ];
    columns = cols('Warranty', 'Device', 'Provider', 'Ends', 'Status');
    cat.warranties.forEach((w) => {
      add(
        w.id,
        [w.id, w.deviceId, w.provider].join(' '),
        [
          text(w.id, { weight: 600, mono: true }),
          text(w.deviceId, { mono: true }),
          text(w.provider || '—'),
          text(w.endsAt || '—', { color: 'var(--muted)' }),
          badge(warrantyStatusMeta(w.status)),
        ],
        () => void manageWarranty(app, w),
        { status: w.status },
      );
    });
  } else if (view === 'rma') {
    title = tt('list.rma.title', 'RMA');
    subtitle = apiSubtitle(app.apiConnected, cat.rma.length, 'cases', 'cases');
    primaryLabel = tt('list.rma.primary', 'Open RMA');
    ph = tt('list.rma.search', 'Search device, reason…');
    filterDefs = [
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: optsFrom(cat.rma.map((c) => c.status)),
      },
    ];
    columns = cols('RMA', 'Device', 'Reason', 'Replacement', 'Status');
    cat.rma.forEach((c) => {
      add(
        c.id,
        [c.id, c.deviceId, c.reason].join(' '),
        [
          text(c.id, { weight: 600, mono: true }),
          text(c.deviceId, { mono: true }),
          text(c.reason || '—', { color: 'var(--text-2)' }),
          text(c.replacementDeviceId || '—', { mono: true }),
          badge(rmaStatusMeta(c.status)),
        ],
        () => void manageRma(app, c, 'edit'),
        { status: c.status },
        rmaRowActions(app, c),
      );
    });
  } else if (view === 'tickets') {
    title = tt('list.tickets.title', 'Support');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.tickets.length,
      'tickets',
      'tickets',
    );
    primaryLabel = tt('list.tickets.primary', 'Open ticket');
    ph = tt('list.tickets.search', 'Search subject, device…');
    filterDefs = [
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: optsFrom(cat.tickets.map((t) => t.status)),
      },
      {
        id: 'severity',
        label: tt('list.filter.severity', 'Severity'),
        options: optsFrom(cat.tickets.map((t) => t.severity)),
      },
    ];
    columns = cols('Ticket', 'Severity', 'Vehicle', 'SLA due', 'Status');
    cat.tickets.forEach((t) => {
      add(
        t.id,
        [t.id, t.subject, t.deviceId, t.vehicleId].join(' '),
        [
          two(t.subject, t.id),
          badge(ticketSeverityMeta(t.severity)),
          text(t.vehicleId || t.deviceId || '—', { mono: true }),
          text(t.slaDueAt || '—', { color: 'var(--muted)' }),
          badge(ticketStatusMeta(t.status)),
        ],
        () => void manageTicket(app, t, 'edit'),
        { status: t.status, severity: t.severity },
        ticketRowActions(app, t),
      );
    });
  } else if (view === 'rentalCustomers') {
    title = tt('list.rentalCustomers.title', 'Customers');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.rentalCustomers.length,
      'customers',
      'customers',
    );
    primaryLabel = tt('list.rentalCustomers.primary', 'Add customer');
    ph = tt('list.rentalCustomers.search', 'Search name, email, phone…');
    filterDefs = [
      {
        id: 'blacklisted',
        label: tt('list.filter.blacklisted', 'Blacklisted'),
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
      },
    ];
    columns = cols('Customer', 'Email', 'Phone', 'Rating', 'Completed', 'Status');
    cat.rentalCustomers.forEach((c) => {
      const rating =
        c.avgOverall != null
          ? `${c.avgOverall.toFixed(1)} (${c.reviewCount ?? 0})`
          : '—';
      add(
        c.id,
        [c.id, c.name, c.email, c.phone].join(' '),
        [
          two(c.name, c.id),
          text(c.email || '—'),
          text(c.phone || '—'),
          text(rating, { mono: true }),
          text(String(c.completedAgreementCount ?? 0)),
          badge(
            c.blacklisted
              ? ['Blacklisted', 'var(--red)', 'var(--red-subtle)']
              : ['OK', 'var(--green)', 'var(--green-subtle)'],
          ),
        ],
        () => void manageRentalCustomer(app, c),
        { blacklisted: String(c.blacklisted) },
        rentalCustomerRowActions(app, c),
      );
    });
  } else if (view === 'rentalRatePlans') {
    title = tt('list.rentalRatePlans.title', 'Rate plans');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.rentalRatePlans.length,
      'plans',
      'plans',
    );
    primaryLabel = tt('list.rentalRatePlans.primary', 'Add rate plan');
    ph = tt('list.rentalRatePlans.search', 'Search name…');
    filterDefs = [
      {
        id: 'active',
        label: tt('list.filter.active', 'Active'),
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
      },
    ];
    columns = cols('Plan', 'Daily', 'Per km', 'Included km', 'Status');
    cat.rentalRatePlans.forEach((p) => {
      const lang = i18n.language || 'en';
      add(
        p.id,
        [p.id, p.name].join(' '),
        [
          two(p.name, p.id),
          text(formatCents(p.dailyCents, lang, p.currency), { mono: true }),
          text(formatCents(p.perKmCents, lang, p.currency), { mono: true }),
          text(String(p.includedKmPerDay)),
          badge(
            p.active
              ? ['Active', 'var(--green)', 'var(--green-subtle)']
              : ['Inactive', 'var(--muted)', 'var(--surface-2)'],
          ),
        ],
        () => void manageRentalRatePlan(app, p),
        { active: String(p.active) },
      );
    });
  } else if (view === 'rentalAgreements') {
    title = tt('list.rentalAgreements.title', 'Agreements');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.rentalAgreements.length,
      'agreements',
      'agreements',
    );
    primaryLabel = tt('list.rentalAgreements.primary', 'New agreement');
    ph = tt('list.rentalAgreements.search', 'Search customer, vehicle…');
    filterDefs = [
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: optsFrom(cat.rentalAgreements.map((a) => a.status)),
      },
    ];
    columns = cols('Agreement', 'Customer', 'Vehicle', 'Window', 'Status');
    cat.rentalAgreements.forEach((a) => {
      const window =
        a.startAt || a.endAt
          ? `${(a.startAt || '—').slice(0, 10)} → ${(a.endAt || '—').slice(0, 10)}`
          : '—';
      add(
        a.id,
        [a.id, a.customerId, a.vehicleId].join(' '),
        [
          text(a.id, { weight: 600, mono: true }),
          text(a.customerId, { mono: true }),
          text(a.vehicleId || '—', { mono: true }),
          text(window, { color: 'var(--muted)' }),
          badge(rentalAgreementStatusMeta(a.status)),
        ],
        () => void manageRentalAgreement(app, a, 'edit'),
        { status: a.status },
        rentalAgreementRowActions(app, a),
      );
    });
  } else if (view === 'rentalAvailability') {
    title = tt('list.rentalAvailability.title', 'Availability');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.rentalAvailability.length,
      'blocks',
      'blocks',
    );
    primaryLabel = tt('list.rentalAvailability.primary', 'Block vehicle');
    ph = tt(
      'list.rentalAvailability.search',
      'Search vehicle, customer, agreement…',
    );
    columns = cols('Block', 'Vehicle', 'Customer', 'Kind', 'From', 'To');
    cat.rentalAvailability.forEach((b) => {
      const vehicle = app.vehicles.find((v) => v.id === b.vehicleId);
      const vehicleLabel = vehicle
        ? vehicleDisplayName(vehicle)
        : b.vehicleId;
      add(
        b.id,
        [b.id, b.vehicleId, b.customerName, b.agreementId, b.kind].join(' '),
        [
          text(b.id, { weight: 600, mono: true }),
          text(vehicleLabel),
          text(b.customerName || '—', { color: 'var(--text-2)' }),
          text(b.kind),
          text((b.startAt || '').slice(0, 16), { color: 'var(--muted)' }),
          text((b.endAt || '').slice(0, 16), { color: 'var(--muted)' }),
        ],
        b.agreementId
          ? undefined
          : () => void manageRentalBlock(app, b, 'edit'),
        { kind: b.kind },
      );
    });
  } else if (view === 'rentalOverdue') {
    title = tt('list.rentalOverdue.title', 'Overdue');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.rentalOverdue.length,
      'overdue',
      'overdue',
    );
    ph = tt('list.rentalOverdue.search', 'Search customer, vehicle…');
    columns = cols('Agreement', 'Customer', 'Vehicle', 'Ended', 'Grace ended');
    cat.rentalOverdue.forEach((a) => {
      add(
        a.id,
        [a.id, a.customerId, a.vehicleId].join(' '),
        [
          text(a.id, { weight: 600, mono: true }),
          text(a.customerId, { mono: true }),
          text(a.vehicleId || '—', { mono: true }),
          text((a.endAt || a.overdueSince || '—').slice(0, 16), {
            color: 'var(--muted)',
          }),
          text((a.graceEndsAt || '—').slice(0, 16), { color: 'var(--red)' }),
        ],
        () => void manageRentalAgreement(app, a, 'edit'),
        { status: 'overdue' },
        rentalAgreementRowActions(app, a),
      );
    });
  } else if (view === 'rentalStolen') {
    title = tt('list.rentalStolen.title', 'Stolen cases');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.rentalStolen.length,
      'cases',
      'cases',
    );
    ph = tt('list.rentalStolen.search', 'Search agreement, vehicle, police…');
    filterDefs = [
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: optsFrom(cat.rentalStolen.map((c) => c.status)),
      },
    ];
    columns = cols(
      'Case',
      'Agreement',
      'Vehicle',
      'Status',
      'Immobilize',
      'Declared',
    );
    cat.rentalStolen.forEach((c) => {
      add(
        c.id,
        [c.id, c.agreementId, c.vehicleId, c.customerId, c.policeRef, c.status].join(
          ' ',
        ),
        [
          text(c.id, { weight: 600, mono: true }),
          text(c.agreementId, { mono: true }),
          text(c.vehicleId || '—', { mono: true }),
          badge(stolenCaseStatusMeta(c.status)),
          text(c.immobilizeRequestId || c.immobilizeSkippedReason || '—', {
            mono: true,
            color: 'var(--muted)',
          }),
          text((c.declaredAt || '').slice(0, 16) || '—', { color: 'var(--muted)' }),
        ],
        () => void manageStolenCase(app, c, 'edit'),
        { status: c.status },
        stolenCaseRowActions(app, c),
      );
    });
  } else if (view === 'rentalUtilization') {
    title = tt('list.rentalUtilization.title', 'Utilization');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.rentalUtilization.length,
      'agreements',
      'agreements',
    );
    ph = tt(
      'list.rentalUtilization.search',
      'Search agreement, customer, vehicle…',
    );
    primaryLabel = tt('list.rentalUtilization.primary', 'Download CSV');
    columns = cols(
      'Agreement',
      'Customer',
      'Vehicle',
      'Status',
      'Days out',
      'Distance',
      'Draft charges',
    );
    cat.rentalUtilization.forEach((row) => {
      const currency = row.currency || getStoredCurrency();
      const charge =
        row.draftChargeCents != null
          ? formatCents(row.draftChargeCents, i18n.language || 'en', currency)
          : '—';
      add(
        row.agreementId,
        [row.agreementId, row.customerId, row.vehicleId].join(' '),
        [
          text(row.agreementId, { weight: 600, mono: true }),
          text(row.customerId, { mono: true }),
          text(row.vehicleId || '—', { mono: true }),
          text(row.status),
          text(row.daysOut.toFixed(1), { color: 'var(--muted)' }),
          text(`${row.distanceKm.toFixed(1)} km`, { color: 'var(--muted)' }),
          text(charge, { mono: true }),
        ],
        () => {
          const a =
            cat.rentalAgreements.find((x) => x.id === row.agreementId) ||
            ({
              id: row.agreementId,
              customerId: row.customerId,
              vehicleId: row.vehicleId,
              status: row.status,
              startAt: row.startAt,
              endAt: row.endAt,
              currency: row.currency,
            } as RentalAgreement);
          void manageRentalAgreement(app, a, 'edit');
        },
        { status: row.status },
        rentalAgreementRowActions(
          app,
          cat.rentalAgreements.find((x) => x.id === row.agreementId) ||
            ({
              id: row.agreementId,
              customerId: row.customerId,
              vehicleId: row.vehicleId,
              status: row.status,
              startAt: row.startAt,
              endAt: row.endAt,
              currency: row.currency,
            } as RentalAgreement),
        ),
      );
    });
  } else if (view === 'immobilizeRequests') {
    title = tt('list.immobilizeRequests.title', 'Immobilize');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.immobilizeRequests.length,
      'requests',
      'requests',
    );
    primaryLabel = tt('list.immobilizeRequests.primary', 'Request immobilize');
    ph = tt(
      'list.immobilizeRequests.search',
      'Search vehicle, reason, agreement…',
    );
    filterDefs = [
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: optsFrom(cat.immobilizeRequests.map((r) => r.status)),
      },
    ];
    columns = cols('Request', 'Vehicle', 'Status', 'Reason', 'Created');
    cat.immobilizeRequests.forEach((r) => {
      add(
        r.id,
        [r.id, r.vehicleId, r.agreementId, r.reason, r.status].join(' '),
        [
          text(r.id, { weight: 600, mono: true }),
          text(r.vehicleId, { mono: true }),
          badge(immobilizeStatusMeta(r.status)),
          text(r.reason || '—', { color: 'var(--text-2)' }),
          text((r.createdAt || '').slice(0, 16) || '—', { color: 'var(--muted)' }),
        ],
        () => void manageImmobilizeRequest(app, r, 'edit'),
        { status: r.status },
        immobilizeRequestRowActions(app, r),
      );
    });
  } else if (view === 'schoolStudents') {
    title = tt('list.schoolStudents.title', 'Students');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.schoolStudents.length,
      'students',
      'students',
    );
    primaryLabel = tt('list.schoolStudents.primary', 'Add student');
    ph = tt('list.schoolStudents.search', 'Search name, grade, class…');
    filterDefs = [
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: optsFrom(cat.schoolStudents.map((s) => s.status)),
      },
    ];
    columns = cols('Student', 'Grade', 'Class', 'Status');
    cat.schoolStudents.forEach((s) => {
      const fullName = `${s.firstName} ${s.lastName}`.trim();
      const actions: RowAction[] = [
        {
          id: 'edit',
          label: 'Edit',
          icon: 'pencil',
          onClick: () => void manageSchoolStudent(app, s),
        },
        {
          id: 'link-guardian',
          label: 'Link guardian',
          icon: 'user-plus',
          onClick: () => void linkSchoolStudentGuardian(app, s),
        },
        {
          id: 'share-link',
          label: tt('list.schoolStudents.shareLink', 'Share link'),
          icon: 'link',
          onClick: () => void createSchoolStudentShareLink(app, s),
        },
        {
          id: 'revoke-share-links',
          label: tt('list.schoolStudents.revokeShareLinks', 'Revoke share links'),
          icon: 'ban',
          onClick: () => void manageSchoolStudentShareLinks(app, s),
        },
      ];
      add(
        s.id,
        [s.id, fullName, s.grade, s.className, s.externalRef].join(' '),
        [
          two(fullName || s.id, s.id),
          text(s.grade || '—'),
          text(s.className || '—'),
          badge(schoolStudentStatusMeta(s.status)),
        ],
        () => void manageSchoolStudent(app, s),
        { status: s.status },
        actions,
      );
    });
  } else if (view === 'schoolGuardians') {
    title = tt('list.schoolGuardians.title', 'Guardians');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.schoolGuardians.length,
      'guardians',
      'guardians',
    );
    primaryLabel = tt('list.schoolGuardians.primary', 'Add guardian');
    ph = tt('list.schoolGuardians.search', 'Search name, email, phone…');
    columns = cols('Guardian', 'Email', 'Phone', 'Notify');
    cat.schoolGuardians.forEach((g) => {
      const notify = [
        g.notifyEmail ? 'email' : null,
        g.notifySms ? 'sms' : null,
        g.notifyPush ? 'push' : null,
      ]
        .filter(Boolean)
        .join(', ');
      const actions: RowAction[] = [
        {
          id: 'edit',
          label: 'Edit',
          icon: 'pencil',
          onClick: () => void manageSchoolGuardian(app, g),
        },
        {
          id: 'invite',
          label: tt('list.schoolGuardians.invite', 'Invite'),
          icon: 'user-check',
          onClick: () => void inviteSchoolGuardian(app, g),
        },
      ];
      add(
        g.id,
        [g.id, g.name, g.email, g.phone].join(' '),
        [
          two(g.name, g.id),
          text(g.email || '—'),
          text(g.phone || '—'),
          text(notify || '—', { color: 'var(--muted)' }),
        ],
        () => void manageSchoolGuardian(app, g),
        undefined,
        actions,
      );
    });
  } else if (view === 'schoolAppInvites') {
    title = tt('list.schoolAppInvites.title', 'App invites');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.schoolGuardians.length,
      'guardians',
      'guardians',
    );
    primaryLabel = tt('list.schoolAppInvites.primary', 'Invite guardian');
    ph = tt('list.schoolAppInvites.search', 'Search name, email…');
    columns = cols('Guardian', 'Email', 'Last invited', 'Status');
    cat.schoolGuardians.forEach((g) => {
      const invited = g.lastInvitedAt
        ? new Date(g.lastInvitedAt).toLocaleString()
        : '—';
      const statusLabel = g.lastInvitedAt
        ? tt('list.schoolAppInvites.statusInvited', 'Invited')
        : tt('list.schoolAppInvites.statusPending', 'Not invited');
      const actions: RowAction[] = [
        {
          id: 'invite',
          label: g.lastInvitedAt
            ? tt('list.schoolAppInvites.reinvite', 'Re-invite')
            : tt('list.schoolAppInvites.invite', 'Send invite'),
          icon: 'user-check',
          onClick: () => void inviteSchoolGuardian(app, g),
        },
      ];
      add(
        g.id,
        [g.id, g.name, g.email].join(' '),
        [
          two(g.name, g.id),
          text(g.email || '—'),
          text(invited, { color: 'var(--muted)' }),
          text(statusLabel),
        ],
        undefined,
        undefined,
        actions,
      );
    });
  } else if (view === 'schoolCalendar') {
    title = tt('list.schoolCalendar.title', 'Calendar');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.schoolCalendar.length,
      'exceptions',
      'exceptions',
    );
    primaryLabel = tt('list.schoolCalendar.primary', 'Add exception');
    ph = tt('list.schoolCalendar.search', 'Search date, name, kind…');
    columns = cols('Date', 'Kind', 'Route', 'Alt route', 'Name');
    cat.schoolCalendar.forEach((ex) => {
      const routeLabel =
        cat.schoolRoutes.find((r) => r.id === ex.routeId)?.name ||
        ex.routeId ||
        tt('list.schoolCalendar.allRoutes', 'All routes');
      const altLabel =
        cat.schoolRoutes.find((r) => r.id === ex.altRouteId)?.name ||
        ex.altRouteId ||
        '—';
      const actions: RowAction[] = [
        {
          id: 'edit',
          label: tt('list.action.edit', 'Edit'),
          icon: 'pencil',
          onClick: () => void manageSchoolCalendarException(app, ex),
        },
        {
          id: 'delete',
          label: tt('list.action.delete', 'Delete'),
          icon: 'trash',
          onClick: () => void manageSchoolCalendarException(app, ex, 'delete'),
        },
      ];
      add(
        ex.id,
        [ex.id, ex.date, ex.kind, ex.name, ex.routeId].join(' '),
        [
          text(ex.date, { weight: 600, mono: true }),
          text(ex.kind === 'alt_route' ? 'Alt route' : 'No service'),
          text(routeLabel),
          text(altLabel),
          text(ex.name || '—'),
        ],
        () => void manageSchoolCalendarException(app, ex),
        { kind: ex.kind },
        actions,
      );
    });
  } else if (view === 'schoolAttendanceReport') {
    title = tt('list.schoolAttendanceReport.title', 'Attendance report');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.schoolAttendanceReport.length,
      'students',
      'students',
    );
    primaryLabel = tt('list.schoolAttendanceReport.primary', 'Download CSV');
    ph = tt('list.schoolAttendanceReport.search', 'Search student…');
    columns = cols(
      'Student',
      'Grade',
      'Run days',
      'Boarded',
      'Absent',
      'No-show',
    );
    cat.schoolAttendanceReport.forEach((row) => {
      add(
        row.studentId,
        [row.studentId, row.studentName, row.grade].join(' '),
        [
          two(row.studentName, row.studentId),
          text(row.grade || '—'),
          text(String(row.runDays)),
          text(String(row.boardedCount)),
          text(String(row.absentCount)),
          text(String(row.noShowCount)),
        ],
      );
    });
  } else if (view === 'schoolOnTimeReport') {
    title = tt('list.schoolOnTimeReport.title', 'On-time report');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.schoolOnTimeReport.length,
      'stops',
      'stops',
    );
    primaryLabel = tt('list.schoolOnTimeReport.primary', 'Download CSV');
    ph = tt('list.schoolOnTimeReport.search', 'Search route, stop…');
    columns = cols(
      'Date',
      'Route',
      'Stop',
      'Window',
      'Arrived',
      'Delay',
      'On time',
    );
    cat.schoolOnTimeReport.forEach((row) => {
      const window =
        row.windowStart || row.windowEnd
          ? `${row.windowStart || '—'}–${row.windowEnd || '—'}`
          : '—';
      const delay =
        row.delayMinutes == null
          ? '—'
          : `${row.delayMinutes > 0 ? '+' : ''}${row.delayMinutes}m`;
      const onTime = row.onTime == null ? '—' : row.onTime ? 'Yes' : 'Late';
      add(
        `${row.runId}|${row.stopId}`,
        [row.date, row.routeName, row.stopName, row.runId].join(' '),
        [
          text(row.date, { mono: true }),
          text(row.routeName),
          text(row.stopName),
          text(window, { color: 'var(--muted)' }),
          text(row.arrivedAt ? row.arrivedAt.slice(11, 16) : '—'),
          text(delay),
          text(onTime),
        ],
      );
    });
  } else if (view === 'schoolAssignments') {
    title = tt('list.schoolAssignments.title', 'Assignments');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.schoolAssignments.length,
      'assignments',
      'assignments',
    );
    primaryLabel = tt('list.schoolAssignments.primary', 'New assignment');
    ph = tt(
      'list.schoolAssignments.search',
      'Search route, vehicle, driver…',
    );
    filterDefs = [
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: optsFrom(cat.schoolAssignments.map((a) => a.status)),
      },
    ];
    columns = cols('Assignment', 'Route', 'Vehicle', 'Driver', 'Status', 'Window');
    cat.schoolAssignments.forEach((a) => {
      const route = cat.schoolRoutes.find((r) => r.id === a.routeId);
      const window = [a.effectiveFrom, a.effectiveTo]
        .filter(Boolean)
        .map((d) => (d || '').slice(0, 10))
        .join(' → ');
      add(
        a.id,
        [a.id, a.routeId, route?.name, a.vehicleId, a.driverId].join(' '),
        [
          text(a.id, { weight: 600, mono: true }),
          text(route?.name || a.routeId, { mono: !route }),
          text(a.vehicleId || '—', { mono: true }),
          text(a.driverId || '—', { mono: true }),
          badge(schoolAssignmentStatusMeta(a.status)),
          text(window || '—', { color: 'var(--muted)' }),
        ],
        () => void manageSchoolAssignment(app, a),
        { status: a.status },
      );
    });
  } else if (view === 'schoolRuns') {
    title = tt('list.schoolRuns.title', "Today's runs");
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.schoolRuns.length,
      'runs',
      'runs',
    );
    primaryLabel = tt('list.schoolRuns.primary', 'Materialize runs');
    ph = tt('list.schoolRuns.search', 'Search route, vehicle, driver…');
    filterDefs = [
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: optsFrom(cat.schoolRuns.map((r) => r.status)),
      },
    ];
    columns = cols('Run', 'Route', 'Vehicle', 'Driver', 'Status', 'Source', 'Started');
    const positionSource = cat.schoolSettings[0]?.positionSource || 'hybrid';
    cat.schoolRuns.forEach((run) => {
      const route = cat.schoolRoutes.find((r) => r.id === run.routeId);
      const actions: RowAction[] = [];
      if (run.status === 'scheduled') {
        actions.push({
          id: 'start',
          label: 'Start',
          icon: 'play',
          onClick: () => void manageSchoolRun(app, run, 'start'),
        });
        actions.push({
          id: 'cancel',
          label: 'Cancel',
          icon: 'x',
          tone: 'danger',
          onClick: () => void manageSchoolRun(app, run, 'cancel'),
        });
      }
      if (run.status === 'in_progress') {
        actions.push({
          id: 'complete',
          label: 'Complete',
          icon: 'check',
          onClick: () => void manageSchoolRun(app, run, 'complete'),
        });
        actions.push({
          id: 'cancel',
          label: 'Cancel',
          icon: 'x',
          tone: 'danger',
          onClick: () => void manageSchoolRun(app, run, 'cancel'),
        });
      }
      add(
        run.id,
        [run.id, run.routeId, route?.name, run.vehicleId, run.driverId, run.status, positionSource].join(' '),
        [
          text(run.id, { weight: 600, mono: true }),
          text(route?.name || run.routeId, { mono: !route }),
          text(run.vehicleId || '—', { mono: true }),
          text(run.driverId || '—', { mono: true }),
          badge(schoolRunStatusMeta(run.status)),
          badge(schoolPositionSourceMeta(positionSource)),
          text(run.startedAt ? run.startedAt.slice(11, 16) : '—', {
            color: 'var(--muted)',
          }),
        ],
        () => void manageSchoolRun(app, run, 'view'),
        { status: run.status },
        actions,
      );
    });
  } else if (view === 'schoolSafety') {
    title = tt('list.schoolSafety.title', 'Safety');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.schoolSafety.length,
      'alerts',
      'alerts',
    );
    ph = tt('list.schoolSafety.search', 'Search type, vehicle, notes…');
    filterDefs = [
      {
        id: 'type',
        label: tt('list.filter.type', 'Type'),
        options: optsFrom(cat.schoolSafety.map((a) => a.type)),
      },
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: optsFrom(cat.schoolSafety.map((a) => a.status)),
      },
    ];
    columns = cols('Type', 'Severity', 'Vehicle', 'Status', 'Created', 'Notes');
    cat.schoolSafety.forEach((a) => {
      add(
        a.id,
        [a.id, a.type, a.vehicleId || '', a.notes || ''].join(' '),
        [
          badge(schoolSafetyTypeMeta(a.type)),
          text(a.severity || '—'),
          text(a.vehicleId || '—', { mono: true }),
          text(a.status || '—'),
          text((a.createdAt || '—').slice(0, 16), { color: 'var(--muted)' }),
          text(a.notes || '—', { color: 'var(--muted)' }),
        ],
        undefined,
        { status: a.status, type: a.type },
      );
    });
  } else if (view === 'schoolSettings') {
    title = tt('list.schoolSettings.title', 'Transport settings');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.schoolSettings.length,
      'settings',
      'settings',
    );
    primaryLabel = tt('list.schoolSettings.primary', 'Edit settings');
    ph = tt('list.schoolSettings.search', 'Search position source…');
    columns = cols(
      'Position source',
      'Precision (m)',
      'Corridor (m)',
      'Arrival (m)',
      'Parent on deviation',
      'Medical with driver',
    );
    cat.schoolSettings.forEach((s) => {
      add(
        s.id,
        [s.id, s.positionSource, String(s.precisionM)].join(' '),
        [
          badge(schoolPositionSourceMeta(s.positionSource)),
          text(String(s.precisionM), { mono: true }),
          text(String(s.corridorRadiusM ?? 200), { mono: true }),
          text(String(s.arrivalImminentM ?? 500), { mono: true }),
          text(s.notifyParentOnDeviation ? 'Yes' : 'No'),
          text(s.shareMedicalWithDriver ? 'Yes' : 'No'),
        ],
        () => void manageSchoolSettings(app, s),
      );
    });
  } else if (view === 'branches') {
    title = tt('list.branches.title', 'Branches');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.branches.length,
      'branches',
      'branches',
    );
    primaryLabel = tt('list.branches.primary', 'Add branch');
    ph = tt('list.branches.search', 'Search name, code, city…');
    filterDefs = [
      {
        id: 'city',
        label: tt('list.filter.city', 'City'),
        options: optsFrom(cat.branches.map((b) => b.city || '')),
      },
    ];
    columns = cols('Branch', 'Code', 'City', 'Contact');
    cat.branches.forEach((b) => {
      add(
        b.id,
        [b.id, b.name, b.code, b.city, b.contact].join(' '),
        [
          two(b.name, b.id),
          text(b.code || '—', { mono: true }),
          text(b.city || '—', { color: 'var(--text-2)' }),
          text(b.contact || '—', { color: 'var(--text-2)' }),
        ],
        () => void manageBranch(app, b, 'edit'),
        { city: b.city || '' },
        branchRowActions(app, b),
      );
    });
  } else if (view === 'roles') {
    title = tt('list.roles.title', 'Custom roles');
    subtitle = apiSubtitle(app.apiConnected, cat.roles.length, 'roles', 'roles');
    primaryLabel = tt('list.roles.primary', 'Add role');
    ph = tt('list.roles.search', 'Search name, permission…');
    columns = cols('Role', 'Permissions', 'Description');
    cat.roles.forEach((r) => {
      const perms = (r.permissions || []).join(', ');
      add(
        r.id,
        [r.id, r.name, perms, r.description].join(' '),
        [
          two(r.name, r.id),
          text(perms || '—', { color: 'var(--text-2)' }),
          text(r.description || '—', { color: 'var(--muted)' }),
        ],
        () => void manageRole(app, r, 'edit'),
        undefined,
        roleRowActions(app, r),
      );
    });
  } else if (view === 'maintenanceVendors') {
    title = tt('list.maintenanceVendors.title', 'Vendors');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.maintenanceVendors.length,
      'vendors',
      'vendors',
    );
    primaryLabel = tt('list.maintenanceVendors.primary', 'Add vendor');
    ph = tt('list.maintenanceVendors.search', 'Search name, contact…');
    columns = cols('Vendor', 'Contact', 'Phone', 'Email');
    cat.maintenanceVendors.forEach((v) => {
      add(
        v.id,
        [v.id, v.name, v.contact, v.phone, v.email].join(' '),
        [
          two(v.name, v.id),
          text(v.contact || '—'),
          text(v.phone || '—', { mono: true }),
          text(v.email || '—', { color: 'var(--text-2)' }),
        ],
        () => void manageMaintenanceVendor(app, v, 'edit'),
        undefined,
        vendorRowActions(app, v),
      );
    });
  } else if (view === 'maintenanceTemplates') {
    title = tt('list.maintenanceTemplates.title', 'Service templates');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.maintenanceTemplates.length,
      'templates',
      'templates',
    );
    primaryLabel = tt('list.maintenanceTemplates.primary', 'Add template');
    ph = tt('list.maintenanceTemplates.search', 'Search name, type…');
    filterDefs = [
      {
        id: 'active',
        label: tt('list.filter.active', 'Active'),
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
      },
    ];
    columns = cols('Template', 'Type', 'Interval', 'Priority', 'Active');
    cat.maintenanceTemplates.forEach((t) => {
      const interval =
        t.intervalHours > 0
          ? `${t.intervalHours} h`
          : t.intervalDays > 0
            ? `${t.intervalDays}d`
            : t.intervalKm > 0
              ? `${t.intervalKm} km`
              : '—';
      add(
        t.id,
        [t.id, t.name, t.serviceType].join(' '),
        [
          two(t.name, t.id),
          text(t.serviceType, { color: 'var(--text-2)' }),
          text(interval, { mono: true }),
          text(t.priority),
          text(t.active ? 'Yes' : 'No', {
            color: t.active ? 'var(--green)' : 'var(--muted)',
          }),
        ],
        () => void manageMaintenanceTemplate(app, t, 'edit'),
        { active: String(t.active) },
        maintenanceTemplateRowActions(app, t),
      );
    });
  } else if (view === 'complianceDocTypes') {
    title = tt('list.complianceDocTypes.title', 'Document types');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.complianceDocTypes.length,
      'types',
      'types',
    );
    primaryLabel = tt('list.complianceDocTypes.primary', 'Add type');
    ph = tt('list.complianceDocTypes.search', 'Search name, entity…');
    filterDefs = [
      {
        id: 'entityType',
        label: tt('list.filter.entityType', 'Entity'),
        options: optsFrom(cat.complianceDocTypes.map((d) => d.entityType)),
      },
    ];
    columns = cols('Type', 'Entity', 'Required');
    cat.complianceDocTypes.forEach((d) => {
      add(
        d.id,
        [d.id, d.name, d.entityType].join(' '),
        [
          two(d.name, d.id),
          text(d.entityType, { color: 'var(--text-2)' }),
          text(d.required ? 'Required' : 'Optional', {
            color: d.required ? 'var(--amber)' : 'var(--muted)',
          }),
        ],
        () => void manageComplianceDocType(app, d, 'edit'),
        { entityType: d.entityType },
        complianceDocTypeRowActions(app, d),
      );
    });
  } else if (view === 'maintenanceReminders') {
    title = tt('list.maintenanceReminders.title', 'Maintenance reminders');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.maintenanceReminders.length,
      'settings',
      'settings',
    );
    primaryLabel = tt('list.maintenanceReminders.primary', 'Configure reminders');
    ph = tt('list.maintenanceReminders.search', 'Search recipients…');
    columns = cols('Settings', 'Days before', 'Recipients', 'Active');
    cat.maintenanceReminders.forEach((s) => {
      const recipients = (s.recipients || []).join(', ');
      add(
        s.id,
        [s.id, recipients].join(' '),
        [
          text('Reminder settings', { weight: 600 }),
          text(String(s.daysBefore), { mono: true }),
          text(recipients || '—', { color: 'var(--text-2)' }),
          text(s.active ? 'On' : 'Off', {
            color: s.active ? 'var(--green)' : 'var(--muted)',
          }),
        ],
        () => void manageMaintenanceReminders(app, s),
      );
    });
  } else if (view === 'driverReminders') {
    title = tt('list.driverReminders.title', 'Expiry reminders');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.driverReminders.length,
      'settings',
      'settings',
    );
    primaryLabel = tt('list.driverReminders.primary', 'Configure reminders');
    ph = tt('list.driverReminders.search', 'Search recipients…');
    columns = cols('Settings', 'Days before', 'Recipients', 'Active');
    cat.driverReminders.forEach((s) => {
      const recipients = (s.recipients || []).join(', ');
      add(
        s.id,
        [s.id, recipients].join(' '),
        [
          text('Expiry reminder settings', { weight: 600 }),
          text(String(s.daysBefore), { mono: true }),
          text(recipients || '—', { color: 'var(--text-2)' }),
          text(s.active ? 'On' : 'Off', {
            color: s.active ? 'var(--green)' : 'var(--muted)',
          }),
        ],
        () => void manageDriverReminders(app, s),
      );
    });
  } else if (view === 'retention') {
    title = tt('list.retention.title', 'Data retention');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.retention.length,
      'settings',
      'settings',
    );
    primaryLabel = tt('list.retention.primary', 'Configure retention');
    ph = tt('list.retention.search', 'Search…');
    columns = cols('Settings', 'Retention days', 'Legal hold', 'Updated');
    cat.retention.forEach((s) => {
      add(
        s.id,
        [s.id, String(s.retentionDays)].join(' '),
        [
          text('Position retention', { weight: 600 }),
          text(String(s.retentionDays), { mono: true }),
          text(s.legalHold ? 'On' : 'Off', {
            color: s.legalHold ? 'var(--amber)' : 'var(--green)',
          }),
          text(s.updatedAt || '—', { color: 'var(--muted)' }),
        ],
        () => void manageRetention(app, s),
      );
    });
  } else if (view === 'driverTraining') {
    title = tt('list.driverTraining.title', 'Driver training');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.driverTraining.length,
      'records',
      'records',
    );
    primaryLabel = tt('list.driverTraining.primary', 'Add training');
    ph = tt('list.driverTraining.search', 'Search course, driver…');
    columns = cols('Course', 'Driver', 'Provider', 'Completed', 'Expires');
    cat.driverTraining.forEach((t) => {
      add(
        t.id,
        [t.id, t.courseName, t.driverName, t.provider, t.driverId].join(' '),
        [
          two(t.courseName, t.id),
          text(t.driverName || t.driverId || '—'),
          text(t.provider || '—', { color: 'var(--text-2)' }),
          text(t.completedAt || '—', { mono: true }),
          text(t.expiresAt || '—', { mono: true }),
        ],
        () => void manageDriverTraining(app, t, 'edit'),
        undefined,
        driverTrainingRowActions(app, t),
      );
    });
  } else if (view === 'driverIncidents') {
    title = tt('list.driverIncidents.title', 'Driver incidents');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.driverIncidents.length,
      'incidents',
      'incidents',
    );
    primaryLabel = tt('list.driverIncidents.primary', 'Log incident');
    ph = tt('list.driverIncidents.search', 'Search driver, category…');
    filterDefs = [
      {
        id: 'severity',
        label: tt('list.filter.severity', 'Severity'),
        options: optsFrom(cat.driverIncidents.map((i) => i.severity)),
      },
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: optsFrom(cat.driverIncidents.map((i) => i.status)),
      },
    ];
    columns = cols('Incident', 'Driver', 'Severity', 'Occurred', 'Status');
    cat.driverIncidents.forEach((i) => {
      add(
        i.id,
        [i.id, i.category, i.driverName, i.driverId, i.description].join(' '),
        [
          two(i.category || 'Incident', i.id),
          text(i.driverName || i.driverId || '—'),
          text(i.severity || '—', { color: 'var(--text-2)' }),
          text(i.occurredAt || '—', { mono: true }),
          text(i.status || '—', {
            color: i.status === 'open' ? 'var(--amber)' : 'var(--muted)',
          }),
        ],
        () => void manageDriverIncident(app, i, 'edit'),
        { severity: i.severity, status: i.status },
        driverIncidentRowActions(app, i),
      );
    });
  } else if (view === 'jobTemplates') {
    title = tt('list.jobTemplates.title', 'Job templates');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.jobTemplates.length,
      'templates',
      'templates',
    );
    primaryLabel = tt('list.jobTemplates.primary', 'Add template');
    ph = tt('list.jobTemplates.search', 'Search name, customer…');
    filterDefs = [
      {
        id: 'active',
        label: tt('list.filter.active', 'Active'),
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
      },
    ];
    columns = cols('Template', 'Customer', 'Priority', 'Stops', 'Active');
    cat.jobTemplates.forEach((t) => {
      add(
        t.id,
        [t.id, t.name, t.customerName, t.priority].join(' '),
        [
          two(t.name, t.id),
          text(t.customerName || '—', { color: 'var(--text-2)' }),
          text(t.priority || '—'),
          text(String(t.stops?.length || 0), { mono: true }),
          text(t.active ? 'Yes' : 'No', {
            color: t.active ? 'var(--green)' : 'var(--muted)',
          }),
        ],
        () => void manageJobTemplate(app, t, 'edit'),
        { active: String(t.active) },
        jobTemplateRowActions(app, t),
      );
    });
  } else if (view === 'jobSchedules') {
    title = tt('list.jobSchedules.title', 'Recurring schedules');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.jobSchedules.length,
      'schedules',
      'schedules',
    );
    primaryLabel = tt('list.jobSchedules.primary', 'Add schedule');
    ph = tt('list.jobSchedules.search', 'Search name, template…');
    filterDefs = [
      {
        id: 'active',
        label: tt('list.filter.active', 'Active'),
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
      },
    ];
    columns = cols('Schedule', 'Template', 'Interval', 'Next run', 'Active');
    cat.jobSchedules.forEach((s) => {
      add(
        s.id,
        [s.id, s.name, s.templateId, s.templateName].join(' '),
        [
          two(s.name || s.id, s.id),
          text(s.templateName || s.templateId || '—', {
            color: 'var(--text-2)',
          }),
          text(`${s.intervalDays}d`, { mono: true }),
          text(s.nextRunAt || '—', { mono: true }),
          text(s.active ? 'Yes' : 'No', {
            color: s.active ? 'var(--green)' : 'var(--muted)',
          }),
        ],
        () => void manageJobSchedule(app, s, 'edit'),
        { active: String(s.active) },
        jobScheduleRowActions(app, s),
      );
    });
  } else if (view === 'jobFailureReasons') {
    title = tt('list.jobFailureReasons.title', 'Failure reasons');
    subtitle = apiSubtitle(
      app.apiConnected,
      cat.jobFailureReasons.length,
      'reasons',
      'reasons',
    );
    primaryLabel = tt('list.jobFailureReasons.primary', 'Add reason');
    ph = tt('list.jobFailureReasons.search', 'Search code, label…');
    filterDefs = [
      {
        id: 'active',
        label: tt('list.filter.active', 'Active'),
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
      },
    ];
    columns = cols('Reason', 'Code', 'Active');
    cat.jobFailureReasons.forEach((f) => {
      add(
        f.id,
        [f.id, f.code, f.label].join(' '),
        [
          two(f.label, f.id),
          text(f.code, { mono: true, color: 'var(--text-2)' }),
          text(f.active ? 'Yes' : 'No', {
            color: f.active ? 'var(--green)' : 'var(--muted)',
          }),
        ],
        () => void manageJobFailureReason(app, f, 'edit'),
        { active: String(f.active) },
        jobFailureReasonRowActions(app, f),
      );
    });
  } else if (view === 'jobImport') {
    title = tt('list.jobImport.title', 'Import jobs');
    subtitle = tt(
      'list.jobImport.subtitle',
      'Upload a CSV to create jobs in bulk',
    );
    primaryLabel = tt('list.jobImport.primary', 'Import CSV');
    ph = tt('list.jobImport.search', 'Search…');
    columns = cols('Import');
  } else if (view === 'classes') {
    title = tt('list.classes.title', 'Vehicle Classes');
    subtitle = apiSubtitle(app.apiConnected, cat.classes.length, 'classes', 'classes');
    primaryLabel = tt('list.classes.primary', 'Add class');
    ph = tt('list.classes.search', 'Search class, fuel, capacity…');
    filterDefs = [
      { id: 'fuel', label: tt('list.filter.fuel', 'Fuel'), options: optsFrom(cat.classes.map((c) => c.fuelType)) },
    ];
    columns = cols('Class', 'Capacity', 'Fuel', ['Vehicles', 'right'], 'Marker');
    cat.classes.forEach((c) => {
      add(
        c.id,
        [c.id, c.name, c.fuelType, c.capacity].join(' '),
        [
          two(c.name, c.id),
          text(c.capacity, { color: 'var(--text-2)' }),
          text(c.fuelType, { color: 'var(--text-2)' }),
          text(String(c.vehicleCount), { mono: true }),
          text(c.markerColor, { mono: true, color: c.markerColor }),
        ],
        () => void manageClass(app, c, 'edit'),
        { fuel: c.fuelType },
        classRowActions(app, c),
      );
    });
  } else if (view === 'groups') {
    title = tt('list.groups.title', 'Vehicle Groups');
    subtitle = apiSubtitle(app.apiConnected, cat.groups.length, 'groups', 'groups');
    primaryLabel = tt('list.groups.primary', 'Create group');
    ph = tt('list.groups.search', 'Search group, region…');
    filterDefs = [
      { id: 'region', label: tt('list.filter.region', 'Region'), options: optsFrom(cat.groups.map((g) => g.region)) },
    ];
    columns = cols('Group', 'Region', 'Parent', ['Vehicles', 'right'], 'Manager');
    cat.groups.forEach((g) => {
      add(
        g.id,
        [g.id, g.name, g.region, g.manager].join(' '),
        [
          two(g.name, g.id),
          text(g.region, { color: 'var(--text-2)' }),
          text(g.parent ?? '—', {
            color: g.parent ? 'var(--text-2)' : 'var(--muted)',
          }),
          text(String(g.vehicleCount), { mono: true }),
          text(g.manager, { color: 'var(--text-2)' }),
        ],
        () => void manageGroup(app, g, 'edit'),
        { region: g.region },
        groupRowActions(app, g),
      );
    });
  } else if (view === 'copairs') {
    title = tt('list.copairs.title', 'Co-driver Pairs');
    subtitle = apiSubtitle(app.apiConnected, cat.coPairs.length, 'pairings', 'pairings');
    primaryLabel = tt('list.copairs.primary', 'New pairing');
    ph = tt('list.copairs.search', 'Search drivers, vehicle…');
    filterDefs = [
      { id: 'status', label: tt('list.filter.status', 'Status'), options: optsFrom(cat.coPairs.map((p) => p.status)) },
    ];
    columns = cols('Pair', 'Primary', 'Co-driver', 'Vehicle', 'Effective', 'Status');
    cat.coPairs.forEach((p) => {
      const openVeh = linkVehicle(app, p.vehicle);
      const openPrimary = linkDriver(app, p.primaryDriver);
      const openCo = linkDriver(app, p.coDriver);
      add(
        p.id,
        [p.id, p.primaryDriver, p.coDriver, p.vehicle].join(' '),
        [
          text(p.id, { weight: 600, mono: true }),
          openPrimary
            ? link(p.primaryDriver, openPrimary)
            : text(p.primaryDriver),
          openCo
            ? link(p.coDriver, openCo)
            : text(p.coDriver, { color: 'var(--text-2)' }),
          openVeh && p.vehicle
            ? link(p.vehicle, openVeh, { mono: true })
            : text(p.vehicle, { mono: true }),
          text(
            p.effectiveTo
              ? `${p.effectiveFrom} → ${p.effectiveTo}`
              : p.effectiveFrom,
            { color: 'var(--muted)' },
          ),
          badge(pairMeta(p.status)),
        ],
        () => void manageCoPair(app, p),
        { status: p.status },
      );
    });
  } else if (view === 'webhooks') {
    title = tt('list.webhooks.title', 'Webhooks');
    subtitle = apiSubtitle(app.apiConnected, cat.webhooks.length, 'webhooks', 'webhooks');
    primaryLabel = tt('list.webhooks.primary', 'Add webhook');
    ph = tt('list.webhooks.search', 'Search endpoint, event…');
    filterDefs = [
      {
        id: 'status',
        label: tt('list.filter.status', 'Status'),
        options: [
          { value: 'active', label: 'Active' },
          { value: 'paused', label: 'Paused' },
        ],
      },
      { id: 'event', label: tt('list.filter.event', 'Event'), options: optsFrom(cat.webhooks.flatMap((w) => w.events.split(/[,\s]+/).filter(Boolean))) },
    ];
    columns = cols(
      'Endpoint',
      'Events',
      ['Success rate', 'right'],
      ['Deliveries', 'right'],
      'Last delivery',
      'Status',
    );
    cat.webhooks.forEach((w) => {
      add(
        w.id,
        [w.id, w.name, w.endpoint, w.events].join(' '),
        [
          two(w.name, w.endpoint),
          text(w.events, { color: 'var(--text-2)' }),
          text(`${w.successRate}%`, {
            mono: true,
            color: w.successRate >= 99 ? 'var(--green)' : 'var(--amber)',
          }),
          text(String(w.deliveries), { mono: true }),
          text(w.lastDelivery || '—', { color: 'var(--muted)' }),
          badge(
            w.active
              ? ['Active', 'var(--green)', 'var(--green-subtle)']
              : ['Paused', 'var(--amber)', 'var(--amber-subtle)'],
          ),
        ],
        () => void manageWebhook(app, w, 'edit'),
        { status: w.active ? 'active' : 'paused', event: w.events },
        webhookRowActions(app, w),
      );
    });
  } else if (view === 'models') {
    title = tt('list.models.title', 'Device Models');
    subtitle = apiSubtitle(app.apiConnected, cat.deviceModels.length, 'models', 'models');
    primaryLabel = tt('list.models.primary', 'Add model');
    ph = tt('list.models.search', 'Search model, manufacturer…');
    filterDefs = [
      { id: 'manufacturer', label: tt('list.filter.manufacturer', 'Manufacturer'), options: optsFrom(cat.deviceModels.map((m) => m.manufacturer)) },
      { id: 'protocol', label: tt('list.filter.protocol', 'Protocol'), options: optsFrom(cat.deviceModels.map((m) => m.protocol)) },
    ];
    columns = cols(
      'Model',
      'Manufacturer',
      'Protocol',
      'Capabilities',
      'Certifications',
      'Firmware',
    );
    cat.deviceModels.forEach((m) => {
      const caps = [
        m.capCan ? 'CAN' : '',
        m.capFuelProbe ? 'Fuel' : '',
        m.capCamera ? 'Cam' : '',
        m.capTemp ? 'Temp' : '',
        m.capIo ? 'I/O' : '',
        m.capBackupBattery ? 'Batt' : '',
        m.capImmobilize ? 'Immob' : '',
      ]
        .filter(Boolean)
        .join(' · ');
      add(
        m.id,
        [m.id, m.name, m.manufacturer, m.decoder, m.certifications, m.protocolNotes].join(' '),
        [
          two(m.name, m.id),
          text(m.manufacturer, { color: 'var(--text-2)' }),
          text(m.protocol, { mono: true }),
          text(caps || m.capabilities || '—', { color: 'var(--muted)' }),
          text(m.certifications || '—', { color: 'var(--text-2)' }),
          text(m.firmwareCompat, { mono: true, color: 'var(--text-2)' }),
        ],
        () => void manageModel(app, m, 'edit'),
        { manufacturer: m.manufacturer, protocol: m.protocol },
        modelRowActions(app, m),
      );
    });
  } else if (view === 'firmware') {
    title = tt('list.firmware.title', 'Firmware');
    subtitle = apiSubtitle(app.apiConnected, cat.firmware.length, 'releases', 'releases');
    primaryLabel = tt('list.firmware.primary', 'Upload package');
    ph = tt('list.firmware.search', 'Search version, model…');
    filterDefs = [
      { id: 'rollout', label: tt('list.filter.rollout', 'Rollout'), options: optsFrom(cat.firmware.map((f) => f.rollout)) },
      { id: 'model', label: tt('list.filter.model', 'Model'), options: optsFrom(cat.firmware.map((f) => f.model)) },
    ];
    columns = cols('Version', 'Model', 'Size', 'Released', 'Notes', 'Rollout');
    cat.firmware.forEach((f) => {
      add(
        f.id,
        [f.id, f.version, f.model, f.notes].join(' '),
        [
          two(f.version, f.id),
          text(f.model, { color: 'var(--text-2)' }),
          text(f.size, { mono: true }),
          text(f.released, { color: 'var(--muted)' }),
          text(f.notes, { color: 'var(--muted)' }),
          badge(firmwareMeta(f.rollout)),
        ],
        undefined,
        { rollout: f.rollout, model: f.model },
      );
    });
  } else if (view === 'flags') {
    title = tt('list.flags.title', 'Feature Flags');
    subtitle = apiSubtitle(app.apiConnected, cat.flags.length, 'flags', 'flags');
    primaryLabel = tt('list.flags.primary', 'Create flag');
    ph = tt('list.flags.search', 'Search flag, owner…');
    filterDefs = [
      { id: 'env', label: tt('list.filter.env', 'Env'), options: optsFrom(cat.flags.map((f) => f.env)) },
      {
        id: 'state',
        label: tt('list.filter.state', 'State'),
        options: [
          { value: 'on', label: 'On' },
          { value: 'off', label: 'Off' },
        ],
      },
    ];
    columns = cols(
      'Flag',
      'Environment',
      'Owner',
      ['Rollout', 'right'],
      'Updated',
      'State',
    );
    cat.flags.forEach((f) => {
      add(
        f.id,
        [f.id, f.name, f.env, f.owner].join(' '),
        [
          two(f.name, f.id),
          text(f.env, { color: 'var(--text-2)' }),
          text(f.owner, { color: 'var(--text-2)' }),
          bar(f.rolloutPct, `${f.rolloutPct}%`, 'var(--accent)'),
          text(f.updated, { color: 'var(--muted)' }),
          badge(
            f.enabled
              ? ['On', 'var(--green)', 'var(--green-subtle)']
              : ['Off', 'var(--muted)', 'var(--surface-2)'],
          ),
        ],
        () => void manageFlag(app, f, 'edit'),
        { env: f.env, state: f.enabled ? 'on' : 'off' },
        flagRowActions(app, f),
      );
    });
  } else if (view === 'gdpr') {
    title = tt('list.gdprView.title', 'GDPR');
    subtitle = apiSubtitle(app.apiConnected, cat.gdpr.length, 'requests', 'requests');
    primaryLabel = tt('list.gdprView.primary', 'New request');
    ph = tt('list.gdprView.search', 'Search subject, type…');
    filterDefs = [
      { id: 'type', label: tt('list.filter.type', 'Type'), options: optsFrom(cat.gdpr.map((r) => r.type)) },
      { id: 'status', label: tt('list.filter.status', 'Status'), options: optsFrom(cat.gdpr.map((r) => r.status)) },
    ];
    columns = cols('Request', 'Subject', 'Type', 'Requested', 'Due', 'Status', 'Export');
    cat.gdpr.forEach((r) => {
      const canDownload =
        r.status === 'completed' &&
        r.type === 'export' &&
        Boolean(r.downloadUrl || r.id);
      add(
        r.id,
        [r.id, r.subject, r.type].join(' '),
        [
          text(r.id, { weight: 600, mono: true }),
          text(r.subject),
          text(r.type === 'export' ? 'Export' : 'Deletion', {
            color: 'var(--text-2)',
          }),
          text(r.requested, { color: 'var(--muted)' }),
          text(r.due, { color: 'var(--muted)' }),
          badge(gdprMeta(r.status)),
          canDownload
            ? link('Download', () => {
                void api
                  .downloadGdprRequest(r.id, r.artifactFileName || 'gdpr-export.json')
                  .catch((e) => {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Download failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  });
              })
            : text(r.type === 'export' ? '—' : 'n/a', { color: 'var(--muted)' }),
        ],
        undefined,
        { type: r.type, status: r.status },
      );
    });
  }

  if (rows.some((r) => r.cells.actions) && !columns.some((c) => c.id === 'actions')) {
    columns = [...columns, { id: 'actions', label: '', align: 'right' }];
  }

  return {
    title,
    subtitle,
    primaryLabel,
    searchPlaceholder: ph,
    filters: filterDefs,
    columns,
    rows,
    count: rows.length,
  };
}
