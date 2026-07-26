/** Fleet-adjacent domain mock data — Atlas Transport / Morocco */

import type { MetaTriple } from './types';

export type AssetStatus = 'active' | 'idle' | 'maintenance' | 'retired';

export interface Asset {
  id: string;
  name: string;
  type: string;
  plate?: string;
  assignedVehicle?: string;
  site: string;
  status: AssetStatus;
}

export interface VehicleClass {
  id: string;
  name: string;
  capacity: string;
  fuelType: string;
  markerColor: string;
  vehicleCount: number;
}

export interface VehicleGroup {
  id: string;
  name: string;
  parent?: string;
  manager: string;
  vehicleCount: number;
  region: string;
}

export type CoPairStatus = 'active' | 'scheduled' | 'ended';

export interface CoPair {
  id: string;
  primaryDriver: string;
  coDriver: string;
  vehicle: string;
  effectiveFrom: string;
  effectiveTo?: string;
  status: CoPairStatus;
}

export type SiteType = 'depot' | 'hub' | 'port' | 'yard' | 'office';

export interface Site {
  id: string;
  name: string;
  type: SiteType;
  address: string;
  city: string;
  contact: string;
  vehiclesPresent: number;
  hours: string;
  lat: number;
  lng: number;
  /** @deprecated Prefer lat/lng. */
  x: number;
  /** @deprecated Prefer lat/lng. */
  y: number;
}

export type GeofenceShape = 'polygon' | 'circle';

export interface Geofence {
  id: string;
  name: string;
  category: string;
  shape: GeofenceShape;
  groups: string;
  entryRule: string;
  exitRule: string;
  active: boolean;
  lat: number;
  lng: number;
  /** @deprecated Prefer lat/lng. */
  x: number;
  /** @deprecated Prefer lat/lng. */
  y: number;
  /** Circle radius in meters when shape is circle. */
  radius?: number;
  /** Polygon ring when shape is polygon. */
  ring?: { lat: number; lng: number }[];
}

export interface Webhook {
  id: string;
  name: string;
  endpoint: string;
  events: string;
  active: boolean;
  successRate: number;
  lastDelivery: string;
  deliveries: number;
}

export interface DeviceModel {
  id: string;
  name: string;
  manufacturer: string;
  protocol: string;
  decoder: string;
  capabilities: string;
  firmwareCompat: string;
}

export type FirmwareRollout = 'draft' | 'staged' | 'rolling' | 'stable' | 'deprecated';

export interface FirmwareRelease {
  id: string;
  version: string;
  model: string;
  rollout: FirmwareRollout;
  size: string;
  released: string;
  notes: string;
}

export interface FeatureFlag {
  id: string;
  name: string;
  env: string;
  enabled: boolean;
  rolloutPct: number;
  owner: string;
  updated: string;
}

export type GdprRequestType = 'export' | 'deletion';
export type GdprRequestStatus = 'queued' | 'processing' | 'completed' | 'held';

export interface GdprRequest {
  id: string;
  type: GdprRequestType;
  subject: string;
  status: GdprRequestStatus;
  requested: string;
  due: string;
}

export type ComplianceEntityType = 'driver' | 'vehicle';
export type ComplianceDocStatus = 'valid' | 'expiring' | 'expired' | 'missing';

export interface ComplianceDoc {
  id: string;
  entity: string;
  entityType: ComplianceEntityType;
  doc: string;
  expiry: string;
  status: ComplianceDocStatus;
}

export interface IftaCrossing {
  id: string;
  plate: string;
  fromJuris: string;
  toJuris: string;
  date: string;
  distance: number;
}

export type SsoProtocol = 'OIDC' | 'SAML';
export type SsoConnectionStatus = 'connected' | 'error' | 'draft';

export interface SsoConnection {
  id: string;
  name: string;
  protocol: SsoProtocol;
  status: SsoConnectionStatus;
  lastSync: string;
  usersProvisioned: number;
}

export const assets: Asset[] = [
  {
    id: 'a-1001',
    name: 'Reefer trailer RT-44',
    type: 'Refrigerated trailer',
    plate: 'TR-8821 | 6',
    assignedVehicle: '22841-B-1',
    site: 'Berrechid cold hub',
    status: 'active',
  },
  {
    id: 'a-1002',
    name: 'Flatbed FB-12',
    type: 'Flatbed trailer',
    plate: 'TR-4410 | 1',
    assignedVehicle: '51120-C-16',
    site: 'Tanger Med yard',
    status: 'active',
  },
  {
    id: 'a-1003',
    name: 'Liftgate kit LG-08',
    type: 'Liftgate',
    assignedVehicle: '45219-A-6',
    site: 'Casablanca Ain Sebaa',
    status: 'active',
  },
  {
    id: 'a-1004',
    name: 'Pallet jack fleet (×6)',
    type: 'Material handling',
    site: 'Rabat Agdal depot',
    status: 'idle',
  },
  {
    id: 'a-1005',
    name: 'Dry van DV-19',
    type: 'Dry van',
    plate: 'TR-9902 | 16',
    site: 'Marrakech yard',
    status: 'maintenance',
  },
  {
    id: 'a-1006',
    name: 'GPS antenna spare batch',
    type: 'Telematics part',
    site: 'Fez workshop',
    status: 'idle',
  },
  {
    id: 'a-1007',
    name: 'Curtain-side CS-03',
    type: 'Curtain trailer',
    plate: 'TR-2201 | 40',
    site: 'Casablanca port zone',
    status: 'retired',
  },
];

export const vehicleClasses: VehicleClass[] = [
  {
    id: 'cls-van',
    name: 'Cargo Van',
    capacity: '1.2 t · 8 m³',
    fuelType: 'Diesel',
    markerColor: '#c45c3e',
    vehicleCount: 42,
  },
  {
    id: 'cls-reefer',
    name: 'Refrigerated',
    capacity: '3.5 t · 14 m³',
    fuelType: 'Diesel',
    markerColor: '#3d7ea6',
    vehicleCount: 18,
  },
  {
    id: 'cls-semi',
    name: 'Semi-Trailer',
    capacity: '24 t · 90 m³',
    fuelType: 'Diesel',
    markerColor: '#6b5b4f',
    vehicleCount: 31,
  },
  {
    id: 'cls-box',
    name: 'Box Truck',
    capacity: '5 t · 22 m³',
    fuelType: 'Diesel',
    markerColor: '#8a6d3b',
    vehicleCount: 14,
  },
  {
    id: 'cls-electric',
    name: 'Urban EV',
    capacity: '800 kg · 6 m³',
    fuelType: 'Electric',
    markerColor: '#2d8a5e',
    vehicleCount: 6,
  },
];

export const vehicleGroups: VehicleGroup[] = [
  {
    id: 'grp-casa-metro',
    name: 'Casablanca Metro',
    manager: 'Fatima Zahraoui',
    vehicleCount: 58,
    region: 'Grand Casablanca',
  },
  {
    id: 'grp-coastal',
    name: 'Coastal Distribution',
    parent: 'Casablanca Metro',
    manager: 'Hassan Idrissi',
    vehicleCount: 24,
    region: 'Rabat–Salé–Kénitra',
  },
  {
    id: 'grp-atlas',
    name: 'Atlas Logistics',
    manager: 'Karim Tazi',
    vehicleCount: 37,
    region: 'Marrakech–Safi',
  },
  {
    id: 'grp-north',
    name: 'Northern Corridor',
    manager: 'Omar El Fassi',
    vehicleCount: 29,
    region: 'Tanger–Tétouan–Fez',
  },
  {
    id: 'grp-rabat-muni',
    name: 'Rabat Municipal',
    manager: 'Nadia Chraibi',
    vehicleCount: 12,
    region: 'Rabat prefecture',
  },
];

export const coPairs: CoPair[] = [
  {
    id: 'cp-01',
    primaryDriver: 'Karim Tazi',
    coDriver: 'Rachid Mansouri',
    vehicle: '51120-C-16',
    effectiveFrom: '2026-01-15',
    status: 'active',
  },
  {
    id: 'cp-02',
    primaryDriver: 'Youssef El Amrani',
    coDriver: 'Leila Bouziane',
    vehicle: '45219-A-6',
    effectiveFrom: '2026-03-01',
    effectiveTo: '2026-06-30',
    status: 'scheduled',
  },
  {
    id: 'cp-03',
    primaryDriver: 'Omar El Fassi',
    coDriver: 'Salma Bennani',
    vehicle: '77012-E-20',
    effectiveFrom: '2025-11-01',
    effectiveTo: '2026-02-28',
    status: 'ended',
  },
  {
    id: 'cp-04',
    primaryDriver: 'Rachid Mansouri',
    coDriver: 'Youssef El Amrani',
    vehicle: '28190-H-1',
    effectiveFrom: '2026-04-01',
    status: 'active',
  },
];

export const sites: Site[] = [
  {
    id: 'site-casa-depot',
    name: 'Ain Sebaa Depot',
    type: 'depot',
    address: 'Zone industrielle Ain Sebaa',
    city: 'Casablanca',
    contact: '+212 522 40 18 00',
    vehiclesPresent: 24,
    hours: '06:00 – 22:00',
    lat: 33.595,
    lng: -7.54,
    x: 22,
    y: 38,
  },
  {
    id: 'site-casa-hub',
    name: 'Berrechid Cross-dock',
    type: 'hub',
    address: 'Lotissement Logistique Berrechid',
    city: 'Berrechid',
    contact: '+212 522 55 91 20',
    vehiclesPresent: 11,
    hours: '24/7',
    lat: 33.265,
    lng: -7.58,
    x: 26,
    y: 42,
  },
  {
    id: 'site-tanger-port',
    name: 'Tanger Med Gate 4',
    type: 'port',
    address: 'Port Tanger Med, Terminal 4',
    city: 'Tangier',
    contact: '+212 539 39 80 00',
    vehiclesPresent: 8,
    hours: '24/7',
    lat: 35.89,
    lng: -5.5,
    x: 31,
    y: 12,
  },
  {
    id: 'site-rabat-office',
    name: 'Rabat HQ',
    type: 'office',
    address: 'Agdal, Avenue Annakhil',
    city: 'Rabat',
    contact: '+212 537 70 12 44',
    vehiclesPresent: 3,
    hours: '08:30 – 18:00',
    lat: 34.0,
    lng: -6.85,
    x: 24,
    y: 34,
  },
  {
    id: 'site-marrakech-yard',
    name: 'Marrakech South Yard',
    type: 'yard',
    address: "Route de l'Ourika, km 4",
    city: 'Marrakech',
    contact: '+212 524 33 88 10',
    vehiclesPresent: 6,
    hours: '07:00 – 20:00',
    lat: 31.61,
    lng: -7.98,
    x: 38,
    y: 58,
  },
  {
    id: 'site-fez-hub',
    name: 'Fez Inland Hub',
    type: 'hub',
    address: 'Bensouda industrial zone',
    city: 'Fez',
    contact: '+212 535 62 44 00',
    vehiclesPresent: 9,
    hours: '06:00 – 23:00',
    lat: 34.03,
    lng: -5.0,
    x: 41,
    y: 28,
  },
];

export const geofences: Geofence[] = [
  {
    id: 'geo-dc-casa',
    name: 'Casablanca DC Zone',
    category: 'Distribution center',
    shape: 'polygon',
    groups: 'Casablanca Metro',
    entryRule: 'Alert dispatcher',
    exitRule: 'Log trip segment',
    active: true,
    lat: 33.58,
    lng: -7.62,
    x: 23,
    y: 39,
  },
  {
    id: 'geo-port-tanger',
    name: 'Tanger Med quay',
    category: 'Port',
    shape: 'circle',
    groups: 'Northern Corridor',
    entryRule: 'Notify customs liaison',
    exitRule: 'Resume corridor timer',
    active: true,
    lat: 35.78,
    lng: -5.8,
    x: 31,
    y: 13,
    radius: 2000,
  },
  {
    id: 'geo-cold-berrechid',
    name: 'Berrechid cold store',
    category: 'Temperature',
    shape: 'polygon',
    groups: 'Coastal Distribution',
    entryRule: 'Start reefer monitor',
    exitRule: 'Stop reefer monitor',
    active: true,
    lat: 33.27,
    lng: -7.59,
    x: 26,
    y: 41,
  },
  {
    id: 'geo-rest-a2',
    name: 'A2 rest area · Meknès',
    category: 'Rest stop',
    shape: 'circle',
    groups: 'All groups',
    entryRule: 'Suggest break',
    exitRule: 'None',
    active: false,
    lat: 33.89,
    lng: -5.55,
    x: 36,
    y: 30,
    radius: 800,
  },
  {
    id: 'geo-agdal-depot',
    name: 'Agdal depot fence',
    category: 'Depot',
    shape: 'polygon',
    groups: 'Rabat Municipal',
    entryRule: 'Speed limit 15 km/h',
    exitRule: 'Speed limit restore',
    active: true,
    lat: 34.0,
    lng: -6.85,
    x: 24,
    y: 35,
  },
];

export const webhooks: Webhook[] = [
  {
    id: 'wh-01',
    name: 'ERP trip closure',
    endpoint: 'https://erp.atlas-transport.ma/hooks/trips',
    events: 'trip.completed, trip.interrupted',
    active: true,
    successRate: 99.2,
    lastDelivery: '2 min ago',
    deliveries: 18402,
  },
  {
    id: 'wh-02',
    name: 'Cold chain monitor',
    endpoint: 'https://cold.atlas-transport.ma/events',
    events: 'sensor.temp.high, geofence.entry',
    active: true,
    successRate: 97.8,
    lastDelivery: '18 min ago',
    deliveries: 9201,
  },
  {
    id: 'wh-03',
    name: 'Maintenance CMMS',
    endpoint: 'https://cmms.internal.ostoul.io/workorders',
    events: 'vehicle.critical, maintenance.due',
    active: false,
    successRate: 88.4,
    lastDelivery: '3 days ago',
    deliveries: 441,
  },
  {
    id: 'wh-04',
    name: 'Slack dispatch',
    endpoint: 'https://hooks.slack.com/services/T…/B…',
    events: 'alert.critical, alert.warning',
    active: true,
    successRate: 100,
    lastDelivery: '45 sec ago',
    deliveries: 55290,
  },
];

export const deviceModels: DeviceModel[] = [
  {
    id: 'mdl-ost-pro',
    name: 'Ostoul Pro OST-9',
    manufacturer: 'Ostoul Telematics',
    protocol: 'TCP / MQTT',
    decoder: 'ostoul-v3',
    capabilities: 'GPS, CAN, IO, BLE beacon',
    firmwareCompat: '3.8.x – 4.2.x',
  },
  {
    id: 'mdl-ost-lite',
    name: 'Ostoul Lite OST-6',
    manufacturer: 'Ostoul Telematics',
    protocol: 'TCP',
    decoder: 'ostoul-v2',
    capabilities: 'GPS, accelerometer',
    firmwareCompat: '3.2.x – 3.9.x',
  },
  {
    id: 'mdl-teltonika',
    name: 'FMC150',
    manufacturer: 'Teltonika',
    protocol: 'TCP',
    decoder: 'teltonika-avl',
    capabilities: 'GPS, CAN, 1-Wire',
    firmwareCompat: '03.28+',
  },
  {
    id: 'mdl-queclink',
    name: 'GV600M',
    manufacturer: 'Queclink',
    protocol: 'TCP / UDP',
    decoder: 'queclink-gv',
    capabilities: 'GPS, harsh events',
    firmwareCompat: 'R14.x',
  },
];

export const firmware: FirmwareRelease[] = [
  {
    id: 'fw-420',
    version: '4.2.0',
    model: 'Ostoul Pro OST-9',
    rollout: 'rolling',
    size: '2.4 MB',
    released: '2026-03-18',
    notes: 'CAN parser fix · improved idle detection',
  },
  {
    id: 'fw-418',
    version: '4.1.8',
    model: 'Ostoul Pro OST-9',
    rollout: 'stable',
    size: '2.3 MB',
    released: '2026-01-09',
    notes: 'Production baseline for Atlas fleet',
  },
  {
    id: 'fw-390',
    version: '3.9.0',
    model: 'Ostoul Lite OST-6',
    rollout: 'staged',
    size: '1.1 MB',
    released: '2026-02-22',
    notes: 'Staged to Coastal Distribution only',
  },
  {
    id: 'fw-320',
    version: '3.2.4',
    model: 'Ostoul Lite OST-6',
    rollout: 'deprecated',
    size: '980 KB',
    released: '2024-08-14',
    notes: 'End of support · upgrade required',
  },
  {
    id: 'fw-421-draft',
    version: '4.2.1-rc1',
    model: 'Ostoul Pro OST-9',
    rollout: 'draft',
    size: '2.4 MB',
    released: '—',
    notes: 'Lab validation · not for production',
  },
];

export const featureFlags: FeatureFlag[] = [
  {
    id: 'ff-heatmap',
    name: 'map.heatmap_v2',
    env: 'production',
    enabled: true,
    rolloutPct: 100,
    owner: 'Platform',
    updated: '2026-03-10',
  },
  {
    id: 'ff-copilot',
    name: 'dispatch.copilot_suggestions',
    env: 'production',
    enabled: true,
    rolloutPct: 35,
    owner: 'Operations',
    updated: '2026-04-01',
  },
  {
    id: 'ff-ifta',
    name: 'compliance.ifta_auto_file',
    env: 'production',
    enabled: false,
    rolloutPct: 0,
    owner: 'Compliance',
    updated: '2026-02-14',
  },
  {
    id: 'ff-sso-scim',
    name: 'admin.scim_group_sync',
    env: 'staging',
    enabled: true,
    rolloutPct: 100,
    owner: 'IT Security',
    updated: '2026-03-28',
  },
];

export const gdprRequests: GdprRequest[] = [
  {
    id: 'gdpr-104',
    type: 'export',
    subject: 'Salma Bennani (driver)',
    status: 'completed',
    requested: '2026-03-12',
    due: '2026-04-11',
  },
  {
    id: 'gdpr-105',
    type: 'deletion',
    subject: 'Former contractor · dispatch',
    status: 'processing',
    requested: '2026-03-29',
    due: '2026-04-28',
  },
  {
    id: 'gdpr-106',
    type: 'export',
    subject: 'Vehicle 33450-D-6 history',
    status: 'queued',
    requested: '2026-04-02',
    due: '2026-05-02',
  },
  {
    id: 'gdpr-107',
    type: 'deletion',
    subject: 'Leila Bouziane (driver)',
    status: 'held',
    requested: '2026-03-05',
    due: '2026-04-04',
  },
];

export const complianceDocs: ComplianceDoc[] = [
  {
    id: 'doc-01',
    entity: 'Youssef El Amrani',
    entityType: 'driver',
    doc: 'Professional driving permit',
    expiry: '2027-06-14',
    status: 'valid',
  },
  {
    id: 'doc-02',
    entity: 'Karim Tazi',
    entityType: 'driver',
    doc: 'ADR hazmat certificate',
    expiry: '2026-05-02',
    status: 'expiring',
  },
  {
    id: 'doc-03',
    entity: 'Rachid Mansouri',
    entityType: 'driver',
    doc: 'Medical fitness',
    expiry: '2026-01-20',
    status: 'expired',
  },
  {
    id: 'doc-04',
    entity: '51120-C-16',
    entityType: 'vehicle',
    doc: 'Technical inspection (visite technique)',
    expiry: '2026-08-30',
    status: 'valid',
  },
  {
    id: 'doc-05',
    entity: '45219-A-6',
    entityType: 'vehicle',
    doc: 'Insurance · fleet policy',
    expiry: '2026-04-15',
    status: 'expiring',
  },
  {
    id: 'doc-06',
    entity: '10983-F-40',
    entityType: 'vehicle',
    doc: 'Refrigeration unit certificate',
    expiry: '—',
    status: 'missing',
  },
  {
    id: 'doc-07',
    entity: 'Nadia Chraibi',
    entityType: 'driver',
    doc: 'Defensive driving training',
    expiry: '2026-11-01',
    status: 'valid',
  },
  {
    id: 'doc-08',
    entity: '77012-E-20',
    entityType: 'vehicle',
    doc: 'Euro emissions class proof',
    expiry: '2025-12-01',
    status: 'expired',
  },
];

export const iftaCrossings: IftaCrossing[] = [
  {
    id: 'ifta-901',
    plate: '51120-C-16',
    fromJuris: 'MA-TNG',
    toJuris: 'MA-FES',
    date: '2026-04-01',
    distance: 312,
  },
  {
    id: 'ifta-902',
    plate: '77012-E-20',
    fromJuris: 'MA-FES',
    toJuris: 'MA-MEK',
    date: '2026-04-01',
    distance: 58,
  },
  {
    id: 'ifta-903',
    plate: '45219-A-6',
    fromJuris: 'MA-CAS',
    toJuris: 'MA-SET',
    date: '2026-03-31',
    distance: 86,
  },
  {
    id: 'ifta-904',
    plate: '22841-B-1',
    fromJuris: 'MA-RAB',
    toJuris: 'MA-KEN',
    date: '2026-03-30',
    distance: 41,
  },
  {
    id: 'ifta-905',
    plate: '28190-H-1',
    fromJuris: 'MA-CAS',
    toJuris: 'MA-MAR',
    date: '2026-03-28',
    distance: 244,
  },
];

export const ssoConnections: SsoConnection[] = [
  {
    id: 'sso-entra',
    name: 'Microsoft Entra ID',
    protocol: 'OIDC',
    status: 'connected',
    lastSync: '4 min ago',
    usersProvisioned: 128,
  },
  {
    id: 'sso-okta',
    name: 'Okta · Atlas subsidiary',
    protocol: 'OIDC',
    status: 'connected',
    lastSync: '1 hr ago',
    usersProvisioned: 44,
  },
  {
    id: 'sso-adfs',
    name: 'On-prem ADFS',
    protocol: 'SAML',
    status: 'error',
    lastSync: 'Failed · 2 days ago',
    usersProvisioned: 19,
  },
  {
    id: 'sso-google',
    name: 'Google Workspace (pilot)',
    protocol: 'OIDC',
    status: 'draft',
    lastSync: 'Never',
    usersProvisioned: 0,
  },
];

/** Aliases used by list builders */
export const assetsData = assets;
export const vehicleClassesData = vehicleClasses;
export const vehicleGroupsData = vehicleGroups;
export const coPairsData = coPairs;
export const webhooksData = webhooks;
export const deviceModelsData = deviceModels;
export const firmwareData = firmware;
export const featureFlagsData = featureFlags;
export const gdprRequestsData = gdprRequests;

export function assetMeta(s: AssetStatus | string): MetaTriple {
  const m: Record<AssetStatus, MetaTriple> = {
    active: ['Active', 'var(--green)', 'var(--green-subtle)'],
    idle: ['Idle', 'var(--amber)', 'var(--amber-subtle)'],
    maintenance: ['Maintenance', 'var(--violet)', 'var(--violet-subtle)'],
    retired: ['Retired', 'var(--muted)', 'var(--surface-2)'],
  };
  return m[s as AssetStatus] ?? m.idle;
}

export function pairMeta(s: CoPairStatus | string): MetaTriple {
  const m: Record<CoPairStatus, MetaTriple> = {
    active: ['Active', 'var(--green)', 'var(--green-subtle)'],
    scheduled: ['Scheduled', 'var(--blue)', 'var(--blue-subtle)'],
    ended: ['Ended', 'var(--muted)', 'var(--surface-2)'],
  };
  return m[s as CoPairStatus] ?? m.active;
}

export function firmwareMeta(s: FirmwareRollout | string): MetaTriple {
  const m: Record<FirmwareRollout, MetaTriple> = {
    draft: ['Draft', 'var(--muted)', 'var(--surface-2)'],
    staged: ['Staged', 'var(--blue)', 'var(--blue-subtle)'],
    rolling: ['Rolling', 'var(--violet)', 'var(--violet-subtle)'],
    stable: ['Stable', 'var(--green)', 'var(--green-subtle)'],
    deprecated: ['Deprecated', 'var(--amber)', 'var(--amber-subtle)'],
  };
  return m[s as FirmwareRollout] ?? m.draft;
}

export function gdprMeta(s: GdprRequestStatus | string): MetaTriple {
  const m: Record<GdprRequestStatus, MetaTriple> = {
    queued: ['Queued', 'var(--blue)', 'var(--blue-subtle)'],
    processing: ['Processing', 'var(--violet)', 'var(--violet-subtle)'],
    completed: ['Completed', 'var(--green)', 'var(--green-subtle)'],
    held: ['Held', 'var(--amber)', 'var(--amber-subtle)'],
  };
  return m[s as GdprRequestStatus] ?? m.queued;
}

export function docMeta(s: ComplianceDocStatus | string): MetaTriple {
  const m: Record<ComplianceDocStatus, MetaTriple> = {
    valid: ['Valid', 'var(--green)', 'var(--green-subtle)'],
    expiring: ['Expiring', 'var(--amber)', 'var(--amber-subtle)'],
    expired: ['Expired', 'var(--red)', 'var(--red-subtle)'],
    missing: ['Missing', 'var(--muted)', 'var(--surface-2)'],
  };
  return m[s as ComplianceDocStatus] ?? m.valid;
}

export function ssoMeta(s: SsoConnectionStatus | string): MetaTriple {
  const m: Record<SsoConnectionStatus, MetaTriple> = {
    connected: ['Connected', 'var(--green)', 'var(--green-subtle)'],
    error: ['Error', 'var(--red)', 'var(--red-subtle)'],
    draft: ['Draft', 'var(--muted)', 'var(--surface-2)'],
  };
  return m[s as SsoConnectionStatus] ?? m.draft;
}
