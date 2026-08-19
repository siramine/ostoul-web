import { formatHubPeriod } from '../lib/reportingHubReconciliation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Icon } from '../lib/icons';
import styles from './views.module.css';

export interface ReportRecipient {
  email: string;
  locale?: string;
  includePdf?: boolean;
}

export interface ReportScheduleRow {
  id: string;
  template?: string;
  name: string;
  cadence: string;
  locale: string;
  recipients: ReportRecipient[];
  nextRunAt?: string;
  active?: boolean;
}

export interface ReportRunRow {
  id: string;
  scheduleId: string;
  status: string;
  subject?: string;
  createdAt?: string;
  error?: string;
}

export interface HubTemplateRow {
  id: string;
  kind: string;
  titleKey: string;
  descriptionKey?: string;
  entitlement?: string;
  entitled: boolean;
  cadences?: string[];
  formats?: string[];
  path: string;
}

export interface HubSummaryData {
  periodStart?: string;
  periodEnd?: string;
  currency: string;
  source: string;
  operations: {
    distanceKm: number;
    completedJobs: number;
    lateJobs: number;
    openAlerts: number;
    maintenanceDue: number;
    activeVehicles: number;
    staleOrOffline: number;
  };
  fuel: {
    liters: number;
    costMad: number;
    idleLiters: number;
    idleCostMad: number;
    idleHours: number;
    anomalies?: number;
    idleDataQuality?: string;
  };
  maintenance?: {
    partsMad: number;
    labourMad: number;
    totalMad: number;
    workOrderCount: number;
  };
  reliability?: {
    totalVehicles: number;
    staleOrOffline: number;
    openSupportTickets?: number;
  };
  totalCostMad: number;
}

export type ReportsHubTab = 'overview' | 'schedules';

export interface ReportsViewProps {
  schedules: ReportScheduleRow[];
  runs: ReportRunRow[];
  loading?: boolean;
  planRequired?: boolean;
  hubTab?: ReportsHubTab;
  onHubTabChange?: (tab: ReportsHubTab) => void;
  hubCatalog?: HubTemplateRow[];
  hubSummary?: HubSummaryData | null;
  hubLoading?: boolean;
  hubPlanRequired?: boolean;
  previewHtml?: string | null;
  previewSubject?: string | null;
  onCreate?: () => void;
  onPreview?: () => void;
  onRun?: (id: string) => void;
  onDelete?: (id: string) => void;
  onViewRun?: (id: string) => void;
  onClosePreview?: () => void;
  onOpenBilling?: () => void;
  onOpenTemplate?: (template: HubTemplateRow) => void;
  hubPeriodFrom?: string;
  hubPeriodTo?: string;
  onHubPeriodFromChange?: (value: string) => void;
  onHubPeriodToChange?: (value: string) => void;
  onApplyHubPeriod?: () => void;
  onResetHubPeriod?: () => void;
  canPreviewScheduled?: boolean;
  onPreviewExecutive?: () => void;
  onPreviewMaintenance?: () => void;
}

function formatRecipient(r: ReportRecipient): string {
  const bits = [r.email];
  if (r.locale) bits.push(r.locale);
  if (bits.length === 1) return r.email;
  return `${r.email} (${bits.slice(1).join(', ')})`;
}

function runStatusLabel(t: (key: string, opts?: Record<string, unknown>) => string, status: string): string {
  switch (status) {
    case 'ready':
      return t('reports.statusReady', { defaultValue: 'Sent' });
    case 'failed':
      return t('reports.statusFailed', { defaultValue: 'Failed' });
    case 'running':
      return t('reports.statusRunning', { defaultValue: 'Running' });
    default:
      return status;
  }
}

function fmtNum(n: number, digits = 0): string {
  return n.toLocaleString(undefined, { maximumFractionDigits: digits });
}

function fmtMoney(n: number, currency: string): string {
  return `${fmtNum(n)} ${currency}`;
}

function kindLabel(t: (key: string, opts?: Record<string, unknown>) => string, kind: string): string {
  switch (kind) {
    case 'scheduled':
      return t('reports.hub.kindScheduled', { defaultValue: 'Scheduled' });
    case 'vertical':
      return t('reports.hub.kindVertical', { defaultValue: 'Vertical' });
    default:
      return t('reports.hub.kindOnDemand', { defaultValue: 'On demand' });
  }
}

export function ReportsView({
  schedules,
  runs,
  loading,
  planRequired,
  hubTab = 'overview',
  onHubTabChange,
  hubCatalog = [],
  hubSummary,
  hubLoading,
  hubPlanRequired,
  previewHtml,
  previewSubject,
  onCreate,
  onPreview,
  onRun,
  onDelete,
  onViewRun,
  onClosePreview,
  onOpenBilling,
  onOpenTemplate,
  hubPeriodFrom = '',
  hubPeriodTo = '',
  onHubPeriodFromChange,
  onHubPeriodToChange,
  onApplyHubPeriod,
  onResetHubPeriod,
  canPreviewScheduled,
  onPreviewExecutive,
  onPreviewMaintenance,
}: ReportsViewProps) {
  const { t, i18n } = useTranslation();
  const [showPreview, setShowPreview] = useState(false);

  const tab = hubTab;
  const setTab = onHubTabChange ?? (() => {});

  if (hubPlanRequired && planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('reports.hub.title')} subtitle={t('reports.hub.subtitle')} />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('reports.hub.analyticsPlanRequired')}
            hint={t('reports.hub.analyticsPlanHint')}
            icon="scroll-text"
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

  const previewOpen = showPreview || Boolean(previewHtml);
  const currency = hubSummary?.currency || 'MAD';

  const previewPanel =
    previewOpen && previewHtml ? (
      <section className={styles.panel} style={{ marginBottom: 20 }}>
        <div className={styles.pageHead}>
          <h2 className={styles.panelTitle}>{previewSubject || t('reports.preview')}</h2>
          {onClosePreview ? (
            <button
              type="button"
              className={styles.linkBtn}
              onClick={() => {
                setShowPreview(false);
                onClosePreview();
              }}
            >
              {t('common.cancel')}
            </button>
          ) : null}
        </div>
        <iframe
          title={t('reports.preview')}
          srcDoc={previewHtml}
          style={{
            width: '100%',
            minHeight: 360,
            border: '1px solid var(--border)',
            background: '#fff',
          }}
        />
      </section>
    ) : null;

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('reports.hub.title')}
        subtitle={t('reports.hub.subtitle')}
        actions={
          tab === 'schedules' ? (
            <div className={styles.pageActions}>
              {onPreview ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setShowPreview(true);
                    onPreview();
                  }}
                >
                  {t('reports.preview')}
                </Button>
              ) : null}
              {onCreate ? (
                <Button variant="primary" onClick={onCreate}>
                  {t('reports.create')}
                </Button>
              ) : null}
            </div>
          ) : null
        }
      />
      <div className={styles.jobsBody}>
        <SegmentedControl
          value={tab}
          onChange={(v) => setTab(v as ReportsHubTab)}
          options={[
            { value: 'overview', label: t('reports.hub.tabOverview', { defaultValue: 'Overview' }) },
            { value: 'schedules', label: t('reports.hub.tabSchedules', { defaultValue: 'Schedules' }) },
          ]}
          aria-label={t('reports.hub.tabOverview')}
        />

        {tab === 'overview' ? (
          <>
            {hubPlanRequired ? (
              <EmptyState
                title={t('reports.hub.analyticsPlanRequired')}
                hint={t('reports.hub.analyticsPlanHint')}
                icon="scroll-text"
                className={styles.sectionEmpty}
                action={
                  onOpenBilling ? (
                    <Button variant="primary" onClick={onOpenBilling}>
                      {t('reports.openBilling')}
                    </Button>
                  ) : null
                }
              />
            ) : hubLoading ? (
              <ul className={styles.skeletonList} aria-busy="true">
                {Array.from({ length: 4 }, (_, i) => (
                  <li key={i} className={styles.skeletonListItem}>
                    <div className={styles.skeletonLine} style={{ width: '40%' }} />
                  </li>
                ))}
              </ul>
            ) : (
              <>
                {onApplyHubPeriod && hubPeriodFrom && hubPeriodTo ? (
                  <div className={styles.ccToolbar} style={{ marginBottom: 12 }}>
                    <label className={styles.ccField}>
                      <span className={styles.ccFieldLabel}>{t('reports.hub.from')}</span>
                      <input
                        type="date"
                        className={styles.select}
                        value={hubPeriodFrom}
                        onChange={(e) => onHubPeriodFromChange?.(e.target.value)}
                      />
                    </label>
                    <label className={styles.ccField}>
                      <span className={styles.ccFieldLabel}>{t('reports.hub.to')}</span>
                      <input
                        type="date"
                        className={styles.select}
                        value={hubPeriodTo}
                        onChange={(e) => onHubPeriodToChange?.(e.target.value)}
                      />
                    </label>
                    <Button variant="secondary" onClick={onApplyHubPeriod}>
                      {t('reports.hub.applyPeriod')}
                    </Button>
                    {onResetHubPeriod ? (
                      <Button variant="ghost" onClick={onResetHubPeriod}>
                        {t('reports.hub.resetMonth')}
                      </Button>
                    ) : null}
                    {canPreviewScheduled && onPreviewExecutive ? (
                      <Button variant="secondary" onClick={onPreviewExecutive}>
                        {t('reports.hub.previewExecutive')}
                      </Button>
                    ) : null}
                    {canPreviewScheduled && onPreviewMaintenance ? (
                      <Button variant="ghost" onClick={onPreviewMaintenance}>
                        {t('reports.hub.previewMaintenance')}
                      </Button>
                    ) : null}
                  </div>
                ) : null}
                {previewPanel}
                {hubSummary ? (
              <>
                <p className={styles.muted} style={{ margin: '14px 0 10px' }}>
                  {t('reports.hub.periodHint', {
                    defaultValue: 'Calendar month rollup — matches scheduled executive report math.',
                  })}
                  {hubSummary.periodStart && hubSummary.periodEnd
                    ? ` ${formatHubPeriod(
                        hubSummary.periodStart,
                        hubSummary.periodEnd,
                        i18n.language,
                      )}`
                    : ''}
                </p>
                {hubSummary.source ? (
                  <p className={styles.muted} style={{ margin: '0 0 10px', fontSize: 12 }}>
                    {t('reports.hub.sourceLabel', { source: hubSummary.source })}
                  </p>
                ) : null}
                <div className={styles.statsGrid}>
                  <div className={styles.statCard}>
                    <div className={styles.statCardHead}>
                      <span className={styles.statLabel}>{t('reports.hub.totalCost')}</span>
                      <Icon name="credit-card" size={15} className={styles.statCardIcon} />
                    </div>
                    <div className={styles.statValueRow}>
                      <span className={styles.statValue}>{fmtMoney(hubSummary.totalCostMad, currency)}</span>
                    </div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statCardHead}>
                      <span className={styles.statLabel}>{t('reports.hub.fuelCost')}</span>
                      <Icon name="fuel" size={15} className={styles.statCardIcon} />
                    </div>
                    <div className={styles.statValueRow}>
                      <span className={styles.statValue}>{fmtMoney(hubSummary.fuel.costMad, currency)}</span>
                    </div>
                    {hubSummary.fuel.anomalies ? (
                      <div className={styles.statDeltaRow}>
                        <span className={styles.statNote}>
                          {t('reports.hub.fuelAnomalies', { count: hubSummary.fuel.anomalies })}
                        </span>
                      </div>
                    ) : null}
                  </div>
                  {hubSummary.maintenance ? (
                    <div className={styles.statCard}>
                      <div className={styles.statCardHead}>
                        <span className={styles.statLabel}>{t('reports.hub.maintenanceCost')}</span>
                        <Icon name="wrench" size={15} className={styles.statCardIcon} />
                      </div>
                      <div className={styles.statValueRow}>
                        <span className={styles.statValue}>
                          {fmtMoney(hubSummary.maintenance.totalMad, currency)}
                        </span>
                      </div>
                      <div className={styles.statDeltaRow}>
                        <span className={styles.statNote}>
                          {t('reports.hub.workOrders', { count: hubSummary.maintenance.workOrderCount })}
                        </span>
                      </div>
                    </div>
                  ) : null}
                  <div className={styles.statCard}>
                    <div className={styles.statCardHead}>
                      <span className={styles.statLabel}>{t('reports.hub.distance')}</span>
                      <Icon name="route" size={15} className={styles.statCardIcon} />
                    </div>
                    <div className={styles.statValueRow}>
                      <span className={styles.statValue}>{fmtNum(hubSummary.operations.distanceKm, 0)}</span>
                      <span className={styles.statUnit}>km</span>
                    </div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statCardHead}>
                      <span className={styles.statLabel}>{t('reports.hub.completedJobs')}</span>
                      <Icon name="list-checks" size={15} className={styles.statCardIcon} />
                    </div>
                    <div className={styles.statValueRow}>
                      <span className={styles.statValue}>{hubSummary.operations.completedJobs}</span>
                    </div>
                    {hubSummary.operations.lateJobs > 0 ? (
                      <div className={styles.statDeltaRow}>
                        <span className={styles.statNote}>
                          {t('reports.hub.lateJobs', { count: hubSummary.operations.lateJobs })}
                        </span>
                      </div>
                    ) : null}
                  </div>
                  {hubSummary.reliability ? (
                    <div className={styles.statCard}>
                      <div className={styles.statCardHead}>
                        <span className={styles.statLabel}>{t('reports.hub.staleOffline')}</span>
                        <Icon name="wifi-off" size={15} className={styles.statCardIcon} />
                      </div>
                      <div className={styles.statValueRow}>
                        <span className={styles.statValue}>{hubSummary.reliability.staleOrOffline}</span>
                      </div>
                      {hubSummary.reliability.openSupportTickets != null &&
                      hubSummary.reliability.openSupportTickets > 0 ? (
                        <div className={styles.statDeltaRow}>
                          <span className={styles.statNote}>
                            {t('reports.hub.openTickets', {
                              count: hubSummary.reliability.openSupportTickets,
                            })}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                {hubSummary.fuel.idleHours > 0 ? (
                  <p className={styles.muted} style={{ marginBottom: 14 }}>
                    {t('reports.hub.idleHint', {
                      hours: fmtNum(hubSummary.fuel.idleHours, 1),
                      liters: fmtNum(hubSummary.fuel.idleLiters, 1),
                      cost: fmtMoney(hubSummary.fuel.idleCostMad, currency),
                      defaultValue: '~{{hours}} h idle (est. {{liters}} L / {{cost}})',
                    })}
                    {hubSummary.fuel.idleDataQuality === 'duration_estimate' ? (
                      <>
                        {' '}
                        {t('reports.hub.idleEstimateHint')}
                      </>
                    ) : null}
                  </p>
                ) : null}
              </>
            ) : null}

            <h2 className={styles.sectionTitle}>{t('reports.hub.catalogTitle')}</h2>
            {hubCatalog.length === 0 && !hubLoading ? (
              <EmptyState title={t('reports.hub.emptyCatalog')} icon="scroll-text" />
            ) : (
              <div className={styles.detailGrid}>
                {hubCatalog.map((tpl) => (
                  <article
                    key={tpl.id}
                    className={styles.panel}
                    style={{ opacity: tpl.entitled ? 1 : 0.72 }}
                  >
                    <div className={styles.pageHead}>
                      <h3 className={styles.panelTitle}>{t(tpl.titleKey)}</h3>
                      <span className={styles.muted}>{kindLabel(t, tpl.kind)}</span>
                    </div>
                    {tpl.descriptionKey ? (
                      <p className={styles.muted} style={{ margin: '0 0 10px', fontSize: 13 }}>
                        {t(tpl.descriptionKey)}
                      </p>
                    ) : null}
                    <div className={styles.muted} style={{ fontSize: 12, marginBottom: 10 }}>
                      {(tpl.formats || []).join(' · ')}
                      {tpl.cadences?.length ? ` · ${tpl.cadences.join(', ')}` : ''}
                    </div>
                    {onOpenTemplate ? (
                      <Button
                        variant={tpl.entitled ? 'secondary' : 'ghost'}
                        onClick={() => onOpenTemplate(tpl)}
                      >
                        {tpl.entitled
                          ? t('reports.hub.openReport', { defaultValue: 'Open' })
                          : t('reports.hub.upgrade', { defaultValue: 'Upgrade plan' })}
                      </Button>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
              </>
            )}
          </>
        ) : (
          <>
            {planRequired ? (
              <EmptyState
                title={t('reports.planRequired')}
                hint={t('reports.planHint')}
                icon="scroll-text"
                action={
                  onOpenBilling ? (
                    <Button variant="primary" onClick={onOpenBilling}>
                      {t('reports.openBilling')}
                    </Button>
                  ) : null
                }
              />
            ) : (
              <>
                {loading ? (
                  <ul className={styles.skeletonList} aria-busy="true">
                    {Array.from({ length: 3 }, (_, i) => (
                      <li key={i} className={styles.skeletonListItem}>
                        <div className={styles.skeletonLine} style={{ width: '55%' }} />
                      </li>
                    ))}
                  </ul>
                ) : null}

                {previewOpen && previewHtml ? (
                  previewPanel
                ) : null}

                <h2 className={styles.sectionTitle}>{t('reports.schedules')}</h2>
                {schedules.length === 0 ? (
                  <EmptyState title={t('reports.emptySchedules')} hint={t('reports.emptySchedulesHint')} />
                ) : (
                  <ul className={styles.exceptionList}>
                    {schedules.map((s) => (
                      <li key={s.id} className={styles.exceptionItem}>
                        <div>
                          <strong>{s.name}</strong>
                          <div className={styles.muted}>
                            {s.template === 'maintenance_monthly'
                              ? t('reports.templateMaintenanceMonthly', {
                                  defaultValue: 'Maintenance costs (monthly)',
                                })
                              : t('reports.templateExecutive', { defaultValue: 'Executive summary' })}
                            {' · '}
                            {s.cadence === 'daily'
                              ? t('reports.cadenceDaily')
                              : s.cadence === 'monthly'
                                ? t('reports.cadenceMonthly', { defaultValue: 'monthly' })
                                : t('reports.cadenceWeekly')}
                            {' · '}
                            {s.locale}
                            {' · '}
                            {(s.recipients || []).map(formatRecipient).join(', ')}
                            {s.nextRunAt
                              ? ` · ${t('reports.next')} ${new Date(s.nextRunAt).toLocaleString()}`
                              : ''}
                          </div>
                        </div>
                        <div className={styles.stopActions}>
                          {(() => {
                            const actions: RowAction[] = [];
                            if (onRun) {
                              actions.push({
                                id: 'run',
                                label: t('reports.runNow'),
                                icon: 'play',
                                tone: 'accent',
                                onClick: () => onRun(s.id),
                              });
                            }
                            if (onDelete) {
                              actions.push({
                                id: 'delete',
                                label: t('common.delete'),
                                icon: 'trash',
                                tone: 'danger',
                                onClick: () => onDelete(s.id),
                              });
                            }
                            return actions.length > 0 ? <RowActions actions={actions} /> : null;
                          })()}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <h2 className={styles.sectionTitle} style={{ marginTop: 24 }}>
                  {t('reports.recentRuns')}
                </h2>
                {runs.length === 0 ? (
                  <EmptyState
                    title={t('reports.emptyRuns')}
                    icon="scroll-text"
                    className={styles.sectionEmpty}
                  />
                ) : (
                  <ul className={styles.exceptionList}>
                    {runs.map((r) => (
                      <li key={r.id} className={styles.exceptionItem}>
                        <div>
                          <strong>{r.subject || r.id}</strong>
                          <div className={styles.muted}>
                            {runStatusLabel(t, r.status)}
                            {r.createdAt ? ` · ${new Date(r.createdAt).toLocaleString()}` : ''}
                            {r.status === 'failed' && r.error
                              ? ` · ${
                                  r.error === 'smtp_not_configured'
                                    ? t('reports.errorSmtp', {
                                        defaultValue: 'Email not configured (SMTP)',
                                      })
                                    : r.error === 'no_recipients_sent'
                                      ? t('reports.errorNoRecipients', {
                                          defaultValue: 'No recipients sent',
                                        })
                                      : r.error
                                }`
                              : ''}
                          </div>
                        </div>
                        {onViewRun && r.status === 'ready' ? (
                          <RowActions
                            actions={[
                              {
                                id: 'view',
                                label: t('reports.viewHtml'),
                                icon: 'eye',
                                tone: 'accent',
                                onClick: () => {
                                  setShowPreview(true);
                                  onViewRun(r.id);
                                },
                              },
                            ]}
                          />
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
