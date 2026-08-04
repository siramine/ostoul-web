import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../components/ui/EmptyState';
import styles from './views.module.css';

export interface ReportRecipient {
  email: string;
  locale?: string;
  includePdf?: boolean;
}

export interface ReportScheduleRow {
  id: string;
  name: string;
  cadence: string;
  locale: string;
  recipients: ReportRecipient[];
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
  previewHtml?: string | null;
  previewSubject?: string | null;
  onCreate?: () => void;
  onPreview?: () => void;
  onRun?: (id: string) => void;
  onDelete?: (id: string) => void;
  onViewRun?: (id: string) => void;
  onClosePreview?: () => void;
  onOpenBilling?: () => void;
}

function formatRecipient(r: ReportRecipient): string {
  const bits = [r.email];
  if (r.locale) bits.push(r.locale);
  if (r.includePdf) bits.push('pdf');
  if (bits.length === 1) return r.email;
  return `${r.email} (${bits.slice(1).join(', ')})`;
}

export function ReportsView({
  schedules,
  runs,
  loading,
  planRequired,
  previewHtml,
  previewSubject,
  onCreate,
  onPreview,
  onRun,
  onDelete,
  onViewRun,
  onClosePreview,
  onOpenBilling,
}: ReportsViewProps) {
  const { t } = useTranslation();
  const [showPreview, setShowPreview] = useState(false);

  if (planRequired) {
    return (
      <div className={styles.page}>
        <h1 className={styles.pageTitle}>{t('reports.title')}</h1>
        <EmptyState
          title={t('reports.planRequired')}
          hint={t('reports.planHint')}
        />
        {onOpenBilling ? (
          <button type="button" className={styles.linkBtn} onClick={onOpenBilling}>
            {t('reports.openBilling')}
          </button>
        ) : null}
      </div>
    );
  }

  const previewOpen = showPreview || Boolean(previewHtml);

  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{t('reports.title')}</h1>
          <p className={styles.pageSub}>{t('reports.subtitle')}</p>
        </div>
        <div className={styles.pageActions}>
          {onPreview ? (
            <button
              type="button"
              className={styles.linkBtn}
              onClick={() => {
                setShowPreview(true);
                onPreview();
              }}
            >
              {t('reports.preview')}
            </button>
          ) : null}
          {onCreate ? (
            <button type="button" className={styles.linkBtn} onClick={onCreate}>
              {t('reports.create')}
            </button>
          ) : null}
        </div>
      </div>
      {loading ? <p className={styles.muted}>{t('common.loading')}</p> : null}

      {previewOpen && previewHtml ? (
        <section className={styles.panel} style={{ marginBottom: 20 }}>
          <div className={styles.pageHead}>
            <h2 className={styles.panelTitle}>{previewSubject || t('reports.preview')}</h2>
            {onClosePreview ? (
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => {
                  setShowPreview(false);
                  onClosePreview();
                }}
              >
                {t('common.cancel')}
              </button>
            ) : null}
          </div>
          <iframe
            title={t('reports.preview')}
            srcDoc={previewHtml}
            style={{ width: '100%', minHeight: 360, border: '1px solid var(--border)', background: '#fff' }}
          />
        </section>
      ) : null}

      <h2 className={styles.sectionTitle}>{t('reports.schedules')}</h2>
      {schedules.length === 0 ? (
        <EmptyState title={t('reports.emptySchedules')} hint={t('reports.emptySchedulesHint')} />
      ) : (
        <ul className={styles.exceptionList}>
          {schedules.map((s) => (
            <li key={s.id} className={styles.exceptionItem}>
              <div>
                <strong>{s.name}</strong>
                <div className={styles.muted}>
                  {s.cadence === 'daily' ? t('reports.cadenceDaily') : t('reports.cadenceWeekly')}
                  {' · '}
                  {s.locale}
                  {' · '}
                  {(s.recipients || []).map(formatRecipient).join(', ')}
                  {s.nextRunAt ? ` · ${t('reports.next')} ${new Date(s.nextRunAt).toLocaleString()}` : ''}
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
                    {t('common.delete')}
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      <h2 className={styles.sectionTitle} style={{ marginTop: 24 }}>
        {t('reports.recentRuns')}
      </h2>
      {runs.length === 0 ? (
        <p className={styles.muted}>{t('reports.emptyRuns')}</p>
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
              {onViewRun && r.status === 'ready' ? (
                <button
                  type="button"
                  className={styles.linkBtn}
                  onClick={() => {
                    setShowPreview(true);
                    onViewRun(r.id);
                  }}
                >
                  {t('reports.viewHtml')}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
