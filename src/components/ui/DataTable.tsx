import type { CSSProperties, ReactNode } from 'react';
import { Badge } from './Badge';
import { ProgressBar } from './ProgressBar';
import { RowActions, type RowAction } from './RowActions';
import styles from './ui.module.css';

export type DataTableAlign = 'left' | 'right';

export interface DataTableColumn {
  id: string;
  label: string;
  align?: DataTableAlign;
}

export interface DataTableTextCell {
  kind: 'text';
  value: string;
  mono?: boolean;
  color?: string;
  weight?: number;
}

export interface DataTableLinkCell {
  kind: 'link';
  value: string;
  mono?: boolean;
  onClick: () => void;
}

export interface DataTableTwoLineCell {
  kind: 'two-line';
  primary: string;
  secondary: string;
}

export interface DataTableBadgeCell {
  kind: 'badge';
  label: string;
  color: string;
  background: string;
  dot?: boolean;
}

export interface DataTableBarCell {
  kind: 'bar';
  pct: number;
  label: string;
  color: string;
}

export interface DataTableActionsCell {
  kind: 'actions';
  actions: RowAction[];
  maxInline?: number;
  menuLabel?: string;
}

export type DataTableCell =
  | DataTableTextCell
  | DataTableLinkCell
  | DataTableTwoLineCell
  | DataTableBadgeCell
  | DataTableBarCell
  | DataTableActionsCell;

export interface DataTableRow {
  id: string;
  cells: Record<string, DataTableCell | undefined>;
  onClick?: () => void;
  rowClassName?: string;
}

export interface DataTableProps {
  columns: DataTableColumn[];
  rows: DataTableRow[];
  loading?: boolean;
  skeletonRows?: number;
  stickyHeader?: boolean;
  className?: string;
  emptyState?: ReactNode;
}

function thAlign(align?: DataTableAlign): string {
  return align === 'right' ? styles.thRight : '';
}

function tdStyle(cell: DataTableCell, align?: DataTableAlign): CSSProperties {
  const base: CSSProperties = {
    textAlign: align === 'right' ? 'right' : 'left',
  };
  if (cell.kind === 'text') {
    if (cell.color) base.color = cell.color;
    if (cell.weight) base.fontWeight = cell.weight;
  }
  if (cell.kind === 'actions') {
    base.width = 1;
    base.whiteSpace = 'nowrap';
  }
  return base;
}

function renderCell(cell: DataTableCell): ReactNode {
  switch (cell.kind) {
    case 'text':
      return (
        <span
          className={cell.mono ? styles.cellTextMono : undefined}
          style={cell.color || cell.weight ? { color: cell.color, fontWeight: cell.weight } : undefined}
        >
          {cell.value}
        </span>
      );
    case 'link':
      return (
        <button
          type="button"
          className={styles.cellLink}
          onClick={(e) => {
            e.stopPropagation();
            cell.onClick();
          }}
        >
          <span className={cell.mono ? styles.cellTextMono : undefined}>{cell.value}</span>
        </button>
      );
    case 'two-line':
      return (
        <>
          <div className={styles.twoLinePrimary}>{cell.primary}</div>
          <div className={styles.twoLineSub}>{cell.secondary}</div>
        </>
      );
    case 'badge':
      return (
        <Badge
          color={cell.color}
          background={cell.background}
          dot={cell.dot ?? true}
        >
          {cell.label}
        </Badge>
      );
    case 'bar':
      return (
        <div className={styles.barCell}>
          <ProgressBar pct={cell.pct} label={cell.label} color={cell.color} />
        </div>
      );
    case 'actions':
      return (
        <RowActions
          actions={cell.actions}
          maxInline={cell.maxInline}
          menuLabel={cell.menuLabel}
        />
      );
    default:
      return null;
  }
}

export function DataTable({
  columns,
  rows,
  loading = false,
  skeletonRows = 10,
  stickyHeader = true,
  className,
  emptyState,
}: DataTableProps) {
  const showEmpty = !loading && rows.length === 0 && emptyState;

  return (
    <div className={[styles.tableWrap, className].filter(Boolean).join(' ')}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.id}
                className={[
                  styles.th,
                  thAlign(col.align),
                  stickyHeader ? undefined : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={stickyHeader ? undefined : { position: 'static' }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: skeletonRows }, (_, ri) => (
                <tr key={`sk-${ri}`}>
                  {columns.map((col) => (
                    <td key={col.id} className={styles.td}>
                      <div className={styles.skeletonBar} />
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((row) => (
                <tr
                  key={row.id}
                  className={[row.onClick ? styles.trClickable : undefined, row.rowClassName]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={row.onClick}
                  tabIndex={row.onClick ? 0 : undefined}
                  role={row.onClick ? 'button' : undefined}
                  onKeyDown={
                    row.onClick
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            row.onClick?.();
                          }
                        }
                      : undefined
                  }
                >
                  {columns.map((col) => {
                    const cell = row.cells[col.id];
                    if (!cell) {
                      return (
                        <td key={col.id} className={styles.td}>
                          —
                        </td>
                      );
                    }
                    const align = col.align ?? 'left';
                    return (
                      <td
                        key={col.id}
                        className={styles.td}
                        style={tdStyle(cell, align)}
                      >
                        {renderCell(cell)}
                      </td>
                    );
                  })}
                </tr>
              ))}
        </tbody>
      </table>
      {showEmpty ? emptyState : null}
    </div>
  );
}
