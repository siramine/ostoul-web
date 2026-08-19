import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import { formatDateTime } from '../i18n/format';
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
  onOpenReliability?: (vehicleId: string) => void;
}

type SeverityFilter = 'all' | 'critical' | 'warning';

function severityMeta(sev: string): { color: string; bg: string; label: string; rank: number } {
  const s = sev.toLowerCase();
  if (s === 'critical' || s === 'high') {
    return { color: 'var(--red)', bg: 'var(--red-subtle)', label: sev, rank: 0 };
  }
  if (s === 'warn' || s === 'warning' || s === 'medium') {
    return { color: 'var(--amber)', bg: 'var(--amber-subtle)', label: sev, rank: 1 };
  }
  return { color: 'var(--blue)', bg: 'var(--blue-subtle)', label: sev || 'info', rank: 2 };
}

function kindCategory(kind: string): 'fuel' | 'maintenance' | 'dispatch' | 'compliance' | 'hardware' | 'other' {
  const k = kind.toLowerCase();
  if (k.startsWith('hardware_')) return 'hardware';
  if (k.includes('fuel')) return 'fuel';
  if (k.includes('wo') || k.includes('maintenance') || k.includes('dvir')) return 'maintenance';
  if (k.includes('offline') || k.includes('job') || k.includes('idle')) return 'dispatch';
  if (k.includes('compliance') || k.includes('doc')) return 'compliance';
  return 'other';
}

export function ExceptionsView({
  rows,
  loading,
  onOpenJob,
  onOpenVehicle,
  onOpenAlert,
  onOpenReliability,
}: ExceptionsViewProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [filter, setFilter] = useState<SeverityFilter>('all');

  const stats = useMemo(() => {
    let critical = 0;
    let warning = 0;
    for (const r of rows) {
      const rank = severityMeta(r.severity).rank;
      if (rank === 0) critical += 1;
      else if (rank === 1) warning += 1;
    }
    return { total: rows.length, critical, warning };
  }, [rows]);

  const visibleRows = useMemo(() => {
    const filtered =
      filter === 'all'
        ? rows
        : rows.filter((r) => {
            const rank = severityMeta(r.severity).rank;
            return filter === 'critical' ? rank === 0 : rank === 1;
          });
    return [...filtered].sort((a, b) => {
      const diff = severityMeta(a.severity).rank - severityMeta(b.severity).rank;
      if (diff !== 0) return diff;
      const at = Date.parse(a.occurredAt || '');
      const bt = Date.parse(b.occurredAt || '');
      if (Number.isFinite(at) && Number.isFinite(bt)) return bt - at;
      return 0;
    });
  }, [rows, filter]);

  const actionHint = (row: ExceptionRow) => {
    const k = row.kind.toLowerCase();
    if (k.includes('fuel_tx_unmatched') || k.includes('fuel_tx_volume')) {
      return t('exceptions.action.reconcileFuel');
    }
    if (k.includes('offline_on_job')) return t('exceptions.action.checkVehicle');
    if (k.includes('blocking_wo')) return t('exceptions.action.resolveMaintenance');
    if (k.includes('dvir')) return t('exceptions.action.reviewDvir');
    if (k.includes('idle')) return t('exceptions.action.reviewIdle');
    if (k.startsWith('hardware_')) return t('exceptions.action.openReliability');
    return t('exceptions.action.review');
  };

  const categoryLabel = (cat: ReturnType<typeof kindCategory>) => {
    switch (cat) {
      case 'fuel':
        return t('exceptions.category.fuel');
      case 'maintenance':
        return t('exceptions.category.maintenance');
      case 'dispatch':
        return t('exceptions.category.dispatch');
      case 'compliance':
        return t('exceptions.category.compliance');
      case 'hardware':
        return t('exceptions.category.hardware');
      default:
        return t('exceptions.category.other');
    }
  };

  return (
    <div className={styles.pageFull}>
      <PageHeader title={t('exceptions.title')} subtitle={t('exceptions.subtitle')} />
      <div className={styles.jobsBody}>
        {!loading && rows.length > 0 ? (
          <>
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('exceptions.stats.total')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{stats.total}</span>
                </div>
                <div className={styles.fuelStatMeta}>{t('exceptions.stats.totalHint')}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('exceptions.stats.critical')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{stats.critical}</span>
                </div>
                <div className={styles.fuelStatMeta}>{t('exceptions.stats.criticalHint')}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('exceptions.stats.warning')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{stats.warning}</span>
                </div>
                <div className={styles.fuelStatMeta}>{t('exceptions.stats.warningHint')}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('exceptions.stats.needsAction')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{stats.critical + stats.warning}</span>
                </div>
                <div className={styles.fuelStatMeta}>{t('exceptions.stats.needsActionHint')}</div>
              </div>
            </div>

            <div className={styles.triageFilterRow}>
              {(['all', 'critical', 'warning'] as SeverityFilter[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={[
                    styles.triageFilterBtn,
                    filter === id ? styles.triageFilterBtnActive : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setFilter(id)}
                >
                  {t(`exceptions.filter.${id}`)}
                  {id === 'critical' && stats.critical > 0 ? ` (${stats.critical})` : ''}
                  {id === 'warning' && stats.warning > 0 ? ` (${stats.warning})` : ''}
                </button>
              ))}
            </div>
          </>
        ) : null}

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
        ) : visibleRows.length === 0 ? (
          <EmptyState
            title={t('exceptions.filterEmpty')}
            hint={t('exceptions.filterEmptyHint')}
            icon="octagon-alert"
          />
        ) : (
          <ul className={styles.exceptionList}>
            {visibleRows.map((r) => {
              const sev = severityMeta(r.severity);
              const cat = kindCategory(r.kind);
              const isCritical = sev.rank === 0;
              return (
                <li
                  key={r.id}
                  className={[styles.exceptionItem, isCritical ? styles.exceptionItemCritical : '']
                    .filter(Boolean)
                    .join(' ')}
                  data-severity={r.severity}
                >
                  <div className={styles.exceptionMain}>
                    <div className={styles.inboxItemTop}>
                      <strong>{r.title}</strong>
                      <div className={styles.triageBadgeRow}>
                        <Badge color={sev.color} background={sev.bg} dot>
                          {sev.label}
                        </Badge>
                        <span className={`${styles.fuelBadge} ${styles.fuelBadgeNeutral}`}>
                          {categoryLabel(cat)}
                        </span>
                      </div>
                    </div>
                    <div className={styles.muted}>
                      {r.detail}
                      {r.occurredAt ? ` · ${formatDateTime(r.occurredAt, lang)}` : ''}
                    </div>
                    <div className={styles.exceptionActionHint}>
                      <span className={`${styles.fuelBadge} ${isCritical ? styles.fuelBadgeBad : styles.fuelBadgeWatch}`}>
                        {t('exceptions.nextAction')}
                      </span>
                      <span>{actionHint(r)}</span>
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
                      if (r.vehicleId && onOpenReliability && r.kind.toLowerCase().startsWith('hardware_')) {
                        actions.push({
                          id: 'reliability',
                          label: t('exceptions.openReliability'),
                          icon: 'activity',
                          tone: 'accent',
                          onClick: () => onOpenReliability(r.vehicleId!),
                        });
                      } else if (r.vehicleId && onOpenVehicle) {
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
