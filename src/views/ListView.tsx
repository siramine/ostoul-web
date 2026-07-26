import type {
  DataTableColumn,
  DataTableRow,
} from '../components/ui/DataTable';
import { Icon } from '../lib/icons';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import { SearchInput } from '../components/ui/SearchInput';
import styles from './views.module.css';

export interface ListFilterAction {
  label: string;
  onSelect?: () => void;
}

export interface ListViewProps {
  title: string;
  subtitle: string;
  primaryLabel?: string | null;
  searchPlaceholder: string;
  filters: string[] | ListFilterAction[];
  columns: DataTableColumn[];
  rows: DataTableRow[];
  count: number;
  loading?: boolean;
  listQuery: string;
  onListSearch: (q: string) => void;
  onPrimary?: () => void;
  onExport?: () => void;
  onFilter?: (label: string) => void;
  onToast?: (msg?: string) => void;
  onSavedViews?: () => void;
  onColumns?: () => void;
  page?: number;
  pageSize?: number;
  total?: number;
  onPageChange?: (page: number) => void;
}

function filterLabel(f: string | ListFilterAction): string {
  return typeof f === 'string' ? f : f.label;
}

export function ListView({
  title,
  subtitle,
  primaryLabel,
  searchPlaceholder,
  filters,
  columns,
  rows,
  count,
  loading = false,
  listQuery,
  onListSearch,
  onPrimary,
  onExport,
  onFilter,
  onToast,
  onSavedViews,
  onColumns,
  page,
  pageSize,
  total,
  onPageChange,
}: ListViewProps) {
  const empty = !loading && rows.length === 0;
  const showPager =
    typeof page === 'number' &&
    typeof pageSize === 'number' &&
    typeof total === 'number' &&
    typeof onPageChange === 'function' &&
    total > 0;
  const pageCount = showPager ? Math.max(1, Math.ceil(total / pageSize)) : 1;

  const handleSavedViews = () => {
    if (onSavedViews) onSavedViews();
    else onToast?.('Saved views');
  };

  const handleColumns = () => {
    if (onColumns) onColumns();
    else onToast?.('Columns');
  };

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
            <h1 className={styles.pageTitleSm}>{title}</h1>
            <p className={styles.subtitleSm}>{subtitle}</p>
          </div>
          <div className={styles.toolbar}>
            <Button variant="secondary" onClick={onExport}>
              <Icon name="download" size={14} style={{ marginRight: 7, color: 'var(--text-2)' }} />
              Export
            </Button>
            {primaryLabel ? (
              <Button variant="primary" onClick={onPrimary}>
                <Icon name="plus" size={14} style={{ marginRight: 7 }} />
                {primaryLabel}
              </Button>
            ) : null}
          </div>
        </div>
        <div className={styles.listToolbar}>
          <SearchInput
            value={listQuery}
            onChange={(e) => onListSearch(e.target.value)}
            placeholder={searchPlaceholder}
            wrapperClassName={styles.listSearch}
          />
          {filters.map((f) => {
            const label = filterLabel(f);
            const select =
              typeof f === 'string'
                ? () => onFilter?.(label)
                : () => (f.onSelect ? f.onSelect() : onFilter?.(label));
            return (
              <Button key={label} variant="secondary" onClick={select}>
                <Icon name="sliders-horizontal" size={13} style={{ marginRight: 6 }} />
                {label}
                <Icon name="chevron-down" size={12} style={{ marginLeft: 4, opacity: 0.6 }} />
              </Button>
            );
          })}
          <div style={{ flex: 1 }} />
          <Button variant="secondary" onClick={handleSavedViews}>
            <Icon name="star" size={13} style={{ marginRight: 6 }} />
            Saved views
          </Button>
          <Button variant="secondary" onClick={handleColumns}>
            <Icon name="sliders-horizontal" size={13} style={{ marginRight: 6 }} />
            Columns
          </Button>
        </div>
        <div className={styles.listMeta}>
          <span
            style={{
              fontSize: '11.5px',
              color: 'var(--muted)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {count} results
          </span>
          {showPager ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                marginLeft: 12,
                fontSize: '11.5px',
                color: 'var(--muted)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
              >
                Prev
              </Button>
              <span>
                Page {page} of {pageCount}
              </span>
              <Button
                variant="secondary"
                disabled={page >= pageCount}
                onClick={() => onPageChange(page + 1)}
              >
                Next
              </Button>
            </span>
          ) : null}
        </div>
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          skeletonRows={8}
          stickyHeader
        />
        {empty ? (
          <div style={{ padding: '60px 20px', textAlign: 'center' }}>
            <div style={{ fontSize: '13.5px', color: 'var(--text-2)' }}>
              No results match “{listQuery}”.
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
