import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export type ConstructionViewMode = 'hours' | 'utilization' | 'movement';

export interface ConstructionViewProps {
  mode?: ConstructionViewMode;
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenWorksites?: () => void;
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

type MovementRow = {
  id?: string;
  vehicleId?: string;
  plate?: string;
  worksiteId?: string;
  siteName?: string;
  kind?: string;
  status?: string;
  occurredAt?: string;
  lat?: number;
  lng?: number;
  alertId?: string;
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

function fmtWhen(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

export function ConstructionView({
  mode = 'hours',
  planRequired,
  onOpenBilling,
  onOpenWorksites,
}: ConstructionViewProps) {
  const { t } = useTranslation();
  const initial = defaultDates();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hours, setHours] = useState<HourRow[]>([]);
  const [util, setUtil] = useState<UtilRow[]>([]);
  const [movement, setMovement] = useState<MovementRow[]>([]);
  const [acking, setAcking] = useState<string | null>(null);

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
        setMovement([]);
      } else if (mode === 'movement') {
        const res = await api.listConstructionMovementEvents({ from: fromIso, to: toIso });
        setMovement((res.items || []) as MovementRow[]);
        setHours([]);
        setUtil([]);
      } else {
        const res = await api.listConstructionHours({ from: fromIso, to: toIso });
        setHours((res.items || []) as HourRow[]);
        setUtil([]);
        setMovement([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setHours([]);
      setUtil([]);
      setMovement([]);
    } finally {
      setLoading(false);
    }
  }, [from, to, mode, planRequired]);

  useEffect(() => {
    void load();
  }, [load]);

  const ack = async (id: string) => {
    setAcking(id);
    setError(null);
    try {
      await api.ackConstructionMovementEvent(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setAcking(null);
    }
  };

  const title =
    mode === 'utilization'
      ? t('construction.utilizationTitle')
      : mode === 'movement'
        ? t('construction.movementTitle')
        : t('construction.hoursTitle');
  const subtitle =
    mode === 'utilization'
      ? t('construction.utilizationSubtitle')
      : mode === 'movement'
        ? t('construction.movementSubtitle')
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
              action={
                onOpenWorksites ? (
                  <Button variant="primary" onClick={onOpenWorksites}>
                    {t('construction.openWorksites')}
                  </Button>
                ) : null
              }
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
        ) : mode === 'movement' ? (
          movement.length === 0 ? (
            <EmptyState
              title={t('construction.emptyMovement')}
              hint={t('construction.emptyMovementHint')}
              icon="triangle-alert"
              action={
                onOpenWorksites ? (
                  <Button variant="primary" onClick={onOpenWorksites}>
                    {t('construction.openWorksites')}
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t('construction.when')}</th>
                    <th>{t('construction.vehicle')}</th>
                    <th>{t('construction.worksite')}</th>
                    <th>{t('construction.kind')}</th>
                    <th>{t('construction.status')}</th>
                    <th>{t('construction.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {movement.map((row) => (
                    <tr key={row.id}>
                      <td>{fmtWhen(row.occurredAt)}</td>
                      <td>{row.plate || row.vehicleId}</td>
                      <td>{row.siteName || row.worksiteId || '—'}</td>
                      <td>
                        {row.kind === 'unauthorized_site_exit'
                          ? t('construction.kindUnauthorizedExit')
                          : t('construction.kindAfterHours')}
                      </td>
                      <td>
                        {row.status === 'acked'
                          ? t('construction.statusAcked')
                          : t('construction.statusOpen')}
                      </td>
                      <td>
                        {row.status === 'open' && row.id ? (
                          <Button
                            variant="secondary"
                            onClick={() => void ack(row.id!)}
                            disabled={acking === row.id}
                          >
                            {t('construction.ack')}
                          </Button>
                        ) : (
                          '—'
                        )}
                      </td>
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
            action={
              onOpenWorksites ? (
                <Button variant="primary" onClick={onOpenWorksites}>
                  {t('construction.openWorksites')}
                </Button>
              ) : null
            }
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
