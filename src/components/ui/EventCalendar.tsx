import { useEffect, useRef } from 'react';
import {
  createCalendar,
  destroyCalendar,
  DayGrid,
  Interaction,
  List,
  ResourceTimeline,
  TimeGrid,
  type Calendar,
} from '@event-calendar/core';
import '@event-calendar/core/index.css';
import styles from './eventCalendar.module.css';

export type EventCalendarOptions = Calendar.Options;
export type EventCalendarEventInput = Calendar.EventInput;
export type EventCalendarResourceInput = Calendar.ResourceInput;

export interface EventCalendarProps {
  options: EventCalendarOptions;
  dark?: boolean;
  className?: string;
  onReady?: (calendar: Calendar) => void;
}

const PLUGINS = [DayGrid, TimeGrid, List, ResourceTimeline, Interaction];

/**
 * React host for EventCalendar. Creates once, then syncs data/locale options.
 * Callbacks are read from a ref so handlers stay fresh without remounting.
 */
export function EventCalendar({
  options,
  dark = false,
  className,
  onReady,
}: EventCalendarProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const calRef = useRef<Calendar | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const calendar = createCalendar(el, PLUGINS, {
      ...optionsRef.current,
      dateClick: (info) => optionsRef.current.dateClick?.(info),
      eventClick: (info) => optionsRef.current.eventClick?.(info),
      datesSet: (info) => optionsRef.current.datesSet?.(info),
      select: (info) => optionsRef.current.select?.(info),
      eventDrop: (info) => optionsRef.current.eventDrop?.(info),
      eventResize: (info) => optionsRef.current.eventResize?.(info),
      loading: (isLoading) => optionsRef.current.loading?.(isLoading),
    });
    calRef.current = calendar;
    readyRef.current?.(calendar);

    return () => {
      void destroyCalendar(calendar);
      calRef.current = null;
    };
  }, []);

  useEffect(() => {
    const calendar = calRef.current;
    if (!calendar) return;

    const syncKeys: (keyof EventCalendarOptions)[] = [
      'events',
      'resources',
      'locale',
      'buttonText',
      'headerToolbar',
      'height',
      'filterResourcesWithEvents',
      'slotWidth',
      'firstDay',
      'editable',
      'selectable',
      'unselectAuto',
      'dayMaxEvents',
      'nowIndicator',
    ];

    for (const key of syncKeys) {
      if (key in options) {
        calendar.setOption(key, options[key]);
      }
    }
    // Do not sync `view` — toolbar switches (week/day) are owned by EventCalendar.
    // Re-applying the initial month view on every options update forced a reset.
  }, [options]);

  return (
    <div
      className={[
        styles.host,
        dark ? styles.dark : undefined,
        dark ? 'ec-dark' : undefined,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      data-ec-theme={dark ? 'dark' : 'light'}
    >
      <div ref={hostRef} className={styles.mount} />
    </div>
  );
}
