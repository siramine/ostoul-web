import { Button } from '../components/ui/Button';
import styles from './views.module.css';

export interface FuelLogRow {
  id: string;
  vehicleId: string;
  vehiclePlate?: string;
  jobId?: string;
  liters: number;
  costMad: number;
  odometer: number;
  notes?: string;
  loggedBy?: string;
  loggedAt: string;
  varianceTip?: string;
}

export interface FuelAnalyticsSummary {
  liters?: number;
  costMad?: number;
  distanceKm?: number;
  litersPer100Km?: number;
  costPerKm?: number;
  dataQuality?: string;
}

export interface FuelLogsViewProps {
  rows: FuelLogRow[];
  loading?: boolean;
  query: string;
  onQueryChange: (v: string) => void;
  onCreate?: () => void;
  allowWrite?: boolean;
  onOpenJob?: (jobId: string) => void;
  onOpenVehicle?: (vehicleId: string) => void;
  analytics?: FuelAnalyticsSummary | null;
}

export function FuelLogsView({
  rows,
  loading,
  query,
  onQueryChange,
  onCreate,
  allowWrite,
  onOpenJob,
  onOpenVehicle,
  analytics,
}: FuelLogsViewProps) {
  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>Fuel logs</h1>
          <p className={styles.pageSub}>Refills, cost, and odometer capture across the fleet</p>
        </div>
        <div className={styles.pageActions}>
          {allowWrite && onCreate ? (
            <Button variant="primary" onClick={onCreate}>
              Log fuel
            </Button>
          ) : null}
        </div>
      </div>

      {analytics ? (
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>L/100 km</div>
            <div className={styles.statValueRow}>
              <span className={styles.statValue}>
                {typeof analytics.litersPer100Km === 'number'
                  ? analytics.litersPer100Km.toFixed(1)
                  : '—'}
              </span>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>MAD / km</div>
            <div className={styles.statValueRow}>
              <span className={styles.statValue}>
                {typeof analytics.costPerKm === 'number' ? analytics.costPerKm.toFixed(2) : '—'}
              </span>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Liters</div>
            <div className={styles.statValueRow}>
              <span className={styles.statValue}>
                {typeof analytics.liters === 'number' ? analytics.liters.toFixed(0) : '—'}
              </span>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Distance</div>
            <div className={styles.statValueRow}>
              <span className={styles.statValue}>
                {typeof analytics.distanceKm === 'number'
                  ? `${analytics.distanceKm.toFixed(0)} km`
                  : '—'}
              </span>
            </div>
          </div>
        </div>
      ) : null}
      {analytics?.dataQuality ? <p className={styles.muted}>{analytics.dataQuality}</p> : null}

      <div className={styles.toolbar}>
        <input
          className={styles.search}
          placeholder="Search plate, job, notes…"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
      </div>

      {loading ? (
        <p className={styles.muted}>Loading fuel logs…</p>
      ) : rows.length === 0 ? (
        <p className={styles.muted}>No fuel logs yet.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>When</th>
                <th>Vehicle</th>
                <th>Liters</th>
                <th>Cost</th>
                <th>Odometer</th>
                <th>Job</th>
                <th>Notes</th>
                <th>Variance</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.loggedAt ? new Date(r.loggedAt).toLocaleString() : '—'}
                  </td>
                  <td>
                    {onOpenVehicle ? (
                      <button
                        type="button"
                        className={styles.linkBtn}
                        onClick={() => onOpenVehicle(r.vehicleId)}
                      >
                        {r.vehiclePlate || r.vehicleId || '—'}
                      </button>
                    ) : (
                      r.vehiclePlate || r.vehicleId || '—'
                    )}
                  </td>
                  <td>{Number.isFinite(r.liters) ? r.liters.toFixed(1) : '—'}</td>
                  <td>
                    {Number.isFinite(r.costMad) && r.costMad > 0
                      ? `${r.costMad.toFixed(0)} MAD`
                      : '—'}
                  </td>
                  <td>
                    {Number.isFinite(r.odometer) && r.odometer > 0
                      ? r.odometer.toLocaleString()
                      : '—'}
                  </td>
                  <td>
                    {r.jobId && onOpenJob ? (
                      <button
                        type="button"
                        className={styles.linkBtn}
                        onClick={() => onOpenJob(r.jobId!)}
                      >
                        {r.jobId}
                      </button>
                    ) : (
                      r.jobId || '—'
                    )}
                  </td>
                  <td>{r.notes || '—'}</td>
                  <td className={styles.muted}>{r.varianceTip || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
