import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Icon } from '../lib/icons';
import styles from './views.module.css';

export type IntegrationsHubTab =
  | 'overview'
  | 'apiKeys'
  | 'webhooks'
  | 'deliveries'
  | 'imports'
  | 'guide';

export interface ApiKeyTemplateRow {
  id: string;
  titleKey: string;
  descriptionKey?: string;
  scopes: string;
  recommended?: boolean;
}

export interface IntegrationHubSummaryData {
  apiKeyCount: number;
  webhookCount: number;
  failedDeliveryCount: number;
  recentFailed: FailedDeliveryRow[];
  hasFuelImportHistory?: boolean;
  hasOnboardingImports?: boolean;
  hasDispatchImports?: boolean;
}

export interface FailedDeliveryRow {
  id: string;
  webhookId: string;
  webhookName?: string;
  event: string;
  httpStatus?: number | null;
  attempts?: number;
  lastError?: string;
  attemptedAt: string;
}

export interface WebhookDeliveryRow {
  id: string;
  event: string;
  status: string;
  httpStatus?: number | null;
  attempts?: number;
  lastError?: string;
  attemptedAt: string;
}

export interface ApiKeyRow {
  id: string;
  name: string;
  prefix: string;
  scopes: string;
  created: string;
  lastUsed?: string;
  status: string;
}

export interface WebhookRow {
  id: string;
  name: string;
  endpoint: string;
  events: string;
  active: boolean;
  successRate?: number;
  lastDelivery?: string;
}

export interface ImportJobRow {
  id: string;
  kind: string;
  entity?: string;
  status: string;
  label?: string;
  actor?: string;
  rowCount?: number;
  errorCount?: number;
  createdAt: string;
}

export interface PartnerGuideSectionRow {
  id: string;
  titleKey: string;
  bodyKey: string;
  items?: string[];
}

export interface IntegrationHubViewProps {
  tab: IntegrationsHubTab;
  onTabChange: (tab: IntegrationsHubTab) => void;
  loading?: boolean;
  planRequired?: boolean;
  summary?: IntegrationHubSummaryData | null;
  templates?: ApiKeyTemplateRow[];
  apiKeys?: ApiKeyRow[];
  webhooks?: WebhookRow[];
  importJobs?: ImportJobRow[];
  guideSections?: PartnerGuideSectionRow[];
  selectedWebhookId?: string | null;
  deliveries?: WebhookDeliveryRow[];
  deliveriesLoading?: boolean;
  onSelectWebhook?: (id: string | null) => void;
  onCreateApiKey?: (templateScopes?: string) => void;
  onCreateWebhook?: () => void;
  onRetryDelivery?: (webhookId: string, deliveryId: string) => void;
  onOpenWebhook?: (webhookId: string) => void;
  onOpenBilling?: () => void;
  apiKeyActions?: (key: ApiKeyRow) => RowAction[];
  webhookActions?: (hook: WebhookRow) => RowAction[];
}

function deliveryStatusTone(status: string): string {
  if (status === 'success') return 'var(--green)';
  if (status === 'failed') return 'var(--red)';
  return 'var(--amber)';
}

export function IntegrationHubView({
  tab,
  onTabChange,
  loading,
  planRequired,
  summary,
  templates = [],
  apiKeys = [],
  webhooks = [],
  importJobs = [],
  guideSections = [],
  selectedWebhookId,
  deliveries = [],
  deliveriesLoading,
  onSelectWebhook,
  onCreateApiKey,
  onCreateWebhook,
  onRetryDelivery,
  onOpenWebhook,
  onOpenBilling,
  apiKeyActions,
  webhookActions,
}: IntegrationHubViewProps) {
  const { t } = useTranslation();

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('integrations.hub.title')} subtitle={t('integrations.hub.subtitle')} />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('integrations.hub.planRequired')}
            hint={t('integrations.hub.planHint')}
            icon="settings"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('reports.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  const tabOptions = [
    { value: 'overview' as const, label: t('integrations.hub.tabOverview') },
    { value: 'apiKeys' as const, label: t('integrations.hub.tabApiKeys') },
    { value: 'webhooks' as const, label: t('integrations.hub.tabWebhooks') },
    { value: 'deliveries' as const, label: t('integrations.hub.tabDeliveries') },
    { value: 'imports' as const, label: t('integrations.hub.tabImports') },
    { value: 'guide' as const, label: t('integrations.hub.tabGuide') },
  ];

  const selectedWebhook = webhooks.find((w) => w.id === selectedWebhookId);

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('integrations.hub.title')}
        subtitle={t('integrations.hub.subtitle')}
        actions={
          tab === 'apiKeys' && onCreateApiKey ? (
            <Button variant="primary" onClick={() => onCreateApiKey()}>
              {t('integrations.hub.createKey')}
            </Button>
          ) : tab === 'webhooks' && onCreateWebhook ? (
            <Button variant="primary" onClick={onCreateWebhook}>
              {t('integrations.hub.createWebhook')}
            </Button>
          ) : null
        }
      />
      <div className={styles.jobsBody}>
        <SegmentedControl
          value={tab}
          onChange={(v) => onTabChange(v as IntegrationsHubTab)}
          options={tabOptions}
          aria-label={t('integrations.hub.title')}
        />

        {loading ? (
          <ul className={styles.skeletonList} aria-busy="true" style={{ marginTop: 16 }}>
            {Array.from({ length: 4 }, (_, i) => (
              <li key={i} className={styles.skeletonListItem}>
                <div className={styles.skeletonLine} style={{ width: '40%' }} />
              </li>
            ))}
          </ul>
        ) : null}

        {!loading && tab === 'overview' && summary ? (
          <section className={styles.panel} style={{ marginTop: 16 }}>
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statCardHead}>
                  <span className={styles.statLabel}>{t('integrations.hub.metricKeys')}</span>
                </div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{summary.apiKeyCount}</span>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statCardHead}>
                  <span className={styles.statLabel}>{t('integrations.hub.metricWebhooks')}</span>
                </div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{summary.webhookCount}</span>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statCardHead}>
                  <span className={styles.statLabel}>{t('integrations.hub.metricFailed')}</span>
                </div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue} style={{ color: summary.failedDeliveryCount ? 'var(--red)' : undefined }}>
                    {summary.failedDeliveryCount}
                  </span>
                </div>
              </div>
            </div>
            {summary.recentFailed.length > 0 ? (
              <>
                <h3 className={styles.sectionTitle} style={{ marginTop: 20 }}>
                  {t('integrations.hub.recentFailures')}
                </h3>
                <ul className={styles.exceptionList}>
                  {summary.recentFailed.map((d) => (
                    <li key={d.id} className={styles.exceptionItem}>
                      <div>
                        <strong>{d.webhookName || d.webhookId}</strong>
                        <span className={styles.muted}> · {d.event}</span>
                        {d.lastError ? (
                          <div className={styles.muted} style={{ fontSize: 12 }}>
                            {d.lastError}
                          </div>
                        ) : null}
                      </div>
                      <div className={styles.stopActions}>
                        {onOpenWebhook ? (
                          <Button variant="ghost" onClick={() => onOpenWebhook(d.webhookId)}>
                            {t('integrations.hub.viewWebhook')}
                          </Button>
                        ) : null}
                        {onRetryDelivery ? (
                          <Button variant="secondary" onClick={() => onRetryDelivery(d.webhookId, d.id)}>
                            {t('integrations.hub.retryDelivery')}
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className={styles.muted} style={{ marginTop: 16 }}>
                {t('integrations.hub.noFailures')}
              </p>
            )}
          </section>
        ) : null}

        {!loading && tab === 'apiKeys' ? (
          <section className={styles.panel} style={{ marginTop: 16 }}>
            {templates.length > 0 ? (
              <>
                <h3 className={styles.panelTitle}>{t('integrations.hub.templatesTitle')}</h3>
                <div className={styles.detailGrid} style={{ marginBottom: 16 }}>
                  {templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      className={styles.panel}
                      style={{ textAlign: 'start', cursor: 'pointer' }}
                      onClick={() => onCreateApiKey?.(tpl.scopes)}
                    >
                      <strong>{t(tpl.titleKey)}</strong>
                      {tpl.descriptionKey ? (
                        <p className={styles.muted}>{t(tpl.descriptionKey)}</p>
                      ) : null}
                      <code>{tpl.scopes}</code>
                      {tpl.recommended ? (
                        <span className={styles.muted} style={{ display: 'block', marginTop: 8 }}>
                          {t('integrations.hub.recommended')}
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            {apiKeys.length === 0 ? (
              <EmptyState title={t('integrations.hub.emptyKeys')} icon="settings" />
            ) : (
              <ul className={styles.exceptionList}>
                {apiKeys.map((k) => (
                  <li key={k.id || k.prefix} className={styles.exceptionItem}>
                    <div>
                      <strong>{k.name}</strong>
                      <div className={styles.muted}>
                        <code>{k.prefix}</code> · {k.scopes} · {k.status}
                      </div>
                    </div>
                    {apiKeyActions ? <RowActions actions={apiKeyActions(k)} /> : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        {!loading && tab === 'webhooks' ? (
          <section className={styles.panel} style={{ marginTop: 16 }}>
            {webhooks.length === 0 ? (
              <EmptyState title={t('integrations.hub.emptyWebhooks')} icon="webhook" />
            ) : (
              <ul className={styles.exceptionList}>
                {webhooks.map((w) => (
                  <li key={w.id} className={styles.exceptionItem}>
                    <div>
                      <button
                        type="button"
                        className={styles.linkBtn}
                        onClick={() => {
                          onSelectWebhook?.(w.id);
                          onTabChange('deliveries');
                        }}
                      >
                        {w.name}
                      </button>
                      <div className={styles.muted}>{w.endpoint}</div>
                      <div className={styles.muted}>{w.events}</div>
                    </div>
                    <div className={styles.stopActions}>
                      <span className={styles.muted}>
                        {w.successRate != null ? `${w.successRate}%` : '—'}
                      </span>
                      {webhookActions ? <RowActions actions={webhookActions(w)} /> : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        {!loading && tab === 'deliveries' ? (
          <section className={styles.panel} style={{ marginTop: 16 }}>
            <div className={styles.ccToolbar} style={{ marginBottom: 12 }}>
              <label className={styles.ccField}>
                <span className={styles.ccFieldLabel}>{t('integrations.hub.selectWebhook')}</span>
                <select
                  className={styles.select}
                  value={selectedWebhookId || ''}
                  onChange={(e) => onSelectWebhook?.(e.target.value || null)}
                >
                  <option value="">{t('integrations.hub.allWebhooks')}</option>
                  {webhooks.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {selectedWebhook ? (
              <p className={styles.muted}>
                {selectedWebhook.endpoint} · {selectedWebhook.events}
              </p>
            ) : null}
            {deliveriesLoading ? (
              <p className={styles.muted}>{t('common.loading')}</p>
            ) : deliveries.length === 0 ? (
              <EmptyState title={t('integrations.hub.emptyDeliveries')} icon="webhook" />
            ) : (
              <ul className={styles.exceptionList}>
                {deliveries.map((d) => (
                  <li key={d.id} className={styles.exceptionItem}>
                    <div>
                      <strong style={{ color: deliveryStatusTone(d.status) }}>{d.status}</strong>
                      <span className={styles.muted}> · {d.event}</span>
                      {d.lastError ? (
                        <div className={styles.muted} style={{ fontSize: 12 }}>
                          {d.lastError}
                        </div>
                      ) : null}
                      <div className={styles.muted} style={{ fontSize: 12 }}>
                        HTTP {d.httpStatus ?? '—'} · {d.attempts ?? 0} {t('integrations.hub.colAttempts')} · {d.attemptedAt}
                      </div>
                    </div>
                    {d.status === 'failed' && selectedWebhookId && onRetryDelivery ? (
                      <Button
                        variant="secondary"
                        onClick={() => onRetryDelivery(selectedWebhookId, d.id)}
                      >
                        {t('integrations.hub.retryDelivery')}
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            {!selectedWebhookId && summary?.recentFailed.length ? (
              <>
                <h3 className={styles.sectionTitle} style={{ marginTop: 24 }}>
                  {t('integrations.hub.recentFailures')}
                </h3>
                <ul className={styles.exceptionList}>
                  {summary.recentFailed.map((d) => (
                    <li key={d.id} className={styles.exceptionItem}>
                      <div>
                        <Icon name="webhook" />
                        <strong style={{ marginInlineStart: 8 }}>{d.webhookName || d.webhookId}</strong>
                        <span className={styles.muted}> · {d.event}</span>
                      </div>
                      <div className={styles.stopActions}>
                        {onOpenWebhook ? (
                          <Button
                            variant="ghost"
                            onClick={() => {
                              onSelectWebhook?.(d.webhookId);
                              onOpenWebhook(d.webhookId);
                            }}
                          >
                            {t('integrations.hub.inspect')}
                          </Button>
                        ) : null}
                        {onRetryDelivery ? (
                          <Button variant="secondary" onClick={() => onRetryDelivery(d.webhookId, d.id)}>
                            {t('integrations.hub.retryDelivery')}
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </section>
        ) : null}

        {!loading && tab === 'imports' ? (
          <section className={styles.panel} style={{ marginTop: 16 }}>
            {importJobs.length === 0 ? (
              <EmptyState title={t('integrations.hub.emptyImports')} icon="upload" />
            ) : (
              <ul className={styles.exceptionList}>
                {importJobs.map((job) => (
                  <li key={`${job.kind}-${job.id}`} className={styles.exceptionItem}>
                    <div>
                      <strong>{t(`integrations.importKind.${job.kind}`, { defaultValue: job.kind })}</strong>
                      <div className={styles.muted}>{job.label || job.entity || job.id}</div>
                      <div className={styles.muted} style={{ fontSize: 12 }}>
                        {job.status} · {job.actor || '—'} · {job.createdAt}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        {!loading && tab === 'guide' ? (
          <section className={styles.panel} style={{ marginTop: 16 }}>
            {guideSections.length === 0 ? (
              <EmptyState title={t('integrations.hub.emptyGuide')} icon="scroll-text" />
            ) : (
              guideSections.map((sec) => (
                <article key={sec.id} style={{ marginBottom: 24 }}>
                  <h3 className={styles.panelTitle}>{t(sec.titleKey)}</h3>
                  <p>{t(sec.bodyKey)}</p>
                  {sec.items?.length ? (
                    <ul className={styles.listPlain}>
                      {sec.items.map((itemKey) => (
                        <li key={itemKey}>{t(itemKey)}</li>
                      ))}
                    </ul>
                  ) : null}
                </article>
              ))
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}
