import { Button } from '../components/ui/Button';
import styles from './views.module.css';

export type JobStatus =
  | 'draft'
  | 'unassigned'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'failed';

export interface JobRow {
  id: string;
  reference: string;
  customerName: string;
  priority: string;
  status: JobStatus | string;
  vehiclePlate?: string;
  driverName?: string;
  vehicleId?: string;
  driverId?: string;
  stopCount?: number;
  nextEta?: string;
}

export interface JobsViewProps {
  title?: string;
  rows: JobRow[];
  loading?: boolean;
  statusFilter: string;
  onStatusFilter: (v: string) => void;
  query: string;
  onQueryChange: (v: string) => void;
  onOpenJob: (id: string) => void;
  onCreate?: () => void;
  allowWrite?: boolean;
}

const STATUS_OPTS = [
  '',
  'draft',
  'unassigned',
  'assigned',
  'in_progress',
  'completed',
  'cancelled',
  'failed',
];

function statusColor(s: string): string {
  switch (s) {
    case 'in_progress':
      return 'var(--blue)';
    case 'assigned':
      return 'var(--violet)';
    case 'completed':
      return 'var(--green)';
    case 'failed':
    case 'cancelled':
      return 'var(--red)';
    case 'unassigned':
      return 'var(--amber)';
    default:
      return 'var(--muted)';
  }
}

export function JobsView({
  title = 'Jobs',
  rows,
  loading,
  statusFilter,
  onStatusFilter,
  query,
  onQueryChange,
  onOpenJob,
  onCreate,
  allowWrite,
}: JobsViewProps) {
  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{title}</h1>
          <p className={styles.pageSub}>Dispatch work for today and upcoming shifts</p>
        </div>
        <div className={styles.pageActions}>
          {allowWrite && onCreate ? (
            <Button variant="primary" onClick={onCreate}>
              New job
            </Button>
          ) : null}
        </div>
      </div>

      <div className={styles.toolbar}>
        <input
          className={styles.search}
          placeholder="Search reference, customer, plate…"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
        <select
          className={styles.select}
          value={statusFilter}
          onChange={(e) => onStatusFilter(e.target.value)}
        >
          {STATUS_OPTS.map((s) => (
            <option key={s || 'all'} value={s}>
              {s ? s.replace('_', ' ') : 'All statuses'}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className={styles.muted}>Loading jobs…</p>
      ) : rows.length === 0 ? (
        <p className={styles.muted}>No jobs match this filter.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Reference</th>
                <th>Customer</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Vehicle</th>
                <th>Driver</th>
                <th>Stops</th>
                <th>ETA</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((j) => (
                <tr key={j.id} className={styles.clickRow} onClick={() => onOpenJob(j.id)}>
                  <td>
                    <strong>{j.reference}</strong>
                  </td>
                  <td>{j.customerName || '—'}</td>
                  <td>
                    <span
                      className={styles.pill}
                      style={{
                        color: statusColor(j.status),
                        background: 'var(--surface-2)',
                      }}
                    >
                      {String(j.status).replace('_', ' ')}
                    </span>
                  </td>
                  <td>{j.priority || '—'}</td>
                  <td>{j.vehiclePlate || j.vehicleId || '—'}</td>
                  <td>{j.driverName || j.driverId || '—'}</td>
                  <td>{j.stopCount ?? '—'}</td>
                  <td>{j.nextEta || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
