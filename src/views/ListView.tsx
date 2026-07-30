import { useMemo } from 'react';
import type {
  DataTableColumn,
  DataTableRow,
} from '../components/ui/DataTable';
import type { ListFilterDef } from '../app/listModel';
import type { SavedListView } from '../app/listPrefs';
import { Icon } from '../lib/icons';
import { ActionMenu } from '../components/ui/ActionMenu';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import { FilterMenu } from '../components/ui/FilterMenu';
import { SearchInput } from '../components/ui/SearchInput';
import styles from './views.module.css';

export interface ListViewProps {
  title: string;
  subtitle: string;
  primaryLabel?: string | null;
  searchPlaceholder: string;
  filters: ListFilterDef[];
  filterValues?: Record<string, string>;
  columns: DataTableColumn[];
  rows: DataTableRow[];
  count: number;
  loading?: boolean;
  listQuery: string;
  onListSearch: (q: string) => void;
  onPrimary?: () => void;
  onExport?: () => void;
  onFilterChange?: (id: string, value: string | null) => void;
  onToast?: (msg?: string) => void;
  hiddenColumns?: string[];
  onToggleColumn?: (columnId: string) => void;
  savedViews?: SavedListView[];
  onApplySavedView?: (view: SavedListView) => void;
  onSaveSavedView?: () => void;
  onDeleteSavedView?: (id: string) => void;
  page?: number;
  pageSize?: number;
  total?: number;
  onPageChange?: (page: number) => void;
}

export function ListView({
  title,
  subtitle,
  primaryLabel,
  searchPlaceholder,
  filters,
  filterValues = {},
  columns,
  rows,
  count,
  loading = false,
  listQuery,
  onListSearch,
  onPrimary,
  onExport,
  onFilterChange,
  hiddenColumns = [],
  onToggleColumn,
  savedViews = [],
  onApplySavedView,
  onSaveSavedView,
  onDeleteSavedView,
  page,
  pageSize,
  total,
  onPageChange,
}: ListViewProps) {
  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenColumns.includes(c.id)),
    [columns, hiddenColumns],
  );

  const visibleRows = useMemo(() => {
    if (hiddenColumns.length === 0) return rows;
    const hide = new Set(hiddenColumns);
    return rows.map((r) => {
      const cells = { ...r.cells };
      for (const id of hide) delete cells[id];
      return { ...r, cells };
    });
  }, [rows, hiddenColumns]);

  const empty = !loading && visibleRows.length === 0;
  const showPager =
    typeof page === 'number' &&
    typeof pageSize === 'number' &&
    typeof total === 'number' &&
    typeof onPageChange === 'function' &&
    total > 0;
  const pageCount = showPager ? Math.max(1, Math.ceil(total / pageSize)) : 1;

  const columnItems = columns.map((c) => ({
    id: c.id,
    label: c.label,
    checked: !hiddenColumns.includes(c.id),
    onSelect: () => onToggleColumn?.(c.id),
  }));

  const savedItems = [
    {
      id: '__save',
      label: 'Save current view…',
      onSelect: () => onSaveSavedView?.(),
    },
    ...savedViews.map((v) => ({
      id: v.id,
      label: v.name,
      onSelect: () => onApplySavedView?.(v),
    })),
    ...savedViews.map((v) => ({
      id: `del-${v.id}`,
      label: `Delete “${v.name}”`,
      danger: true,
      onSelect: () => onDeleteSavedView?.(v.id),
    })),
  ];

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
          {filters.map((f) => (
            <FilterMenu
              key={f.id}
              label={f.label}
              value={filterValues[f.id] ?? null}
              options={f.options}
              onChange={(value) => onFilterChange?.(f.id, value)}
            />
          ))}
          <div style={{ flex: 1 }} />
          <ActionMenu
            label="Saved views"
            icon="star"
            align="right"
            items={savedItems}
          />
          <ActionMenu
            label="Columns"
            icon="sliders-horizontal"
            align="right"
            items={columnItems}
          />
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
          columns={visibleColumns}
          rows={visibleRows}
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
