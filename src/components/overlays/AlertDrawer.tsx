import type { Alert } from '../../data/types';
import { Icon } from '../../lib/icons';
import { alertStatusMeta, sevMeta } from '../../lib/meta';
import { StatusPill } from '../ui/Badge';
import styles from './overlays.module.css';

export interface AlertTimelineEntry {
  label: string;
  sub: string;
  time: string;
}

export interface AlertDrawerProps {
  alert: Alert | null;
  timeline: AlertTimelineEntry[];
  onClose: () => void;
  onAcknowledge?: () => void;
  onResolve?: () => void;
  onAssign?: () => void;
  onOpenVehicle?: () => void;
  note?: string;
  onNoteChange?: (value: string) => void;
}

export function AlertDrawer({
  alert,
  timeline,
  onClose,
  onAcknowledge,
  onResolve,
  onAssign,
  onOpenVehicle,
  note = '',
  onNoteChange,
}: AlertDrawerProps) {
  if (!alert) return null;

  const sev = sevMeta(alert.sev);
  const st = alertStatusMeta(alert.status);
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  const assigned = alert.assigned ?? 'Unassigned';

  return (
    <div
      className={[styles.drawerBackdrop, styles.alertBackdrop].join(' ')}
      onClick={onClose}
      role="presentation"
    >
      <aside
        className={[styles.drawer, styles.drawerWide].join(' ')}
        onClick={stop}
        aria-label="Alert details"
      >
        <div className={styles.drawerHeader}>
          <span
            className={styles.alertSevBox}
            style={{ color: sev.color, background: sev.bg }}
          >
            <Icon name={sev.icon} size={17} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className={styles.alertTitle}>{alert.type}</div>
            <div style={{ fontSize: '12px', color: 'var(--muted)', fontVariantNumeric: 'tabular-nums' }}>
              {alert.id} · {sev.label}
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <Icon name="x" size={17} />
          </button>
        </div>
        <div className={styles.drawerStatusRow}>
          <StatusPill label={st[0]} color={st[1]} background={st[2]} />
          <span style={{ fontSize: '11.5px', color: 'var(--muted)' }}>Triggered {alert.time}</span>
        </div>
        <dl className={styles.detailGrid}>
          <dt className={styles.detailKey}>Vehicle</dt>
          <dd className={styles.detailValStrong}>
            {onOpenVehicle && alert.plate && alert.plate !== '—' ? (
              <button type="button" className={styles.linkBtn} onClick={onOpenVehicle}>
                {alert.plate}
              </button>
            ) : (
              alert.plate
            )}
          </dd>
          <dt className={styles.detailKey}>Driver</dt>
          <dd className={styles.detailVal}>{alert.driver}</dd>
          <dt className={styles.detailKey}>Location</dt>
          <dd className={styles.detailVal}>
            {alert.city} · {alert.location}
          </dd>
          <dt className={styles.detailKey}>Assigned</dt>
          <dd className={styles.detailVal}>{assigned}</dd>
        </dl>
        <div className={styles.drawerScroll}>
          <div
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              color: 'var(--muted)',
              marginBottom: 12,
            }}
          >
            Activity
          </div>
          <div className={styles.timeline}>
            <div className={styles.timelineLine} aria-hidden />
            {timeline.map((e, i) => (
              <div key={`${e.label}-${i}`} className={styles.timelineItem}>
                <span className={styles.timelineDot} aria-hidden />
                <div style={{ fontSize: '12.5px', fontWeight: 600 }}>{e.label}</div>
                <div style={{ fontSize: '11.5px', color: 'var(--muted)' }}>
                  {e.sub} · {e.time}
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 6 }}>
            <div
              style={{
                fontSize: '10.5px',
                fontWeight: 600,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                color: 'var(--muted)',
                marginBottom: 7,
              }}
            >
              Add note
            </div>
            <textarea
              className={styles.noteArea}
              placeholder="Write an internal note…"
              value={note}
              onChange={(e) => onNoteChange?.(e.target.value)}
            />
          </div>
        </div>
        <div className={styles.drawerFooter}>
          <button
            type="button"
            className={[styles.drawerFooterBtn, styles.drawerPrimary].join(' ')}
            onClick={onAcknowledge}
          >
            <Icon name="check" size={15} />
            Acknowledge
          </button>
          <button
            type="button"
            className={[styles.drawerFooterBtn, styles.drawerSecondary].join(' ')}
            style={{ flex: 'none', padding: '0 14px' }}
            onClick={onResolve}
          >
            Resolve
          </button>
          <button
            type="button"
            className={[styles.drawerFooterBtn, styles.drawerSecondary].join(' ')}
            style={{ flex: 'none', padding: '0 14px' }}
            onClick={onAssign}
          >
            Assign me
          </button>
        </div>
      </aside>
    </div>
  );
}
