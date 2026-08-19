import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { FilterMenu } from '../components/ui/FilterMenu';
import { PageHeader } from '../components/ui/PageHeader';
import { SearchInput } from '../components/ui/SearchInput';
import { TablePagination } from '../components/ui/TablePagination';
import { useClientPager } from '../components/ui/useClientPager';
import { isActiveJobFilter } from '../lib/jobs';
import { jobMeta } from '../lib/meta';
import styles from './views.module.css';

export type JobStatus =
  | 'draft'
  | 'unassigned'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'failed';

export interface JobRow {
  id: string;
  reference: string;
  customerName: string;
  priority: string;
  status: JobStatus | string;
  vehiclePlate?: string;
  driverName?: string;
  vehicleId?: string;
  driverId?: string;
  stopCount?: number;
  nextEta?: string;
}

export interface JobsViewProps {
  title?: string;
  rows: JobRow[];
  loading?: boolean;
  planRequired?: boolean;
  onOpenBilling?: () => void;
  statusFilter: string;
  onStatusFilter: (v: string) => void;
  query: string;
  onQueryChange: (v: string) => void;
  onOpenJob: (id: string) => void;
  onCreate?: () => void;
  allowWrite?: boolean;
  persona?: 'dispatcher' | 'driver';
}

const STATUS_OPTS = [
  'active',
  'draft',
  'unassigned',
  'assigned',
  'in_progress',
  'completed',
  'cancelled',
  'failed',
] as const;

export function jobsEmptyI18nKeys(
  query: string,
  statusFilter: string,
  persona: 'dispatcher' | 'driver' = 'dispatcher',
): {
  title:
    | 'jobs.emptyNone'
    | 'jobs.empty'
    | 'jobs.emptyActive'
    | 'jobs.emptyDriver'
    | 'jobs.emptyDriverSearch';
  hint:
    | 'jobs.emptyNoneHint'
    | 'jobs.emptyHint'
    | 'jobs.emptyActiveHint'
    | 'jobs.emptyDriverHint'
    | 'jobs.emptyDriverSearchHint';
} {
  if (persona === 'driver') {
    if (query.trim()) {
      return { title: 'jobs.emptyDriverSearch', hint: 'jobs.emptyDriverSearchHint' };
    }
    return { title: 'jobs.emptyDriver', hint: 'jobs.emptyDriverHint' };
  }
  const unfiltered = !query.trim() && !statusFilter;
  if (unfiltered) {
    return { title: 'jobs.emptyNone', hint: 'jobs.emptyNoneHint' };
  }
  if (!query.trim() && isActiveJobFilter(statusFilter)) {
    return { title: 'jobs.emptyActive', hint: 'jobs.emptyActiveHint' };
  }
  return { title: 'jobs.empty', hint: 'jobs.emptyHint' };
}

export function JobsView({
  title,
  rows,
  loading,
  planRequired,
  onOpenBilling,
  statusFilter,
  onStatusFilter,
  query,
  onQueryChange,
  onOpenJob,
  onCreate,
  allowWrite,
  persona = 'dispatcher',
}: JobsViewProps) {
  const { t } = useTranslation();
  const isDriver = persona === 'driver';
  const pageTitle = title || (isDriver ? t('jobs.myTitle') : t('jobs.title'));

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={pageTitle} subtitle={t('jobs.subtitle')} />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('jobs.planRequired')}
            hint={t('jobs.planHint')}
            icon="file-text"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('jobs.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  const pager = useClientPager(rows, `${query}|${statusFilter}`);

  const stats = useMemo(() => {
    let active = 0;
    let highPriority = 0;
    let needsAssignment = 0;
    let inProgress = 0;
    for (const j of rows) {
      const st = String(j.status).toLowerCase();
      if (['assigned', 'in_progress', 'unassigned'].includes(st)) active += 1;
      if (st === 'in_progress') inProgress += 1;
      if (String(j.priority).toLowerCase() === 'high') highPriority += 1;
      const missingDriver = !j.driverName && !j.driverId;
      const missingVehicle = !j.vehiclePlate && !j.vehicleId;
      if (['assigned', 'in_progress', 'unassigned'].includes(st) && (missingDriver || missingVehicle)) {
        needsAssignment += 1;
      }
    }
    return { total: rows.length, active, highPriority, needsAssignment, inProgress };
  }, [rows]);

  const quickFilters = ['active', 'assigned', 'in_progress', 'unassigned'] as const;

  const columns: DataTableColumn[] = useMemo(
    () => [
      { id: 'reference', label: t('overview.col.reference') },
      { id: 'customer', label: t('overview.col.customer') },
      { id: 'status', label: t('overview.col.status') },
      { id: 'priority', label: t('jobs.priority') },
      { id: 'vehicle', label: t('overview.col.vehicle') },
      { id: 'driver', label: t('jobs.driver') },
      { id: 'stops', label: t('jobs.stops'), align: 'right' },
      { id: 'eta', label: t('overview.col.eta') },
      { id: 'actions', label: '', align: 'right' },
    ],
    [t],
  );

  const tableRows: DataTableRow[] = useMemo(
    () =>
      pager.paged.map((j) => {
        const [label, color, bg] = jobMeta(j.status);
        const isHigh = String(j.priority).toLowerCase() === 'high';
        const missingDriver = !j.driverName && !j.driverId;
        const missingVehicle = !j.vehiclePlate && !j.vehicleId;
        const needsAttention =
          isHigh ||
          (['assigned', 'in_progress', 'unassigned'].includes(String(j.status).toLowerCase()) &&
            (missingDriver || missingVehicle));
        return {
          id: j.id,
          onClick: () => onOpenJob(j.id),
          cells: {
            reference: { kind: 'text', value: j.reference, weight: 600 },
            customer: { kind: 'text', value: j.customerName || '—' },
            status: { kind: 'badge', label, color, background: bg, dot: true },
            priority: isHigh
              ? {
                  kind: 'badge',
                  label: t('jobs.priorityHigh'),
                  color: 'var(--red)',
                  background: 'var(--red-subtle)',
                  dot: true,
                }
              : { kind: 'text', value: j.priority || '—' },
            vehicle: {
              kind: 'text',
              value: missingVehicle ? t('jobs.missingVehicle') : j.vehiclePlate || j.vehicleId || '—',
              color: missingVehicle ? 'var(--warning, #b54708)' : undefined,
            },
            driver: {
              kind: 'text',
              value: missingDriver ? t('jobs.missingDriver') : j.driverName || j.driverId || '—',
              color: missingDriver ? 'var(--warning, #b54708)' : undefined,
            },
            stops: {
              kind: 'text',
              value: j.stopCount != null ? String(j.stopCount) : '—',
              mono: true,
            },
            eta: {
              kind: 'text',
              value: j.nextEta || '—',
              mono: true,
              weight: needsAttention ? 600 : undefined,
            },
            actions: {
              kind: 'actions',
              actions: [
                {
                  id: 'open',
                  label: t('common.edit'),
                  icon: 'pencil',
                  tone: 'accent',
                  onClick: () => onOpenJob(j.id),
                },
              ],
            },
          },
        };
      }),
    [pager.paged, onOpenJob, t],
  );

  const statusOptions = STATUS_OPTS.map((s) => ({
    value: s,
    label: s === 'active' ? t('jobs.statusActive') : s.replace(/_/g, ' '),
  }));
  const emptyKeys = jobsEmptyI18nKeys(query, statusFilter, persona);
  const emptyAction =
    allowWrite && onCreate ? (
      <Button variant="primary" onClick={onCreate}>
        {t('jobs.new')}
      </Button>
    ) : null;

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={pageTitle}
        subtitle={isDriver ? t('jobs.driverSubtitle') : t('jobs.subtitle')}
        actions={
          allowWrite && onCreate ? (
            <Button variant="primary" onClick={onCreate}>
              {t('jobs.new')}
            </Button>
          ) : null
        }
      />
      <div className={styles.jobsBody}>
        {!loading && !isDriver && rows.length > 0 ? (
          <>
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('jobs.stats.active')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{stats.active}</span>
                </div>
                <div className={styles.fuelStatMeta}>{t('jobs.stats.activeHint')}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('jobs.stats.inProgress')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{stats.inProgress}</span>
                </div>
                <div className={styles.fuelStatMeta}>{t('jobs.stats.inProgressHint')}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('jobs.stats.highPriority')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{stats.highPriority}</span>
                </div>
                <div className={styles.fuelStatMeta}>{t('jobs.stats.highPriorityHint')}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('jobs.stats.needsAssignment')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{stats.needsAssignment}</span>
                </div>
                <div className={styles.fuelStatMeta}>{t('jobs.stats.needsAssignmentHint')}</div>
              </div>
            </div>
            <div className={styles.triageFilterRow}>
              {quickFilters.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={[
                    styles.triageFilterBtn,
                    statusFilter === id ? styles.triageFilterBtnActive : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => onStatusFilter(id)}
                >
                  {id === 'active' ? t('jobs.statusActive') : id.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </>
        ) : null}
        <div className={styles.listToolbar}>
          <SearchInput
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={isDriver ? t('jobs.searchDriver') : t('jobs.search')}
            wrapperClassName={styles.listSearch}
          />
          <FilterMenu
            label={t('overview.col.status')}
            value={statusFilter || null}
            options={statusOptions}
            onChange={(v) => onStatusFilter(v ?? '')}
            allLabel={t('jobs.allStatuses')}
          />
        </div>
        <DataTable
          columns={columns}
          rows={tableRows}
          loading={loading}
          skeletonRows={8}
          emptyState={
            <EmptyState
              title={t(emptyKeys.title)}
              hint={t(emptyKeys.hint)}
              icon="file-text"
              action={emptyAction}
            />
          }
        />
        {pager.total > 0 ? (
          <TablePagination
            page={pager.page}
            pageSize={pager.pageSize}
            total={pager.total}
            onPageChange={pager.setPage}
            onPageSizeChange={pager.setPageSize}
          />
        ) : null}
      </div>
    </div>
  );
}
