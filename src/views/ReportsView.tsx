import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import styles from './views.module.css';

export interface ReportRecipient {
  email: string;
  locale?: string;
  includePdf?: boolean;
}

export interface ReportScheduleRow {
  id: string;
  template?: string;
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
  // PDF attachment is not available yet — do not surface includePdf as if it attaches.
  if (bits.length === 1) return r.email;
  return `${r.email} (${bits.slice(1).join(', ')})`;
}

function runStatusLabel(t: (key: string, opts?: Record<string, unknown>) => string, status: string): string {
  switch (status) {
    case 'ready':
      return t('reports.statusReady', { defaultValue: 'Sent' });
    case 'failed':
      return t('reports.statusFailed', { defaultValue: 'Failed' });
    case 'running':
      return t('reports.statusRunning', { defaultValue: 'Running' });
    default:
      return status;
  }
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
      <div className={styles.pageFull}>
        <PageHeader title={t('reports.title')} subtitle={t('reports.subtitle')} />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('reports.planRequired')}
            hint={t('reports.planHint')}
            icon="scroll-text"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('reports.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  const previewOpen = showPreview || Boolean(previewHtml);

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('reports.title')}
        subtitle={t('reports.subtitle')}
        actions={
          <div className={styles.pageActions}>
            {onPreview ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setShowPreview(true);
                  onPreview();
                }}
              >
                {t('reports.preview')}
              </Button>
            ) : null}
            {onCreate ? (
              <Button variant="primary" onClick={onCreate}>
                {t('reports.create')}
              </Button>
            ) : null}
          </div>
        }
      />
      <div className={styles.jobsBody}>
      {loading ? (
        <ul className={styles.skeletonList} aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => (
            <li key={i} className={styles.skeletonListItem}>
              <div className={styles.skeletonLine} style={{ width: '55%' }} />
            </li>
          ))}
        </ul>
      ) : null}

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
                  {s.template === 'maintenance_monthly'
                    ? t('reports.templateMaintenanceMonthly', {
                        defaultValue: 'Maintenance costs (monthly)',
                      })
                    : t('reports.templateExecutive', { defaultValue: 'Executive summary' })}
                  {' · '}
                  {s.cadence === 'daily'
                    ? t('reports.cadenceDaily')
                    : s.cadence === 'monthly'
                      ? t('reports.cadenceMonthly', { defaultValue: 'monthly' })
                      : t('reports.cadenceWeekly')}
                  {' · '}
                  {s.locale}
                  {' · '}
                  {(s.recipients || []).map(formatRecipient).join(', ')}
                  {s.nextRunAt ? ` · ${t('reports.next')} ${new Date(s.nextRunAt).toLocaleString()}` : ''}
                </div>
              </div>
              <div className={styles.stopActions}>
                {(() => {
                  const actions: RowAction[] = [];
                  if (onRun) {
                    actions.push({
                      id: 'run',
                      label: t('reports.runNow'),
                      icon: 'play',
                      tone: 'accent',
                      onClick: () => onRun(s.id),
                    });
                  }
                  if (onDelete) {
                    actions.push({
                      id: 'delete',
                      label: t('common.delete'),
                      icon: 'trash',
                      tone: 'danger',
                      onClick: () => onDelete(s.id),
                    });
                  }
                  return actions.length > 0 ? <RowActions actions={actions} /> : null;
                })()}
              </div>
            </li>
          ))}
        </ul>
      )}
      <h2 className={styles.sectionTitle} style={{ marginTop: 24 }}>
        {t('reports.recentRuns')}
      </h2>
      {runs.length === 0 ? (
        <EmptyState title={t('reports.emptyRuns')} icon="scroll-text" className={styles.sectionEmpty} />
      ) : (
        <ul className={styles.exceptionList}>
          {runs.map((r) => (
            <li key={r.id} className={styles.exceptionItem}>
              <div>
                <strong>{r.subject || r.id}</strong>
                <div className={styles.muted}>
                  {runStatusLabel(t, r.status)}
                  {r.createdAt ? ` · ${new Date(r.createdAt).toLocaleString()}` : ''}
                  {r.status === 'failed' && r.error
                    ? ` · ${
                        r.error === 'smtp_not_configured'
                          ? t('reports.errorSmtp', {
                              defaultValue: 'Email not configured (SMTP)',
                            })
                          : r.error === 'no_recipients_sent'
                            ? t('reports.errorNoRecipients', {
                                defaultValue: 'No recipients sent',
                              })
                            : r.error
                      }`
                    : ''}
                </div>
              </div>
              {onViewRun && r.status === 'ready' ? (
                <RowActions
                  actions={[
                    {
                      id: 'view',
                      label: t('reports.viewHtml'),
                      icon: 'eye',
                      tone: 'accent',
                      onClick: () => {
                        setShowPreview(true);
                        onViewRun(r.id);
                      },
                    },
                  ]}
                />
              ) : null}
            </li>
          ))}
        </ul>
      )}
      </div>
    </div>
  );
}
