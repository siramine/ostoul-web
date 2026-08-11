import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import styles from './ui.module.css';

export const TABLE_PAGE_SIZES = [10, 25, 50, 100] as const;

export interface TablePaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  className?: string;
}

function pageWindow(page: number, pageCount: number): Array<number | 'ellipsis'> {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }
  const pages = new Set<number>();
  pages.add(1);
  pages.add(pageCount);
  for (let p = page - 1; p <= page + 1; p++) {
    if (p >= 1 && p <= pageCount) pages.add(p);
  }
  if (page <= 3) {
    pages.add(2);
    pages.add(3);
    pages.add(4);
  }
  if (page >= pageCount - 2) {
    pages.add(pageCount - 1);
    pages.add(pageCount - 2);
    pages.add(pageCount - 3);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const out: Array<number | 'ellipsis'> = [];
  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i]!;
    if (i > 0 && cur - sorted[i - 1]! > 1) out.push('ellipsis');
    out.push(cur);
  }
  return out;
}

export function TablePagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  className,
}: TablePaginationProps) {
  const { t } = useTranslation();
  if (total <= 0) return null;

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const from = Math.min(total, (safePage - 1) * pageSize + 1);
  const to = Math.min(total, safePage * pageSize);
  const window = pageWindow(safePage, pageCount);

  return (
    <div className={[styles.tablePagination, className].filter(Boolean).join(' ')}>
      <span className={styles.tablePaginationMeta}>
        {t('list.showingRange', {
          defaultValue: '{{from}}–{{to}} of {{total}}',
          from,
          to,
          total,
        })}
      </span>
      {onPageSizeChange ? (
        <label className={styles.tablePaginationSize}>
          <span>{t('list.pageSize', { defaultValue: 'Rows' })}</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            aria-label={t('list.pageSize', { defaultValue: 'Rows' })}
          >
            {TABLE_PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div className={styles.tablePaginationControls}>
        <Button
          variant="secondary"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
        >
          {t('list.prev', { defaultValue: 'Prev' })}
        </Button>
        {window.map((item, ix) =>
          item === 'ellipsis' ? (
            <span key={`e-${ix}`} className={styles.tablePaginationEllipsis}>
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={[
                styles.tablePaginationPage,
                item === safePage ? styles.tablePaginationPageActive : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-current={item === safePage ? 'page' : undefined}
              onClick={() => onPageChange(item)}
            >
              {item}
            </button>
          ),
        )}
        <Button
          variant="secondary"
          disabled={safePage >= pageCount}
          onClick={() => onPageChange(safePage + 1)}
        >
          {t('list.next', { defaultValue: 'Next' })}
        </Button>
      </div>
    </div>
  );
}
