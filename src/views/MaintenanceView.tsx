import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { WorkOrderStatus } from '../data/types';
import type { HubMaintenanceReconciliation } from '../lib/reportingHubReconciliation';
import { formatHubPeriod } from '../lib/reportingHubReconciliation';
import { ListView, type ListViewProps } from './ListView';
import { SectionLink } from './shared';
import styles from './views.module.css';

export interface MaintenanceWorkOrderSummary {
  id: string;
  status: WorkOrderStatus | string;
  priority: string;
}

export interface MaintenanceViewProps extends ListViewProps {
  workOrders?: MaintenanceWorkOrderSummary[];
  onOpenReportingHub?: () => void;
  hubReconciliation?: HubMaintenanceReconciliation | null;
}

type MaintQuickFilter = 'all' | 'overdue' | 'due-soon' | 'in-progress' | 'high';

function isOpenStatus(status: string): boolean {
  const s = status.toLowerCase();
  return s !== 'completed' && s !== 'cancelled';
}

export function MaintenanceView({
  workOrders = [],
  filterValues = {},
  onFilterChange,
  rows,
  onOpenReportingHub,
  hubReconciliation,
  ...listProps
}: MaintenanceViewProps) {
  const { t, i18n } = useTranslation();
  const [quickFilter, setQuickFilter] = useState<MaintQuickFilter>('all');

  const stats = useMemo(() => {
    let open = 0;
    let overdue = 0;
    let dueSoon = 0;
    let inProgress = 0;
    let highPriority = 0;
    for (const w of workOrders) {
      const st = String(w.status).toLowerCase();
      if (isOpenStatus(st)) open += 1;
      if (st === 'overdue') overdue += 1;
      if (st === 'due-soon') dueSoon += 1;
      if (st === 'in-progress') inProgress += 1;
      if (String(w.priority).toLowerCase() === 'high') highPriority += 1;
    }
    return { open, overdue, dueSoon, inProgress, highPriority };
  }, [workOrders]);

  const applyQuickFilter = (id: MaintQuickFilter) => {
    setQuickFilter(id);
    if (!onFilterChange) return;
    if (id === 'all') {
      onFilterChange('status', null);
      onFilterChange('priority', null);
      return;
    }
    if (id === 'high') {
      onFilterChange('status', null);
      onFilterChange('priority', 'High');
      return;
    }
    onFilterChange('priority', null);
    onFilterChange('status', id);
  };

  const enhancedRows = useMemo(
    () =>
      rows.map((row) => {
        const wo = workOrders.find((w) => w.id === row.id);
        if (!wo) return row;
        const st = String(wo.status).toLowerCase();
        const needsAttention =
          st === 'overdue' ||
          st === 'due-soon' ||
          (isOpenStatus(st) && String(wo.priority).toLowerCase() === 'high');
        return needsAttention ? { ...row, rowClassName: styles.maintenanceAttentionRow } : row;
      }),
    [rows, workOrders],
  );

  const triageSlot =
    workOrders.length > 0 || onOpenReportingHub || hubReconciliation ? (
      <>
        {onOpenReportingHub || hubReconciliation ? (
          <div
            className={styles.triageSummaryStrip}
            style={{ marginBottom: 12, borderRadius: 12, alignItems: 'center' }}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              {hubReconciliation ? (
                <>
                  <div className={styles.triageSummaryLabel}>{t('reports.hub.maintenanceCost')}</div>
                  <div className={styles.triageSummaryValue}>
                    {hubReconciliation.hubTotalMad.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}{' '}
                    {hubReconciliation.currency}
                  </div>
                  <p className={styles.muted} style={{ margin: '6px 0 0', fontSize: 12 }}>
                    {t('reports.hub.maintenanceReconciliationHint', {
                      count: hubReconciliation.workOrderCount,
                      period: formatHubPeriod(
                        hubReconciliation.periodStart,
                        hubReconciliation.periodEnd,
                        i18n.language,
                      ),
                    })}
                    {hubReconciliation.monthTotalMad != null && hubReconciliation.monthLabel ? (
                      <>
                        {' '}
                        {t('reports.hub.maintenanceMonthHint', {
                          month: hubReconciliation.monthLabel,
                          total: hubReconciliation.monthTotalMad.toLocaleString(undefined, {
                            maximumFractionDigits: 0,
                          }),
                          currency: hubReconciliation.currency,
                        })}
                      </>
                    ) : null}
                  </p>
                </>
              ) : (
                <p className={styles.muted} style={{ margin: 0, fontSize: 13 }}>
                  {t('reports.hub.maintenanceHubHint')}
                </p>
              )}
            </div>
            {onOpenReportingHub ? (
              <SectionLink onClick={onOpenReportingHub}>{t('reports.hub.viewInHub')}</SectionLink>
            ) : null}
          </div>
        ) : null}
        {workOrders.length > 0 ? (
          <>
        <div className={styles.statsGrid} style={{ marginBottom: 12 }}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{t('maintenance.stats.open')}</div>
            <div className={styles.statValueRow}>
              <span className={styles.statValue}>{stats.open}</span>
            </div>
            <div className={styles.fuelStatMeta}>{t('maintenance.stats.openHint')}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{t('maintenance.stats.overdue')}</div>
            <div className={styles.statValueRow}>
              <span className={styles.statValue}>{stats.overdue}</span>
            </div>
            <div className={styles.fuelStatMeta}>{t('maintenance.stats.overdueHint')}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{t('maintenance.stats.dueSoon')}</div>
            <div className={styles.statValueRow}>
              <span className={styles.statValue}>{stats.dueSoon}</span>
            </div>
            <div className={styles.fuelStatMeta}>{t('maintenance.stats.dueSoonHint')}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{t('maintenance.stats.highPriority')}</div>
            <div className={styles.statValueRow}>
              <span className={styles.statValue}>{stats.highPriority}</span>
            </div>
            <div className={styles.fuelStatMeta}>{t('maintenance.stats.highPriorityHint')}</div>
          </div>
        </div>
        <div className={styles.triageFilterRow} style={{ marginBottom: 12 }}>
          {(['all', 'overdue', 'due-soon', 'in-progress', 'high'] as MaintQuickFilter[]).map(
            (id) => (
              <button
                key={id}
                type="button"
                className={[
                  styles.triageFilterBtn,
                  quickFilter === id ? styles.triageFilterBtnActive : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => applyQuickFilter(id)}
              >
                {t(`maintenance.filter.${id}`)}
                {id === 'overdue' && stats.overdue > 0 ? ` (${stats.overdue})` : ''}
                {id === 'due-soon' && stats.dueSoon > 0 ? ` (${stats.dueSoon})` : ''}
                {id === 'high' && stats.highPriority > 0 ? ` (${stats.highPriority})` : ''}
              </button>
            ),
          )}
        </div>
          </>
        ) : null}
      </>
    ) : null;

  return (
    <ListView
      {...listProps}
      filterValues={filterValues}
      onFilterChange={onFilterChange}
      rows={enhancedRows}
      triageSlot={triageSlot}
    />
  );
}
