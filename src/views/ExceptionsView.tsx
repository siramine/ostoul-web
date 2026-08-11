import { useTranslation } from 'react-i18next';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import styles from './views.module.css';

export interface ExceptionRow {
  id: string;
  kind: string;
  severity: string;
  title: string;
  detail: string;
  jobId?: string;
  vehicleId?: string;
  alertId?: string;
  occurredAt?: string;
}

export interface ExceptionsViewProps {
  rows: ExceptionRow[];
  loading?: boolean;
  onOpenJob?: (jobId: string) => void;
  onOpenVehicle?: (vehicleId: string) => void;
  onOpenAlert?: (alertId: string) => void;
}

function severityMeta(sev: string): { color: string; bg: string; label: string } {
  const s = sev.toLowerCase();
  if (s === 'critical' || s === 'high') {
    return { color: 'var(--red)', bg: 'var(--red-subtle)', label: sev };
  }
  if (s === 'warn' || s === 'warning' || s === 'medium') {
    return { color: 'var(--amber)', bg: 'var(--amber-subtle)', label: sev };
  }
  return { color: 'var(--blue)', bg: 'var(--blue-subtle)', label: sev || 'info' };
}

export function ExceptionsView({
  rows,
  loading,
  onOpenJob,
  onOpenVehicle,
  onOpenAlert,
}: ExceptionsViewProps) {
  const { t } = useTranslation();
  return (
    <div className={styles.pageFull}>
      <PageHeader title={t('exceptions.title')} subtitle={t('exceptions.subtitle')} />
      <div className={styles.jobsBody}>
        {loading ? (
          <ul
            className={styles.skeletonList}
            aria-busy="true"
            aria-label={t('exceptions.loadingAria')}
          >
            {Array.from({ length: 4 }, (_, i) => (
              <li key={i} className={styles.skeletonListItem}>
                <div className={styles.skeletonLine} style={{ width: '45%' }} />
                <div className={styles.skeletonLine} style={{ width: '80%' }} />
              </li>
            ))}
          </ul>
        ) : rows.length === 0 ? (
          <EmptyState
            title={t('exceptions.empty')}
            hint={t('exceptions.emptyHint')}
            icon="octagon-alert"
          />
        ) : (
          <ul className={styles.exceptionList}>
            {rows.map((r) => {
              const sev = severityMeta(r.severity);
              return (
                <li key={r.id} className={styles.exceptionItem} data-severity={r.severity}>
                  <div>
                    <div className={styles.inboxItemTop}>
                      <strong>{r.title}</strong>
                      <Badge color={sev.color} background={sev.bg} dot>
                        {sev.label}
                      </Badge>
                    </div>
                    <div className={styles.muted}>
                      {r.kind} · {r.detail}
                      {r.occurredAt ? ` · ${new Date(r.occurredAt).toLocaleString()}` : ''}
                    </div>
                  </div>
                  <div className={styles.stopActions}>
                    {(() => {
                      const actions: RowAction[] = [];
                      if (r.jobId && onOpenJob) {
                        actions.push({
                          id: 'job',
                          label: t('exceptions.openJob'),
                          icon: 'clipboard-list',
                          tone: 'accent',
                          onClick: () => onOpenJob(r.jobId!),
                        });
                      }
                      if (r.vehicleId && onOpenVehicle) {
                        actions.push({
                          id: 'vehicle',
                          label: t('exceptions.openVehicle'),
                          icon: 'truck',
                          onClick: () => onOpenVehicle(r.vehicleId!),
                        });
                      }
                      if (r.alertId && onOpenAlert) {
                        actions.push({
                          id: 'alert',
                          label: t('exceptions.openAlert'),
                          icon: 'triangle-alert',
                          tone: 'warning',
                          onClick: () => onOpenAlert(r.alertId!),
                        });
                      }
                      return actions.length > 0 ? <RowActions actions={actions} /> : null;
                    })()}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
