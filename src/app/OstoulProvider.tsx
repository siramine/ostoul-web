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
import { alertRules as seedRules, alertsFull as seedAlerts } from '../data/catalog';
import { vehicles as seedVehicles } from '../data/fleet';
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
import { initialOstoulState, type OstoulState } from './state';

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
  bumpTick: () => void;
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
    const base = initialOstoulState(seedVehicles, seedAlerts, seedRules);
    return { ...base, theme: readStoredTheme() };
  });
  const playRef = useRef<number | null>(null);
  const loadRef = useRef<number | null>(null);
  const toastTimers = useRef<Map<number, number>>(new Map());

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
    const sim = window.setInterval(() => {
      setState((s) => {
        if (s.view !== 'overview' && s.view !== 'map') {
          return s;
        }
        const vehicles = s.vehicles.map((veh) => {
          if (veh.status !== 'moving') return veh;
          const next = { ...veh };
          const rad = (next.heading * Math.PI) / 180;
          next.x += Math.cos(rad) * 0.5;
          next.y += Math.sin(rad) * 0.45;
          if (next.x < 5) {
            next.x = 5;
            next.heading = 180 - next.heading;
          }
          if (next.x > 62) {
            next.x = 62;
            next.heading = 180 - next.heading;
          }
          if (next.y < 6) {
            next.y = 6;
            next.heading = -next.heading;
          }
          if (next.y > 92) {
            next.y = 92;
            next.heading = -next.heading;
          }
          next.speed = Math.max(
            28,
            Math.min(118, next.speed + (Math.random() * 8 - 4)),
          );
          return next;
        });
        return { ...s, vehicles, tick: s.tick + 1 };
      });
    }, 1500);
    return () => clearInterval(sim);
  }, []);

  useEffect(() => {
    const inject = window.setInterval(() => {
      setState((s) => {
        const tmpl: Array<[Alert['sev'], string]> = [
          ['warning', 'Speeding · 121 km/h'],
          ['critical', 'Harsh braking'],
          ['warning', 'Idle over 15 min'],
          ['info', 'Ignition on'],
          ['warning', 'Geofence entry · DC Zone'],
          ['critical', 'Rapid acceleration'],
        ];
        const t = tmpl[Math.floor(Math.random() * tmpl.length)]!;
        const vh = s.vehicles[Math.floor(Math.random() * s.vehicles.length)]!;
        const id = `AL-${2292 + s.alertsFull.length}`;
        const alert: Alert = {
          id,
          sev: t[0],
          type: t[1],
          plate: vh.plate,
          driver: vh.driver,
          city: vh.city,
          location: vh.addr,
          time: 'just now',
          status: 'active',
          assigned: null,
          ago: 'just now',
        };
        const alertsFull = [alert, ...s.alertsFull].slice(0, 44);
        return { ...s, alertsFull };
      });
      pushToast({
        tone: 'info',
        title: 'New alert',
        msg: 'A live alert was injected into the feed.',
      });
    }, 1500 * 8);
    return () => clearInterval(inject);
  }, [pushToast]);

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

  const value = useMemo<OstoulContextValue>(() => {
    const actions: OstoulActions = {
      navigate,
      goDetail,
      openTrip: (t) => goDetail('trip', { ...t, crumb: t.id }),
      openVehicleDetail: (v) => goDetail('vehicle', { ...v, crumb: v.plate }),
      openDriver: (d) => goDetail('driver', { ...d, crumb: d.name }),
      openDevice: (d) => goDetail('device', { ...d, crumb: d.serial }),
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
      ackSel: () =>
        setState((s) => {
          const alertsFull = s.alertsFull.map((a) =>
            s.alertSel.includes(a.id) ? { ...a, status: 'acknowledged' as const } : a,
          );
          queueMicrotask(() =>
            pushToast({
              tone: 'success',
              title: 'Acknowledged',
              msg: `${s.alertSel.length} alert(s) acknowledged.`,
            }),
          );
          return { ...s, alertsFull, alertSel: [] };
        }),
      resolveSel: () =>
        setState((s) => {
          const alertsFull = s.alertsFull.map((a) =>
            s.alertSel.includes(a.id) ? { ...a, status: 'resolved' as const } : a,
          );
          queueMicrotask(() =>
            pushToast({
              tone: 'success',
              title: 'Resolved',
              msg: `${s.alertSel.length} alert(s) resolved.`,
            }),
          );
          return { ...s, alertsFull, alertSel: [] };
        }),
      ackOne: () =>
        setState((s) => {
          const ad = s.alertDrawer;
          if (!ad) return s;
          queueMicrotask(() =>
            pushToast({
              tone: 'success',
              title: 'Acknowledged',
              msg: `${ad.id} acknowledged.`,
            }),
          );
          return {
            ...s,
            alertsFull: s.alertsFull.map((a) =>
              a.id === ad.id ? { ...a, status: 'acknowledged' as const } : a,
            ),
            alertDrawer: null,
          };
        }),
      resolveOne: () =>
        setState((s) => {
          const ad = s.alertDrawer;
          if (!ad) return s;
          queueMicrotask(() =>
            pushToast({
              tone: 'success',
              title: 'Resolved',
              msg: `${ad.id} resolved.`,
            }),
          );
          return {
            ...s,
            alertsFull: s.alertsFull.map((a) =>
              a.id === ad.id ? { ...a, status: 'resolved' as const } : a,
            ),
            alertDrawer: null,
          };
        }),
      assignOne: () =>
        setState((s) => {
          const ad = s.alertDrawer;
          if (!ad) return s;
          queueMicrotask(() =>
            pushToast({ tone: 'info', title: 'Assigned', msg: 'Assigned to you.' }),
          );
          const next = { ...ad, assigned: 'Amine Kaabouch' };
          return {
            ...s,
            alertsFull: s.alertsFull.map((a) => (a.id === ad.id ? next : a)),
            alertDrawer: next,
            tick: s.tick + 1,
          };
        }),
      toggleRule: (name) =>
        setState((s) => ({
          ...s,
          alertRules: s.alertRules.map((r) =>
            r.name === name ? { ...r, active: !r.active } : r,
          ),
          tick: s.tick + 1,
        })),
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
      bumpTick: () => setState((s) => ({ ...s, tick: s.tick + 1 })),
    };

    return { ...state, ...actions };
  }, [state, navigate, goDetail, pushToast, startPlay, stopPlay]);

  return (
    <OstoulContext.Provider value={value}>{children}</OstoulContext.Provider>
  );
}

export function useOstoul(): OstoulContextValue {
  const ctx = useContext(OstoulContext);
  if (!ctx) throw new Error('useOstoul must be used within OstoulProvider');
  return ctx;
}
