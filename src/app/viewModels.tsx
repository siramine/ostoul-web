import type { CSSProperties, ReactNode } from 'react';
import {
  devicesData,
  mtData,
  otaData,
  tripsData,
} from '../data/catalog';
import { NAV_GROUPS } from '../data/nav';
import type {
  Alert,
  OtaCampaign,
  Trip,
} from '../data/types';
import type {
  DataTableCell,
  DataTableColumn,
  DataTableRow,
} from '../components/ui/DataTable';
import type { IconName } from '../lib/icons';
import {
  alertStatusMeta,
  compass,
  deviceMeta,
  driverMeta,
  licenseMeta,
  mtMeta,
  otaMeta,
  PARENT_VIEW,
  sevMeta,
  statusMeta,
  tripMeta,
} from '../lib/meta';
import type { OstoulContextValue } from './OstoulProvider';

function col(label: string, align?: 'left' | 'right'): DataTableColumn {
  return { id: label, label, align };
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

function badge(m: [string, string, string], dot = true): DataTableCell {
  return {
    kind: 'badge',
    label: m[0],
    color: m[1],
    background: m[2],
    dot,
  };
}

function toRows(
  rows: Array<{ id: string; cells: DataTableCell[]; onClick?: () => void }>,
  columns: DataTableColumn[],
): DataTableRow[] {
  return rows.map((r) => {
    const cells: Record<string, DataTableCell> = {};
    r.cells.forEach((c, i) => {
      cells[columns[i]?.id ?? `c${i}`] = c;
    });
    return { id: r.id, cells, onClick: r.onClick };
  });
}

export function buildAlertTimeline(ad: Alert) {
  const m = sevMeta(ad.sev);
  const events = [
    { label: 'Alert triggered', sub: `${ad.type} · ${ad.plate}`, time: ad.time },
    { label: 'Rule matched', sub: `Severity: ${m.label}`, time: ad.time },
  ];
  if (ad.assigned) events.push({ label: 'Assigned', sub: ad.assigned, time: '—' });
  if (ad.status === 'acknowledged') {
    events.push({ label: 'Acknowledged', sub: 'by dispatcher', time: '—' });
  }
  if (ad.status === 'resolved') {
    events.push({ label: 'Resolved', sub: 'by dispatcher', time: '—' });
  }
  return events;
}

export function buildCmdkResults(app: OstoulContextValue) {
  const q = (app.cmdkQuery || '').toLowerCase().trim();
  const navFlat = NAV_GROUPS.flatMap((g) =>
    g.items.map((it) => ({
      label: it.label,
      section: g.group,
      icon: it.icon,
      run: () => app.navigate(it.id as typeof app.view),
    })),
  );
  const actions = [
    {
      label: 'Toggle density mode',
      section: 'Action',
      icon: 'sliders-horizontal' as const,
      run: () => app.toggleDensity(),
    },
    {
      label: 'Toggle dark theme',
      section: 'Action',
      icon: 'moon' as const,
      run: () => app.toggleTheme(),
    },
    {
      label: 'Add vehicle',
      section: 'Action',
      icon: 'plus' as const,
      run: () =>
        app.pushToast({
          tone: 'success',
          title: 'New vehicle',
          msg: 'Opening the vehicle creation form.',
        }),
    },
    {
      label: 'Export overview report',
      section: 'Action',
      icon: 'download' as const,
      run: () => app.pushToast({ tone: 'success', title: 'Export queued' }),
    },
  ];
  const vehItems = app.vehicles.map((v) => ({
    label: `${v.plate} · ${v.driver}`,
    section: 'Vehicle',
    icon: 'truck' as const,
    run: () => app.openVehicle(v),
  }));
  let pool = [...navFlat, ...vehItems, ...actions];
  if (q) {
    pool = pool.filter(
      (i) =>
        i.label.toLowerCase().includes(q) || i.section.toLowerCase().includes(q),
    );
  }
  return pool.slice(0, 8).map((i) => ({
    label: i.label,
    section: i.section,
    icon: i.icon,
    onSelect: () => {
      i.run();
      app.closeCmdk();
    },
  }));
}

export function buildBreadcrumbs(app: OstoulContextValue) {
  const isDetail = !!PARENT_VIEW[app.view];
  const baseId = PARENT_VIEW[app.view] || app.view;
  const cur =
    NAV_GROUPS.flatMap((g) =>
      g.items.map((it) => ({ ...it, group: g.group })),
    ).find((it) => it.id === baseId) || {
      label: 'Overview',
      group: 'Operations',
      icon: 'layout-dashboard' as const,
    };

  const crumbList: Array<{ label: string; base?: string }> = [
    { label: cur.group },
    { label: cur.label, base: String(baseId) },
  ];
  if (isDetail && app.detail && typeof app.detail.crumb === 'string') {
    crumbList.push({ label: app.detail.crumb });
  }
  const last = crumbList.length - 1;
  return crumbList.map((c, i) => ({
    label: c.label,
    active: i === last,
    onClick:
      c.base && i !== last
        ? () => app.navigate(c.base as typeof app.view)
        : undefined,
  }));
}

export function buildTripModel(app: OstoulContextValue) {
  const d = (app.detail || {}) as Partial<Trip>;
  const route: Array<[number, number]> = [
    [12, 74], [19, 68], [26, 62], [31, 53], [38, 47],
    [46, 43], [55, 38], [64, 31], [74, 24], [84, 18],
  ];
  const n = route.length;
  const f = ((app.playT || 0) / 100) * (n - 1);
  const i = Math.min(n - 2, Math.floor(f));
  const fr = f - i;
  const mx = route[i]![0] + (route[i + 1]![0] - route[i]![0]) * fr;
  const my = route[i]![1] + (route[i + 1]![1] - route[i]![1]) * fr;
  const full = route.map((p) => p.join(',')).join(' ');
  const trav = [
    ...route.slice(0, i + 1).map((p) => p.join(',')),
    `${mx.toFixed(1)},${my.toFixed(1)}`,
  ].join(' ');

  const routeOverlay: ReactNode = (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    >
      <polyline
        points={full}
        fill="none"
        stroke="var(--border-strong)"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        strokeDasharray="1 3"
      />
      <polyline
        points={trav}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );

  const mm: Record<string, [string, string]> = {
    start: ['var(--green)', 'S'],
    end: ['var(--red)', 'E'],
    stop: ['var(--blue)', 'P'],
    harsh: ['var(--amber)', '!'],
    speed: ['var(--amber)', '▲'],
  };
  const markers = (
    [
      [route[0]!, 'start'],
      [route[3]!, 'harsh'],
      [route[5]!, 'stop'],
      [route[7]!, 'speed'],
      [route[n - 1]!, 'end'],
    ] as const
  ).map(([p, ty]) => ({
    left: `${p[0]}%`,
    top: `${p[1]}%`,
    label: mm[ty]![1],
    shape: (ty === 'start' || ty === 'end' ? 'circle' : 'square') as 'circle' | 'square',
    color: mm[ty]![0],
  }));

  const carStyle: CSSProperties = {
    position: 'absolute',
    left: `${mx}%`,
    top: `${my}%`,
    transform: 'translate(-50%,-50%)',
    width: 15,
    height: 15,
    borderRadius: '50%',
    background: 'var(--accent)',
    boxShadow:
      '0 0 0 3px var(--surface),0 0 0 5px rgba(201,102,69,.35),0 2px 6px rgba(0,0,0,.4)',
    zIndex: 5,
  };

  const tm = tripMeta(d.status || 'completed');
  return {
    tripId: d.id || 'Trip',
    driver: d.driver || '',
    plate: d.plate || '',
    routeLabel: `${d.from || ''} → ${d.to || ''}`,
    statusLabel: tm[0],
    statusColor: tm[1],
    statusBackground: tm[2],
    routeOverlay,
    markers,
    carStyle,
    metrics: [
      { label: 'Distance', value: d.dist || '38.4', unit: 'km' },
      { label: 'Duration', value: d.dur || '52m', unit: '' },
      { label: 'Avg speed', value: '44', unit: 'km/h' },
      { label: 'Max speed', value: d.maxSpeed || '104', unit: 'km/h' },
      { label: 'Idle time', value: '6', unit: 'min' },
      { label: 'Fuel used', value: '8.2', unit: 'L' },
      { label: 'Harsh events', value: String(d.harsh != null ? d.harsh : 1), unit: '' },
      { label: 'Stops', value: '2', unit: '' },
    ],
    events: [
      { time: '08:12', label: 'Trip started', icon: 'play' as IconName, dotColor: 'var(--green)' },
      { time: '08:19', label: 'Harsh braking event', icon: 'triangle-alert' as IconName, dotColor: 'var(--amber)' },
      { time: '08:31', label: 'Stop · Ain Sebaa · 6 min', icon: 'parking' as IconName, dotColor: 'var(--blue)' },
      { time: '08:45', label: 'Speeding · 104 km/h', icon: 'gauge' as IconName, dotColor: 'var(--amber)' },
      { time: '09:04', label: 'Trip ended', icon: 'circle' as IconName, dotColor: 'var(--red)' },
    ],
    speedSeries: [0, 40, 62, 80, 58, 72, 90, 104, 60, 44, 70, 88, 52, 0],
    fuelSeries: [100, 98, 96, 94, 92, 90, 89, 86, 84, 83, 82, 80, 79, 78],
    playProgress: app.playT || 0,
    playing: app.playing,
    playSpeedLabel: `${app.playSpeed || 1}×`,
    playStart: d.start || '08:12',
    playEnd: '09:04',
  };
}

export function buildOtaModel(app: OstoulContextValue) {
  const c = (app.detail || {}) as Partial<OtaCampaign>;
  const m = otaMeta(c.status || 'running');
  const targets = c.targets || 100;
  const success = c.success || 0;
  const failed = c.failed || 0;
  const pending = Math.max(0, targets - success - failed);
  const pct = c.progress || 0;
  const columns = [col('Device'), col('Vehicle'), col('Version'), col('State'), col('Updated')];
  const rsm: Record<string, [string, string, string]> = {
    success: ['Success', 'var(--green)', 'var(--green-subtle)'],
    updating: ['Updating', 'var(--violet)', 'var(--violet-subtle)'],
    pending: ['Pending', 'var(--blue)', 'var(--blue-subtle)'],
    failed: ['Failed', 'var(--red)', 'var(--red-subtle)'],
  };
  const pat =
    c.status === 'completed'
      ? Array(8).fill('success')
      : c.status === 'scheduled'
        ? Array(8).fill('pending')
        : ['success', 'success', 'success', 'updating', 'pending', 'failed', 'success', 'pending'];

  const rawRows = devicesData.slice(0, 8).map((d, ix) => ({
    id: d.serial,
    onClick: () => app.openDevice(d),
    cells: [
      text(d.serial, { weight: 600, mono: true }),
      text(d.vehicle, { mono: true }),
      text(`${String(d.firmware).split('→')[0]} → ${c.firmware || ''}`, {
        mono: true,
        color: 'var(--text-2)',
      }),
      badge(rsm[pat[ix] as string]!),
      text(pat[ix] === 'pending' ? '—' : `${ix + 2}m ago`, { color: 'var(--muted)' }),
    ],
  }));

  const controls: Array<{
    id: string;
    label: string;
    variant: 'primary' | 'secondary' | 'danger';
    onClick: () => void;
  }> = [];

  if (c.status === 'running') {
    controls.push(
      { id: 'pause', label: 'Pause', variant: 'secondary', onClick: () => app.pushToast({ tone: 'warning', title: 'Campaign paused', msg: c.id }) },
      { id: 'cancel', label: 'Cancel', variant: 'danger', onClick: () => app.pushToast({ tone: 'danger', title: 'Cancel campaign?', msg: `This stops ${pending} pending updates.` }) },
    );
  } else if (c.status === 'paused') {
    controls.push(
      { id: 'resume', label: 'Resume', variant: 'primary', onClick: () => app.pushToast({ tone: 'success', title: 'Resumed', msg: c.id }) },
      { id: 'cancel', label: 'Cancel', variant: 'danger', onClick: () => app.pushToast({ tone: 'danger', title: 'Cancel campaign?' }) },
    );
  } else if (c.status === 'scheduled') {
    controls.push(
      { id: 'start', label: 'Start now', variant: 'primary', onClick: () => app.pushToast({ tone: 'success', title: 'Started', msg: c.id }) },
      { id: 'cancel', label: 'Cancel', variant: 'danger', onClick: () => app.pushToast({ tone: 'danger', title: 'Cancel campaign?' }) },
    );
  } else {
    controls.push(
      { id: 'dup', label: 'Duplicate', variant: 'secondary', onClick: () => app.pushToast({ tone: 'info', title: 'Duplicate campaign' }) },
      { id: 'export', label: 'Export', variant: 'secondary', onClick: () => app.pushToast({ tone: 'success', title: 'Export queued' }) },
    );
  }

  return {
    campaignId: c.id || 'Campaign',
    name: c.name || '',
    statusLabel: m[0],
    statusColor: m[1],
    statusBackground: m[2],
    progressPct: pct,
    metaLine: `${c.model || ''} · Firmware ${c.firmware || ''} · Created by ${c.by || 'System'}`,
    stats: [
      { label: 'Targets', value: targets, color: 'var(--text)' },
      { label: 'Succeeded', value: success, color: 'var(--green)' },
      { label: 'Failed', value: failed, color: 'var(--red)' },
      { label: 'Pending', value: pending, color: 'var(--amber)' },
    ],
    columns,
    rows: toRows(rawRows, columns),
    timeline: [
      { label: 'Created', sub: `${c.by || 'System'} created campaign`, time: '—' },
      { label: 'Scheduled', sub: 'Rollout window opened', time: '08:00' },
      { label: 'Started', sub: 'First batch dispatched', time: '08:30' },
      { label: 'In progress', sub: `${success} of ${targets} devices updated`, time: '09:04' },
    ],
    controls,
    failedCount: failed,
  };
}

export function buildEntityModel(app: OstoulContextValue) {
  const V = app.view;
  if (V !== 'vehicle' && V !== 'device' && V !== 'driver') return null;
  const d = (app.detail || {}) as Record<string, unknown>;
  const tab = app.detailTab || 'overview';

  let title = '';
  let sub = '';
  let sm: [string, string, string] = ['', 'var(--text-2)', 'var(--surface-2)'];
  let tabs: string[] = [];
  let actions: string[] = [];
  let parent = '';
  let details: Array<[string, string]> = [];
  let metrics: Array<[string, string | number, string, IconName]> = [];
  let related: Array<{ title: string; rows: Array<[string, string]> }> = [];
  let hasMap = false;
  let mapMarker: { x: number; y: number; color: string } | null = null;
  let recordTitle = '';
  let columns: DataTableColumn[] = [];
  let rows: DataTableRow[] = [];
  let addr = '';
  let kind: 'vehicle' | 'driver' | 'device' = 'vehicle';

  const str = (k: string) => String(d[k] ?? '');
  const num = (k: string) => Number(d[k] ?? 0);

  if (V === 'vehicle') {
    kind = 'vehicle';
    const status = str('status') || 'parked';
    const plate = str('plate');
    const m = statusMeta(status);
    parent = 'vehicles';
    sm = [m.label, m.color, m.bg];
    addr = str('addr');
    title = plate;
    sub = `${str('model')} · ${str('cls')} · ${str('group')}`;
    tabs = ['Overview', 'Telemetry', 'Trips', 'Maintenance', 'Documents', 'Alerts'];
    actions = ['Edit', 'Assign driver', 'Schedule service'];
    details = [
      ['Plate', plate],
      ['VIN', `VF1R720${plate.replace(/\D/g, '').slice(0, 3) || '100'}`],
      ['Class', str('cls')],
      ['Group', str('group')],
      ['Driver', str('driver')],
      ['Device', str('device')],
      ['Odometer', `${num('odo') ? num('odo').toLocaleString('en-US') : '—'} km`],
      ['Fuel type', 'Diesel'],
    ];
    metrics = [
      ['Speed', status === 'moving' ? Math.round(num('speed')) : 0, 'km/h', 'gauge'],
      ['Fuel', num('fuel'), '%', 'fuel'],
      ['Ignition', status === 'moving' || status === 'idling' ? 'On' : 'Off', '', 'power'],
      ['Runtime', '6.4', 'h', 'clock'],
    ];
    related = [
      { title: 'Assigned driver', rows: [['Name', str('driver')], ['Status', 'On duty'], ['Phone', '+212 6 61 20 44 18']] },
      { title: 'Device', rows: [['Serial', str('device')], ['Model', 'Ostoul T-800'], ['Signal', 'Strong · 92%']] },
    ];
    hasMap = true;
    mapMarker = { x: num('x') || 30, y: num('y') || 40, color: m.color };

    if (tab === 'telemetry') {
      recordTitle = 'Live telemetry';
      columns = [col('Parameter'), col('Value', 'right'), col('Status')];
      const raw: Array<[string, string, number]> = [
        ['Speed', status === 'moving' ? `${Math.round(num('speed'))} km/h` : '0 km/h', 0],
        ['Heading', compass(num('heading')), 0],
        ['Ignition', status === 'moving' || status === 'idling' ? 'On' : 'Off', 0],
        ['Fuel level', `${num('fuel')}%`, num('fuel') < 20 ? 1 : 0],
        ['GPS fix', '3D · 9 sats', 0],
        ['Coolant', '88 °C', 0],
        ['Battery', '13.9 V', 0],
      ];
      rows = toRows(
        raw.map((r, i) => ({
          id: `t-${i}`,
          cells: [
            text(r[0]),
            text(r[1], { mono: true }),
            badge(r[2] ? ['Warning', 'var(--amber)', 'var(--amber-subtle)'] : ['Normal', 'var(--green)', 'var(--green-subtle)']),
          ],
        })),
        columns,
      );
    } else if (tab === 'trips') {
      recordTitle = 'Recent trips';
      columns = [col('Trip'), col('Route'), col('Distance', 'right'), col('Duration', 'right'), col('Status')];
      rows = toRows(
        tripsData.filter((t) => t.plate === plate).map((t) => ({
          id: t.id,
          onClick: () => app.openTrip(t),
          cells: [
            text(t.id, { weight: 600, mono: true }),
            text(`${t.from} → ${t.to}`, { color: 'var(--text-2)' }),
            text(t.dist, { mono: true }),
            text(t.dur, { mono: true }),
            badge(tripMeta(t.status)),
          ],
        })),
        columns,
      );
    } else if (tab === 'maintenance') {
      recordTitle = 'Work orders';
      columns = [col('Work order'), col('Service'), col('Due'), col('Cost (MAD)', 'right'), col('Status')];
      rows = toRows(
        mtData.filter((x) => x.vehicle === plate).map((x) => ({
          id: x.id,
          cells: [
            text(x.id, { weight: 600, mono: true }),
            text(x.type),
            text(x.due, { color: 'var(--text-2)' }),
            text(x.cost, { mono: true }),
            badge(mtMeta(x.status)),
          ],
        })),
        columns,
      );
    } else if (tab === 'documents') {
      recordTitle = 'Documents';
      columns = [col('Document'), col('Number'), col('Expiry'), col('Status')];
      rows = toRows(
        (
          [
            ['Registration (Carte grise)', 'CG-45219', '2027-03', 0],
            ['Insurance', 'POL-88231', '2026-09', 0],
            ['Technical inspection', 'TI-10032', '2026-02', 1],
          ] as Array<[string, string, string, number]>
        ).map((r, i) => ({
          id: `doc-${i}`,
          cells: [
            text(r[0], { weight: 600 }),
            text(r[1], { mono: true, color: 'var(--text-2)' }),
            text(r[2], { mono: true, color: 'var(--text-2)' }),
            badge(r[3] ? ['Expiring', 'var(--amber)', 'var(--amber-subtle)'] : ['Valid', 'var(--green)', 'var(--green-subtle)']),
          ],
        })),
        columns,
      );
    } else if (tab === 'alerts') {
      recordTitle = 'Alerts';
      columns = [col('Alert'), col('Severity'), col('Time'), col('Status')];
      rows = toRows(
        app.alertsFull.filter((a) => a.plate === plate).map((a) => {
          const x = sevMeta(a.sev);
          return {
            id: a.id,
            onClick: () => app.openAlert(a),
            cells: [
              text(a.type, { weight: 600 }),
              badge([x.label, x.color, x.bg]),
              text(a.time, { mono: true, color: 'var(--text-2)' }),
              badge(alertStatusMeta(a.status)),
            ],
          };
        }),
        columns,
      );
    }
  } else if (V === 'driver') {
    kind = 'driver';
    const m = driverMeta(str('status') || 'off-duty');
    const lm = licenseMeta(str('license') || 'valid');
    parent = 'drivers';
    sm = m;
    title = str('name');
    sub = `${str('id')} · ${str('phone')}`;
    tabs = ['Overview', 'Trips', 'Safety', 'Compliance', 'Documents', 'Activity'];
    actions = ['Edit', 'Assign vehicle', 'Message'];
    details = [
      ['Driver ID', str('id')],
      ['Phone', str('phone')],
      ['License', lm[0]],
      ['License expiry', '2027-05'],
      ['Assigned vehicle', str('vehicle')],
      ['Group', 'Casablanca Metro'],
      ['Hire date', '2022-04-11'],
    ];
    metrics = [
      ['Safety score', num('safety'), '/100', 'shield-check'],
      ['Trips · 30d', '128', '', 'route'],
      ['Distance · 30d', '4,210', 'km', 'activity'],
      ['Harsh · 30d', '7', '', 'triangle-alert'],
    ];
    related = [
      { title: 'License', rows: [['Class', 'C — Heavy goods'], ['Status', lm[0]], ['Expiry', '2027-05-18']] },
      { title: 'Assigned vehicle', rows: [['Plate', str('vehicle')], ['Group', 'Casablanca Metro']] },
    ];
  } else {
    kind = 'device';
    const m = deviceMeta(str('state') || 'offline');
    parent = 'devices';
    sm = m;
    title = str('serial');
    sub = `${str('model')} · IMEI ${str('imei')}`;
    tabs = ['Overview', 'Messages', 'Connectivity', 'Configuration', 'Firmware', 'OTA', 'Diagnostics', 'Activity'];
    actions = ['Configure', 'Reboot', 'Unassign'];
    details = [
      ['Serial', str('serial')],
      ['IMEI', str('imei')],
      ['Model', str('model')],
      ['Vehicle', str('vehicle')],
      ['Firmware', str('firmware')],
      ['Protocol', 'Ostoul-TCP v3'],
      ['ICCID', '8921 2030 0044 8821'],
      ['APN', 'iot.maroc'],
    ];
    metrics = [
      ['Signal', num('signal'), '%', 'signal'],
      ['Battery', num('battery'), '%', 'power'],
      ['Last msg', str('lastMsg') || '—', '', 'clock'],
      ['Uptime', '14d', '', 'activity'],
    ];
    related = [
      { title: 'Connectivity', rows: [['Network', 'Maroc Telecom LTE'], ['RSSI', '-72 dBm'], ['IP', `10.44.${num('signal')}.12`]] },
      { title: 'Assignment', rows: [['Vehicle', str('vehicle')], ['Since', '2025-09-20']] },
    ];
    if (tab === 'ota') {
      recordTitle = 'OTA campaigns';
      columns = [col('Campaign'), col('Version'), col('Status')];
      rows = toRows(
        otaData.slice(0, 4).map((c) => ({
          id: c.id,
          onClick: () => app.openOta(c),
          cells: [
            text(c.id, { weight: 600, mono: true }),
            text(c.firmware, { mono: true }),
            badge(otaMeta(c.status)),
          ],
        })),
        columns,
      );
    }
  }

  const tabKeys = tabs.map((t) => t.toLowerCase());
  return {
    entityKind: kind,
    title,
    subtitle: sub,
    statusLabel: sm[0],
    statusColor: sm[1],
    statusBackground: sm[2],
    backLabel: parent.charAt(0).toUpperCase() + parent.slice(1),
    parent,
    tabs: tabs.map((t, ix) => ({ id: tabKeys[ix]!, label: t })),
    activeTab: tab,
    actions: actions.map((a, ix) => ({
      id: a,
      label: a,
      primary: ix === 0,
      onClick: () => app.pushToast({ tone: 'info', title: a, msg: `${a} · ${title}` }),
    })),
    details: details.map(([key, value]) => ({ key, value })),
    metrics: metrics.map(([label, value, unit, icon]) => ({ label, value, unit, icon })),
    related: related.map((r) => ({
      title: r.title,
      rows: r.rows.map(([key, value]) => ({ key, value })),
    })),
    showMap: hasMap,
    address: addr,
    mapMarker,
    recordTitle,
    recordColumns: columns,
    recordRows: rows,
    recordEmpty: rows.length === 0,
  };
}
