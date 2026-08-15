import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export type ConstructionViewMode = 'hours' | 'utilization';

export interface ConstructionViewProps {
  mode?: ConstructionViewMode;
  planRequired?: boolean;
  onOpenBilling?: () => void;
}

type HourRow = {
  id?: string;
  vehicleId?: string;
  plate?: string;
  day?: string;
  hoursStart?: number;
  hoursEnd?: number;
  deltaHours?: number;
  source?: string;
};

type UtilRow = {
  vehicleId?: string;
  plate?: string;
  deltaHours?: number;
  workingHours?: number;
  source?: string;
  dayCount?: number;
};

function defaultDates(): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function fmtHours(n?: number): string {
  if (n == null || Number.isNaN(n)) return '—';
  return n.toFixed(1);
}

export function ConstructionView({
  mode = 'hours',
  planRequired,
  onOpenBilling,
}: ConstructionViewProps) {
  const { t } = useTranslation();
  const initial = defaultDates();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hours, setHours] = useState<HourRow[]>([]);
  const [util, setUtil] = useState<UtilRow[]>([]);

  const load = useCallback(async () => {
    if (planRequired) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const fromIso = new Date(`${from}T00:00:00.000Z`).toISOString();
    const toIso = new Date(`${to}T23:59:59.999Z`).toISOString();
    try {
      if (mode === 'utilization') {
        const res = await api.listConstructionUtilization(fromIso, toIso);
        setUtil((res.items || []) as UtilRow[]);
        setHours([]);
      } else {
        const res = await api.listConstructionHours({ from: fromIso, to: toIso });
        setHours((res.items || []) as HourRow[]);
        setUtil([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setHours([]);
      setUtil([]);
    } finally {
      setLoading(false);
    }
  }, [from, to, mode, planRequired]);

  useEffect(() => {
    void load();
  }, [load]);

  const title =
    mode === 'utilization'
      ? t('construction.utilizationTitle')
      : t('construction.hoursTitle');
  const subtitle =
    mode === 'utilization'
      ? t('construction.utilizationSubtitle')
      : t('construction.hoursSubtitle');

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('construction.title')} subtitle={t('construction.subtitle')} />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('construction.planRequired')}
            hint={t('construction.planRequiredHint')}
            icon="gauge"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('construction.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageFull}>
      <PageHeader title={title} subtitle={subtitle} />
      <div className={styles.jobsBody}>
        <div className={styles.ccToolbar}>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('construction.from')}</span>
            <input
              type="date"
              className={styles.select}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('construction.to')}</span>
            <input
              type="date"
              className={styles.select}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
          <Button variant="secondary" onClick={() => void load()}>
            {t('construction.refresh')}
          </Button>
        </div>
        {error ? <p className={styles.bannerWarn}>{error}</p> : null}
        {loading ? (
          <p className={styles.muted}>{t('construction.loading')}</p>
        ) : mode === 'utilization' ? (
          util.length === 0 ? (
            <EmptyState
              title={t('construction.emptyUtilization')}
              hint={t('construction.emptyHint')}
              icon="gauge"
            />
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t('construction.vehicle')}</th>
                    <th>{t('construction.deltaHours')}</th>
                    <th>{t('construction.source')}</th>
                    <th>{t('construction.dayCount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {util.map((row) => (
                    <tr key={row.vehicleId}>
                      <td>{row.plate || row.vehicleId}</td>
                      <td>{fmtHours(row.deltaHours ?? row.workingHours)}</td>
                      <td>{row.source || '—'}</td>
                      <td>{row.dayCount ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : hours.length === 0 ? (
          <EmptyState
            title={t('construction.emptyHours')}
            hint={t('construction.emptyHint')}
            icon="clock"
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t('construction.day')}</th>
                  <th>{t('construction.vehicle')}</th>
                  <th>{t('construction.hoursStart')}</th>
                  <th>{t('construction.hoursEnd')}</th>
                  <th>{t('construction.deltaHours')}</th>
                  <th>{t('construction.source')}</th>
                </tr>
              </thead>
              <tbody>
                {hours.map((row) => (
                  <tr key={row.id || `${row.vehicleId}-${row.day}`}>
                    <td>{row.day}</td>
                    <td>{row.plate || row.vehicleId}</td>
                    <td>{fmtHours(row.hoursStart)}</td>
                    <td>{fmtHours(row.hoursEnd)}</td>
                    <td>{fmtHours(row.deltaHours)}</td>
                    <td>{row.source || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
