import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export interface FieldServiceSLAReportViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenJob?: (jobId: string) => void;
  onOpenPresets?: () => void;
}

type SLARow = {
  jobId?: string;
  reference?: string;
  customerName?: string;
  customerRef?: string;
  status?: string;
  priority?: string;
  slaDueAt?: string;
  outcome?: string;
  breachedAt?: string;
  rescuedAt?: string;
  completedAt?: string;
};

type SLAReport = {
  from?: string;
  to?: string;
  jobsWithSla?: number;
  onTime?: number;
  breached?: number;
  rescued?: number;
  openBreached?: number;
  openOk?: number;
  onTimeRatePct?: number;
  items?: SLARow[];
};

function defaultDates(): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to.getTime() - 7 * 24 * 60 * 60 * 1000);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function toRangeISO(fromDate: string, toDate: string): { from: string; to: string } {
  return {
    from: `${fromDate}T00:00:00.000Z`,
    to: `${toDate}T23:59:59.999Z`,
  };
}

function fmtWhen(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

function fmtPct(n?: number): string {
  if (n == null || Number.isNaN(n)) return '—';
  return `${n.toFixed(1)}%`;
}

export function FieldServiceSLAReportView({
  planRequired,
  onOpenBilling,
  onOpenJob,
  onOpenPresets,
}: FieldServiceSLAReportViewProps) {
  const { t } = useTranslation();
  const initial = defaultDates();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<SLAReport | null>(null);

  const load = useCallback(async () => {
    if (planRequired) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const range = toRangeISO(from, to);
      const out = await api.getFieldServiceSLAReport(range);
      setReport(out as SLAReport);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [planRequired, from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const outcomeLabel = (outcome?: string) => {
    switch (outcome) {
      case 'on_time':
        return t('fieldService.outcomeOnTime');
      case 'breached':
        return t('fieldService.outcomeBreached');
      case 'rescued':
        return t('fieldService.outcomeRescued');
      case 'open_breached':
        return t('fieldService.outcomeOpenBreached');
      case 'open_ok':
        return t('fieldService.outcomeOpenOk');
      default:
        return outcome || '—';
    }
  };

  const outcomeClass = (outcome?: string) => {
    if (outcome === 'breached' || outcome === 'open_breached') return styles.slaPillBreached;
    if (outcome === 'rescued') return styles.slaPillRescued;
    if (outcome === 'on_time' || outcome === 'open_ok') return styles.slaPillOk;
    return styles.pill;
  };

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('fieldService.slaReportTitle')} subtitle={t('fieldService.subtitle')} />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('fieldService.planRequired')}
            hint={t('fieldService.planRequiredHint')}
            icon="file-text"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('fieldService.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  const items = report?.items || [];

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('fieldService.slaReportTitle')}
        subtitle={t('fieldService.slaReportSubtitle')}
      />
      <div className={styles.jobsBody}>
        <div className={styles.ccToolbar}>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('fieldService.from')}</span>
            <input
              type="date"
              className={styles.select}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('fieldService.to')}</span>
            <input
              type="date"
              className={styles.select}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
          <Button variant="secondary" onClick={() => void load()}>
            {t('fieldService.refresh')}
          </Button>
        </div>

        {error ? <p className={styles.bannerWarn}>{error}</p> : null}

        {!loading && report ? (
          <div className={styles.ccToolbar} style={{ marginBottom: 16 }}>
            <div className={styles.muted}>
              {t('fieldService.slaSummary', {
                jobs: report.jobsWithSla ?? 0,
                onTime: report.onTime ?? 0,
                breached: report.breached ?? 0,
                rescued: report.rescued ?? 0,
                openBreached: report.openBreached ?? 0,
                rate: fmtPct(report.onTimeRatePct),
              })}
            </div>
          </div>
        ) : null}

        {loading ? (
          <p className={styles.muted}>{t('fieldService.loading')}</p>
        ) : items.length === 0 ? (
          <EmptyState
            title={t('fieldService.emptySlaReport')}
            hint={t('fieldService.emptySlaReportHint')}
            icon="file-text"
            action={
              onOpenPresets ? (
                <Button variant="primary" onClick={onOpenPresets}>
                  {t('fieldService.openPresets')}
                </Button>
              ) : null
            }
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t('fieldService.reference')}</th>
                  <th>{t('fieldService.customer')}</th>
                  <th>{t('fieldService.customerRef')}</th>
                  <th>{t('fieldService.status')}</th>
                  <th>{t('fieldService.outcome')}</th>
                  <th>{t('fieldService.slaDue')}</th>
                  <th>{t('fieldService.breachedAt')}</th>
                  <th>{t('fieldService.rescuedAt')}</th>
                  <th>{t('fieldService.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr
                    key={row.jobId}
                    className={
                      row.outcome === 'breached' || row.outcome === 'open_breached'
                        ? styles.slaRowBreached
                        : undefined
                    }
                  >
                    <td>{row.reference || row.jobId}</td>
                    <td>{row.customerName || '—'}</td>
                    <td>{row.customerRef || '—'}</td>
                    <td>{row.status || '—'}</td>
                    <td>
                      <span className={`${styles.pill} ${outcomeClass(row.outcome)}`}>
                        {outcomeLabel(row.outcome)}
                      </span>
                    </td>
                    <td>{fmtWhen(row.slaDueAt)}</td>
                    <td>{fmtWhen(row.breachedAt)}</td>
                    <td>{fmtWhen(row.rescuedAt)}</td>
                    <td>
                      {row.jobId && onOpenJob ? (
                        <Button variant="secondary" onClick={() => onOpenJob(row.jobId!)}>
                          {t('fieldService.openJob')}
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
        )}
      </div>
    </div>
  );
}
