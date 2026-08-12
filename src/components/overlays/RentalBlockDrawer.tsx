import { useTranslation } from 'react-i18next';
import type { RentalVehicleBlock } from '../../data/domains';
import type { Vehicle } from '../../data/types';
import { formatDateTime } from '../../i18n/format';
import { vehicleDisplayName } from '../../lib/vehicles';
import { Icon } from '../../lib/icons';
import styles from './overlays.module.css';

const KIND_META: Record<string, [string, string, string]> = {
  reserved: ['Reserved', 'var(--blue)', 'var(--blue-subtle)'],
  out: ['Out', 'var(--green)', 'var(--green-subtle)'],
  maintenance: ['Maintenance', 'var(--amber)', 'var(--amber-subtle)'],
  blocked: ['Blocked', 'var(--violet)', 'var(--violet-subtle)'],
};

export interface RentalBlockDrawerProps {
  block: RentalVehicleBlock | null;
  vehicle?: Vehicle | null;
  onClose: () => void;
  onOpenVehicle?: () => void;
  onOpenAgreement?: () => void;
}

export function RentalBlockDrawer({
  block,
  vehicle,
  onClose,
  onOpenVehicle,
  onOpenAgreement,
}: RentalBlockDrawerProps) {
  const { t, i18n } = useTranslation();
  if (!block) return null;

  const stop = (e: React.MouseEvent) => e.stopPropagation();
  const kind = KIND_META[block.kind] || KIND_META.blocked;
  const kindLabel = t(`calendar.kind.${block.kind}`, {
    defaultValue: kind[0],
  });
  const vehicleLabel = vehicle
    ? vehicleDisplayName(vehicle)
    : block.vehicleId;
  const lang = i18n.language || 'en';

  return (
    <div
      className={[styles.drawerBackdrop, styles.alertBackdrop].join(' ')}
      onClick={onClose}
      role="presentation"
    >
      <aside
        className={[styles.drawer, styles.drawerWide].join(' ')}
        onClick={stop}
        aria-label={t('rentalBlockDrawer.title', {
          defaultValue: 'Availability block',
        })}
      >
        <div className={styles.drawerHeader}>
          <span
            className={styles.alertSevBox}
            style={{ color: kind[1], background: kind[2] }}
          >
            <Icon name="calendar" size={17} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className={styles.alertTitle}>{vehicleLabel}</div>
            <div
              style={{
                fontSize: '12px',
                color: 'var(--muted)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {kindLabel} · {block.id}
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
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              height: 22,
              padding: '0 8px',
              borderRadius: 6,
              fontSize: 11.5,
              fontWeight: 600,
              color: kind[1],
              background: kind[2],
            }}
          >
            {kindLabel}
          </span>
        </div>

        <dl className={styles.detailGrid}>
          <dt className={styles.detailKey}>
            {t('rentalBlockDrawer.vehicle', { defaultValue: 'Vehicle' })}
          </dt>
          <dd className={styles.detailValStrong}>
            {onOpenVehicle && vehicle ? (
              <button
                type="button"
                className={styles.linkBtn}
                onClick={onOpenVehicle}
              >
                {vehicleLabel}
              </button>
            ) : (
              vehicleLabel
            )}
          </dd>

          <dt className={styles.detailKey}>
            {t('rentalBlockDrawer.kind', { defaultValue: 'Kind' })}
          </dt>
          <dd className={styles.detailVal}>{kindLabel}</dd>

          <dt className={styles.detailKey}>
            {t('rentalBlockDrawer.from', { defaultValue: 'From' })}
          </dt>
          <dd className={styles.detailVal}>
            {formatDateTime(block.startAt, lang)}
          </dd>

          <dt className={styles.detailKey}>
            {t('rentalBlockDrawer.to', { defaultValue: 'To' })}
          </dt>
          <dd className={styles.detailVal}>
            {formatDateTime(block.endAt, lang)}
          </dd>

          {block.agreementId ? (
            <>
              <dt className={styles.detailKey}>
                {t('rentalBlockDrawer.agreement', {
                  defaultValue: 'Agreement',
                })}
              </dt>
              <dd className={styles.detailValStrong}>
                {onOpenAgreement ? (
                  <button
                    type="button"
                    className={styles.linkBtn}
                    onClick={onOpenAgreement}
                  >
                    {block.agreementId}
                  </button>
                ) : (
                  block.agreementId
                )}
              </dd>
            </>
          ) : null}

          {block.notes ? (
            <>
              <dt className={styles.detailKey}>
                {t('rentalBlockDrawer.notes', { defaultValue: 'Notes' })}
              </dt>
              <dd className={styles.detailVal}>{block.notes}</dd>
            </>
          ) : null}
        </dl>

        <div className={styles.drawerFooter}>
          {onOpenVehicle && vehicle ? (
            <button
              type="button"
              className={styles.drawerFooterBtn}
              onClick={onOpenVehicle}
            >
              <Icon name="truck" size={15} />
              {t('rentalBlockDrawer.openVehicle', {
                defaultValue: 'Open vehicle',
              })}
            </button>
          ) : null}
          {onOpenAgreement && block.agreementId ? (
            <button
              type="button"
              className={[styles.drawerFooterBtn, styles.drawerPrimary].join(
                ' ',
              )}
              onClick={onOpenAgreement}
            >
              <Icon name="file-text" size={15} />
              {t('rentalBlockDrawer.openAgreement', {
                defaultValue: 'Open agreement',
              })}
            </button>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
