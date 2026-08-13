import type {
  Alert,
  AlertRule,
  AlertSeverity,
  ApiKey,
  AppView,
  AuditEntry,
  Density,
  Device,
  Driver,
  OtaCampaign,
  StatCard,
  ThemeMode,
  Toast,
  Trip,
  User,
  Vehicle,
  WorkOrder,
} from '../data/types';
import type {
  Asset,
  CoPair,
  ComplianceDoc,
  DeviceModel,
  FeatureFlag,
  FirmwareRelease,
  Geofence,
  GdprRequest,
  IftaCrossing,
  Site,
  SsoConnection,
  VehicleClass,
  VehicleGroup,
  Webhook,
} from '../data/domains';
import type { ApiOverviewStats, AuthUser } from '../lib/api/client';
import { emptyCatalog, type CatalogSlice } from './catalogLoaders';

export type AuthStatus = 'checking' | 'unauthenticated' | 'authenticated';
export type AlertTab = 'active' | 'acknowledged' | 'resolved' | 'rules';
export type AlertViewMode = 'table' | 'timeline';
export type MapTimeWindow = 'all' | '15m';

/** Subscription snapshot used for trial banner / Billing (IPC W10). */
export type BillingSnapshot = {
  plan: string;
  status: string;
  trialEndsAt?: string;
  trialDaysLeft?: number;
  checkoutAvailable?: boolean;
};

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
  mapGroup: string;
  mapTimeWindow: MapTimeWindow;
  heatmap: boolean;
  follow: boolean;
  /** When true, live-map vehicle points are clustered at low zoom. */
  cluster: boolean;
  listOpen: boolean;
  detail: Record<string, unknown> | null;
  listQuery: string;
  listPage: number;
  listPageSize: number;
  listTotal: number;
  listFilters: Record<string, string>;
  loading: boolean;
  alertTab: AlertTab;
  alertQuery: string;
  alertSeverity: AlertSeverity | 'all';
  alertType: string;
  alertAutoRefresh: boolean;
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
  trips: Trip[];
  devices: Device[];
  geofences: Geofence[];
  overviewStats: ApiOverviewStats | null;
  overviewStatCards: StatCard[];
  authStatus: AuthStatus;
  apiConnected: boolean;
  apiUser: AuthUser | null;
  apiUserEmail: string | null;
  notificationPrefs: { email: boolean; sms: boolean; webpush: boolean };
  notifyProviders: { email: boolean; sms: boolean; webpush: boolean };
  entitlements: string[];
  billing: BillingSnapshot | null;
  plateByVehicle: Record<string, string>;
  catalog: CatalogSlice;
  hydrated: {
    trips: boolean;
    devices: boolean;
    geofences: boolean;
    alerts: boolean;
  } & Record<keyof CatalogSlice, boolean>;
}

export function emptyHydrated(): OstoulState['hydrated'] {
  const c = emptyCatalog();
  const h = {
    trips: false,
    devices: false,
    geofences: false,
    alerts: false,
  } as OstoulState['hydrated'];
  for (const k of Object.keys(c) as (keyof CatalogSlice)[]) h[k] = false;
  return h;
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
  mapGroup: 'all',
  mapTimeWindow: 'all',
  heatmap: false,
  follow: false,
  cluster: true,
  listOpen: true,
  detail: null,
  listQuery: '',
  listPage: 1,
  listPageSize: 10,
  listTotal: 0,
  listFilters: {},
  loading: false,
  alertTab: 'active',
  alertQuery: '',
  alertSeverity: 'all',
  alertType: 'all',
  alertAutoRefresh: true,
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
  trips: [],
  devices: [],
  geofences: [],
  overviewStats: null,
  overviewStatCards: [],
  authStatus: 'checking',
  apiConnected: false,
  apiUser: null,
  apiUserEmail: null,
  notificationPrefs: { email: false, sms: false, webpush: false },
  notifyProviders: { email: false, sms: false, webpush: false },
  entitlements: [],
  billing: null,
  plateByVehicle: {},
  catalog: emptyCatalog(),
  hydrated: emptyHydrated(),
});

export type DetailEntity =
  | Trip
  | Vehicle
  | Driver
  | Device
  | OtaCampaign
  | WorkOrder
  | User
  | ApiKey
  | AuditEntry
  | Asset
  | VehicleClass
  | VehicleGroup
  | CoPair
  | Site
  | ComplianceDoc
  | IftaCrossing
  | Webhook
  | DeviceModel
  | FirmwareRelease
  | FeatureFlag
  | GdprRequest
  | SsoConnection
  | Record<string, unknown>;
