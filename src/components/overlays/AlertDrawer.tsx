import { useTranslation } from 'react-i18next';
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
  onCreateCoaching?: () => void;
  creatingCoaching?: boolean;
  canCreateCoaching?: boolean;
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
  onCreateCoaching,
  creatingCoaching,
  canCreateCoaching,
  note = '',
  onNoteChange,
}: AlertDrawerProps) {
  const { t } = useTranslation();

  if (!alert) return null;

  const sev = sevMeta(alert.sev);
  const st = alertStatusMeta(alert.status);
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  const assigned =
    alert.assigned ?? t('alertDrawer.unassigned', { defaultValue: 'Unassigned' });

  return (
    <div
      className={[styles.drawerBackdrop, styles.alertBackdrop].join(' ')}
      onClick={onClose}
      role="presentation"
    >
      <aside
        className={[styles.drawer, styles.drawerWide].join(' ')}
        onClick={stop}
        aria-label={t('alertDrawer.title', { defaultValue: 'Alert details' })}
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
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label={t('common.close', { defaultValue: 'Close' })}
          >
            <Icon name="x" size={17} />
          </button>
        </div>
        <div className={styles.drawerStatusRow}>
          <StatusPill label={st[0]} color={st[1]} background={st[2]} />
          <span style={{ fontSize: '11.5px', color: 'var(--muted)' }}>
            {t('alertDrawer.triggered', {
              defaultValue: 'Triggered {{time}}',
              time: alert.time,
            })}
          </span>
        </div>
        <dl className={styles.detailGrid}>
          <dt className={styles.detailKey}>
            {t('alertDrawer.vehicle', { defaultValue: 'Vehicle' })}
          </dt>
          <dd className={styles.detailValStrong}>
            {onOpenVehicle && alert.plate && alert.plate !== '—' ? (
              <button type="button" className={styles.linkBtn} onClick={onOpenVehicle}>
                {alert.plate}
              </button>
            ) : (
              alert.plate
            )}
          </dd>
          <dt className={styles.detailKey}>{t('alertDrawer.driver', { defaultValue: 'Driver' })}</dt>
          <dd className={styles.detailVal}>{alert.driver}</dd>
          {alert.customerId ? (
            <>
              <dt className={styles.detailKey}>
                {t('alertDrawer.customer', { defaultValue: 'Rental customer' })}
              </dt>
              <dd className={styles.detailVal}>{alert.customerId}</dd>
            </>
          ) : null}
          {alert.rentalAgreementId ? (
            <>
              <dt className={styles.detailKey}>
                {t('alertDrawer.agreement', { defaultValue: 'Rental agreement' })}
              </dt>
              <dd className={styles.detailVal}>{alert.rentalAgreementId}</dd>
            </>
          ) : null}
          <dt className={styles.detailKey}>
            {t('alertDrawer.location', { defaultValue: 'Location' })}
          </dt>
          <dd className={styles.detailVal}>
            {alert.city} · {alert.location}
          </dd>
          <dt className={styles.detailKey}>
            {t('alertDrawer.assigned', { defaultValue: 'Assigned' })}
          </dt>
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
            {t('alertDrawer.activity', { defaultValue: 'Activity' })}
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
              {t('alertDrawer.addNote', { defaultValue: 'Add note' })}
            </div>
            <textarea
              className={styles.noteArea}
              placeholder={t('alertDrawer.notePlaceholder', {
                defaultValue: 'Write an internal note…',
              })}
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
            {t('alertDrawer.acknowledge', { defaultValue: 'Acknowledge' })}
          </button>
          <button
            type="button"
            className={[styles.drawerFooterBtn, styles.drawerSecondary].join(' ')}
            style={{ flex: 'none', padding: '0 14px' }}
            onClick={onResolve}
          >
            {t('alertDrawer.resolve', { defaultValue: 'Resolve' })}
          </button>
          <button
            type="button"
            className={[styles.drawerFooterBtn, styles.drawerSecondary].join(' ')}
            style={{ flex: 'none', padding: '0 14px' }}
            onClick={onAssign}
          >
            {t('alertDrawer.assignMe', { defaultValue: 'Assign me' })}
          </button>
          {canCreateCoaching && onCreateCoaching ? (
            <button
              type="button"
              className={[styles.drawerFooterBtn, styles.drawerSecondary].join(' ')}
              style={{ flex: 'none', padding: '0 14px' }}
              onClick={onCreateCoaching}
              disabled={creatingCoaching}
            >
              <Icon name="shield-alert" size={15} />
              {creatingCoaching
                ? t('alertDrawer.creatingCoaching', { defaultValue: 'Creating…' })
                : t('alertDrawer.createCoaching', { defaultValue: 'Create coaching' })}
            </button>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
