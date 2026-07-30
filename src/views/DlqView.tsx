import { useEffect, useState } from 'react';
import { Icon } from '../lib/icons';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import { FilterMenu } from '../components/ui/FilterMenu';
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

const STATUS_OPTS = [
  { value: 'pending', label: 'Pending' },
  { value: 'replayed', label: 'Replayed' },
  { value: 'discarded', label: 'Discarded' },
  { value: 'all', label: 'All' },
];

function statusBadge(status: string): {
  label: string;
  color: string;
  background: string;
} {
  if (status === 'pending')
    return { label: 'Pending', color: 'var(--amber)', background: 'var(--amber-subtle)' };
  if (status === 'replayed')
    return { label: 'Replayed', color: 'var(--green)', background: 'var(--green-subtle)' };
  if (status === 'discarded')
    return { label: 'Discarded', color: 'var(--muted)', background: 'var(--surface-2)' };
  return { label: status, color: 'var(--text-2)', background: 'var(--surface-2)' };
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = entries.find((e) => e.id === selectedId) ?? null;

  useEffect(() => {
    if (selectedId && !entries.some((e) => e.id === selectedId)) {
      setSelectedId(null);
    }
  }, [entries, selectedId]);

  const columns: DataTableColumn[] = [
    { id: 'id', label: 'ID' },
    { id: 'consumer', label: 'Consumer' },
    { id: 'reason', label: 'Reason' },
    { id: 'attempts', label: 'Attempts', align: 'right' },
    { id: 'status', label: 'Status' },
    { id: 'created', label: 'Created' },
  ];

  const rows: DataTableRow[] = entries.map((e) => {
    const st = statusBadge(e.status);
    return {
      id: e.id,
      cells: {
        id: { kind: 'text', value: e.id, mono: true, weight: 600 },
        consumer: { kind: 'text', value: e.consumerName || '—', color: 'var(--text-2)' },
        reason: {
          kind: 'text',
          value: e.reason || '—',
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
            <h1 className={styles.pageTitleSm}>Dead letter queue</h1>
            <p className={styles.subtitleSm}>
              Failed outbox events · replay or discard
            </p>
          </div>
          <Button variant="secondary" onClick={onRefresh}>
            <Icon name="rotate-cw" size={14} style={{ marginRight: 7 }} />
            Refresh
          </Button>
        </div>
        <div className={styles.listToolbar}>
          <FilterMenu
            label="Status"
            value={statusFilter === 'all' ? null : statusFilter}
            options={STATUS_OPTS.filter((o) => o.value !== 'all')}
            onChange={(v) =>
              onStatusFilterChange((v as DlqStatus | null) ?? 'all')
            }
          />
          <div style={{ flex: 1 }} />
          <span
            style={{
              fontSize: '11.5px',
              color: 'var(--muted)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {entries.length} entries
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
        {!loading && entries.length === 0 ? (
          <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-2)' }}>
            No DLQ entries for this filter.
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
                {selected.consumerName} · {selected.reason || 'No reason'}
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
                  Replay
                </Button>
                <Button
                  variant="danger"
                  onClick={() => onDiscard?.(selected.id)}
                >
                  Discard
                </Button>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
