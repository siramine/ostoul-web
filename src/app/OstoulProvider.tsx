import {
  createContext,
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
import type { Geofence } from '../data/domains';
import { api, clearSession, loginWithCredentials, restoreSession } from '../lib/api/client';
import type { AuthUser } from '../lib/api/client';
import { FormModal } from '../components/overlays/FormModal';
import type { FormSpec, FormValues } from '../lib/forms/types';
import { editFormSpecs } from '../lib/forms/specs';
import {
  bootstrapCoreFromApi,
  loadAlertsFromApi,
  loadAlertRulesFromApi,
  loadDevicesFromApi,
  loadGeofencesFromApi,
  loadTripsFromApi,
  platesFromVehicles,
  refreshPositionsOnto,
} from './bootstrapApi';
import {
  catalogKeysForView,
  emptyCatalog,
  fetchCatalogKey,
  type CatalogKey,
} from './catalogLoaders';
import { emptyHydrated, initialOstoulState, type OstoulState } from './state';
import { overviewToStatCards } from '../lib/api/overview';
import { mapDevice, mapTrip, mapVehicle } from '../lib/api/mappers';

const THEME_KEY = 'ostoul-theme';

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
  openVehicleDetail: (v: Vehicle) => void;
  openDriver: (d: Driver) => void;
  openDevice: (d: Device) => void;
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
  pushToast: PushToast;
  setListQuery: (q: string) => void;
  setMapQuery: (q: string) => void;
  setMapStatus: (s: string) => void;
  toggleListOpen: () => void;
  toggleHeatmap: () => void;
  toggleFollow: () => void;
  setSelected: (id: string | null) => void;
  setAlertTab: (tab: OstoulState['alertTab']) => void;
  setAlertQuery: (q: string) => void;
  setAlertView: (v: OstoulState['alertView']) => void;
  toggleAlertSel: (id: string) => void;
  setAlertSel: (ids: string[]) => void;
  ackSel: () => void;
  resolveSel: () => void;
  ackOne: () => void;
  resolveOne: () => void;
  assignOne: () => void;
  toggleRule: (name: string) => void;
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
  logout: () => Promise<void>;
  openForm: (spec: FormSpec) => Promise<FormValues | null>;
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

export function OstoulProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(() => {
    // Start empty — do not flash mock fleet data before API bootstrap finishes.
    const base = initialOstoulState([], [], []);
    return { ...base, theme: readStoredTheme(), loading: true };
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

  const formResolveRef = useRef<((values: FormValues | null) => void) | null>(
    null,
  );
  const [formSpec, setFormSpec] = useState<FormSpec | null>(null);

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

  const pushToast = useCallback<PushToast>((t) => {
    const id = Date.now() + Math.random();
    setState((s) => ({ ...s, toasts: [...s.toasts, { id, ...t }] }));
    const timer = window.setTimeout(() => {
      setState((s) => ({ ...s, toasts: s.toasts.filter((x) => x.id !== id) }));
      toastTimers.current.delete(id);
    }, 3200);
    toastTimers.current.set(id, timer);
  }, []);

  const navigate = useCallback((view: AppView) => {
    if (playRef.current) {
      clearInterval(playRef.current);
      playRef.current = null;
    }
    if (loadRef.current) clearTimeout(loadRef.current);
    setState((s) => ({
      ...s,
      view,
      drawer: null,
      cmdk: false,
      listQuery: '',
      loading: true,
      playing: false,
      detail: view === s.view ? s.detail : null,
    }));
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
    setState((s) => ({
      ...s,
      view,
      detail,
      drawer: null,
      cmdk: false,
      loading: true,
      playT: 0,
      playing: false,
      detailTab: 'overview',
    }));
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
    (data: Awaited<ReturnType<typeof bootstrapCoreFromApi>>, user: AuthUser) => {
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
        plateByVehicle: data.plateByVehicle,
        catalog: emptyCatalog(),
        hydrated: emptyHydrated(),
        loading: false,
      }));
    },
    [],
  );

  const loadFleetForUser = useCallback(
    async (user: AuthUser) => {
      const data = await bootstrapCoreFromApi(user);
      applyBootstrapped(data, user);
      pushToast({
        tone: 'success',
        title: 'Connected to Ostoul API',
        msg: `Signed in as ${user.email}`,
      });
    },
    [applyBootstrapped, pushToast],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const user = await restoreSession();
        if (cancelled) return;
        if (!user) {
          setState((s) => ({
            ...s,
            authStatus: 'unauthenticated',
            apiConnected: false,
            apiUser: null,
            apiUserEmail: null,
            loading: false,
          }));
          return;
        }
        setState((s) => ({
          ...s,
          authStatus: 'authenticated',
          apiUser: user,
          apiUserEmail: user.email,
          loading: true,
        }));
        const data = await bootstrapCoreFromApi(user);
        if (cancelled) return;
        applyBootstrapped(data, user);
        pushToast({
          tone: 'success',
          title: 'Connected to Ostoul API',
          msg: `Signed in as ${user.email}`,
        });
      } catch (err) {
        if (cancelled) return;
        const token = (() => {
          try {
            return localStorage.getItem('ostoul_token');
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
          return;
        }
        const msg = err instanceof Error ? err.message : 'API unavailable';
        pushToast({
          tone: 'danger',
          title: 'Failed to load fleet data',
          msg: `${msg}. Start the API and run make seed.`,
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
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyBootstrapped, pushToast]);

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
        } catch (err) {
          if (!cancelled) fail('Failed to load trips', err);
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
          if (!cancelled) fail('Failed to load devices', err);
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
          if (!cancelled) fail('Failed to load geofences', err);
        }
      }

      if (state.view === 'alerts' && !h.alerts) {
        try {
          const [alerts, alertRules] = await Promise.all([
            loadAlertsFromApi(plates, 50),
            loadAlertRulesFromApi(),
          ]);
          if (cancelled) return;
          setState((s) => ({
            ...s,
            alertsFull: alerts,
            alertRules,
            hydrated: { ...s.hydrated, alerts: true },
          }));
        } catch (err) {
          if (!cancelled) fail('Failed to load alerts', err);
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
        } catch (err) {
          if (!cancelled) fail(`Failed to load ${key}`, err);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [state.apiConnected, state.authStatus, state.view, pushToast]);

  // Poll only what the current screen needs.
  useEffect(() => {
    if (!state.apiConnected) return;
    let pollFailNotified = false;
    const poll = window.setInterval(() => {
      void (async () => {
        try {
          const view = viewRef.current;
          const needsPositions =
            view === 'overview' || view === 'map' || view === 'vehicles';
          const needsStats = view === 'overview';
          const needsAlerts = view === 'overview' || view === 'alerts';

          if (!needsPositions && !needsStats && !needsAlerts) return;

          let updated = vehiclesRef.current;
          if (needsPositions) {
            updated = await refreshPositionsOnto(vehiclesRef.current);
            if (!apiConnectedRef.current) return;
          }

          let stats = null as Awaited<ReturnType<typeof api.overviewStats>> | null;
          if (needsStats) {
            stats = await api.overviewStats();
            if (!apiConnectedRef.current) return;
          }

          let alertsFull: Alert[] | null = null;
          if (needsAlerts) {
            const pageSize = view === 'alerts' ? 50 : 12;
            alertsFull = await loadAlertsFromApi(platesRef.current, pageSize);
            if (!apiConnectedRef.current) return;
          }

          pollFailNotified = false;
          setState((s) => {
            const next: typeof s = { ...s, tick: s.tick + 1 };
            if (needsPositions) {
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
            if (alertsFull) next.alertsFull = alertsFull;
            return next;
          });
        } catch (err) {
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
        setState((s) => ({
          ...s,
          cmdk: false,
          drawer: null,
          alertDrawer: null,
        }));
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
    const page = await api.listVehicles();
    const plateByVehicle = platesFromVehicles(page.items || []);
    let vehicles = (page.items || []).map((v) =>
      mapVehicle(v, {
        fleetName: v.fleetId || undefined,
        deviceSerial: v.deviceId || undefined,
      }),
    );
    vehicles = await refreshPositionsOnto(vehicles);
    setState((s) => ({
      ...s,
      vehicles,
      plateByVehicle,
    }));
  }, []);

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
    const [alerts, alertRules] = await Promise.all([
      loadAlertsFromApi(platesRef.current, 50),
      loadAlertRulesFromApi(),
    ]);
    setState((s) => ({
      ...s,
      alertsFull: alerts,
      alertRules,
      hydrated: { ...s.hydrated, alerts: true },
    }));
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const user = await loginWithCredentials(email, password);
      setState((s) => ({
        ...s,
        authStatus: 'authenticated',
        apiUser: user,
        apiUserEmail: user.email,
        loading: true,
      }));
      try {
        await loadFleetForUser(user);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'API unavailable';
        pushToast({
          tone: 'danger',
          title: 'Failed to load fleet data',
          msg: `${msg}. Start the API and run make seed.`,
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

  const value = useMemo<OstoulContextValue>(() => {
    const actions: OstoulActions = {
      navigate,
      goDetail,
      openTrip: (t) => {
        goDetail('trip', { ...t, crumb: t.id });
        if (!apiConnectedRef.current) return;
        void api
          .getTrip(t.id)
          .then((raw) => {
            const mapped = mapTrip(raw, platesRef.current);
            setState((s) => {
              if (s.view !== 'trip') return s;
              return {
                ...s,
                detail: { ...s.detail, ...mapped, crumb: mapped.id },
              };
            });
          })
          .catch(() => {});
      },
      openVehicleDetail: (v) => {
        goDetail('vehicle', { ...v, crumb: v.plate });
        if (!apiConnectedRef.current) return;
        void api
          .getVehicle(v.id)
          .then((raw) => {
            const mapped = mapVehicle(raw, {
              fleetName: raw.fleetId || v.group,
              deviceSerial: raw.deviceId || v.device,
              driverName: v.driver,
            });
            setState((s) => {
              if (s.view !== 'vehicle') return s;
              return {
                ...s,
                detail: {
                  ...s.detail,
                  ...mapped,
                  driver: mapped.driver || v.driver,
                  group: mapped.group || v.group,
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
        void api
          .getDriver(d.id)
          .then((raw) => {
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
                  vehicle: String(raw.vehiclePlate ?? d.vehicle),
                  safety: Number(raw.safety ?? d.safety),
                  lastTrip: String(raw.lastTrip ?? d.lastTrip),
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
        void api
          .getDevice(deviceId)
          .then((raw) => {
            const mapped = mapDevice(raw, platesRef.current);
            setState((s) => {
              if (s.view !== 'device') return s;
              return {
                ...s,
                detail: { ...s.detail, ...mapped, crumb: mapped.serial },
              };
            });
          })
          .catch(() => {});
      },
      openOta: (c) => goDetail('otaDetail', { ...c, crumb: c.id }),
      openVehicle: (v) => setState((s) => ({ ...s, drawer: v, cmdk: false })),
      openAlert: (a) => setState((s) => ({ ...s, alertDrawer: a })),
      closeDrawer: () => setState((s) => ({ ...s, drawer: null })),
      closeAlertDrawer: () => setState((s) => ({ ...s, alertDrawer: null })),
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
      pushToast,
      setListQuery: (q) => setState((s) => ({ ...s, listQuery: q })),
      setMapQuery: (q) => setState((s) => ({ ...s, mapQuery: q })),
      setMapStatus: (mapStatus) => setState((s) => ({ ...s, mapStatus })),
      toggleListOpen: () =>
        setState((s) => ({ ...s, listOpen: !s.listOpen })),
      toggleHeatmap: () => setState((s) => ({ ...s, heatmap: !s.heatmap })),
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
      setSelected: (id) => setState((s) => ({ ...s, selected: id })),
      setAlertTab: (alertTab) =>
        setState((s) => ({ ...s, alertTab, alertSel: [] })),
      setAlertQuery: (alertQuery) => setState((s) => ({ ...s, alertQuery })),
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
          void api
            .bulkAcknowledge(ids)
            .then(() =>
              pushToast({
                tone: 'success',
                title: 'Acknowledged',
                msg: `${ids.length} alert(s) acknowledged.`,
              }),
            )
            .catch((err) => {
              const msg = err instanceof Error ? err.message : 'Request failed';
              pushToast({ tone: 'danger', title: 'Acknowledge failed', msg });
              setState((cur) => ({ ...cur, alertsFull: prev }));
            });
          return {
            ...s,
            alertsFull: s.alertsFull.map((a) =>
              ids.includes(a.id) ? { ...a, status: 'acknowledged' as const } : a,
            ),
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
          void api
            .bulkResolve(ids)
            .then(() =>
              pushToast({
                tone: 'success',
                title: 'Resolved',
                msg: `${ids.length} alert(s) resolved.`,
              }),
            )
            .catch((err) => {
              const msg = err instanceof Error ? err.message : 'Request failed';
              pushToast({ tone: 'danger', title: 'Resolve failed', msg });
              setState((cur) => ({ ...cur, alertsFull: prev }));
            });
          return {
            ...s,
            alertsFull: s.alertsFull.map((a) =>
              ids.includes(a.id) ? { ...a, status: 'resolved' as const } : a,
            ),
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
          void api
            .acknowledgeAlert(ad.id)
            .then(() =>
              pushToast({
                tone: 'success',
                title: 'Acknowledged',
                msg: `${ad.id} acknowledged.`,
              }),
            )
            .catch((err) => {
              const msg = err instanceof Error ? err.message : 'Request failed';
              pushToast({ tone: 'danger', title: 'Acknowledge failed', msg });
              setState((cur) => ({
                ...cur,
                alertsFull: prev,
                alertDrawer: ad,
              }));
            });
          return {
            ...s,
            alertsFull: s.alertsFull.map((a) =>
              a.id === ad.id ? { ...a, status: 'acknowledged' as const } : a,
            ),
            alertDrawer: null,
          };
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
          void api
            .resolveAlert(ad.id)
            .then(() =>
              pushToast({
                tone: 'success',
                title: 'Resolved',
                msg: `${ad.id} resolved.`,
              }),
            )
            .catch((err) => {
              const msg = err instanceof Error ? err.message : 'Request failed';
              pushToast({ tone: 'danger', title: 'Resolve failed', msg });
              setState((cur) => ({
                ...cur,
                alertsFull: prev,
                alertDrawer: ad,
              }));
            });
          return {
            ...s,
            alertsFull: s.alertsFull.map((a) =>
              a.id === ad.id ? { ...a, status: 'resolved' as const } : a,
            ),
            alertDrawer: null,
          };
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
          const assignee = values.assignee.trim();
          const prev = state.alertsFull;
          setState((s) => ({
            ...s,
            alertsFull: s.alertsFull.map((a) =>
              a.id === ad.id ? { ...a, assigned: assignee } : a,
            ),
            alertDrawer: null,
          }));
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
      logout,
      openForm,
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
    logout,
    openForm,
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
    </OstoulContext.Provider>
  );
}

export function useOstoul(): OstoulContextValue {
  const ctx = useContext(OstoulContext);
  if (!ctx) throw new Error('useOstoul must be used within OstoulProvider');
  return ctx;
}
