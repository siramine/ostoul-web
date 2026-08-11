import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconName } from '../lib/icons';
import { Icon } from '../lib/icons';
import { Sparkline } from '../lib/charts';
import { Button } from '../components/ui/Button';
import { IconButton } from '../components/ui/IconButton';
import type { ActionMenuItem } from '../components/ui/ActionMenu';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import { Panel } from '../components/ui/Panel';
import { TripRouteMap, type TripRoutePoint } from './TripRouteMap';
import styles from './views.module.css';

export interface TripMetric {
  label: string;
  value: string | number;
  unit: string;
}

export interface TripEvent {
  id?: string;
  time: string;
  label: string;
  icon: IconName;
  dotColor: string;
  lat?: number;
  lng?: number;
  type?: string;
}

export interface TripEventMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  color: string;
  type?: string;
}

export interface TripDetailViewProps {
  tripId: string;
  driver: string;
  plate: string;
  routeLabel: string;
  statusLabel: string;
  statusColor: string;
  statusBackground: string;
  routePoints?: TripRoutePoint[];
  eventMarkers?: TripEventMarker[];
  metrics: TripMetric[];
  events: TripEvent[];
  speedSeries: number[];
  fuelSeries: number[];
  playProgress: number;
  playing: boolean;
  playSpeedLabel: string;
  playStart: string;
  playEnd: string;
  onBack: () => void;
  onExport?: () => void;
  onTogglePlay: () => void;
  onSeek: (value: number) => void;
  onCycleSpeed: () => void;
  moreActions?: ActionMenuItem[];
  onMore?: () => void;
}

const FLASH_MS = 1400;

function eventKey(e: TripEvent, index: number) {
  return e.id || `evt-${index}`;
}

export function TripDetailView({
  tripId,
  driver,
  plate,
  routeLabel,
  statusLabel,
  statusColor,
  statusBackground,
  routePoints = [],
  eventMarkers = [],
  metrics,
  events,
  speedSeries,
  fuelSeries,
  playProgress,
  playing,
  playSpeedLabel,
  playStart,
  playEnd,
  onBack,
  onExport,
  onTogglePlay,
  onSeek,
  onCycleSpeed,
  moreActions,
  onMore,
}: TripDetailViewProps) {
  const { t } = useTranslation();
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const flashEvent = (id: string | null, opts?: { scrollTimeline?: boolean }) => {
    if (!id) return;
    setActiveEventId(id);
    setFlashKey((k) => k + 1);
    if (opts?.scrollTimeline) {
      const el = itemRefs.current.get(id);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  useEffect(() => {
    if (!activeEventId) return;
    const t = window.setTimeout(() => setActiveEventId(null), FLASH_MS);
    return () => window.clearTimeout(t);
  }, [activeEventId, flashKey]);

  const startEventId = events.find((e) => e.type === 'trip_started')?.id ?? null;
  const endEventId = events.find((e) => e.type === 'trip_ended')?.id ?? null;

  return (
    <div className={styles.pageFull}>
      <div className={styles.detailShellHeaderFlat}>
        <button type="button" className={styles.backBtn} onClick={onBack}>
          <Icon name="chevron-left" size={15} />
          Trips
        </button>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className={styles.detailTitle}>{tripId}</h1>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                height: 22,
                padding: '0 9px',
                borderRadius: 6,
                fontSize: '11.5px',
                fontWeight: 600,
                color: statusColor,
                background: statusBackground,
              }}
            >
              <span
                style={{ width: 6, height: 6, borderRadius: '50%', background: statusColor }}
              />
              {statusLabel}
            </span>
          </div>
          <div className={styles.detailSub}>
            {driver} · {plate} · {routeLabel}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {(() => {
            const actions: RowAction[] = [];
            if (onExport) {
              actions.push({
                id: 'export',
                label: t('trips.export'),
                icon: 'download',
                tone: 'accent',
                onClick: onExport,
              });
            }
            for (const m of moreActions || []) {
              actions.push({
                id: m.id,
                label: m.label,
                icon: m.icon ?? 'ellipsis',
                tone: m.danger ? 'danger' : 'neutral',
                disabled: m.disabled,
                onClick: m.onSelect,
              });
            }
            if (actions.length > 1) {
              return <RowActions actions={actions} size="md" />;
            }
            return (
              <>
                {onExport ? (
                  <Button variant="secondary" onClick={onExport}>
                    <Icon name="download" size={14} style={{ marginRight: 7, color: 'var(--text-2)' }} />
                    {t('trips.export')}
                  </Button>
                ) : null}
                {onMore ? (
                  <IconButton label={t('trips.more')} onClick={onMore}>
                    <Icon name="ellipsis" size={16} />
                  </IconButton>
                ) : null}
              </>
            );
          })()}
        </div>
      </div>

      <div className={styles.detailBody}>
        <div className={styles.detailGridTrip}>
          <div className={styles.colStack}>
            <Panel title={t('trips.routePlayback')} noBodyPadding>
              <div className={styles.playback}>
                <TripRouteMap
                  points={routePoints}
                  playProgress={playProgress}
                  eventMarkers={eventMarkers}
                  activeEventId={activeEventId}
                  flashKey={flashKey}
                  startEventId={startEventId}
                  endEventId={endEventId}
                  onEventMarkerClick={(id) => flashEvent(id, { scrollTimeline: true })}
                />
              </div>
              <div className={styles.playbackBar} style={{ flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={styles.playBtn}
                  onClick={onTogglePlay}
                  aria-label={playing ? t('trips.pause') : t('trips.play')}
                >
                  <Icon name={playing ? 'pause' : 'play'} size={15} />
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={playProgress}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  style={{ flex: 1, minWidth: 120 }}
                  aria-label={t('trips.playbackPosition')}
                />
                <Button variant="secondary" onClick={onCycleSpeed}>
                  {playSpeedLabel}
                </Button>
                <span
                  style={{
                    fontSize: '11.5px',
                    color: 'var(--muted)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {playStart} — {playEnd}
                </span>
              </div>
            </Panel>

            <Panel title={t('trips.eventTimeline')}>
              <div className={styles.timeline}>
                <div className={styles.timelineLine} aria-hidden />
                {events.map((e, i) => {
                  const id = eventKey(e, i);
                  const hasMapTarget =
                    (Number.isFinite(e.lat) && Number.isFinite(e.lng)) ||
                    e.type === 'trip_started' ||
                    e.type === 'trip_ended';
                  const flashing = activeEventId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      ref={(el) => {
                        if (el) itemRefs.current.set(id, el);
                        else itemRefs.current.delete(id);
                      }}
                      className={`${styles.timelineItem} ${styles.timelineItemBtn}`}
                      onClick={() => {
                        if (!hasMapTarget) return;
                        flashEvent(id);
                      }}
                      disabled={!hasMapTarget}
                      aria-pressed={flashing}
                    >
                      {flashing ? (
                        <span key={flashKey} className={styles.timelineItemFlash} aria-hidden />
                      ) : null}
                      <span
                        className={styles.timelineDot}
                        style={{ background: e.dotColor }}
                        aria-hidden
                      />
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <Icon name={e.icon} size={13} style={{ color: 'var(--text-2)' }} />
                        <span style={{ fontSize: '12.5px', fontWeight: 600 }}>{e.label}</span>
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: 'var(--muted)',
                          fontVariantNumeric: 'tabular-nums',
                          marginLeft: 20,
                        }}
                      >
                        {e.time}
                      </div>
                    </button>
                  );
                })}
              </div>
            </Panel>
          </div>

          <div className={styles.colStack}>
            <Panel title={t('trips.metrics')} noBodyPadding>
              <div className={styles.metricGrid2}>
                {metrics.map((m) => (
                  <div key={m.label}>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{m.label}</div>
                    <div
                      style={{
                        marginTop: 3,
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: 4,
                      }}
                    >
                      <span className={styles.serifNum} style={{ fontSize: 20 }}>
                        {m.value}
                      </span>
                      {m.unit ? (
                        <span style={{ fontSize: 11, color: 'var(--muted)' }}>{m.unit}</span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
            <Panel title={t('trips.speedProfile')}>
              <Sparkline data={speedSeries} color="var(--accent)" />
            </Panel>
            <Panel title={t('trips.fuelLevel')}>
              <Sparkline data={fuelSeries} color="var(--green)" fill />
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}
