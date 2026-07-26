import { useMemo, useState, type MouseEvent, type ReactNode } from 'react';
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
  ToastStack,
  VehicleDrawer,
} from './components/overlays';
import {
  activeTripsRaw,
  alerts as recentAlertsSeed,
  cities,
  statsRaw,
  statusRaw,
  trend,
} from './data/fleet';
import {
  complianceDocs,
  geofences as geofencesSeed,
  iftaCrossings,
  sites,
  ssoConnections,
} from './data/domains';
import { NAV_GROUPS } from './data/nav';
import type { AppView, Vehicle } from './data/types';
import { BUILT_VIEWS, compass } from './lib/meta';
import {
  AlertsView,
  ComplianceView,
  EntityDetailView,
  GeofencesView,
  ListView,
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

function AppContent() {
  const app = useOstoul();
  const [complianceTab, setComplianceTab] = useState<ComplianceTab>('ifta');
  const [siteSel, setSiteSel] = useState<string | null>(sites[0]?.id ?? null);
  const [geoSel, setGeoSel] = useState<string | null>(geofencesSeed[0]?.id ?? null);
  const [geoTool, setGeoTool] = useState<GeofenceDrawTool>(null);
  const [geoDirty, setGeoDirty] = useState(false);
  const [geoItems, setGeoItems] = useState(geofencesSeed);

  const breadcrumbs = useMemo(() => buildBreadcrumbs(app), [app]);
  const cmdkResults = useMemo(() => buildCmdkResults(app), [app]);
  const listModel = useMemo(
    () => buildListModel(app, app.vehicles),
    [app],
  );

  const notifCount = app.alertsFull.filter((a) => a.status === 'active').length;

  const mapList = useMemo(() => {
    const fq = (app.mapQuery || '').toLowerCase().trim();
    const stf = app.mapStatus || 'all';
    return app.vehicles.filter(
      (v) =>
        (stf === 'all' || v.status === stf) &&
        (!fq ||
          `${v.plate} ${v.driver} ${v.device} ${v.city} ${v.model}`
            .toLowerCase()
            .includes(fq)),
    );
  }, [app.vehicles, app.mapQuery, app.mapStatus, app.tick]);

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
      { label: 'Fuel', value: dv.fuel, unit: '%', icon: 'fuel' as const },
      {
        label: 'Odometer',
        value: dv.odo.toLocaleString('en-US'),
        unit: 'km',
        icon: 'activity' as const,
      },
      { label: 'Runtime', value: '6.4', unit: 'h today', icon: 'clock' as const },
    ];
  }, [app.drawer]);

  const drawerAlerts = useMemo(() => {
    const dv = app.drawer;
    if (!dv) return [];
    return recentAlertsSeed.filter((a) => a.plate === dv.plate);
  }, [app.drawer]);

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
  const ota = useMemo(
    () => (app.view === 'otaDetail' ? buildOtaModel(app) : null),
    [app],
  );

  const toastComing = () =>
    app.pushToast({
      tone: 'info',
      title: 'Coming up',
      msg: 'This menu is part of the full product.',
    });

  let content: ReactNode = null;

  if (app.view === 'overview') {
    content = (
      <OverviewView
        stats={statsRaw}
        trend={trend}
        statusSegments={statusRaw}
        cities={cities}
        vehicles={app.vehicles}
        activeTrips={activeTripsRaw.map((t) => ({
          ...t,
          route: `${t.from} → ${t.to}`,
          onSelect: () =>
            app.pushToast({
              tone: 'info',
              title: `Trip ${t.plate}`,
              msg: 'Trip detail with route playback.',
            }),
        }))}
        recentAlerts={recentAlertsSeed}
        quickActions={[
          {
            label: 'Add vehicle',
            icon: 'plus',
            onSelect: () =>
              app.pushToast({
                tone: 'success',
                title: 'New vehicle',
                msg: 'Opening the vehicle creation form.',
              }),
          },
          {
            label: 'Create geofence',
            icon: 'hexagon',
            onSelect: () =>
              app.pushToast({
                tone: 'info',
                title: 'Geofence editor',
                msg: 'Draw a polygon or circle on the map.',
              }),
          },
          {
            label: 'Schedule maintenance',
            icon: 'wrench',
            onSelect: () =>
              app.pushToast({
                tone: 'info',
                title: 'Maintenance',
                msg: 'Work order draft created.',
              }),
          },
          {
            label: 'Export report',
            icon: 'download',
            onSelect: () =>
              app.pushToast({
                tone: 'success',
                title: 'Export queued',
                msg: 'Overview report will download shortly.',
              }),
          },
        ]}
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
        cities={cities}
        mapCount={mapList.length}
        listOpen={app.listOpen}
        onToggleList={app.toggleListOpen}
        selectedId={app.selected}
        heatmap={app.heatmap}
        follow={app.follow}
        onFit={() =>
          app.pushToast({
            tone: 'info',
            title: 'Fit to fleet',
            msg: `Zoomed to show all ${app.vehicles.length} vehicles.`,
          })
        }
        onToggleHeatmap={app.toggleHeatmap}
        onToggleFollow={app.toggleFollow}
        onGroupFilter={toastComing}
        onTimeFilter={toastComing}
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
        onExport={() =>
          app.pushToast({ tone: 'success', title: 'Export queued' })
        }
        onNewRule={() =>
          app.pushToast({ tone: 'info', title: 'New rule' })
        }
        onFilterSeverity={toastComing}
        onFilterType={toastComing}
        empty={app.alertTab !== 'rules' && alertRows.length === 0}
      />
    );
  } else if (isListView(app.view) && listModel) {
    content = (
      <ListView
        title={listModel.title}
        subtitle={listModel.subtitle}
        primaryLabel={listModel.primaryLabel}
        searchPlaceholder={listModel.searchPlaceholder}
        filters={listModel.filters}
        columns={listModel.columns}
        rows={listModel.rows}
        count={listModel.count}
        loading={app.loading}
        listQuery={app.listQuery}
        onListSearch={app.setListQuery}
        onPrimary={() =>
          listModel.primaryLabel &&
          app.pushToast({
            tone: 'success',
            title: listModel.primaryLabel,
            msg: `Opening the ${listModel.primaryLabel.toLowerCase()} flow.`,
          })
        }
        onExport={() =>
          app.pushToast({
            tone: 'success',
            title: 'Export queued',
            msg: `${listModel.title} export will download shortly.`,
          })
        }
        onFilter={(label) =>
          app.pushToast({ tone: 'info', title: label, msg: 'Filter menu.' })
        }
        onToast={toastComing}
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
        onExport={() =>
          app.pushToast({
            tone: 'success',
            title: 'Export queued',
            msg: `${trip.tripId} report will download shortly.`,
          })
        }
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
          app.pushToast({
            tone: 'info',
            title: 'Retrying failures',
            msg: `${ota.failedCount} device(s) re-queued.`,
          })
        }
      />
    );
  } else if (app.view === 'compliance') {
    content = (
      <ComplianceView
        tab={complianceTab}
        onTabChange={setComplianceTab}
        docs={complianceDocs}
        crossings={iftaCrossings}
        query={app.listQuery}
        onQueryChange={app.setListQuery}
        onToast={(msg) =>
          app.pushToast({
            tone: 'info',
            title: msg || 'Compliance',
            msg: '',
          })
        }
      />
    );
  } else if (app.view === 'sites') {
    content = (
      <SitesView
        sites={sites}
        selectedId={siteSel}
        onSelect={setSiteSel}
        query={app.listQuery}
        onQueryChange={app.setListQuery}
        onCreate={() =>
          app.pushToast({
            tone: 'success',
            title: 'Add site',
            msg: 'Opening site creation form.',
          })
        }
      />
    );
  } else if (app.view === 'geofences') {
    content = (
      <GeofencesView
        geofences={geoItems}
        selectedId={geoSel}
        onSelect={setGeoSel}
        activeTool={geoTool}
        onToolChange={(tool) => {
          setGeoTool(tool);
          if (tool) setGeoDirty(true);
        }}
        query={app.listQuery}
        onQueryChange={app.setListQuery}
        dirty={geoDirty}
        onUndo={() => {
          setGeoDirty(false);
          setGeoTool(null);
          app.pushToast({ tone: 'info', title: 'Undo', msg: 'Draft discarded.' });
        }}
        onCancel={() => {
          setGeoDirty(false);
          setGeoTool(null);
        }}
        onSave={() => {
          setGeoDirty(false);
          setGeoTool(null);
          app.pushToast({
            tone: 'success',
            title: 'Geofence saved',
            msg: 'Zone rules updated.',
          });
        }}
        onToggleActive={(id, active) => {
          setGeoItems((prev) =>
            prev.map((g) => (g.id === id ? { ...g, active } : g)),
          );
          app.pushToast({
            tone: 'success',
            title: active ? 'Activated' : 'Paused',
            msg: id,
          });
        }}
      />
    );
  } else if (app.view === 'sso') {
    content = (
      <SsoView
        connections={ssoConnections}
        onAddConnection={() =>
          app.pushToast({
            tone: 'success',
            title: 'Add connection',
            msg: 'OIDC / SAML wizard opening.',
          })
        }
        onTestConnection={(id) =>
          app.pushToast({
            tone: 'info',
            title: 'Testing connection',
            msg: id,
          })
        }
        onSync={(id) =>
          app.pushToast({
            tone: 'success',
            title: 'Sync started',
            msg: id,
          })
        }
        onToast={(msg) =>
          app.pushToast({
            tone: 'info',
            title: msg || 'SSO',
            msg: '',
          })
        }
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
          onNotifications={() =>
            app.pushToast({
              tone: 'info',
              title: 'Notification center',
              msg: `${notifCount} unread · 2 critical alerts`,
            })
          }
          onHelp={toastComing}
          onAvatarClick={toastComing}
          notificationCount={notifCount}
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
