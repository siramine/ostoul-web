import { describe, expect, it } from 'vitest';
import {
  billingEntitlementLabel,
  billingPlanLabel,
  billingStatusLabel,
} from './labels';

const t = (key: string) => key;

describe('billing labels', () => {
  it('maps known plans and statuses to i18n keys', () => {
    expect(billingPlanLabel('professional', t)).toBe('billing.plans.professional');
    expect(billingPlanLabel('pro', t)).toBe('billing.plans.professional');
    expect(billingStatusLabel('past_due', t)).toBe('billing.status.pastDue');
    expect(billingStatusLabel('active', t)).toBe('billing.status.active');
    expect(billingStatusLabel('expired', t)).toBe('billing.status.expired');
    expect(billingStatusLabel('trialing', t)).toBe('billing.status.trialing');
  });

  it('maps entitlements and falls back for unknowns', () => {
    expect(billingEntitlementLabel('tracking_links', t)).toBe(
      'billing.entitlement.trackingLinks',
    );
    expect(billingEntitlementLabel('api_keys', t)).toBe('billing.entitlement.apiKeys');
    expect(billingEntitlementLabel('driver_safety', t)).toBe(
      'billing.entitlement.driverSafety',
    );
    expect(billingEntitlementLabel('cold_chain', t)).toBe('billing.entitlement.coldChain');
    expect(billingEntitlementLabel('field_service', t)).toBe(
      'billing.entitlement.fieldService',
    );
    expect(billingEntitlementLabel('custom_flag', t)).toBe('Custom Flag');
  });
});
