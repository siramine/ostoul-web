import {
  apiKeysData,
  auditData,
  devicesData,
  driversData,
  mtData,
  otaData,
  tripsData,
  usersData,
} from '../data/catalog';
import {
  assetMeta,
  assetsData,
  coPairsData,
  deviceModelsData,
  featureFlagsData,
  firmwareData,
  firmwareMeta,
  gdprMeta,
  gdprRequestsData,
  pairMeta,
  vehicleClassesData,
  vehicleGroupsData,
  webhooksData,
} from '../data/domains';
import type { AppView, Vehicle } from '../data/types';
import type {
  DataTableCell,
  DataTableColumn,
  DataTableRow,
} from '../components/ui/DataTable';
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
import { SUBS } from '../lib/meta';
import type { OstoulContextValue } from './OstoulProvider';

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

export interface ListModel {
  title: string;
  subtitle: string;
  primaryLabel: string | null;
  searchPlaceholder: string;
  filters: string[];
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
  let filterLabels: string[] = [];
  let columns: DataTableColumn[] = [];
  const rows: DataTableRow[] = [];

  const add = (
    id: string,
    searchText: string,
    cells: DataTableCell[],
    onClick?: () => void,
  ) => {
    if (q && !searchText.toLowerCase().includes(q)) return;
    const cellMap: Record<string, DataTableCell> = {};
    cells.forEach((c, i) => {
      cellMap[`c${i}`] = c;
    });
    rows.push({ id, cells: cellMap, onClick });
  };

  if (view === 'trips') {
    title = 'Trips';
    subtitle = SUBS.trips ?? '';
    ph = 'Search trip, plate, driver, city…';
    filterLabels = ['Date range', 'Vehicle', 'Status'];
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
    tripsData.forEach((t) => {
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
      );
    });
  } else if (view === 'vehicles') {
    title = 'Vehicles';
    subtitle = `${vehicles.length} vehicles across 5 groups`;
    primaryLabel = 'Add vehicle';
    ph = 'Search plate, VIN, driver, device…';
    filterLabels = ['Status', 'Group', 'Class'];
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
    vehicles.forEach((v, i) => {
      const m = statusMeta(v.status);
      const vin = `VF1R${720100 + i}`;
      add(
        v.id,
        [v.plate, vin, v.driver, v.device, v.group, v.cls].join(' '),
        [
          two(v.plate, vin),
          text(v.cls, { color: 'var(--text-2)' }),
          text(v.group, { color: 'var(--text-2)' }),
          text(v.driver, { color: 'var(--text-2)' }),
          text(v.device, { mono: true, color: 'var(--text-2)' }),
          badge([m.label, m.color, m.bg]),
          text(v.odo.toLocaleString('en-US'), { mono: true }),
          bar(
            v.fuel,
            `${v.fuel}%`,
            v.fuel < 20 ? 'var(--red)' : v.fuel < 50 ? 'var(--amber)' : 'var(--green)',
          ),
          text(v.updated, { color: 'var(--muted)' }),
        ],
        () => app.openVehicleDetail(v),
      );
    });
  } else if (view === 'drivers') {
    title = 'Driver Roster';
    subtitle = `${driversData.length} drivers · safety and compliance`;
    primaryLabel = 'Add driver';
    ph = 'Search driver, vehicle, phone…';
    filterLabels = ['Status', 'License', 'Group'];
    columns = cols('Driver', 'Status', 'Vehicle', 'License', 'Safety', 'Last trip');
    driversData.forEach((d) => {
      add(
        d.id,
        [d.name, d.vehicle, d.phone, d.id].join(' '),
        [
          two(d.name, d.id),
          badge(driverMeta(d.status)),
          text(d.vehicle, { mono: true }),
          badge(licenseMeta(d.license)),
          bar(
            d.safety,
            String(d.safety),
            d.safety >= 85 ? 'var(--green)' : d.safety >= 70 ? 'var(--amber)' : 'var(--red)',
          ),
          text(d.lastTrip, { color: 'var(--text-2)' }),
        ],
        () => app.openDriver(d),
      );
    });
  } else if (view === 'devices') {
    title = 'Devices';
    subtitle = `${devicesData.length} telematics devices`;
    primaryLabel = 'Provision device';
    ph = 'Search IMEI, serial, vehicle…';
    filterLabels = ['State', 'Model', 'Signal'];
    columns = cols(
      'Device',
      'Model',
      'Vehicle',
      'State',
      'Signal',
      'Battery',
      'Firmware',
      'Last message',
    );
    devicesData.forEach((d) => {
      add(
        d.serial,
        [d.serial, d.imei, d.vehicle, d.model].join(' '),
        [
          two(d.serial, d.imei),
          text(d.model, { color: 'var(--text-2)' }),
          text(d.vehicle, { mono: true }),
          badge(deviceMeta(d.state)),
          bar(
            d.signal,
            String(d.signal),
            d.signal >= 70 ? 'var(--green)' : d.signal >= 40 ? 'var(--amber)' : 'var(--red)',
          ),
          bar(
            d.battery,
            `${d.battery}%`,
            d.battery >= 50 ? 'var(--green)' : d.battery >= 20 ? 'var(--amber)' : 'var(--red)',
          ),
          text(d.firmware, { mono: true, color: 'var(--text-2)' }),
          text(d.lastMsg, { color: 'var(--muted)' }),
        ],
        () => app.openDevice(d),
      );
    });
  } else if (view === 'users') {
    title = 'Users & Roles';
    subtitle = `${usersData.length} members · roles and access`;
    primaryLabel = 'Invite user';
    ph = 'Search name, email, role…';
    filterLabels = ['Role', 'Status'];
    columns = cols('User', 'Role', 'Status', 'MFA', 'Last active');
    usersData.forEach((u) => {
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
          text(u.lastActive, { color: 'var(--muted)' }),
        ],
        () =>
          app.pushToast({
            tone: 'info',
            title: u.name,
            msg: `${u.role} · ${u.email}`,
          }),
      );
    });
  } else if (view === 'audit') {
    title = 'Audit Log';
    subtitle = 'System activity · newest first';
    ph = 'Search actor, action, entity…';
    filterLabels = ['Date range', 'Actor', 'Action'];
    columns = cols('Actor', 'Action', 'Entity', 'Time', 'IP address');
    auditData.forEach((a, i) => {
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
        () =>
          app.pushToast({
            tone: 'info',
            title: 'Audit entry',
            msg: `${a.actor} · ${a.action}`,
          }),
      );
    });
  } else if (view === 'apikeys') {
    title = 'API Keys';
    subtitle = 'Programmatic access · rotate regularly';
    primaryLabel = 'Create key';
    ph = 'Search key name…';
    filterLabels = ['Status'];
    columns = cols('Name', 'Key', 'Scopes', 'Created', 'Last used', 'Status');
    apiKeysData.forEach((k) => {
      add(
        k.prefix,
        [k.name, k.prefix, k.scopes].join(' '),
        [
          text(k.name, { weight: 600 }),
          text(k.prefix, { mono: true, color: 'var(--text-2)' }),
          text(k.scopes, { color: 'var(--text-2)' }),
          text(k.created, { mono: true, color: 'var(--text-2)' }),
          text(k.lastUsed, { color: 'var(--muted)' }),
          k.status === 'active'
            ? badge(['Active', 'var(--green)', 'var(--green-subtle)'])
            : badge(['Revoked', 'var(--muted)', 'var(--surface-2)'], false),
        ],
        () => app.pushToast({ tone: 'info', title: k.name, msg: k.prefix }),
      );
    });
  } else if (view === 'maintenance') {
    title = 'Maintenance';
    subtitle = 'Work orders and service schedules';
    primaryLabel = 'New work order';
    ph = 'Search work order, vehicle, service…';
    filterLabels = ['Status', 'Priority', 'Vehicle'];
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
    mtData.forEach((w) => {
      const pc =
        w.priority === 'High'
          ? 'var(--red)'
          : w.priority === 'Medium'
            ? 'var(--amber)'
            : 'var(--muted)';
      add(
        w.id,
        [w.id, w.vehicle, w.type, w.assignee].join(' '),
        [
          text(w.id, { weight: 600, mono: true }),
          text(w.vehicle, { mono: true }),
          text(w.type, { color: 'var(--text-2)' }),
          text(w.priority, { color: pc, weight: 600 }),
          text(w.due, { color: 'var(--text-2)' }),
          text(w.assignee, { color: 'var(--text-2)' }),
          text(w.cost, { mono: true }),
          badge(mtMeta(w.status)),
        ],
        () =>
          app.pushToast({
            tone: 'info',
            title: w.id,
            msg: `${w.type} · ${w.vehicle}`,
          }),
      );
    });
  } else if (view === 'ota') {
    title = 'OTA Campaigns';
    subtitle = 'Over-the-air firmware rollouts';
    primaryLabel = 'New campaign';
    ph = 'Search campaign, model…';
    filterLabels = ['Status', 'Model'];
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
    otaData.forEach((c) => {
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
          text(c.by, { color: 'var(--text-2)' }),
        ],
        () => app.openOta(c),
      );
    });
  } else if (view === 'assets') {
    title = 'Assets';
    subtitle = SUBS.assets!;
    primaryLabel = 'Add asset';
    ph = 'Search asset, type, site…';
    filterLabels = ['Type', 'Status', 'Site'];
    columns = cols(
      'Asset',
      'Type',
      'Linked vehicle',
      'Site',
      'Plate',
      'Status',
    );
    assetsData.forEach((a) => {
      add(
        a.id,
        [a.id, a.name, a.type, a.site, a.plate].join(' '),
        [
          two(a.name, a.id),
          text(a.type, { color: 'var(--text-2)' }),
          text(a.assignedVehicle ?? '—', {
            mono: true,
            color: a.assignedVehicle ? 'var(--text)' : 'var(--muted)',
          }),
          text(a.site, { color: 'var(--text-2)' }),
          text(a.plate ?? '—', {
            mono: true,
            color: a.plate ? 'var(--muted)' : 'var(--muted)',
          }),
          badge(assetMeta(a.status)),
        ],
        () =>
          app.pushToast({
            tone: 'info',
            title: a.name,
            msg: `${a.type} · ${a.site}`,
          }),
      );
    });
  } else if (view === 'classes') {
    title = 'Vehicle Classes';
    subtitle = SUBS.classes!;
    primaryLabel = 'Add class';
    ph = 'Search class, fuel, capacity…';
    filterLabels = ['Fuel'];
    columns = cols(
      'Class',
      'Capacity',
      'Fuel',
      ['Vehicles', 'right'],
      'Marker',
    );
    vehicleClassesData.forEach((c) => {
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
        () =>
          app.pushToast({
            tone: 'info',
            title: c.name,
            msg: `${c.fuelType} · ${c.vehicleCount} vehicles`,
          }),
      );
    });
  } else if (view === 'groups') {
    title = 'Vehicle Groups';
    subtitle = SUBS.groups!;
    primaryLabel = 'Create group';
    ph = 'Search group, region…';
    filterLabels = ['Region'];
    columns = cols(
      'Group',
      'Region',
      'Parent',
      ['Vehicles', 'right'],
      'Manager',
    );
    vehicleGroupsData.forEach((g) => {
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
        () =>
          app.pushToast({
            tone: 'info',
            title: g.name,
            msg: `${g.region} · ${g.vehicleCount} vehicles`,
          }),
      );
    });
  } else if (view === 'copairs') {
    title = 'Co-driver Pairs';
    subtitle = SUBS.copairs!;
    primaryLabel = 'New pairing';
    ph = 'Search drivers, vehicle…';
    filterLabels = ['Status'];
    columns = cols(
      'Pair',
      'Primary',
      'Co-driver',
      'Vehicle',
      'Effective',
      'Status',
    );
    coPairsData.forEach((p) => {
      add(
        p.id,
        [p.id, p.primaryDriver, p.coDriver, p.vehicle].join(' '),
        [
          text(p.id, { weight: 600, mono: true }),
          text(p.primaryDriver),
          text(p.coDriver, { color: 'var(--text-2)' }),
          text(p.vehicle, { mono: true }),
          text(
            p.effectiveTo
              ? `${p.effectiveFrom} → ${p.effectiveTo}`
              : p.effectiveFrom,
            { color: 'var(--muted)' },
          ),
          badge(pairMeta(p.status)),
        ],
        () =>
          app.pushToast({
            tone: 'info',
            title: p.id,
            msg: `${p.primaryDriver} + ${p.coDriver}`,
          }),
      );
    });
  } else if (view === 'webhooks') {
    title = 'Webhooks';
    subtitle = SUBS.webhooks!;
    primaryLabel = 'Add webhook';
    ph = 'Search endpoint, event…';
    filterLabels = ['Status', 'Event'];
    columns = cols(
      'Endpoint',
      'Events',
      ['Success rate', 'right'],
      ['Deliveries', 'right'],
      'Last delivery',
      'Status',
    );
    webhooksData.forEach((w) => {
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
          text(w.lastDelivery, { color: 'var(--muted)' }),
          badge(
            w.active
              ? ['Active', 'var(--green)', 'var(--green-subtle)']
              : ['Paused', 'var(--amber)', 'var(--amber-subtle)'],
          ),
        ],
        () =>
          app.pushToast({
            tone: 'info',
            title: w.name,
            msg: w.endpoint,
          }),
      );
    });
  } else if (view === 'models') {
    title = 'Device Models';
    subtitle = SUBS.models!;
    primaryLabel = 'Add model';
    ph = 'Search model, manufacturer…';
    filterLabels = ['Manufacturer', 'Protocol'];
    columns = cols(
      'Model',
      'Manufacturer',
      'Protocol',
      'Decoder',
      'Capabilities',
      'Firmware',
    );
    deviceModelsData.forEach((m) => {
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
        () =>
          app.pushToast({
            tone: 'info',
            title: m.name,
            msg: `${m.manufacturer} · ${m.protocol}`,
          }),
      );
    });
  } else if (view === 'firmware') {
    title = 'Firmware';
    subtitle = SUBS.firmware!;
    primaryLabel = 'Upload package';
    ph = 'Search version, model…';
    filterLabels = ['Rollout', 'Model'];
    columns = cols(
      'Version',
      'Model',
      'Size',
      'Released',
      'Notes',
      'Rollout',
    );
    firmwareData.forEach((f) => {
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
        () =>
          app.pushToast({
            tone: 'info',
            title: f.version,
            msg: `${f.model} · ${f.size}`,
          }),
      );
    });
  } else if (view === 'flags') {
    title = 'Feature Flags';
    subtitle = SUBS.flags!;
    primaryLabel = 'Create flag';
    ph = 'Search flag, owner…';
    filterLabels = ['Env', 'State'];
    columns = cols(
      'Flag',
      'Environment',
      'Owner',
      ['Rollout', 'right'],
      'Updated',
      'State',
    );
    featureFlagsData.forEach((f) => {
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
        () =>
          app.pushToast({
            tone: 'info',
            title: f.name,
            msg: `${f.env} · ${f.rolloutPct}%`,
          }),
      );
    });
  } else if (view === 'gdpr') {
    title = 'GDPR';
    subtitle = SUBS.gdpr!;
    primaryLabel = 'New request';
    ph = 'Search subject, type…';
    filterLabels = ['Type', 'Status'];
    columns = cols(
      'Request',
      'Subject',
      'Type',
      'Requested',
      'Due',
      'Status',
    );
    gdprRequestsData.forEach((r) => {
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
        ],
        () =>
          app.pushToast({
            tone: 'info',
            title: r.id,
            msg: `${r.type} · ${r.subject}`,
          }),
      );
    });
  }

  return {
    title,
    subtitle,
    primaryLabel,
    searchPlaceholder: ph,
    filters: filterLabels,
    columns,
    rows,
    count: rows.length,
  };
}
