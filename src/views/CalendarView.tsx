import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  DataTableColumn,
  DataTableRow,
} from '../components/ui/DataTable';
import type { ListFilterDef } from '../app/listModel';
import type { SavedListView } from '../app/listPrefs';
import type {
  RentalVehicleBlock,
  SchoolCalendarException,
  SchoolRoute,
} from '../data/domains';
import type { Vehicle } from '../data/types';
import { Icon } from '../lib/icons';
import { localeTag } from '../i18n/format';
import {
  isoDateOnly,
  rentalBlocksToEvents,
  rentalResourcesFromBlocks,
  schoolExceptionsToEvents,
} from '../lib/calendar/mapEvents';
import { api } from '../lib/api/client';
import { ActionMenu } from '../components/ui/ActionMenu';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import { EventCalendar } from '../components/ui/EventCalendar';
import type { EventCalendarOptions } from '../components/ui/EventCalendar';
import { FilterMenu } from '../components/ui/FilterMenu';
import { SearchInput } from '../components/ui/SearchInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { TablePagination } from '../components/ui/TablePagination';
import styles from './views.module.css';

export type CalendarSurfaceMode = 'calendar' | 'list';
export type CalendarDomainView = 'schoolCalendar' | 'rentalAvailability';

export interface CalendarViewProps {
  domain: CalendarDomainView;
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
  onPageSizeChange?: (pageSize: number) => void;
  dark?: boolean;
  /** School catalog */
  schoolExceptions?: SchoolCalendarException[];
  schoolRoutes?: SchoolRoute[];
  onSchoolExceptionClick?: (ex: SchoolCalendarException) => void;
  onSchoolDateClick?: (isoDate: string) => void;
  /** Rental catalog */
  rentalBlocks?: RentalVehicleBlock[];
  vehicles?: Vehicle[];
  onRentalBlockClick?: (block: RentalVehicleBlock) => void;
}

function buttonTextForLang(lang: string): EventCalendarOptions['buttonText'] {
  if (lang.startsWith('fr')) {
    return {
      today: "Aujourd'hui",
      dayGridMonth: 'Mois',
      dayGridWeek: 'Semaine',
      timeGridWeek: 'Semaine',
      timeGridDay: 'Jour',
      listMonth: 'Liste',
      resourceTimelineWeek: 'Semaine',
      resourceTimelineMonth: 'Mois',
      resourceTimelineDay: 'Jour',
      close: 'Fermer',
      expand: 'Déplier',
      collapse: 'Replier',
    };
  }
  if (lang.startsWith('ar')) {
    return {
      today: 'اليوم',
      dayGridMonth: 'شهر',
      dayGridWeek: 'أسبوع',
      timeGridWeek: 'أسبوع',
      timeGridDay: 'يوم',
      listMonth: 'قائمة',
      resourceTimelineWeek: 'أسبوع',
      resourceTimelineMonth: 'شهر',
      resourceTimelineDay: 'يوم',
      close: 'إغلاق',
      expand: 'توسيع',
      collapse: 'طي',
    };
  }
  return {
    today: 'Today',
    dayGridMonth: 'Month',
    dayGridWeek: 'Week',
    timeGridWeek: 'Week',
    timeGridDay: 'Day',
    listMonth: 'List',
    resourceTimelineWeek: 'Week',
    resourceTimelineMonth: 'Month',
    resourceTimelineDay: 'Day',
    close: 'Close',
    expand: 'Expand',
    collapse: 'Collapse',
  };
}

export function CalendarView({
  domain,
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
  onPageSizeChange,
  dark = false,
  schoolExceptions = [],
  schoolRoutes = [],
  onSchoolExceptionClick,
  onSchoolDateClick,
  rentalBlocks = [],
  vehicles = [],
  onRentalBlockClick,
}: CalendarViewProps) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<CalendarSurfaceMode>('calendar');
  const [liveBlocks, setLiveBlocks] = useState<RentalVehicleBlock[] | null>(null);

  const tt = useCallback(
    (key: string, fallback: string) => t(key, { defaultValue: fallback }),
    [t],
  );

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
    mode === 'list' &&
    typeof page === 'number' &&
    typeof pageSize === 'number' &&
    typeof total === 'number' &&
    typeof onPageChange === 'function' &&
    total > 0;

  const columnItems = columns.map((c) => ({
    id: c.id,
    label: c.label,
    checked: !hiddenColumns.includes(c.id),
    onSelect: () => onToggleColumn?.(c.id),
  }));

  const savedItems = [
    {
      id: '__save',
      label: t('list.saveCurrentView', { defaultValue: 'Save current view…' }),
      onSelect: () => onSaveSavedView?.(),
    },
    ...savedViews.map((v) => ({
      id: v.id,
      label: v.name,
      onSelect: () => onApplySavedView?.(v),
    })),
    ...savedViews.map((v) => ({
      id: `del-${v.id}`,
      label: t('list.deleteView', {
        defaultValue: 'Delete “{{name}}”',
        name: v.name,
      }),
      danger: true,
      onSelect: () => onDeleteSavedView?.(v.id),
    })),
  ];

  const routeNameById = useMemo(() => {
    const m = new Map<string, string>();
    schoolRoutes.forEach((r) => m.set(r.id, r.name));
    return m;
  }, [schoolRoutes]);

  const blocksForCalendar = liveBlocks ?? rentalBlocks;

  const calendarOptions = useMemo((): EventCalendarOptions => {
    const lang = i18n.language || 'en';
    const common: EventCalendarOptions = {
      height: '100%',
      locale: localeTag(lang),
      firstDay: 1,
      buttonText: buttonTextForLang(lang),
      dayMaxEvents: true,
      nowIndicator: true,
      editable: false,
      selectable: false,
      headerToolbar: {
        start: 'prev,next today',
        center: 'title',
        end:
          domain === 'rentalAvailability'
            ? 'resourceTimelineWeek,resourceTimelineMonth,resourceTimelineDay'
            : 'dayGridMonth,dayGridWeek,listMonth',
      },
    };

    if (domain === 'schoolCalendar') {
      return {
        ...common,
        view: 'dayGridMonth',
        events: schoolExceptionsToEvents(schoolExceptions, routeNameById, tt),
        dateClick: (info) => {
          onSchoolDateClick?.(isoDateOnly(info.date));
        },
        eventClick: (info) => {
          const ex = info.event.extendedProps?.exception as
            | SchoolCalendarException
            | undefined;
          if (ex) onSchoolExceptionClick?.(ex);
        },
      };
    }

    return {
      ...common,
      view: 'resourceTimelineMonth',
      slotWidth: 28,
      filterResourcesWithEvents: false,
      resources: rentalResourcesFromBlocks(blocksForCalendar, vehicles),
      events: rentalBlocksToEvents(blocksForCalendar, vehicles, tt),
      eventClick: (info) => {
        const block = info.event.extendedProps?.block as
          | RentalVehicleBlock
          | undefined;
        if (block) onRentalBlockClick?.(block);
      },
      datesSet: (info) => {
        void (async () => {
          try {
            const from = info.start.toISOString();
            const to = info.end.toISOString();
            const res = await api.listRentalAvailability(from, to);
            setLiveBlocks(
              (res.items || []).map((b) => ({
                id: String(b.id ?? ''),
                vehicleId: String(b.vehicleId ?? ''),
                agreementId: b.agreementId ? String(b.agreementId) : undefined,
                kind: String(b.kind ?? 'reserved'),
                startAt: String(b.startAt ?? ''),
                endAt: String(b.endAt ?? ''),
                notes: b.notes ? String(b.notes) : undefined,
              })),
            );
          } catch {
            /* keep catalog snapshot on fetch failure */
          }
        })();
      },
    };
  }, [
    domain,
    i18n.language,
    schoolExceptions,
    routeNameById,
    tt,
    onSchoolDateClick,
    onSchoolExceptionClick,
    blocksForCalendar,
    vehicles,
    onRentalBlockClick,
  ]);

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
            <SegmentedControl
              aria-label={t('calendar.displayMode', {
                defaultValue: 'Display mode',
              })}
              value={mode}
              onChange={setMode}
              options={[
                {
                  value: 'calendar',
                  label: t('calendar.mode.calendar', {
                    defaultValue: 'Calendar',
                  }),
                },
                {
                  value: 'list',
                  label: t('calendar.mode.list', { defaultValue: 'List' }),
                },
              ]}
            />
            <Button variant="secondary" onClick={onExport}>
              <Icon
                name="download"
                size={14}
                style={{ marginRight: 7, color: 'var(--text-2)' }}
              />
              {t('common.export', { defaultValue: 'Export' })}
            </Button>
            {primaryLabel ? (
              <Button variant="primary" onClick={onPrimary}>
                <Icon name="plus" size={14} style={{ marginRight: 7 }} />
                {primaryLabel}
              </Button>
            ) : null}
          </div>
        </div>
        {mode === 'list' ? (
          <>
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
                label={t('list.savedViews', { defaultValue: 'Saved views' })}
                icon="star"
                align="right"
                items={savedItems}
              />
              <ActionMenu
                label={t('list.columns', { defaultValue: 'Columns' })}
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
                {t('list.resultsCount', { count })}
              </span>
            </div>
          </>
        ) : (
          <div className={styles.listMeta}>
            <span
              style={{
                fontSize: '11.5px',
                color: 'var(--muted)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {domain === 'schoolCalendar'
                ? t('calendar.schoolHint', {
                    defaultValue:
                      'Click a day to add an exception · click an event to edit',
                  })
                : t('calendar.rentalHint', {
                    defaultValue:
                      'Vehicle timeline · navigate months to load availability',
                  })}
            </span>
          </div>
        )}
      </div>
      {mode === 'calendar' ? (
        <div style={{ flex: 1, minHeight: 0, padding: '0 16px 16px' }}>
          <EventCalendar options={calendarOptions} dark={dark} />
        </div>
      ) : (
        <>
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
                  {t('list.noResults', {
                    defaultValue: 'No results match “{{query}}”.',
                    query: listQuery,
                  })}
                </div>
              </div>
            ) : null}
          </div>
          {showPager ? (
            <div style={{ padding: '0 16px 12px' }}>
              <TablePagination
                page={page!}
                pageSize={pageSize!}
                total={total!}
                onPageChange={onPageChange!}
                onPageSizeChange={onPageSizeChange}
              />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
