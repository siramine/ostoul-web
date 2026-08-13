import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import styles from './layout.module.css';

export interface TrialBannerProps {
  daysLeft: number;
  endsAt?: string;
  checkoutAvailable?: boolean;
  onCheckout?: () => void;
  onOpenBilling?: () => void;
  onContact?: () => void;
}

export function TrialBanner({
  daysLeft,
  endsAt,
  checkoutAvailable,
  onCheckout,
  onOpenBilling,
  onContact,
}: TrialBannerProps) {
  const { t } = useTranslation();
  const when = endsAt ? new Date(endsAt).toLocaleDateString() : undefined;
  const message =
    daysLeft <= 0
      ? t('billing.trial.bannerEnded', {
          defaultValue: 'Your trial has ended. Convert to keep access.',
        })
      : when
        ? t('billing.trial.bannerDaysUntil', {
            count: daysLeft,
            when,
            defaultValue:
              daysLeft === 1
                ? 'Trial ends tomorrow ({{when}}).'
                : 'Trial ends in {{count}} days ({{when}}).',
          })
        : t('billing.trial.bannerDays', {
            count: daysLeft,
            defaultValue:
              daysLeft === 1 ? '1 day left in your trial.' : '{{count}} days left in your trial.',
          });

  return (
    <div className={styles.trialBanner} role="status">
      <p className={styles.trialBannerText}>{message}</p>
      <div className={styles.trialBannerActions}>
        {checkoutAvailable && onCheckout ? (
          <Button variant="primary" onClick={onCheckout}>
            {t('billing.trial.ctaCheckout', { defaultValue: 'Convert with Checkout' })}
          </Button>
        ) : onContact ? (
          <Button variant="primary" onClick={onContact}>
            {t('billing.trial.ctaContact', { defaultValue: 'Contact sales' })}
          </Button>
        ) : null}
        {onOpenBilling ? (
          <Button variant="secondary" onClick={onOpenBilling}>
            {t('billing.trial.ctaBilling', { defaultValue: 'Billing' })}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
