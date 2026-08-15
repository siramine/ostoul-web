/** Nav / view → billing entitlement (IPC W12). Missing entitlement → hide nav + empty state. */

/** Nav item id → required entitlement (omit = always allowed when RBAC allows). */
export const NAV_ITEM_ENTITLEMENT: Record<string, string> = {
  map: 'fleet',
  alerts: 'alerts',
  exceptions: 'dispatch',
  reliability: 'reliability',
  jobs: 'dispatch',
  trips: 'trips',
  jobTemplates: 'dispatch_ops',
  jobSchedules: 'dispatch_ops',
  jobFailureReasons: 'dispatch_ops',
  jobImport: 'dispatch_ops',
  vehicles: 'fleet',
  assets: 'fleet',
  fuelLogs: 'dispatch',
  driverReminders: 'driver_compliance',
  driverTraining: 'driver_compliance',
  driverIncidents: 'driver_compliance',
  maintenanceVendors: 'maintenance_depth',
  maintenanceTemplates: 'maintenance_depth',
  complianceDocTypes: 'maintenance_depth',
  maintenanceReminders: 'maintenance_depth',
  hardwareStock: 'hardware_stock',
  warranties: 'warranty',
  rma: 'warranty',
  install: 'install_workflow',
  tickets: 'support',
  onboarding: 'onboarding',
  rentalCustomers: 'rental',
  rentalRatePlans: 'rental',
  rentalAgreements: 'rental',
  rentalAvailability: 'rental',
  rentalOverdue: 'rental',
  rentalStolen: 'rental',
  rentalUtilization: 'rental',
  immobilizeRequests: 'immobilize',
  schoolStudents: 'school_transport',
  schoolGuardians: 'school_transport',
  schoolAppInvites: 'school_transport',
  schoolRoutes: 'school_transport',
  schoolAssignments: 'school_transport',
  schoolRuns: 'school_transport',
  schoolCalendar: 'school_transport',
  schoolAttendanceReport: 'school_transport',
  schoolOnTimeReport: 'school_transport',
  schoolSafety: 'school_transport',
  schoolSettings: 'school_transport',
  coldChainLive: 'cold_chain',
  coldChainExcursions: 'cold_chain',
  coldChainCalibrations: 'cold_chain',
  coldChainCompliance: 'cold_chain',
  constructionHours: 'construction',
  constructionUtilization: 'construction',
  constructionWorksites: 'construction',
  constructionMovement: 'construction',
  geofences: 'fleet',
  branches: 'branches',
  roles: 'custom_roles',
  devices: 'fleet',
  ota: 'ota',
  sso: 'sso',
  gdpr: 'gdpr',
  retention: 'data_governance',
  apikeys: 'api_keys',
  reports: 'scheduled_reports',
};

export function navItemEntitlement(itemId: string): string | undefined {
  return NAV_ITEM_ENTITLEMENT[itemId];
}

export function hasNavEntitlement(
  entitlements: string[] | undefined | null,
  itemId: string,
): boolean {
  const need = navItemEntitlement(itemId);
  if (!need) return true;
  return (entitlements || []).includes(need);
}
