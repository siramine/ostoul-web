import { useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api/client';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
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
  checkoutAvailable: boolean;
  portalAvailable: boolean;
  providerConfigured: boolean;
};

export function BillingView({ onToast }: BillingViewProps) {
  const [sub, setSub] = useState<SubState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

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
          cancelAtPeriodEnd: s.cancelAtPeriodEnd,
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
              : 'Failed to load subscription';
        setError(msg);
        onToast?.(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onToast]);

  async function upgrade(plan: string) {
    setBusy(true);
    try {
      const sess = await api.createBillingCheckoutSession({
        plan,
        successUrl: `${window.location.origin}/billing?checkout=success`,
        cancelUrl: `${window.location.origin}/billing?checkout=cancel`,
      });
      if (sess.url) {
        window.location.href = sess.url;
        return;
      }
      onToast?.('Checkout session missing URL');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Checkout failed';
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
        window.location.href = sess.url;
        return;
      }
      onToast?.('Portal session missing URL');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Portal failed';
      onToast?.(msg);
    } finally {
      setBusy(false);
    }
  }

  const plan = sub?.plan || '—';
  const status = sub?.status || '—';
  const ents = sub?.ents || [];

  return (
    <div className={styles.pageFull}>
      <div className={styles.listPageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Billing</h1>
          <p className={styles.pageSub}>Plan entitlements for this organization</p>
        </div>
        {sub?.providerConfigured ? (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {sub.checkoutAvailable && plan !== 'enterprise' ? (
              <Button
                variant="primary"
                disabled={busy}
                onClick={() =>
                  void upgrade(plan === 'starter' ? 'professional' : 'enterprise')
                }
              >
                Upgrade
              </Button>
            ) : null}
            {sub.portalAvailable ? (
              <Button variant="secondary" disabled={busy} onClick={() => void manageBilling()}>
                Manage billing
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      <Panel>
        {loading ? (
          <p className={styles.pageSub}>Loading subscription…</p>
        ) : error ? (
          <p className={styles.loginError} role="alert">
            {error}
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <Badge color="var(--text-1)" background="var(--surface-2)">
                {plan}
              </Badge>
              <Badge color="var(--green)" background="var(--green-subtle)">
                {status}
              </Badge>
              {sub?.cancelAtPeriodEnd ? (
                <Badge color="var(--amber)" background="var(--amber-subtle)">
                  Cancels at period end
                </Badge>
              ) : null}
            </div>
            {sub?.periodEnd ? (
              <p className={styles.pageSub} style={{ margin: 0 }}>
                Current period ends {new Date(sub.periodEnd).toLocaleString()}
              </p>
            ) : null}
            {!sub?.providerConfigured ? (
              <p className={styles.pageSub} style={{ margin: 0 }}>
                Self-serve billing is not configured. An admin can set the plan via the API
                (`PATCH /billing/plan`).
              </p>
            ) : null}
            <div>
              <h2 style={{ fontSize: 14, margin: '0 0 8px' }}>Entitlements</h2>
              <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-2)', fontSize: 13 }}>
                {ents.map((e) => (
                  <li key={e} style={{ fontFamily: 'var(--mono, ui-monospace)' }}>
                    {e}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
