import type { AppView, Vehicle } from '../data/types';
import type {
  DataTableCell,
  DataTableColumn,
  DataTableRow,
} from '../components/ui/DataTable';
import type { FilterMenuOption } from '../components/ui/FilterMenu';
import {
  assetMeta,
  firmwareMeta,
  gdprMeta,
  pairMeta,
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
import type { OstoulContextValue } from './OstoulProvider';
import { linkDriver, linkVehicle } from './entityLinks';
import { api } from '../lib/api/client';
import { editFormSpecs } from '../lib/forms/specs';
import type { ApiKey } from '../data/types';
import {
  manageAsset,
  manageClass,
  manageCoPair,
  manageFlag,
  manageGroup,
  manageModel,
  manageUser,
  manageWebhook,
  manageWorkOrder,
} from './catalogActions';

const LIST_VIEWS: AppView[] = [
  'trips',
  'vehicles',
  'drivers',
  'devices',
  'users',
  'audit',
  'apikeys',
  'maintenance',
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

async function manageApiKey(app: OstoulContextValue, k: ApiKey) {
  if (!app.apiConnected) {
    app.pushToast({
      tone: 'danger',
      title: 'API unavailable',
      msg: 'Connect to the API to manage keys.',
    });
    return;
  }
  const values = await app.openForm(editFormSpecs.manageApiKey({ name: k.name }));
  if (!values) return;
  try {
    if (String(values.action) === 'revoke') {
      const ok = await app.confirm({
        title: 'Revoke API key',
        message: `Revoke API key “${k.name}”? This cannot be undone.`,
        confirmLabel: 'Revoke',
        danger: true,
      });
      if (!ok) return;
      await api.revokeApiKey(k.id);
      await app.refreshCatalog(['apiKeys']);
      app.pushToast({
        tone: 'success',
        title: 'API key revoked',
        msg: k.name,
      });
      return;
    }
    const res = await api.rotateApiKey(k.id);
    await app.refreshCatalog(['apiKeys']);
    const secret = String(res.secret || res.key || res.token || res.rawKey || '');
    app.pushToast({
      tone: 'success',
      title: 'API key rotated',
      msg: secret
        ? `New secret (copy now): ${secret}`
        : 'New secret issued — copy it from the API response if shown once.',
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'API key action failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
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

function apiSubtitle(connected: boolean, count: number, noun: string): string {
  if (!connected) return `API unavailable — no ${noun} loaded`;
  return `${count} ${noun} from API`;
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

const DATE_RANGE_OPTS: FilterMenuOption[] = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
];

const SIGNAL_OPTS: FilterMenuOption[] = [
  { value: 'strong', label: 'Strong' },
  { value: 'fair', label: 'Fair' },
  { value: 'weak', label: 'Weak' },
];

function signalBucket(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return 'weak';
  if (n >= 70) return 'strong';
  if (n >= 30) return 'fair';
  return 'weak';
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
  let ph = 'Search…';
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
    rows.push({ id, cells: cellMap, onClick });
  };

  if (view === 'trips') {
    title = 'Trips';
    subtitle = apiSubtitle(app.apiConnected, app.trips.length, 'trips');
    ph = 'Search trip, plate, driver, city…';
    filterDefs = [
      { id: 'dateRange', label: 'Date range', options: DATE_RANGE_OPTS },
      { id: 'vehicle', label: 'Vehicle', options: optsFrom(app.trips.map((t) => t.plate)) },
      { id: 'status', label: 'Status', options: optsFrom(app.trips.map((t) => t.status)) },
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
        [t.plate, t.driver, t.from, t.to, t.id].join(' '),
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
    title = 'Vehicles';
    subtitle = apiSubtitle(app.apiConnected, vehicles.length, 'vehicles');
    primaryLabel = 'Add vehicle';
    ph = 'Search plate, VIN, driver, device…';
    filterDefs = [
      { id: 'status', label: 'Status', options: optsFrom(vehicles.map((v) => v.status)) },
      { id: 'group', label: 'Group', options: optsFrom(vehicles.map((v) => v.group)) },
      { id: 'class', label: 'Class', options: optsFrom(vehicles.map((v) => v.cls)) },
    ];
    columns = cols(
      'Vehicle',
      'Class',
      'Group',
      'Driver',
      'Device',
      'Status',
      ['Odometer (km)', 'right'],
      'Fuel',
      'Updated',
    );
    vehicles.forEach((v) => {
      const m = statusMeta(v.status);
      const odoLabel = v.odo ? v.odo.toLocaleString('en-US') : '—';
      add(
        v.id,
        [v.plate, v.driver, v.device, v.group, v.cls].join(' '),
        [
          two(v.plate, v.model || '—'),
          text(v.cls, { color: 'var(--text-2)' }),
          text(v.group, { color: 'var(--text-2)' }),
          text(v.driver, { color: 'var(--text-2)' }),
          text(v.device, { mono: true, color: 'var(--text-2)' }),
          badge([m.label, m.color, m.bg]),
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
        () => app.openVehicleDetail(v),
        { status: v.status, group: v.group, class: v.cls },
      );
    });
  } else if (view === 'devices') {
    title = 'Devices';
    subtitle = apiSubtitle(app.apiConnected, app.devices.length, 'devices');
    primaryLabel = 'Provision device';
    ph = 'Search IMEI, serial, vehicle…';
    filterDefs = [
      { id: 'state', label: 'State', options: optsFrom(app.devices.map((d) => d.state)) },
      { id: 'model', label: 'Model', options: optsFrom(app.devices.map((d) => d.model)) },
      { id: 'signal', label: 'Signal', options: SIGNAL_OPTS },
    ];
    columns = cols(
      'Device',
      'Ostoul ID',
      'Model',
      'Vehicle',
      'Mapping',
      'State',
      'Firmware',
      'Last message',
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
          text(d.mapped ? 'Mapped' : 'Unmapped', {
            color: d.mapped ? 'var(--green)' : 'var(--muted)',
          }),
          badge(deviceMeta(d.state)),
          text(d.firmware, { mono: true, color: 'var(--text-2)' }),
          text(d.lastMsg, { color: 'var(--muted)' }),
        ],
        () => app.openDevice(d),
        { state: d.state, model: d.model, signal: signalBucket(d.signal) },
      );
    });
  } else if (view === 'drivers') {
    title = 'Driver Roster';
    subtitle = apiSubtitle(app.apiConnected, cat.drivers.length, 'drivers');
    primaryLabel = 'Add driver';
    ph = 'Search driver, vehicle, phone…';
    filterDefs = [
      { id: 'status', label: 'Status', options: optsFrom(cat.drivers.map((d) => d.status)) },
      { id: 'license', label: 'License', options: optsFrom(cat.drivers.map((d) => d.license)) },
    ];
    columns = cols('Driver', 'Status', 'Vehicle', 'License', 'Safety', 'Last trip');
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
          d.safety
            ? bar(
                d.safety,
                String(d.safety),
                d.safety >= 85 ? 'var(--green)' : d.safety >= 70 ? 'var(--amber)' : 'var(--red)',
              )
            : text('—', { color: 'var(--muted)' }),
          text(d.lastTrip || '—', { color: 'var(--text-2)' }),
        ],
        () => app.openDriver(d),
        { status: d.status, license: d.license },
      );
    });
  } else if (view === 'users') {
    title = 'Users & Roles';
    subtitle = apiSubtitle(app.apiConnected, cat.users.length, 'users');
    primaryLabel = 'Invite user';
    ph = 'Search name, email, role…';
    filterDefs = [
      { id: 'role', label: 'Role', options: optsFrom(cat.users.map((u) => u.role)) },
      { id: 'status', label: 'Status', options: optsFrom(cat.users.map((u) => u.status)) },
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
            ? badge(['On', 'var(--green)', 'var(--green-subtle)'])
            : badge(['Off', 'var(--muted)', 'var(--surface-2)'], false),
          text(u.lastActive || '—', { color: 'var(--muted)' }),
        ],
        () => void manageUser(app, u),
        { role: u.role, status: u.status },
      );
    });
  } else if (view === 'audit') {
    title = 'Audit Log';
    subtitle = apiSubtitle(app.apiConnected, cat.audit.length, 'audit entries');
    ph = 'Search actor, action, entity…';
    filterDefs = [
      { id: 'dateRange', label: 'Date range', options: DATE_RANGE_OPTS },
      { id: 'actor', label: 'Actor', options: optsFrom(cat.audit.map((a) => a.actor)) },
      { id: 'action', label: 'Action', options: optsFrom(cat.audit.map((a) => a.action)) },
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
    title = 'API Keys';
    subtitle = apiSubtitle(app.apiConnected, cat.apiKeys.length, 'API keys');
    primaryLabel = 'Create key';
    ph = 'Search key name…';
    filterDefs = [
      { id: 'status', label: 'Status', options: optsFrom(cat.apiKeys.map((k) => k.status)) },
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
        k.status === 'active' && k.id
          ? () => void manageApiKey(app, k)
          : undefined,
        { status: k.status },
      );
    });
  } else if (view === 'maintenance') {
    title = 'Maintenance';
    subtitle = apiSubtitle(app.apiConnected, cat.maintenance.length, 'work orders');
    primaryLabel = 'New work order';
    ph = 'Search work order, vehicle, service…';
    filterDefs = [
      { id: 'status', label: 'Status', options: optsFrom(cat.maintenance.map((w) => w.status)) },
      { id: 'priority', label: 'Priority', options: optsFrom(cat.maintenance.map((w) => w.priority)) },
      { id: 'vehicle', label: 'Vehicle', options: optsFrom(cat.maintenance.map((w) => w.vehicle)) },
    ];
    columns = cols(
      'Work order',
      'Vehicle',
      'Service',
      'Priority',
      'Due',
      'Assignee',
      ['Cost (MAD)', 'right'],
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
        () => void manageWorkOrder(app, w),
        { status: w.status, priority: w.priority, vehicle: w.vehicle },
      );
    });
  } else if (view === 'ota') {
    title = 'OTA Campaigns';
    subtitle = apiSubtitle(app.apiConnected, cat.ota.length, 'campaigns');
    primaryLabel = 'New campaign';
    ph = 'Search campaign, model…';
    filterDefs = [
      { id: 'status', label: 'Status', options: optsFrom(cat.ota.map((c) => c.status)) },
      { id: 'model', label: 'Model', options: optsFrom(cat.ota.map((c) => c.model)) },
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
    title = 'Assets';
    subtitle = apiSubtitle(app.apiConnected, cat.assets.length, 'assets');
    primaryLabel = 'Add asset';
    ph = 'Search asset, type, site…';
    filterDefs = [
      { id: 'type', label: 'Type', options: optsFrom(cat.assets.map((a) => a.type)) },
      { id: 'status', label: 'Status', options: optsFrom(cat.assets.map((a) => a.status)) },
      { id: 'site', label: 'Site', options: optsFrom(cat.assets.map((a) => a.site)) },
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
        () => void manageAsset(app, a),
        { type: a.type, status: a.status, site: a.site },
      );
    });
  } else if (view === 'classes') {
    title = 'Vehicle Classes';
    subtitle = apiSubtitle(app.apiConnected, cat.classes.length, 'classes');
    primaryLabel = 'Add class';
    ph = 'Search class, fuel, capacity…';
    filterDefs = [
      { id: 'fuel', label: 'Fuel', options: optsFrom(cat.classes.map((c) => c.fuelType)) },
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
        () => void manageClass(app, c),
        { fuel: c.fuelType },
      );
    });
  } else if (view === 'groups') {
    title = 'Vehicle Groups';
    subtitle = apiSubtitle(app.apiConnected, cat.groups.length, 'groups');
    primaryLabel = 'Create group';
    ph = 'Search group, region…';
    filterDefs = [
      { id: 'region', label: 'Region', options: optsFrom(cat.groups.map((g) => g.region)) },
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
        () => void manageGroup(app, g),
        { region: g.region },
      );
    });
  } else if (view === 'copairs') {
    title = 'Co-driver Pairs';
    subtitle = apiSubtitle(app.apiConnected, cat.coPairs.length, 'pairings');
    primaryLabel = 'New pairing';
    ph = 'Search drivers, vehicle…';
    filterDefs = [
      { id: 'status', label: 'Status', options: optsFrom(cat.coPairs.map((p) => p.status)) },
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
    title = 'Webhooks';
    subtitle = apiSubtitle(app.apiConnected, cat.webhooks.length, 'webhooks');
    primaryLabel = 'Add webhook';
    ph = 'Search endpoint, event…';
    filterDefs = [
      {
        id: 'status',
        label: 'Status',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'paused', label: 'Paused' },
        ],
      },
      { id: 'event', label: 'Event', options: optsFrom(cat.webhooks.flatMap((w) => w.events.split(/[,\s]+/).filter(Boolean))) },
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
        () => void manageWebhook(app, w),
        { status: w.active ? 'active' : 'paused', event: w.events },
      );
    });
  } else if (view === 'models') {
    title = 'Device Models';
    subtitle = apiSubtitle(app.apiConnected, cat.deviceModels.length, 'models');
    primaryLabel = 'Add model';
    ph = 'Search model, manufacturer…';
    filterDefs = [
      { id: 'manufacturer', label: 'Manufacturer', options: optsFrom(cat.deviceModels.map((m) => m.manufacturer)) },
      { id: 'protocol', label: 'Protocol', options: optsFrom(cat.deviceModels.map((m) => m.protocol)) },
    ];
    columns = cols(
      'Model',
      'Manufacturer',
      'Protocol',
      'Decoder',
      'Capabilities',
      'Firmware',
    );
    cat.deviceModels.forEach((m) => {
      add(
        m.id,
        [m.id, m.name, m.manufacturer, m.decoder].join(' '),
        [
          two(m.name, m.id),
          text(m.manufacturer, { color: 'var(--text-2)' }),
          text(m.protocol, { mono: true }),
          text(m.decoder, { mono: true, color: 'var(--text-2)' }),
          text(m.capabilities, { color: 'var(--muted)' }),
          text(m.firmwareCompat, { mono: true, color: 'var(--text-2)' }),
        ],
        () => void manageModel(app, m),
        { manufacturer: m.manufacturer, protocol: m.protocol },
      );
    });
  } else if (view === 'firmware') {
    title = 'Firmware';
    subtitle = apiSubtitle(app.apiConnected, cat.firmware.length, 'releases');
    primaryLabel = 'Upload package';
    ph = 'Search version, model…';
    filterDefs = [
      { id: 'rollout', label: 'Rollout', options: optsFrom(cat.firmware.map((f) => f.rollout)) },
      { id: 'model', label: 'Model', options: optsFrom(cat.firmware.map((f) => f.model)) },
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
    title = 'Feature Flags';
    subtitle = apiSubtitle(app.apiConnected, cat.flags.length, 'flags');
    primaryLabel = 'Create flag';
    ph = 'Search flag, owner…';
    filterDefs = [
      { id: 'env', label: 'Env', options: optsFrom(cat.flags.map((f) => f.env)) },
      {
        id: 'state',
        label: 'State',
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
        () => void manageFlag(app, f),
        { env: f.env, state: f.enabled ? 'on' : 'off' },
      );
    });
  } else if (view === 'gdpr') {
    title = 'GDPR';
    subtitle = apiSubtitle(app.apiConnected, cat.gdpr.length, 'requests');
    primaryLabel = 'New request';
    ph = 'Search subject, type…';
    filterDefs = [
      { id: 'type', label: 'Type', options: optsFrom(cat.gdpr.map((r) => r.type)) },
      { id: 'status', label: 'Status', options: optsFrom(cat.gdpr.map((r) => r.status)) },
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
