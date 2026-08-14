/** Human-readable billing plan / entitlement / status labels (i18n). */

const PLAN_KEYS: Record<string, string> = {
  starter: 'billing.plans.starter',
  professional: 'billing.plans.professional',
  pro: 'billing.plans.professional',
  enterprise: 'billing.plans.enterprise',
};

const STATUS_KEYS: Record<string, string> = {
  active: 'billing.status.active',
  trialing: 'billing.status.trialing',
  past_due: 'billing.status.pastDue',
  canceled: 'billing.status.canceled',
  cancelled: 'billing.status.canceled',
  suspended: 'billing.status.suspended',
  expired: 'billing.status.expired',
};

const ENTITLEMENT_KEYS: Record<string, string> = {
  fleet: 'billing.entitlement.fleet',
  alerts: 'billing.entitlement.alerts',
  trips: 'billing.entitlement.trips',
  exports: 'billing.entitlement.exports',
  api_keys: 'billing.entitlement.apiKeys',
  analytics: 'billing.entitlement.analytics',
  dispatch: 'billing.entitlement.dispatch',
  sso: 'billing.entitlement.sso',
  ota: 'billing.entitlement.ota',
  gdpr: 'billing.entitlement.gdpr',
  reliability: 'billing.entitlement.reliability',
  tracking_links: 'billing.entitlement.trackingLinks',
  scheduled_reports: 'billing.entitlement.scheduledReports',
  fuel_analytics: 'billing.entitlement.fuelAnalytics',
  onboarding: 'billing.entitlement.onboarding',
  install_workflow: 'billing.entitlement.installWorkflow',
  hardware_stock: 'billing.entitlement.hardwareStock',
  warranty: 'billing.entitlement.warranty',
  support: 'billing.entitlement.support',
  branches: 'billing.entitlement.branches',
  custom_roles: 'billing.entitlement.customRoles',
  maintenance_depth: 'billing.entitlement.maintenanceDepth',
  driver_compliance: 'billing.entitlement.driverCompliance',
  dispatch_ops: 'billing.entitlement.dispatchOps',
  hardware_catalog: 'billing.entitlement.hardwareCatalog',
  org_branding: 'billing.entitlement.orgBranding',
  saved_views: 'billing.entitlement.savedViews',
  data_governance: 'billing.entitlement.dataGovernance',
  rental: 'billing.entitlement.rental',
  school_transport: 'billing.entitlement.schoolTransport',
  immobilize: 'billing.entitlement.immobilize',
  driver_safety: 'billing.entitlement.driverSafety',
  cold_chain: 'billing.entitlement.coldChain',
  construction: 'billing.entitlement.construction',
  waste: 'billing.entitlement.waste',
  field_service: 'billing.entitlement.fieldService',
};

type TFn = (key: string, opts?: { defaultValue?: string }) => string;

function titleCaseToken(raw: string): string {
  return raw
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function billingPlanLabel(plan: string, t: TFn): string {
  const key = PLAN_KEYS[plan.toLowerCase().trim()];
  if (key) return t(key, { defaultValue: titleCaseToken(plan) });
  return titleCaseToken(plan) || t('common.emDash', { defaultValue: '—' });
}

export function billingStatusLabel(status: string, t: TFn): string {
  const key = STATUS_KEYS[status.toLowerCase().trim()];
  if (key) return t(key, { defaultValue: titleCaseToken(status) });
  return titleCaseToken(status) || t('common.emDash', { defaultValue: '—' });
}

export function billingEntitlementLabel(entitlement: string, t: TFn): string {
  const raw = entitlement.trim();
  const key = ENTITLEMENT_KEYS[raw.toLowerCase()];
  if (key) return t(key, { defaultValue: titleCaseToken(raw) });
  return titleCaseToken(raw);
}
