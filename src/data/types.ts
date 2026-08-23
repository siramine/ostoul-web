import type { IconName } from '../lib/icons';

export type Density = 'calm' | 'operational';

export type ThemeMode = 'light' | 'dark';

export type AppView =
  | 'overview'
  | 'map'
  | 'alerts'
  | 'trips'
  | 'trip'
  | 'jobs'
  | 'job'
  | 'jobEditor'
  | 'jobTemplateEditor'
  | 'dispatchSettings'
  | 'inbox'
  | 'exceptions'
  | 'reliability'
  | 'driverSafety'
  | 'onboarding'
  | 'install'
  | 'reports'
  | 'integrations'
  | 'vehicle'
  | 'device'
  | 'driver'
  | 'asset'
  | 'vehicles'
  | 'drivers'
  | 'devices'
  | 'users'
  | 'audit'
  | 'apikeys'
  | 'maintenance'
  | 'maintenancePmDue'
  | 'fuelLogs'
  | 'ota'
  | 'otaDetail'
  | 'assets'
  | 'hardwareStock'
  | 'hardwareLifecycle'
  | 'warranties'
  | 'rma'
  | 'tickets'
  | 'rentalCustomers'
  | 'rentalRatePlans'
  | 'rentalAgreements'
  | 'rentalAvailability'
  | 'rentalOverdue'
  | 'rentalUtilization'
  | 'rentalStolen'
  | 'immobilizeRequests'
  | 'rentalCustomerHistory'
  | 'rentalReviewFlags'
  | 'schoolStudents'
  | 'schoolGuardians'
  | 'schoolAppInvites'
  | 'schoolRoutes'
  | 'schoolAssignments'
  | 'schoolRuns'
  | 'schoolCalendar'
  | 'schoolAttendanceReport'
  | 'schoolOnTimeReport'
  | 'schoolSafety'
  | 'schoolSettings'
  | 'coldChainLive'
  | 'coldChainExcursions'
  | 'coldChainCalibrations'
  | 'coldChainCompliance'
  | 'constructionHours'
  | 'constructionUtilization'
  | 'constructionWorksites'
  | 'constructionMovement'
  | 'fieldServiceBoard'
  | 'fieldServicePresets'
  | 'fieldServiceProofPacks'
  | 'fieldServiceSlaReport'
  | 'wasteContracts'
  | 'wasteRoutes'
  | 'wasteRuns'
  | 'wasteMisses'
  | 'wasteCompletionReports'
  | 'classes'
  | 'groups'
  | 'copairs'
  | 'compliance'
  | 'sites'
  | 'branches'
  | 'geofences'
  | 'webhooks'
  | 'models'
  | 'firmware'
  | 'sso'
  | 'billing'
  | 'flags'
  | 'gdpr'
  | 'retention'
  | 'dlq'
  | 'roles'
  | 'governance'
  | 'maintenanceVendors'
  | 'maintenanceTemplates'
  | 'complianceDocTypes'
  | 'maintenanceReminders'
  | 'driverReminders'
  | 'driverTraining'
  | 'driverIncidents'
  | 'jobTemplates'
  | 'jobSchedules'
  | 'jobFailureReasons'
  | 'jobImport'
  | 'settings'
  | 'orgSettings'
  | 'fieldServiceProofTemplates';

export type VehicleStatus =
  | 'moving'
  | 'idling'
  | 'parked'
  | 'offline'
  | 'maintenance'
  | 'critical';

export type AlertSeverity = 'critical' | 'warning' | 'info';

export type AlertStatus = 'active' | 'acknowledged' | 'resolved';

export type TripStatus = 'active' | 'completed' | 'interrupted' | 'invalid';

export type DriverStatus = 'driving' | 'on-duty' | 'rest' | 'off-duty';

export type LicenseStatus = 'valid' | 'expiring' | 'expired';

export type DeviceState =
  | 'online'
  | 'delayed'
  | 'offline'
  | 'unassigned'
  | 'updating'
  | 'failed';

export type UserStatus = 'active' | 'invited' | 'suspended';

export type ApiKeyStatus = 'active' | 'revoked';

export type WorkOrderStatus =
  | 'scheduled'
  | 'due-soon'
  | 'overdue'
  | 'in-progress'
  | 'completed'
  | 'cancelled';

export type OtaCampaignStatus =
  | 'scheduled'
  | 'running'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type ToastTone = 'success' | 'danger' | 'warning' | 'info';

export interface Vehicle {
  id: string;
  plate: string;
  model: string;
  vin?: string;
  fuelType?: string;
  year?: number;
  color?: string;
  notes?: string;
  photoUrl?: string;
  classId?: string;
  groupId?: string;
  driver: string;
  /** Catalog driver id when the vehicle has a roster assignment. */
  driverId?: string;
  group: string;
  cls: string;
  status: VehicleStatus;
  speed: number;
  heading: number;
  city: string;
  odo: number;
  fuel: number;
  device: string;
  addr: string;
  updated: string;
  /** ISO timestamp from the latest position when known. */
  recordedAt?: string;
  /** WGS84 latitude when a live position exists. */
  lat: number | null;
  /** WGS84 longitude when a live position exists. */
  lng: number | null;
  /** @deprecated Prototype canvas coords — prefer lat/lng. */
  x: number;
  /** @deprecated Prototype canvas coords — prefer lat/lng. */
  y: number;
  /** Currently hitched trailer/asset id when set. */
  hitchAssetId?: string;
  /** Optional school transport position_source override (tracker|phone|hybrid). */
  schoolPositionSource?: string;
  /** Soft-delete timestamp when includeDeleted is used. */
  deletedAt?: string;
  /** Home branch / depot when assigned. */
  branchId?: string;
  /** Rental customer when live position is inside an active agreement window. */
  rentalCustomerId?: string;
  rentalAgreementId?: string;
}

export interface OverviewAlert {
  id?: string;
  sev: AlertSeverity;
  type: string;
  plate: string;
  city: string;
  driver: string;
  ago?: string;
}

export interface Trip {
  id: string;
  plate: string;
  driver: string;
  from: string;
  to: string;
  start: string;
  dist: string;
  dur: string;
  maxSpeed: string;
  harsh: number;
  status: TripStatus;
  /** Absolute timestamps for playback / timeline. */
  startedAt?: string;
  endedAt?: string;
  rentalAgreementId?: string;
  customerId?: string;
  /** WGS84 route breadcrumbs from GET /trips/:id/route. */
  routePoints?: Array<{ lat: number; lng: number }>;
  speedSeries?: number[];
  fuelSeries?: number[];
  tripEvents?: Array<{ time: string; label: string; type: string; lat?: number; lng?: number }>;
}

export interface Alert extends OverviewAlert {
  id: string;
  location: string;
  time: string;
  status: AlertStatus;
  assigned: string | null;
  createdAt?: string;
  acknowledgedAt?: string | null;
  resolvedAt?: string | null;
  acknowledgedBy?: string | null;
  resolvedBy?: string | null;
  notes?: string;
  vehicleId?: string;
  rentalAgreementId?: string;
  customerId?: string;
}

export interface ActiveTrip {
  id?: string;
  plate: string;
  driver: string;
  from: string;
  to: string;
  dist: string;
  dur: string;
}

export interface StatCard {
  label: string;
  value: string;
  unit: string;
  icon: IconName;
  delta: string;
  dir: 'up' | 'down';
  tone: 'neutral' | 'good' | 'bad';
  note: string;
  onClick?: () => void;
}

export interface StatusSegment {
  label: string;
  count: number;
  color: string;
  icon: IconName;
}

export interface Driver {
  id: string;
  name: string;
  status: DriverStatus;
  vehicle: string;
  phone: string;
  email?: string;
  employeeId?: string;
  employmentStatus?: string;
  license: LicenseStatus;
  licenseClass?: string;
  licenseNumber?: string;
  licenseExpiry?: string;
  hireDate?: string;
  notes?: string;
  photoUrl?: string;
  safety: number | null;
  lastTrip: string;
}

export interface Device {
  id?: string;
  imei: string;
  serial: string;
  model: string;
  vehicle: string;
  vehicleId?: string;
  state: DeviceState;
  mapped?: boolean;
  lastMsg: string;
  firmware: string;
  /** GSM/signal from VCS/reliability; null when not reported (UI shows —). */
  signal: number | null;
  /** Battery % from VCS/reliability; null when not reported (UI shows —). */
  battery: number | null;
  /** External power from VCS; null when not reported. */
  extPower?: boolean | null;
  /** Last diagnostic extract time from VCS. */
  diagUpdatedAt?: string | null;
}

export interface User {
  id?: string;
  userId?: string;
  name: string;
  email: string;
  role: string;
  status: UserStatus;
  mfa: boolean;
  lastActive: string;
}

export interface AuditEntry {
  actor: string;
  action: string;
  entity: string;
  time: string;
  ip: string;
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  scopes: string;
  created: string;
  lastUsed: string;
  status: ApiKeyStatus;
}

export interface WorkOrder {
  id: string;
  vehicle: string;
  type: string;
  priority: 'High' | 'Medium' | 'Low';
  due: string;
  assignee: string;
  status: WorkOrderStatus;
  cost: string;
}

export type MaintenancePmDueUrgency = 'overdue' | 'due_soon';
export type MaintenancePmDueKind = 'work_order' | 'schedule_gap';

export interface MaintenancePmDueItem {
  id: string;
  kind: MaintenancePmDueKind;
  urgency: MaintenancePmDueUrgency;
  vehicleId?: string;
  vehicle: string;
  templateId?: string;
  templateName?: string;
  workOrderId?: string;
  scheduleId?: string;
  serviceType: string;
  due: string;
  detail?: string;
  blocksDispatch?: boolean;
  priority?: string;
  assignee?: string;
  workOrderStatus?: string;
}

export interface MaintenancePmDueSummary {
  overdue: number;
  dueSoon: number;
  scheduleGap: number;
  total: number;
}

export interface FaultRecommendedAction {
  summary: string;
  woType: string;
  woPriority: string;
  blocksDispatch?: boolean;
}

export interface FaultTriageItem {
  vehicleId: string;
  vehicle: string;
  deviceId?: string;
  code: string;
  risk: string;
  category: string;
  recommendedAction: FaultRecommendedAction;
  firstSeenAt?: string;
  lastSeenAt?: string;
  eventId?: string;
  openWorkOrderId?: string;
  openWorkOrderStatus?: string;
}

export interface FaultTriageSummary {
  total: number;
  unlinked: number;
  byRisk: Record<string, number>;
}

export interface FaultTriageResult {
  summary: FaultTriageSummary;
  items: FaultTriageItem[];
}

export interface FuelFraudException {
  transactionId: string;
  importId?: string;
  vehicleId: string;
  plate: string;
  loggedAt: string;
  liters: number;
  costMad: number;
  odometer?: number;
  station?: string;
  cardNumber?: string;
  reconciliationStatus: string;
  matchedFillEventId?: string;
  telematicsMatchScore: number;
  risk: string;
  flags: string[];
  fraudStatus: string;
  fraudResolveNote?: string;
  fillDetectedAt?: string;
  fillEstLiters?: number;
}

export interface FuelFraudSummary {
  openTotal: number;
  openCostMad: number;
  byRisk: Record<string, number>;
  byFlag: Record<string, number>;
}

export interface FuelFraudExceptionsResult {
  summary: FuelFraudSummary;
  items: FuelFraudException[];
}

export interface VehicleServiceHistoryItem {
  workOrderId: string;
  vehicleId: string;
  vehicle: string;
  serviceType: string;
  priority?: string;
  status: WorkOrderStatus | string;
  assignee?: string;
  due?: string;
  templateId?: string;
  approvalStatus?: string;
  blocksDispatch: boolean;
  blockingStatus?: 'active' | 'resolved' | string;
  totalCost?: string;
  currency?: string;
  odometerDue?: number;
  costPerKm?: string;
  costPerKmDeltaKm?: number;
  downtimeStartHint?: string;
  downtimeEndHint?: string;
}

export interface VehicleServiceHistorySummary {
  completedCount: number;
  inProgressCount: number;
  blockingOpenCount: number;
  blockingStatus: 'blocked' | 'clear' | string;
  totalCost?: string;
  currency?: string;
  lastCompletedDue?: string;
  lastCompletedWorkOrderId?: string;
}

export interface AssignmentBlocker {
  code: string;
  message: string;
  severity: string;
  vehicleId?: string;
  driverId?: string;
  workOrderId?: string;
  workOrderStatus?: string;
  workOrderDue?: string;
  dvirId?: string;
}

/** COMP-10 dispatch intel from GET /jobs/{id}/route (free-flow honesty). */
export interface JobRouteIntel {
  distanceM?: number;
  durationS?: number;
  etaSource?: string;
  freeFlow?: boolean;
  options?: {
    etaMode: string;
    trafficAwareAvailable: boolean;
    trafficAwareReason?: string;
    routingProvider: string;
    freeFlowDefault: boolean;
  };
  restrictions?: Array<{
    code: string;
    severity: string;
    status: string;
    message: string;
  }>;
  depots?: Array<{
    branchId: string;
    name: string;
    role?: string;
    distanceM: number;
    durationS: number;
    etaSource: string;
    freeFlow: boolean;
  }>;
  profitability?: {
    status: string;
    distanceKm?: number;
    estimatedCost?: number;
    quotedRevenue?: number;
    margin?: number;
    currency?: string;
    basis?: string;
    unavailableReason?: string;
  };
}

export interface OtaCampaign {
  id: string;
  name: string;
  model: string;
  firmware: string;
  targets: number;
  progress: number;
  success: number;
  failed: number;
  status: OtaCampaignStatus;
  by: string;
}

export interface AlertRule {
  id?: string;
  name: string;
  cond: string;
  sev: AlertSeverity;
  scope: string;
  active: boolean;
  ruleType?: string;
  threshold?: number;
}

export type NavBadgeTone = 'critical' | 'warn';

export interface NavItem {
  id: AppView | string;
  label: string;
  icon: IconName;
  badge?: string;
  badgeTone?: NavBadgeTone;
}

export interface NavGroup {
  group: string;
  items: NavItem[];
}

export interface Toast {
  id?: number;
  tone: ToastTone;
  title: string;
  msg?: string;
}

export interface StatusMeta {
  label: string;
  color: string;
  bg: string;
  icon: IconName;
}

export type MetaTriple = [label: string, color: string, bg: string];
