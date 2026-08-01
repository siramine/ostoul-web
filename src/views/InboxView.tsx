import { Button } from '../components/ui/Button';
import styles from './views.module.css';

export interface InboxMessageRow {
  id: string;
  body: string;
  driverId?: string;
  driverName?: string;
  jobId?: string;
  direction?: string;
  createdAt?: string;
  readAt?: string;
}

export interface InboxViewProps {
  title?: string;
  messages: InboxMessageRow[];
  loading?: boolean;
  onOpenJob?: (jobId: string) => void;
  onRefresh?: () => void;
}

export function InboxView({
  title = 'Inbox',
  messages,
  loading,
  onOpenJob,
  onRefresh,
}: InboxViewProps) {
  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{title}</h1>
          <p className={styles.pageSub}>Job-linked driver messages</p>
        </div>
        <div className={styles.pageActions}>
          {onRefresh ? (
            <Button variant="secondary" onClick={onRefresh} disabled={loading}>
              Refresh
            </Button>
          ) : null}
        </div>
      </div>
      {loading ? <p className={styles.muted}>Loading…</p> : null}
      {!loading && messages.length === 0 ? (
        <p className={styles.muted}>No messages yet.</p>
      ) : (
        <ul className={styles.exceptionList}>
          {messages.map((m) => (
            <li key={m.id} className={styles.exceptionItem}>
              <div>
                <strong>
                  {m.direction === 'from_driver' ? 'From driver' : 'To driver'}
                  {m.driverName ? ` · ${m.driverName}` : ''}
                </strong>
                <div className={styles.muted}>
                  {m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}
                  {m.readAt ? ' · read' : ' · unread'}
                </div>
                <p style={{ margin: '6px 0 0', fontSize: 13.5 }}>{m.body}</p>
              </div>
              {m.jobId && onOpenJob ? (
                <Button variant="ghost" onClick={() => onOpenJob(m.jobId!)}>
                  Open job
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
