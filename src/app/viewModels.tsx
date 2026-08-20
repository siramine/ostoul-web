import type { ReactNode } from 'react';
import { NAV_GROUPS } from '../data/nav';
import { driverMapVehicles } from '../lib/driverScope';
import { canAccessNavItem, isDriverRole } from '../lib/rbac';
import type {
  Alert,
  AssignmentBlocker,
  Driver,
  OtaCampaign,
  Trip,
  VehicleServiceHistoryItem,
  VehicleServiceHistorySummary,
} from '../data/types';
import type {
  DataTableCell,
  DataTableColumn,
  DataTableRow,
} from '../components/ui/DataTable';
import type { IconName } from '../lib/icons';
import { api } from '../lib/api/client';
import { submitDVIRQueued } from '../lib/offline/driverMutations';
import { runCreateFlow } from '../lib/api/createFlows';
import { editFormSpecs } from '../lib/forms/specs';
import { formFile, formString } from '../lib/forms/types';
import {
  alertStatusMeta,
  compass,
  deviceMeta,
  driverMeta,
  jobMeta,
  licenseMeta,
  mtMeta,
  otaMeta,
  PARENT_VIEW,
  sevMeta,
  statusMeta,
  tripMeta,
} from '../lib/meta';
import { docMeta, assetMeta } from '../data/domains';
import type { OstoulContextValue } from './OstoulProvider';
import i18n from '../i18n';
import { linkAsset, linkDevice, linkDriver, linkVehicle } from './entityLinks';
import {
  manageAsset,
  uploadComplianceForEntity,
  uploadDriverProfileDocument,
} from './catalogActions';

type DetailKV = { key: string; value: string; onClick?: () => void };

async function otaAction(
  app: OstoulContextValue,
  id: string | undefined,
  label: string,
  fn: (campaignId: string) => Promise<unknown>,
) {
  if (!app.apiConnected || !id) {
    app.pushToast({
      tone: 'danger',
      title: `${label} failed`,
      msg: 'Not connected to the API.',
    });
    return;
  }
  try {
    const result = (await fn(id)) as Record<string, unknown> | undefined;
    await app.refreshCatalog(['ota']);
    if (result && typeof result === 'object' && result.id && app.view === 'otaDetail') {
      app.openOta({
        id: String(result.id),
        name: String(result.name || ''),
        model: String(result.model || ''),
        firmware: String(result.firmware || ''),
        targets: Number(result.targets || 0),
        progress: Number(result.progress || 0),
        success: Number(result.success || 0),
        failed: Number(result.failed || 0),
        status: String(result.status || 'scheduled') as OtaCampaign['status'],
        by: String(result.createdBy || result.by || ''),
      });
    }
    app.pushToast({
      tone: 'success',
      title: label,
      msg: id,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: `${label} failed`,
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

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
  const triggered = ad.createdAt
    ? relativeClock(ad.createdAt)
    : ad.time;
  const events = [
    { label: 'Alert triggered', sub: `${ad.type} · ${ad.plate}`, time: triggered },
    { label: 'Rule matched', sub: `Severity: ${m.label}`, time: triggered },
  ];
  if (ad.assigned) {
    events.push({
      label: 'Assigned',
      sub: ad.assigned,
      time: ad.acknowledgedAt
        ? relativeClock(ad.acknowledgedAt)
        : ad.createdAt
          ? relativeClock(ad.createdAt)
          : '—',
    });
  }
  if (ad.status === 'acknowledged' || ad.acknowledgedAt) {
    events.push({
      label: 'Acknowledged',
      sub: ad.acknowledgedBy || ad.assigned || 'dispatcher',
      time: ad.acknowledgedAt ? relativeClock(ad.acknowledgedAt) : '—',
    });
  }
  if (ad.status === 'resolved' || ad.resolvedAt) {
    events.push({
      label: 'Resolved',
      sub: ad.resolvedBy || ad.assigned || 'dispatcher',
      time: ad.resolvedAt ? relativeClock(ad.resolvedAt) : '—',
    });
  }
  return events;
}

function relativeClock(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '—';
  const sec = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.round(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.round(sec / 3600)}h ago`;
  return `${Math.round(sec / 86400)}d ago`;
}

export function buildCmdkResults(
  app: OstoulContextValue,
  extras?: { jobs?: Array<{ id: string; reference: string; vehicleId?: string }> },
) {
  const q = (app.cmdkQuery || '').toLowerCase().trim();
  const roles = app.apiUser?.roles;
  const driverOnly = isDriverRole(roles);
  const navFlat = NAV_GROUPS.flatMap((g) =>
    g.items
      .filter((it) => canAccessNavItem(roles, g.group, it.id))
      .map((it) => ({
        label: it.label,
        section: g.group,
        icon: it.icon,
        run: () => app.navigate(it.id as typeof app.view),
      })),
  );
  const themeAction = {
    label: 'Toggle dark theme',
    section: 'Action',
    icon: 'moon' as const,
    run: () => app.toggleTheme(),
  };
  const dispatcherActions = [
    {
      label: 'Toggle density mode',
      section: 'Action',
      icon: 'sliders-horizontal' as const,
      run: () => app.toggleDensity(),
    },
    themeAction,
    {
      label: 'Add vehicle',
      section: 'Action',
      icon: 'plus' as const,
      run: () => {
        void (async () => {
          try {
            const created = await runCreateFlow(
              'vehicles',
              app.apiConnected,
              app.openForm,
            );
            if (!created) return;
            await app.refreshVehicles();
            app.pushToast({
              tone: 'success',
              title: 'Vehicle created',
              msg: String((created as { plate?: string }).plate || 'Created'),
            });
          } catch (e) {
            app.pushToast({
              tone: 'danger',
              title: 'Create failed',
              msg: e instanceof Error ? e.message : 'Request failed',
            });
          }
        })();
      },
    },
    {
      label: 'Export overview report',
      section: 'Action',
      icon: 'download' as const,
      run: () => {
        void (async () => {
          if (!app.apiConnected) {
            app.pushToast({
              tone: 'danger',
              title: 'Export failed',
              msg: 'Not connected to the API.',
            });
            return;
          }
          try {
            await api.exportAndDownload('overview', 'csv');
            app.pushToast({
              tone: 'success',
              title: 'Export ready',
              msg: 'Overview download started.',
            });
          } catch (e) {
            app.pushToast({
              tone: 'danger',
              title: 'Export failed',
              msg: e instanceof Error ? e.message : 'Request failed',
            });
          }
        })();
      },
    },
  ];
  const actions = driverOnly ? [themeAction] : dispatcherActions;
  const vehItems = driverMapVehicles(app.vehicles, {
    roles,
    driverId: app.apiUser?.driverId,
    jobVehicleIds: extras?.jobs?.map((j) => j.vehicleId),
  }).map((v) => ({
    label: `${v.plate} · ${v.driver}`,
    section: 'Vehicle',
    icon: 'truck' as const,
    run: () => app.openVehicle(v),
  }));
  const jobItems = driverOnly
    ? (extras?.jobs || []).map((j) => ({
        label: j.reference,
        section: 'Job',
        icon: 'file-text' as const,
        run: () => app.openJob(j.id),
      }))
    : [];
  let pool = [...navFlat, ...jobItems, ...vehItems, ...actions];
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
      group: 'Live',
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
  const routePoints = d.routePoints || [];

  const tm = tripMeta(d.status || 'completed');
  const apiEvents = (d.tripEvents || []).map((e, i) => {
    const typ = e.type || '';
    let icon: IconName = 'triangle-alert';
    let dotColor = 'var(--amber)';
    if (typ.includes('end') || typ === 'trip_ended') {
      icon = 'circle';
      dotColor = 'var(--red)';
    } else if (typ.includes('start') || typ === 'trip_started') {
      icon = 'play';
      dotColor = 'var(--green)';
    } else if (typ === 'fuel.logged' || typ.includes('fuel')) {
      icon = 'fuel';
      dotColor = 'var(--blue)';
    } else if (typ.startsWith('stop.') || typ === 'pod.submitted') {
      icon = 'map-pin';
      dotColor = 'var(--accent)';
    } else if (typ.startsWith('job.')) {
      icon = 'box';
      dotColor = 'var(--violet)';
    } else if (typ.includes('geofence')) {
      icon = 'hexagon';
      dotColor = 'var(--amber)';
    }
    return {
      id: `evt-${i}`,
      time: e.time,
      label: e.label,
      icon,
      dotColor,
      lat: e.lat,
      lng: e.lng,
      type: typ,
    };
  });
  const events =
    apiEvents.length > 0
      ? apiEvents
      : [
          {
            id: 'evt-start',
            time: d.start || '—',
            label: 'Trip started',
            icon: 'play' as IconName,
            dotColor: 'var(--green)',
            type: 'trip_started',
          },
          ...(d.status === 'completed'
            ? [
                {
                  id: 'evt-end',
                  time: d.endedAt ? relativeClock(d.endedAt) : '—',
                  label: 'Trip ended',
                  icon: 'circle' as IconName,
                  dotColor: 'var(--red)',
                  type: 'trip_ended',
                },
              ]
            : []),
        ];

  const eventMarkers = apiEvents
    .filter(
      (e) =>
        Number.isFinite(e.lat) &&
        Number.isFinite(e.lng) &&
        e.type !== 'trip_started' &&
        e.type !== 'trip_ended',
    )
    .map((e) => ({
      id: e.id,
      lat: e.lat as number,
      lng: e.lng as number,
      label: e.label,
      color: e.dotColor,
      type: e.type,
    }));

  return {
    tripId: d.id || 'Trip',
    driver: d.driver || '',
    plate: d.plate || '',
    routeLabel: `${d.from || ''} → ${d.to || ''}`,
    statusLabel: tm[0],
    statusColor: tm[1],
    statusBackground: tm[2],
    routePoints,
    eventMarkers,
    metrics: [
      { label: 'Distance', value: d.dist || '—', unit: '' },
      { label: 'Duration', value: d.dur || '—', unit: '' },
      { label: 'Started', value: d.start || '—', unit: '' },
      { label: 'Max speed', value: d.maxSpeed || '—', unit: '' },
      { label: 'Harsh events', value: String(d.harsh ?? 0), unit: '' },
      { label: 'Status', value: tm[0], unit: '' },
    ],
    events,
    speedSeries: d.speedSeries || [],
    fuelSeries: d.fuelSeries || [],
    playProgress: app.playT || 0,
    playing: app.playing,
    playSpeedLabel: `${app.playSpeed || 1}×`,
    playStart: d.start || '—',
    playEnd: d.endedAt ? relativeClock(d.endedAt) : d.status === 'active' ? 'now' : '—',
  };
}

export function buildOtaModel(
  app: OstoulContextValue,
  devices: Array<{
    deviceId: string;
    serial: string;
    state: string;
    message?: string;
    updatedAt?: string;
  }> = [],
) {
  const c = (app.detail || {}) as Partial<OtaCampaign>;
  const m = otaMeta(c.status || 'running');
  const targets = c.targets || devices.length || 0;
  const success = c.success || 0;
  const failed = c.failed || 0;
  const pending = Math.max(0, targets - success - failed);
  const pct = c.progress || 0;
  const columns = [col('Device'), col('Serial'), col('State'), col('Message'), col('Updated')];
  const rawRows: Array<{
    id: string;
    cells: DataTableCell[];
    onClick?: () => void;
  }> = devices.map((d) => {
    const state = d.state === 'updating' ? 'sent' : d.state === 'success' ? 'succeeded' : d.state;
    const sm =
      state === 'succeeded'
        ? (['Succeeded', 'var(--green)', 'var(--green-subtle)'] as [string, string, string])
        : state === 'failed'
          ? (['Failed', 'var(--red)', 'var(--red-subtle)'] as [string, string, string])
          : state === 'sent'
            ? (['Sent', 'var(--accent)', 'var(--blue-subtle)'] as [string, string, string])
            : state === 'cancelled'
              ? (['Cancelled', 'var(--muted)', 'var(--surface-2)'] as [string, string, string])
              : (['Pending', 'var(--amber)', 'var(--amber-subtle)'] as [string, string, string]);
    return {
      id: d.deviceId,
      cells: [
        text(d.deviceId, { mono: true }),
        text(d.serial || '—', { mono: true, color: 'var(--muted)' }),
        badge(sm),
        text(d.message || '—', { color: 'var(--text-2)' }),
        text(d.updatedAt || '—', { color: 'var(--muted)' }),
      ],
    };
  });

  const controls: Array<{
    id: string;
    label: string;
    variant: 'primary' | 'secondary' | 'danger';
    onClick: () => void;
  }> = [];

  const hasOtaEntitlement = (app.entitlements || []).includes('ota');
  const otaFlag = (app.catalog.flags || []).find(
    (f) => f.name === 'ota.enabled' || f.name === 'ota-enabled',
  );
  const otaFlagOk = !otaFlag || otaFlag.enabled;
  const canStartOta = hasOtaEntitlement && otaFlagOk;

  if (c.status === 'running') {
    controls.push(
      {
        id: 'pause',
        label: 'Pause',
        variant: 'secondary',
        onClick: () => void otaAction(app, c.id, 'Campaign paused', api.pauseCampaign),
      },
      {
        id: 'cancel',
        label: 'Cancel',
        variant: 'danger',
        onClick: () => void otaAction(app, c.id, 'Campaign cancelled', api.cancelCampaign),
      },
    );
  } else if (c.status === 'paused') {
    controls.push(
      {
        id: 'resume',
        label: 'Resume',
        variant: 'primary',
        onClick: () => void otaAction(app, c.id, 'Resumed', api.resumeCampaign),
      },
      {
        id: 'cancel',
        label: 'Cancel',
        variant: 'danger',
        onClick: () => void otaAction(app, c.id, 'Campaign cancelled', api.cancelCampaign),
      },
    );
  } else if (c.status === 'scheduled') {
    controls.push(
      {
        id: 'start',
        label: canStartOta
          ? 'Start now'
          : !hasOtaEntitlement
            ? 'Start (plan required)'
            : 'Start (flag off)',
        variant: 'primary',
        onClick: () => {
          if (!hasOtaEntitlement) {
            app.pushToast({
              tone: 'danger',
              title: 'Plan required',
              msg: 'OTA campaigns require an Enterprise plan entitlement.',
            });
            return;
          }
          if (!otaFlagOk) {
            app.pushToast({
              tone: 'danger',
              title: 'Feature flag disabled',
              msg: 'Enable feature flag ota.enabled to start OTA campaigns.',
            });
            return;
          }
          void otaAction(app, c.id, 'Started', api.startCampaign);
        },
      },
      {
        id: 'cancel',
        label: 'Cancel',
        variant: 'danger',
        onClick: () => void otaAction(app, c.id, 'Campaign cancelled', api.cancelCampaign),
      },
    );
  } else {
    controls.push(
      {
        id: 'dup',
        label: 'Duplicate',
        variant: 'secondary',
        onClick: () => void otaAction(app, c.id, 'Duplicated', api.duplicateCampaign),
      },
      {
        id: 'export',
        label: 'Export',
        variant: 'secondary',
        onClick: () =>
          void (async () => {
            if (!app.apiConnected) {
              app.pushToast({
                tone: 'danger',
                title: 'Export failed',
                msg: 'Not connected to the API.',
              });
              return;
            }
            try {
              await api.exportAndDownload('ota', 'csv');
              app.pushToast({
                tone: 'success',
                title: 'Export ready',
                msg: 'OTA download started.',
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Export failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })(),
      },
    );
  }

  const timeline: Array<{ label: string; sub: string; time: string }> = [
    {
      label: 'Created',
      sub: `${c.by || 'System'} created campaign`,
      time: '—',
    },
  ];
  if (c.status === 'scheduled') {
    timeline.push({
      label: 'Scheduled',
      sub: 'Waiting for start — Start queues Traccar firmware commands and tracks ack',
      time: '—',
    });
  } else if (c.status === 'running' || c.status === 'paused') {
    timeline.push({
      label: c.status === 'paused' ? 'Paused' : 'Running',
      sub: 'Device rows update as Traccar commands are accepted and acked',
      time: '—',
    });
  } else if (c.status === 'cancelled') {
    timeline.push({
      label: 'Cancelled',
      sub: 'Campaign cancelled',
      time: '—',
    });
  } else {
    timeline.push({
      label: 'Completed',
      sub: `${success} of ${targets} devices marked success`,
      time: '—',
    });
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
    timeline,
    controls,
    failedCount: failed,
  };
}

export function buildEntityModel(app: OstoulContextValue) {
  const V = app.view;
  if (V !== 'vehicle' && V !== 'device' && V !== 'driver' && V !== 'asset') {
    return null;
  }
  const d = (app.detail || {}) as Record<string, unknown>;
  const tab = app.detailTab || 'overview';

  let title = '';
  let sub = '';
  let sm: [string, string, string] = ['', 'var(--text-2)', 'var(--surface-2)'];
  let tabs: string[] = [];
  let actions: string[] = [];
  let parent = '';
  let details: DetailKV[] = [];
  let metrics: Array<[string, string | number, string, IconName]> = [];
  let related: Array<{ title: string; rows: DetailKV[] }> = [];
  let hasMap = false;
  let mapMarker: { lat: number; lng: number; color: string } | null = null;
  let recordTitle = '';
  let recordNotice: ReactNode;
  let columns: DataTableColumn[] = [];
  let rows: DataTableRow[] = [];
  let addr = '';
  let kind: 'vehicle' | 'driver' | 'device' | 'asset' = 'vehicle';
  let photoUrl: string | undefined;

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
    tabs = ['Overview', 'Jobs', 'Telemetry', 'Trips', 'Maintenance', 'Documents', 'Alerts'];
    actions = [
      'Edit',
      'Assign driver',
      'Add document',
      'Create work order',
      'Hitch trailer',
      'Unhitch trailer',
      'Pre-trip DVIR',
    ];
    const hitchId = str('hitchAssetId');
    const hitchAsset = hitchId
      ? app.catalog.assets.find((a) => a.id === hitchId)
      : undefined;
    const hitchLabel =
      str('hitchAssetName') ||
      (hitchAsset
        ? `${hitchAsset.name}${hitchAsset.plate ? ` · ${hitchAsset.plate}` : ''}`
        : hitchId || '—');
    const driverId = str('driverId');
    const deviceId = str('deviceId') || str('device');
    details = [
      { key: 'Plate', value: plate },
      { key: 'VIN', value: str('vin') || '—' },
      { key: 'Class', value: str('cls') },
      { key: 'Group', value: str('group') },
      {
        key: 'Driver',
        value: str('driver') || '—',
        onClick: linkDriver(app, driverId || str('driver')),
      },
      {
        key: 'Device',
        value: str('device') || '—',
        onClick: linkDevice(app, deviceId),
      },
      {
        key: 'Hitched asset',
        value: hitchLabel,
        onClick: linkAsset(app, hitchId),
      },
      {
        key: 'Odometer',
        value: num('odo') ? `${num('odo').toLocaleString('en-US')} km` : '—',
      },
      { key: 'Fuel type', value: str('fuelType') || '—' },
    ];
    photoUrl = str('photoUrl') || undefined;
    metrics = [
      ['Speed', status === 'moving' ? Math.round(num('speed')) : 0, 'km/h', 'gauge'],
      ['Fuel', num('fuel') ? num('fuel') : '—', num('fuel') ? '%' : '', 'fuel'],
      ['Ignition', status === 'moving' || status === 'idling' ? 'On' : 'Off', '', 'power'],
      ['Updated', str('updated') || '—', '', 'clock'],
    ];
    related = [
      {
        title: 'Assigned driver',
        rows: [
          {
            key: 'Name',
            value: str('driver') || '—',
            onClick: linkDriver(app, driverId || str('driver')),
          },
        ],
      },
      {
        title: 'Device',
        rows: [
          {
            key: 'Serial',
            value: str('device') || '—',
            onClick: linkDevice(app, deviceId),
          },
        ],
      },
      {
        title: 'Hitched asset',
        rows: [
          {
            key: 'Asset',
            value: hitchLabel,
            onClick: linkAsset(app, hitchId),
          },
        ],
      },
    ];
    hasMap = true;
    {
      const lat = d.lat == null || d.lat === '' ? NaN : Number(d.lat);
      const lng = d.lng == null || d.lng === '' ? NaN : Number(d.lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        mapMarker = { lat, lng, color: m.color };
      }
      const city = str('city').trim();
      if (city && city !== '—' && addr && addr !== '—') {
        addr = `${city} · ${addr}`;
      } else if (city && city !== '—') {
        addr = city;
      }
    }

    if (tab === 'jobs') {
      recordTitle = 'Dispatch jobs';
      columns = [
        col('Job'),
        col('Customer'),
        col('Driver'),
        col('Status'),
      ];
      const vehicleJobs = Array.isArray(d.jobs)
        ? (d.jobs as Array<Record<string, unknown>>)
        : [];
      rows = toRows(
        vehicleJobs.length
          ? vehicleJobs.map((j) => {
              const id = String(j.id || '');
              return {
                id,
                onClick: id ? () => app.openJob(id) : undefined,
                cells: [
                  text(String(j.reference || id), { weight: 600, mono: true }),
                  text(String(j.customerName || '—'), { color: 'var(--text-2)' }),
                  text(String(j.driverName || '—')),
                  badge(jobMeta(String(j.status || ''))),
                ],
              };
            })
          : [
              {
                id: 'empty',
                cells: [
                  text('No jobs for this vehicle yet.', { color: 'var(--muted)' }),
                  text(''),
                  text(''),
                  text(''),
                ],
              },
            ],
        columns,
      );
    } else if (tab === 'telemetry') {
      recordTitle = 'Live telemetry';
      columns = [col('Parameter'), col('Value', 'right'), col('Status')];
      const raw: Array<[string, string, number]> = [
        ['Speed', status === 'moving' ? `${Math.round(num('speed'))} km/h` : '0 km/h', 0],
        ['Heading', compass(num('heading')), 0],
        ['Ignition', status === 'moving' || status === 'idling' ? 'On' : 'Off', 0],
        ['Position', addr || '—', 0],
        ['Updated', str('updated') || '—', 0],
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
        app.trips.filter((t) => t.plate === plate).map((t) => ({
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
      const assignPreviewBlockers = Array.isArray(d.assignPreviewBlockers)
        ? (d.assignPreviewBlockers as AssignmentBlocker[])
        : [];
      if (assignPreviewBlockers.length > 0) {
        recordNotice = (
          <div
            style={{
              marginBottom: 14,
              padding: '10px 12px',
              borderRadius: 'var(--radius)',
              background: 'var(--amber-subtle)',
              color: 'var(--text)',
              fontSize: 13,
            }}
          >
            <strong>{i18n.t('entity.maintenance.assignBlockersTitle', 'Assign blockers')}</strong>
            <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
              {assignPreviewBlockers.map((blocker) => (
                <li key={`${blocker.code}:${blocker.workOrderId || blocker.dvirId || blocker.message}`}>
                  [{blocker.severity}] {blocker.message}{' '}
                  {blocker.workOrderId ? (
                    <button
                      type="button"
                      style={{
                        border: 0,
                        padding: 0,
                        background: 'transparent',
                        color: 'var(--blue)',
                        cursor: 'pointer',
                        font: 'inherit',
                      }}
                      onClick={() => {
                        app.navigate('maintenance');
                        app.setListQuery(blocker.workOrderId!);
                      }}
                    >
                      {blocker.workOrderId}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        );
      } else {
        recordNotice = undefined;
      }
      const serviceHistory = Array.isArray(d.serviceHistory)
        ? (d.serviceHistory as VehicleServiceHistoryItem[])
        : null;
      const serviceSummary = (d.serviceHistorySummary ?? null) as VehicleServiceHistorySummary | null;
      if (serviceHistory) {
        recordTitle =
          serviceSummary?.blockingStatus === 'blocked'
            ? i18n.t('entity.maintenance.recordTitleBlocked', 'Service history · blocking now')
            : i18n.t('entity.maintenance.recordTitle', 'Service history');
        columns = [
          col(i18n.t('entity.maintenance.col.workOrder', 'Work order')),
          col(i18n.t('entity.maintenance.col.service', 'Service')),
          col(i18n.t('entity.maintenance.col.due', 'Due')),
          col(i18n.t('entity.maintenance.col.cost', 'Cost'), 'right'),
          col(i18n.t('entity.maintenance.col.costPerKm', 'Cost/km'), 'right'),
          col(i18n.t('entity.maintenance.col.blocking', 'Blocking')),
          col(i18n.t('entity.maintenance.col.status', 'Status')),
        ];
        rows = toRows(
          serviceHistory.map((item) => {
            const cost =
              item.totalCost && item.currency
                ? `${item.totalCost} ${item.currency}`
                : item.totalCost || '—';
            const costPerKm =
              item.costPerKm && item.currency
                ? `${item.costPerKm} ${item.currency}/km`
                : item.costPerKm || '—';
            const blocking =
              item.blocksDispatch
                ? badge(
                    item.blockingStatus === 'active'
                      ? [
                          i18n.t('entity.maintenance.blockingActive', 'Blocks dispatch'),
                          'var(--red)',
                          'var(--red-subtle)',
                        ]
                      : [
                          i18n.t('entity.maintenance.blockingResolved', 'Downtime logged'),
                          'var(--amber)',
                          'var(--amber-subtle)',
                        ],
                  )
                : text('—', { color: 'var(--text-2)' });
            return {
              id: item.workOrderId,
              onClick: () => app.navigate('maintenance'),
              cells: [
                text(item.workOrderId, { weight: 600, mono: true }),
                text(item.serviceType || '—', { color: 'var(--text-2)' }),
                text(item.due || '—', { color: 'var(--text-2)' }),
                text(cost, { mono: true }),
                text(costPerKm, { mono: true }),
                blocking,
                badge(mtMeta(item.status)),
              ],
            };
          }),
          columns,
        );
      } else {
        recordTitle = 'Work orders';
        columns = [col('Work order'), col('Service'), col('Due'), col('Cost', 'right'), col('Status')];
        rows = toRows(
          app.catalog.maintenance
            .filter((w) => w.vehicle === plate)
            .map((w) => ({
              id: w.id,
              cells: [
                text(w.id, { weight: 600, mono: true }),
                text(w.type, { color: 'var(--text-2)' }),
                text(w.due, { color: 'var(--text-2)' }),
                text(w.cost || '—', { mono: true }),
                badge(mtMeta(w.status)),
              ],
            })),
          columns,
        );
      }
    } else if (tab === 'documents') {
      recordTitle = 'Documents';
      columns = [col('Document'), col('Entity'), col('Expiry'), col('Status')];
      rows = toRows(
        app.catalog.complianceDocs
          .filter(
            (doc) =>
              doc.entityType === 'vehicle' &&
              (doc.entityId === str('id') ||
                doc.entity === plate ||
                doc.entity.includes(plate)),
          )
          .map((doc) => {
            const st = docMeta(doc.status);
            return {
              id: doc.id,
              onClick: doc.downloadUrl
                ? () => {
                    void api
                      .downloadComplianceDocument(doc.id, doc.originalName || doc.doc)
                      .catch((e) =>
                        app.pushToast({
                          tone: 'danger',
                          title: 'Download failed',
                          msg: e instanceof Error ? e.message : 'Request failed',
                        }),
                      );
                  }
                : undefined,
              cells: [
                text(
                  doc.downloadUrl ? `${doc.doc} ↓` : doc.doc,
                  { weight: 600 },
                ),
                text(doc.entity, { color: 'var(--text-2)' }),
                text(doc.expiry, { mono: true, color: 'var(--text-2)' }),
                badge(st),
              ],
            };
          }),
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
    const name = str('name');
    const plate = str('vehicle');
    const linkedVehicle = app.vehicles.find((v) => v.plate === plate);
    const groupLabel = linkedVehicle?.group || str('group') || '—';
    const driverTrips = app.trips.filter(
      (t) => t.driver === name || (plate && t.plate === plate),
    );
    const tripCount = driverTrips.length;
    const harshTotal = driverTrips.reduce((n, t) => n + (t.harsh || 0), 0);
    const distTotal = driverTrips.reduce((n, t) => {
      const parsed = parseFloat(String(t.dist).replace(/[^0-9.]/g, ''));
      return n + (Number.isFinite(parsed) ? parsed : 0);
    }, 0);
    const driverJobs = Array.isArray(d.jobs)
      ? (d.jobs as Array<Record<string, unknown>>)
      : [];
    const driverMessages = Array.isArray(d.messages)
      ? (d.messages as Array<Record<string, unknown>>)
      : [];
    const activeJobCount = driverJobs.filter((j) =>
      ['assigned', 'in_progress'].includes(String(j.status || '')),
    ).length;
    parent = 'drivers';
    sm = m;
    title = name;
    sub = `${str('id')} · ${str('phone')}`;
    tabs = [
      'Overview',
      'Jobs',
      'Trips',
      'Messages',
      ...( (app.entitlements || []).includes('driver_safety') ? (['Safety'] as const) : []),
      'Compliance',
      ...( (app.entitlements || []).includes('driver_compliance')
        ? (['Documents'] as const)
        : []),
      'Activity',
    ];
    actions = ['Edit', 'Assign vehicle', 'Add document', 'Message'];
    if ((app.entitlements || []).includes('driver_compliance')) {
      actions = ['Edit', 'Assign vehicle', 'Add document', 'Add profile document', 'Message'];
    }
    details = [
      { key: 'Driver ID', value: str('id') },
      { key: 'Phone', value: str('phone') },
      { key: 'License', value: lm[0] },
      { key: 'License class', value: str('licenseClass') || '—' },
      { key: 'License expiry', value: str('licenseExpiry') || '—' },
      {
        key: 'Assigned vehicle',
        value: plate || '—',
        onClick: linkVehicle(app, linkedVehicle?.id || plate),
      },
      { key: 'Group', value: groupLabel },
      { key: 'Hire date', value: str('hireDate') || '—' },
    ];
    photoUrl = str('photoUrl') || undefined;
    metrics = [
      ['Active jobs', String(activeJobCount), '', 'route'],
      ['Trips', String(tripCount), '', 'route'],
      [
        'Distance',
        distTotal ? distTotal.toLocaleString('en-US', { maximumFractionDigits: 0 }) : '—',
        distTotal ? 'km' : '',
        'activity',
      ],
      ['Harsh events', String(harshTotal), '', 'shield-check'],
    ];
    related = [
      {
        title: 'License',
        rows: [
          { key: 'Class', value: str('licenseClass') || '—' },
          { key: 'Status', value: lm[0] },
          { key: 'Expiry', value: str('licenseExpiry') || '—' },
        ],
      },
      {
        title: 'Assigned vehicle',
        rows: [
          {
            key: 'Plate',
            value: plate || '—',
            onClick: linkVehicle(app, linkedVehicle?.id || plate),
          },
          { key: 'Group', value: groupLabel },
        ],
      },
      {
        title: 'Ops',
        rows: [
          { key: 'Jobs loaded', value: String(driverJobs.length) },
          {
            key: 'Unread messages',
            value: String(driverMessages.filter((m) => !m.readAt).length),
          },
        ],
      },
    ];

    if (tab === 'jobs') {
      recordTitle = 'Dispatch jobs';
      columns = [
        col('Job'),
        col('Customer'),
        col('Vehicle'),
        col('Status'),
      ];
      rows = toRows(
        driverJobs.length
          ? driverJobs.map((j) => {
              const id = String(j.id || '');
              return {
                id,
                onClick: id ? () => app.openJob(id) : undefined,
                cells: [
                  text(String(j.reference || id), { weight: 600, mono: true }),
                  text(String(j.customerName || '—'), { color: 'var(--text-2)' }),
                  text(String(j.vehiclePlate || '—'), { mono: true }),
                  badge(jobMeta(String(j.status || ''))),
                ],
              };
            })
          : [
              {
                id: 'empty',
                cells: [
                  text('No jobs for this driver yet.', { color: 'var(--muted)' }),
                  text(''),
                  text(''),
                  text(''),
                ],
              },
            ],
        columns,
      );
    } else if (tab === 'trips') {
      recordTitle = 'Trips';
      columns = [col('Trip'), col('Route'), col('Distance', 'right'), col('Harsh', 'right'), col('Status')];
      rows = toRows(
        driverTrips.map((t) => ({
          id: t.id,
          onClick: () => app.openTrip(t),
          cells: [
            text(t.id, { weight: 600, mono: true }),
            text(`${t.from} → ${t.to}`, { color: 'var(--text-2)' }),
            text(t.dist, { mono: true }),
            text(String(t.harsh), { mono: true }),
            badge(tripMeta(t.status)),
          ],
        })),
        columns,
      );
    } else if (tab === 'messages') {
      recordTitle = 'Messages';
      columns = [col('When'), col('Direction'), col('Body'), col('Job')];
      rows = toRows(
        driverMessages.length
          ? driverMessages.map((msg, i) => {
              const jobId = String(msg.jobId || '');
              const when = msg.createdAt
                ? new Date(String(msg.createdAt)).toLocaleString()
                : '—';
              return {
                id: String(msg.id || `msg-${i}`),
                onClick: jobId ? () => app.openJob(jobId) : undefined,
                cells: [
                  text(when, { color: 'var(--text-2)' }),
                  text(String(msg.direction || 'to_driver')),
                  text(String(msg.body || ''), { weight: 500 }),
                  text(jobId || '—', { mono: true, color: 'var(--muted)' }),
                ],
              };
            })
          : [
              {
                id: 'empty',
                cells: [
                  text('No messages yet.', { color: 'var(--muted)' }),
                  text(''),
                  text(''),
                  text(''),
                ],
              },
            ],
        columns,
      );
    } else if (tab === 'activity') {
      recordTitle = 'Recent activity';
      columns = [col('When'), col('Type'), col('Summary'), col('Status')];
      type Act = {
        id: string;
        at: number;
        when: string;
        type: string;
        summary: string;
        status: string;
        onClick?: () => void;
      };
      const acts: Act[] = [];
      for (const j of driverJobs) {
        const id = String(j.id || '');
        const atRaw = String(j.updatedAt || j.createdAt || '');
        const at = atRaw ? Date.parse(atRaw) : 0;
        acts.push({
          id: `job-${id}`,
          at,
          when: at ? new Date(at).toLocaleString() : '—',
          type: 'Job',
          summary: String(j.reference || id),
          status: String(j.status || ''),
          onClick: id ? () => app.openJob(id) : undefined,
        });
      }
      for (const msg of driverMessages) {
        const atRaw = String(msg.createdAt || '');
        const at = atRaw ? Date.parse(atRaw) : 0;
        const jobId = String(msg.jobId || '');
        acts.push({
          id: `msg-${String(msg.id || at)}`,
          at,
          when: at ? new Date(at).toLocaleString() : '—',
          type: 'Message',
          summary: String(msg.body || '').slice(0, 80),
          status: String(msg.direction || 'to_driver'),
          onClick: jobId ? () => app.openJob(jobId) : undefined,
        });
      }
      for (const t of driverTrips.slice(0, 12)) {
        acts.push({
          id: `trip-${t.id}`,
          at: 0,
          when: '—',
          type: 'Trip',
          summary: `${t.from} → ${t.to}`,
          status: t.status,
          onClick: () => app.openTrip(t),
        });
      }
      acts.sort((a, b) => b.at - a.at);
      rows = toRows(
        acts.length
          ? acts.slice(0, 40).map((a) => ({
              id: a.id,
              onClick: a.onClick,
              cells: [
                text(a.when, { color: 'var(--text-2)' }),
                text(a.type, { weight: 600 }),
                text(a.summary),
                a.type === 'Job'
                  ? badge(jobMeta(a.status))
                  : a.type === 'Trip'
                    ? badge(tripMeta(a.status))
                    : text(a.status, { color: 'var(--muted)' }),
              ],
            }))
          : [
              {
                id: 'empty',
                cells: [
                  text('No recent activity.', { color: 'var(--muted)' }),
                  text(''),
                  text(''),
                  text(''),
                ],
              },
            ],
        columns,
      );
    } else if (tab === 'safety') {
      recordTitle = String(
        i18n.t('drivers.safetySummary', { defaultValue: 'Safety summary' }),
      );
      const summary = (d.safetySummary || null) as {
        score?: number | null;
        components?: {
          overspeed?: number;
          harshBraking?: number;
          idleTimeout?: number;
          deduction?: number;
        };
        openCoachingCount?: number;
        date?: string;
        explanation?: {
          narrative?: string;
          totalDeduction?: number;
          formula?: string;
        } | null;
      } | null;
      const history = Array.isArray(d.safetyHistory)
        ? (d.safetyHistory as Array<{ date?: string; score?: number }>)
        : [];
      const coaching = Array.isArray(d.coachingItems)
        ? (d.coachingItems as Array<{
            id?: string;
            status?: string;
            notes?: string;
            scoreDate?: string;
            updatedAt?: string;
            sla?: { state?: string; phase?: string };
          }>)
        : [];
      const scoreLabel =
        summary?.score == null
          ? String(i18n.t('drivers.noScoreYet', { defaultValue: 'No score yet' }))
          : String(summary.score);
      columns = [col('Metric'), col('Value', 'right')];
      rows = toRows(
        [
          {
            id: 'score',
            cells: [
              text(
                String(
                  i18n.t('drivers.todayScore', {
                    defaultValue: "Today's score",
                  }),
                ),
              ),
              text(scoreLabel, {
                mono: true,
                color: summary?.score == null ? 'var(--muted)' : undefined,
              }),
            ],
          },
          {
            id: 'explanation',
            cells: [
              text(
                String(
                  i18n.t('drivers.scoreExplanation', {
                    defaultValue: 'Score explanation',
                  }),
                ),
              ),
              text(
                summary?.explanation?.narrative ||
                  String(
                    i18n.t('drivers.scoreExplanationEmpty', {
                      defaultValue: 'No scored events yet today',
                    }),
                  ),
                {
                  color: summary?.explanation?.narrative ? undefined : 'var(--muted)',
                },
              ),
            ],
          },
          {
            id: 'overspeed',
            cells: [
              text(
                String(
                  i18n.t('drivers.componentOverspeed', {
                    defaultValue: 'Overspeed events',
                  }),
                ),
              ),
              text(String(summary?.components?.overspeed ?? 0), { mono: true }),
            ],
          },
          {
            id: 'harsh',
            cells: [
              text(
                String(
                  i18n.t('drivers.componentHarsh', {
                    defaultValue: 'Harsh braking events',
                  }),
                ),
              ),
              text(String(summary?.components?.harshBraking ?? 0), { mono: true }),
            ],
          },
          {
            id: 'idle',
            cells: [
              text(
                String(
                  i18n.t('drivers.componentIdle', {
                    defaultValue: 'Idle timeout events',
                  }),
                ),
              ),
              text(String(summary?.components?.idleTimeout ?? 0), { mono: true }),
            ],
          },
          {
            id: 'history',
            cells: [
              text(
                String(
                  i18n.t('drivers.historyLabel', {
                    defaultValue: 'History (30d)',
                  }),
                ),
              ),
              text(
                history.length
                  ? history
                      .slice(-14)
                      .map((h) => `${h.date?.slice(5) ?? '?'}:${h.score ?? '—'}`)
                      .join(' · ')
                  : '—',
                { color: history.length ? undefined : 'var(--muted)' },
              ),
            ],
          },
          ...coaching.slice(0, 8).map((c, i) => ({
            id: `coach-${c.id || i}`,
            cells: [
              text(
                `${String(i18n.t('drivers.coachingItem', { defaultValue: 'Coaching' }))}: ${c.status || 'open'}${c.scoreDate ? ` (${c.scoreDate})` : ''}${c.sla?.state && c.sla.state !== 'none' ? ` · SLA ${c.sla.state}` : ''}`,
              ),
              text(c.notes || '—', { color: c.notes ? undefined : 'var(--muted)' }),
            ],
          })),
          ...(coaching.length === 0
            ? [
                {
                  id: 'coach-empty',
                  cells: [
                    text(
                      String(
                        i18n.t('drivers.coachingEmpty', {
                          defaultValue: 'No coaching items',
                        }),
                      ),
                    ),
                    text('—', { color: 'var(--muted)' }),
                  ],
                },
              ]
            : []),
        ],
        columns,
      );
    } else if (tab === 'compliance') {
      recordTitle = 'Compliance documents';
      columns = [col('Document'), col('Expiry'), col('Status')];
      rows = toRows(
        app.catalog.complianceDocs
          .filter(
            (doc) =>
              doc.entityType === 'driver' &&
              (doc.entityId === str('id') ||
                doc.entity === name ||
                doc.entity === str('id')),
          )
          .map((doc) => {
            const st = docMeta(doc.status);
            return {
              id: doc.id,
              onClick: doc.downloadUrl
                ? () => {
                    void api
                      .downloadComplianceDocument(doc.id, doc.originalName || doc.doc)
                      .catch((e) =>
                        app.pushToast({
                          tone: 'danger',
                          title: 'Download failed',
                          msg: e instanceof Error ? e.message : 'Request failed',
                        }),
                      );
                  }
                : undefined,
              cells: [
                text(
                  doc.downloadUrl ? `${doc.doc} ↓` : doc.doc,
                  { weight: 600 },
                ),
                text(doc.expiry, { mono: true, color: 'var(--text-2)' }),
                badge(st),
              ],
            };
          }),
        columns,
      );
    } else if (tab === 'documents') {
      recordTitle = 'Profile documents';
      columns = [col('Document'), col('Kind'), col('Expiry')];
      const profileDocs = Array.isArray(d.profileDocuments)
        ? (d.profileDocuments as Array<Record<string, unknown>>)
        : [];
      rows = toRows(
        profileDocs.length
          ? profileDocs.map((doc, i) => {
              const id = String(doc.id || `doc-${i}`);
              const label = String(doc.label || doc.originalName || 'Document');
              const kindLabel = String(doc.kind || '—');
              const expiry = String(doc.expiry || '—');
              const hasFile = Boolean(doc.downloadUrl || doc.storageKey || doc.id);
              return {
                id,
                onClick: hasFile
                  ? () => {
                      void api
                        .downloadDriverDocument(
                          str('id'),
                          id,
                          String(doc.originalName || label),
                        )
                        .catch((e) =>
                          app.pushToast({
                            tone: 'danger',
                            title: 'Download failed',
                            msg:
                              e instanceof Error ? e.message : 'Request failed',
                          }),
                        );
                    }
                  : undefined,
                cells: [
                  text(hasFile ? `${label} ↓` : label, { weight: 600 }),
                  text(kindLabel, { color: 'var(--text-2)' }),
                  text(expiry, { mono: true, color: 'var(--text-2)' }),
                ],
              };
            })
          : [
              {
                id: 'empty',
                cells: [
                  text('No profile documents yet.', { color: 'var(--muted)' }),
                  text(''),
                  text(''),
                ],
              },
            ],
        columns,
      );
    }
  } else if (V === 'asset') {
    kind = 'asset';
    const status = str('status') || 'active';
    const m = assetMeta(status);
    const name = str('name');
    const plate = str('plate');
    const linkedVehicleId = str('assignedVehicle');
    parent = 'assets';
    sm = m;
    title = name || str('id');
    sub = [str('type'), str('site')].filter(Boolean).join(' · ') || str('id');
    tabs = ['Overview', 'Documents'];
    actions = ['Edit', 'Add document'];
    details = [
      { key: 'Asset ID', value: str('id') },
      { key: 'Type', value: str('type') || '—' },
      { key: 'Site', value: str('site') || '—' },
      { key: 'Plate', value: plate || '—' },
      { key: 'Serial', value: str('serial') || '—' },
      {
        key: 'Linked vehicle',
        value: linkedVehicleId || '—',
        onClick: linkVehicle(app, linkedVehicleId),
      },
      { key: 'Notes', value: str('notes') || '—' },
    ];
    photoUrl = str('photoUrl') || undefined;
    metrics = [
      ['Status', m[0], '', 'box'],
      ['Type', str('type') || '—', '', 'box'],
      ['Site', str('site') || '—', '', 'map'],
      ['Plate', plate || '—', '', 'truck'],
    ];
    related = [
      {
        title: 'Assignment',
        rows: [
          {
            key: 'Linked vehicle',
            value: linkedVehicleId || '—',
            onClick: linkVehicle(app, linkedVehicleId),
          },
          { key: 'Serial', value: str('serial') || '—' },
        ],
      },
    ];

    if (tab === 'documents') {
      recordTitle = 'Documents';
      columns = [col('Document'), col('Expiry'), col('Status')];
      rows = toRows(
        app.catalog.complianceDocs
          .filter(
            (doc) =>
              doc.entityType === 'asset' &&
              (doc.entityId === str('id') ||
                doc.entity === name ||
                doc.entity === str('id') ||
                (plate && doc.entity.includes(plate))),
          )
          .map((doc) => {
            const st = docMeta(doc.status);
            return {
              id: doc.id,
              onClick: doc.downloadUrl
                ? () => {
                    void api
                      .downloadComplianceDocument(
                        doc.id,
                        doc.originalName || doc.doc,
                      )
                      .catch((e) =>
                        app.pushToast({
                          tone: 'danger',
                          title: 'Download failed',
                          msg:
                            e instanceof Error ? e.message : 'Request failed',
                        }),
                      );
                  }
                : undefined,
              cells: [
                text(
                  doc.downloadUrl ? `${doc.doc} ↓` : doc.doc,
                  { weight: 600 },
                ),
                text(doc.expiry, { mono: true, color: 'var(--text-2)' }),
                badge(st),
              ],
            };
          }),
        columns,
      );
    }
  } else {
    kind = 'device';
    const m = deviceMeta(str('state') || 'offline');
    const model = str('model');
    parent = 'devices';
    sm = m;
    title = str('serial');
    sub = `${model} · IMEI ${str('imei')}`;
    tabs = ['Overview', 'Messages', 'Connectivity', 'Configuration', 'Firmware', 'OTA', 'Diagnostics', 'Activity'];
    const assigned = Boolean(str('vehicleId') || (str('vehicle') && str('vehicle') !== '—'));
    actions = assigned
      ? ['Assign', 'Configure', 'Reboot', 'Unassign', 'Start installation']
      : ['Assign', 'Configure', 'Reboot', 'Start installation'];
    details = [
      { key: 'Ostoul ID', value: str('id') || '—' },
      { key: 'Serial', value: str('serial') },
      { key: 'IMEI', value: str('imei') },
      { key: 'Model', value: model },
      {
        key: 'Vehicle',
        value: str('vehicle') || '—',
        onClick: linkVehicle(app, str('vehicleId') || str('vehicle')),
      },
      { key: 'Mapping', value: d.mapped ? 'Mapped' : 'Unmapped' },
      { key: 'Firmware', value: str('firmware') },
      { key: 'State', value: str('state') },
    ];
    metrics = [
      ['State', str('state') || '—', '', 'signal'],
      ['Mapping', d.mapped ? 'Mapped' : 'Unmapped', '', 'signal'],
      ['Last msg', str('lastMsg') || '—', '', 'clock'],
      ['Firmware', str('firmware') || '—', '', 'activity'],
    ];
    related = [
      {
        title: 'Assignment',
        rows: [
          {
            key: 'Vehicle',
            value: str('vehicle') || '—',
            onClick: linkVehicle(app, str('vehicleId') || str('vehicle')),
          },
          { key: 'Ostoul ID', value: str('id') || '—' },
          {
            key: 'Traccar mapping',
            value: d.mapped ? 'Present' : 'Missing',
          },
        ],
      },
    ];
    if (tab === 'ota') {
      recordTitle = 'OTA campaigns';
      columns = [col('Campaign'), col('Version'), col('Status')];
      rows = toRows(
        app.catalog.ota
          .filter((c) => !model || c.model === model)
          .map((c) => ({
            id: c.id,
            onClick: () => app.openOta(c),
            cells: [
              text(c.name, { weight: 600 }),
              text(c.firmware, { mono: true }),
              badge(otaMeta(c.status)),
            ],
          })),
        columns,
      );
    } else if (tab === 'connectivity' || tab === 'firmware' || tab === 'configuration') {
      recordTitle =
        tab === 'connectivity'
          ? 'Connectivity'
          : tab === 'firmware'
            ? 'Firmware'
            : 'Configuration';
      columns = [col('Parameter'), col('Value', 'right')];
      const pairs: Array<[string, string]> =
        tab === 'connectivity'
          ? [
              ['State', str('state') || '—'],
              [
                'External power',
                d.extPower === true ? 'On' : d.extPower === false ? 'Off' : '—',
              ],
              [
                'Signal',
                typeof d.signal === 'number' && !Number.isNaN(d.signal)
                  ? String(d.signal)
                  : '—',
              ],
              [
                'Battery',
                typeof d.battery === 'number' && !Number.isNaN(d.battery)
                  ? `${d.battery}%`
                  : '—',
              ],
              [
                'Diagnostics updated',
                d.diagUpdatedAt
                  ? (() => {
                      const t = new Date(String(d.diagUpdatedAt));
                      return Number.isNaN(t.getTime()) ? '—' : t.toLocaleString();
                    })()
                  : '—',
              ],
              ['Last message', str('lastMsg') || '—'],
            ]
          : tab === 'firmware'
            ? [
                ['Installed', str('firmware') || '—'],
                ['Model', model || '—'],
              ]
            : [
                ['Serial', str('serial') || '—'],
                ['IMEI', str('imei') || '—'],
                ['Model', model || '—'],
                ['Vehicle', str('vehicle') || '—'],
              ];
      rows = toRows(
        pairs.map((p, i) => ({
          id: `d-${i}`,
          cells: [text(p[0]), text(p[1], { mono: true })],
        })),
        columns,
      );
    } else if (tab === 'messages' || tab === 'diagnostics') {
      recordTitle = tab.charAt(0).toUpperCase() + tab.slice(1);
      columns = [col('Note')];
      rows = toRows(
        [
          {
            id: 'empty',
            cells: [
              text(
                'No device message/diagnostics feed is available yet.',
                { color: 'var(--muted)' },
              ),
            ],
          },
        ],
        columns,
      );
    } else if (tab === 'activity') {
      recordTitle = 'Assignment history';
      columns = [col('Vehicle'), col('Assigned'), col('Unassigned'), col('Actor')];
      const assignments = Array.isArray(d.assignments)
        ? (d.assignments as Array<Record<string, unknown>>)
        : [];
      const plateById = Object.fromEntries(
        app.vehicles.map((v) => [v.id, v.plate]),
      );
      rows = toRows(
        assignments.length
          ? assignments.map((a, i) => {
              const vehicleId = String(a.vehicleId || '');
              const assignedAt = a.assignedAt
                ? new Date(String(a.assignedAt)).toLocaleString()
                : '—';
              const unassignedAt = a.unassignedAt
                ? new Date(String(a.unassignedAt)).toLocaleString()
                : 'open';
              return {
                id: String(a.id || `asg-${i}`),
                cells: [
                  text(plateById[vehicleId] || vehicleId || '—', { mono: true }),
                  text(assignedAt, { color: 'var(--text-2)' }),
                  text(unassignedAt, { color: 'var(--muted)' }),
                  text(String(a.actorId || '—'), { color: 'var(--text-2)' }),
                ],
              };
            })
          : [
              {
                id: 'empty',
                cells: [
                  text('No assignment history yet.', { color: 'var(--muted)' }),
                  text(''),
                  text(''),
                  text(''),
                ],
              },
            ],
        columns,
      );
    }
  }

  const tabKeys = tabs.map((t) => t.toLowerCase());

  const entityAction = (a: string) => {
    if (!app.apiConnected) {
      app.pushToast({
        tone: 'danger',
        title: `${a} failed`,
        msg: 'Not connected to the API.',
      });
      return;
    }
    const id = str('id');
    void (async () => {
      try {
        if (kind === 'vehicle') {
          if (a === 'Edit') {
            const body = await app.openForm(
              editFormSpecs.editVehicle({
                plate: str('plate'),
                model: str('model'),
                vin: str('vin'),
                classId: str('classId'),
                groupId: str('groupId'),
                branchId: str('branchId'),
                fuelType: str('fuelType'),
                year: str('year'),
                color: str('color'),
                notes: str('notes'),
                schoolPositionSource: str('schoolPositionSource'),
              }),
            );
            if (!body) return;
            const yearRaw = formString(body, 'year').trim();
            await api.updateVehicle(id, {
              plate: formString(body, 'plate'),
              model: formString(body, 'model'),
              vin: formString(body, 'vin') || undefined,
              classId: formString(body, 'classId') || undefined,
              groupId: formString(body, 'groupId') || undefined,
              branchId: formString(body, 'branchId') || undefined,
              fuelType: formString(body, 'fuelType') || undefined,
              year: yearRaw ? Number(yearRaw) : undefined,
              color: formString(body, 'color') || undefined,
              notes: formString(body, 'notes') || undefined,
              schoolPositionSource: formString(body, 'schoolPositionSource'),
            });
            const photo = formFile(body, 'photo');
            if (photo) {
              try {
                await api.uploadEntityPhoto('vehicle', id, photo);
              } catch (pe) {
                app.pushToast({
                  tone: 'warning',
                  title: 'Vehicle updated',
                  msg:
                    pe instanceof Error
                      ? `Saved, but photo failed: ${pe.message}`
                      : 'Saved, but photo upload failed.',
                });
                await app.refreshVehicles();
                return;
              }
            }
            await app.refreshVehicles();
            app.pushToast({
              tone: 'success',
              title: 'Vehicle updated',
              msg: formString(body, 'plate'),
            });
            return;
          }
          if (a === 'Assign driver') {
            const body = await app.openForm(editFormSpecs.assignDriver());
            if (!body) return;
            await api.assignDriver(id, formString(body, 'driverId'));
            await app.refreshVehicles();
            await app.refreshCatalog(['drivers']);
            app.pushToast({
              tone: 'success',
              title: 'Driver assigned',
              msg: formString(body, 'driverId'),
            });
            return;
          }
          if (a === 'Add document') {
            await uploadComplianceForEntity(app, {
              entityType: 'vehicle',
              entity: str('plate') || id,
              entityId: id,
            });
            return;
          }
          if (a === 'Create work order') {
            const body = await app.openForm(
              editFormSpecs.scheduleService({ plate: str('plate') }),
            );
            if (!body) return;
            await api.scheduleVehicleService(id, {
              type: formString(body, 'type'),
              priority: formString(body, 'priority'),
              dueAt: formString(body, 'due'),
              assignee: formString(body, 'assignee') || undefined,
              odometerDue: Number(formString(body, 'odometerDue') || 0) || undefined,
              meterIntervalKm:
                Number(formString(body, 'meterIntervalKm') || 0) || undefined,
              blocksDispatch: formString(body, 'blocksDispatch') === 'true',
            });
            await app.refreshCatalog(['maintenance']);
            app.pushToast({
              tone: 'success',
              title: 'Work order created',
              msg: str('plate'),
            });
            return;
          }
          if (a === 'Hitch trailer') {
            const body = await app.openForm(
              editFormSpecs.hitchAsset({ vehicleId: id }),
            );
            if (!body) return;
            const assetId = formString(body, 'assetId');
            await api.hitchVehicle(id, assetId);
            await app.refreshVehicles();
            await app.refreshCatalog(['assets']);
            const base =
              app.vehicles.find((v) => v.id === id) ||
              ({
                id,
                plate: str('plate') || id,
                model: str('model') || '—',
                driver: str('driver') || '—',
                group: str('group') || '—',
                cls: str('cls') || '—',
                status: (str('status') || 'offline') as import('../data/types').VehicleStatus,
                speed: num('speed'),
                heading: num('heading'),
                city: str('city') || '—',
                odo: num('odo'),
                fuel: num('fuel'),
                device: str('device') || '—',
                addr: str('addr') || '—',
                updated: str('updated') || '—',
                lat: null,
                lng: null,
                x: 0,
                y: 0,
              } as import('../data/types').Vehicle);
            app.openVehicleDetail(base);
            app.pushToast({
              tone: 'success',
              title: 'Trailer hitched',
              msg: assetId,
            });
            return;
          }
          if (a === 'Unhitch trailer') {
            await api.unhitchVehicle(id);
            await app.refreshVehicles();
            await app.refreshCatalog(['assets']);
            const base =
              app.vehicles.find((v) => v.id === id) ||
              ({
                id,
                plate: str('plate') || id,
                model: str('model') || '—',
                driver: str('driver') || '—',
                group: str('group') || '—',
                cls: str('cls') || '—',
                status: (str('status') || 'offline') as import('../data/types').VehicleStatus,
                speed: num('speed'),
                heading: num('heading'),
                city: str('city') || '—',
                odo: num('odo'),
                fuel: num('fuel'),
                device: str('device') || '—',
                addr: str('addr') || '—',
                updated: str('updated') || '—',
                lat: null,
                lng: null,
                x: 0,
                y: 0,
              } as import('../data/types').Vehicle);
            app.openVehicleDetail(base);
            app.pushToast({ tone: 'success', title: 'Trailer unhitched', msg: '' });
            return;
          }
          if (a === 'Pre-trip DVIR') {
            let templateOpts: Array<{ value: string; label: string }> = [
              { value: '', label: 'None' },
            ];
            try {
              const res = await api.listDVIRTemplates();
              templateOpts = [
                { value: '', label: 'None' },
                ...(res.items || []).map((t) => ({
                  value: String(t.id || ''),
                  label: String(t.name || t.id || 'Template'),
                })),
              ];
            } catch {
              /* keep None-only */
            }
            const body = await app.openForm(
              editFormSpecs.dvir({
                vehicleId: id,
                templates: templateOpts,
              }),
            );
            if (!body) return;
            const severity = formString(body, 'defectSeverity');
            const defects = severity
              ? [
                  {
                    item: formString(body, 'defectItem') || 'Defect',
                    severity,
                    notes: formString(body, 'notes'),
                  },
                ]
              : [];
            const outcome = await submitDVIRQueued({
              vehicleId: formString(body, 'vehicleId') || id,
              templateId: formString(body, 'templateId') || undefined,
              status: formString(body, 'status') || 'passed',
              notes: formString(body, 'notes') || undefined,
              defects,
            });
            if (outcome.queued) {
              app.pushToast({
                tone: 'warning',
                title: 'Queued offline',
                msg: 'DVIR will sync when you are back online.',
              });
              return;
            }
            app.pushToast({
              tone: 'success',
              title: 'DVIR submitted',
              msg: formString(body, 'status'),
            });
            return;
          }
        } else if (kind === 'driver') {
          if (a === 'Edit') {
            const body = await app.openForm(
              editFormSpecs.editDriver({
                name: str('name'),
                phone: str('phone'),
                email: str('email'),
                employeeId: str('employeeId'),
                employmentStatus: str('employmentStatus') || 'active',
                license: str('license') || 'valid',
                licenseClass: str('licenseClass'),
                licenseNumber: str('licenseNumber'),
                licenseExpiry: str('licenseExpiry'),
                hireDate: str('hireDate'),
                notes: str('notes'),
              }),
            );
            if (!body) return;
            await api.updateDriver(id, {
              name: formString(body, 'name'),
              phone: formString(body, 'phone'),
              email: formString(body, 'email') || undefined,
              employeeId: formString(body, 'employeeId') || undefined,
              employmentStatus: formString(body, 'employmentStatus') || 'active',
              license: formString(body, 'license') || 'valid',
              licenseClass: formString(body, 'licenseClass') || undefined,
              licenseNumber: formString(body, 'licenseNumber') || undefined,
              licenseExpiry: formString(body, 'licenseExpiry') || undefined,
              hireDate: formString(body, 'hireDate') || undefined,
              notes: formString(body, 'notes') || undefined,
              vehiclePlate: str('vehicle'),
              status: str('status') || 'off-duty',
            });
            const photo = formFile(body, 'photo');
            if (photo) {
              try {
                await api.uploadEntityPhoto('driver', id, photo);
              } catch (pe) {
                app.pushToast({
                  tone: 'warning',
                  title: 'Driver updated',
                  msg:
                    pe instanceof Error
                      ? `Saved, but photo failed: ${pe.message}`
                      : 'Saved, but photo upload failed.',
                });
                await app.refreshCatalog(['drivers']);
                return;
              }
            }
            await app.refreshCatalog(['drivers']);
            app.pushToast({
              tone: 'success',
              title: 'Driver updated',
              msg: formString(body, 'name'),
            });
            return;
          }
          if (a === 'Assign vehicle') {
            const body = await app.openForm(editFormSpecs.assignVehicle());
            if (!body) return;
            const vehicleId = String(body.vehicleId || '');
            await api.assignDriverVehicle(id, vehicleId);
            await app.refreshCatalog(['drivers']);
            await app.refreshVehicles();
            app.pushToast({
              tone: 'success',
              title: 'Vehicle assigned',
              msg: vehicleId,
            });
            return;
          }
          if (a === 'Add document') {
            await uploadComplianceForEntity(app, {
              entityType: 'driver',
              entity: str('name') || id,
              entityId: id,
            });
            return;
          }
          if (a === 'Add profile document') {
            const ok = await uploadDriverProfileDocument(app, id, str('name'));
            if (ok) {
              app.openDriver({
                id,
                name: str('name'),
                phone: str('phone'),
                license: (str('license') || 'valid') as Driver['license'],
                status: (str('status') || 'off-duty') as Driver['status'],
                vehicle: str('vehicle'),
                safety:
                  d.safety == null || Number.isNaN(Number(d.safety))
                    ? null
                    : Number(d.safety),
                lastTrip: str('lastTrip') || '—',
              });
              app.setDetailTab('documents');
            }
            return;
          }
          if (a === 'Message') {
            const body = await app.openForm(
              editFormSpecs.messageDriver({
                name: str('name'),
                smsEnabled: app.notifyProviders.sms,
              }),
            );
            if (!body) return;
            const channel =
              body.channel === 'sms' ? ('sms' as const) : ('log' as const);
            if (channel === 'sms' && !app.notifyProviders.sms) {
              app.pushToast({
                tone: 'danger',
                title: 'SMS unavailable',
                msg: 'Twilio is not configured on the API.',
              });
              return;
            }
            const result = await api.sendDriverMessage(id, {
              body: String(body.body || ''),
              channel,
            });
            app.openDriver({
              id,
              name: str('name'),
              phone: str('phone'),
              license: (str('license') || 'valid') as Driver['license'],
              status: (str('status') || 'off-duty') as Driver['status'],
              vehicle: str('vehicle'),
              safety: null,
              lastTrip: str('lastTrip') || '—',
            });
            app.setDetailTab('messages');
            const status = String(result.status || '');
            if (channel === 'sms') {
              app.pushToast({
                tone: status === 'sent' ? 'success' : 'danger',
                title: status === 'sent' ? 'SMS sent' : 'SMS failed',
                msg:
                  status === 'sent'
                    ? str('name')
                    : 'Check driver phone and Twilio configuration.',
              });
            } else {
              app.pushToast({
                tone: 'success',
                title: 'Message sent',
                msg: str('name'),
              });
            }
            return;
          }
        } else if (kind === 'asset') {
          if (a === 'Edit') {
            const current = {
              id,
              name: str('name'),
              type: str('type') || '—',
              site: str('site') || '—',
              status: (str('status') ||
                'active') as import('../data/domains').AssetStatus,
              plate: str('plate') || undefined,
              assignedVehicle: str('assignedVehicle') || undefined,
              serial: str('serial') || undefined,
              notes: str('notes') || undefined,
              photoUrl: str('photoUrl') || undefined,
            };
            const found =
              app.catalog.assets.find((x) => x.id === id) || current;
            await manageAsset(app, found, 'edit');
            app.openAssetDetail(
              app.catalog.assets.find((x) => x.id === id) || found,
            );
            return;
          }
          if (a === 'Add document') {
            await uploadComplianceForEntity(app, {
              entityType: 'asset',
              entity: str('name') || id,
              entityId: id,
            });
            return;
          }
        } else if (kind === 'device') {
          if (a === 'Assign') {
            const body = await app.openForm(editFormSpecs.assignDevice());
            if (!body) return;
            await api.assignDevice(id, {
              vehicleId: String(body.vehicleId || ''),
            });
            await app.refreshDevices();
            await app.refreshVehicles();
            app.pushToast({
              tone: 'success',
              title: 'Device assigned',
              msg: String(body.vehicleId || id),
            });
            return;
          }
          if (a === 'Configure') {
            await api.configureDevice(id, {});
            app.pushToast({
              tone: 'success',
              title: 'Configure queued',
              msg: `${id} — Traccar custom command sent.`,
            });
            return;
          }
          if (a === 'Reboot') {
            await api.rebootDevice(id);
            app.pushToast({
              tone: 'success',
              title: 'Reboot queued',
              msg: `${id} — Traccar deviceReboot sent.`,
            });
            return;
          }
          if (a === 'Unassign') {
            await api.unassignDevice(id);
            await app.refreshDevices();
            await app.refreshVehicles();
            app.pushToast({ tone: 'success', title: 'Device unassigned', msg: id });
            return;
          }
          if (a === 'Start installation') {
            const sess = await api.createInstallation({ deviceId: id });
            const sessionId = String(sess.id || '');
            app.pushToast({
              tone: 'success',
              title: 'Installation started',
              msg: sessionId,
            });
            app.goDetail('install', { id: sessionId, crumb: sessionId });
            return;
          }
        }
        app.pushToast({ tone: 'info', title: a, msg: `${a} · ${title}` });
      } catch (e) {
        app.pushToast({
          tone: 'danger',
          title: `${a} failed`,
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
    })();
  };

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
    actions: actions.map((a, ix) => {
      const icon =
        a === 'Edit'
          ? ('pencil' as const)
          : a.includes('document') || a.includes('Document')
            ? ('upload' as const)
            : a.includes('Assign')
              ? ('user-plus' as const)
              : a.includes('work order') || a.includes('DVIR')
                ? ('clipboard-list' as const)
                : a.includes('Hitch') || a.includes('Unhitch')
                  ? ('link' as const)
                  : a.includes('Install') || a.includes('Replace')
                    ? ('cpu' as const)
                    : a.includes('Map')
                      ? ('map' as const)
                      : ('settings' as const);
      return {
        id: a,
        label: a,
        primary: ix === 0,
        icon,
        tone: ix === 0 ? ('accent' as const) : ('neutral' as const),
        onClick: () => entityAction(a),
      };
    }),
    details: details,
    metrics: metrics.map(([label, value, unit, icon]) => ({ label, value, unit, icon })),
    related: related,
    showMap: hasMap,
    address: addr,
    mapMarker,
    photoUrl,
    recordTitle,
    recordNotice,
    recordColumns: columns,
    recordRows: rows,
    recordEmpty: rows.length === 0,
  };
}
