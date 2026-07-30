import type { CSSProperties, ReactNode } from 'react';
import type { IconName } from '../lib/icons';
import { Icon } from '../lib/icons';
import { Sparkline } from '../lib/charts';
import { Button } from '../components/ui/Button';
import { IconButton } from '../components/ui/IconButton';
import { ActionMenu, type ActionMenuItem } from '../components/ui/ActionMenu';
import { Panel } from '../components/ui/Panel';
import styles from './views.module.css';

export interface TripMetric {
  label: string;
  value: string | number;
  unit: string;
}

export interface TripEvent {
  time: string;
  label: string;
  icon: IconName;
  dotColor: string;
}

export interface TripMarker {
  left: string;
  top: string;
  label: string;
  shape: 'circle' | 'square';
  color: string;
}

export interface TripDetailViewProps {
  tripId: string;
  driver: string;
  plate: string;
  routeLabel: string;
  statusLabel: string;
  statusColor: string;
  statusBackground: string;
  routeOverlay?: ReactNode;
  markers: TripMarker[];
  carStyle?: CSSProperties;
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

export function TripDetailView({
  tripId,
  driver,
  plate,
  routeLabel,
  statusLabel,
  statusColor,
  statusBackground,
  routeOverlay,
  markers,
  carStyle,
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
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="secondary" onClick={onExport}>
            <Icon name="download" size={14} style={{ marginRight: 7, color: 'var(--text-2)' }} />
            Export
          </Button>
          {moreActions && moreActions.length > 0 ? (
            <ActionMenu
              label="More"
              trigger="icon"
              align="right"
              items={moreActions}
            />
          ) : onMore ? (
            <IconButton label="More" onClick={onMore}>
              <Icon name="ellipsis" size={16} />
            </IconButton>
          ) : null}
        </div>
      </div>

      <div className={styles.detailBody}>
        <div className={styles.detailGridTrip}>
          <div className={styles.colStack}>
            <Panel title="Route playback" noBodyPadding>
              <div className={styles.playback}>
                <div
                  className={styles.mapGrid}
                  style={{ backgroundSize: '34px 34px' }}
                  aria-hidden
                />
                {routeOverlay}
                {markers.map((m) => (
                  <span
                    key={m.label + m.left}
                    style={{
                      position: 'absolute',
                      left: m.left,
                      top: m.top,
                      transform: 'translate(-50%, -50%)',
                      width: 18,
                      height: 18,
                      borderRadius: m.shape === 'circle' ? '50%' : 5,
                      background: m.color,
                      color: '#fff',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 9,
                      fontWeight: 700,
                      boxShadow: '0 0 0 2px var(--surface), 0 1px 3px rgba(0,0,0,.3)',
                      zIndex: 2,
                    }}
                  >
                    {m.label}
                  </span>
                ))}
                {carStyle ? <span style={carStyle} aria-hidden /> : null}
              </div>
              <div className={styles.playbackBar} style={{ flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={styles.playBtn}
                  onClick={onTogglePlay}
                  aria-label={playing ? 'Pause' : 'Play'}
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
                  aria-label="Playback position"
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

            <Panel title="Event timeline">
              <div className={styles.timeline}>
                <div className={styles.timelineLine} aria-hidden />
                {events.map((e) => (
                  <div key={e.time + e.label} className={styles.timelineItem}>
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
                  </div>
                ))}
              </div>
            </Panel>
          </div>

          <div className={styles.colStack}>
            <Panel title="Trip metrics" noBodyPadding>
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
            <Panel title="Speed profile">
              <Sparkline data={speedSeries} color="var(--accent)" />
            </Panel>
            <Panel title="Fuel level">
              <Sparkline data={fuelSeries} color="var(--green)" fill />
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}
