import { useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { OstoulProvider, useOstoul } from './app/OstoulProvider';
import { buildListModel, isListView } from './app/listModel';
import {
  buildAlertTimeline,
  buildBreadcrumbs,
  buildCmdkResults,
  buildEntityModel,
  buildOtaModel,
  buildTripModel,
} from './app/viewModels';
import { AppShell } from './components/layout/AppShell';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import {
  AlertDrawer,
  CommandPalette,
  NotificationPanel,
  ToastStack,
  VehicleDrawer,
} from './components/overlays';
import type { NotificationItem } from './components/overlays';
import { statusRaw } from './data/fleet';
import { NAV_GROUPS } from './data/nav';
import type { ActiveTrip, AppView, OverviewAlert, StatusSegment, Vehicle } from './data/types';
import { api } from './lib/api/client';
import { mapAlert } from './lib/api/mappers';
import { runCreateFlow } from './lib/api/createFlows';
import { editFormSpecs } from './lib/forms/specs';
import { canAdmin, canWrite } from './lib/rbac';
import type { CatalogKey } from './app/catalogLoaders';
import { BUILT_VIEWS, compass } from './lib/meta';
import {
  AlertsView,
  ComplianceView,
  EntityDetailView,
  GeofencesView,
  ListView,
  LoginView,
  MapView,
  OtaDetailView,
  OverviewView,
  PlaceholderView,
  SitesView,
  SsoView,
  TripDetailView,
  type ComplianceTab,
  type GeofenceDrawTool,
} from './views';
import type { LocationMapDraft } from './views/LocationMap';

function userInitials(user: { name?: string; email: string } | null): string {
  if (!user) return '—';
  const name = (user.name || '').trim();
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }
  return user.email.slice(0, 2).toUpperCase();
}

function AppContent() {
  const app = useOstoul();

  if (app.authStatus === 'checking') {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: 'var(--canvas)',
          color: 'var(--text-2)',
          fontSize: 13,
        }}
      >
        Restoring session…
      </div>
    );
  }

  if (app.authStatus === 'unauthenticated') {
    return (
      <>
        <LoginView onLogin={app.login} />
        <ToastStack toasts={app.toasts} />
      </>
    );
  }

  return <AuthenticatedApp />;
}

function AuthenticatedApp() {
  const app = useOstoul();
  const [complianceTab, setComplianceTab] = useState<ComplianceTab>('ifta');
  const [geoSel, setGeoSel] = useState<string | null>(null);
  const [geoTool, setGeoTool] = useState<GeofenceDrawTool>(null);
  const [geoDirty, setGeoDirty] = useState(false);
  const [geoDraft, setGeoDraft] = useState<LocationMapDraft | null>(null);
  const [geoCreating, setGeoCreating] = useState(false);
  const [siteSel, setSiteSel] = useState<string | null>(null);
  const [overviewCharts, setOverviewCharts] = useState<{
    loaded: boolean;
    statusSegments: StatusSegment[];
    trend: number[];
    trendAxis: [string, string, string];
    activeTrips: ActiveTrip[];
    recentAlerts: OverviewAlert[];
  }>({
    loaded: false,
    statusSegments: [],
    trend: [],
    trendAxis: ['14d ago', '7d ago', 'Today'],
    activeTrips: [],
    recentAlerts: [],
  });

  const geofenceItems = app.geofences;
  const siteItems = app.catalog.sites;

  useEffect(() => {
    if (app.view !== 'overview' || !app.apiConnected) {
      if (!app.apiConnected) {
        setOverviewCharts((s) => (s.loaded ? { ...s, loaded: false } : s));
      }
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const [statusRes, trendRes, activeRes, recentRes] = await Promise.all([
          api.overviewStatusDistribution(),
          api.overviewDistanceTrend(),
          api.overviewActiveTrips(),
          api.overviewRecentAlerts(8),
        ]);
        if (cancelled) return;
        const styleByLabel = Object.fromEntries(
          statusRaw.map((s) => [s.label, s]),
        );
        const statusSegments: StatusSegment[] = (statusRes.items || []).map(
          (seg) => {
            const style = styleByLabel[seg.label];
            return {
              label: seg.label,
              count: seg.count,
              color: style?.color || 'var(--muted)',
              icon: style?.icon || 'circle',
            };
          },
        );
        const points = trendRes.points || [];
        const n = Math.max(1, points.length);
        const mid = Math.floor((n - 1) / 2);
        setOverviewCharts({
          loaded: true,
          statusSegments,
          trend: points,
          trendAxis: [
            n > 1 ? `${n - 1}d ago` : 'start',
            n > 2 ? `${n - 1 - mid}d ago` : 'mid',
            'Today',
          ],
          activeTrips: (activeRes.items || []).map((t) => ({
            id: t.id,
            plate: t.plate,
            driver: t.driver,
            from: t.from,
            to: t.to,
            dist: t.dist,
            dur: t.dur,
          })),
          recentAlerts: (recentRes.items || []).map((a) => {
            const mapped = mapAlert(a, app.plateByVehicle);
            return {
              sev: mapped.sev,
              type: mapped.type,
              plate: mapped.plate,
              city: mapped.city,
              driver: mapped.driver,
              ago: mapped.time,
            };
          }),
        });
      } catch {
        if (!cancelled) {
          setOverviewCharts((s) => ({ ...s, loaded: false }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [app.view, app.apiConnected, app.plateByVehicle, app.tick]);

  useEffect(() => {
    if (!geofenceItems.length) {
      setGeoSel(null);
      return;
    }
    if (!geoSel || !geofenceItems.some((g) => g.id === geoSel)) {
      setGeoSel(geofenceItems[0]!.id);
    }
  }, [geofenceItems, geoSel]);

  useEffect(() => {
    if (!siteItems.length) {
      setSiteSel(null);
      return;
    }
    if (!siteSel || !siteItems.some((s) => s.id === siteSel)) {
      setSiteSel(siteItems[0]!.id);
    }
  }, [siteItems, siteSel]);

  const breadcrumbs = useMemo(() => buildBreadcrumbs(app), [app]);
  const cmdkResults = useMemo(() => buildCmdkResults(app), [app]);
  const listModel = useMemo(
    () => buildListModel(app, app.vehicles),
    [app],
  );

  const notifCount =
    app.overviewStats?.openAlerts ??
    app.alertsFull.filter((a) => a.status === 'active').length;

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifItems, setNotifItems] = useState<NotificationItem[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  const refreshNotifications = async () => {
    if (!app.apiConnected) return;
    setNotifLoading(true);
    try {
      const [list, count] = await Promise.all([
        api.listNotifications({ limit: 40 }),
        api.unreadNotificationCount(),
      ]);
      setNotifItems(
        (list.items ?? []).map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          sourceType: n.sourceType,
          createdAt: n.createdAt,
          readAt: n.readAt,
        })),
      );
      setUnreadNotifs(count.count ?? 0);
    } catch {
      /* keep prior */
    } finally {
      setNotifLoading(false);
    }
  };

  useEffect(() => {
    if (!app.apiConnected) {
      setUnreadNotifs(0);
      setNotifItems([]);
      return;
    }
    void refreshNotifications();
    const id = window.setInterval(() => void refreshNotifications(), 30000);
    return () => window.clearInterval(id);
  }, [app.apiConnected]);

  const navBadges = useMemo(() => {
    const badges: Partial<
      Record<string, { label: string; tone?: 'critical' | 'warn' }>
    > = {};
    if (notifCount > 0) {
      badges.alerts = { label: String(notifCount), tone: 'critical' };
    }
    if (app.hydrated.maintenance) {
      const openWo = app.catalog.maintenance.filter(
        (w) => w.status !== 'completed' && w.status !== 'cancelled',
      ).length;
      if (openWo > 0) {
        badges.maintenance = { label: String(openWo), tone: 'warn' };
      }
    }
    return badges;
  }, [
    notifCount,
    app.hydrated.maintenance,
    app.catalog.maintenance,
  ]);

  const mapGroupOptions = useMemo(() => {
    const groups = Array.from(
      new Set(app.vehicles.map((v) => v.group).filter((g) => g && g !== '—')),
    ).sort();
    return ['all', ...groups];
  }, [app.vehicles]);

  const mapList = useMemo(() => {
    const fq = (app.mapQuery || '').toLowerCase().trim();
    const stf = app.mapStatus || 'all';
    const group = app.mapGroup || 'all';
    const time = app.mapTimeWindow || 'all';
    const now = Date.now();
    return app.vehicles.filter((v) => {
      if (stf !== 'all' && v.status !== stf) return false;
      if (group !== 'all' && v.group !== group) return false;
      if (time === '15m') {
        if (!v.recordedAt) return false;
        const t = Date.parse(v.recordedAt);
        if (Number.isNaN(t) || now - t > 15 * 60 * 1000) return false;
      }
      if (
        fq &&
        !`${v.plate} ${v.driver} ${v.device} ${v.city} ${v.model}`
          .toLowerCase()
          .includes(fq)
      ) {
        return false;
      }
      return true;
    });
  }, [
    app.vehicles,
    app.mapQuery,
    app.mapStatus,
    app.mapGroup,
    app.mapTimeWindow,
    app.tick,
  ]);

  const pagedListModel = useMemo(() => {
    if (!listModel) return null;
    if (app.view === 'vehicles') {
      return {
        ...listModel,
        rows: listModel.rows,
        count: app.listTotal || listModel.count,
      };
    }
    const total = listModel.rows.length;
    const start = (app.listPage - 1) * app.listPageSize;
    const rows = listModel.rows.slice(start, start + app.listPageSize);
    return {
      ...listModel,
      rows,
      count: total,
    };
  }, [listModel, app.view, app.listPage, app.listPageSize, app.listTotal]);

  const userRoles = app.apiUser?.roles;
  const allowWrite = canWrite(userRoles);
  const allowAdmin = canAdmin(userRoles);
  const adminListViews = new Set(['users', 'apikeys', 'flags', 'gdpr', 'sso', 'audit']);
  const listPrimaryLabel = (() => {
    if (!pagedListModel?.primaryLabel) return null;
    if (adminListViews.has(app.view)) return allowAdmin ? pagedListModel.primaryLabel : null;
    return allowWrite ? pagedListModel.primaryLabel : null;
  })();

  const listPagerTotal =
    app.view === 'vehicles'
      ? app.listTotal || pagedListModel?.count || 0
      : pagedListModel?.count || 0;

  const mapChips = useMemo(() => {
    const counts: Record<string, number> = { all: app.vehicles.length };
    for (const k of ['moving', 'idling', 'parked', 'offline', 'maintenance', 'critical']) {
      counts[k] = app.vehicles.filter((v) => v.status === k).length;
    }
    return (
      [
        { key: 'all', label: 'All' },
        { key: 'moving', label: 'Moving' },
        { key: 'idling', label: 'Idling' },
        { key: 'parked', label: 'Parked' },
        { key: 'offline', label: 'Offline' },
        { key: 'critical', label: 'Critical' },
      ] as const
    ).map((c) => ({
      id: c.key,
      label: c.label,
      count: counts[c.key] || 0,
      active: app.mapStatus === c.key,
      status: c.key as Vehicle['status'] | 'all',
      onSelect: () => app.setMapStatus(c.key),
    }));
  }, [app]);

  const legend = [
    { label: 'Moving', color: 'var(--green)' },
    { label: 'Idling', color: 'var(--amber)' },
    { label: 'Parked', color: 'var(--blue)' },
    { label: 'Offline', color: 'var(--muted)' },
    { label: 'Maintenance', color: 'var(--violet)' },
    { label: 'Critical', color: 'var(--red)' },
  ];

  const alertTabs = useMemo(() => {
    const cnt = { active: 0, acknowledged: 0, resolved: 0 };
    app.alertsFull.forEach((a) => {
      cnt[a.status] = (cnt[a.status] || 0) + 1;
    });
    return (
      [
        ['active', 'Active'],
        ['acknowledged', 'Acknowledged'],
        ['resolved', 'Resolved'],
        ['rules', 'Alert rules'],
      ] as const
    ).map(([k, l]) => ({
      id: k,
      label: l,
      count: k === 'rules' ? undefined : cnt[k],
      active: app.alertTab === k,
      onSelect: () => app.setAlertTab(k),
    }));
  }, [app]);

  const alertRows = useMemo(() => {
    const tab = app.alertTab;
    if (tab === 'rules') return [];
    const q = (app.alertQuery || '').toLowerCase().trim();
    let visible = app.alertsFull.filter((a) => a.status === tab);
    if (q) {
      visible = visible.filter((a) =>
        `${a.type} ${a.plate} ${a.driver} ${a.city} ${a.id}`
          .toLowerCase()
          .includes(q),
      );
    }
    return visible.map((a) => ({
      id: a.id,
      sev: a.sev,
      type: a.type,
      plate: a.plate,
      driver: a.driver,
      location: `${a.city} · ${a.location}`,
      time: a.time,
      assigned: a.assigned || 'Unassigned',
      status: a.status,
      selected: app.alertSel.includes(a.id),
      onToggle: (e: MouseEvent) => {
        e.stopPropagation();
        app.toggleAlertSel(a.id);
      },
      onOpen: () => app.openAlert(a),
    }));
  }, [app]);

  const alertIds = alertRows.map((r) => r.id);
  const allSelected =
    alertIds.length > 0 && app.alertSel.length === alertIds.length;

  const drawerMetrics = useMemo(() => {
    const dv = app.drawer;
    if (!dv) return [];
    return [
      { label: 'Speed', value: Math.round(dv.speed), unit: 'km/h', icon: 'gauge' as const },
      {
        label: 'Heading',
        value: dv.status === 'moving' ? compass(dv.heading) : '—',
        unit: '',
        icon: 'navigation' as const,
      },
      {
        label: 'Ignition',
        value: dv.status === 'moving' || dv.status === 'idling' ? 'On' : 'Off',
        unit: '',
        icon: 'power' as const,
      },
      {
        label: 'Fuel',
        value: dv.fuel ? dv.fuel : '—',
        unit: dv.fuel ? '%' : '',
        icon: 'fuel' as const,
      },
      {
        label: 'Odometer',
        value: dv.odo ? dv.odo.toLocaleString('en-US') : '—',
        unit: dv.odo ? 'km' : '',
        icon: 'activity' as const,
      },
      {
        label: 'Updated',
        value: dv.updated || '—',
        unit: '',
        icon: 'clock' as const,
      },
    ];
  }, [app.drawer]);

  const drawerAlerts = useMemo(() => {
    const dv = app.drawer;
    if (!dv) return [];
    return app.alertsFull
      .filter((a) => a.plate === dv.plate)
      .slice(0, 6)
      .map((a) => ({
        sev: a.sev,
        type: a.type,
        plate: a.plate,
        city: a.city,
        driver: a.driver,
        ago: a.time,
      }));
  }, [app.drawer, app.alertsFull]);

  const curNav = useMemo(() => {
    const baseId = (PARENT_VIEW_LOOKUP[app.view] || app.view) as string;
    return (
      NAV_GROUPS.flatMap((g) => g.items).find((it) => it.id === baseId) || {
        label: 'Overview',
        icon: 'layout-dashboard' as const,
      }
    );
  }, [app.view]);

  const entity = useMemo(() => buildEntityModel(app), [app]);
  const trip = useMemo(
    () => (app.view === 'trip' ? buildTripModel(app) : null),
    [app],
  );
  const [otaDevices, setOtaDevices] = useState<
    Array<{
      deviceId: string;
      serial: string;
      state: string;
      message?: string;
      updatedAt?: string;
    }>
  >([]);
  useEffect(() => {
    if (app.view !== 'otaDetail' || !app.apiConnected) {
      setOtaDevices([]);
      return;
    }
    const id = String((app.detail as { id?: string } | null)?.id || '');
    if (!id) {
      setOtaDevices([]);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await api.listCampaignDevices(id);
        if (cancelled) return;
        setOtaDevices(
          (res.items || []).map((d) => ({
            deviceId: String(d.deviceId || ''),
            serial: String(d.serial || ''),
            state: String(d.state || 'pending'),
            message: d.message != null ? String(d.message) : undefined,
            updatedAt: d.updatedAt != null ? String(d.updatedAt) : undefined,
          })),
        );
      } catch {
        if (!cancelled) setOtaDevices([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [app.view, app.apiConnected, app.detail, app.catalog.ota]);
  const ota = useMemo(
    () => (app.view === 'otaDetail' ? buildOtaModel(app, otaDevices) : null),
    [app, otaDevices],
  );

  const toastComing = () =>
    app.pushToast({
      tone: 'info',
      title: 'Coming up',
      msg: 'This menu is part of the full product.',
    });

  const requireApi = () => {
    if (app.apiConnected) return true;
    app.pushToast({
      tone: 'danger',
      title: 'Unavailable',
      msg: 'Not connected to the API.',
    });
    return false;
  };

  const runMutation = async (
    label: string,
    fn: () => Promise<unknown>,
    refresh?: () => Promise<void>,
  ) => {
    if (!requireApi()) return;
    try {
      const result = await fn();
      if (result === null) return;
      if (refresh) await refresh();
      app.pushToast({ tone: 'success', title: label, msg: 'Saved.' });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: `${label} failed`,
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
  };

  const catalogKeyForListView = (view: AppView): CatalogKey[] => {
    switch (view) {
      case 'drivers':
        return ['drivers'];
      case 'assets':
        return ['assets'];
      case 'classes':
        return ['classes'];
      case 'groups':
        return ['groups'];
      case 'copairs':
        return ['coPairs'];
      case 'maintenance':
        return ['maintenance'];
      case 'webhooks':
        return ['webhooks'];
      case 'models':
        return ['deviceModels'];
      case 'firmware':
        return ['firmware'];
      case 'ota':
        return ['ota'];
      case 'users':
        return ['users'];
      case 'apikeys':
        return ['apiKeys'];
      case 'flags':
        return ['flags'];
      case 'gdpr':
        return ['gdpr'];
      default:
        return [];
    }
  };

  const handleListPrimary = async () => {
    if (!requireApi()) return;
    if (adminListViews.has(app.view) ? !allowAdmin : !allowWrite) {
      app.pushToast({
        tone: 'danger',
        title: 'Not allowed',
        msg: 'Your role cannot create or modify this resource.',
      });
      return;
    }
    try {
      const created = await runCreateFlow(app.view, app.apiConnected, app.openForm);
      if (created === null) return;
      if (app.view === 'vehicles') await app.refreshVehicles();
      else if (app.view === 'devices') await app.refreshDevices();
      else {
        const keys = catalogKeyForListView(app.view);
        if (keys.length) await app.refreshCatalog(keys);
      }
      app.pushToast({
        tone: 'success',
        title: listModel?.primaryLabel || 'Created',
        msg: 'Created successfully.',
      });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Create failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
  };

  const handleExport = async (type: string) => {
    if (!requireApi()) return;
    try {
      app.pushToast({
        tone: 'info',
        title: 'Export queued',
        msg: `Building ${type} file…`,
      });
      await api.exportAndDownload(type, 'csv');
      app.pushToast({
        tone: 'success',
        title: 'Export ready',
        msg: `${type} download started.`,
      });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Export failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
  };

  let content: ReactNode = null;

  if (app.view === 'overview') {
    const stats = app.overviewStatCards;
    const useLiveCharts = overviewCharts.loaded && app.apiConnected;
    const recent = useLiveCharts
      ? overviewCharts.recentAlerts
      : app.alertsFull.slice(0, 8).map((a) => ({
          sev: a.sev,
          type: a.type,
          plate: a.plate,
          city: a.city,
          driver: a.driver,
          ago: a.time,
        }));
    const activeFromApi = useLiveCharts
      ? overviewCharts.activeTrips.map((t) => ({
          ...t,
          route: `${t.from} → ${t.to}`,
          onSelect: t.id
            ? () =>
                app.openTrip({
                  id: t.id!,
                  plate: t.plate,
                  driver: t.driver,
                  from: t.from,
                  to: t.to,
                  start: '',
                  dist: t.dist,
                  dur: t.dur,
                  maxSpeed: '—',
                  harsh: 0,
                  status: 'active',
                })
            : undefined,
        }))
      : app.trips
          .filter((t) => t.status === 'active')
          .slice(0, 6)
          .map((t) => ({
            plate: t.plate,
            driver: t.driver,
            from: t.from,
            to: t.to,
            dist: t.dist,
            dur: t.dur,
            route: `${t.from} → ${t.to}`,
            onSelect: () => app.openTrip(t),
          }));
    const statusSegments = useLiveCharts
      ? overviewCharts.statusSegments
      : statusRaw.map((seg) => {
          const key =
            seg.label === 'Moving'
              ? 'moving'
              : seg.label === 'Idling'
                ? 'idling'
                : seg.label === 'Parked'
                  ? 'parked'
                  : seg.label === 'Offline'
                    ? 'offline'
                    : seg.label === 'Maintenance'
                      ? 'maintenance'
                      : seg.label === 'Critical'
                        ? 'critical'
                        : null;
          return {
            ...seg,
            count: key ? app.vehicles.filter((v) => v.status === key).length : 0,
          };
        });
    const dist24 = app.overviewStats?.distanceKm24h ?? 0;
    const trend = useLiveCharts ? overviewCharts.trend : [0];
    const trendSum = trend.reduce((a, b) => a + b, 0);
    content = (
      <OverviewView
        stats={stats}
        trend={trend}
        statusSegments={statusSegments}
        vehicles={app.vehicles}
        activeTrips={activeFromApi}
        recentAlerts={recent}
        subtitle={
          app.apiConnected
            ? `Live from Ostoul API · ${app.apiUserEmail || 'signed in'} · ${app.vehicles.length} vehicles`
            : 'API unavailable — fleet data not loaded'
        }
        mapFooter={
          app.apiConnected
            ? 'Map markers from API positions'
            : 'No position data — connect to the API'
        }
        trendTitle="Distance trend"
        trendCaption="Trip distance · last 14 days"
        trendValue={trendSum > 0 ? trendSum.toFixed(0) : dist24.toFixed(0)}
        trendDelta="km"
        trendAxis={overviewCharts.trendAxis}
        quickActions={
          allowWrite
            ? [
                {
                  label: 'Add vehicle',
                  icon: 'plus',
                  onSelect: () =>
                    void runMutation(
                      'Vehicle created',
                      () => runCreateFlow('vehicles', app.apiConnected, app.openForm),
                      () => app.refreshVehicles(),
                    ),
                },
                {
                  label: 'Create geofence',
                  icon: 'hexagon',
                  onSelect: () => app.navigate('geofences'),
                },
                {
                  label: 'Schedule maintenance',
                  icon: 'wrench',
                  onSelect: () =>
                    void (async () => {
                      if (!requireApi()) return;
                      try {
                        const created = await runCreateFlow(
                          'maintenance',
                          app.apiConnected,
                          app.openForm,
                        );
                        if (created === null) return;
                        await app.refreshCatalog(['maintenance']);
                        app.pushToast({
                          tone: 'success',
                          title: 'Work order created',
                          msg: 'Scheduled successfully.',
                        });
                        app.navigate('maintenance');
                      } catch (e) {
                        app.pushToast({
                          tone: 'danger',
                          title: 'Schedule failed',
                          msg: e instanceof Error ? e.message : 'Request failed',
                        });
                      }
                    })(),
                },
                {
                  label: 'Export report',
                  icon: 'download',
                  onSelect: () => void handleExport('overview'),
                },
              ]
            : [
                {
                  label: 'Export report',
                  icon: 'download',
                  onSelect: () => void handleExport('overview'),
                },
              ]
        }
        onOpenMap={() => app.navigate('map')}
        onOpenTrips={() => app.navigate('trips')}
        onOpenAlerts={() => app.navigate('alerts')}
        onVehicleSelect={(v) => app.openVehicle(v)}
      />
    );
  } else if (app.view === 'map') {
    content = (
      <MapView
        query={app.mapQuery}
        onQueryChange={app.setMapQuery}
        statusChips={mapChips}
        vehicles={mapList.map((v) => ({
          vehicle: v,
          selected: app.selected === v.id,
          onSelect: () => {
            app.setSelected(v.id);
            app.openVehicle(v);
          },
        }))}
        mapCount={mapList.length}
        listOpen={app.listOpen}
        onToggleList={app.toggleListOpen}
        selectedId={app.selected}
        heatmap={app.heatmap}
        follow={app.follow}
        onFit={undefined}
        onToggleHeatmap={app.toggleHeatmap}
        onToggleFollow={app.toggleFollow}
        groupLabel={
          app.mapGroup === 'all' ? 'All groups' : app.mapGroup
        }
        timeLabel={
          app.mapTimeWindow === '15m' ? 'Last 15 min' : 'Any time'
        }
        onGroupFilter={() => {
          const opts = mapGroupOptions;
          const i = opts.indexOf(app.mapGroup);
          const next = opts[(i + 1) % opts.length] ?? 'all';
          app.setMapGroup(next);
        }}
        onTimeFilter={() => app.cycleMapTimeWindow()}
        legend={legend}
      />
    );
  } else if (app.view === 'alerts') {
    content = (
      <AlertsView
        alertView={app.alertView}
        onAlertViewChange={app.setAlertView}
        tabs={alertTabs}
        rows={alertRows}
        rules={app.alertRules.map((r) => ({
          rule: r,
          onToggle: () => app.toggleRule(r.name),
        }))}
        query={app.alertQuery}
        onQueryChange={app.setAlertQuery}
        selectedCount={app.alertSel.length}
        bulkVisible={app.alertSel.length > 0}
        onAckSelected={app.ackSel}
        onResolveSelected={app.resolveSel}
        onClearSelection={() => app.setAlertSel([])}
        onToggleAll={() =>
          app.setAlertSel(allSelected ? [] : alertIds)
        }
        allSelected={allSelected}
        someSelected={app.alertSel.length > 0 && !allSelected}
        onExport={() => void handleExport('alerts')}
        onNewRule={
          allowWrite
            ? () =>
                void runMutation(
                  'Alert rule created',
                  () => runCreateFlow('alert-rule', app.apiConnected, app.openForm),
                  () => app.refreshAlerts(),
                )
            : undefined
        }
        onFilterSeverity={toastComing}
        onFilterType={toastComing}
        empty={app.alertTab !== 'rules' && alertRows.length === 0}
        page={app.listPage}
        pageSize={app.listPageSize}
        total={app.listTotal || alertRows.length}
        onPageChange={app.setListPage}
      />
    );
  } else if (isListView(app.view) && pagedListModel) {
    content = (
      <ListView
        title={pagedListModel.title}
        subtitle={pagedListModel.subtitle}
        primaryLabel={listPrimaryLabel}
        searchPlaceholder={pagedListModel.searchPlaceholder}
        filters={pagedListModel.filters}
        columns={pagedListModel.columns}
        rows={pagedListModel.rows}
        count={pagedListModel.count}
        loading={app.loading}
        listQuery={app.listQuery}
        onListSearch={app.setListQuery}
        onPrimary={() => void handleListPrimary()}
        onExport={() => void handleExport(app.view)}
        onFilter={(label) =>
          app.pushToast({ tone: 'info', title: label, msg: 'Filter menu.' })
        }
        onToast={toastComing}
        page={app.listPage}
        pageSize={app.listPageSize}
        total={listPagerTotal}
        onPageChange={app.setListPage}
      />
    );
  } else if (entity) {
    content = (
      <EntityDetailView
        entityKind={entity.entityKind}
        title={entity.title}
        subtitle={entity.subtitle}
        statusLabel={entity.statusLabel}
        statusColor={entity.statusColor}
        statusBackground={entity.statusBackground}
        backLabel={entity.backLabel}
        onBack={() => app.navigate(entity.parent as AppView)}
        tabs={entity.tabs}
        activeTab={entity.activeTab}
        onTabChange={app.setDetailTab}
        actions={entity.actions}
        metrics={entity.metrics}
        details={entity.details}
        related={entity.related}
        showMap={entity.showMap}
        address={entity.address}
        mapMarker={entity.mapMarker}
        recordTitle={entity.recordTitle}
        recordColumns={entity.recordColumns}
        recordRows={entity.recordRows}
        recordEmpty={
          entity.recordEmpty ? (
            <div style={{ padding: '44px 20px', textAlign: 'center', fontSize: 13, color: 'var(--text-2)' }}>
              Nothing to show here yet.
            </div>
          ) : undefined
        }
        onMore={toastComing}
      />
    );
  } else if (trip) {
    content = (
      <TripDetailView
        {...trip}
        onBack={() => app.navigate('trips')}
        onExport={() => void handleExport('trips')}
        onTogglePlay={app.togglePlay}
        onSeek={app.seek}
        onCycleSpeed={app.cyclePlaySpeed}
        onMore={toastComing}
      />
    );
  } else if (ota) {
    content = (
      <OtaDetailView
        {...ota}
        onBack={() => app.navigate('ota')}
        onRetryFailed={() =>
          void (async () => {
            if (!requireApi() || !ota.campaignId) return;
            try {
              await api.retryFailedCampaign(ota.campaignId);
              await app.refreshCatalog(['ota']);
              app.pushToast({
                tone: 'success',
                title: 'Retrying failures',
                msg: `${ota.failedCount} device(s) re-queued.`,
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Retry failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })()
        }
      />
    );
  } else if (app.view === 'compliance') {
    content = (
      <ComplianceView
        tab={complianceTab}
        onTabChange={setComplianceTab}
        docs={app.catalog.complianceDocs}
        crossings={app.catalog.iftaCrossings}
        query={app.listQuery}
        onQueryChange={app.setListQuery}
        onToast={(msg) => {
          if (msg === 'Upload document') {
            void runMutation(
              'Document uploaded',
              () => runCreateFlow('compliance', app.apiConnected, app.openForm),
              () => app.refreshCatalog(['complianceDocs']),
            );
            return;
          }
          app.pushToast({
            tone: 'info',
            title: 'Compliance',
            msg: msg || 'Action is not available yet.',
          });
        }}
        onPrimary={
          allowWrite
            ? () =>
                void runMutation(
                  'Document uploaded',
                  () => runCreateFlow('compliance', app.apiConnected, app.openForm),
                  () => app.refreshCatalog(['complianceDocs']),
                )
            : undefined
        }
      />
    );
  } else if (app.view === 'sites') {
    content = (
      <SitesView
        sites={app.catalog.sites}
        selectedId={siteSel}
        onSelect={setSiteSel}
        query={app.listQuery}
        onQueryChange={app.setListQuery}
        onCreate={
          allowWrite
            ? () =>
                void runMutation(
                  'Site created',
                  () => runCreateFlow('sites', app.apiConnected, app.openForm),
                  () => app.refreshCatalog(['sites']),
                )
            : undefined
        }
      />
    );
  } else if (app.view === 'geofences') {
    content = (
      <GeofencesView
        geofences={geofenceItems}
        selectedId={geoSel}
        onSelect={(id) => {
          setGeoSel(id);
          setGeoCreating(false);
          setGeoDirty(false);
          setGeoTool(null);
          setGeoDraft(null);
        }}
        creating={geoCreating}
        activeTool={geoTool}
        onToolChange={(tool) => {
          setGeoTool(tool);
          if (!tool && !geoCreating) {
            setGeoDirty(false);
            setGeoDraft(null);
          }
        }}
        draft={geoDraft}
        onDraftChange={(d) => {
          setGeoDraft(d);
          setGeoDirty(Boolean(d && d.points.length > 0));
        }}
        query={app.listQuery}
        onQueryChange={app.setListQuery}
        dirty={geoDirty}
        onUndo={() => {
          if (geoDraft && geoDraft.points.length > 0) {
            const points = geoDraft.points.slice(0, -1);
            if (points.length === 0) {
              setGeoDraft({
                ...geoDraft,
                points: [],
                radiusM: geoDraft.shape === 'circle' ? undefined : geoDraft.radiusM,
              });
              setGeoDirty(false);
            } else {
              const next: LocationMapDraft = { ...geoDraft, points };
              if (next.shape === 'circle' && points.length === 1) {
                next.radiusM = next.radiusM ?? 500;
              }
              setGeoDraft(next);
              setGeoDirty(true);
            }
            return;
          }
          setGeoDirty(false);
          setGeoTool(null);
          setGeoDraft(null);
          setGeoCreating(false);
          app.pushToast({ tone: 'info', title: 'Undo', msg: 'Draft discarded.' });
        }}
        onCancel={() => {
          setGeoDirty(false);
          setGeoTool(null);
          setGeoDraft(null);
          setGeoCreating(false);
        }}
        onPrimary={
          allowWrite
            ? () => {
                setGeoCreating(true);
                setGeoDirty(false);
                setGeoTool('circle');
                setGeoDraft({ shape: 'circle', points: [] });
                app.pushToast({
                  tone: 'info',
                  title: 'Place on map',
                  msg: 'Click to set the center, click again for radius (or switch to Polygon). Then Save & name.',
                });
              }
            : undefined
        }
        onDelete={
          allowWrite
            ? (id) => {
          const g = geofenceItems.find((x) => x.id === id);
          if (!g) return;
          if (!window.confirm(`Delete geofence “${g.name}”? This cannot be undone.`)) {
            return;
          }
          void (async () => {
            if (!requireApi()) return;
            try {
              await api.deleteGeofence(id);
              await app.refreshGeofences();
              if (geoSel === id) setGeoSel(null);
              app.pushToast({
                tone: 'success',
                title: 'Geofence deleted',
                msg: g.name,
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Delete failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }
            : undefined
        }
        onSave={() => {
          void (async () => {
            if (!requireApi()) return;
            if (!geoDraft) return;
            try {
              if (geoCreating) {
                if (geoDraft.shape === 'polygon' && geoDraft.points.length < 3) {
                  app.pushToast({
                    tone: 'danger',
                    title: 'Save failed',
                    msg: 'Polygon needs at least 3 points.',
                  });
                  return;
                }
                if (
                  geoDraft.shape === 'circle' &&
                  (!geoDraft.points[0] || !(geoDraft.radiusM && geoDraft.radiusM > 0))
                ) {
                  app.pushToast({
                    tone: 'danger',
                    title: 'Save failed',
                    msg: 'Circle needs a center and radius on the map.',
                  });
                  return;
                }
                const shapeHint =
                  geoDraft.shape === 'circle'
                    ? `Circle · ${Math.round(geoDraft.radiusM ?? 0)} m radius`
                    : `Polygon · ${geoDraft.points.length} vertices`;
                const body = await app.openForm(
                  editFormSpecs.geofenceDetails({
                    shape: geoDraft.shape,
                    hint: `${shapeHint}. Geometry is taken from the map.`,
                  }),
                );
                if (!body) return;
                const name = String(body.name || '').trim();
                if (!name) {
                  app.pushToast({
                    tone: 'danger',
                    title: 'Save failed',
                    msg: 'Name is required.',
                  });
                  return;
                }
                if (geoDraft.shape === 'polygon') {
                  const ring = geoDraft.points;
                  const center = ring[0]!;
                  await api.createGeofence({
                    name,
                    shape: 'polygon',
                    ring,
                    centerLat: center.lat,
                    centerLng: center.lng,
                  });
                } else {
                  const center = geoDraft.points[0]!;
                  await api.createGeofence({
                    name,
                    shape: 'circle',
                    centerLat: center.lat,
                    centerLng: center.lng,
                    radiusM: geoDraft.radiusM,
                  });
                }
                await app.refreshGeofences();
                setGeoDirty(false);
                setGeoTool(null);
                setGeoDraft(null);
                setGeoCreating(false);
                app.pushToast({
                  tone: 'success',
                  title: 'Geofence created',
                  msg: name,
                });
                return;
              }

              const selected = geoSel
                ? geofenceItems.find((g) => g.id === geoSel)
                : null;
              if (!selected) {
                app.pushToast({
                  tone: 'danger',
                  title: 'Save failed',
                  msg: 'Select a geofence to update, or click New geofence.',
                });
                return;
              }
              if (geoDraft.shape === 'polygon') {
                if (geoDraft.points.length < 3) {
                  app.pushToast({
                    tone: 'danger',
                    title: 'Save failed',
                    msg: 'Polygon needs at least 3 points.',
                  });
                  return;
                }
                const ring = geoDraft.points;
                const center = ring[0]!;
                await api.updateGeofence(selected.id, {
                  shape: 'polygon',
                  ring,
                  centerLat: center.lat,
                  centerLng: center.lng,
                });
              } else {
                const center = geoDraft.points[0];
                if (!center || !(geoDraft.radiusM && geoDraft.radiusM > 0)) {
                  app.pushToast({
                    tone: 'danger',
                    title: 'Save failed',
                    msg: 'Circle needs a center and radius.',
                  });
                  return;
                }
                await api.updateGeofence(selected.id, {
                  shape: 'circle',
                  centerLat: center.lat,
                  centerLng: center.lng,
                  radiusM: geoDraft.radiusM,
                });
              }
              await app.refreshGeofences();
              setGeoDirty(false);
              setGeoTool(null);
              setGeoDraft(null);
              app.pushToast({
                tone: 'success',
                title: 'Geofence updated',
                msg: selected.name,
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Save failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }}
        onToggleActive={(id, active) => {
          if (!app.apiConnected) {
            app.pushToast({
              tone: 'danger',
              title: 'Update failed',
              msg: 'Not connected to the API.',
            });
            return;
          }
          app.setGeofences((prev) =>
            prev.map((g) => (g.id === id ? { ...g, active } : g)),
          );
          void api.setGeofenceActive(id, active).then(
            () =>
              app.pushToast({
                tone: 'success',
                title: active ? 'Activated' : 'Paused',
                msg: id,
              }),
            (err: unknown) => {
              app.setGeofences((prev) =>
                prev.map((g) => (g.id === id ? { ...g, active: !active } : g)),
              );
              app.pushToast({
                tone: 'danger',
                title: 'Update failed',
                msg: err instanceof Error ? err.message : 'Could not change geofence state.',
              });
            },
          );
        }}
      />
    );
  } else if (app.view === 'sso') {
    content = (
      <SsoView
        connections={app.catalog.sso}
        onAddConnection={() =>
          void runMutation(
            'SSO connection created',
            () => runCreateFlow('sso', app.apiConnected, app.openForm),
            () => app.refreshCatalog(['sso']),
          )
        }
        onTestConnection={(id) =>
          void (async () => {
            if (!requireApi()) return;
            try {
              await api.testSsoConnection(id);
              app.pushToast({
                tone: 'success',
                title: 'Test OK (stub)',
                msg: `${id} — no IdP call was made.`,
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Test failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })()
        }
        onSync={(id) =>
          void (async () => {
            if (!requireApi()) return;
            try {
              await api.syncSsoConnection(id);
              await app.refreshCatalog(['sso']);
              app.pushToast({
                tone: 'success',
                title: 'Sync recorded (stub)',
                msg: `${id} — directory was not synced.`,
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Sync failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })()
        }
        onToast={(msg) => {
          if (msg === 'New SSO connection wizard') return;
          app.pushToast({
            tone: 'info',
            title: 'SSO',
            msg: msg || 'Action is not available yet.',
          });
        }}
      />
    );
  } else if (!BUILT_VIEWS.includes(app.view)) {
    content = (
      <PlaceholderView
        title={curNav.label}
        icon={curNav.icon}
        onBackToOverview={() => app.navigate('overview')}
        onOpenMap={() => app.navigate('map')}
      />
    );
  }

  const alertTimeline = app.alertDrawer
    ? buildAlertTimeline(app.alertDrawer)
    : [];

  return (
    <AppShell
      sidebar={
        <Sidebar
          activeView={PARENT_VIEW_LOOKUP[app.view] || app.view}
          onNavigate={(view) => app.navigate(view as AppView)}
          onOrgClick={toastComing}
          onSettingsClick={toastComing}
          badges={navBadges}
          userName={
            app.apiUser?.name ||
            app.apiUserEmail?.split('@')[0] ||
            'Signed in'
          }
          userRole={app.apiUser?.roles?.[0] || '—'}
          userRoles={app.apiUser?.roles}
          userInitials={userInitials(app.apiUser)}
        />
      }
      topbar={
        <Topbar
          breadcrumbs={breadcrumbs}
          density={app.density}
          theme={app.theme}
          onOpenCommandPalette={app.openCmdk}
          onToggleDensity={app.toggleDensity}
          onToggleTheme={app.toggleTheme}
          onNotifications={() => {
            setNotifOpen((o) => !o);
            if (!notifOpen) void refreshNotifications();
          }}
          onHelp={toastComing}
          onAvatarClick={() => void app.logout()}
          notificationCount={unreadNotifs}
          notificationPanel={
            <NotificationPanel
              open={notifOpen}
              items={notifItems}
              loading={notifLoading}
              onClose={() => setNotifOpen(false)}
              onMarkRead={(id) => {
                void (async () => {
                  try {
                    await api.markNotificationRead(id);
                    await refreshNotifications();
                  } catch {
                    /* ignore */
                  }
                })();
              }}
              onMarkAllRead={() => {
                void (async () => {
                  try {
                    await api.markAllNotificationsRead();
                    await refreshNotifications();
                  } catch {
                    /* ignore */
                  }
                })();
              }}
            />
          }
          connected={app.apiConnected}
          avatarInitials={userInitials(app.apiUser)}
        />
      }
      overlays={
        <>
          <CommandPalette
            open={app.cmdk}
            query={app.cmdkQuery}
            onQueryChange={app.setCmdkQuery}
            results={cmdkResults}
            onClose={app.closeCmdk}
          />
          <VehicleDrawer
            vehicle={app.drawer}
            metrics={drawerMetrics}
            alerts={drawerAlerts}
            onClose={app.closeDrawer}
            onFollow={() =>
              app.pushToast({
                tone: 'success',
                title: `Following ${app.drawer?.plate ?? ''}`,
                msg: 'Map will keep this vehicle centered.',
              })
            }
            onOpenDetail={() => {
              if (app.drawer) app.openVehicleDetail(app.drawer);
            }}
          />
          <AlertDrawer
            alert={app.alertDrawer}
            timeline={alertTimeline}
            onClose={app.closeAlertDrawer}
            onAcknowledge={app.ackOne}
            onResolve={app.resolveOne}
            onAssign={app.assignOne}
          />
          <ToastStack toasts={app.toasts} />
        </>
      }
    >
      {content}
    </AppShell>
  );
}

const PARENT_VIEW_LOOKUP: Partial<Record<AppView, AppView>> = {
  trip: 'trips',
  vehicle: 'vehicles',
  device: 'devices',
  driver: 'drivers',
  otaDetail: 'ota',
};

export default function App() {
  return (
    <OstoulProvider>
      <AppContent />
    </OstoulProvider>
  );
}
