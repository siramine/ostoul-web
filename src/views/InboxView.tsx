import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { RowActions } from '../components/ui/RowActions';
import { SearchInput } from '../components/ui/SearchInput';
import { formatDateTime } from '../i18n/format';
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

type InboxFilter = 'all' | 'unread' | 'inbound' | 'outbound';

function isInbound(m: InboxMessageRow): boolean {
  return m.direction === 'from_driver';
}

export function InboxView({
  title,
  messages,
  loading,
  onOpenJob,
  onRefresh,
}: InboxViewProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [filter, setFilter] = useState<InboxFilter>('all');
  const [query, setQuery] = useState('');

  const stats = useMemo(() => {
    let unread = 0;
    let inbound = 0;
    let withJob = 0;
    for (const m of messages) {
      if (!m.readAt) unread += 1;
      if (isInbound(m)) inbound += 1;
      if (m.jobId) withJob += 1;
    }
    return { total: messages.length, unread, inbound, withJob };
  }, [messages]);

  const visibleMessages = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = messages.filter((m) => {
      if (filter === 'unread' && m.readAt) return false;
      if (filter === 'inbound' && !isInbound(m)) return false;
      if (filter === 'outbound' && isInbound(m)) return false;
      if (!q) return true;
      const hay = [m.body, m.driverName, m.driverId, m.jobId]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
    return [...filtered].sort((a, b) => {
      const aUnread = !a.readAt ? 0 : 1;
      const bUnread = !b.readAt ? 0 : 1;
      if (aUnread !== bUnread) return aUnread - bUnread;
      const at = Date.parse(a.createdAt || '');
      const bt = Date.parse(b.createdAt || '');
      if (Number.isFinite(at) && Number.isFinite(bt)) return bt - at;
      return 0;
    });
  }, [messages, filter, query]);

  const nextAction = (m: InboxMessageRow) => {
    if (!m.readAt && isInbound(m) && m.jobId) return t('inbox.action.openJob');
    if (!m.readAt && isInbound(m)) return t('inbox.action.reviewInbound');
    if (m.jobId) return t('inbox.action.viewJobContext');
    return t('inbox.action.review');
  };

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
        {!loading && messages.length > 0 ? (
          <>
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('inbox.stats.total')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{stats.total}</span>
                </div>
                <div className={styles.fuelStatMeta}>{t('inbox.stats.totalHint')}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('inbox.stats.unread')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{stats.unread}</span>
                </div>
                <div className={styles.fuelStatMeta}>{t('inbox.stats.unreadHint')}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('inbox.stats.inbound')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{stats.inbound}</span>
                </div>
                <div className={styles.fuelStatMeta}>{t('inbox.stats.inboundHint')}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('inbox.stats.withJob')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{stats.withJob}</span>
                </div>
                <div className={styles.fuelStatMeta}>{t('inbox.stats.withJobHint')}</div>
              </div>
            </div>

            <div className={styles.triageFilterRow}>
              {(['all', 'unread', 'inbound', 'outbound'] as InboxFilter[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={[
                    styles.triageFilterBtn,
                    filter === id ? styles.triageFilterBtnActive : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setFilter(id)}
                >
                  {t(`inbox.filter.${id}`)}
                  {id === 'unread' && stats.unread > 0 ? ` (${stats.unread})` : ''}
                  {id === 'inbound' && stats.inbound > 0 ? ` (${stats.inbound})` : ''}
                </button>
              ))}
            </div>

            <div className={styles.listToolbar}>
              <SearchInput
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('inbox.search')}
                wrapperClassName={styles.listSearch}
              />
            </div>
          </>
        ) : null}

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
        ) : visibleMessages.length === 0 ? (
          <EmptyState
            title={t('inbox.filterEmpty')}
            hint={t('inbox.filterEmptyHint')}
            icon="bell"
          />
        ) : (
          <ul className={styles.exceptionList}>
            {visibleMessages.map((m) => {
              const unread = !m.readAt;
              const inbound = isInbound(m);
              const needsAttention = unread && inbound;
              return (
                <li
                  key={m.id}
                  className={[
                    styles.exceptionItem,
                    needsAttention ? styles.inboxItemUnread : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div>
                    <div className={styles.inboxItemTop}>
                      <strong>
                        {inbound ? t('inbox.fromDriver') : t('inbox.toDriver')}
                        {m.driverName ? ` · ${m.driverName}` : ''}
                      </strong>
                      <div className={styles.inboxBadges}>
                        <Badge
                          color={inbound ? 'var(--blue)' : 'var(--violet)'}
                          background={inbound ? 'var(--blue-subtle)' : 'var(--violet-subtle)'}
                        >
                          {inbound ? t('inbox.inbound') : t('inbox.outbound')}
                        </Badge>
                        <Badge
                          color={unread ? 'var(--amber)' : 'var(--muted)'}
                          background={unread ? 'var(--amber-subtle)' : 'var(--surface-2)'}
                        >
                          {unread ? t('inbox.unread') : t('inbox.read')}
                        </Badge>
                        {m.jobId ? (
                          <Badge
                            color="var(--green)"
                            background="var(--green-subtle)"
                          >
                            {t('inbox.jobLinked')}
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                    <div className={styles.muted}>
                      {m.createdAt ? formatDateTime(m.createdAt, lang) : ''}
                    </div>
                    <p className={styles.inboxBody}>{m.body}</p>
                    <div className={styles.inboxNextAction}>
                      <span className={`${styles.fuelBadge} ${styles.fuelBadgeWatch}`}>
                        {nextAction(m)}
                      </span>
                    </div>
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
