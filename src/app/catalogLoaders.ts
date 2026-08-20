import { api } from '../lib/api/client';
import { mapToLatLng } from '../lib/api/mappers';
import type {
  ApiKey,
  AuditEntry,
  Driver,
  DriverStatus,
  LicenseStatus,
  OtaCampaign,
  OtaCampaignStatus,
  User,
  UserStatus,
  WorkOrder,
  WorkOrderStatus,
  MaintenancePmDueItem,
  MaintenancePmDueSummary,
} from '../data/types';
import type {
  Asset,
  AssetStatus,
  CoPair,
  CoPairStatus,
  ComplianceDoc,
  ComplianceDocStatus,
  ComplianceFiling,
  ComplianceFilingStatus,
  DeviceModel,
  FeatureFlag,
  FirmwareRelease,
  FirmwareRollout,
  GdprRequest,
  GdprRequestStatus,
  GdprRequestType,
  IftaCrossing,
  Site,
  SiteType,
  SsoConnection,
  SsoConnectionStatus,
  SsoProtocol,
  VehicleClass,
  VehicleGroup,
  Webhook,
  InventoryItem,
  DeviceWarranty,
  RmaCase,
  RentalCustomer,
  RentalRatePlan,
  RentalAgreement,
  RentalVehicleBlock,
  RentalUtilizationRow,
  RentalStolenCase,
  ImmobilizeRequest,
  SchoolStudent,
  SchoolGuardian,
  SchoolRoute,
  SchoolAssignment,
  SchoolRun,
  SchoolCalendarException,
  SchoolAttendanceReportRow,
  SchoolOnTimeReportRow,
  SchoolSafetyAlert,
  SchoolTenantSettings,
  SupportTicket,
  Branch,
  CustomRole,
  MaintenanceVendor,
  MaintenanceTemplate,
  ComplianceDocType,
  MaintenanceReminderSettings,
  DriverReminderSettings,
  RetentionSettings,
  DriverTraining,
  DriverIncident,
  JobTemplate,
  JobSchedule,
  JobFailureReason,
} from '../data/domains';
import type { AppView } from '../data/types';

function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}
function num(v: unknown, fallback = 0): number {
  return typeof v === 'number' ? v : fallback;
}
function bool(v: unknown, fallback = false): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

function mapRentalAgreement(a: Record<string, unknown>): RentalAgreement {
  const geofenceIds = Array.isArray(a.geofenceIds)
    ? a.geofenceIds.map((id) => str(id)).filter(Boolean)
    : undefined;
  return {
    id: str(a.id),
    customerId: str(a.customerId),
    vehicleId: str(a.vehicleId) || undefined,
    ratePlanId: str(a.ratePlanId) || undefined,
    branchId: str(a.branchId) || undefined,
    status: str(a.status, 'draft'),
    startAt: str(a.startAt) || undefined,
    endAt: str(a.endAt) || undefined,
    depositCents: num(a.depositCents),
    currency: str(a.currency) || undefined,
    odoBaselineKm:
      typeof a.odoBaselineKm === 'number' ? a.odoBaselineKm : undefined,
    fuelBaseline: str(a.fuelBaseline) || undefined,
    mileageLimitKm:
      typeof a.mileageLimitKm === 'number' ? a.mileageLimitKm : undefined,
    overdueGraceMinutes:
      typeof a.overdueGraceMinutes === 'number'
        ? a.overdueGraceMinutes
        : undefined,
    geofenceIds,
    notes: str(a.notes) || undefined,
    overdueSince: str(a.overdueSince) || undefined,
    graceEndsAt: str(a.graceEndsAt) || undefined,
  };
}

export interface CatalogSlice {
  drivers: Driver[];
  assets: Asset[];
  classes: VehicleClass[];
  groups: VehicleGroup[];
  coPairs: CoPair[];
  maintenance: WorkOrder[];
  maintenancePmDue: MaintenancePmDueItem[];
  maintenancePmDueSummary: MaintenancePmDueSummary | null;
  hardwareStockItems: InventoryItem[];
  warranties: DeviceWarranty[];
  rma: RmaCase[];
  rentalCustomers: RentalCustomer[];
  rentalRatePlans: RentalRatePlan[];
  rentalAgreements: RentalAgreement[];
  rentalAvailability: RentalVehicleBlock[];
  rentalOverdue: RentalAgreement[];
  rentalStolen: RentalStolenCase[];
  rentalUtilization: RentalUtilizationRow[];
  immobilizeRequests: ImmobilizeRequest[];
  schoolStudents: SchoolStudent[];
  schoolGuardians: SchoolGuardian[];
  schoolRoutes: SchoolRoute[];
  schoolAssignments: SchoolAssignment[];
  schoolRuns: SchoolRun[];
  schoolCalendar: SchoolCalendarException[];
  schoolAttendanceReport: SchoolAttendanceReportRow[];
  schoolOnTimeReport: SchoolOnTimeReportRow[];
  schoolSafety: SchoolSafetyAlert[];
  schoolSettings: SchoolTenantSettings[];
  tickets: SupportTicket[];
  branches: Branch[];
  roles: CustomRole[];
  maintenanceVendors: MaintenanceVendor[];
  maintenanceTemplates: MaintenanceTemplate[];
  complianceDocTypes: ComplianceDocType[];
  maintenanceReminders: MaintenanceReminderSettings[];
  driverReminders: DriverReminderSettings[];
  retention: RetentionSettings[];
  driverTraining: DriverTraining[];
  driverIncidents: DriverIncident[];
  jobTemplates: JobTemplate[];
  jobSchedules: JobSchedule[];
  jobFailureReasons: JobFailureReason[];
  sites: Site[];
  complianceDocs: ComplianceDoc[];
  iftaCrossings: IftaCrossing[];
  complianceFilings: ComplianceFiling[];
  webhooks: Webhook[];
  deviceModels: DeviceModel[];
  firmware: FirmwareRelease[];
  ota: OtaCampaign[];
  users: User[];
  apiKeys: ApiKey[];
  audit: AuditEntry[];
  flags: FeatureFlag[];
  gdpr: GdprRequest[];
  sso: SsoConnection[];
}

export type CatalogKey = keyof CatalogSlice;

export const emptyCatalog = (): CatalogSlice => ({
  drivers: [],
  assets: [],
  classes: [],
  groups: [],
  coPairs: [],
  maintenance: [],
  maintenancePmDue: [],
  maintenancePmDueSummary: null,
  hardwareStockItems: [],
  warranties: [],
  rma: [],
  rentalCustomers: [],
  rentalRatePlans: [],
  rentalAgreements: [],
  rentalAvailability: [],
  rentalOverdue: [],
  rentalStolen: [],
  rentalUtilization: [],
  immobilizeRequests: [],
  schoolStudents: [],
  schoolGuardians: [],
  schoolRoutes: [],
  schoolAssignments: [],
  schoolRuns: [],
  schoolCalendar: [],
  schoolAttendanceReport: [],
  schoolOnTimeReport: [],
  schoolSafety: [],
  schoolSettings: [],
  tickets: [],
  branches: [],
  roles: [],
  maintenanceVendors: [],
  maintenanceTemplates: [],
  complianceDocTypes: [],
  maintenanceReminders: [],
  driverReminders: [],
  retention: [],
  driverTraining: [],
  driverIncidents: [],
  jobTemplates: [],
  jobSchedules: [],
  jobFailureReasons: [],
  sites: [],
  complianceDocs: [],
  iftaCrossings: [],
  complianceFilings: [],
  webhooks: [],
  deviceModels: [],
  firmware: [],
  ota: [],
  users: [],
  apiKeys: [],
  audit: [],
  flags: [],
  gdpr: [],
  sso: [],
});

/** Map UI view → which catalog keys to fetch. */
export function catalogKeysForView(view: AppView): CatalogKey[] {
  switch (view) {
    case 'drivers':
      return ['drivers'];
    case 'driver':
      return ['drivers', 'complianceDocs'];
    case 'vehicle':
      return ['maintenance', 'complianceDocs', 'assets', 'drivers'];
    case 'device':
      return ['ota'];
    case 'job':
      return ['assets', 'drivers'];
    case 'jobs':
      return ['assets', 'drivers'];
    case 'jobEditor':
      return ['drivers'];
    case 'jobTemplateEditor':
      return ['jobTemplates', 'branches'];
    case 'alerts':
      return ['drivers'];
    case 'driverSafety':
      return ['drivers'];
    case 'assets':
      return ['assets'];
    case 'asset':
      return ['assets', 'complianceDocs'];
    case 'classes':
      return ['classes'];
    case 'groups':
      return ['groups'];
    case 'copairs':
      return ['coPairs'];
    case 'maintenance':
      return ['maintenance'];
    case 'maintenancePmDue':
      return ['maintenancePmDue', 'maintenance'];
    case 'hardwareStock':
      return ['hardwareStockItems', 'sites'];
    case 'warranties':
      return ['warranties'];
    case 'rma':
      return ['rma'];
    case 'rentalCustomers':
      return ['rentalCustomers'];
    case 'rentalRatePlans':
      return ['rentalRatePlans'];
    case 'rentalAgreements':
      return ['rentalAgreements', 'rentalCustomers', 'rentalRatePlans'];
    case 'rentalAvailability':
      return ['rentalAvailability'];
    case 'rentalOverdue':
      return ['rentalOverdue', 'rentalCustomers'];
    case 'rentalStolen':
      return ['rentalStolen', 'rentalAgreements', 'immobilizeRequests'];
    case 'rentalUtilization':
      return ['rentalUtilization', 'rentalCustomers'];
    case 'rentalCustomerHistory':
      return ['rentalCustomers'];
    case 'rentalReviewFlags':
      return ['rentalCustomers'];
    case 'immobilizeRequests':
      return ['immobilizeRequests'];
    case 'schoolStudents':
      return ['schoolStudents', 'schoolGuardians'];
    case 'schoolGuardians':
      return ['schoolGuardians'];
    case 'schoolAppInvites':
      return ['schoolGuardians'];
    case 'schoolRoutes':
      return ['schoolRoutes'];
    case 'schoolAssignments':
      return ['schoolAssignments', 'schoolRoutes'];
    case 'schoolRuns':
      return ['schoolRuns', 'schoolRoutes', 'schoolAssignments', 'schoolSettings'];
    case 'schoolCalendar':
      return ['schoolCalendar', 'schoolRoutes'];
    case 'schoolAttendanceReport':
      return ['schoolAttendanceReport'];
    case 'schoolOnTimeReport':
      return ['schoolOnTimeReport'];
    case 'schoolSafety':
      return ['schoolSafety'];
    case 'schoolSettings':
      return ['schoolSettings'];
    case 'tickets':
      return ['tickets'];
    case 'branches':
      return ['branches'];
    case 'roles':
      return ['roles'];
    case 'maintenanceVendors':
      return ['maintenanceVendors'];
    case 'maintenanceTemplates':
      return ['maintenanceTemplates', 'maintenanceVendors'];
    case 'complianceDocTypes':
      return ['complianceDocTypes'];
    case 'maintenanceReminders':
      return ['maintenanceReminders'];
    case 'driverReminders':
      return ['driverReminders'];
    case 'retention':
      return ['retention'];
    case 'driverTraining':
      return ['driverTraining', 'drivers'];
    case 'driverIncidents':
      return ['driverIncidents', 'drivers'];
    case 'jobTemplates':
      return ['jobTemplates', 'branches'];
    case 'jobSchedules':
      return ['jobSchedules', 'jobTemplates'];
    case 'jobFailureReasons':
      return ['jobFailureReasons'];
    case 'jobImport':
      return [];
    case 'sites':
      return ['sites'];
    case 'users':
      return ['users', 'roles'];
    case 'compliance':
      return ['complianceDocs', 'iftaCrossings', 'complianceFilings'];
    case 'webhooks':
      return ['webhooks'];
    case 'models':
      return ['deviceModels'];
    case 'firmware':
      return ['firmware'];
    case 'ota':
    case 'otaDetail':
      return ['ota'];
    case 'apikeys':
      return ['apiKeys'];
    case 'audit':
      return ['audit'];
    case 'flags':
      return ['flags'];
    case 'gdpr':
      return ['gdpr'];
    case 'sso':
      return ['sso'];
    case 'overview':
      return ['maintenance', 'maintenancePmDue', 'complianceDocs'];
    default:
      return [];
  }
}

export async function fetchCatalogKey(key: CatalogKey): Promise<Partial<CatalogSlice>> {
  switch (key) {
    case 'drivers': {
      const res = await api.listDrivers();
      return {
        drivers: (res.items || []).map((d) => ({
          id: str(d.id),
          name: str(d.name),
          status: str(d.status, 'off-duty') as DriverStatus,
          vehicle: str(d.vehiclePlate),
          phone: str(d.phone),
          email: str(d.email) || undefined,
          employeeId: str(d.employeeId) || undefined,
          employmentStatus: str(d.employmentStatus) || undefined,
          license: str(d.license, 'valid') as LicenseStatus,
          licenseClass: str(d.licenseClass) || undefined,
          licenseNumber: str(d.licenseNumber) || undefined,
          licenseExpiry: str(d.licenseExpiry) || undefined,
          hireDate: str(d.hireDate) || undefined,
          notes: str(d.notes) || undefined,
          photoUrl: str(d.photoUrl) || undefined,
          safety:
            d.safety == null && d.safetyScore == null
              ? null
              : num(d.safety ?? d.safetyScore),
          lastTrip: str(d.lastTrip),
        })),
      };
    }
    case 'assets': {
      const res = await api.listAssets();
      return {
        assets: (res.items || []).map((a) => ({
          id: str(a.id),
          name: str(a.name),
          type: str(a.type),
          plate: str(a.plate) || undefined,
          assignedVehicle:
            str(a.assignedVehicle) || str(a.assignedVehicleId) || undefined,
          site: str(a.site) || str(a.siteName) || str(a.siteId),
          serial: str(a.serial) || undefined,
          notes: str(a.notes) || undefined,
          photoUrl: str(a.photoUrl) || undefined,
          status: str(a.status, 'active') as AssetStatus,
        })),
      };
    }
    case 'classes': {
      const res = await api.listVehicleClasses();
      return {
        classes: (res.items || []).map((c) => ({
          id: str(c.id),
          name: str(c.name),
          capacity: str(c.capacity),
          fuelType: str(c.fuelType),
          markerColor: str(c.markerColor),
          vehicleCount: num(c.vehicleCount),
        })),
      };
    }
    case 'groups': {
      const res = await api.listVehicleGroups();
      return {
        groups: (res.items || []).map((g) => ({
          id: str(g.id),
          name: str(g.name),
          parent: str(g.parent) || undefined,
          manager: str(g.manager),
          vehicleCount: num(g.vehicleCount),
          region: str(g.region),
        })),
      };
    }
    case 'coPairs': {
      const res = await api.listCoPairs();
      return {
        coPairs: (res.items || []).map((p) => ({
          id: str(p.id),
          primaryDriver: str(p.primaryDriver),
          coDriver: str(p.coDriver),
          vehicle: str(p.vehicle),
          effectiveFrom: str(p.effectiveFrom),
          effectiveTo: str(p.effectiveTo) || undefined,
          status: str(p.status, 'active') as CoPairStatus,
        })),
      };
    }
    case 'maintenance': {
      const res = await api.listMaintenance();
      return {
        maintenance: (res.items || []).map((w) => ({
          id: str(w.id),
          vehicle: str(w.vehicle),
          type: str(w.type),
          priority: (str(w.priority, 'Medium') as WorkOrder['priority']),
          due: str(w.due),
          assignee: str(w.assignee),
          status: str(w.status, 'scheduled') as WorkOrderStatus,
          cost: str(w.cost),
        })),
      };
    }
    case 'maintenancePmDue': {
      try {
        const res = await api.listMaintenancePmDue();
        const summary = res.summary || {};
        return {
          maintenancePmDue: (res.items || []).map(
            (row): MaintenancePmDueItem => ({
              id: str(row.id),
              kind: (str(row.kind, 'work_order') as MaintenancePmDueItem['kind']),
              urgency: (str(row.urgency, 'due_soon') as MaintenancePmDueItem['urgency']),
              vehicleId: str(row.vehicleId) || undefined,
              vehicle: str(row.vehicle),
              templateId: str(row.templateId) || undefined,
              templateName: str(row.templateName) || undefined,
              workOrderId: str(row.workOrderId) || undefined,
              scheduleId: str(row.scheduleId) || undefined,
              serviceType: str(row.serviceType),
              due: str(row.due),
              detail: str(row.detail) || undefined,
              blocksDispatch: row.blocksDispatch === true,
              priority: str(row.priority) || undefined,
              assignee: str(row.assignee) || undefined,
              workOrderStatus: str(row.workOrderStatus) || undefined,
            }),
          ),
          maintenancePmDueSummary: {
            overdue: num(summary.overdue),
            dueSoon: num(summary.dueSoon),
            scheduleGap: num(summary.scheduleGap),
            total: num(summary.total),
          } satisfies MaintenancePmDueSummary,
        };
      } catch {
        return { maintenancePmDue: [], maintenancePmDueSummary: null };
      }
    }
    case 'hardwareStockItems': {
      const res = await api.listHardwareStockItems();
      return {
        hardwareStockItems: (res.items || []).map((it) => ({
          id: str(it.id),
          siteId: str(it.siteId),
          sku: str(it.sku) || undefined,
          model: str(it.model) || undefined,
          serial: str(it.serial) || undefined,
          imei: str(it.imei) || undefined,
          status: str(it.status, 'in_stock'),
          deviceId: str(it.deviceId) || undefined,
          vehicleId: str(it.vehicleId) || undefined,
          simId: str(it.simId) || undefined,
          reservedFor: str(it.reservedFor) || undefined,
          notes: str(it.notes) || undefined,
        })),
      };
    }
    case 'warranties': {
      const res = await api.listWarranties();
      return {
        warranties: (res.items || []).map((w) => ({
          id: str(w.id),
          deviceId: str(w.deviceId),
          startsAt: str(w.startsAt),
          endsAt: str(w.endsAt),
          provider: str(w.provider) || undefined,
          terms: str(w.terms) || undefined,
          status: str(w.status, 'active'),
        })),
      };
    }
    case 'rma': {
      const res = await api.listRma();
      return {
        rma: (res.items || []).map((c) => ({
          id: str(c.id),
          warrantyId: str(c.warrantyId) || undefined,
          deviceId: str(c.deviceId),
          status: str(c.status, 'open'),
          reason: str(c.reason) || undefined,
          costCents: typeof c.costCents === 'number' ? c.costCents : undefined,
          currency: str(c.currency) || undefined,
          replacementDeviceId: str(c.replacementDeviceId) || undefined,
          notes: str(c.notes) || undefined,
        })),
      };
    }
    case 'rentalCustomers': {
      const res = await api.listRentalCustomers();
      return {
        rentalCustomers: (res.items || []).map((c) => ({
          id: str(c.id),
          name: str(c.name),
          email: str(c.email) || undefined,
          phone: str(c.phone) || undefined,
          nationalId: str(c.nationalId) || undefined,
          licenseNo: str(c.licenseNo) || undefined,
          docsNotes: str(c.docsNotes) || undefined,
          blacklisted: bool(c.blacklisted),
          notes: str(c.notes) || undefined,
          reviewCount: num(c.reviewCount) || undefined,
          completedAgreementCount: num(c.completedAgreementCount) || undefined,
          avgPunctuality: typeof c.avgPunctuality === 'number' ? c.avgPunctuality : undefined,
          avgCleanliness: typeof c.avgCleanliness === 'number' ? c.avgCleanliness : undefined,
          avgCommunication: typeof c.avgCommunication === 'number' ? c.avgCommunication : undefined,
          avgVehicleRespect: typeof c.avgVehicleRespect === 'number' ? c.avgVehicleRespect : undefined,
          avgOverall: typeof c.avgOverall === 'number' ? c.avgOverall : undefined,
        })),
      };
    }
    case 'rentalRatePlans': {
      const res = await api.listRentalRatePlans();
      return {
        rentalRatePlans: (res.items || []).map((p) => ({
          id: str(p.id),
          name: str(p.name),
          currency: str(p.currency, 'MAD'),
          dailyCents: num(p.dailyCents),
          hourlyCents: num(p.hourlyCents),
          perKmCents: num(p.perKmCents),
          overtimeCents: num(p.overtimeCents),
          excessKmCents: num(p.excessKmCents),
          includedKmPerDay: num(p.includedKmPerDay),
          active: bool(p.active, true),
          notes: str(p.notes) || undefined,
        })),
      };
    }
    case 'rentalAgreements': {
      const res = await api.listRentalAgreements();
      return {
        rentalAgreements: (res.items || []).map(mapRentalAgreement),
      };
    }
    case 'rentalOverdue': {
      const res = await api.listRentalOverdue();
      return {
        rentalOverdue: (res.items || []).map(mapRentalAgreement),
      };
    }
    case 'rentalStolen': {
      const res = await api.listRentalStolen();
      return {
        rentalStolen: (res.items || []).map((c) => ({
          id: str(c.id),
          agreementId: str(c.agreementId),
          vehicleId: str(c.vehicleId) || undefined,
          customerId: str(c.customerId) || undefined,
          status: str(c.status, 'open'),
          notes: str(c.notes) || undefined,
          policeRef: str(c.policeRef) || undefined,
          immobilizeRequestId: str(c.immobilizeRequestId) || undefined,
          alertId: str(c.alertId) || undefined,
          declaredBy: str(c.declaredBy) || undefined,
          resolvedBy: str(c.resolvedBy) || undefined,
          resolution: str(c.resolution) || undefined,
          declaredAt: str(c.declaredAt) || undefined,
          resolvedAt: str(c.resolvedAt) || undefined,
          immobilizeSkippedReason: str(c.immobilizeSkippedReason) || undefined,
        })),
      };
    }
    case 'rentalUtilization': {
      const to = new Date();
      const from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const res = await api.listRentalUtilization(from.toISOString(), to.toISOString());
      return {
        rentalUtilization: (res.items || []).map((row) => ({
          agreementId: str(row.agreementId),
          customerId: str(row.customerId),
          vehicleId: str(row.vehicleId) || undefined,
          branchId: str(row.branchId) || undefined,
          status: str(row.status),
          startAt: str(row.startAt) || undefined,
          endAt: str(row.endAt) || undefined,
          checkedOutAt: str(row.checkedOutAt) || undefined,
          returnedAt: str(row.returnedAt) || undefined,
          daysOut: num(row.daysOut),
          distanceKm: num(row.distanceKm),
          draftChargeCents: num(row.draftChargeCents),
          currency: str(row.currency) || undefined,
        })),
      };
    }
    case 'rentalAvailability': {
      const from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const to = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
      const res = await api.listRentalAvailability(from, to);
      return {
        rentalAvailability: (res.items || []).map((b) => ({
          id: str(b.id),
          vehicleId: str(b.vehicleId),
          agreementId: str(b.agreementId) || undefined,
          kind: str(b.kind, 'reserved'),
          startAt: str(b.startAt),
          endAt: str(b.endAt),
          notes: str(b.notes) || undefined,
          customerId: str(b.customerId) || undefined,
          customerName: str(b.customerName) || undefined,
          agreementStatus: str(b.agreementStatus) || undefined,
        })),
      };
    }
    case 'immobilizeRequests': {
      const res = await api.listImmobilizeRequests();
      return {
        immobilizeRequests: (res.items || []).map((r) => ({
          id: str(r.id),
          vehicleId: str(r.vehicleId),
          agreementId: str(r.agreementId) || undefined,
          reason: str(r.reason),
          status: str(r.status, 'pending_approval'),
          requesterUserId: str(r.requesterUserId) || undefined,
          approverUserId: str(r.approverUserId) || undefined,
          commandStubbed: Boolean(r.commandStubbed),
          speedKmhAtRequest:
            typeof r.speedKmhAtRequest === 'number' ? r.speedKmhAtRequest : undefined,
          speedKmhAtApprove:
            typeof r.speedKmhAtApprove === 'number' ? r.speedKmhAtApprove : undefined,
          createdAt: str(r.createdAt) || undefined,
          updatedAt: str(r.updatedAt) || undefined,
        })),
      };
    }
    case 'schoolStudents': {
      const res = await api.listSchoolStudents();
      return {
        schoolStudents: (res.items || []).map((s) => ({
          id: str(s.id),
          firstName: str(s.firstName),
          lastName: str(s.lastName),
          externalRef: str(s.externalRef) || undefined,
          grade: str(s.grade) || undefined,
          className: str(s.className) || undefined,
          status: str(s.status, 'active'),
          medicalNotes: str(s.medicalNotes) || undefined,
          notes: str(s.notes) || undefined,
        })),
      };
    }
    case 'schoolGuardians': {
      const res = await api.listSchoolGuardians();
      return {
        schoolGuardians: (res.items || []).map((g) => ({
          id: str(g.id),
          name: str(g.name),
          email: str(g.email) || undefined,
          phone: str(g.phone) || undefined,
          notifyEmail: bool(g.notifyEmail, true),
          notifySms: bool(g.notifySms),
          notifyPush: bool(g.notifyPush, true),
          notes: str(g.notes) || undefined,
          lastInvitedAt: str(g.lastInvitedAt) || undefined,
        })),
      };
    }
    case 'schoolRoutes': {
      const res = await api.listSchoolRoutes();
      return {
        schoolRoutes: (res.items || []).map((r) => ({
          id: str(r.id),
          name: str(r.name),
          code: str(r.code) || undefined,
          direction: str(r.direction, 'outbound'),
          active: bool(r.active, true),
          notes: str(r.notes) || undefined,
        })),
      };
    }
    case 'schoolAssignments': {
      const res = await api.listSchoolAssignments();
      return {
        schoolAssignments: (res.items || []).map((a) => ({
          id: str(a.id),
          routeId: str(a.routeId),
          vehicleId: str(a.vehicleId) || undefined,
          driverId: str(a.driverId) || undefined,
          status: str(a.status, 'active'),
          effectiveFrom: str(a.effectiveFrom) || undefined,
          effectiveTo: str(a.effectiveTo) || undefined,
          notes: str(a.notes) || undefined,
        })),
      };
    }
    case 'schoolRuns': {
      const today = new Date().toISOString().slice(0, 10);
      const res = await api.listSchoolRuns({ date: today });
      return {
        schoolRuns: (res.items || []).map((r) => ({
          id: str(r.id),
          assignmentId: str(r.assignmentId),
          routeId: str(r.routeId),
          vehicleId: str(r.vehicleId) || undefined,
          driverId: str(r.driverId) || undefined,
          runDate: str(r.runDate, today),
          status: str(r.status, 'scheduled'),
          startedAt: str(r.startedAt) || undefined,
          completedAt: str(r.completedAt) || undefined,
          notes: str(r.notes) || undefined,
          sosAlertId: str(r.sosAlertId) || undefined,
        })),
      };
    }
    case 'schoolSettings': {
      const res = await api.getSchoolSettings();
      return {
        schoolSettings: [
          {
            id: str(res.tenantId, 'settings'),
            tenantId: str(res.tenantId),
            positionSource: str(res.positionSource, 'hybrid'),
            precisionM: num(res.precisionM, 50),
            shareMedicalWithDriver: bool(res.shareMedicalWithDriver, false),
            autoBoard: bool(res.autoBoard, false),
            corridorRadiusM: num(res.corridorRadiusM, 200),
            arrivalImminentM: num(res.arrivalImminentM, 500),
            notifyParentOnDeviation: bool(res.notifyParentOnDeviation, false),
            updatedAt: str(res.updatedAt) || undefined,
          },
        ],
      };
    }
    case 'schoolCalendar': {
      const res = await api.listSchoolCalendarExceptions();
      return {
        schoolCalendar: (res.items || []).map((ex) => ({
          id: str(ex.id),
          date: str(ex.date),
          kind: str(ex.kind),
          routeId: str(ex.routeId) || undefined,
          altRouteId: str(ex.altRouteId) || undefined,
          name: str(ex.name) || undefined,
          notes: str(ex.notes) || undefined,
        })),
      };
    }
    case 'schoolAttendanceReport': {
      const to = new Date().toISOString().slice(0, 10);
      const from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const res = await api.listSchoolAttendanceReport(from, to);
      return {
        schoolAttendanceReport: (res.items || []).map((row) => ({
          studentId: str(row.studentId),
          studentName: str(row.studentName),
          grade: str(row.grade) || undefined,
          className: str(row.className) || undefined,
          runDays: num(row.runDays),
          boardedCount: num(row.boardedCount),
          alightedCount: num(row.alightedCount),
          absentCount: num(row.absentCount),
          noShowCount: num(row.noShowCount),
        })),
      };
    }
    case 'schoolOnTimeReport': {
      const to = new Date().toISOString().slice(0, 10);
      const from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const res = await api.listSchoolOnTimeReport(from, to);
      return {
        schoolOnTimeReport: (res.items || []).map((row) => ({
          date: str(row.date),
          runId: str(row.runId),
          routeId: str(row.routeId),
          routeName: str(row.routeName),
          stopId: str(row.stopId),
          stopName: str(row.stopName),
          windowStart: str(row.windowStart) || undefined,
          windowEnd: str(row.windowEnd) || undefined,
          arrivedAt: str(row.arrivedAt) || undefined,
          delayMinutes:
            typeof row.delayMinutes === 'number' ? row.delayMinutes : undefined,
          onTime: typeof row.onTime === 'boolean' ? row.onTime : undefined,
          status: str(row.status),
        })),
      };
    }
    case 'schoolSafety': {
      const res = await api.listSchoolSafety({ status: 'active' });
      return {
        schoolSafety: (res.items || []).map((a) => ({
          id: str(a.id),
          severity: str(a.severity),
          type: str(a.type),
          vehicleId: str(a.vehicleId) || undefined,
          status: str(a.status, 'active'),
          notes: str(a.notes) || undefined,
          createdAt: str(a.createdAt) || undefined,
          lat: a.lat != null ? num(a.lat) : undefined,
          lng: a.lng != null ? num(a.lng) : undefined,
        })),
      };
    }
    case 'tickets': {
      const res = await api.listSupportTickets();
      return {
        tickets: (res.items || []).map((t) => ({
          id: str(t.id),
          subject: str(t.subject),
          description: str(t.description) || undefined,
          severity: str(t.severity, 'medium'),
          status: str(t.status, 'open'),
          assigneeUserId: str(t.assigneeUserId) || undefined,
          vehicleId: str(t.vehicleId) || undefined,
          deviceId: str(t.deviceId) || undefined,
          slaDueAt: str(t.slaDueAt) || undefined,
          resolvedAt: str(t.resolvedAt) || undefined,
          createdBy: str(t.createdBy) || undefined,
        })),
      };
    }
    case 'branches': {
      const res = await api.listBranches();
      return {
        branches: (res.items || []).map((b) => {
          const lat =
            typeof b.lat === 'number' && Number.isFinite(b.lat) ? b.lat : undefined;
          const lng =
            typeof b.lng === 'number' && Number.isFinite(b.lng) ? b.lng : undefined;
          return {
            id: str(b.id),
            name: str(b.name),
            code: str(b.code) || undefined,
            address: str(b.address) || undefined,
            city: str(b.city) || undefined,
            contact: str(b.contact) || undefined,
            notes: str(b.notes) || undefined,
            lat,
            lng,
          };
        }),
      };
    }
    case 'roles': {
      const res = await api.listRoles();
      return {
        roles: (res.items || []).map((r) => ({
          id: str(r.id),
          name: str(r.name),
          description: str(r.description) || undefined,
          permissions: Array.isArray(r.permissions)
            ? (r.permissions as unknown[]).map((p) => String(p))
            : [],
        })),
      };
    }
    case 'maintenanceVendors': {
      const res = await api.listMaintenanceVendors();
      return {
        maintenanceVendors: (res.items || []).map((v) => ({
          id: str(v.id),
          name: str(v.name),
          contact: str(v.contact) || undefined,
          phone: str(v.phone) || undefined,
          email: str(v.email) || undefined,
          address: str(v.address) || undefined,
          notes: str(v.notes) || undefined,
        })),
      };
    }
    case 'maintenanceTemplates': {
      const res = await api.listMaintenanceTemplates();
      return {
        maintenanceTemplates: (res.items || []).map((t) => ({
          id: str(t.id),
          name: str(t.name),
          serviceType: str(t.serviceType, 'Service'),
          priority: str(t.priority, 'Medium'),
          intervalDays: num(t.intervalDays),
          intervalKm: num(t.intervalKm),
          intervalHours: num(t.intervalHours),
          defaultVendorId: str(t.defaultVendorId) || undefined,
          notes: str(t.notes) || undefined,
          active: bool(t.active, true),
        })),
      };
    }
    case 'complianceDocTypes': {
      const res = await api.listComplianceDocTypes();
      return {
        complianceDocTypes: (res.items || []).map((d) => ({
          id: str(d.id),
          name: str(d.name),
          entityType: str(d.entityType, 'vehicle'),
          required: bool(d.required, false),
          notes: str(d.notes) || undefined,
        })),
      };
    }
    case 'maintenanceReminders': {
      const res = await api.getMaintenanceReminderSettings();
      const recipients = Array.isArray(res.recipients)
        ? (res.recipients as unknown[]).map((p) => String(p))
        : [];
      return {
        maintenanceReminders: [
          {
            id: str(res.tenantId, 'settings'),
            tenantId: str(res.tenantId),
            daysBefore: num(res.daysBefore, 7),
            recipients,
            active: bool(res.active, true),
            lastRunAt: str(res.lastRunAt) || undefined,
            updatedAt: str(res.updatedAt) || undefined,
          },
        ],
      };
    }
    case 'driverReminders': {
      const res = await api.getDriverReminderSettings();
      const recipients = Array.isArray(res.recipients)
        ? (res.recipients as unknown[]).map((p) => String(p))
        : [];
      return {
        driverReminders: [
          {
            id: str(res.tenantId, 'settings'),
            tenantId: str(res.tenantId),
            daysBefore: num(res.daysBefore, 7),
            recipients,
            active: bool(res.active, true),
            lastRunAt: str(res.lastRunAt) || undefined,
            updatedAt: str(res.updatedAt) || undefined,
          },
        ],
      };
    }
    case 'retention': {
      const res = await api.getRetentionSettings();
      return {
        retention: [
          {
            id: str(res.tenantId, 'settings'),
            tenantId: str(res.tenantId),
            retentionDays: num(res.retentionDays, 90),
            legalHold: bool(res.legalHold, false),
            updatedAt: str(res.updatedAt) || undefined,
          },
        ],
      };
    }
    case 'driverTraining': {
      const driversRes = await api.listDrivers();
      const drivers = (driversRes.items || []).slice(0, 30);
      const batches = await Promise.all(
        drivers.map(async (d) => {
          const driverId = str(d.id);
          const driverName = str(d.name);
          try {
            const res = await api.listDriverTraining(driverId);
            return (res.items || []).map((t) => ({
              id: str(t.id),
              driverId: str(t.driverId, driverId),
              driverName,
              courseName: str(t.courseName),
              provider: str(t.provider) || undefined,
              completedAt: str(t.completedAt) || undefined,
              expiresAt: str(t.expiresAt) || undefined,
              notes: str(t.notes) || undefined,
            }));
          } catch {
            return [];
          }
        }),
      );
      return { driverTraining: batches.flat() };
    }
    case 'driverIncidents': {
      const driversRes = await api.listDrivers();
      const drivers = (driversRes.items || []).slice(0, 30);
      const batches = await Promise.all(
        drivers.map(async (d) => {
          const driverId = str(d.id);
          const driverName = str(d.name);
          try {
            const res = await api.listDriverIncidents(driverId);
            return (res.items || []).map((t) => ({
              id: str(t.id),
              driverId: str(t.driverId, driverId),
              driverName,
              occurredAt: str(t.occurredAt) || undefined,
              severity: str(t.severity, 'medium'),
              category: str(t.category),
              description: str(t.description) || undefined,
              status: str(t.status, 'open'),
              notes: str(t.notes) || undefined,
            }));
          } catch {
            return [];
          }
        }),
      );
      return { driverIncidents: batches.flat() };
    }
    case 'jobTemplates': {
      const res = await api.listJobTemplates();
      return {
        jobTemplates: (res.items || []).map((t) => {
          const stopsRaw = Array.isArray(t.stops) ? t.stops : [];
          const stops = stopsRaw.map((raw, idx) => {
            const s = (raw || {}) as Record<string, unknown>;
            return {
              seq: num(s.seq, idx + 1),
              kind: str(s.kind, 'pickup'),
              address: str(s.address),
              lat: num(s.lat),
              lng: num(s.lng),
            };
          });
          return {
            id: str(t.id),
            name: str(t.name),
            customerName: str(t.customerName) || undefined,
            priority: str(t.priority, 'Medium'),
            notes: str(t.notes) || undefined,
            branchId: str(t.branchId) || undefined,
            requiredPayloadKg: num(t.requiredPayloadKg) || undefined,
            requiredLicenseClass: str(t.requiredLicenseClass) || undefined,
            stops,
            active: bool(t.active, true),
          };
        }),
      };
    }
    case 'jobSchedules': {
      const [schedulesRes, templatesRes] = await Promise.all([
        api.listJobSchedules(),
        api.listJobTemplates(),
      ]);
      const templateNames = new Map(
        (templatesRes.items || []).map((t) => [str(t.id), str(t.name)]),
      );
      return {
        jobSchedules: (schedulesRes.items || []).map((s) => {
          const templateId = str(s.templateId);
          return {
            id: str(s.id),
            templateId,
            templateName: templateNames.get(templateId),
            name: str(s.name) || undefined,
            intervalDays: num(s.intervalDays, 7),
            nextRunAt: str(s.nextRunAt),
            active: bool(s.active, true),
            lastRunAt: str(s.lastRunAt) || undefined,
          };
        }),
      };
    }
    case 'jobFailureReasons': {
      const res = await api.listJobFailureReasons();
      return {
        jobFailureReasons: (res.items || []).map((f) => ({
          id: str(f.id),
          code: str(f.code),
          label: str(f.label),
          active: bool(f.active, true),
        })),
      };
    }
    case 'sites': {
      const res = await api.listSites();
      return {
        sites: (res.items || []).map((s) => {
          const x = num(s.x, 50);
          const y = num(s.y, 50);
          const fromXy = mapToLatLng(x, y);
          const lat = Number(s.lat);
          const lng = Number(s.lng);
          return {
            id: str(s.id),
            name: str(s.name),
            type: str(s.type, 'depot') as SiteType,
            address: str(s.address),
            city: str(s.city),
            contact: str(s.contact),
            vehiclesPresent: num(s.vehiclesPresent),
            hours: str(s.hours),
            branchId: str(s.branchId) || undefined,
            x,
            y,
            lat: Number.isFinite(lat) ? lat : fromXy.lat,
            lng: Number.isFinite(lng) ? lng : fromXy.lng,
          };
        }),
      };
    }
    case 'complianceDocs': {
      const res = await api.listComplianceDocs();
      return {
        complianceDocs: (res.items || []).map((d) => ({
          id: str(d.id),
          entity: str(d.entity),
          entityId: str(d.entityId) || undefined,
          entityType: str(d.entityType, 'vehicle') as ComplianceDoc['entityType'],
          doc: str(d.doc),
          expiry: str(d.expiry),
          status: str(d.status, 'valid') as ComplianceDocStatus,
          downloadUrl: str(d.downloadUrl) || undefined,
          originalName: str(d.originalName) || undefined,
        })),
      };
    }
    case 'iftaCrossings': {
      const res = await api.listIftaCrossings();
      return {
        iftaCrossings: (res.items || []).map((c) => ({
          id: str(c.id),
          plate: str(c.plate),
          fromJuris: str(c.fromJuris),
          toJuris: str(c.toJuris),
          date: str(c.date),
          distance: (() => {
            const n = parseInt(str(c.odo).replace(/[^\d]/g, ''), 10);
            return Number.isFinite(n) ? n : 0;
          })(),
        })),
      };
    }
    case 'complianceFilings': {
      const res = await api.listComplianceFilings();
      return {
        complianceFilings: (res.items || []).map((f) => ({
          id: str(f.id),
          periodStart: str(f.periodStart),
          periodEnd: str(f.periodEnd),
          status: str(f.status, 'draft') as ComplianceFilingStatus,
          exportArtifactId: str(f.exportArtifactId) || undefined,
          submittedAt: str(f.submittedAt) || undefined,
          externalRef: str(f.externalRef) || undefined,
          notes: str(f.notes) || undefined,
          createdAt: str(f.createdAt) || undefined,
          updatedAt: str(f.updatedAt) || undefined,
          downloadUrl: str(f.downloadUrl) || undefined,
        })) as ComplianceFiling[],
      };
    }
    case 'webhooks': {
      const res = await api.listWebhooks();
      return {
        webhooks: (res.items || []).map((w) => ({
          id: str(w.id),
          name: str(w.name),
          endpoint: str(w.endpoint),
          events: str(w.events),
          active: bool(w.active, true),
          successRate: num(w.successRate),
          lastDelivery: str(w.lastDelivery),
          deliveries: num(w.deliveries),
        })),
      };
    }
    case 'deviceModels': {
      const res = await api.listDeviceModels();
      return {
        deviceModels: (res.items || []).map((m) => ({
          id: str(m.id),
          name: str(m.name),
          manufacturer: str(m.manufacturer),
          protocol: str(m.protocol),
          decoder: str(m.decoder),
          capabilities: str(m.capabilities),
          firmwareCompat: str(m.firmwareCompat),
          capCan: Boolean(m.capCan),
          capFuelProbe: Boolean(m.capFuelProbe),
          capCamera: Boolean(m.capCamera),
          capTemp: Boolean(m.capTemp),
          capIo: Boolean(m.capIo),
          capBackupBattery: Boolean(m.capBackupBattery),
          capImmobilize: Boolean(m.capImmobilize),
          certifications: str(m.certifications),
          protocolNotes: str(m.protocolNotes),
          compatibilityRules: str(m.compatibilityRules) || '{}',
        })),
      };
    }
    case 'firmware': {
      const res = await api.listFirmware();
      return {
        firmware: (res.items || []).map((f) => ({
          id: str(f.id),
          version: str(f.version),
          model: str(f.model),
          rollout: str(f.rollout, 'draft') as FirmwareRollout,
          size: str(f.size),
          released: str(f.released),
          notes: str(f.notes),
        })),
      };
    }
    case 'ota': {
      const res = await api.listOtaCampaigns();
      return {
        ota: (res.items || []).map((c) => ({
          id: str(c.id),
          name: str(c.name),
          model: str(c.model),
          firmware: str(c.firmware),
          targets: num(c.targets),
          progress: num(c.progress),
          success: num(c.success),
          failed: num(c.failed),
          status: str(c.status, 'scheduled') as OtaCampaignStatus,
          by: str(c.createdBy),
        })),
      };
    }
    case 'users': {
      const res = await api.listUsers();
      return {
        users: (res.items || []).map((u) => ({
          id: str(u.id) || undefined,
          userId: str(u.userId) || undefined,
          name: str(u.name),
          email: str(u.email),
          role: str(u.role),
          status: str(u.status, 'active') as UserStatus,
          mfa: bool(u.mfaEnabled) || bool(u.mfa),
          lastActive: str(u.lastActive),
        })),
      };
    }
    case 'apiKeys': {
      const res = await api.listApiKeys();
      return {
        apiKeys: (res.items || []).map((k) => ({
          id: str(k.id),
          name: str(k.name),
          prefix: str(k.prefix),
          scopes: str(k.scopes),
          created: str(k.created),
          lastUsed: str(k.lastUsed),
          status: str(k.status, 'active') as ApiKey['status'],
        })),
      };
    }
    case 'audit': {
      const res = await api.listAudit();
      return {
        audit: (res.items || []).map((a) => ({
          actor: str(a.actor),
          action: str(a.action),
          entity: str(a.entity),
          time: str(a.time),
          ip: str(a.ip),
        })),
      };
    }
    case 'flags': {
      const res = await api.listFeatureFlags();
      return {
        flags: (res.items || []).map((f) => ({
          id: str(f.id),
          name: str(f.name),
          env: str(f.env),
          enabled: bool(f.enabled),
          rolloutPct: num(f.rolloutPct),
          owner: str(f.owner),
          updated: str(f.updated),
        })),
      };
    }
    case 'gdpr': {
      const res = await api.listGdprRequests();
      return {
        gdpr: (res.items || []).map((g) => ({
          id: str(g.id),
          type: str(g.type, 'export') as GdprRequestType,
          subject: str(g.subject),
          status: str(g.status, 'queued') as GdprRequestStatus,
          requested: str(g.requested) || str(g.requestedAt),
          due: str(g.due) || str(g.dueAt),
          downloadUrl: str(g.downloadUrl) || undefined,
          artifactFileName: str(g.artifactFileName) || undefined,
        })),
      };
    }
    case 'sso': {
      const res = await api.listSsoConnections();
      return {
        sso: (res.items || []).map((s) => {
          const proto = str(s.protocol, 'oidc').toLowerCase();
          const st = str(s.status, 'active').toLowerCase();
          return {
            id: str(s.id),
            name: str(s.name),
            protocol: (proto === 'saml' ? 'SAML' : 'OIDC') as SsoProtocol,
            status: (st === 'disabled' || st === 'error'
              ? 'error'
              : st === 'draft'
                ? 'draft'
                : 'connected') as SsoConnectionStatus,
            lastSync: str(s.lastSync),
            usersProvisioned: num(s.usersProvisioned),
            domain: str(s.domain) || undefined,
            scimBaseUrl: str(s.scimBaseUrl) || undefined,
            defaultRole: str(s.defaultRole) || undefined,
            scimTokenConfigured: Boolean(s.scimTokenConfigured),
          };
        }),
      };
    }
    default:
      return {};
  }
}
