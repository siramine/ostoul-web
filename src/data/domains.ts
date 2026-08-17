/** Domain types and status meta helpers. List/seed data comes from the API. */

import type { MetaTriple } from './types';

export type AssetStatus = 'active' | 'idle' | 'maintenance' | 'retired';

export interface Asset {
  id: string;
  name: string;
  type: string;
  plate?: string;
  assignedVehicle?: string;
  site: string;
  serial?: string;
  notes?: string;
  photoUrl?: string;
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
  /** Optional org branch (Enterprise). */
  branchId?: string;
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
  capCan: boolean;
  capFuelProbe: boolean;
  capCamera: boolean;
  capTemp: boolean;
  capIo: boolean;
  capBackupBattery: boolean;
  capImmobilize: boolean;
  certifications: string;
  protocolNotes: string;
  compatibilityRules: string;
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
  downloadUrl?: string;
  artifactFileName?: string;
}

export type ComplianceEntityType = 'driver' | 'vehicle' | 'asset';
export type ComplianceDocStatus = 'valid' | 'expiring' | 'expired' | 'missing';

export interface ComplianceDoc {
  id: string;
  entity: string;
  entityId?: string;
  entityType: ComplianceEntityType;
  doc: string;
  expiry: string;
  status: ComplianceDocStatus;
  downloadUrl?: string;
  originalName?: string;
}

export interface IftaCrossing {
  id: string;
  plate: string;
  fromJuris: string;
  toJuris: string;
  date: string;
  distance: number;
}

export type ComplianceFilingStatus = 'draft' | 'packaged' | 'submitted' | 'archived';

export interface ComplianceFiling {
  id: string;
  periodStart: string;
  periodEnd: string;
  status: ComplianceFilingStatus;
  exportArtifactId?: string;
  submittedAt?: string;
  externalRef?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
  downloadUrl?: string;
}

export function filingMeta(s: ComplianceFilingStatus | string): MetaTriple {
  const m: Record<ComplianceFilingStatus, MetaTriple> = {
    draft: ['Draft', 'var(--muted)', 'var(--surface-2)'],
    packaged: ['Packaged', 'var(--blue)', 'var(--blue-subtle)'],
    submitted: ['Submitted', 'var(--green)', 'var(--green-subtle)'],
    archived: ['Archived', 'var(--muted)', 'var(--surface-2)'],
  };
  return m[s as ComplianceFilingStatus] ?? m.draft;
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
  domain?: string;
  scimBaseUrl?: string;
  defaultRole?: string;
  scimTokenConfigured?: boolean;
}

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

export type InventoryStockStatus =
  | 'in_stock'
  | 'reserved'
  | 'assigned'
  | 'returned'
  | 'retired';

export interface InventoryItem {
  id: string;
  siteId: string;
  sku?: string;
  model?: string;
  serial?: string;
  imei?: string;
  status: InventoryStockStatus | string;
  deviceId?: string;
  vehicleId?: string;
  simId?: string;
  reservedFor?: string;
  notes?: string;
}

export interface InventorySim {
  id: string;
  siteId: string;
  iccid: string;
  msisdn?: string;
  carrier?: string;
  status: InventoryStockStatus | string;
  itemId?: string;
  deviceId?: string;
  reservedFor?: string;
  notes?: string;
}

export function inventoryStatusMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    in_stock: ['In stock', 'var(--green)', 'var(--green-subtle)'],
    reserved: ['Reserved', 'var(--amber)', 'var(--amber-subtle)'],
    assigned: ['Assigned', 'var(--blue)', 'var(--blue-subtle)'],
    returned: ['Returned', 'var(--muted)', 'var(--surface-2)'],
    retired: ['Retired', 'var(--muted)', 'var(--surface-2)'],
  };
  return m[s] ?? ['Unknown', 'var(--muted)', 'var(--surface-2)'];
}

export type WarrantyStatus = 'active' | 'expired' | 'void';

export interface DeviceWarranty {
  id: string;
  deviceId: string;
  startsAt: string;
  endsAt: string;
  provider?: string;
  terms?: string;
  status: WarrantyStatus | string;
}

export type RmaStatus =
  | 'open'
  | 'approved'
  | 'shipped'
  | 'received'
  | 'replaced'
  | 'closed'
  | 'rejected';

export interface RmaCase {
  id: string;
  warrantyId?: string;
  deviceId: string;
  status: RmaStatus | string;
  reason?: string;
  costCents?: number;
  currency?: string;
  replacementDeviceId?: string;
  notes?: string;
}

export function warrantyStatusMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    active: ['Active', 'var(--green)', 'var(--green-subtle)'],
    expired: ['Expired', 'var(--amber)', 'var(--amber-subtle)'],
    void: ['Void', 'var(--muted)', 'var(--surface-2)'],
  };
  return m[s] ?? m.active;
}

export function rmaStatusMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    open: ['Open', 'var(--blue)', 'var(--blue-subtle)'],
    approved: ['Approved', 'var(--green)', 'var(--green-subtle)'],
    shipped: ['Shipped', 'var(--violet)', 'var(--violet-subtle)'],
    received: ['Received', 'var(--violet)', 'var(--violet-subtle)'],
    replaced: ['Replaced', 'var(--green)', 'var(--green-subtle)'],
    closed: ['Closed', 'var(--muted)', 'var(--surface-2)'],
    rejected: ['Rejected', 'var(--red)', 'var(--red-subtle)'],
  };
  return m[s] ?? m.open;
}

export interface RentalCustomer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  nationalId?: string;
  licenseNo?: string;
  docsNotes?: string;
  blacklisted: boolean;
  notes?: string;
  reviewCount?: number;
  completedAgreementCount?: number;
  avgPunctuality?: number;
  avgCleanliness?: number;
  avgCommunication?: number;
  avgVehicleRespect?: number;
  avgOverall?: number;
}

export interface RentalRatePlan {
  id: string;
  name: string;
  currency: string;
  dailyCents: number;
  hourlyCents: number;
  perKmCents: number;
  overtimeCents: number;
  excessKmCents: number;
  includedKmPerDay: number;
  active: boolean;
  notes?: string;
}

export type RentalAgreementStatus =
  | 'draft'
  | 'reserved'
  | 'active'
  | 'returned'
  | 'closed'
  | 'cancelled'
  | 'stolen';

export interface RentalAgreement {
  id: string;
  customerId: string;
  vehicleId?: string;
  ratePlanId?: string;
  branchId?: string;
  status: RentalAgreementStatus | string;
  startAt?: string;
  endAt?: string;
  depositCents?: number;
  currency?: string;
  odoBaselineKm?: number;
  fuelBaseline?: string;
  mileageLimitKm?: number;
  overdueGraceMinutes?: number;
  geofenceIds?: string[];
  notes?: string;
  overdueSince?: string;
  graceEndsAt?: string;
}

export interface RentalLimitBreach {
  id: string;
  agreementId: string;
  kind: string;
  geofenceId?: string;
  distanceKm?: number;
  limitKm?: number;
  detail?: Record<string, unknown>;
  alertId?: string;
  occurredAt: string;
  createdAt?: string;
}

export interface RentalVehicleBlock {
  id: string;
  vehicleId: string;
  agreementId?: string;
  kind: string;
  startAt: string;
  endAt: string;
  notes?: string;
  customerId?: string;
  customerName?: string;
  agreementStatus?: string;
}

export interface RentalUsageCharge {
  id: string;
  agreementId: string;
  kind: string;
  label?: string;
  quantity?: number;
  unitCents?: number;
  amountCents: number;
  currency?: string;
  meta?: Record<string, unknown>;
  createdAt?: string;
}

export interface RentalUtilizationRow {
  agreementId: string;
  customerId: string;
  vehicleId?: string;
  branchId?: string;
  status: string;
  startAt?: string;
  endAt?: string;
  checkedOutAt?: string;
  returnedAt?: string;
  daysOut: number;
  distanceKm: number;
  draftChargeCents: number;
  currency?: string;
}

export function rentalAgreementStatusMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    draft: ['Draft', 'var(--muted)', 'var(--surface-2)'],
    reserved: ['Reserved', 'var(--blue)', 'var(--blue-subtle)'],
    active: ['Active', 'var(--green)', 'var(--green-subtle)'],
    returned: ['Returned', 'var(--amber)', 'var(--amber-subtle)'],
    closed: ['Closed', 'var(--muted)', 'var(--surface-2)'],
    cancelled: ['Cancelled', 'var(--red)', 'var(--red-subtle)'],
    stolen: ['Stolen', 'var(--red)', 'var(--red-subtle)'],
    overdue: ['Overdue', 'var(--red)', 'var(--red-subtle)'],
  };
  return m[s] ?? m.draft;
}

export interface SchoolStudent {
  id: string;
  firstName: string;
  lastName: string;
  externalRef?: string;
  grade?: string;
  className?: string;
  status: string;
  medicalNotes?: string;
  notes?: string;
}

export interface SchoolGuardian {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  notifyEmail: boolean;
  notifySms: boolean;
  notifyPush: boolean;
  notes?: string;
  lastInvitedAt?: string;
}

export interface SchoolGuardianLink {
  id: string;
  studentId: string;
  guardianId: string;
  relationship: string;
  primaryContact: boolean;
}

export interface SchoolRoute {
  id: string;
  name: string;
  code?: string;
  direction: string;
  active: boolean;
  notes?: string;
}

export interface SchoolStop {
  id: string;
  routeId: string;
  seq: number;
  name: string;
  siteId?: string;
  lat?: number;
  lng?: number;
  windowStart?: string;
  windowEnd?: string;
  geofenceId?: string;
  radiusM: number;
  notes?: string;
}

export interface SchoolAssignment {
  id: string;
  routeId: string;
  vehicleId?: string;
  driverId?: string;
  status: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  notes?: string;
}

export interface SchoolCalendarException {
  id: string;
  date: string;
  kind: string;
  routeId?: string;
  altRouteId?: string;
  name?: string;
  notes?: string;
}

export interface SchoolAttendanceReportRow {
  studentId: string;
  studentName: string;
  grade?: string;
  className?: string;
  runDays: number;
  boardedCount: number;
  alightedCount: number;
  absentCount: number;
  noShowCount: number;
}

export interface SchoolOnTimeReportRow {
  date: string;
  runId: string;
  routeId: string;
  routeName: string;
  stopId: string;
  stopName: string;
  windowStart?: string;
  windowEnd?: string;
  arrivedAt?: string;
  delayMinutes?: number;
  onTime?: boolean;
  status: string;
}

export interface SchoolRun {
  id: string;
  assignmentId: string;
  routeId: string;
  vehicleId?: string;
  driverId?: string;
  runDate: string;
  status: string;
  startedAt?: string;
  completedAt?: string;
  notes?: string;
  sosAlertId?: string;
}

export interface SchoolTenantSettings {
  id: string;
  tenantId: string;
  positionSource: string;
  precisionM: number;
  shareMedicalWithDriver: boolean;
  autoBoard: boolean;
  corridorRadiusM: number;
  arrivalImminentM: number;
  notifyParentOnDeviation: boolean;
  updatedAt?: string;
}

export interface SchoolSafetyAlert {
  id: string;
  severity: string;
  type: string;
  vehicleId?: string;
  status: string;
  notes?: string;
  createdAt?: string;
  lat?: number;
  lng?: number;
}

export function schoolSafetyTypeMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    school_sos: ['SOS', 'var(--red)', 'var(--red-subtle)'],
    school_missed_pickup: ['Missed pickup', 'var(--amber)', 'var(--amber-subtle)'],
    school_route_deviation: ['Route deviation', 'var(--amber)', 'var(--amber-subtle)'],
    school_run_late: ['Run late', 'var(--amber)', 'var(--amber-subtle)'],
  };
  return m[s] ?? ['School alert', 'var(--muted)', 'var(--surface-2)'];
}

export function schoolStudentStatusMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    active: ['Active', 'var(--green)', 'var(--green-subtle)'],
    inactive: ['Inactive', 'var(--muted)', 'var(--surface-2)'],
  };
  return m[s] ?? m.active;
}

export function schoolAssignmentStatusMeta(s: string): MetaTriple {
  return schoolStudentStatusMeta(s);
}

export function schoolRunStatusMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    scheduled: ['Scheduled', 'var(--muted)', 'var(--surface-2)'],
    in_progress: ['In progress', 'var(--amber)', 'var(--amber-subtle)'],
    completed: ['Completed', 'var(--green)', 'var(--green-subtle)'],
    cancelled: ['Cancelled', 'var(--red)', 'var(--red-subtle)'],
  };
  return m[s] ?? ['Run', 'var(--muted)', 'var(--surface-2)'];
}

export function schoolPositionSourceMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    tracker: ['Tracker', 'var(--blue)', 'var(--blue-subtle)'],
    phone: ['Phone GPS', 'var(--violet)', 'var(--violet-subtle)'],
    hybrid: ['Hybrid', 'var(--amber)', 'var(--amber-subtle)'],
  };
  return m[s] ?? m.hybrid;
}

export function rentalBreachKindMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    mileage: ['Mileage', 'var(--amber)', 'var(--amber-subtle)'],
    geofence: ['Geofence', 'var(--red)', 'var(--red-subtle)'],
    region: ['Region', 'var(--red)', 'var(--red-subtle)'],
    overdue: ['Overdue', 'var(--red)', 'var(--red-subtle)'],
  };
  return m[s] ?? ['Breach', 'var(--muted)', 'var(--surface-2)'];
}

export function rentalChargeKindMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    base: ['Base', 'var(--blue)', 'var(--blue-subtle)'],
    excess_km: ['Excess km', 'var(--amber)', 'var(--amber-subtle)'],
    overtime: ['Overtime', 'var(--amber)', 'var(--amber-subtle)'],
    damage: ['Damage', 'var(--red)', 'var(--red-subtle)'],
  };
  return m[s] ?? ['Charge', 'var(--muted)', 'var(--surface-2)'];
}

export type ImmobilizeRequestStatus =
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'acked'
  | 'failed'
  | 'restore_pending'
  | 'restored';

export interface ImmobilizeRequest {
  id: string;
  vehicleId: string;
  agreementId?: string;
  reason: string;
  status: ImmobilizeRequestStatus | string;
  requesterUserId?: string;
  approverUserId?: string;
  commandStubbed?: boolean;
  failureReason?: string;
  speedKmhAtRequest?: number;
  speedKmhAtApprove?: number;
  createdAt?: string;
  updatedAt?: string;
}

export function immobilizeStatusMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    pending_approval: ['Pending', 'var(--amber)', 'var(--amber-subtle)'],
    approved: ['Approved', 'var(--blue)', 'var(--blue-subtle)'],
    rejected: ['Rejected', 'var(--muted)', 'var(--surface-2)'],
    acked: ['Acked', 'var(--green)', 'var(--green-subtle)'],
    failed: ['Failed', 'var(--red)', 'var(--red-subtle)'],
    restore_pending: ['Restoring', 'var(--blue)', 'var(--blue-subtle)'],
    restored: ['Restored', 'var(--green)', 'var(--green-subtle)'],
  };
  return m[s] ?? ['Request', 'var(--muted)', 'var(--surface-2)'];
}

export type StolenCaseStatus = 'open' | 'resolved';

export interface RentalStolenCase {
  id: string;
  agreementId: string;
  vehicleId?: string;
  customerId?: string;
  status: StolenCaseStatus | string;
  notes?: string;
  policeRef?: string;
  immobilizeRequestId?: string;
  alertId?: string;
  declaredBy?: string;
  resolvedBy?: string;
  resolution?: string;
  declaredAt?: string;
  resolvedAt?: string;
  immobilizeSkippedReason?: string;
}

export function stolenCaseStatusMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    open: ['Open', 'var(--red)', 'var(--red-subtle)'],
    resolved: ['Resolved', 'var(--green)', 'var(--green-subtle)'],
  };
  return m[s] ?? ['Case', 'var(--muted)', 'var(--surface-2)'];
}

export type SupportTicketSeverity = 'low' | 'medium' | 'high' | 'critical';
export type SupportTicketStatus =
  | 'open'
  | 'in_progress'
  | 'waiting'
  | 'resolved'
  | 'closed';

export interface SupportTicket {
  id: string;
  subject: string;
  description?: string;
  severity: SupportTicketSeverity | string;
  status: SupportTicketStatus | string;
  assigneeUserId?: string;
  vehicleId?: string;
  deviceId?: string;
  slaDueAt?: string;
  resolvedAt?: string;
  createdBy?: string;
}

export interface SupportTicketNote {
  id: string;
  ticketId: string;
  authorUserId?: string;
  body: string;
  internal: boolean;
  createdAt: string;
}

export function ticketSeverityMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    low: ['Low', 'var(--muted)', 'var(--surface-2)'],
    medium: ['Medium', 'var(--blue)', 'var(--blue-subtle)'],
    high: ['High', 'var(--amber)', 'var(--amber-subtle)'],
    critical: ['Critical', 'var(--red)', 'var(--red-subtle)'],
  };
  return m[s] ?? m.medium;
}

export function ticketStatusMeta(s: string): MetaTriple {
  const m: Record<string, MetaTriple> = {
    open: ['Open', 'var(--blue)', 'var(--blue-subtle)'],
    in_progress: ['In progress', 'var(--violet)', 'var(--violet-subtle)'],
    waiting: ['Waiting', 'var(--amber)', 'var(--amber-subtle)'],
    resolved: ['Resolved', 'var(--green)', 'var(--green-subtle)'],
    closed: ['Closed', 'var(--muted)', 'var(--surface-2)'],
  };
  return m[s] ?? m.open;
}

export interface Branch {
  id: string;
  name: string;
  code?: string;
  address?: string;
  city?: string;
  contact?: string;
  notes?: string;
  /** WGS84 depot latitude when set. */
  lat?: number;
  /** WGS84 depot longitude when set. */
  lng?: number;
}

export interface CustomRole {
  id: string;
  name: string;
  description?: string;
  permissions: string[];
}

export interface MaintenanceVendor {
  id: string;
  name: string;
  contact?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
}

export interface MaintenanceTemplate {
  id: string;
  name: string;
  serviceType: string;
  priority: string;
  intervalDays: number;
  intervalKm: number;
  intervalHours: number;
  defaultVendorId?: string;
  notes?: string;
  active: boolean;
}

export interface MaintenanceHourSchedule {
  id: string;
  vehicleId: string;
  templateId: string;
  nextDueHours: number;
  lastServiceHours: number;
  lastWorkOrderId?: string;
  active: boolean;
  plate?: string;
  templateName?: string;
  intervalHours?: number;
}

export interface ComplianceDocType {
  id: string;
  name: string;
  entityType: string;
  required: boolean;
  notes?: string;
}

export interface MaintenanceReminderSettings {
  id: string;
  tenantId: string;
  daysBefore: number;
  recipients: string[];
  active: boolean;
  lastRunAt?: string;
  updatedAt?: string;
}

export interface DriverReminderSettings {
  id: string;
  tenantId: string;
  daysBefore: number;
  recipients: string[];
  active: boolean;
  lastRunAt?: string;
  updatedAt?: string;
}

export interface RetentionSettings {
  id: string;
  tenantId: string;
  retentionDays: number;
  legalHold: boolean;
  updatedAt?: string;
}

export interface DriverTraining {
  id: string;
  driverId: string;
  driverName?: string;
  courseName: string;
  provider?: string;
  completedAt?: string;
  expiresAt?: string;
  notes?: string;
}

export interface DriverIncident {
  id: string;
  driverId: string;
  driverName?: string;
  occurredAt?: string;
  severity: string;
  category: string;
  description?: string;
  status: string;
  notes?: string;
}

export interface JobTemplateStop {
  seq: number;
  kind: string;
  address: string;
  lat: number;
  lng: number;
}

export interface JobTemplate {
  id: string;
  name: string;
  customerName?: string;
  priority: string;
  notes?: string;
  branchId?: string;
  requiredPayloadKg?: number;
  requiredLicenseClass?: string;
  stops: JobTemplateStop[];
  active: boolean;
}

export interface JobSchedule {
  id: string;
  templateId: string;
  templateName?: string;
  name?: string;
  intervalDays: number;
  nextRunAt: string;
  active: boolean;
  lastRunAt?: string;
}

export interface JobFailureReason {
  id: string;
  code: string;
  label: string;
  active: boolean;
}
