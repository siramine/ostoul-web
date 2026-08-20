import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconName } from '../lib/icons';
import { Icon } from '../lib/icons';
import { api } from '../lib/api/client';
import {
  DataTable,
  type DataTableColumn,
  type DataTableRow,
} from '../components/ui/DataTable';
import { IconButton } from '../components/ui/IconButton';
import type { ActionMenuItem } from '../components/ui/ActionMenu';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import { Panel } from '../components/ui/Panel';
import { LocationMap } from './LocationMap';
import styles from './views.module.css';

export interface EntityMetric {
  label: string;
  value: string | number;
  unit: string;
  icon: IconName;
}

export interface EntityDetailRow {
  key: string;
  value: string;
  /** When set, value renders as a clickable link. */
  onClick?: () => void;
}

export interface EntityRelatedCard {
  title: string;
  rows: EntityDetailRow[];
}

export interface EntityTab {
  id: string;
  label: string;
}

export interface EntityAction {
  id: string;
  label: string;
  primary?: boolean;
  icon?: IconName;
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
  onClick: () => void;
}

export interface EntityMapMarker {
  lat: number;
  lng: number;
  color: string;
}

export interface EntityDetailViewProps {
  entityKind: 'vehicle' | 'driver' | 'device' | 'asset';
  title: string;
  subtitle: string;
  statusLabel: string;
  statusColor: string;
  statusBackground: string;
  backLabel: string;
  onBack: () => void;
  tabs: EntityTab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  actions: EntityAction[];
  metrics: EntityMetric[];
  details: EntityDetailRow[];
  related: EntityRelatedCard[];
  showMap?: boolean;
  address?: string;
  mapMarker?: EntityMapMarker | null;
  /** Authenticated photo path from API (e.g. /api/v1/files/...). */
  photoUrl?: string;
  recordTitle?: string;
  recordNotice?: ReactNode;
  recordColumns?: DataTableColumn[];
  recordRows?: DataTableRow[];
  recordEmpty?: ReactNode;
  moreActions?: ActionMenuItem[];
  onMore?: () => void;
}

const KIND_ICON: Record<EntityDetailViewProps['entityKind'], IconName> = {
  vehicle: 'truck',
  driver: 'users',
  device: 'cpu',
  asset: 'box',
};

export function EntityDetailView({
  entityKind,
  title,
  subtitle,
  statusLabel,
  statusColor,
  statusBackground,
  backLabel,
  onBack,
  tabs,
  activeTab,
  onTabChange,
  actions,
  metrics,
  details,
  related,
  showMap,
  address,
  mapMarker,
  photoUrl,
  recordTitle,
  recordNotice,
  recordColumns,
  recordRows,
  recordEmpty,
  moreActions,
  onMore,
}: EntityDetailViewProps) {
  const { t } = useTranslation();
  const isOverview = activeTab === 'overview';
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);

  useEffect(() => {
    let revoked: string | null = null;
    let cancelled = false;
    if (!photoUrl) {
      setPhotoSrc(null);
      return;
    }
    void api
      .fetchAuthenticatedBlob(photoUrl)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        revoked = url;
        setPhotoSrc(url);
      })
      .catch(() => {
        if (!cancelled) setPhotoSrc(null);
      });
    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [photoUrl]);

  return (
    <div className={styles.pageFull}>
      <div className={styles.detailShellHeader}>
        <div className={styles.detailHeroRow}>
          <div style={{ display: 'flex', gap: 13, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className={styles.backBtn} onClick={onBack}>
              <Icon name="chevron-left" size={15} />
              {backLabel}
            </button>
            {photoSrc ? (
              <img
                src={photoSrc}
                alt=""
                className={styles.entityPhoto}
              />
            ) : (
              <div className={styles.entityIcon}>
                <Icon name={KIND_ICON[entityKind]} size={20} />
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h1 className={styles.detailTitle}>{title}</h1>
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
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: statusColor,
                    }}
                  />
                  {statusLabel}
                </span>
              </div>
              <div className={styles.detailSub}>{subtitle}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {(() => {
              const rowActions: RowAction[] = actions.map((a) => ({
                id: a.id,
                label: a.label,
                icon: a.icon ?? (a.primary ? 'pencil' : 'settings'),
                tone: a.tone ?? (a.primary ? 'accent' : 'neutral'),
                primary: a.primary,
                onClick: a.onClick,
              }));
              const overflow: RowAction[] = (moreActions || []).map((m) => ({
                id: m.id,
                label: m.label,
                icon: m.icon ?? 'ellipsis',
                tone: m.danger ? 'danger' : 'neutral',
                disabled: m.disabled,
                onClick: m.onSelect,
              }));
              const combined = [...rowActions, ...overflow];
              if (combined.length > 0) {
                return <RowActions actions={combined} size="md" />;
              }
              if (onMore) {
                return (
                  <IconButton label={t('entity.moreActions')} onClick={onMore}>
                    <Icon name="ellipsis" size={16} />
                  </IconButton>
                );
              }
              return null;
            })()}
          </div>
        </div>
        <div className={styles.entityTabs} role="tablist">
          {tabs.map((t) => {
            const on = t.id === activeTab;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={on}
                className={[styles.entityTab, on ? styles.entityTabActive : undefined]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => onTabChange(t.id)}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.detailBody}>
        {isOverview ? (
          <div className={styles.detailGrid2}>
            <div className={styles.colStack}>
              <Panel title={t('entity.details')} noBodyPadding>
                <div className={styles.kvGrid}>
                  {details.map((d) => (
                    <div key={d.key} className={styles.kvRow}>
                      <span className={styles.kvKey}>{d.key}</span>
                      {d.onClick && d.value && d.value !== '—' ? (
                        <button
                          type="button"
                          className={styles.linkBtn}
                          onClick={d.onClick}
                        >
                          {d.value}
                        </button>
                      ) : (
                        <span className={styles.kvVal}>{d.value}</span>
                      )}
                    </div>
                  ))}
                </div>
              </Panel>
              {showMap ? (
                <Panel
                  noBodyPadding
                  header={
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        width: '100%',
                        padding: '12px 15px',
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <span className={styles.sectionTitle}>{t('entity.location')}</span>
                      {address ? (
                        <span
                          style={{
                            fontSize: '11.5px',
                            color: 'var(--text-2)',
                            textAlign: 'right',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            minWidth: 0,
                          }}
                        >
                          {address}
                        </span>
                      ) : null}
                    </div>
                  }
                >
                  {mapMarker &&
                  Number.isFinite(mapMarker.lat) &&
                  Number.isFinite(mapMarker.lng) ? (
                    <LocationMap
                      height={220}
                      className={styles.entityLocationMap}
                      points={[
                        {
                          id: 'vehicle',
                          lat: mapMarker.lat,
                          lng: mapMarker.lng,
                        },
                      ]}
                      selectedId="vehicle"
                      renderPoint={() => (
                        <span
                          className={styles.entityLocationDot}
                          style={{ background: mapMarker.color }}
                          aria-hidden
                        />
                      )}
                    />
                  ) : (
                    <div className={styles.entityLocationEmpty}>{t('entity.noPosition')}</div>
                  )}
                </Panel>
              ) : null}
            </div>
            <div className={styles.colStack}>
              <Panel title={t('entity.liveTelemetry')} noBodyPadding>
                <div className={styles.metricGrid2}>
                  {metrics.map((m) => (
                    <div key={m.label} className={styles.metricTile}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          color: 'var(--muted)',
                        }}
                      >
                        <Icon name={m.icon} size={13} />
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 600,
                            textTransform: 'uppercase',
                            letterSpacing: '0.03em',
                          }}
                        >
                          {m.label}
                        </span>
                      </div>
                      <div
                        style={{
                          marginTop: 5,
                          display: 'flex',
                          alignItems: 'baseline',
                          gap: 4,
                        }}
                      >
                        <span className={styles.serifNum} style={{ fontSize: 19 }}>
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
              {related.map((card) => (
                <Panel key={card.title} title={card.title} noBodyPadding>
                  <div className={styles.kvGrid} style={{ gap: '9px 18px', padding: '12px 16px' }}>
                    {card.rows.map((r) => (
                      <div key={r.key} className={styles.kvRow}>
                        <span className={styles.kvKey}>{r.key}</span>
                        {r.onClick && r.value && r.value !== '—' ? (
                          <button
                            type="button"
                            className={styles.linkBtn}
                            onClick={r.onClick}
                          >
                            {r.value}
                          </button>
                        ) : (
                          <span className={styles.kvVal}>{r.value}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </Panel>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            {recordNotice ?? null}
            <Panel title={recordTitle ?? t('entity.records')} noBodyPadding>
              <DataTable
                columns={recordColumns ?? []}
                rows={recordRows ?? []}
                emptyState={
                  recordEmpty ?? (
                    <div
                      style={{
                        padding: '44px 20px',
                        textAlign: 'center',
                        fontSize: 13,
                        color: 'var(--text-2)',
                      }}
                    >
                      {t('entity.nothingYet')}
                    </div>
                  )
                }
              />
            </Panel>
          </div>
        )}
      </div>
    </div>
  );
}
