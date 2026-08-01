import styles from './views.module.css';

export interface ExceptionRow {
  id: string;
  kind: string;
  severity: string;
  title: string;
  detail: string;
  jobId?: string;
  vehicleId?: string;
  alertId?: string;
  occurredAt?: string;
}

export interface ExceptionsViewProps {
  rows: ExceptionRow[];
  loading?: boolean;
  onOpenJob?: (jobId: string) => void;
  onOpenVehicle?: (vehicleId: string) => void;
  onOpenAlert?: (alertId: string) => void;
}

export function ExceptionsView({
  rows,
  loading,
  onOpenJob,
  onOpenVehicle,
  onOpenAlert,
}: ExceptionsViewProps) {
  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>Exceptions</h1>
          <p className={styles.pageSub}>Today’s problems that need a dispatcher decision</p>
        </div>
      </div>

      {loading ? (
        <p className={styles.muted}>Loading…</p>
      ) : rows.length === 0 ? (
        <p className={styles.muted}>No exceptions right now.</p>
      ) : (
        <ul className={styles.exceptionList}>
          {rows.map((r) => (
            <li key={r.id} className={styles.exceptionItem} data-severity={r.severity}>
              <div>
                <strong>{r.title}</strong>
                <div className={styles.muted}>
                  {r.kind} · {r.detail}
                  {r.occurredAt ? ` · ${new Date(r.occurredAt).toLocaleString()}` : ''}
                </div>
              </div>
              <div className={styles.stopActions}>
                {r.jobId && onOpenJob ? (
                  <button type="button" className={styles.linkBtn} onClick={() => onOpenJob(r.jobId!)}>
                    Job
                  </button>
                ) : null}
                {r.vehicleId && onOpenVehicle ? (
                  <button
                    type="button"
                    className={styles.linkBtn}
                    onClick={() => onOpenVehicle(r.vehicleId!)}
                  >
                    Vehicle
                  </button>
                ) : null}
                {r.alertId && onOpenAlert ? (
                  <button
                    type="button"
                    className={styles.linkBtn}
                    onClick={() => onOpenAlert(r.alertId!)}
                  >
                    Alert
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
