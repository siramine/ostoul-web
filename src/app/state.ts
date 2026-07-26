import type {
  Alert,
  AlertRule,
  AppView,
  Density,
  Device,
  Driver,
  OtaCampaign,
  ThemeMode,
  Toast,
  Trip,
  Vehicle,
} from '../data/types';

export type AlertTab = 'active' | 'acknowledged' | 'resolved' | 'rules';
export type AlertViewMode = 'table' | 'timeline';

export interface OstoulState {
  view: AppView;
  density: Density;
  theme: ThemeMode;
  cmdk: boolean;
  cmdkQuery: string;
  drawer: Vehicle | null;
  toasts: Array<Toast & { id: number }>;
  tick: number;
  selected: string | null;
  mapQuery: string;
  mapStatus: string;
  heatmap: boolean;
  follow: boolean;
  listOpen: boolean;
  detail: Record<string, unknown> | null;
  listQuery: string;
  loading: boolean;
  alertTab: AlertTab;
  alertQuery: string;
  alertSel: string[];
  alertView: AlertViewMode;
  alertDrawer: Alert | null;
  playT: number;
  playing: boolean;
  playSpeed: number;
  detailTab: string;
  vehicles: Vehicle[];
  alertsFull: Alert[];
  alertRules: AlertRule[];
}

export const initialOstoulState = (
  vehicles: Vehicle[],
  alertsFull: Alert[],
  alertRules: AlertRule[],
): OstoulState => ({
  view: 'overview',
  density: 'operational',
  theme: 'light',
  cmdk: false,
  cmdkQuery: '',
  drawer: null,
  toasts: [],
  tick: 0,
  selected: null,
  mapQuery: '',
  mapStatus: 'all',
  heatmap: false,
  follow: false,
  listOpen: true,
  detail: null,
  listQuery: '',
  loading: false,
  alertTab: 'active',
  alertQuery: '',
  alertSel: [],
  alertView: 'table',
  alertDrawer: null,
  playT: 0,
  playing: false,
  playSpeed: 1,
  detailTab: 'overview',
  vehicles: vehicles.map((v) => ({ ...v })),
  alertsFull: alertsFull.map((a) => ({ ...a })),
  alertRules: alertRules.map((r) => ({ ...r })),
});

export type DetailEntity = Trip | Vehicle | Driver | Device | OtaCampaign | Record<string, unknown>;
