import { useEffect, useRef } from 'react';
import { Icon } from '../../lib/icons';
import { Button } from '../ui/Button';
import styles from './NotificationPanel.module.css';

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  sourceType: string;
  createdAt: string;
  readAt?: string | null;
}

export interface NotificationPanelProps {
  open: boolean;
  items: NotificationItem[];
  loading?: boolean;
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

function formatWhen(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  const diff = Date.now() - t;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return new Date(t).toLocaleString();
}

export function NotificationPanel({
  open,
  items,
  loading,
  onClose,
  onMarkRead,
  onMarkAllRead,
}: NotificationPanelProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, [open, onClose]);

  if (!open) return null;

  const unread = items.filter((n) => !n.readAt).length;

  return (
    <div className={styles.wrap} ref={ref} role="dialog" aria-label="Notifications">
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Notifications</h2>
          <p className={styles.sub}>
            {unread > 0 ? `${unread} unread` : 'All caught up'}
          </p>
        </div>
        <div className={styles.actions}>
          {unread > 0 ? (
            <Button variant="ghost" onClick={onMarkAllRead}>
              Mark all read
            </Button>
          ) : null}
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <Icon name="x" size={16} />
          </button>
        </div>
      </div>
      <div className={styles.list}>
        {loading ? <p className={styles.empty}>Loading…</p> : null}
        {!loading && items.length === 0 ? (
          <p className={styles.empty}>No notifications yet</p>
        ) : null}
        {!loading
          ? items.map((n) => (
              <button
                key={n.id}
                type="button"
                className={[styles.item, n.readAt ? styles.read : styles.unread].join(' ')}
                onClick={() => {
                  if (!n.readAt) onMarkRead(n.id);
                }}
              >
                <div className={styles.itemTop}>
                  <span className={styles.itemTitle}>{n.title}</span>
                  <span className={styles.when}>{formatWhen(n.createdAt)}</span>
                </div>
                {n.body ? <p className={styles.body}>{n.body}</p> : null}
                {n.sourceType ? <span className={styles.source}>{n.sourceType}</span> : null}
              </button>
            ))
          : null}
      </div>
    </div>
  );
}
