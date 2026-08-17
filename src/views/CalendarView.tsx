import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  DataTableColumn,
  DataTableRow,
} from '../components/ui/DataTable';
import type { ListFilterDef } from '../app/listModel';
import type { SavedListView } from '../app/listPrefs';
import type {
  JobSchedule,
  RentalVehicleBlock,
  SchoolCalendarException,
  SchoolRoute,
} from '../data/domains';
import type { Vehicle } from '../data/types';
import { Icon } from '../lib/icons';
import { listEmptyI18nKeys } from '../lib/listEmpty';
import { localeTag } from '../i18n/format';
import {
  isoDateOnly,
  jobSchedulesToEvents,
  mapRentalBlockFromApi,
  rentalBlocksToEvents,
  rentalResourcesFromBlocks,
  schoolExceptionsToEvents,
  toDateTimeLocalFromDate,
} from '../lib/calendar/mapEvents';
import { api } from '../lib/api/client';
import { ActionMenu } from '../components/ui/ActionMenu';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { EventCalendar } from '../components/ui/EventCalendar';
import type { EventCalendarOptions } from '../components/ui/EventCalendar';
import type { Calendar } from '@event-calendar/core';
import { FilterMenu } from '../components/ui/FilterMenu';
import { SearchInput } from '../components/ui/SearchInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { TablePagination } from '../components/ui/TablePagination';
import styles from './views.module.css';
import calStyles from '../components/ui/eventCalendar.module.css';

export type CalendarSurfaceMode = 'calendar' | 'list';
export type CalendarDomainView =
  | 'schoolCalendar'
  | 'rentalAvailability'
  | 'jobSchedules';

export interface RentalSlotSelection {
  vehicleId?: string;
  startAt: string;
  endAt: string;
}

export interface RentalBlockReschedule {
  block: RentalVehicleBlock;
  vehicleId: string;
  startAt: string;
  endAt: string;
}

export interface SchoolExceptionReschedule {
  exception: SchoolCalendarException;
  date: string;
}

export interface JobScheduleReschedule {
  schedule: JobSchedule;
  nextRunAt: string;
}

type PendingAction =
  | { kind: 'rental-create'; slot: RentalSlotSelection }
  | { kind: 'rental-edit'; change: RentalBlockReschedule }
  | { kind: 'school-edit'; change: SchoolExceptionReschedule }
  | { kind: 'job-edit'; change: JobScheduleReschedule };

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
  onSchoolExceptionReschedule?: (
    change: SchoolExceptionReschedule,
  ) => void | Promise<void>;
  /** Rental catalog */
  rentalBlocks?: RentalVehicleBlock[];
  vehicles?: Vehicle[];
  onRentalBlockClick?: (block: RentalVehicleBlock) => void;
  onRentalSlotSelect?: (slot: RentalSlotSelection) => void;
  onRentalBlockReschedule?: (
    change: RentalBlockReschedule,
  ) => void | Promise<void>;
  /** Job schedules */
  jobSchedules?: JobSchedule[];
  onJobScheduleClick?: (schedule: JobSchedule) => void;
  onJobScheduleDateClick?: (isoDate: string) => void;
  onJobScheduleReschedule?: (
    change: JobScheduleReschedule,
  ) => void | Promise<void>;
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

function toolbarEnd(domain: CalendarDomainView): string {
  if (domain === 'rentalAvailability') {
    return 'resourceTimelineWeek,resourceTimelineMonth,resourceTimelineDay';
  }
  return 'dayGridMonth,dayGridWeek,listMonth';
}

function hintKey(domain: CalendarDomainView): [string, string] {
  if (domain === 'schoolCalendar') {
    return [
      'calendar.schoolHint',
      'Click a day to add · drag an exception then confirm with ✓',
    ];
  }
  if (domain === 'jobSchedules') {
    return [
      'calendar.jobSchedulesHint',
      'Click a day to schedule · drag then confirm with ✓',
    ];
  }
  return [
    'calendar.rentalHint',
    'Drag a range or resize a block · confirm with ✓ to create or save',
  ];
}

function confirmCopy(
  pending: PendingAction,
): { create: boolean; createKey: string; createFb: string; editKey: string; editFb: string } {
  if (pending.kind === 'rental-create') {
    return {
      create: true,
      createKey: 'calendar.confirmCreate',
      createFb: 'Create block for this range?',
      editKey: 'calendar.confirmEdit',
      editFb: 'Save block changes?',
    };
  }
  if (pending.kind === 'school-edit') {
    return {
      create: false,
      createKey: 'calendar.confirmCreate',
      createFb: 'Create?',
      editKey: 'calendar.confirmSchoolEdit',
      editFb: 'Save exception on this day?',
    };
  }
  if (pending.kind === 'job-edit') {
    return {
      create: false,
      createKey: 'calendar.confirmCreate',
      createFb: 'Create?',
      editKey: 'calendar.confirmJobEdit',
      editFb: 'Save new next-run time?',
    };
  }
  return {
    create: false,
    createKey: 'calendar.confirmCreate',
    createFb: 'Create block for this range?',
    editKey: 'calendar.confirmEdit',
    editFb: 'Save block changes?',
  };
}

/** Keep time-of-day when dropping a timed event onto a day cell. */
function mergeDroppedDateTime(originalIso: string, dropped: Date): string {
  const orig = new Date(originalIso);
  if (Number.isNaN(orig.getTime())) {
    return toDateTimeLocalFromDate(dropped);
  }
  const next = new Date(dropped);
  next.setHours(orig.getHours(), orig.getMinutes(), 0, 0);
  return toDateTimeLocalFromDate(next);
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
  onSchoolExceptionReschedule,
  rentalBlocks = [],
  vehicles = [],
  onRentalBlockClick,
  onRentalSlotSelect,
  onRentalBlockReschedule,
  jobSchedules = [],
  onJobScheduleClick,
  onJobScheduleDateClick,
  onJobScheduleReschedule,
}: CalendarViewProps) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<CalendarSurfaceMode>('calendar');
  const [liveBlocks, setLiveBlocks] = useState<RentalVehicleBlock[] | null>(null);
  /** Optimistic positions while waiting for ✓ / ✕ after drag. */
  const [draftBlocks, setDraftBlocks] = useState<RentalVehicleBlock[] | null>(null);
  const [draftExceptions, setDraftExceptions] = useState<
    SchoolCalendarException[] | null
  >(null);
  const [draftSchedules, setDraftSchedules] = useState<JobSchedule[] | null>(
    null,
  );
  const [pending, setPending] = useState<PendingAction | null>(null);
  const calendarApiRef = useRef<Calendar | null>(null);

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
  const canCreate = !!primaryLabel && !!onPrimary;
  const emptyKeys = listEmptyI18nKeys(listQuery, filterValues, canCreate);
  const emptyAction =
    canCreate && emptyKeys.title === 'list.emptyNone' ? (
      <Button variant="primary" onClick={onPrimary}>
        <Icon name="plus" size={14} style={{ marginRight: 7 }} />
        {primaryLabel}
      </Button>
    ) : null;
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

  const blocksForCalendar = draftBlocks ?? liveBlocks ?? rentalBlocks;
  const exceptionsForCalendar = draftExceptions ?? schoolExceptions;
  const schedulesForCalendar = draftSchedules ?? jobSchedules;
  const [hintKeyId, hintFallback] = hintKey(domain);

  const clearDrafts = useCallback(() => {
    setDraftBlocks(null);
    setDraftExceptions(null);
    setDraftSchedules(null);
  }, []);

  // After catalog refresh (create/edit), drop live availability overlay so list data shows.
  useEffect(() => {
    if (
      pending?.kind === 'rental-edit' ||
      pending?.kind === 'rental-create'
    ) {
      return;
    }
    setLiveBlocks(null);
  }, [rentalBlocks, pending?.kind]);

  const calendarOptions = useMemo((): EventCalendarOptions => {
    const lang = i18n.language || 'en';
    const common: EventCalendarOptions = {
      height: '100%',
      locale: localeTag(lang),
      firstDay: 1,
      buttonText: buttonTextForLang(lang),
      dayMaxEvents: true,
      nowIndicator: true,
      editable: true,
      selectable: domain === 'rentalAvailability',
      unselectAuto: !pending,
      headerToolbar: {
        start: 'prev,next today',
        center: 'title',
        end: toolbarEnd(domain),
      },
    };

    if (domain === 'schoolCalendar') {
      return {
        ...common,
        view: 'dayGridMonth',
        events: schoolExceptionsToEvents(
          exceptionsForCalendar,
          routeNameById,
          tt,
        ),
        dateClick: (info) => {
          if (pending) return;
          onSchoolDateClick?.(isoDateOnly(info.date));
        },
        eventClick: (info) => {
          if (pending) return;
          const ex = info.event.extendedProps?.exception as
            | SchoolCalendarException
            | undefined;
          if (ex) onSchoolExceptionClick?.(ex);
        },
        eventDrop: (info) => {
          const ex = info.event.extendedProps?.exception as
            | SchoolCalendarException
            | undefined;
          if (!ex || !info.event.start) {
            info.revert();
            return;
          }
          const date = isoDateOnly(info.event.start);
          if (date === ex.date) {
            info.revert();
            return;
          }
          setDraftExceptions(
            schoolExceptions.map((row) =>
              row.id === ex.id ? { ...row, date } : row,
            ),
          );
          setPending({
            kind: 'school-edit',
            change: { exception: ex, date },
          });
        },
      };
    }

    if (domain === 'jobSchedules') {
      return {
        ...common,
        view: 'dayGridMonth',
        events: jobSchedulesToEvents(schedulesForCalendar),
        dateClick: (info) => {
          if (pending) return;
          onJobScheduleDateClick?.(isoDateOnly(info.date));
        },
        eventClick: (info) => {
          if (pending) return;
          const schedule = info.event.extendedProps?.schedule as
            | JobSchedule
            | undefined;
          if (schedule) onJobScheduleClick?.(schedule);
        },
        eventDrop: (info) => {
          const schedule = info.event.extendedProps?.schedule as
            | JobSchedule
            | undefined;
          if (!schedule || !info.event.start) {
            info.revert();
            return;
          }
          const nextRunAt = mergeDroppedDateTime(
            schedule.nextRunAt,
            info.event.start,
          );
          setDraftSchedules(
            jobSchedules.map((row) =>
              row.id === schedule.id ? { ...row, nextRunAt } : row,
            ),
          );
          setPending({
            kind: 'job-edit',
            change: { schedule, nextRunAt },
          });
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
        if (pending) return;
        const block = info.event.extendedProps?.block as
          | RentalVehicleBlock
          | undefined;
        if (block) onRentalBlockClick?.(block);
      },
      select: (info) => {
        const resourceId =
          (info as { resource?: { id?: string } }).resource?.id || undefined;
        setPending({
          kind: 'rental-create',
          slot: {
            vehicleId: resourceId,
            startAt: toDateTimeLocalFromDate(info.start),
            endAt: toDateTimeLocalFromDate(info.end),
          },
        });
      },
      eventDrop: (info) => {
        const block = info.event.extendedProps?.block as
          | RentalVehicleBlock
          | undefined;
        if (!block || block.agreementId || !info.event.start || !info.event.end) {
          info.revert();
          return;
        }
        const vehicleId =
          info.newResource?.id ||
          (info.event as { resourceIds?: string[] }).resourceIds?.[0] ||
          block.vehicleId;
        const startAt = toDateTimeLocalFromDate(info.event.start);
        const endAt = toDateTimeLocalFromDate(info.event.end);
        const base = liveBlocks ?? rentalBlocks;
        setDraftBlocks(
          base.map((row) =>
            row.id === block.id
              ? { ...row, vehicleId: String(vehicleId), startAt, endAt }
              : row,
          ),
        );
        setPending({
          kind: 'rental-edit',
          change: {
            block,
            vehicleId: String(vehicleId),
            startAt,
            endAt,
          },
        });
      },
      eventResize: (info) => {
        const block = info.event.extendedProps?.block as
          | RentalVehicleBlock
          | undefined;
        if (!block || block.agreementId || !info.event.start || !info.event.end) {
          info.revert();
          return;
        }
        const startAt = toDateTimeLocalFromDate(info.event.start);
        const endAt = toDateTimeLocalFromDate(info.event.end);
        const base = liveBlocks ?? rentalBlocks;
        setDraftBlocks(
          base.map((row) =>
            row.id === block.id ? { ...row, startAt, endAt } : row,
          ),
        );
        setPending({
          kind: 'rental-edit',
          change: {
            block,
            vehicleId: block.vehicleId,
            startAt,
            endAt,
          },
        });
      },
      datesSet: (info) => {
        if (pending) return;
        void (async () => {
          try {
            const from = info.start.toISOString();
            const to = info.end.toISOString();
            const res = await api.listRentalAvailability(from, to);
            setLiveBlocks((res.items || []).map(mapRentalBlockFromApi));
          } catch {
            /* keep catalog snapshot on fetch failure */
          }
        })();
      },
    };
  }, [
    domain,
    i18n.language,
    exceptionsForCalendar,
    schoolExceptions,
    routeNameById,
    tt,
    onSchoolDateClick,
    onSchoolExceptionClick,
    blocksForCalendar,
    vehicles,
    onRentalBlockClick,
    pending,
    liveBlocks,
    rentalBlocks,
    schedulesForCalendar,
    jobSchedules,
    onJobScheduleClick,
    onJobScheduleDateClick,
  ]);

  const cancelPending = useCallback(() => {
    clearDrafts();
    setPending(null);
    calendarApiRef.current?.unselect();
  }, [clearDrafts]);

  const confirmPending = useCallback(() => {
    if (!pending) return;
    const action = pending;
    setPending(null);
    calendarApiRef.current?.unselect();

    void (async () => {
      try {
        if (action.kind === 'rental-create') {
          clearDrafts();
          onRentalSlotSelect?.(action.slot);
          return;
        }
        if (action.kind === 'rental-edit') {
          await onRentalBlockReschedule?.(action.change);
          setDraftBlocks(null);
          setLiveBlocks(null);
          return;
        }
        if (action.kind === 'school-edit') {
          await onSchoolExceptionReschedule?.(action.change);
          setDraftExceptions(null);
          return;
        }
        await onJobScheduleReschedule?.(action.change);
        setDraftSchedules(null);
      } catch {
        clearDrafts();
      }
    })();
  }, [
    pending,
    clearDrafts,
    onRentalSlotSelect,
    onRentalBlockReschedule,
    onSchoolExceptionReschedule,
    onJobScheduleReschedule,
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
              onChange={(next) => {
                if (next === 'list' && pending) {
                  cancelPending();
                }
                setMode(next);
              }}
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
              {t(hintKeyId, { defaultValue: hintFallback })}
            </span>
          </div>
        )}
      </div>
      {mode === 'calendar' ? (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: '0 16px 16px',
            position: 'relative',
          }}
        >
          <EventCalendar
            options={calendarOptions}
            dark={dark}
            onReady={(cal) => {
              calendarApiRef.current = cal;
            }}
          />
          {pending ? (
            <div
              className={calStyles.confirmBar}
              role="group"
              aria-label={t('calendar.confirmSelection', {
                defaultValue: 'Confirm selection',
              })}
            >
              <span className={calStyles.confirmLabel}>
                {(() => {
                  const copy = confirmCopy(pending);
                  return copy.create
                    ? t(copy.createKey, { defaultValue: copy.createFb })
                    : t(copy.editKey, { defaultValue: copy.editFb });
                })()}
              </span>
              <button
                type="button"
                className={calStyles.confirmCancel}
                onClick={cancelPending}
                aria-label={t('common.cancel', { defaultValue: 'Cancel' })}
                title={t('common.cancel', { defaultValue: 'Cancel' })}
              >
                <Icon name="x" size={16} />
              </button>
              <button
                type="button"
                className={calStyles.confirmOk}
                onClick={confirmPending}
                aria-label={t('common.confirm', { defaultValue: 'Confirm' })}
                title={t('common.confirm', { defaultValue: 'Confirm' })}
              >
                <Icon name="check" size={16} />
              </button>
            </div>
          ) : null}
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
              emptyState={
                empty ? (
                  <EmptyState
                    title={t(emptyKeys.title, {
                      defaultValue:
                        emptyKeys.title === 'list.emptyNone'
                          ? 'Nothing here yet'
                          : 'No results match this filter.',
                    })}
                    hint={t(emptyKeys.hint, {
                      defaultValue:
                        emptyKeys.hint === 'list.emptyNoneHintCreate'
                          ? 'Add the first one to get started.'
                          : emptyKeys.hint === 'list.emptyNoneHint'
                            ? 'Records will appear here when available.'
                            : 'Try a different filter or clear the search.',
                    })}
                    icon="file-text"
                    action={emptyAction}
                  />
                ) : undefined
              }
            />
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
