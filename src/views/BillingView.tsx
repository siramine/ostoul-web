import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, ApiError } from '../lib/api/client';
import {
  billingEntitlementLabel,
  billingPlanLabel,
  billingStatusLabel,
} from '../lib/billing/labels';
import { isAllowedExternalRedirect } from '../lib/security/redirectHosts';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { Panel } from '../components/ui/Panel';
import styles from './views.module.css';

export interface BillingViewProps {
  onToast?: (msg?: string) => void;
}

type SubState = {
  plan: string;
  status: string;
  ents: string[];
  periodEnd?: string;
  cancelAtPeriodEnd?: boolean;
  trialEndsAt?: string;
  trialDaysLeft?: number;
  checkoutAvailable: boolean;
  portalAvailable: boolean;
  providerConfigured: boolean;
};

const TRIAL_CONTACT_MAILTO =
  'mailto:sales@ostoul.com?subject=Convert%20Ostoul%20trial';

export function BillingView({ onToast }: BillingViewProps) {
  const { t } = useTranslation();
  const [sub, setSub] = useState<SubState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkout = params.get('checkout');
    if (checkout !== 'success' && checkout !== 'cancel') return;
    const msg =
      checkout === 'success' ? t('billing.checkoutSuccess') : t('billing.checkoutCancel');
    setCheckoutNotice(msg);
    onToast?.(msg);
    params.delete('checkout');
    const next = `${window.location.pathname}${params.toString() ? `?${params}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', next);
  }, [onToast, t]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const s = await api.billingSubscription();
        if (cancelled) return;
        setSub({
          plan: s.plan,
          status: s.status,
          ents: s.entitlements || [],
          periodEnd: s.currentPeriodEnd,
          cancelAtPeriodEnd: Boolean(s.cancelAtPeriodEnd),
          trialEndsAt: s.trialEndsAt,
          trialDaysLeft: s.trialDaysLeft,
          checkoutAvailable: Boolean(s.checkoutAvailable),
          portalAvailable: Boolean(s.portalAvailable),
          providerConfigured: Boolean(s.providerConfigured),
        });
        setError(null);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : t('billing.loadFailed');
        setError(msg);
        onToast?.(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onToast, t]);

  async function upgrade(plan: string) {
    setBusy(true);
    try {
      const sess = await api.createBillingCheckoutSession({
        plan,
        successUrl: `${window.location.origin}/billing?checkout=success`,
        cancelUrl: `${window.location.origin}/billing?checkout=cancel`,
      });
      if (sess.url) {
        if (!isAllowedExternalRedirect(sess.url, 'stripe')) {
          onToast?.(t('billing.redirectBlocked'));
          return;
        }
        window.location.href = sess.url;
        return;
      }
      onToast?.(t('billing.checkoutMissingUrl'));
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : t('billing.checkoutFailed');
      onToast?.(msg);
    } finally {
      setBusy(false);
    }
  }

  async function manageBilling() {
    setBusy(true);
    try {
      const sess = await api.createBillingPortalSession({
        returnUrl: `${window.location.origin}/billing`,
      });
      if (sess.url) {
        if (!isAllowedExternalRedirect(sess.url, 'stripe')) {
          onToast?.(t('billing.redirectBlocked'));
          return;
        }
        window.location.href = sess.url;
        return;
      }
      onToast?.(t('billing.portalMissingUrl'));
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : t('billing.portalFailed');
      onToast?.(msg);
    } finally {
      setBusy(false);
    }
  }

  const planRaw = sub?.plan || '';
  const statusRaw = sub?.status || '';
  const plan = planRaw ? billingPlanLabel(planRaw, t) : t('common.emDash');
  const status = statusRaw ? billingStatusLabel(statusRaw, t) : t('common.emDash');
  const ents = sub?.ents || [];
  const statusBadge = billingStatusBadge(statusRaw);
  const isTrialing = statusRaw.toLowerCase() === 'trialing';
  const convertPlan = planRaw === 'starter' || !planRaw ? 'professional' : planRaw;

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('billing.title')}
        subtitle={t('billing.subtitle')}
        actions={
          sub?.providerConfigured ? (
            <div className={styles.pageActions}>
              {sub.checkoutAvailable && (isTrialing || planRaw !== 'enterprise') ? (
                <Button
                  variant="primary"
                  disabled={busy}
                  onClick={() => void upgrade(isTrialing ? convertPlan : planRaw === 'starter' ? 'professional' : 'enterprise')}
                >
                  {isTrialing
                    ? t('billing.trial.ctaCheckout', { defaultValue: 'Convert with Checkout' })
                    : t('billing.upgrade')}
                </Button>
              ) : null}
              {!sub.checkoutAvailable && isTrialing ? (
                <Button
                  variant="primary"
                  disabled={busy}
                  onClick={() => {
                    window.location.href = TRIAL_CONTACT_MAILTO;
                  }}
                >
                  {t('billing.trial.ctaContact', { defaultValue: 'Contact sales' })}
                </Button>
              ) : null}
              {sub.portalAvailable ? (
                <Button variant="secondary" disabled={busy} onClick={() => void manageBilling()}>
                  {t('billing.manage')}
                </Button>
              ) : null}
            </div>
          ) : isTrialing ? (
            <div className={styles.pageActions}>
              <Button
                variant="primary"
                onClick={() => {
                  window.location.href = TRIAL_CONTACT_MAILTO;
                }}
              >
                {t('billing.trial.ctaContact', { defaultValue: 'Contact sales' })}
              </Button>
            </div>
          ) : null
        }
      />
      <div className={styles.jobsBody}>
        {checkoutNotice ? (
          <p className={styles.pageSub} role="status">
            {checkoutNotice}
          </p>
        ) : null}
        <Panel>
          {loading ? (
            <div className={styles.billingLoading} aria-busy="true">
              <div className={styles.skeletonLine} style={{ width: '30%' }} />
              <div className={styles.skeletonLine} style={{ width: '50%' }} />
              <div className={styles.skeletonLine} style={{ width: '40%' }} />
            </div>
          ) : error ? (
            <p className={styles.loginError} role="alert">
              {error}
            </p>
          ) : (
            <div className={styles.billingGrid}>
              <div className={styles.billingBadges}>
                <Badge color="var(--text)" background="var(--surface-2)">
                  {plan}
                </Badge>
                <Badge color={statusBadge.color} background={statusBadge.background}>
                  {status}
                </Badge>
                {sub?.cancelAtPeriodEnd ? (
                  <Badge color="var(--amber)" background="var(--amber-subtle)">
                    {t('billing.cancelsAtPeriodEnd')}
                  </Badge>
                ) : null}
              </div>
              {isTrialing ? (
                <div className={styles.bannerWarn} role="status">
                  <p className={styles.pageSub} style={{ margin: 0 }}>
                    {typeof sub?.trialDaysLeft === 'number'
                      ? t('billing.trial.daysLeft', {
                          count: sub.trialDaysLeft,
                          defaultValue:
                            sub.trialDaysLeft === 1
                              ? '1 day left in your trial.'
                              : '{{count}} days left in your trial.',
                        })
                      : t('billing.trial.active', { defaultValue: 'You are on a trial plan.' })}
                  </p>
                  {sub?.trialEndsAt ? (
                    <p className={styles.pageSub} style={{ margin: '6px 0 0' }}>
                      {t('billing.trial.endsAt', {
                        when: new Date(sub.trialEndsAt).toLocaleString(),
                        defaultValue: 'Trial ends {{when}}',
                      })}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {sub?.periodEnd ? (
                <p className={styles.pageSub}>
                  {t('billing.periodEnds', {
                    when: new Date(sub.periodEnd).toLocaleString(),
                  })}
                </p>
              ) : null}
              {!sub?.providerConfigured ? (
                <p className={styles.pageSub}>{t('billing.notConfigured')}</p>
              ) : null}
              <div>
                <h2 className={styles.billingEntTitle}>{t('billing.entitlements')}</h2>
                {ents.length === 0 ? (
                  <EmptyState
                    title={t('billing.empty')}
                    hint={t('billing.emptyHint')}
                    icon="credit-card"
                    className={styles.sectionEmpty}
                  />
                ) : (
                  <ul className={styles.billingEntList}>
                    {ents.map((e) => (
                      <li key={e}>{billingEntitlementLabel(e, t)}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

function billingStatusBadge(status: string): { color: string; background: string } {
  switch (status.toLowerCase()) {
    case 'active':
      return { color: 'var(--green)', background: 'var(--green-subtle)' };
    case 'trialing':
    case 'past_due':
      return { color: 'var(--amber)', background: 'var(--amber-subtle)' };
    case 'canceled':
    case 'cancelled':
    case 'suspended':
    case 'expired':
      return { color: 'var(--red)', background: 'var(--red-subtle)' };
    default:
      return { color: 'var(--muted)', background: 'var(--surface-2)' };
  }
}
