import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StatusPill } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { deviceMeta, statusMeta } from '../lib/meta';
import styles from './views.module.css';

export type ReliabilityPresenceFilter = 'all' | 'online' | 'stale' | 'offline';

export interface ReliabilitySummary {
  totalVehicles: number;
  online: number;
  stale: number;
  offline: number;
  withDevice: number;
  withoutDevice: number;
  staleOrOffline: number;
}

export interface ReliabilityVehicleRow {
  vehicleId: string;
  plate: string;
  presence: string;
  motion: string;
  status: string;
  deviceId?: string;
  deviceState?: string;
  firmware?: string;
  lastMessageAt?: string;
  lastPositionAt?: string;
  lastOnlineAt?: string;
  ignition?: boolean | null;
  extPower?: boolean | null;
  batteryPct?: number | null;
  gsmSignal?: number | null;
  satellites?: number | null;
  gpsAccuracyM?: number | null;
  recommendations?: string[];
}

export interface ReliabilityTimelineEvent {
  id: string;
  at?: string;
  kind?: string;
  message?: string;
}

export interface ReliabilityViewProps {
  summary: ReliabilitySummary | null;
  rows: ReliabilityVehicleRow[];
  loading?: boolean;
  planRequired?: boolean;
  presenceFilter: ReliabilityPresenceFilter;
  onPresenceFilterChange: (value: ReliabilityPresenceFilter) => void;
  onOpenVehicle?: (vehicleId: string) => void;
  onOpenBilling?: () => void;
  onSelectVehicle?: (vehicleId: string) => void;
  selectedVehicleId?: string | null;
  timelineEvents?: ReliabilityTimelineEvent[];
  timelineLoading?: boolean;
}

function fmtTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString();
}

function fmtOptBool(v: boolean | null | undefined): string {
  if (v === true) return 'On';
  if (v === false) return 'Off';
  return '—';
}

function fmtOptNum(v: number | null | undefined, suffix = ''): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return `${v}${suffix}`;
}

function presenceMeta(p: string) {
  if (p === 'online') {
    return { label: 'Online', color: 'var(--green)', bg: 'var(--green-subtle)' };
  }
  if (p === 'stale') {
    return { label: 'Stale', color: 'var(--amber)', bg: 'var(--amber-subtle)' };
  }
  return { label: 'Offline', color: 'var(--muted)', bg: 'var(--surface-2)' };
}

export function ReliabilityView({
  summary,
  rows,
  loading,
  planRequired,
  presenceFilter,
  onPresenceFilterChange,
  onOpenVehicle,
  onOpenBilling,
  onSelectVehicle,
  selectedVehicleId,
  timelineEvents = [],
  timelineLoading,
}: ReliabilityViewProps) {
  const { t } = useTranslation();
  const [localSelected, setLocalSelected] = useState<string | null>(null);
  const selected = selectedVehicleId ?? localSelected;

  if (planRequired) {
    return (
      <div className={styles.page}>
        <div className={styles.pageHead}>
          <div>
            <h1 className={styles.pageTitle}>{t('reliability.title')}</h1>
            <p className={styles.pageSub}>{t('reliability.subtitle')}</p>
          </div>
        </div>
        <EmptyState title={t('reliability.planRequired')} hint={t('reliability.planHint')} />
        {onOpenBilling ? (
          <div style={{ marginTop: 12 }}>
            <button type="button" className={styles.linkBtn} onClick={onOpenBilling}>
              {t('reliability.openBilling')}
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  const s = summary || {
    totalVehicles: 0,
    online: 0,
    stale: 0,
    offline: 0,
    withDevice: 0,
    withoutDevice: 0,
    staleOrOffline: 0,
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{t('reliability.title')}</h1>
          <p className={styles.pageSub}>{t('reliability.subtitle')}</p>
        </div>
        <SegmentedControl
          aria-label={t('reliability.filter')}
          value={presenceFilter}
          onChange={onPresenceFilterChange}
          options={[
            { value: 'all', label: t('reliability.all') },
            { value: 'stale', label: t('reliability.stale') },
            { value: 'offline', label: t('reliability.offline') },
            { value: 'online', label: t('reliability.online') },
          ]}
        />
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>{t('reliability.total')}</div>
          <div className={styles.statValueRow}>
            <span className={styles.statValue}>{s.totalVehicles}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>{t('reliability.online')}</div>
          <div className={styles.statValueRow}>
            <span className={styles.statValue}>{s.online}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>{t('reliability.stale')}</div>
          <div className={styles.statValueRow}>
            <span className={styles.statValue}>{s.stale}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>{t('reliability.offline')}</div>
          <div className={styles.statValueRow}>
            <span className={styles.statValue}>{s.offline}</span>
          </div>
        </div>
      </div>

      <p className={styles.muted} style={{ marginBottom: 12 }}>
        {t('reliability.summaryLine', {
          withDevice: s.withDevice,
          withoutDevice: s.withoutDevice,
          attention: s.staleOrOffline,
        })}
      </p>

      {loading ? (
        <p className={styles.muted}>{t('common.loading')}</p>
      ) : rows.length === 0 ? (
        <EmptyState
          title={
            presenceFilter === 'all' ? t('reliability.emptyAll') : t('reliability.emptyFilter')
          }
          hint={
            presenceFilter === 'all'
              ? t('reliability.emptyAllHint')
              : t('reliability.emptyFilterHint')
          }
        />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('reliability.vehicle')}</th>
                <th>{t('reliability.presence')}</th>
                <th>{t('reliability.status')}</th>
                <th>{t('reliability.device')}</th>
                <th>{t('reliability.recommendations')}</th>
                <th>{t('reliability.lastPosition')}</th>
                <th>{t('reliability.powerBattery')}</th>
                <th>{t('reliability.gsmSats')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const pm = presenceMeta(r.presence);
                const sm = statusMeta(r.status);
                const dm = r.deviceState ? deviceMeta(r.deviceState) : null;
                return (
                  <tr
                    key={r.vehicleId}
                    style={
                      selected === r.vehicleId
                        ? { background: 'var(--surface-2)' }
                        : undefined
                    }
                    onClick={() => {
                      setLocalSelected(r.vehicleId);
                      onSelectVehicle?.(r.vehicleId);
                    }}
                  >
                    <td>
                      {onOpenVehicle ? (
                        <button
                          type="button"
                          className={styles.linkBtn}
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenVehicle(r.vehicleId);
                          }}
                        >
                          {r.plate || r.vehicleId}
                        </button>
                      ) : (
                        r.plate || r.vehicleId
                      )}
                    </td>
                    <td>
                      <StatusPill label={pm.label} color={pm.color} background={pm.bg} />
                    </td>
                    <td>
                      <StatusPill label={sm.label} color={sm.color} background={sm.bg} />
                    </td>
                    <td>
                      <div>{r.deviceId || '—'}</div>
                      <div className={styles.muted}>
                        {dm ? dm[0] : t('reliability.unassigned')}
                        {r.firmware ? ` · ${r.firmware}` : ''}
                      </div>
                    </td>
                    <td className={styles.muted}>
                      {(r.recommendations || []).length === 0
                        ? '—'
                        : (r.recommendations || [])
                            .map((c) => t(`reliability.rec.${c}`, { defaultValue: c }))
                            .join(' · ')}
                    </td>
                    <td className={styles.muted}>{fmtTime(r.lastPositionAt)}</td>
                    <td className={styles.muted}>
                      {fmtOptBool(r.extPower)} / {fmtOptNum(r.batteryPct, '%')}
                    </td>
                    <td className={styles.muted}>
                      {fmtOptNum(r.gsmSignal)} / {fmtOptNum(r.satellites)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selected ? (
        <section className={styles.panel} style={{ marginTop: 20 }}>
          <h2 className={styles.panelTitle}>{t('reliability.timeline')}</h2>
          {timelineLoading ? (
            <p className={styles.muted}>{t('common.loading')}</p>
          ) : timelineEvents.length === 0 ? (
            <p className={styles.muted}>{t('reliability.timelineEmpty')}</p>
          ) : (
            <ul className={styles.timeline}>
              {timelineEvents.map((e) => (
                <li key={e.id}>
                  <span className={styles.muted}>{fmtTime(e.at)}</span>{' '}
                  {e.kind || e.message || e.id}
                  {e.message && e.kind ? ` — ${e.message}` : ''}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
