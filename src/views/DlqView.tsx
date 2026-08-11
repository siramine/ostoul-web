import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../lib/icons';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import { FilterMenu } from '../components/ui/FilterMenu';
import { TablePagination } from '../components/ui/TablePagination';
import { useClientPager } from '../components/ui/useClientPager';
import styles from './views.module.css';

export type DlqStatus = 'pending' | 'replayed' | 'discarded' | 'all';

export interface DlqEntry {
  id: string;
  reason: string;
  attempts: number;
  status: string;
  consumerName: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface DlqViewProps {
  entries: DlqEntry[];
  loading?: boolean;
  statusFilter: DlqStatus;
  onStatusFilterChange: (status: DlqStatus) => void;
  onRefresh?: () => void;
  onReplay?: (id: string) => void;
  onDiscard?: (id: string) => void;
}

function formatWhen(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return iso || '—';
  try {
    return new Date(t).toLocaleString();
  } catch {
    return iso;
  }
}

export function DlqView({
  entries,
  loading = false,
  statusFilter,
  onStatusFilterChange,
  onRefresh,
  onReplay,
  onDiscard,
}: DlqViewProps) {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const pager = useClientPager(entries, statusFilter);
  const selected = pager.paged.find((e) => e.id === selectedId) ?? entries.find((e) => e.id === selectedId) ?? null;

  useEffect(() => {
    if (selectedId && !entries.some((e) => e.id === selectedId)) {
      setSelectedId(null);
    }
  }, [entries, selectedId]);

  const statusOpts = useMemo(
    () => [
      { value: 'pending', label: t('dlq.status.pending') },
      { value: 'replayed', label: t('dlq.status.replayed') },
      { value: 'discarded', label: t('dlq.status.discarded') },
      { value: 'all', label: t('dlq.status.all') },
    ],
    [t],
  );

  function statusBadge(status: string): {
    label: string;
    color: string;
    background: string;
  } {
    if (status === 'pending')
      return {
        label: t('dlq.status.pending'),
        color: 'var(--amber)',
        background: 'var(--amber-subtle)',
      };
    if (status === 'replayed')
      return {
        label: t('dlq.status.replayed'),
        color: 'var(--green)',
        background: 'var(--green-subtle)',
      };
    if (status === 'discarded')
      return {
        label: t('dlq.status.discarded'),
        color: 'var(--muted)',
        background: 'var(--surface-2)',
      };
    return { label: status, color: 'var(--text-2)', background: 'var(--surface-2)' };
  }

  const columns: DataTableColumn[] = [
    { id: 'id', label: t('dlq.col.id') },
    { id: 'consumer', label: t('dlq.col.consumer') },
    { id: 'reason', label: t('dlq.col.reason') },
    { id: 'attempts', label: t('dlq.col.attempts'), align: 'right' },
    { id: 'status', label: t('dlq.col.status') },
    { id: 'created', label: t('dlq.col.created') },
  ];

  const rows: DataTableRow[] = pager.paged.map((e) => {
    const st = statusBadge(e.status);
    return {
      id: e.id,
      cells: {
        id: { kind: 'text', value: e.id, mono: true, weight: 600 },
        consumer: {
          kind: 'text',
          value: e.consumerName || t('common.emDash'),
          color: 'var(--text-2)',
        },
        reason: {
          kind: 'text',
          value: e.reason || t('common.emDash'),
          color: 'var(--text-2)',
        },
        attempts: { kind: 'text', value: String(e.attempts), mono: true },
        status: {
          kind: 'badge',
          label: st.label,
          color: st.color,
          background: st.background,
          dot: true,
        },
        created: {
          kind: 'text',
          value: formatWhen(e.createdAt),
          mono: true,
          color: 'var(--muted)',
        },
      },
      onClick: () => setSelectedId(e.id),
    };
  });

  const pending = selected?.status === 'pending';

  return (
    <div className={styles.pageFull}>
      <div className={styles.listPageHeader}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h1 className={styles.pageTitleSm}>{t('dlq.title')}</h1>
            <p className={styles.subtitleSm}>{t('dlq.subtitle')}</p>
          </div>
          <Button variant="secondary" onClick={onRefresh}>
            <Icon name="rotate-cw" size={14} style={{ marginRight: 7 }} />
            {t('dlq.refresh')}
          </Button>
        </div>
        <div className={styles.listToolbar}>
          <FilterMenu
            label={t('dlq.filterStatus')}
            value={statusFilter === 'all' ? null : statusFilter}
            options={statusOpts.filter((o) => o.value !== 'all')}
            onChange={(v) => onStatusFilterChange((v as DlqStatus | null) ?? 'all')}
          />
          <div style={{ flex: 1 }} />
          <span
            style={{
              fontSize: '11.5px',
              color: 'var(--muted)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {t('dlq.entriesCount', { count: pager.total })}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          skeletonRows={6}
          stickyHeader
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
        {!loading && entries.length === 0 ? (
          <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-2)' }}>
            {t('dlq.empty')}
          </div>
        ) : null}
        {selected ? (
          <div
            style={{
              borderTop: '1px solid var(--border)',
              padding: '14px 22px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              background: 'var(--surface)',
            }}
          >
            <div style={{ flex: 1, minWidth: 180 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{selected.id}</div>
              <div style={{ fontSize: '11.5px', color: 'var(--muted)' }}>
                {selected.consumerName} · {selected.reason || t('dlq.noReason')}
              </div>
            </div>
            <Badge
              color={statusBadge(selected.status).color}
              background={statusBadge(selected.status).background}
              dot
            >
              {statusBadge(selected.status).label}
            </Badge>
            {pending ? (
              <>
                <Button variant="primary" onClick={() => onReplay?.(selected.id)}>
                  {t('dlq.replay')}
                </Button>
                <Button variant="danger" onClick={() => onDiscard?.(selected.id)}>
                  {t('dlq.discard')}
                </Button>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
