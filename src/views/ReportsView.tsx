import { useTranslation } from 'react-i18next';
import { EmptyState } from '../components/ui/EmptyState';
import styles from './views.module.css';

export interface ReportScheduleRow {
  id: string;
  name: string;
  cadence: string;
  locale: string;
  recipients: string[];
  nextRunAt?: string;
  active?: boolean;
}

export interface ReportRunRow {
  id: string;
  scheduleId: string;
  status: string;
  subject?: string;
  createdAt?: string;
  error?: string;
}

export interface ReportsViewProps {
  schedules: ReportScheduleRow[];
  runs: ReportRunRow[];
  loading?: boolean;
  planRequired?: boolean;
  onCreate?: () => void;
  onRun?: (id: string) => void;
  onDelete?: (id: string) => void;
  onOpenBilling?: () => void;
}

export function ReportsView({
  schedules,
  runs,
  loading,
  planRequired,
  onCreate,
  onRun,
  onDelete,
  onOpenBilling,
}: ReportsViewProps) {
  const { t } = useTranslation();
  if (planRequired) {
    return (
      <div className={styles.page}>
        <h1 className={styles.pageTitle}>{t('reports.title')}</h1>
        <EmptyState title="Professional plan required" hint="Scheduled reports are on Professional and Enterprise." />
        {onOpenBilling ? (
          <button type="button" className={styles.linkBtn} onClick={onOpenBilling}>
            Open Billing
          </button>
        ) : null}
      </div>
    );
  }
  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{t('reports.title')}</h1>
          <p className={styles.pageSub}>{t('reports.subtitle')}</p>
        </div>
        {onCreate ? (
          <button type="button" className={styles.linkBtn} onClick={onCreate}>
            {t('reports.create')}
          </button>
        ) : null}
      </div>
      {loading ? <p className={styles.muted}>{t('common.loading')}</p> : null}
      <h2 className={styles.sectionTitle}>Schedules</h2>
      {schedules.length === 0 ? (
        <EmptyState title="No schedules yet" hint="Create a weekly executive report for your ops team." />
      ) : (
        <ul className={styles.exceptionList}>
          {schedules.map((s) => (
            <li key={s.id} className={styles.exceptionItem}>
              <div>
                <strong>{s.name}</strong>
                <div className={styles.muted}>
                  {s.cadence} · {s.locale} · {(s.recipients || []).join(', ')}
                  {s.nextRunAt ? ` · next ${new Date(s.nextRunAt).toLocaleString()}` : ''}
                </div>
              </div>
              <div className={styles.stopActions}>
                {onRun ? (
                  <button type="button" className={styles.linkBtn} onClick={() => onRun(s.id)}>
                    {t('reports.runNow')}
                  </button>
                ) : null}
                {onDelete ? (
                  <button type="button" className={styles.linkBtn} onClick={() => onDelete(s.id)}>
                    Delete
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      <h2 className={styles.sectionTitle} style={{ marginTop: 24 }}>
        Recent runs
      </h2>
      {runs.length === 0 ? (
        <p className={styles.muted}>No runs yet.</p>
      ) : (
        <ul className={styles.exceptionList}>
          {runs.map((r) => (
            <li key={r.id} className={styles.exceptionItem}>
              <div>
                <strong>{r.subject || r.id}</strong>
                <div className={styles.muted}>
                  {r.status}
                  {r.createdAt ? ` · ${new Date(r.createdAt).toLocaleString()}` : ''}
                  {r.error ? ` · ${r.error}` : ''}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
