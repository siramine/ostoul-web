import { useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api/client';
import { Badge } from '../components/ui/Badge';
import { Panel } from '../components/ui/Panel';
import styles from './views.module.css';

export interface BillingViewProps {
  onToast?: (msg?: string) => void;
}

export function BillingView({ onToast }: BillingViewProps) {
  const [plan, setPlan] = useState('—');
  const [status, setStatus] = useState('—');
  const [ents, setEnts] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const sub = await api.billingSubscription();
        if (cancelled) return;
        setPlan(sub.plan);
        setStatus(sub.status);
        setEnts(sub.entitlements || []);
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

  return (
    <div className={styles.pageFull}>
      <div className={styles.listPageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Billing</h1>
          <p className={styles.pageSub}>Plan entitlements for this organization</p>
        </div>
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
            </div>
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
