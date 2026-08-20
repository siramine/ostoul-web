import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  Alert,
  AppView,
  Device,
  Driver,
  OtaCampaign,
  ThemeMode,
  Toast,
  ToastTone,
  Trip,
  Vehicle,
} from '../data/types';
import type { Asset, Geofence } from '../data/domains';
import { mapAssetFromApi } from './entityLinks';
import { api, ApiError, clearSession, emptyNotificationPrefs, emptyNotifyProviders, getStoredEmail, getTenantId, getToken, getRefreshToken, loginWithCredentials, completeMfaChallenge, completeMfaEnrollment, loginWithSsoCallback, onUnauthorized, restoreSession, setSession, signupWithCredentials } from '../lib/api/client';
import type { ApiPosition, ApiTripRoute, AuthUser, NotificationPrefs, NotifyProviders } from '../lib/api/client';
import { takeReturnRoute } from '../lib/auth/returnUrl';
import { defaultLandingView } from '../lib/rbac';
import { AppDialog } from '../components/overlays/AppDialog';
import type {
  ConfirmDialogOptions,
  PromptDialogOptions,
  ShareDialogOptions,
} from '../components/overlays/AppDialog';
import { FormModal } from '../components/overlays/FormModal';
import { localizeToastMsg, localizeToastTitle } from '../i18n/toast';
import {
  localizeDialogLabel,
  localizeDialogMessage,
  localizeDialogTitle,
} from '../i18n/dialog';
import type { FormSpec, FormValues } from '../lib/forms/types';
import { formString } from '../lib/forms/types';
import { editFormSpecs } from '../lib/forms/specs';
import { subscribePositions } from '../lib/api/positionsStream';
import { subscribeAlerts } from '../lib/api/alertsStream';
import { subscribeFleetSocket } from '../lib/api/fleetSocket';
import {
  applyPositionsBatch,
  bootstrapCoreFromApi,
  fleetLabel,
  loadAlertsFromApi,
  loadAlertRulesFromApi,
  loadDevicesFromApi,
  loadFleetNames,
  loadGeofencesFromApi,
  loadTripsFromApi,
  mapVehiclesWithFleets,
  platesFromVehicles,
  refreshPositionsOnto,
} from './bootstrapApi';

/** Coalesce rapid SSE/WS position floods into one React commit. */
const POSITION_FLUSH_MS = 200;
import {
  catalogKeysForView,
  emptyCatalog,
  fetchCatalogKey,
  type CatalogKey,
} from './catalogLoaders';
import {
  parseLocation,
  pushRoute,
  replaceRoute,
  routeFromState,
  type RouteState,
} from './routing';
import {
  emptyHydrated,
  initialOstoulState,
  type BillingSnapshot,
  type MapTimeWindow,
  type OstoulState,
} from './state';
import { overviewToStatCards } from '../lib/api/overview';
import { mapAlert, mapDevice, mapTrip, mapVehicle } from '../lib/api/mappers';

function billingSnapshotFromSub(sub: {
  plan: string;
  status: string;
  trialEndsAt?: string;
  trialDaysLeft?: number;
  checkoutAvailable?: boolean;
}): BillingSnapshot {
  return {
    plan: sub.plan,
    status: sub.status,
    trialEndsAt: sub.trialEndsAt,
    trialDaysLeft: sub.trialDaysLeft,
    checkoutAvailable: Boolean(sub.checkoutAvailable),
  };
}

const THEME_KEY = 'ostoul-theme';
const SSE_RETRY_MS = 15_000;

function relativeFromIso(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '—';
  const sec = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.round(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.round(sec / 3600)}h ago`;
  return `${Math.round(sec / 86400)}d ago`;
}

async function fetchTripPlayback(tripId: string, plates: Record<string, string>) {
  const [raw, route, series, events] = await Promise.all([
    api.getTrip(tripId),
    api
      .getTripRoute(tripId, { matched: true })
      .catch((): ApiTripRoute => ({ tripId, points: [] })),
    api.getTripSeries(tripId).catch(() => ({ speed: [] as number[], fuel: [] as number[] })),
    api.listTripEvents(tripId).catch(() => ({ items: [] as Array<{ type: string; at: string; label?: string; lat?: number; lng?: number }> })),
  ]);
  const mapped = mapTrip(raw, plates);
  const matched = Array.isArray(route.matchedGeometry)
    ? route.matchedGeometry.filter(
        (c): c is [number, number] =>
          Array.isArray(c) && c.length >= 2 && Number.isFinite(c[0]) && Number.isFinite(c[1]),
      )
    : [];
  const routePoints =
    matched.length >= 2
      ? matched.map(([lng, lat]) => ({ lat, lng }))
      : (route.points || [])
          .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
          .map((p) => ({ lat: p.lat, lng: p.lng }));
  const tripEvents = (events.items || []).map((e) => ({
    time: relativeFromIso(e.at),
    label: e.label || e.type,
    type: e.type,
    lat: e.lat != null && Number.isFinite(e.lat) ? e.lat : undefined,
    lng: e.lng != null && Number.isFinite(e.lng) ? e.lng : undefined,
  }));
  return {
    ...mapped,
    routePoints: routePoints.length >= 2 ? routePoints : undefined,
    speedSeries: series.speed || [],
    fuelSeries: series.fuel || [],
    tripEvents,
    crumb: mapped.id,
  };
}

function readStoredTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    /* ignore */
  }
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function applyTheme(theme: ThemeMode) {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* ignore */
  }
}

type PushToast = (t: Omit<Toast, 'id'> & { tone: ToastTone }) => void;

export interface OstoulActions {
  navigate: (view: AppView) => void;
  goDetail: (view: AppView, detail: Record<string, unknown>) => void;
  openTrip: (t: Trip) => void;
  openJob: (jobId: string) => void;
  openVehicleDetail: (v: Vehicle) => void;
  openDriver: (d: Driver) => void;
  openDevice: (d: Device) => void;
  openAssetDetail: (a: Asset) => void;
  openOta: (c: OtaCampaign) => void;
  openVehicle: (v: Vehicle) => void;
  openAlert: (a: Alert) => void;
  closeDrawer: () => void;
  closeAlertDrawer: () => void;
  closeCmdk: () => void;
  openCmdk: () => void;
  setCmdkQuery: (q: string) => void;
  toggleDensity: () => void;
  toggleTheme: () => void;
  setDensity: (density: OstoulState['density']) => void;
  setTheme: (theme: ThemeMode) => void;
  setNotificationPrefs: (prefs: OstoulState['notificationPrefs']) => void;
  pushToast: PushToast;
  setListQuery: (q: string) => void;
  setListPage: (page: number) => void;
  setListPageSize: (size: number) => void;
  setListFilter: (id: string, value: string | null) => void;
  clearListFilters: () => void;
  setMapQuery: (q: string) => void;
  setMapStatus: (s: string) => void;
  setMapGroup: (group: string) => void;
  setMapTimeWindow: (w: MapTimeWindow) => void;
  cycleMapTimeWindow: () => void;
  toggleListOpen: () => void;
  toggleHeatmap: () => void;
  toggleFollow: () => void;
  toggleCluster: () => void;
  setFollow: (follow: boolean) => void;
  setSelected: (id: string | null) => void;
  setAlertTab: (tab: OstoulState['alertTab']) => void;
  setAlertQuery: (q: string) => void;
  setAlertSeverity: (sev: OstoulState['alertSeverity']) => void;
  setAlertType: (type: string) => void;
  setAlertAutoRefresh: (on: boolean) => void;
  setAlertView: (v: OstoulState['alertView']) => void;
  toggleAlertSel: (id: string) => void;
  setAlertSel: (ids: string[]) => void;
  ackSel: () => void;
  resolveSel: () => void;
  ackOne: () => void;
  resolveOne: () => void;
  assignOne: () => void;
  toggleRule: (name: string) => void;
  deleteRule: (id: string) => void;
  setDetailTab: (tab: string) => void;
  togglePlay: () => void;
  seek: (v: number) => void;
  cyclePlaySpeed: () => void;
  setVehicles: (updater: (prev: Vehicle[]) => Vehicle[]) => void;
  setGeofences: (updater: (prev: Geofence[]) => Geofence[]) => void;
  bumpTick: () => void;
  refreshCatalog: (keys?: CatalogKey[]) => Promise<void>;
  refreshVehicles: () => Promise<void>;
  refreshDevices: () => Promise<void>;
  refreshGeofences: () => Promise<void>;
  refreshAlerts: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  completeMfaLogin: (mfaToken: string, code: string) => Promise<void>;
  completeMfaEnroll: (mfaToken: string, code: string) => Promise<string[]>;
  finishPendingMfaEnroll: () => Promise<void>;
  signup: (input: {
    orgName: string;
    email: string;
    name: string;
    password: string;
    acceptTerms: boolean;
  }) => Promise<void>;
  completeSsoLogin: (code: string, state: string) => Promise<void>;
  logout: () => Promise<void>;
  switchOrg: (orgId: string) => Promise<void>;
  openForm: (spec: FormSpec) => Promise<FormValues | null>;
  confirm: (
    options: Omit<ConfirmDialogOptions, 'kind'>,
  ) => Promise<boolean>;
  prompt: (
    options: Omit<PromptDialogOptions, 'kind'>,
  ) => Promise<string | null>;
  shareLink: (options: Omit<ShareDialogOptions, 'kind'>) => Promise<void>;
}

export type OstoulContextValue = OstoulState & OstoulActions;

const OstoulContext = createContext<OstoulContextValue | null>(null);

function applyDensity(density: OstoulState['density']) {
  const r = document.documentElement.style;
  const v =
    density === 'calm'
      ? { p: '14px', c: '38px', g: '22px', f: '14px' }
      : { p: '8px', c: '30px', g: '16px', f: '13px' };
  r.setProperty('--pad-y', v.p);
  r.setProperty('--ctl-h', v.c);
  r.setProperty('--sec-gap', v.g);
  r.setProperty('--font', v.f);
}

function syncUrl(s: Pick<OstoulState, 'view' | 'detail' | 'drawer' | 'selected' | 'alertDrawer' | 'alertTab'>, mode: 'push' | 'replace') {
  const route = routeFromState(s);
  if (mode === 'push') pushRoute(route);
  else replaceRoute(route);
}

function alertListStatus(
  tab: OstoulState['alertTab'],
): 'active' | 'acknowledged' | 'resolved' | undefined {
  if (tab === 'active' || tab === 'acknowledged' || tab === 'resolved') return tab;
  return undefined;
}

export function OstoulProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(() => {
    const base = initialOstoulState([], [], []);
    return {
      ...base,
      theme: readStoredTheme(),
      loading: true,
    };
  });
  const playRef = useRef<number | null>(null);
  const loadRef = useRef<number | null>(null);
  const toastTimers = useRef<Map<number, number>>(new Map());
  const vehiclesRef = useRef(state.vehicles);
  vehiclesRef.current = state.vehicles;
  const apiConnectedRef = useRef(state.apiConnected);
  apiConnectedRef.current = state.apiConnected;
  const viewRef = useRef(state.view);
  viewRef.current = state.view;
  const platesRef = useRef(state.plateByVehicle);
  platesRef.current = state.plateByVehicle;
  const hydratedRef = useRef(state.hydrated);
  hydratedRef.current = state.hydrated;
  const listPageRef = useRef(state.listPage);
  listPageRef.current = state.listPage;
  const listPageSizeRef = useRef(state.listPageSize);
  listPageSizeRef.current = state.listPageSize;
  const alertTabRef = useRef(state.alertTab);
  alertTabRef.current = state.alertTab;
  const alertAutoRefreshRef = useRef(state.alertAutoRefresh);
  alertAutoRefreshRef.current = state.alertAutoRefresh;
  const entitlementsRef = useRef(state.entitlements);
  entitlementsRef.current = state.entitlements;
  const sseActiveRef = useRef(false);
  const pendingPositionsRef = useRef<Map<string, ApiPosition>>(new Map());
  const positionFlushTimerRef = useRef<number | null>(null);
  const queuePositionRef = useRef<((pos: ApiPosition) => void) | null>(null);
  const fleetNamesRef = useRef<Record<string, string>>({});
  const skipUrlSyncRef = useRef(false);
  const pendingRouteRef = useRef<RouteState | null>(
    typeof window !== 'undefined'
      ? parseLocation(window.location.pathname, window.location.search)
      : null,
  );
  const stateRouteRef = useRef(state);
  stateRouteRef.current = state;

  const formResolveRef = useRef<((values: FormValues | null) => void) | null>(
    null,
  );
  const [formSpec, setFormSpec] = useState<FormSpec | null>(null);
  type DialogResolve =
    | { kind: 'confirm'; resolve: (ok: boolean) => void }
    | { kind: 'prompt'; resolve: (value: string | null) => void }
    | { kind: 'share'; resolve: () => void };
  const dialogResolveRef = useRef<DialogResolve | null>(null);
  const [dialogOptions, setDialogOptions] = useState<
    ConfirmDialogOptions | PromptDialogOptions | ShareDialogOptions | null
  >(null);

  const closeFormModal = useCallback(() => {
    const resolve = formResolveRef.current;
    formResolveRef.current = null;
    setFormSpec(null);
    resolve?.(null);
  }, []);

  const openForm = useCallback((spec: FormSpec) => {
    return new Promise<FormValues | null>((resolve) => {
      if (formResolveRef.current) {
        formResolveRef.current(null);
      }
      formResolveRef.current = resolve;
      setFormSpec(spec);
    });
  }, []);

  const handleFormSubmit = useCallback((values: FormValues) => {
    const resolve = formResolveRef.current;
    formResolveRef.current = null;
    setFormSpec(null);
    resolve?.(values);
  }, []);

  const dismissDialog = useCallback(() => {
    const pending = dialogResolveRef.current;
    dialogResolveRef.current = null;
    setDialogOptions(null);
    if (!pending) return;
    if (pending.kind === 'confirm') pending.resolve(false);
    else if (pending.kind === 'prompt') pending.resolve(null);
    else pending.resolve();
  }, []);

  const confirm = useCallback((options: Omit<ConfirmDialogOptions, 'kind'>) => {
    return new Promise<boolean>((resolve) => {
      const pending = dialogResolveRef.current;
      if (pending) {
        if (pending.kind === 'confirm') pending.resolve(false);
        else if (pending.kind === 'prompt') pending.resolve(null);
        else pending.resolve();
      }
      dialogResolveRef.current = { kind: 'confirm', resolve };
      const title = localizeDialogTitle(options.title);
      setDialogOptions({
        kind: 'confirm',
        ...options,
        title,
        message: localizeDialogMessage(options.title, options.message),
        confirmLabel: localizeDialogLabel(
          options.title,
          options.confirmLabel,
          'confirm',
        ),
        cancelLabel: localizeDialogLabel(
          options.title,
          options.cancelLabel,
          'cancel',
        ),
      });
    });
  }, []);

  const prompt = useCallback((options: Omit<PromptDialogOptions, 'kind'>) => {
    return new Promise<string | null>((resolve) => {
      const pending = dialogResolveRef.current;
      if (pending) {
        if (pending.kind === 'confirm') pending.resolve(false);
        else if (pending.kind === 'prompt') pending.resolve(null);
        else pending.resolve();
      }
      dialogResolveRef.current = { kind: 'prompt', resolve };
      const title = localizeDialogTitle(options.title);
      setDialogOptions({
        kind: 'prompt',
        ...options,
        title,
        message: options.message
          ? localizeDialogMessage(options.title, options.message)
          : options.message,
        confirmLabel: localizeDialogLabel(
          options.title,
          options.confirmLabel,
          'confirm',
        ),
        cancelLabel: localizeDialogLabel(
          options.title,
          options.cancelLabel,
          'cancel',
        ),
      });
    });
  }, []);

  const shareLink = useCallback(
    (options: Omit<ShareDialogOptions, 'kind'>) => {
      return new Promise<void>((resolve) => {
        const pending = dialogResolveRef.current;
        if (pending) {
          if (pending.kind === 'confirm') pending.resolve(false);
          else if (pending.kind === 'prompt') pending.resolve(null);
          else pending.resolve();
        }
        dialogResolveRef.current = { kind: 'share', resolve };
        setDialogOptions({
          kind: 'share',
          ...options,
          title: localizeDialogTitle(options.title),
          message: options.message
            ? localizeDialogMessage(options.title, options.message)
            : options.message,
        });
      });
    },
    [],
  );

  const handleDialogConfirm = useCallback(() => {
    const pending = dialogResolveRef.current;
    dialogResolveRef.current = null;
    setDialogOptions(null);
    if (pending?.kind === 'confirm') pending.resolve(true);
  }, []);

  const handlePromptSubmit = useCallback((value: string) => {
    const pending = dialogResolveRef.current;
    dialogResolveRef.current = null;
    setDialogOptions(null);
    if (pending?.kind === 'prompt') pending.resolve(value);
  }, []);

  const pushToast = useCallback<PushToast>((toast) => {
    const id = Date.now() + Math.random();
    const localized = {
      ...toast,
      title: localizeToastTitle(toast.title),
      msg: localizeToastMsg(toast.msg),
    };
    setState((s) => ({ ...s, toasts: [...s.toasts, { id, ...localized }] }));
    const timer = window.setTimeout(() => {
      setState((s) => ({ ...s, toasts: s.toasts.filter((x) => x.id !== id) }));
      toastTimers.current.delete(id);
    }, 3200);
    toastTimers.current.set(id, timer);
  }, []);

  const resolvePendingRoute = useCallback(
    (route: RouteState | null, opts?: { vehicles?: Vehicle[]; trips?: Trip[]; alerts?: Alert[] }) => {
      if (!route) return;
      const vehicles = opts?.vehicles ?? vehiclesRef.current;
      const trips = opts?.trips;
      const alerts = opts?.alerts;

      skipUrlSyncRef.current = true;
      setState((s) => {
        let next: OstoulState = {
          ...s,
          view: route.view,
          listPage: 1,
          loading: false,
        };
        if (route.alertTab) next = { ...next, alertTab: route.alertTab };

        if (route.view === 'map' && route.vehicleId) {
          const v = vehicles.find((x) => x.id === route.vehicleId);
          if (v) {
            next = { ...next, selected: v.id, drawer: v };
            pendingRouteRef.current = {
              ...route,
              vehicleId: undefined,
            };
          }
        }

        if (route.view === 'vehicle' && route.detailId) {
          const v = vehicles.find((x) => x.id === route.detailId);
          if (v) {
            next = {
              ...next,
              view: 'vehicle',
              detail: { ...v, crumb: v.plate },
              drawer: null,
            };
            pendingRouteRef.current = null;
          }
        }

        if (route.view === 'asset' && route.detailId) {
          const assets = s.catalog.assets || [];
          const a = assets.find((x) => x.id === route.detailId);
          if (a) {
            next = {
              ...next,
              view: 'asset',
              detail: { ...a, crumb: a.name },
              drawer: null,
            };
            pendingRouteRef.current = null;
          }
        }

        if (route.view === 'trip' && route.detailId) {
          const t = (trips ?? s.trips).find((x) => x.id === route.detailId);
          if (t) {
            next = {
              ...next,
              view: 'trip',
              detail: { ...t, crumb: t.id },
              drawer: null,
            };
            pendingRouteRef.current = null;
            if (apiConnectedRef.current) {
              void fetchTripPlayback(t.id, platesRef.current)
                .then((detail) => {
                  setState((cur) => {
                    if (cur.view !== 'trip') return cur;
                    return { ...cur, detail: { ...cur.detail, ...detail } };
                  });
                })
                .catch(() => {});
            }
          }
        }

        if (route.view === 'job' && route.detailId) {
          next = {
            ...next,
            view: 'job',
            detail: { id: route.detailId, crumb: route.detailId },
            drawer: null,
          };
          pendingRouteRef.current = null;
        }

        if (route.view === 'jobEditor') {
          next = {
            ...next,
            view: 'jobEditor',
            detail: route.detailId
              ? { id: route.detailId, crumb: route.detailId }
              : null,
            drawer: null,
          };
          pendingRouteRef.current = null;
        }

        if (route.view === 'jobTemplateEditor') {
          next = {
            ...next,
            view: 'jobTemplateEditor',
            detail: route.detailId
              ? { id: route.detailId, crumb: route.detailId }
              : null,
            drawer: null,
          };
          pendingRouteRef.current = null;
        }

        if (route.view === 'install' && route.detailId) {
          next = {
            ...next,
            view: 'install',
            detail: { id: route.detailId, crumb: route.detailId },
            drawer: null,
          };
          pendingRouteRef.current = null;
        }

        if (route.view === 'alerts' && route.alertId) {
          const a = (alerts ?? s.alertsFull).find((x) => x.id === route.alertId);
          if (a) {
            next = { ...next, alertDrawer: a };
            pendingRouteRef.current = {
              ...route,
              alertId: undefined,
            };
          }
        }

        if (
          route.view !== 'vehicle' &&
          route.view !== 'trip' &&
          route.view !== 'job' &&
          route.view !== 'install' &&
          !(route.view === 'map' && route.vehicleId) &&
          !(route.view === 'alerts' && route.alertId)
        ) {
          pendingRouteRef.current = null;
        }

        return next;
      });
      queueMicrotask(() => {
        skipUrlSyncRef.current = false;
      });
      // Fetch missing detail entities
      if (route.view === 'vehicle' && route.detailId) {
        const found = vehicles.find((x) => x.id === route.detailId);
        if (!found && apiConnectedRef.current) {
          void api
            .getVehicle(route.detailId)
            .then((raw) => {
              const mapped = mapVehicle(raw, {
                fleetName: fleetLabel(raw.fleetId, fleetNamesRef.current),
                deviceSerial: raw.deviceId || undefined,
              });
              skipUrlSyncRef.current = true;
              setState((s) => ({
                ...s,
                view: 'vehicle',
                detail: { ...mapped, crumb: mapped.plate },
                drawer: null,
                loading: false,
              }));
              pendingRouteRef.current = null;
              queueMicrotask(() => {
                skipUrlSyncRef.current = false;
              });
            })
            .catch(() => {});
        }
      }

      if (route.view === 'asset' && route.detailId) {
        const assets = stateRouteRef.current.catalog?.assets || [];
        const found = assets.find((x) => x.id === route.detailId);
        if (!found && apiConnectedRef.current) {
          void api
            .getAsset(route.detailId)
            .then((raw) => {
              const mapped = mapAssetFromApi(raw);
              skipUrlSyncRef.current = true;
              setState((s) => ({
                ...s,
                view: 'asset',
                detail: { ...mapped, crumb: mapped.name },
                drawer: null,
                loading: false,
              }));
              pendingRouteRef.current = null;
              queueMicrotask(() => {
                skipUrlSyncRef.current = false;
              });
            })
            .catch(() => {});
        }
      }

      if (route.view === 'trip' && route.detailId) {
        const found = (trips ?? stateRouteRef.current.trips).find(
          (x) => x.id === route.detailId,
        );
        if (!found && apiConnectedRef.current) {
          void fetchTripPlayback(route.detailId, platesRef.current)
            .then((detail) => {
              skipUrlSyncRef.current = true;
              setState((s) => ({
                ...s,
                view: 'trip',
                detail,
                drawer: null,
                loading: false,
              }));
              pendingRouteRef.current = null;
              queueMicrotask(() => {
                skipUrlSyncRef.current = false;
              });
            })
            .catch(() => {});
        }
      }

      if (route.view === 'alerts' && route.alertId) {
        const found = (alerts ?? stateRouteRef.current.alertsFull).find(
          (x) => x.id === route.alertId,
        );
        if (!found && apiConnectedRef.current) {
          void api
            .getAlert(route.alertId)
            .then((raw) => {
              const mapped = mapAlert(raw, platesRef.current);
              skipUrlSyncRef.current = true;
              setState((s) => ({
                ...s,
                view: 'alerts',
                alertDrawer: mapped,
                loading: false,
              }));
              pendingRouteRef.current = {
                ...(pendingRouteRef.current || route),
                alertId: undefined,
              };
              queueMicrotask(() => {
                skipUrlSyncRef.current = false;
              });
            })
            .catch(() => {});
        }
      }

      if (route.view === 'map' && route.vehicleId) {
        const found = vehicles.find((x) => x.id === route.vehicleId);
        if (!found && apiConnectedRef.current) {
          void api
            .getVehicle(route.vehicleId)
            .then((raw) => {
              const mapped = mapVehicle(raw, {
                fleetName: fleetLabel(raw.fleetId, fleetNamesRef.current),
                deviceSerial: raw.deviceId || undefined,
              });
              skipUrlSyncRef.current = true;
              setState((s) => ({
                ...s,
                view: 'map',
                selected: mapped.id,
                drawer: mapped,
                loading: false,
              }));
              pendingRouteRef.current = null;
              queueMicrotask(() => {
                skipUrlSyncRef.current = false;
              });
            })
            .catch(() => {});
        }
      }
    },
    [],
  );

  const navigate = useCallback((view: AppView) => {
    if (playRef.current) {
      clearInterval(playRef.current);
      playRef.current = null;
    }
    if (loadRef.current) clearTimeout(loadRef.current);
    setState((s) => {
      const next = {
        ...s,
        view,
        drawer: null,
        alertDrawer: null,
        cmdk: false,
        listQuery: '',
        listPage: 1,
        listFilters: {},
        loading: true,
        playing: false,
        detail: view === s.view ? s.detail : null,
        selected: view === 'map' ? s.selected : null,
      };
      queueMicrotask(() => {
        if (!skipUrlSyncRef.current) syncUrl(next, 'push');
      });
      return next;
    });
    loadRef.current = window.setTimeout(() => {
      setState((s) => ({ ...s, loading: false }));
    }, 600);
    const m = document.getElementById('om-main');
    if (m) m.scrollTop = 0;
  }, []);

  const goDetail = useCallback((view: AppView, detail: Record<string, unknown>) => {
    if (playRef.current) {
      clearInterval(playRef.current);
      playRef.current = null;
    }
    if (loadRef.current) clearTimeout(loadRef.current);
    setState((s) => {
      const next = {
        ...s,
        view,
        detail,
        drawer: null,
        cmdk: false,
        loading: true,
        playT: 0,
        playing: false,
        detailTab: 'overview',
        listPage: 1,
      };
      queueMicrotask(() => {
        if (!skipUrlSyncRef.current) syncUrl(next, 'push');
      });
      return next;
    });
    loadRef.current = window.setTimeout(() => {
      setState((s) => ({ ...s, loading: false }));
    }, 600);
    const m = document.getElementById('om-main');
    if (m) m.scrollTop = 0;
  }, []);

  useEffect(() => {
    applyDensity(state.density);
  }, [state.density]);

  useEffect(() => {
    applyTheme(state.theme);
  }, [state.theme]);

  const applyBootstrapped = useCallback(
    (
      data: Awaited<ReturnType<typeof bootstrapCoreFromApi>>,
      user: AuthUser,
      extras?: {
        notificationPrefs?: NotificationPrefs;
        providers?: NotifyProviders;
        entitlements?: string[];
        billing?: BillingSnapshot | null;
      },
    ) => {
      fleetNamesRef.current = data.fleetNames;
      setState((s) => ({
        ...s,
        authStatus: 'authenticated',
        vehicles: data.vehicles,
        alertsFull: data.alerts,
        trips: [],
        devices: [],
        geofences: [],
        alertRules: [],
        overviewStats: data.overviewStats,
        overviewStatCards: data.overviewStatCards,
        apiConnected: true,
        apiUser: user,
        apiUserEmail: user.email,
        notificationPrefs: extras?.notificationPrefs ?? s.notificationPrefs,
        notifyProviders: extras?.providers ?? s.notifyProviders,
        entitlements: extras?.entitlements ?? s.entitlements,
        billing: extras?.billing !== undefined ? extras.billing : s.billing,
        plateByVehicle: data.plateByVehicle,
        catalog: emptyCatalog(),
        hydrated: emptyHydrated(),
        loading: false,
      }));
      const fromReturn = takeReturnRoute();
      if (fromReturn) {
        pendingRouteRef.current = fromReturn;
      }
      const pending = pendingRouteRef.current;
      const landing = defaultLandingView(user.roles);
      // Drivers land on My Jobs when URL is bare overview (no intentional deep link).
      const effectivePending =
        pending &&
        pending.view === 'overview' &&
        !pending.detailId &&
        !pending.vehicleId &&
        !pending.alertId &&
        landing === 'jobs'
          ? { view: 'jobs' as const }
          : pending;
      if (effectivePending) {
        pendingRouteRef.current = effectivePending;
        queueMicrotask(() =>
          resolvePendingRoute(effectivePending, {
            vehicles: data.vehicles,
            alerts: data.alerts,
          }),
        );
      } else if (landing === 'jobs') {
        queueMicrotask(() => navigate('jobs'));
      }
    },
    [navigate, resolvePendingRoute],
  );

  const loadFleetForUser = useCallback(
    async (
      user: AuthUser,
      extras?: {
        notificationPrefs?: NotificationPrefs;
        providers?: NotifyProviders;
        entitlements?: string[];
        billing?: BillingSnapshot | null;
      },
    ) => {
      const data = await bootstrapCoreFromApi(user);
      let entitlements = extras?.entitlements ?? [];
      let billing = extras?.billing ?? null;
      if (!extras?.entitlements) {
        try {
          const sub = await api.billingSubscription();
          entitlements = sub.entitlements || [];
          billing = billingSnapshotFromSub(sub);
        } catch {
          entitlements = [];
          billing = null;
        }
      }
      applyBootstrapped(data, user, { ...extras, entitlements, billing });
      try {
        const flagSlice = await fetchCatalogKey('flags');
        setState((s) => ({
          ...s,
          catalog: { ...s.catalog, ...flagSlice },
          hydrated: { ...s.hydrated, flags: true },
        }));
      } catch {
        /* flags require admin; non-admins keep SSE-only live updates */
      }
    },
    [applyBootstrapped],
  );

  useEffect(() => {
    onUnauthorized(() => {
      setState((s) => ({
        ...s,
        authStatus: 'unauthenticated',
        apiConnected: false,
        apiUser: null,
        apiUserEmail: null,
        loading: false,
      }));
    });
    return () => onUnauthorized(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const session = await restoreSession();
        if (cancelled) return;
        if (!session) {
          setState((s) => ({
            ...s,
            authStatus: 'unauthenticated',
            apiConnected: false,
            apiUser: null,
            apiUserEmail: null,
            loading: false,
          }));
          // Keep URL for post-login deep link; still parse for stay.
          pendingRouteRef.current = parseLocation(
            window.location.pathname,
            window.location.search,
          );
          return;
        }
        const { user, notificationPrefs, providers } = session;
        setState((s) => ({
          ...s,
          authStatus: 'authenticated',
          apiUser: user,
          apiUserEmail: user.email,
          notificationPrefs,
          notifyProviders: providers,
          loading: true,
        }));
        const data = await bootstrapCoreFromApi(user);
        if (cancelled) return;
        let entitlements: string[] = [];
        let billing: BillingSnapshot | null = null;
        try {
          const sub = await api.billingSubscription();
          entitlements = sub.entitlements || [];
          billing = billingSnapshotFromSub(sub);
        } catch {
          entitlements = [];
          billing = null;
        }
        if (cancelled) return;
        applyBootstrapped(data, user, { notificationPrefs, providers, entitlements, billing });
        try {
          const flagSlice = await fetchCatalogKey('flags');
          if (!cancelled) {
            setState((s) => ({
              ...s,
              catalog: { ...s.catalog, ...flagSlice },
              hydrated: { ...s.hydrated, flags: true },
            }));
          }
        } catch {
          /* optional */
        }
      } catch (err) {
        if (cancelled) return;
        const token = (() => {
          try {
            return getToken() || getRefreshToken();
          } catch {
            return null;
          }
        })();
        if (!token) {
          setState((s) => ({
            ...s,
            authStatus: 'unauthenticated',
            apiConnected: false,
            apiUser: null,
            apiUserEmail: null,
            loading: false,
          }));
          pendingRouteRef.current = parseLocation(
            window.location.pathname,
            window.location.search,
          );
          return;
        }
        const msg = err instanceof Error ? err.message : 'API unavailable';
        pushToast({
          tone: 'danger',
          title: 'Failed to load fleet data',
          msg: `${msg}. Check your connection or contact your administrator.`,
        });
        setState((s) => ({
          ...s,
          authStatus: 'authenticated',
          vehicles: [],
          alertsFull: [],
          alertRules: [],
          trips: [],
          devices: [],
          geofences: [],
          overviewStats: null,
          overviewStatCards: [],
          apiConnected: false,
          plateByVehicle: {},
          catalog: emptyCatalog(),
          hydrated: emptyHydrated(),
          loading: false,
        }));
        const pending = pendingRouteRef.current;
        if (pending) {
          queueMicrotask(() => resolvePendingRoute(pending, { vehicles: [], alerts: [] }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyBootstrapped, pushToast, resolvePendingRoute]);

  // Browser back/forward
  useEffect(() => {
    const onPop = () => {
      const route = parseLocation(window.location.pathname, window.location.search);
      pendingRouteRef.current = route;
      resolvePendingRoute(route);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [resolvePendingRoute]);

  // Fetch secondary / catalog resources only when that view is opened (once).
  useEffect(() => {
    if (!state.apiConnected || state.authStatus !== 'authenticated') return;
    let cancelled = false;
    const plates = platesRef.current;
    const h = hydratedRef.current;

    const fail = (title: string, err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Request failed';
      pushToast({ tone: 'danger', title, msg });
    };

    (async () => {
      if (
        (state.view === 'trips' ||
          state.view === 'trip' ||
          state.view === 'overview') &&
        !h.trips
      ) {
        try {
          const trips = await loadTripsFromApi(plates);
          if (cancelled) return;
          setState((s) => ({
            ...s,
            trips,
            hydrated: { ...s.hydrated, trips: true },
          }));
          const pending = pendingRouteRef.current;
          if (pending?.view === 'trip' && pending.detailId) {
            queueMicrotask(() =>
              resolvePendingRoute(pending, { trips }),
            );
          }
        } catch (err) {
          if (!cancelled) {
            if (err instanceof ApiError && err.status === 403) {
              setState((s) => ({
                ...s,
                trips: [],
                hydrated: { ...s.hydrated, trips: true },
              }));
            } else {
              fail('Failed to load trips', err);
            }
          }
        }
      }

      if (
        (state.view === 'devices' || state.view === 'device') &&
        !h.devices
      ) {
        try {
          const devices = await loadDevicesFromApi(plates);
          if (cancelled) return;
          setState((s) => ({
            ...s,
            devices,
            hydrated: { ...s.hydrated, devices: true },
          }));
        } catch (err) {
          if (!cancelled) {
            if (err instanceof ApiError && err.status === 403) {
              setState((s) => ({
                ...s,
                devices: [],
                hydrated: { ...s.hydrated, devices: true },
              }));
            } else {
              fail('Failed to load devices', err);
            }
          }
        }
      }

      if (state.view === 'geofences' && !h.geofences) {
        try {
          const geofences = await loadGeofencesFromApi();
          if (cancelled) return;
          setState((s) => ({
            ...s,
            geofences,
            hydrated: { ...s.hydrated, geofences: true },
          }));
        } catch (err) {
          if (!cancelled) {
            if (err instanceof ApiError && err.status === 403) {
              setState((s) => ({
                ...s,
                geofences: [],
                hydrated: { ...s.hydrated, geofences: true },
              }));
            } else {
              fail('Failed to load geofences', err);
            }
          }
        }
      }

      if (state.view === 'alerts' && !h.alerts) {
        try {
          const [alertsPage, alertRules] = await Promise.all([
            loadAlertsFromApi(plates, {
              page: listPageRef.current,
              pageSize: listPageSizeRef.current,
              status: alertListStatus(alertTabRef.current),
            }),
            loadAlertRulesFromApi(),
          ]);
          if (cancelled) return;
          setState((s) => ({
            ...s,
            alertsFull: alertsPage.items,
            listTotal: alertsPage.total,
            alertRules,
            hydrated: { ...s.hydrated, alerts: true },
          }));
          const pending = pendingRouteRef.current;
          if (pending?.view === 'alerts' && pending.alertId) {
            queueMicrotask(() =>
              resolvePendingRoute(pending, { alerts: alertsPage.items }),
            );
          }
        } catch (err) {
          if (!cancelled) {
            if (err instanceof ApiError && err.status === 403) {
              setState((s) => ({
                ...s,
                alertsFull: [],
                listTotal: 0,
                alertRules: [],
                hydrated: { ...s.hydrated, alerts: true },
              }));
            } else {
              fail('Failed to load alerts', err);
            }
          }
        }
      }

      const keys = catalogKeysForView(state.view).filter((k) => !h[k]);
      for (const key of keys) {
        if (cancelled) return;
        try {
          const slice = await fetchCatalogKey(key);
          if (cancelled) return;
          setState((s) => ({
            ...s,
            catalog: { ...s.catalog, ...slice },
            hydrated: { ...s.hydrated, [key]: true },
          }));
          const pending = pendingRouteRef.current;
          if (
            key === 'assets' &&
            pending?.view === 'asset' &&
            pending.detailId &&
            slice.assets
          ) {
            queueMicrotask(() => resolvePendingRoute(pending));
          }
        } catch (err) {
          if (!cancelled) fail(`Failed to load ${key}`, err);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [state.apiConnected, state.authStatus, state.view, pushToast, resolvePendingRoute]);

  // Paginated vehicles list fetch
  useEffect(() => {
    if (!state.apiConnected || state.authStatus !== 'authenticated') return;
    if (state.view !== 'vehicles') return;
    let cancelled = false;
    (async () => {
      try {
        const page = await api.listVehicles({
          page: state.listPage,
          pageSize: state.listPageSize,
          includeDeleted: state.listFilters?.deleted === 'include',
        });
        if (cancelled) return;
        if (!Object.keys(fleetNamesRef.current).length) {
          fleetNamesRef.current = await loadFleetNames();
        }
        if (cancelled) return;
        const plateByVehicle = platesFromVehicles(page.items || []);
        let vehicles = mapVehiclesWithFleets(
          page.items || [],
          fleetNamesRef.current,
        );
        vehicles = await refreshPositionsOnto(vehicles);
        if (cancelled) return;
        setState((s) => ({
          ...s,
          vehicles,
          plateByVehicle: { ...s.plateByVehicle, ...plateByVehicle },
          listTotal: page.total ?? vehicles.length,
        }));
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Request failed';
        pushToast({ tone: 'danger', title: 'Failed to load vehicles', msg });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    state.apiConnected,
    state.authStatus,
    state.view,
    state.listPage,
    state.listPageSize,
    state.listFilters?.deleted,
    pushToast,
  ]);

  // Paginated alerts refetch when page changes (after initial hydrate)
  useEffect(() => {
    if (!state.apiConnected || state.authStatus !== 'authenticated') return;
    if (state.view !== 'alerts' || !state.hydrated.alerts) return;
    let cancelled = false;
    (async () => {
      try {
        const alertsPage = await loadAlertsFromApi(platesRef.current, {
          page: state.listPage,
          pageSize: state.listPageSize,
          status: alertListStatus(state.alertTab),
        });
        if (cancelled) return;
        setState((s) => ({
          ...s,
          alertsFull: alertsPage.items,
          listTotal: alertsPage.total,
        }));
      } catch {
        /* poll / toast elsewhere */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    state.apiConnected,
    state.authStatus,
    state.view,
    state.listPage,
    state.listPageSize,
    state.alertTab,
    state.hydrated.alerts,
  ]);

  // Reset list page on listQuery change
  useEffect(() => {
    setState((s) => (s.listPage === 1 ? s : { ...s, listPage: 1 }));
  }, [state.listQuery]);

  // SSE positions with poll fallback
  useEffect(() => {
    if (!state.apiConnected) return;
    const needsPositions =
      state.view === 'overview' ||
      state.view === 'map' ||
      state.view === 'vehicles' ||
      state.view === 'vehicle';
    if (!needsPositions) {
      sseActiveRef.current = false;
      return;
    }

    let closed = false;
    let retryTimer: number | null = null;
    let sub: { close(): void } | null = null;

    const flushPendingPositions = () => {
      positionFlushTimerRef.current = null;
      const pending = pendingPositionsRef.current;
      if (pending.size === 0) return;
      pendingPositionsRef.current = new Map();
      const batch = Array.from(pending.values());

      startTransition(() => {
        setState((s) => {
          const { vehicles: next, changed, updated } = applyPositionsBatch(
            s.vehicles,
            batch,
          );
          if (!changed) return s;

          const plateByVehicle = { ...s.plateByVehicle };
          let drawer = s.drawer;
          let detail = s.detail;
          for (const v of updated) {
            plateByVehicle[v.id] = v.plate;
            if (drawer?.id === v.id) drawer = v;
            if (
              s.view === 'vehicle' &&
              detail &&
              (detail.id === v.id || detail.plate === v.plate)
            ) {
              detail = { ...detail, ...v, crumb: v.plate };
            }
          }
          return {
            ...s,
            vehicles: next,
            plateByVehicle,
            drawer,
            detail,
            tick: s.tick + 1,
          };
        });
      });
    };

    const queuePosition = (pos: ApiPosition) => {
      const key = pos.vehicleId || pos.deviceId;
      if (!key) return;
      pendingPositionsRef.current.set(key, pos);
      if (positionFlushTimerRef.current != null) return;
      positionFlushTimerRef.current = window.setTimeout(
        flushPendingPositions,
        POSITION_FLUSH_MS,
      );
    };

    // Expose queue for the optional WS path (same coalescing).
    queuePositionRef.current = queuePosition;

    const startSse = () => {
      if (closed) return;
      sub = subscribePositions(
        (pos: ApiPosition) => {
          sseActiveRef.current = true;
          queuePosition(pos);
        },
        () => {
          sseActiveRef.current = false;
          sub?.close();
          sub = null;
          if (closed) return;
          if (retryTimer) clearTimeout(retryTimer);
          retryTimer = window.setTimeout(startSse, SSE_RETRY_MS);
        },
      );
    };

    startSse();

    return () => {
      closed = true;
      sseActiveRef.current = false;
      sub?.close();
      if (retryTimer) clearTimeout(retryTimer);
      if (positionFlushTimerRef.current != null) {
        clearTimeout(positionFlushTimerRef.current);
        positionFlushTimerRef.current = null;
      }
      pendingPositionsRef.current.clear();
      queuePositionRef.current = null;
    };
  }, [state.apiConnected, state.view]);

  // SSE alerts (complements poll when auto-refresh is on)
  useEffect(() => {
    if (!state.apiConnected) return;
    if (!state.alertAutoRefresh) return;
    const needsAlerts =
      state.view === 'alerts' || state.view === 'overview' || state.view === 'map';
    if (!needsAlerts) return;

    let closed = false;
    let retryTimer: number | null = null;
    let sub: { close(): void } | null = null;

    const mergeAlert = (raw: Parameters<typeof mapAlert>[0]) => {
      const mapped = mapAlert(raw, platesRef.current);
      setState((s) => {
        const idx = s.alertsFull.findIndex((a) => a.id === mapped.id);
        const alertsFull =
          idx >= 0
            ? s.alertsFull.map((a, i) => (i === idx ? mapped : a))
            : [mapped, ...s.alertsFull].slice(0, 200);
        return { ...s, alertsFull, tick: s.tick + 1 };
      });
    };

    const start = () => {
      if (closed) return;
      sub = subscribeAlerts(mergeAlert, () => {
        sub?.close();
        sub = null;
        if (closed) return;
        if (retryTimer) clearTimeout(retryTimer);
        retryTimer = window.setTimeout(start, SSE_RETRY_MS);
      });
    };
    start();

    // Optional multiplex WS on live map — alerts always; positions only when SSE is down
    let fleet: { close(): void } | null = null;
    const wsFlag = (state.catalog.flags || []).find(
      (f) => f.name === 'experimental.ws_fleet',
    );
    const wsEnabled = Boolean(wsFlag?.enabled);
    if (wsEnabled && (state.view === 'map' || state.view === 'overview')) {
      fleet = subscribeFleetSocket({
        onPosition: (pos: ApiPosition) => {
          if (sseActiveRef.current) return;
          queuePositionRef.current?.(pos);
        },
        onAlert: mergeAlert,
      });
    }

    return () => {
      closed = true;
      sub?.close();
      fleet?.close();
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [state.apiConnected, state.view, state.alertAutoRefresh, state.catalog.flags]);

  // Poll stats/alerts; positions only when SSE is down
  useEffect(() => {
    if (!state.apiConnected) return;
    let pollFailNotified = false;
    const poll = window.setInterval(() => {
      void (async () => {
        try {
          const view = viewRef.current;
          const needsPositions =
            view === 'overview' || view === 'map' || view === 'vehicles';
          const needsStats =
            view === 'overview' &&
            (entitlementsRef.current || []).includes('analytics');
          const needsAlerts =
            view === 'overview' ||
            (view === 'alerts' && alertAutoRefreshRef.current);

          if (!needsPositions && !needsStats && !needsAlerts) return;

          let updated = vehiclesRef.current;
          const doPositions = needsPositions && !sseActiveRef.current;
          if (doPositions) {
            updated = await refreshPositionsOnto(vehiclesRef.current);
            if (!apiConnectedRef.current) return;
          }

          let stats = null as Awaited<ReturnType<typeof api.overviewStats>> | null;
          if (needsStats) {
            try {
              stats = await api.overviewStats();
            } catch {
              stats = null;
            }
            if (!apiConnectedRef.current) return;
          }

          let alertsFull: Alert[] | null = null;
          let alertsTotal: number | null = null;
          if (needsAlerts) {
            const pageSize =
              view === 'alerts' ? listPageSizeRef.current : 12;
            const page = view === 'alerts' ? listPageRef.current : 1;
            const res = await loadAlertsFromApi(platesRef.current, {
              page,
              pageSize,
              status:
                view === 'alerts'
                  ? alertListStatus(alertTabRef.current)
                  : 'active',
            });
            if (!apiConnectedRef.current) return;
            alertsFull = res.items;
            alertsTotal = res.total;
          }

          pollFailNotified = false;
          setState((s) => {
            const next: typeof s = { ...s, tick: s.tick + 1 };
            if (doPositions) {
              next.vehicles = updated;
              const plateByVehicle: Record<string, string> = {};
              for (const v of updated) plateByVehicle[v.id] = v.plate;
              next.plateByVehicle = plateByVehicle;
            }
            if (stats) {
              next.overviewStats = stats;
              next.overviewStatCards =
                s.overviewStatCards.length >= 4
                  ? s.overviewStatCards.map((c, i) => ({
                      ...c,
                      value: [
                        String(stats.activeVehicles),
                        String(stats.activeTrips),
                        String(stats.openAlerts),
                        stats.distanceKm24h.toFixed(0),
                      ][i]!,
                    }))
                  : overviewToStatCards(stats);
            }
            if (alertsFull) {
              next.alertsFull = alertsFull;
              if (view === 'alerts' && alertsTotal != null) {
                next.listTotal = alertsTotal;
              }
            }
            return next;
          });
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            return;
          }
          if (pollFailNotified) return;
          pollFailNotified = true;
          const msg = err instanceof Error ? err.message : 'Refresh failed';
          pushToast({
            tone: 'danger',
            title: 'API refresh failed',
            msg,
          });
        }
      })();
    }, 8000);
    return () => clearInterval(poll);
  }, [state.apiConnected, pushToast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = (e.key || '').toLowerCase();
      if ((e.metaKey || e.ctrlKey) && k === 'k') {
        e.preventDefault();
        setState((s) => ({ ...s, cmdk: !s.cmdk, cmdkQuery: '' }));
      } else if (k === 'escape') {
        setState((s) => {
          const next = {
            ...s,
            cmdk: false,
            drawer: null,
            alertDrawer: null,
          };
          queueMicrotask(() => {
            if (!skipUrlSyncRef.current) syncUrl(next, 'replace');
          });
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    return () => {
      if (playRef.current) clearInterval(playRef.current);
      if (loadRef.current) clearTimeout(loadRef.current);
      toastTimers.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  const stopPlay = useCallback(() => {
    if (playRef.current) {
      clearInterval(playRef.current);
      playRef.current = null;
    }
    setState((s) => ({ ...s, playing: false }));
  }, []);

  const startPlay = useCallback(() => {
    setState((s) => {
      const playT = (s.playT || 0) >= 100 ? 0 : s.playT;
      return { ...s, playT, playing: true };
    });
    if (playRef.current) clearInterval(playRef.current);
    playRef.current = window.setInterval(() => {
      setState((s) => {
        const t = (s.playT || 0) + (s.playSpeed || 1) * 0.8;
        if (t >= 100) {
          if (playRef.current) {
            clearInterval(playRef.current);
            playRef.current = null;
          }
          return { ...s, playT: 100, playing: false };
        }
        return { ...s, playT: t };
      });
    }, 70);
  }, []);

  const refreshCatalog = useCallback(async (keys?: CatalogKey[]) => {
    const toFetch = keys ?? catalogKeysForView(viewRef.current);
    for (const key of toFetch) {
      const slice = await fetchCatalogKey(key);
      setState((s) => ({
        ...s,
        catalog: { ...s.catalog, ...slice },
        hydrated: { ...s.hydrated, [key]: true },
      }));
    }
  }, []);

  const refreshVehicles = useCallback(async () => {
    const includeDeleted = state.listFilters?.deleted === 'include';
    const [page, fleetNames] = await Promise.all([
      api.listAllVehicles(500, includeDeleted),
      Object.keys(fleetNamesRef.current).length
        ? Promise.resolve(fleetNamesRef.current)
        : loadFleetNames(),
    ]);
    fleetNamesRef.current = fleetNames;
    const plateByVehicle = platesFromVehicles(page.items || []);
    let vehicles = mapVehiclesWithFleets(page.items || [], fleetNames);
    vehicles = await refreshPositionsOnto(vehicles);
    setState((s) => ({
      ...s,
      vehicles,
      plateByVehicle,
    }));
  }, [state.listFilters?.deleted]);

  // Restore full fleet whenever leaving the paginated vehicles list.
  const prevViewRef = useRef(state.view);
  useEffect(() => {
    const prev = prevViewRef.current;
    prevViewRef.current = state.view;
    if (!state.apiConnected) return;
    if (prev === 'vehicles' && state.view !== 'vehicles') {
      void refreshVehicles().catch(() => {});
    }
  }, [state.view, state.apiConnected, refreshVehicles]);

  const refreshDevices = useCallback(async () => {
    const devices = await loadDevicesFromApi(platesRef.current);
    setState((s) => ({
      ...s,
      devices,
      hydrated: { ...s.hydrated, devices: true },
    }));
  }, []);

  const refreshGeofences = useCallback(async () => {
    const geofences = await loadGeofencesFromApi();
    setState((s) => ({
      ...s,
      geofences,
      hydrated: { ...s.hydrated, geofences: true },
    }));
  }, []);

  const refreshAlerts = useCallback(async () => {
    try {
      const [alertsPage, alertRules] = await Promise.all([
        loadAlertsFromApi(platesRef.current, {
          page: listPageRef.current,
          pageSize: listPageSizeRef.current,
          status: alertListStatus(alertTabRef.current),
        }),
        loadAlertRulesFromApi(),
      ]);
      setState((s) => ({
        ...s,
        alertsFull: alertsPage.items,
        listTotal: alertsPage.total,
        alertRules,
        hydrated: { ...s.hydrated, alerts: true },
      }));
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setState((s) => ({
          ...s,
          alertsFull: [],
          listTotal: 0,
          alertRules: [],
          hydrated: { ...s.hydrated, alerts: true },
        }));
        return;
      }
      throw err;
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const user = await loginWithCredentials(email, password);
      const fromReturn = takeReturnRoute();
      pendingRouteRef.current =
        fromReturn ??
        parseLocation(window.location.pathname, window.location.search);
      let extras:
        | {
            notificationPrefs: NotificationPrefs;
            providers: NotifyProviders;
          }
        | undefined;
      try {
        const me = await api.me();
        extras = {
          notificationPrefs: me.notificationPrefs ?? emptyNotificationPrefs(),
          providers: me.providers ?? emptyNotifyProviders(),
        };
      } catch {
        /* prefs optional at login */
      }
      setState((s) => ({
        ...s,
        authStatus: 'authenticated',
        apiUser: user,
        apiUserEmail: user.email,
        notificationPrefs: extras?.notificationPrefs ?? s.notificationPrefs,
        notifyProviders: extras?.providers ?? s.notifyProviders,
        loading: true,
      }));
      try {
        await loadFleetForUser(user, extras);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'API unavailable';
        pushToast({
          tone: 'danger',
          title: 'Failed to load fleet data',
          msg: `${msg}. Check your connection or contact your administrator.`,
        });
        setState((s) => ({
          ...s,
          authStatus: 'authenticated',
          apiConnected: false,
          loading: false,
        }));
      }
    },
    [loadFleetForUser, pushToast],
  );

  const pendingMfaUserRef = useRef<AuthUser | null>(null);

  const finishAuthenticatedUser = useCallback(
    async (user: AuthUser) => {
      const fromReturn = takeReturnRoute();
      pendingRouteRef.current =
        fromReturn ??
        parseLocation(window.location.pathname, window.location.search);
      let extras:
        | {
            notificationPrefs: NotificationPrefs;
            providers: NotifyProviders;
          }
        | undefined;
      try {
        const me = await api.me();
        extras = {
          notificationPrefs: me.notificationPrefs ?? emptyNotificationPrefs(),
          providers: me.providers ?? emptyNotifyProviders(),
        };
      } catch {
        /* prefs optional at login */
      }
      setState((s) => ({
        ...s,
        authStatus: 'authenticated',
        apiUser: user,
        apiUserEmail: user.email,
        notificationPrefs: extras?.notificationPrefs ?? s.notificationPrefs,
        notifyProviders: extras?.providers ?? s.notifyProviders,
        loading: true,
      }));
      try {
        await loadFleetForUser(user, extras);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'API unavailable';
        pushToast({
          tone: 'danger',
          title: 'Failed to load fleet data',
          msg: `${msg}. Check your connection or contact your administrator.`,
        });
        setState((s) => ({
          ...s,
          authStatus: 'authenticated',
          apiConnected: false,
          loading: false,
        }));
      }
    },
    [loadFleetForUser, pushToast],
  );

  const completeMfaLogin = useCallback(
    async (mfaToken: string, code: string) => {
      const user = await completeMfaChallenge(mfaToken, code);
      await finishAuthenticatedUser(user);
    },
    [finishAuthenticatedUser],
  );

  const completeMfaEnroll = useCallback(async (mfaToken: string, code: string) => {
    const { user, backupCodes } = await completeMfaEnrollment(mfaToken, code);
    pendingMfaUserRef.current = user;
    return backupCodes;
  }, []);

  const finishPendingMfaEnroll = useCallback(async () => {
    const user = pendingMfaUserRef.current;
    pendingMfaUserRef.current = null;
    if (!user) return;
    await finishAuthenticatedUser(user);
  }, [finishAuthenticatedUser]);

  const signup = useCallback(
    async (input: {
      orgName: string;
      email: string;
      name: string;
      password: string;
      acceptTerms: boolean;
    }) => {
      const user = await signupWithCredentials(input);
      pendingRouteRef.current = parseLocation(
        window.location.pathname,
        window.location.search,
      );
      let extras:
        | {
            notificationPrefs: NotificationPrefs;
            providers: NotifyProviders;
          }
        | undefined;
      try {
        const me = await api.me();
        extras = {
          notificationPrefs: me.notificationPrefs ?? emptyNotificationPrefs(),
          providers: me.providers ?? emptyNotifyProviders(),
        };
      } catch {
        /* prefs optional at signup */
      }
      setState((s) => ({
        ...s,
        authStatus: 'authenticated',
        apiUser: user,
        apiUserEmail: user.email,
        notificationPrefs: extras?.notificationPrefs ?? s.notificationPrefs,
        notifyProviders: extras?.providers ?? s.notifyProviders,
        loading: true,
      }));
      try {
        await loadFleetForUser(user, extras);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'API unavailable';
        pushToast({
          tone: 'danger',
          title: 'Failed to load fleet data',
          msg: `${msg}. Check your connection or contact your administrator.`,
        });
        setState((s) => ({
          ...s,
          authStatus: 'authenticated',
          apiConnected: false,
          loading: false,
        }));
      }
    },
    [loadFleetForUser, pushToast],
  );

  const completeSsoLogin = useCallback(
    async (code: string, state: string) => {
      const user = await loginWithSsoCallback(code, state);
      const fromReturn = takeReturnRoute();
      pendingRouteRef.current = fromReturn ?? parseLocation('/', '');
      let extras:
        | {
            notificationPrefs: NotificationPrefs;
            providers: NotifyProviders;
          }
        | undefined;
      try {
        const me = await api.me();
        extras = {
          notificationPrefs: me.notificationPrefs ?? emptyNotificationPrefs(),
          providers: me.providers ?? emptyNotifyProviders(),
        };
      } catch {
        /* prefs optional at login */
      }
      setState((s) => ({
        ...s,
        authStatus: 'authenticated',
        apiUser: user,
        apiUserEmail: user.email,
        notificationPrefs: extras?.notificationPrefs ?? s.notificationPrefs,
        notifyProviders: extras?.providers ?? s.notifyProviders,
        loading: true,
      }));
      try {
        await loadFleetForUser(user, extras);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'API unavailable';
        pushToast({
          tone: 'danger',
          title: 'Failed to load fleet data',
          msg: `${msg}. Check your connection or contact your administrator.`,
        });
        setState((s) => ({
          ...s,
          authStatus: 'authenticated',
          apiConnected: false,
          loading: false,
        }));
      }
    },
    [loadFleetForUser, pushToast],
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      /* still clear local session */
    }
    clearSession();
    setState((s) => ({
      ...s,
      authStatus: 'unauthenticated',
      apiConnected: false,
      apiUser: null,
      apiUserEmail: null,
      entitlements: [],
      billing: null,
      vehicles: [],
      alertsFull: [],
      alertRules: [],
      trips: [],
      devices: [],
      geofences: [],
      catalog: emptyCatalog(),
      hydrated: emptyHydrated(),
      overviewStats: null,
      overviewStatCards: [],
      drawer: null,
      alertDrawer: null,
      loading: false,
    }));
    pushToast({
      tone: 'info',
      title: 'Signed out',
      msg: 'Session cleared.',
    });
  }, [pushToast]);

  const switchOrg = useCallback(
    async (orgId: string) => {
      const token = getToken();
      if (!token) {
        pushToast({
          tone: 'danger',
          title: 'Switch failed',
          msg: 'Not signed in.',
        });
        return;
      }
      const previousTenant = getTenantId();
      try {
        const orgs = await api.listOrgs();
        const allowed = (orgs.items ?? []).some((o) => o.id === orgId);
        if (!allowed) {
          throw new Error('Not a member of that organization');
        }
      } catch (e) {
        pushToast({
          tone: 'danger',
          title: 'Switch failed',
          msg: e instanceof Error ? e.message : 'Membership check failed',
        });
        return;
      }
      setSession(token, orgId, getStoredEmail() || undefined);
      setState((s) => ({
        ...s,
        loading: true,
        catalog: emptyCatalog(),
        hydrated: emptyHydrated(),
        vehicles: [],
        alertsFull: [],
        trips: [],
        devices: [],
        geofences: [],
        drawer: null,
        alertDrawer: null,
        detail: null,
      }));
      try {
        const session = await restoreSession();
        if (!session) throw new Error('Session restore failed');
        await loadFleetForUser(session.user, {
          notificationPrefs: session.notificationPrefs,
          providers: session.providers,
        });
        pushToast({
          tone: 'success',
          title: 'Organization switched',
          msg: orgId,
        });
      } catch (e) {
        if (previousTenant) {
          setSession(token, previousTenant, getStoredEmail() || undefined);
        }
        pushToast({
          tone: 'danger',
          title: 'Switch failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
        setState((s) => ({ ...s, loading: false }));
        try {
          const session = await restoreSession();
          if (session) {
            await loadFleetForUser(session.user, {
              notificationPrefs: session.notificationPrefs,
              providers: session.providers,
            });
          }
        } catch {
          /* ignore rollback load errors */
        }
      }
    },
    [loadFleetForUser, pushToast],
  );

  const value = useMemo<OstoulContextValue>(() => {
    const actions: OstoulActions = {
      navigate,
      goDetail,
      openTrip: (t) => {
        goDetail('trip', { ...t, crumb: t.id });
        if (!apiConnectedRef.current) return;
        void fetchTripPlayback(t.id, platesRef.current)
          .then((detail) => {
            setState((s) => {
              if (s.view !== 'trip') return s;
              return { ...s, detail: { ...s.detail, ...detail } };
            });
          })
          .catch(() => {});
      },
      openJob: (jobId) => goDetail('job', { id: jobId, crumb: jobId }),
      openVehicleDetail: (v) => {
        goDetail('vehicle', { ...v, crumb: v.plate });
        if (!apiConnectedRef.current) return;
        void Promise.all([
          api.getVehicle(v.id),
          api
            .listJobs({ vehicleId: v.id })
            .catch(() => ({ items: [] as Record<string, unknown>[] })),
          api
            .getVehicleServiceHistory(v.id)
            .catch(() => ({ summary: {}, items: [] as Record<string, unknown>[] })),
        ])
          .then(async ([raw, jobs, serviceHistory]) => {
            const mapped = mapVehicle(raw, {
              fleetName:
                fleetLabel(raw.fleetId, fleetNamesRef.current) || v.group,
              deviceSerial: raw.deviceId || v.device,
              driverName: v.driver,
            });
            const historySummary = (serviceHistory.summary || {}) as Record<string, unknown>;
            const assignPreview = await api
              .canAssign(v.id, String(raw.driverId || v.driverId || ''))
              .catch(() => ({ blockers: [] as Record<string, unknown>[] }));
            setState((s) => {
              if (s.view !== 'vehicle') return s;
              return {
                ...s,
                detail: {
                  ...s.detail,
                  ...mapped,
                  driver: mapped.driver || v.driver,
                  group: mapped.group || v.group,
                  driverId: String(raw.driverId || ''),
                  deviceId: String(raw.deviceId || ''),
                  hitchAssetId: String(raw.hitchAssetId || ''),
                  hitchAssetName: String(raw.hitchAssetName || ''),
                  jobs: jobs.items || [],
                  // getVehicle has no position payload — keep live coords from the list row.
                  lat: mapped.lat ?? v.lat,
                  lng: mapped.lng ?? v.lng,
                  addr: mapped.addr !== '—' ? mapped.addr : v.addr,
                  city: mapped.city !== '—' ? mapped.city : v.city,
                  speed: mapped.speed || v.speed,
                  heading: mapped.heading || v.heading,
                  x: mapped.lat != null ? mapped.x : v.x,
                  y: mapped.lat != null ? mapped.y : v.y,
                  serviceHistorySummary: {
                    completedCount: Number(historySummary.completedCount || 0),
                    inProgressCount: Number(historySummary.inProgressCount || 0),
                    blockingOpenCount: Number(historySummary.blockingOpenCount || 0),
                    blockingStatus: String(historySummary.blockingStatus || 'clear'),
                    totalCost: String(historySummary.totalCost || '') || undefined,
                    currency: String(historySummary.currency || '') || undefined,
                    lastCompletedDue:
                      String(historySummary.lastCompletedDue || '') || undefined,
                    lastCompletedWorkOrderId:
                      String(historySummary.lastCompletedWorkOrderId || '') || undefined,
                  },
                  serviceHistory: (serviceHistory.items || []).map((row) => ({
                    workOrderId: String(row.workOrderId || ''),
                    vehicleId: String(row.vehicleId || v.id),
                    vehicle: String(row.vehicle || v.plate),
                    serviceType: String(row.serviceType || ''),
                    priority: String(row.priority || '') || undefined,
                    status: String(row.status || 'scheduled'),
                    assignee: String(row.assignee || '') || undefined,
                    due: String(row.due || '') || undefined,
                    templateId: String(row.templateId || '') || undefined,
                    approvalStatus: String(row.approvalStatus || '') || undefined,
                    blocksDispatch: row.blocksDispatch === true,
                    blockingStatus: String(row.blockingStatus || '') || undefined,
                    totalCost: String(row.totalCost || '') || undefined,
                    currency: String(row.currency || '') || undefined,
                    odometerDue:
                      typeof row.odometerDue === 'number' ? row.odometerDue : undefined,
                    costPerKm: String(row.costPerKm || '') || undefined,
                    costPerKmDeltaKm:
                      typeof row.costPerKmDeltaKm === 'number'
                        ? row.costPerKmDeltaKm
                        : undefined,
                    downtimeStartHint:
                      String(row.downtimeStartHint || '') || undefined,
                    downtimeEndHint:
                      String(row.downtimeEndHint || '') || undefined,
                  })),
                  assignPreviewBlockers: (assignPreview.blockers || []).map((row) => ({
                    code: String(row.code || ''),
                    message: String(row.message || ''),
                    severity: String(row.severity || 'block'),
                    vehicleId: String(row.vehicleId || v.id) || undefined,
                    driverId: String(row.driverId || raw.driverId || '') || undefined,
                    workOrderId: String(row.workOrderId || '') || undefined,
                    workOrderStatus: String(row.workOrderStatus || '') || undefined,
                    workOrderDue: String(row.workOrderDue || '') || undefined,
                    dvirId: String(row.dvirId || '') || undefined,
                  })),
                  crumb: mapped.plate,
                },
              };
            });
          })
          .catch(() => {});
      },
      openDriver: (d) => {
        goDetail('driver', { ...d, crumb: d.name });
        if (!apiConnectedRef.current) return;
        const hasSafety = (entitlementsRef.current || []).includes('driver_safety');
        const hasCompliance = (entitlementsRef.current || []).includes(
          'driver_compliance',
        );
        void Promise.all([
          api.getDriver(d.id),
          api
            .listJobs({ driverId: d.id })
            .catch(() => ({ items: [] as Record<string, unknown>[] })),
          api
            .listDriverMessages(d.id)
            .catch(() => ({ items: [] as Record<string, unknown>[] })),
          hasSafety
            ? api.getDriverSafety(d.id).catch(() => null)
            : Promise.resolve(null),
          hasSafety
            ? api.listDriverSafetyHistory(d.id, { days: 30 }).catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] as Array<Record<string, unknown>> }),
          hasSafety
            ? api.listCoaching({ driverId: d.id, pageSize: 50 }).catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] as Array<Record<string, unknown>> }),
          hasCompliance
            ? api
                .listDriverDocuments(d.id)
                .catch(() => ({ items: [] as Record<string, unknown>[] }))
            : Promise.resolve({ items: [] as Record<string, unknown>[] }),
        ])
          .then(([raw, jobs, msgs, safety, history, coaching, profileDocs]) => {
            const safetyVal =
              raw.safety == null && raw.safetyScore == null
                ? safety?.score ?? null
                : Number(raw.safetyScore ?? raw.safety);
            setState((s) => {
              if (s.view !== 'driver') return s;
              return {
                ...s,
                detail: {
                  ...s.detail,
                  id: String(raw.id ?? d.id),
                  name: String(raw.name ?? d.name),
                  phone: String(raw.phone ?? d.phone),
                  license: String(raw.license ?? d.license),
                  status: String(raw.status ?? d.status),
                  vehicle: String(raw.vehiclePlate ?? raw.vehicle ?? d.vehicle),
                  safety: safetyVal == null || Number.isNaN(Number(safetyVal)) ? null : Number(safetyVal),
                  lastTrip: String(raw.lastTrip ?? d.lastTrip),
                  licenseClass: String(raw.licenseClass ?? ''),
                  licenseNumber: String(raw.licenseNumber ?? ''),
                  licenseExpiry: String(raw.licenseExpiry ?? ''),
                  hireDate: String(raw.hireDate ?? ''),
                  email: String(raw.email ?? ''),
                  employeeId: String(raw.employeeId ?? ''),
                  employmentStatus: String(raw.employmentStatus ?? 'active'),
                  group: String(raw.groupName ?? raw.group ?? ''),
                  photoUrl: raw.photoUrl ? String(raw.photoUrl) : undefined,
                  jobs: jobs.items || [],
                  messages: msgs.items || [],
                  safetySummary: safety,
                  safetyHistory: history.items || [],
                  coachingItems: coaching.items || [],
                  profileDocuments: profileDocs.items || [],
                  crumb: String(raw.name ?? d.name),
                },
              };
            });
          })
          .catch(() => {});
      },
      openDevice: (d) => {
        goDetail('device', { ...d, crumb: d.serial });
        const deviceId = d.id || d.serial;
        if (!apiConnectedRef.current || !deviceId) return;
        void Promise.all([
          api.getDevice(deviceId),
          api.listDeviceAssignments(deviceId).catch(() => ({ items: [] })),
        ])
          .then(([raw, asg]) => {
            const mapped = mapDevice(raw, platesRef.current);
            setState((s) => {
              if (s.view !== 'device') return s;
              return {
                ...s,
                detail: {
                  ...s.detail,
                  ...mapped,
                  crumb: mapped.serial,
                  assignments: asg.items || [],
                },
              };
            });
          })
          .catch(() => {});
      },
      openAssetDetail: (a) => {
        goDetail('asset', { ...a, crumb: a.name });
        if (!apiConnectedRef.current) return;
        void api
          .getAsset(a.id)
          .then((raw) => {
            const mapped = mapAssetFromApi(raw);
            setState((s) => {
              if (s.view !== 'asset') return s;
              return {
                ...s,
                detail: {
                  ...s.detail,
                  ...mapped,
                  crumb: mapped.name,
                },
              };
            });
          })
          .catch(() => {});
      },
      openOta: (c) => goDetail('otaDetail', { ...c, crumb: c.id }),
      openVehicle: (v) =>
        setState((s) => {
          const next = { ...s, drawer: v, selected: v.id, cmdk: false };
          queueMicrotask(() => {
            if (!skipUrlSyncRef.current) syncUrl(next, 'replace');
          });
          return next;
        }),
      openAlert: (a) =>
        setState((s) => {
          const next = { ...s, alertDrawer: a };
          queueMicrotask(() => {
            if (!skipUrlSyncRef.current) syncUrl(next, 'replace');
          });
          return next;
        }),
      closeDrawer: () =>
        setState((s) => {
          const next = { ...s, drawer: null };
          queueMicrotask(() => {
            if (!skipUrlSyncRef.current) syncUrl(next, 'replace');
          });
          return next;
        }),
      closeAlertDrawer: () =>
        setState((s) => {
          const next = { ...s, alertDrawer: null };
          queueMicrotask(() => {
            if (!skipUrlSyncRef.current) syncUrl(next, 'replace');
          });
          return next;
        }),
      closeCmdk: () => setState((s) => ({ ...s, cmdk: false })),
      openCmdk: () => setState((s) => ({ ...s, cmdk: true, cmdkQuery: '' })),
      setCmdkQuery: (q) => setState((s) => ({ ...s, cmdkQuery: q })),
      toggleDensity: () =>
        setState((s) => ({
          ...s,
          density: s.density === 'calm' ? 'operational' : 'calm',
        })),
      toggleTheme: () =>
        setState((s) => ({
          ...s,
          theme: s.theme === 'dark' ? 'light' : 'dark',
        })),
      setDensity: (density) => setState((s) => ({ ...s, density })),
      setTheme: (theme) => setState((s) => ({ ...s, theme })),
      setNotificationPrefs: (prefs) =>
        setState((s) => ({ ...s, notificationPrefs: prefs })),
      pushToast,
      setListQuery: (q) =>
        setState((s) => ({ ...s, listQuery: q, listPage: 1 })),
      setListPage: (listPage) => setState((s) => ({ ...s, listPage })),
      setListPageSize: (listPageSize) =>
        setState((s) => ({ ...s, listPageSize, listPage: 1 })),
      setListFilter: (id, value) =>
        setState((s) => {
          const listFilters = { ...s.listFilters };
          if (!value || value === 'all') delete listFilters[id];
          else listFilters[id] = value;
          return { ...s, listFilters, listPage: 1 };
        }),
      clearListFilters: () =>
        setState((s) => ({ ...s, listFilters: {}, listPage: 1 })),
      setMapQuery: (q) => setState((s) => ({ ...s, mapQuery: q })),
      setMapStatus: (mapStatus) => setState((s) => ({ ...s, mapStatus })),
      setMapGroup: (mapGroup) => setState((s) => ({ ...s, mapGroup })),
      setMapTimeWindow: (mapTimeWindow) =>
        setState((s) => ({ ...s, mapTimeWindow })),
      cycleMapTimeWindow: () =>
        setState((s) => ({
          ...s,
          mapTimeWindow: s.mapTimeWindow === 'all' ? '15m' : 'all',
        })),
      toggleListOpen: () =>
        setState((s) => ({ ...s, listOpen: !s.listOpen })),
      toggleHeatmap: () => setState((s) => ({ ...s, heatmap: !s.heatmap })),
      toggleCluster: () => setState((s) => ({ ...s, cluster: !s.cluster })),
      toggleFollow: () =>
        setState((s) => {
          const follow = !s.follow;
          queueMicrotask(() =>
            pushToast(
              follow
                ? {
                    tone: 'success',
                    title: 'Follow mode on',
                    msg: 'The map will keep the selected vehicle centered.',
                  }
                : { tone: 'info', title: 'Follow mode off' },
            ),
          );
          return { ...s, follow };
        }),
      setFollow: (follow) =>
        setState((s) => {
          if (s.follow === follow) return s;
          queueMicrotask(() =>
            pushToast(
              follow
                ? {
                    tone: 'success',
                    title: 'Follow mode on',
                    msg: 'The map will keep the selected vehicle centered.',
                  }
                : { tone: 'info', title: 'Follow mode off' },
            ),
          );
          return { ...s, follow };
        }),
      setSelected: (id) =>
        setState((s) => {
          const next = { ...s, selected: id };
          queueMicrotask(() => {
            if (!skipUrlSyncRef.current) syncUrl(next, 'replace');
          });
          return next;
        }),
      setAlertTab: (alertTab) =>
        setState((s) => {
          const next = { ...s, alertTab, alertSel: [], listPage: 1 };
          queueMicrotask(() => {
            if (!skipUrlSyncRef.current) syncUrl(next, 'replace');
          });
          return next;
        }),
      setAlertQuery: (alertQuery) => setState((s) => ({ ...s, alertQuery })),
      setAlertSeverity: (alertSeverity) =>
        setState((s) => ({ ...s, alertSeverity, alertSel: [], listPage: 1 })),
      setAlertType: (alertType) =>
        setState((s) => ({ ...s, alertType, alertSel: [], listPage: 1 })),
      setAlertAutoRefresh: (alertAutoRefresh) =>
        setState((s) => ({ ...s, alertAutoRefresh })),
      setAlertView: (alertView) => setState((s) => ({ ...s, alertView })),
      toggleAlertSel: (id) =>
        setState((s) => ({
          ...s,
          alertSel: s.alertSel.includes(id)
            ? s.alertSel.filter((x) => x !== id)
            : [...s.alertSel, id],
        })),
      setAlertSel: (alertSel) => setState((s) => ({ ...s, alertSel })),
      ackSel: () => {
        setState((s) => {
          const ids = [...s.alertSel];
          if (!ids.length) return s;
          if (!s.apiConnected) {
            queueMicrotask(() =>
              pushToast({
                tone: 'danger',
                title: 'Acknowledge failed',
                msg: 'Not connected to the API.',
              }),
            );
            return s;
          }
          const prev = s.alertsFull;
          const prevTotal = s.listTotal;
          const prevPage = s.listPage;
          const leaveActive = s.alertTab === 'active';
          const removed = leaveActive
            ? s.alertsFull.filter((a) => ids.includes(a.id)).length
            : 0;
          void api
            .bulkAcknowledge(ids)
            .then(() => {
              pushToast({
                tone: 'success',
                title: 'Acknowledged',
                msg: `${ids.length} alert(s) acknowledged.`,
              });
              if (leaveActive) void refreshAlerts();
            })
            .catch((err) => {
              const msg = err instanceof Error ? err.message : 'Request failed';
              pushToast({ tone: 'danger', title: 'Acknowledge failed', msg });
              setState((cur) => ({
                ...cur,
                alertsFull: prev,
                listTotal: prevTotal,
                listPage: prevPage,
              }));
            });
          const nextTotal = Math.max(0, (s.listTotal || 0) - removed);
          const maxPage = Math.max(
            1,
            Math.ceil(nextTotal / Math.max(1, s.listPageSize)) || 1,
          );
          return {
            ...s,
            alertsFull: leaveActive
              ? s.alertsFull.filter((a) => !ids.includes(a.id))
              : s.alertsFull.map((a) =>
                  ids.includes(a.id)
                    ? { ...a, status: 'acknowledged' as const }
                    : a,
                ),
            listTotal: leaveActive ? nextTotal : s.listTotal,
            listPage: leaveActive ? Math.min(s.listPage, maxPage) : s.listPage,
            alertSel: [],
          };
        });
      },
      resolveSel: () => {
        setState((s) => {
          const ids = [...s.alertSel];
          if (!ids.length) return s;
          if (!s.apiConnected) {
            queueMicrotask(() =>
              pushToast({
                tone: 'danger',
                title: 'Resolve failed',
                msg: 'Not connected to the API.',
              }),
            );
            return s;
          }
          const prev = s.alertsFull;
          const prevTotal = s.listTotal;
          const prevPage = s.listPage;
          const leaveTab =
            s.alertTab === 'active' || s.alertTab === 'acknowledged';
          const removed = leaveTab
            ? s.alertsFull.filter((a) => ids.includes(a.id)).length
            : 0;
          void api
            .bulkResolve(ids)
            .then(() => {
              pushToast({
                tone: 'success',
                title: 'Resolved',
                msg: `${ids.length} alert(s) resolved.`,
              });
              if (leaveTab) void refreshAlerts();
            })
            .catch((err) => {
              const msg = err instanceof Error ? err.message : 'Request failed';
              pushToast({ tone: 'danger', title: 'Resolve failed', msg });
              setState((cur) => ({
                ...cur,
                alertsFull: prev,
                listTotal: prevTotal,
                listPage: prevPage,
              }));
            });
          const nextTotal = Math.max(0, (s.listTotal || 0) - removed);
          const maxPage = Math.max(
            1,
            Math.ceil(nextTotal / Math.max(1, s.listPageSize)) || 1,
          );
          return {
            ...s,
            alertsFull: leaveTab
              ? s.alertsFull.filter((a) => !ids.includes(a.id))
              : s.alertsFull.map((a) =>
                  ids.includes(a.id) ? { ...a, status: 'resolved' as const } : a,
                ),
            listTotal: leaveTab ? nextTotal : s.listTotal,
            listPage: leaveTab ? Math.min(s.listPage, maxPage) : s.listPage,
            alertSel: [],
          };
        });
      },
      ackOne: () => {
        setState((s) => {
          const ad = s.alertDrawer;
          if (!ad) return s;
          if (!s.apiConnected) {
            queueMicrotask(() =>
              pushToast({
                tone: 'danger',
                title: 'Acknowledge failed',
                msg: 'Not connected to the API.',
              }),
            );
            return s;
          }
          const prev = s.alertsFull;
          const prevTotal = s.listTotal;
          const prevPage = s.listPage;
          const leaveActive = s.alertTab === 'active';
          void api
            .acknowledgeAlert(ad.id)
            .then(() => {
              pushToast({
                tone: 'success',
                title: 'Acknowledged',
                msg: `${ad.id} acknowledged.`,
              });
              if (leaveActive) void refreshAlerts();
            })
            .catch((err) => {
              const msg = err instanceof Error ? err.message : 'Request failed';
              pushToast({ tone: 'danger', title: 'Acknowledge failed', msg });
              setState((cur) => ({
                ...cur,
                alertsFull: prev,
                listTotal: prevTotal,
                listPage: prevPage,
                alertDrawer: ad,
              }));
            });
          const removed = leaveActive && s.alertsFull.some((a) => a.id === ad.id) ? 1 : 0;
          const nextTotal = Math.max(0, (s.listTotal || 0) - removed);
          const maxPage = Math.max(
            1,
            Math.ceil(nextTotal / Math.max(1, s.listPageSize)) || 1,
          );
          const next = {
            ...s,
            alertsFull: leaveActive
              ? s.alertsFull.filter((a) => a.id !== ad.id)
              : s.alertsFull.map((a) =>
                  a.id === ad.id ? { ...a, status: 'acknowledged' as const } : a,
                ),
            listTotal: leaveActive ? nextTotal : s.listTotal,
            listPage: leaveActive ? Math.min(s.listPage, maxPage) : s.listPage,
            alertDrawer: null,
          };
          queueMicrotask(() => {
            if (!skipUrlSyncRef.current) syncUrl(next, 'replace');
          });
          return next;
        });
      },
      resolveOne: () => {
        setState((s) => {
          const ad = s.alertDrawer;
          if (!ad) return s;
          if (!s.apiConnected) {
            queueMicrotask(() =>
              pushToast({
                tone: 'danger',
                title: 'Resolve failed',
                msg: 'Not connected to the API.',
              }),
            );
            return s;
          }
          const prev = s.alertsFull;
          const prevTotal = s.listTotal;
          const prevPage = s.listPage;
          const leaveTab =
            s.alertTab === 'active' || s.alertTab === 'acknowledged';
          void api
            .resolveAlert(ad.id)
            .then(() => {
              pushToast({
                tone: 'success',
                title: 'Resolved',
                msg: `${ad.id} resolved.`,
              });
              if (leaveTab) void refreshAlerts();
            })
            .catch((err) => {
              const msg = err instanceof Error ? err.message : 'Request failed';
              pushToast({ tone: 'danger', title: 'Resolve failed', msg });
              setState((cur) => ({
                ...cur,
                alertsFull: prev,
                listTotal: prevTotal,
                listPage: prevPage,
                alertDrawer: ad,
              }));
            });
          const removed = leaveTab && s.alertsFull.some((a) => a.id === ad.id) ? 1 : 0;
          const nextTotal = Math.max(0, (s.listTotal || 0) - removed);
          const maxPage = Math.max(
            1,
            Math.ceil(nextTotal / Math.max(1, s.listPageSize)) || 1,
          );
          const next = {
            ...s,
            alertsFull: leaveTab
              ? s.alertsFull.filter((a) => a.id !== ad.id)
              : s.alertsFull.map((a) =>
                  a.id === ad.id ? { ...a, status: 'resolved' as const } : a,
                ),
            listTotal: leaveTab ? nextTotal : s.listTotal,
            listPage: leaveTab ? Math.min(s.listPage, maxPage) : s.listPage,
            alertDrawer: null,
          };
          queueMicrotask(() => {
            if (!skipUrlSyncRef.current) syncUrl(next, 'replace');
          });
          return next;
        });
      },
      assignOne: () => {
        void (async () => {
          const ad = state.alertDrawer;
          if (!ad) return;
          if (!apiConnectedRef.current) {
            pushToast({
              tone: 'danger',
              title: 'Assign failed',
              msg: 'Not connected to the API.',
            });
            return;
          }
          const values = await openForm(editFormSpecs.assignAlert());
          if (!values) return;
          const assignee = formString(values, 'assignee').trim();
          const prev = state.alertsFull;
          setState((s) => {
            const next = {
              ...s,
              alertsFull: s.alertsFull.map((a) =>
                a.id === ad.id ? { ...a, assigned: assignee } : a,
              ),
              alertDrawer: null,
            };
            queueMicrotask(() => {
              if (!skipUrlSyncRef.current) syncUrl(next, 'replace');
            });
            return next;
          });
          try {
            await api.assignAlert(ad.id, assignee);
            pushToast({
              tone: 'success',
              title: 'Assigned',
              msg: `${ad.id} → ${assignee}`,
            });
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Request failed';
            pushToast({ tone: 'danger', title: 'Assign failed', msg });
            setState((cur) => ({ ...cur, alertsFull: prev }));
          }
        })();
      },
      toggleRule: (name) => {
        setState((s) => {
          const rule = s.alertRules.find((r) => r.name === name);
          if (!rule) return s;
          if (!s.apiConnected || !rule.id) {
            queueMicrotask(() =>
              pushToast({
                tone: 'danger',
                title: 'Toggle failed',
                msg: !s.apiConnected
                  ? 'Not connected to the API.'
                  : 'Rule has no API id.',
              }),
            );
            return s;
          }
          const nextActive = !rule.active;
          const prev = s.alertRules;
          void api
            .updateAlertRule(rule.id, {
              name: rule.name,
              ruleType: rule.ruleType || 'overspeed',
              threshold: rule.threshold ?? 120,
              active: nextActive,
            })
            .then(() =>
              pushToast({
                tone: 'success',
                title: nextActive ? 'Rule enabled' : 'Rule disabled',
                msg: name,
              }),
            )
            .catch((err) => {
              const msg = err instanceof Error ? err.message : 'Request failed';
              pushToast({ tone: 'danger', title: 'Toggle failed', msg });
              setState((cur) => ({ ...cur, alertRules: prev }));
            });
          return {
            ...s,
            alertRules: s.alertRules.map((r) =>
              r.name === name ? { ...r, active: nextActive } : r,
            ),
          };
        });
      },
      deleteRule: (id) => {
        setState((s) => {
          if (!s.apiConnected) {
            queueMicrotask(() =>
              pushToast({
                tone: 'danger',
                title: 'Delete failed',
                msg: 'Not connected to the API.',
              }),
            );
            return s;
          }
          const rule = s.alertRules.find((r) => r.id === id);
          if (!rule) return s;
          const prev = s.alertRules;
          void api
            .deleteAlertRule(id)
            .then(() =>
              pushToast({
                tone: 'success',
                title: 'Rule deleted',
                msg: rule.name,
              }),
            )
            .catch((err) => {
              const msg = err instanceof Error ? err.message : 'Request failed';
              pushToast({ tone: 'danger', title: 'Delete failed', msg });
              setState((cur) => ({ ...cur, alertRules: prev }));
            });
          return {
            ...s,
            alertRules: s.alertRules.filter((r) => r.id !== id),
          };
        });
      },
      setDetailTab: (detailTab) => setState((s) => ({ ...s, detailTab })),
      togglePlay: () => {
        setState((s) => {
          if (s.playing) {
            queueMicrotask(stopPlay);
            return s;
          }
          queueMicrotask(startPlay);
          return s;
        });
      },
      seek: (v) => {
        stopPlay();
        setState((s) => ({ ...s, playT: Number(v) }));
      },
      cyclePlaySpeed: () => {
        const o = [1, 2, 4];
        setState((s) => {
          const i = o.indexOf(s.playSpeed || 1);
          return { ...s, playSpeed: o[(i + 1) % o.length]! };
        });
      },
      setVehicles: (updater) =>
        setState((s) => ({ ...s, vehicles: updater(s.vehicles) })),
      setGeofences: (updater) =>
        setState((s) => ({ ...s, geofences: updater(s.geofences) })),
      bumpTick: () => setState((s) => ({ ...s, tick: s.tick + 1 })),
      refreshCatalog,
      refreshVehicles,
      refreshDevices,
      refreshGeofences,
      refreshAlerts,
      login,
      completeMfaLogin,
      completeMfaEnroll,
      finishPendingMfaEnroll,
      signup,
      completeSsoLogin,
      logout,
      switchOrg,
      openForm,
      confirm,
      prompt,
      shareLink,
    };

    return { ...state, ...actions };
  }, [
    state,
    navigate,
    goDetail,
    pushToast,
    startPlay,
    stopPlay,
    refreshCatalog,
    refreshVehicles,
    refreshDevices,
    refreshGeofences,
    refreshAlerts,
    login,
    completeMfaLogin,
    completeMfaEnroll,
    finishPendingMfaEnroll,
    signup,
    completeSsoLogin,
    logout,
    switchOrg,
    openForm,
    confirm,
    prompt,
    shareLink,
  ]);

  return (
    <OstoulContext.Provider value={value}>
      {children}
      <FormModal
        open={!!formSpec}
        spec={formSpec}
        vehicles={state.vehicles}
        catalog={state.catalog}
        refreshCatalog={refreshCatalog}
        onClose={closeFormModal}
        onSubmit={handleFormSubmit}
      />
      <AppDialog
        options={dialogOptions}
        onClose={dismissDialog}
        onConfirm={handleDialogConfirm}
        onPromptSubmit={handlePromptSubmit}
      />
    </OstoulContext.Provider>
  );
}

export function useOstoul(): OstoulContextValue {
  const ctx = useContext(OstoulContext);
  if (!ctx) throw new Error('useOstoul must be used within OstoulProvider');
  return ctx;
}
