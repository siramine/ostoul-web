import { useTranslation } from 'react-i18next';
import type { OverviewAlert, Vehicle } from '../../data/types';
import type { IconName } from '../../lib/icons';
import { Icon } from '../../lib/icons';
import { statusMeta, sevMeta } from '../../lib/meta';
import styles from './overlays.module.css';

export interface VehicleDrawerMetric {
  label: string;
  value: string | number;
  unit: string;
  icon: IconName;
}

export interface VehicleDrawerProps {
  vehicle: Vehicle | null;
  metrics: VehicleDrawerMetric[];
  alerts: OverviewAlert[];
  onClose: () => void;
  onFollow?: () => void;
  onOpenDetail?: () => void;
}

export function VehicleDrawer({
  vehicle,
  metrics,
  alerts,
  onClose,
  onFollow,
  onOpenDetail,
}: VehicleDrawerProps) {
  const { t } = useTranslation();

  if (!vehicle) return null;

  const st = statusMeta(vehicle.status);
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <div className={styles.drawerBackdrop} onClick={onClose} role="presentation">
      <aside
        className={styles.drawer}
        onClick={stop}
        aria-label={t('vehicleDrawer.title', { defaultValue: 'Vehicle details' })}
      >
        <div className={styles.drawerHeader}>
          <div className={styles.drawerIconBox}>
            <Icon name="truck" size={22} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className={styles.drawerTitle}>{vehicle.plate}</div>
            <div className={styles.drawerSub}>
              {vehicle.model} · {vehicle.cls}
            </div>
            <div className={styles.drawerMeta}>{vehicle.group}</div>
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
              color: st.color,
              background: st.bg,
            }}
          >
            <Icon name={st.icon} size={13} />
            {st.label}
          </span>
          <span style={{ fontSize: '11.5px', color: 'var(--muted)' }}>
            {t('vehicleDrawer.updated', {
              defaultValue: 'Updated {{time}}',
              time: vehicle.updated,
            })}
          </span>
        </div>
        <div className={styles.metricsGrid}>
          {metrics.map((m) => (
            <div key={m.label} className={styles.metricCard}>
              <div className={styles.metricLabel}>
                <Icon name={m.icon} size={13} />
                <span>{m.label}</span>
              </div>
              <div className={styles.metricValue}>
                <span className={styles.metricNum}>{m.value}</span>
                {m.unit ? <span className={styles.metricUnit}>{m.unit}</span> : null}
              </div>
            </div>
          ))}
        </div>
        <div className={styles.drawerSection}>
          <div
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              color: 'var(--muted)',
            }}
          >
            {t('vehicleDrawer.currentLocation', { defaultValue: 'Current location' })}
          </div>
          <div style={{ fontSize: '13px', color: 'var(--text)', marginTop: 5 }}>{vehicle.addr}</div>
          <div
            style={{
              fontSize: '11.5px',
              color: 'var(--muted)',
              marginTop: 2,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {t('vehicleDrawer.device', {
              defaultValue: 'Device {{device}} · {{city}}',
              device: vehicle.device,
              city: vehicle.city,
            })}
          </div>
        </div>
        <div className={styles.drawerScroll}>
          <div
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              color: 'var(--muted)',
              marginBottom: 8,
            }}
          >
            {t('vehicleDrawer.recentAlerts', { defaultValue: 'Recent alerts' })}
          </div>
          {alerts.length === 0 ? (
            <div style={{ padding: '14px 0', fontSize: '12.5px', color: 'var(--muted)' }}>
              {t('vehicleDrawer.noAlerts', {
                defaultValue: 'No recent alerts for this vehicle.',
              })}
            </div>
          ) : (
            alerts.map((a, i) => {
              const sm = sevMeta(a.sev);
              return (
                <div key={`${a.type}-${i}`} className={styles.alertRow}>
                  <span
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 7,
                      display: 'grid',
                      placeItems: 'center',
                      color: sm.color,
                      background: sm.bg,
                      flex: 'none',
                    }}
                  >
                    <Icon name={sm.icon} size={12} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '12px', fontWeight: 600 }}>{a.type}</div>
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--muted)' }}>{a.ago}</span>
                </div>
              );
            })
          )}
        </div>
        <div className={styles.drawerFooter}>
          <button
            type="button"
            className={[styles.drawerFooterBtn, styles.drawerPrimary].join(' ')}
            onClick={onFollow}
          >
            <Icon name="pin" size={15} />
            {t('vehicleDrawer.follow', { defaultValue: 'Follow' })}
          </button>
          <button
            type="button"
            className={[styles.drawerFooterBtn, styles.drawerSecondary].join(' ')}
            onClick={onOpenDetail}
          >
            {t('vehicleDrawer.openDetail', { defaultValue: 'Open detail' })}
          </button>
        </div>
      </aside>
    </div>
  );
}
