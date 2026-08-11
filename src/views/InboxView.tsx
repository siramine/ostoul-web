import { useTranslation } from 'react-i18next';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { RowActions } from '../components/ui/RowActions';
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
  title,
  messages,
  loading,
  onOpenJob,
  onRefresh,
}: InboxViewProps) {
  const { t } = useTranslation();
  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={title ?? t('inbox.title')}
        subtitle={t('inbox.subtitle')}
        actions={
          onRefresh ? (
            <Button variant="secondary" onClick={onRefresh} disabled={loading}>
              {t('inbox.refresh')}
            </Button>
          ) : null
        }
      />
      <div className={styles.jobsBody}>
        {loading ? (
          <ul className={styles.skeletonList} aria-busy="true" aria-label={t('inbox.loadingAria')}>
            {Array.from({ length: 4 }, (_, i) => (
              <li key={i} className={styles.skeletonListItem}>
                <div className={styles.skeletonLine} style={{ width: '40%' }} />
                <div className={styles.skeletonLine} style={{ width: '70%' }} />
                <div className={styles.skeletonLine} style={{ width: '55%' }} />
              </li>
            ))}
          </ul>
        ) : messages.length === 0 ? (
          <EmptyState
            title={t('inbox.empty')}
            hint={t('inbox.emptyHint')}
            icon="bell"
          />
        ) : (
          <ul className={styles.exceptionList}>
            {messages.map((m) => {
              const unread = !m.readAt;
              return (
                <li key={m.id} className={styles.exceptionItem}>
                  <div>
                    <div className={styles.inboxItemTop}>
                      <strong>
                        {m.direction === 'from_driver' ? t('inbox.fromDriver') : t('inbox.toDriver')}
                        {m.driverName ? ` · ${m.driverName}` : ''}
                      </strong>
                      <div className={styles.inboxBadges}>
                        <Badge
                          color={
                            m.direction === 'from_driver' ? 'var(--blue)' : 'var(--violet)'
                          }
                          background={
                            m.direction === 'from_driver'
                              ? 'var(--blue-subtle)'
                              : 'var(--violet-subtle)'
                          }
                        >
                          {m.direction === 'from_driver' ? t('inbox.inbound') : t('inbox.outbound')}
                        </Badge>
                        <Badge
                          color={unread ? 'var(--amber)' : 'var(--muted)'}
                          background={unread ? 'var(--amber-subtle)' : 'var(--surface-2)'}
                        >
                          {unread ? t('inbox.unread') : t('inbox.read')}
                        </Badge>
                      </div>
                    </div>
                    <div className={styles.muted}>
                      {m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}
                    </div>
                    <p className={styles.inboxBody}>{m.body}</p>
                  </div>
                  {m.jobId && onOpenJob ? (
                    <RowActions
                      actions={[
                        {
                          id: 'job',
                          label: t('inbox.openJob'),
                          icon: 'clipboard-list',
                          tone: 'accent',
                          onClick: () => onOpenJob(m.jobId!),
                        },
                      ]}
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
