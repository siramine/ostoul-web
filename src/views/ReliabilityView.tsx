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
}: ReliabilityViewProps) {
  if (planRequired) {
    return (
      <div className={styles.page}>
        <div className={styles.pageHead}>
          <div>
            <h1 className={styles.pageTitle}>Fleet Reliability</h1>
            <p className={styles.pageSub}>Device and position health for your fleet</p>
          </div>
        </div>
        <EmptyState
          title="Professional plan required"
          hint="Fleet Reliability is included on Professional and Enterprise. Upgrade in Billing to see stale and offline vehicles."
        />
        {onOpenBilling ? (
          <div style={{ marginTop: 12 }}>
            <button type="button" className={styles.linkBtn} onClick={onOpenBilling}>
              Open Billing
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
          <h1 className={styles.pageTitle}>Fleet Reliability</h1>
          <p className={styles.pageSub}>
            Last GPS, device communication, and online / stale / offline presence
          </p>
        </div>
        <SegmentedControl
          aria-label="Presence filter"
          value={presenceFilter}
          onChange={onPresenceFilterChange}
          options={[
            { value: 'all', label: 'All' },
            { value: 'stale', label: 'Stale' },
            { value: 'offline', label: 'Offline' },
            { value: 'online', label: 'Online' },
          ]}
        />
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Total</div>
          <div className={styles.statValueRow}>
            <span className={styles.statValue}>{s.totalVehicles}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Online</div>
          <div className={styles.statValueRow}>
            <span className={styles.statValue}>{s.online}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Stale</div>
          <div className={styles.statValueRow}>
            <span className={styles.statValue}>{s.stale}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Offline</div>
          <div className={styles.statValueRow}>
            <span className={styles.statValue}>{s.offline}</span>
          </div>
        </div>
      </div>

      <p className={styles.muted} style={{ marginBottom: 12 }}>
        {s.withDevice} with device · {s.withoutDevice} without · {s.staleOrOffline} need attention
      </p>

      {loading ? (
        <p className={styles.muted}>Loading…</p>
      ) : rows.length === 0 ? (
        <EmptyState
          title={presenceFilter === 'all' ? 'No vehicles yet' : 'Nothing in this filter'}
          hint={
            presenceFilter === 'all'
              ? 'Add vehicles and assign devices to start monitoring health.'
              : 'Try another presence filter.'
          }
        />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Vehicle</th>
                <th>Presence</th>
                <th>Status</th>
                <th>Device</th>
                <th>Last position</th>
                <th>Last message</th>
                <th>Ignition</th>
                <th>Power / battery</th>
                <th>GSM / sats</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const pm = presenceMeta(r.presence);
                const sm = statusMeta(r.status);
                const dm = r.deviceState ? deviceMeta(r.deviceState) : null;
                return (
                  <tr key={r.vehicleId}>
                    <td>
                      {onOpenVehicle ? (
                        <button
                          type="button"
                          className={styles.linkBtn}
                          onClick={() => onOpenVehicle(r.vehicleId)}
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
                        {dm ? dm[0] : 'Unassigned'}
                        {r.firmware ? ` · ${r.firmware}` : ''}
                      </div>
                    </td>
                    <td className={styles.muted}>{fmtTime(r.lastPositionAt)}</td>
                    <td className={styles.muted}>{fmtTime(r.lastMessageAt)}</td>
                    <td>{fmtOptBool(r.ignition)}</td>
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
    </div>
  );
}
