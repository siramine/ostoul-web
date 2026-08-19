/** Plan comparison rows aligned with docs/api/entitlement-matrix.md (COMP-05a). */

export type PlanTier = 'starter' | 'professional' | 'enterprise';

export type PlanComparisonGroup = {
  id: string;
  labelKey: string;
};

export type PlanComparisonRow = {
  id: string;
  labelKey: string;
  groupId: string;
  starter: boolean;
  professional: boolean;
  enterprise: boolean;
};

export const PLAN_COMPARISON_GROUPS: PlanComparisonGroup[] = [
  { id: 'core', labelKey: 'billing.comparison.groups.core' },
  { id: 'pro', labelKey: 'billing.comparison.groups.pro' },
  { id: 'enterprise', labelKey: 'billing.comparison.groups.enterprise' },
];

export const PLAN_COMPARISON_ROWS: PlanComparisonRow[] = [
  {
    id: 'coreFleet',
    labelKey: 'billing.comparison.rows.coreFleet',
    groupId: 'core',
    starter: true,
    professional: true,
    enterprise: true,
  },
  {
    id: 'analyticsReporting',
    labelKey: 'billing.comparison.rows.analyticsReporting',
    groupId: 'pro',
    starter: false,
    professional: true,
    enterprise: true,
  },
  {
    id: 'integrations',
    labelKey: 'billing.comparison.rows.integrations',
    groupId: 'pro',
    starter: false,
    professional: true,
    enterprise: true,
  },
  {
    id: 'operationsDepth',
    labelKey: 'billing.comparison.rows.operationsDepth',
    groupId: 'pro',
    starter: false,
    professional: true,
    enterprise: true,
  },
  {
    id: 'verticals',
    labelKey: 'billing.comparison.rows.verticals',
    groupId: 'pro',
    starter: false,
    professional: true,
    enterprise: true,
  },
  {
    id: 'enterpriseGovernance',
    labelKey: 'billing.comparison.rows.enterpriseGovernance',
    groupId: 'enterprise',
    starter: false,
    professional: false,
    enterprise: true,
  },
];

export function planIncludesRow(plan: string, row: PlanComparisonRow): boolean {
  const p = plan.toLowerCase().trim();
  if (p === 'pro') return row.professional;
  if (p === 'enterprise') return row.enterprise;
  if (p === 'professional') return row.professional;
  return row.starter;
}
