import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api/client';
import { ColdChainSeriesChart } from '../lib/charts';
import { formatDateTime } from '../i18n/format';
import { Icon, type IconName } from '../lib/icons';
import { Badge, StatusPill } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { Panel } from '../components/ui/Panel';
import { Button } from '../components/ui/Button';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import styles from './views.module.css';

export type ColdChainVehicleOption = { id: string; plate?: string };

type LiveChannel = {
  channel: string;
  value?: number;
  boolValue?: boolean;
  updatedAt?: string;
  silent?: boolean;
};

type Excursion = {
  id: string;
  vehicleId: string;
  channelKey: string;
  status: string;
  minObserved?: number;
  maxObserved?: number;
  thresholdMin?: number;
  thresholdMax?: number;
  startedAt: string;
  openedAt?: string;
  endedAt?: string;
  doorOpenDuring?: boolean;
};

type SeriesPoint = { t: string; avg: number };
type DoorInterval = { from: string; to: string };
type SeriesExcursion = {
  id: string;
  channelKey: string;
  status: string;
  startedAt: string;
  openedAt?: string;
  endedAt?: string;
  doorOpenDuring?: boolean;
};

export interface ColdChainLiveViewProps {
  vehicles: ColdChainVehicleOption[];
  /** live = probes + series chart; excursions = timeline board */
  mode?: 'live' | 'excursions';
}

function asNum(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

function rangeBounds(hours: number): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to.getTime() - hours * 3600_000);
  return { from: from.toISOString(), to: to.toISOString() };
}

function doorOverlapsClient(
  intervals: DoorInterval[],
  fromIso: string,
  toIso: string,
): boolean {
  const from = Date.parse(fromIso);
  const to = Date.parse(toIso);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return false;
  for (const d of intervals) {
    const a = Date.parse(d.from);
    const b = Date.parse(d.to);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    if (b < from || a > to) continue;
    return true;
  }
  return false;
}

function channelIcon(key: string): IconName {
  if (key === 'temp_c') return 'gauge';
  if (key === 'humidity_pct') return 'activity';
  if (key === 'door_open') return 'box';
  if (key === 'engine_hours') return 'clock';
  return 'cpu';
}

function channelLabel(
  key: string,
  t: (k: string, o?: Record<string, unknown>) => string,
): string {
  if (key === 'temp_c') return t('coldChain.tempC');
  if (key === 'humidity_pct') return t('coldChain.humidity');
  if (key === 'door_open') return t('coldChain.door');
  if (key === 'engine_hours') return t('coldChain.engineHours');
  return key;
}

function fmtProbeValue(
  ch: LiveChannel,
  t: (k: string, o?: Record<string, unknown>) => string,
): { primary: string; unit?: string } {
  if (ch.channel === 'door_open') {
    if (ch.boolValue === undefined) return { primary: '—' };
    return {
      primary: ch.boolValue ? t('coldChain.doorOpen') : t('coldChain.doorClosed'),
    };
  }
  if (ch.value === undefined || ch.value === null) return { primary: '—' };
  if (ch.channel === 'temp_c') return { primary: ch.value.toFixed(1), unit: '°C' };
  if (ch.channel === 'humidity_pct') return { primary: ch.value.toFixed(0), unit: '%' };
  if (ch.channel === 'engine_hours') return { primary: ch.value.toFixed(1), unit: 'h' };
  return { primary: String(ch.value) };
}

function probeTone(
  ch: LiveChannel,
  thresholds: { min?: number; max?: number },
): 'ok' | 'warn' | 'bad' | 'muted' {
  if (ch.silent) return 'muted';
  if (ch.channel === 'door_open') {
    if (ch.boolValue === true) return 'warn';
    if (ch.boolValue === false) return 'ok';
    return 'muted';
  }
  if (ch.value === undefined || ch.value === null) return 'muted';
  if (
    ch.channel === 'temp_c' ||
    ch.channel === 'humidity_pct'
  ) {
    if (typeof thresholds.min === 'number' && ch.value < thresholds.min) return 'bad';
    if (typeof thresholds.max === 'number' && ch.value > thresholds.max) return 'bad';
  }
  return 'ok';
}

function excursionStatusMeta(
  status: string,
  t: (k: string, o?: Record<string, unknown>) => string,
): {
  label: string;
  color: string;
  bg: string;
} {
  const s = status.toLowerCase();
  if (s === 'open') {
    return {
      label: t('coldChain.statusOpen'),
      color: 'var(--red)',
      bg: 'var(--red-subtle)',
    };
  }
  if (s === 'closed') {
    return {
      label: t('coldChain.statusClosed'),
      color: 'var(--amber)',
      bg: 'var(--amber-subtle)',
    };
  }
  if (s === 'acked' || s === 'acknowledged') {
    return {
      label: t('coldChain.statusAcked'),
      color: 'var(--green)',
      bg: 'var(--green-subtle)',
    };
  }
  return { label: status || '—', color: 'var(--text-2)', bg: 'var(--surface-2)' };
}

function relativeAgo(
  iso: string | undefined,
  lang: string,
  t: (k: string, o?: Record<string, unknown>) => string,
): string {
  if (!iso) return t('coldChain.neverSampled');
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return formatDateTime(iso, lang);
  const diff = Date.now() - ms;
  if (diff < 60_000) return t('coldChain.justNow');
  if (diff < 3600_000) {
    return t('coldChain.minutesAgo', { count: Math.floor(diff / 60_000) });
  }
  if (diff < 86400_000) {
    return t('coldChain.hoursAgo', { count: Math.floor(diff / 3600_000) });
  }
  return formatDateTime(iso, lang);
}

export function ColdChainLiveView({ vehicles, mode = 'live' }: ColdChainLiveViewProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id || '');
  const [channels, setChannels] = useState<LiveChannel[]>([]);
  const [capTemp, setCapTemp] = useState(false);
  const [excursions, setExcursions] = useState<Excursion[]>([]);
  const [seriesChannel, setSeriesChannel] = useState('temp_c');
  const [rangeHours, setRangeHours] = useState(24);
  const [seriesPoints, setSeriesPoints] = useState<SeriesPoint[]>([]);
  const [doorIntervals, setDoorIntervals] = useState<DoorInterval[]>([]);
  const [seriesExcursions, setSeriesExcursions] = useState<SeriesExcursion[]>([]);
  const [seriesFrom, setSeriesFrom] = useState('');
  const [seriesTo, setSeriesTo] = useState('');
  const [thresholdMin, setThresholdMin] = useState<number | undefined>();
  const [thresholdMax, setThresholdMax] = useState<number | undefined>();
  const [doorOpenCount, setDoorOpenCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!vehicleId && vehicles[0]?.id) setVehicleId(vehicles[0].id);
  }, [vehicles, vehicleId]);

  // One-shot: prefer a vehicle that actually has cold-chain samples / open excursions.
  useEffect(() => {
    if (!vehicles.length) return;
    let cancelled = false;
    (async () => {
      try {
        const open = await api.listColdChainExcursions({ status: 'open' });
        const ids = new Set(vehicles.map((v) => v.id));
        const fromOpen = (open.items || []).find(
          (e) => e && typeof e === 'object' && ids.has(String((e as Excursion).vehicleId)),
        ) as Excursion | undefined;
        if (!cancelled && fromOpen?.vehicleId) {
          setVehicleId(fromOpen.vehicleId);
          return;
        }
        for (const v of vehicles) {
          if (cancelled) return;
          try {
            const live = await api.coldChainLive(v.id);
            const ch = Array.isArray(live.channels) ? (live.channels as LiveChannel[]) : [];
            const hasSample = ch.some(
              (c) => c.value != null || c.boolValue != null || Boolean(c.updatedAt),
            );
            if (hasSample) {
              if (!cancelled) setVehicleId(v.id);
              return;
            }
          } catch {
            /* try next */
          }
        }
      } catch {
        /* keep default selection */
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot prefer on first vehicle list
  }, [vehicles.length]);

  const refresh = useCallback(async () => {
    if (!vehicleId) return;
    setLoading(true);
    setError('');
    const { from, to } = rangeBounds(rangeHours);
    try {
      if (mode === 'excursions') {
        const [exc, series] = await Promise.all([
          api.listColdChainExcursions({ vehicleId, from, to }),
          api.coldChainSeries({
            vehicleId,
            channel: 'temp_c',
            from,
            to,
            bucket: rangeHours <= 48 ? '15m' : '1h',
          }),
        ]);
        const doors = Array.isArray(series.doorIntervals)
          ? (series.doorIntervals as Array<Record<string, unknown>>)
              .map((d) => ({ from: String(d.from || ''), to: String(d.to || '') }))
              .filter((d) => d.from && d.to)
          : [];
        const items = Array.isArray(exc.items) ? (exc.items as Excursion[]) : [];
        setExcursions(
          items.map((e) => ({
            ...e,
            doorOpenDuring: doorOverlapsClient(
              doors,
              e.openedAt || e.startedAt,
              e.endedAt || to,
            ),
          })),
        );
        setDoorOpenCount(doors.length);
      } else {
        const [live, series] = await Promise.all([
          api.coldChainLive(vehicleId),
          api.coldChainSeries({
            vehicleId,
            channel: seriesChannel,
            from,
            to,
            bucket: rangeHours <= 6 ? '5m' : rangeHours <= 48 ? '15m' : '1h',
          }),
        ]);
        setCapTemp(Boolean(live.capTemp));
        setChannels(Array.isArray(live.channels) ? (live.channels as LiveChannel[]) : []);

        const pts = Array.isArray(series.points)
          ? (series.points as Array<Record<string, unknown>>)
              .map((p) => ({
                t: String(p.t || ''),
                avg: Number(p.avg),
              }))
              .filter((p) => p.t && Number.isFinite(p.avg))
          : [];
        setSeriesPoints(pts);
        setSeriesFrom(String(series.from || from));
        setSeriesTo(String(series.to || to));
        setThresholdMin(asNum(series.thresholdMin));
        setThresholdMax(asNum(series.thresholdMax));

        const doors = Array.isArray(series.doorIntervals)
          ? (series.doorIntervals as Array<Record<string, unknown>>)
              .map((d) => ({ from: String(d.from || ''), to: String(d.to || '') }))
              .filter((d) => d.from && d.to)
          : [];
        setDoorIntervals(doors);
        setDoorOpenCount(doors.length);

        const sexc = Array.isArray(series.excursions)
          ? (series.excursions as Array<Record<string, unknown>>).map((e) => ({
              id: String(e.id || ''),
              channelKey: String(e.channelKey || ''),
              status: String(e.status || ''),
              startedAt: String(e.startedAt || ''),
              openedAt: e.openedAt ? String(e.openedAt) : undefined,
              endedAt: e.endedAt ? String(e.endedAt) : undefined,
              doorOpenDuring: Boolean(e.doorOpenDuring),
            }))
          : [];
        setSeriesExcursions(sexc.filter((e) => e.id));
        setExcursions(
          sexc.map((e) => ({
            id: e.id,
            vehicleId,
            channelKey: e.channelKey,
            status: e.status,
            startedAt: e.startedAt,
            openedAt: e.openedAt,
            endedAt: e.endedAt,
            doorOpenDuring: e.doorOpenDuring,
          })),
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [vehicleId, mode, seriesChannel, rangeHours]);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => void refresh(), 15000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const ack = async (id: string) => {
    await api.ackColdChainExcursion(id);
    await refresh();
  };

  const title =
    mode === 'excursions' ? t('coldChain.excursionsTitle') : t('coldChain.title');
  const subtitle =
    mode === 'excursions' ? t('coldChain.excursionsSubtitle') : t('coldChain.subtitle');

  const excursionWindows = seriesExcursions.map((e) => ({
    from: e.openedAt || e.startedAt,
    to: e.endedAt || seriesTo || new Date().toISOString(),
  }));

  const openCount = useMemo(
    () => excursions.filter((e) => e.status === 'open').length,
    [excursions],
  );
  const doorDuringCount = useMemo(
    () => excursions.filter((e) => e.doorOpenDuring).length,
    [excursions],
  );

  const tempCh = channels.find((c) => c.channel === 'temp_c');
  const doorCh = channels.find((c) => c.channel === 'door_open');
  const lastSample = channels
    .map((c) => c.updatedAt)
    .filter(Boolean)
    .sort()
    .at(-1);

  const thresholds = { min: thresholdMin, max: thresholdMax };

  const rangeOptions =
    mode === 'live'
      ? [
          { value: '6', label: '6h' },
          { value: '24', label: '24h' },
          { value: '72', label: '72h' },
          { value: '168', label: '7d' },
        ]
      : [
          { value: '24', label: '24h' },
          { value: '72', label: '72h' },
          { value: '168', label: '7d' },
        ];

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <div className={styles.pageActions}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => void refresh()}
              disabled={loading}
            >
              <Icon name="rotate-cw" size={14} />
              {t('common.refresh')}
            </Button>
          </div>
        }
      />

      <div className={styles.jobsBody}>
        {!vehicles.length ? (
          <EmptyState title={t('coldChain.noVehicles')} icon="truck" />
        ) : (
          <>
            <div className={styles.ccToolbar}>
              <label className={styles.ccField}>
                <span className={styles.ccFieldLabel}>{t('coldChain.vehicle')}</span>
                <select
                  className={styles.select}
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.plate || v.id}
                    </option>
                  ))}
                </select>
              </label>

              {mode === 'live' ? (
                <div className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('coldChain.chartChannel')}</span>
                  <SegmentedControl
                    aria-label={t('coldChain.chartChannel')}
                    value={seriesChannel}
                    onChange={setSeriesChannel}
                    options={[
                      { value: 'temp_c', label: t('coldChain.tempC') },
                      { value: 'humidity_pct', label: t('coldChain.humidity') },
                    ]}
                  />
                </div>
              ) : null}

              <div className={styles.ccField}>
                <span className={styles.ccFieldLabel}>{t('coldChain.range')}</span>
                <SegmentedControl
                  aria-label={t('coldChain.range')}
                  value={String(rangeHours)}
                  onChange={(v) => setRangeHours(Number(v))}
                  options={rangeOptions}
                />
              </div>
            </div>

            {error ? <p className={styles.bannerWarn}>{error}</p> : null}

            {mode === 'live' ? (
              <>
                <div className={styles.statsGrid}>
                  <div className={styles.statCard}>
                    <div className={styles.statCardHead}>
                      <div className={styles.statLabel}>{t('coldChain.tempC')}</div>
                      <Icon name="gauge" size={14} className={styles.statCardIcon} />
                    </div>
                    <div className={styles.statValueRow}>
                      <span className={styles.statValue}>
                        {tempCh?.value != null ? tempCh.value.toFixed(1) : '—'}
                      </span>
                      {tempCh?.value != null ? (
                        <span className={styles.statUnit}>°C</span>
                      ) : null}
                    </div>
                    <div className={styles.statNote}>
                      {tempCh?.silent
                        ? t('coldChain.silent')
                        : relativeAgo(tempCh?.updatedAt || lastSample, lang, t)}
                    </div>
                  </div>

                  <div className={styles.statCard}>
                    <div className={styles.statCardHead}>
                      <div className={styles.statLabel}>{t('coldChain.openExcursions')}</div>
                      <Icon name="triangle-alert" size={14} className={styles.statCardIcon} />
                    </div>
                    <div className={styles.statValueRow}>
                      <span
                        className={styles.statValue}
                        style={openCount > 0 ? { color: 'var(--red)' } : undefined}
                      >
                        {openCount}
                      </span>
                    </div>
                    <div className={styles.statNote}>
                      {t('coldChain.inRangeExcursions', { count: excursions.length })}
                    </div>
                  </div>

                  <div className={styles.statCard}>
                    <div className={styles.statCardHead}>
                      <div className={styles.statLabel}>{t('coldChain.door')}</div>
                      <Icon name="box" size={14} className={styles.statCardIcon} />
                    </div>
                    <div className={styles.statValueRow}>
                      <span
                        className={styles.statValue}
                        style={
                          doorCh?.boolValue
                            ? { color: 'var(--amber)', fontSize: 22 }
                            : { fontSize: 22 }
                        }
                      >
                        {doorCh?.boolValue === undefined
                          ? '—'
                          : doorCh.boolValue
                            ? t('coldChain.doorOpen')
                            : t('coldChain.doorClosed')}
                      </span>
                    </div>
                    <div className={styles.statNote}>
                      {t('coldChain.doorOpenCount', { count: doorOpenCount })}
                    </div>
                  </div>

                  <div className={styles.statCard}>
                    <div className={styles.statCardHead}>
                      <div className={styles.statLabel}>{t('coldChain.setpoint')}</div>
                      <Icon name="sliders-horizontal" size={14} className={styles.statCardIcon} />
                    </div>
                    <div className={styles.statValueRow}>
                      <span className={styles.statValue} style={{ fontSize: 22 }}>
                        {thresholdMin != null || thresholdMax != null
                          ? `${thresholdMin ?? '—'} … ${thresholdMax ?? '—'}`
                          : '—'}
                      </span>
                      {(thresholdMin != null || thresholdMax != null) &&
                      seriesChannel === 'temp_c' ? (
                        <span className={styles.statUnit}>°C</span>
                      ) : null}
                    </div>
                    <div className={styles.statNote}>
                      {capTemp
                        ? t('coldChain.capTempOk')
                        : t('coldChain.noCapTemp')}
                    </div>
                  </div>
                </div>

                {!capTemp ? (
                  <p className={styles.bannerWarn}>{t('coldChain.noCapTemp')}</p>
                ) : null}

                {loading && !channels.length ? (
                  <ul className={styles.skeletonList} aria-busy="true">
                    {Array.from({ length: 3 }, (_, i) => (
                      <li key={i} className={styles.skeletonListItem}>
                        <div className={styles.skeletonLine} style={{ width: '40%' }} />
                        <div className={styles.skeletonLine} style={{ width: '70%' }} />
                      </li>
                    ))}
                  </ul>
                ) : channels.length > 0 ? (
                  <div className={styles.ccProbeGrid}>
                    {channels.map((ch) => {
                      const tone = probeTone(ch, thresholds);
                      const val = fmtProbeValue(ch, t);
                      const toneClass =
                        tone === 'bad'
                          ? styles.ccProbeBad
                          : tone === 'warn'
                            ? styles.ccProbeWarn
                            : tone === 'ok'
                              ? styles.ccProbeOk
                              : styles.ccProbeMuted;
                      return (
                        <div key={ch.channel} className={`${styles.ccProbeCard} ${toneClass}`}>
                          <div className={styles.ccProbeTop}>
                            <span className={styles.ccProbeIcon}>
                              <Icon name={channelIcon(ch.channel)} size={16} />
                            </span>
                            <span className={styles.ccProbeName}>
                              {channelLabel(ch.channel, t)}
                            </span>
                            {ch.silent ? (
                              <Badge
                                color="var(--muted)"
                                background="var(--surface-2)"
                                dot
                              >
                                {t('coldChain.silent')}
                              </Badge>
                            ) : tone === 'bad' ? (
                              <Badge
                                color="var(--red)"
                                background="var(--red-subtle)"
                                dot
                              >
                                {t('coldChain.outOfRange')}
                              </Badge>
                            ) : tone === 'warn' ? (
                              <Badge
                                color="var(--amber)"
                                background="var(--amber-subtle)"
                                dot
                              >
                                {t('coldChain.doorOpen')}
                              </Badge>
                            ) : (
                              <Badge
                                color="var(--green)"
                                background="var(--green-subtle)"
                                dot
                              >
                                {t('coldChain.inRange')}
                              </Badge>
                            )}
                          </div>
                          <div className={styles.ccProbeValue}>
                            <span className={styles.ccProbePrimary}>{val.primary}</span>
                            {val.unit ? (
                              <span className={styles.ccProbeUnit}>{val.unit}</span>
                            ) : null}
                          </div>
                          <div className={styles.ccProbeMeta}>
                            {relativeAgo(ch.updatedAt, lang, t)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                <Panel
                  title={t('coldChain.seriesTitle')}
                  action={
                    <span className={styles.ccLegend}>
                      <span className={styles.ccLegendItem}>
                        <span
                          className={styles.ccLegendSwatch}
                          style={{ background: 'var(--amber)', opacity: 0.45 }}
                        />
                        {t('coldChain.legendDoor')}
                      </span>
                      <span className={styles.ccLegendItem}>
                        <span
                          className={styles.ccLegendSwatch}
                          style={{ background: 'var(--red)', opacity: 0.35 }}
                        />
                        {t('coldChain.legendExcursion')}
                      </span>
                      <span className={styles.ccLegendItem}>
                        <span
                          className={styles.ccLegendLine}
                          style={{ borderColor: 'var(--muted)' }}
                        />
                        {t('coldChain.legendThreshold')}
                      </span>
                    </span>
                  }
                >
                  {doorOpenCount > 0 ? (
                    <p className={styles.muted} style={{ marginBottom: 10 }}>
                      {t('coldChain.doorOpenCount', { count: doorOpenCount })}
                      {doorDuringCount > 0
                        ? ` · ${t('coldChain.doorCorrelated', { count: doorDuringCount })}`
                        : ''}
                    </p>
                  ) : null}
                  {seriesPoints.length > 1 && seriesFrom && seriesTo ? (
                    <div className={styles.ccChartWrap}>
                      <ColdChainSeriesChart
                        points={seriesPoints}
                        from={seriesFrom}
                        to={seriesTo}
                        doorIntervals={doorIntervals}
                        excursionWindows={excursionWindows}
                        thresholdMin={thresholdMin}
                        thresholdMax={thresholdMax}
                        height={200}
                      />
                      <div className={styles.ccChartAxis}>
                        <span>{formatDateTime(seriesFrom, lang)}</span>
                        <span>{formatDateTime(seriesTo, lang)}</span>
                      </div>
                    </div>
                  ) : (
                    <EmptyState
                      title={t('coldChain.noSeries')}
                      hint={t('coldChain.noSeriesHint')}
                      icon="activity"
                    />
                  )}
                </Panel>

                <h2 className={styles.sectionTitle} style={{ marginTop: 18 }}>
                  {t('coldChain.recentExcursions')}
                </h2>
                {!excursions.length ? (
                  <EmptyState
                    title={t('coldChain.noExcursions')}
                    hint={t('coldChain.noExcursionsHint')}
                    icon="shield-check"
                  />
                ) : (
                  <ExcursionTable
                    excursions={excursions}
                    lang={lang}
                    onAck={ack}
                    showDoor
                    channelLabel={(k) => channelLabel(k, t)}
                  />
                )}
              </>
            ) : (
              <>
                <div className={styles.statsGrid} style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  <div className={styles.statCard}>
                    <div className={styles.statLabel}>{t('coldChain.excursions')}</div>
                    <div className={styles.statValueRow}>
                      <span className={styles.statValue}>{excursions.length}</span>
                    </div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statLabel}>{t('coldChain.openExcursions')}</div>
                    <div className={styles.statValueRow}>
                      <span
                        className={styles.statValue}
                        style={openCount > 0 ? { color: 'var(--red)' } : undefined}
                      >
                        {openCount}
                      </span>
                    </div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statLabel}>{t('coldChain.doorCorrelatedShort')}</div>
                    <div className={styles.statValueRow}>
                      <span className={styles.statValue}>{doorDuringCount}</span>
                    </div>
                  </div>
                </div>

                <h2 className={styles.sectionTitle}>{t('coldChain.timeline')}</h2>
                {loading && !excursions.length ? (
                  <ul className={styles.skeletonList} aria-busy="true">
                    {Array.from({ length: 4 }, (_, i) => (
                      <li key={i} className={styles.skeletonListItem}>
                        <div className={styles.skeletonLine} style={{ width: '55%' }} />
                        <div className={styles.skeletonLine} style={{ width: '75%' }} />
                      </li>
                    ))}
                  </ul>
                ) : !excursions.length ? (
                  <EmptyState
                    title={t('coldChain.noExcursions')}
                    hint={t('coldChain.noExcursionsHint')}
                    icon="shield-check"
                  />
                ) : (
                  <div className={styles.timelineWrap}>
                    <div className={styles.timelineRail} aria-hidden />
                    {excursions.map((e) => {
                      const st = excursionStatusMeta(e.status, t);
                      const canAck = e.status === 'open' || e.status === 'closed';
                      return (
                        <div key={e.id} className={styles.ccTimelineCard}>
                          <span
                            className={styles.ccTimelineDot}
                            style={{ background: st.color }}
                            aria-hidden
                          />
                          <div className={styles.ccTimelineBody}>
                            <div className={styles.ccTimelineTop}>
                              <strong>{channelLabel(e.channelKey, t)}</strong>
                              <StatusPill
                                label={st.label}
                                color={st.color}
                                background={st.bg}
                              />
                              {e.doorOpenDuring ? (
                                <Badge
                                  color="var(--amber)"
                                  background="var(--amber-subtle)"
                                  dot
                                >
                                  {t('coldChain.doorDuring')}
                                </Badge>
                              ) : null}
                            </div>
                            <div className={styles.muted}>
                              {formatDateTime(e.startedAt, lang)}
                              {e.endedAt
                                ? ` → ${formatDateTime(e.endedAt, lang)}`
                                : ` → ${t('coldChain.ongoing')}`}
                            </div>
                            <div className={styles.ccObserved}>
                              <span className={styles.ccObservedLabel}>
                                {t('coldChain.observed')}
                              </span>
                              <span className={styles.ccObservedValue}>
                                {e.minObserved ?? '—'} … {e.maxObserved ?? '—'}
                              </span>
                              {e.thresholdMin != null || e.thresholdMax != null ? (
                                <span className={styles.muted}>
                                  ({t('coldChain.setpoint')}: {e.thresholdMin ?? '—'} …{' '}
                                  {e.thresholdMax ?? '—'})
                                </span>
                              ) : null}
                            </div>
                          </div>
                          {canAck ? (
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() => void ack(e.id)}
                            >
                              {t('coldChain.ack')}
                            </Button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ExcursionTable({
  excursions,
  lang,
  onAck,
  showDoor,
  channelLabel,
}: {
  excursions: Excursion[];
  lang: string;
  onAck: (id: string) => void | Promise<void>;
  showDoor?: boolean;
  channelLabel: (key: string) => string;
}) {
  const { t } = useTranslation();
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>{t('coldChain.channel')}</th>
            <th>{t('coldChain.status')}</th>
            <th>{t('coldChain.started')}</th>
            <th>{t('coldChain.observed')}</th>
            {showDoor ? <th>{t('coldChain.door')}</th> : null}
            <th />
          </tr>
        </thead>
        <tbody>
          {excursions.map((e) => {
            const st = excursionStatusMeta(e.status, t);
            return (
              <tr key={e.id}>
                <td>
                  <strong>{channelLabel(e.channelKey)}</strong>
                </td>
                <td>
                  <StatusPill label={st.label} color={st.color} background={st.bg} />
                </td>
                <td className={styles.muted}>{formatDateTime(e.startedAt, lang)}</td>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {e.minObserved ?? '—'} … {e.maxObserved ?? '—'}
                </td>
                {showDoor ? (
                  <td>
                    {e.doorOpenDuring ? (
                      <Badge
                        color="var(--amber)"
                        background="var(--amber-subtle)"
                        dot
                      >
                        {t('coldChain.doorYes')}
                      </Badge>
                    ) : (
                      t('common.emDash', { defaultValue: '—' })
                    )}
                  </td>
                ) : null}
                <td>
                  {e.status === 'open' || e.status === 'closed' ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => void onAck(e.id)}
                    >
                      {t('coldChain.ack')}
                    </Button>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
