import { useTranslation } from 'react-i18next';
import type { IconName } from '../../lib/icons';
import { billingEntitlementLabel } from '../../lib/billing/labels';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

export interface PlanUpgradeEmptyProps {
  title: string;
  hint?: string;
  entitlement?: string;
  icon?: IconName;
  onOpenBilling?: () => void;
  className?: string;
}

/** Consistent plan_required empty state with Billing CTA (COMP-05a). */
export function PlanUpgradeEmpty({
  title,
  hint,
  entitlement,
  icon = 'scroll-text',
  onOpenBilling,
  className,
}: PlanUpgradeEmptyProps) {
  const { t } = useTranslation();
  const resolvedHint =
    hint ??
    (entitlement
      ? t('billing.upgradeHint', {
          entitlement: billingEntitlementLabel(entitlement, t),
          defaultValue: `Upgrade to unlock ${entitlement}.`,
        })
      : t('billing.upgradeHintGeneric', {
          defaultValue: 'Upgrade your plan in Billing to unlock this feature.',
        }));

  return (
    <EmptyState
      title={title}
      hint={resolvedHint}
      icon={icon}
      className={className}
      action={
        onOpenBilling ? (
          <Button variant="primary" onClick={onOpenBilling}>
            {t('billing.upgradeCta')}
          </Button>
        ) : null
      }
    />
  );
}
