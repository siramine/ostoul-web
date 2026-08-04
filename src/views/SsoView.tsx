import { useTranslation } from 'react-i18next';
import type { SsoConnection } from '../data/domains';
import { ssoMeta } from '../data/domains';
import { Icon } from '../lib/icons';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import styles from './views.module.css';

export interface SsoViewProps {
  connections?: SsoConnection[];
  onTestConnection?: (id: string) => void;
  onSync?: (id: string) => void;
  onRotateScimToken?: (connection: SsoConnection) => void;
  onAddConnection?: () => void;
  onPrimary?: () => void;
  onSelect?: (connection: SsoConnection) => void;
  onDelete?: (connection: SsoConnection) => void;
  onToast?: (msg?: string) => void;
}

export function SsoView({
  connections = [],
  onTestConnection,
  onSync,
  onRotateScimToken,
  onAddConnection,
  onPrimary,
  onSelect,
  onDelete,
  onToast,
}: SsoViewProps) {
  const { t } = useTranslation();
  const handleAdd = () => {
    if (onAddConnection) {
      onAddConnection();
      return;
    }
    onPrimary?.();
    onToast?.(t('ssoPage.addConnection'));
  };

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('ssoPage.title')}
        subtitle={t('ssoPage.subtitle')}
        actions={
          <Button variant="primary" onClick={handleAdd}>
            <Icon name="plus" size={14} style={{ marginRight: 7 }} />
            {t('ssoPage.addConnection')}
          </Button>
        }
      />

      <div className={styles.ssoPageBody}>
        {connections.length === 0 ? (
          <EmptyState
            title={t('ssoPage.empty')}
            hint={t('ssoPage.emptyHint')}
            icon="key-round"
            action={
              <Button variant="primary" onClick={handleAdd}>
                {t('ssoPage.addConnection')}
              </Button>
            }
          />
        ) : (
          <div className={styles.ssoCardGrid}>
            {connections.map((c) => {
              const st = ssoMeta(c.status);
              return (
                <article
                  key={c.id}
                  className={styles.ssoCard}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelect?.(c)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelect?.(c);
                    }
                  }}
                >
                  <div className={styles.ssoCardHead}>
                    <span className={styles.ssoCardIcon}>
                      <Icon name="key-round" size={18} />
                    </span>
                    <div className={styles.ssoCardTitles}>
                      <h2 className={styles.ssoCardName}>{c.name}</h2>
                      <span className={styles.ssoCardProto}>{c.protocol}</span>
                    </div>
                    <Badge color={st[1]} background={st[2]} dot>
                      {st[0]}
                    </Badge>
                  </div>
                  <dl className={styles.ssoCardMeta}>
                    <div>
                      <dt>{t('ssoPage.lastSync')}</dt>
                      <dd>{c.lastSync}</dd>
                    </div>
                    <div>
                      <dt>{t('ssoPage.usersProvisioned')}</dt>
                      <dd className={styles.serifNum}>{c.usersProvisioned}</dd>
                    </div>
                    <div>
                      <dt>{t('ssoPage.scimBaseUrl')}</dt>
                      <dd>{c.scimBaseUrl || t('ssoPage.notConfigured')}</dd>
                    </div>
                    <div>
                      <dt>{t('ssoPage.scimToken')}</dt>
                      <dd>
                        {c.scimTokenConfigured
                          ? t('ssoPage.configured')
                          : t('ssoPage.notIssued')}
                      </dd>
                    </div>
                    <div>
                      <dt>{t('ssoPage.jitDefaultRole')}</dt>
                      <dd>{c.defaultRole || t('ssoPage.roleViewer')}</dd>
                    </div>
                  </dl>
                  <div className={styles.ssoCardActions}>
                    <Button
                      variant="secondary"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTestConnection?.(c.id);
                        onToast?.(t('ssoPage.testConnection') + ` · ${c.name}`);
                      }}
                    >
                      {t('ssoPage.testConnection')}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSync?.(c.id);
                        onToast?.(t('ssoPage.syncNow') + ` · ${c.name}`);
                      }}
                      disabled={c.status === 'draft'}
                    >
                      <Icon name="rotate-cw" size={14} style={{ marginRight: 6 }} />
                      {t('ssoPage.syncNow')}
                    </Button>
                    {onRotateScimToken ? (
                      <Button
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRotateScimToken(c);
                        }}
                      >
                        {c.scimTokenConfigured
                          ? t('ssoPage.rotateToken')
                          : t('ssoPage.generateToken')}
                      </Button>
                    ) : null}
                    {onDelete ? (
                      <Button
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(c);
                        }}
                        style={{ color: 'var(--red)' }}
                      >
                        {t('common.delete')}
                      </Button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
