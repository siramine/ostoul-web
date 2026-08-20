import type { AppView } from '../data/types';
import { BUILT_VIEWS } from '../lib/meta';
import type { AlertTab } from './state';

export interface RouteState {
  view: AppView;
  detailId?: string;
  vehicleId?: string;
  alertId?: string;
  alertTab?: AlertTab;
}

const ALERT_TABS = new Set<string>([
  'active',
  'acknowledged',
  'resolved',
  'rules',
]);

const DETAIL_VIEWS = new Set<AppView>([
  'trip',
  'vehicle',
  'device',
  'driver',
  'asset',
  'otaDetail',
  'job',
  'jobEditor',
  'jobTemplateEditor',
]);

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '') || '/';
}

function parseSearch(search: string): URLSearchParams {
  const raw = search.startsWith('?') ? search.slice(1) : search;
  return new URLSearchParams(raw);
}

export function parseLocation(pathname: string, search: string): RouteState {
  const path = normalizePath(pathname);
  const params = parseSearch(search);

  const vehicleDeep = path.match(/^\/vehicles\/([^/]+)$/);
  if (vehicleDeep?.[1]) {
    return {
      view: 'vehicle',
      detailId: decodeURIComponent(vehicleDeep[1]),
    };
  }

  const assetDeep = path.match(/^\/assets\/([^/]+)$/);
  if (assetDeep?.[1]) {
    return {
      view: 'asset',
      detailId: decodeURIComponent(assetDeep[1]),
    };
  }

  const tripDeep = path.match(/^\/trips\/([^/]+)$/);
  if (tripDeep?.[1]) {
    return {
      view: 'trip',
      detailId: decodeURIComponent(tripDeep[1]),
    };
  }

  const jobEditDeep = path.match(/^\/jobs\/([^/]+)\/edit$/);
  if (jobEditDeep?.[1]) {
    return {
      view: 'jobEditor',
      detailId: decodeURIComponent(jobEditDeep[1]),
    };
  }

  if (path === '/jobs/new') {
    return { view: 'jobEditor' };
  }

  const templateEditDeep = path.match(/^\/jobTemplates\/([^/]+)\/edit$/);
  if (templateEditDeep?.[1]) {
    return {
      view: 'jobTemplateEditor',
      detailId: decodeURIComponent(templateEditDeep[1]),
    };
  }

  if (path === '/jobTemplates/new') {
    return { view: 'jobTemplateEditor' };
  }

  const jobDeep = path.match(/^\/jobs\/([^/]+)$/);
  if (jobDeep?.[1]) {
    return {
      view: 'job',
      detailId: decodeURIComponent(jobDeep[1]),
    };
  }

  const installDeep = path.match(/^\/install\/([^/]+)$/);
  if (installDeep?.[1]) {
    return {
      view: 'install',
      detailId: decodeURIComponent(installDeep[1]),
    };
  }

  if (path === '/' || path === '/overview') {
    return { view: 'overview' };
  }

  if (path === '/map') {
    const vehicleId = params.get('vehicle') || undefined;
    return { view: 'map', vehicleId: vehicleId || undefined };
  }

  if (path === '/alerts') {
    const alertId = params.get('alert') || undefined;
    const tabRaw = params.get('tab');
    const alertTab =
      tabRaw && ALERT_TABS.has(tabRaw) ? (tabRaw as AlertTab) : undefined;
    return {
      view: 'alerts',
      alertId: alertId || undefined,
      alertTab,
    };
  }

  if (path === '/vehicles') return { view: 'vehicles' };
  if (path === '/assets') return { view: 'assets' };
  if (path === '/trips') return { view: 'trips' };
  if (path === '/jobs') return { view: 'jobs' };

  const seg = path.slice(1).split('/')[0];
  if (seg && BUILT_VIEWS.includes(seg as AppView) && !DETAIL_VIEWS.has(seg as AppView)) {
    return { view: seg as AppView };
  }

  return { view: 'overview' };
}

export function buildPath(state: RouteState): string {
  const { view, detailId, vehicleId, alertId, alertTab } = state;

  if (view === 'vehicle' && detailId) {
    return `/vehicles/${encodeURIComponent(detailId)}`;
  }
  if (view === 'asset' && detailId) {
    return `/assets/${encodeURIComponent(detailId)}`;
  }
  if (view === 'trip' && detailId) {
    return `/trips/${encodeURIComponent(detailId)}`;
  }
  if (view === 'job' && detailId) {
    return `/jobs/${encodeURIComponent(detailId)}`;
  }
  if (view === 'jobEditor') {
    if (detailId) return `/jobs/${encodeURIComponent(detailId)}/edit`;
    return '/jobs/new';
  }
  if (view === 'jobTemplateEditor') {
    if (detailId) return `/jobTemplates/${encodeURIComponent(detailId)}/edit`;
    return '/jobTemplates/new';
  }
  if (view === 'install' && detailId) {
    return `/install/${encodeURIComponent(detailId)}`;
  }
  if (view === 'overview') {
    return '/';
  }
  if (view === 'map') {
    const q = new URLSearchParams();
    if (vehicleId) q.set('vehicle', vehicleId);
    const qs = q.toString();
    return qs ? `/map?${qs}` : '/map';
  }
  if (view === 'alerts') {
    const q = new URLSearchParams();
    if (alertTab) q.set('tab', alertTab);
    if (alertId) q.set('alert', alertId);
    const qs = q.toString();
    return qs ? `/alerts?${qs}` : '/alerts';
  }
  if (view === 'vehicles') return '/vehicles';
  if (view === 'assets') return '/assets';
  if (view === 'trips') return '/trips';
  if (view === 'jobs') return '/jobs';

  return `/${view}`;
}

function currentUrl(): string {
  return `${window.location.pathname}${window.location.search}`;
}

export function pushRoute(state: RouteState): void {
  const path = buildPath(state);
  if (path !== currentUrl()) {
    window.history.pushState(null, '', path);
  }
}

export function replaceRoute(state: RouteState): void {
  const path = buildPath(state);
  if (path !== currentUrl()) {
    window.history.replaceState(null, '', path);
  }
}

/** Derive shareable route fields from live app state. */
export function routeFromState(input: {
  view: AppView;
  detail?: Record<string, unknown> | null;
  drawer?: { id: string } | null;
  selected?: string | null;
  alertDrawer?: { id: string } | null;
  alertTab?: AlertTab;
}): RouteState {
  const detailId =
    input.detail && typeof input.detail.id === 'string'
      ? input.detail.id
      : undefined;
  const vehicleId =
    input.drawer?.id ??
    (input.view === 'map' ? input.selected || undefined : undefined);
  return {
    view: input.view,
    detailId:
      input.view === 'vehicle' ||
      input.view === 'asset' ||
      input.view === 'trip' ||
      input.view === 'job' ||
      input.view === 'jobEditor' ||
      input.view === 'jobTemplateEditor' ||
      input.view === 'install'
        ? detailId
        : undefined,
    vehicleId,
    alertId: input.alertDrawer?.id,
    alertTab: input.view === 'alerts' ? input.alertTab : undefined,
  };
}
