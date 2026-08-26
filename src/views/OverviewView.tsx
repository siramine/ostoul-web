import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconName } from '../lib/icons';
import type {
  ActiveTrip,
  OverviewAlert,
  StatCard,
  StatusSegment,
  Vehicle,
} from '../data/types';
import { DonutChart, TrendChart } from '../lib/charts';
import { Icon } from '../lib/icons';
import { jobMeta, sevMeta } from '../lib/meta';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { Panel } from '../components/ui/Panel';
import { StatusPill } from '../components/ui/Badge';
import { fleetCountSplit, fleetSize, overviewDonutCenter, positionedCount } from '../lib/fleet';
import type { HubSpendSummary } from '../lib/reportingHubReconciliation';
import { formatHubPeriod } from '../lib/reportingHubReconciliation';
import { FleetMapCanvas, SectionLink } from './shared';
import styles from './views.module.css';

export interface OverviewQuickAction {
  label: string;
  icon: IconName;
  onSelect: () => void;
}

/** @deprecated Prefer OverviewQuickAction */
export type QuickAction = OverviewQuickAction;

export interface OverviewActiveTripRow extends ActiveTrip {
  route: string;
  onSelect?: () => void;
}

export interface OverviewActiveJobRow {
  id: string;
  reference: string;
  customerName: string;
  status: string;
  priority?: string;
  vehiclePlate?: string;
  driverName?: string;
  vehicleId?: string;
  driverId?: string;
  nextEta?: string;
  onSelect?: () => void;
}

export interface OverviewPulse {
  openAlerts: number;
  exceptions: number;
  unreadInbox: number;
  offline: number;
  lateStops: number;
}

export interface OverviewActionItem {
  id: string;
  kind: 'alert' | 'exception' | 'inbox';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  subtitle: string;
  actionHint: string;
  onSelect: () => void;
}

export interface OverviewTrendMeta {
  deltaPct?: number;
  min?: number;
  max?: number;
  latest?: number;
}

export interface OverviewViewProps {
  stats: StatCard[];
  trend: number[];
  statusSegments: StatusSegment[];
  vehicles: Vehicle[];
  activeTrips: OverviewActiveTripRow[];
  activeJobs?: OverviewActiveJobRow[];
  recentAlerts: OverviewAlert[];
  actionQueue?: OverviewActionItem[];
  pulse?: OverviewPulse | null;
  trendMeta?: OverviewTrendMeta;
  quickActions?: OverviewQuickAction[];
  subtitle?: string;
  mapFooter?: string;
  trendTitle?: string;
  trendCaption?: string;
  trendValue?: string;
  trendDelta?: string;
  trendAxis?: [string, string, string];
  analyticsPlanRequired?: boolean;
  onOpenMap?: () => void;
  onOpenTrips?: () => void;
  onOpenJobs?: () => void;
  onOpenAlerts?: () => void;
  onOpenExceptions?: () => void;
  onOpenInbox?: () => void;
  onOpenReliability?: () => void;
  onOpenAlert?: (a: OverviewAlert) => void;
  onVehicleSelect?: (v: Vehicle) => void;
  onOpenBilling?: () => void;
  onboardingBanner?: {
    completed: number;
    total: number;
    ready: boolean;
    percentComplete?: number;
  } | null;
  onOpenOnboarding?: () => void;
  dueSoon?: {
    workOrders: number;
    complianceDocs: number;
  } | null;
  onOpenMaintenance?: () => void;
  onOpenCompliance?: () => void;
  onOpenReportingHub?: () => void;
  hubSpendSummary?: HubSpendSummary | null;
  /** Live-map clustering preference (same as Map view). */
  cluster?: boolean;
}

function statDeltaClass(tone: StatCard['tone']): string {
  if (tone === 'good') return styles.statDeltaGood;
  if (tone === 'bad') return styles.statDeltaBad;
  return styles.statDeltaNeutral;
}

function statCardToneClass(tone: StatCard['tone']): string {
  if (tone === 'bad') return styles.statCardBad;
  if (tone === 'good') return styles.statCardGood;
  return '';
}

function actionSeverityClass(severity: OverviewActionItem['severity']): string {
  if (severity === 'critical') return styles.overviewActionCritical;
  if (severity === 'warning') return styles.overviewActionWarning;
  return '';
}

export { overviewDonutCenter } from '../lib/fleet';

export function OverviewView({
  stats,
  trend,
  statusSegments,
  vehicles,
  activeTrips,
  activeJobs = [],
  recentAlerts,
  actionQueue = [],
  pulse,
  trendMeta,
  quickActions = [],
  subtitle,
  mapFooter,
  trendTitle,
  trendCaption,
  trendValue = '0',
  trendDelta,
  trendAxis,
  analyticsPlanRequired = false,
  onOpenMap,
  onOpenTrips,
  onOpenJobs,
  onOpenAlerts,
  onOpenExceptions,
  onOpenInbox,
  onOpenReliability,
  onOpenAlert,
  onVehicleSelect,
  onOpenBilling,
  onboardingBanner,
  onOpenOnboarding,
  dueSoon,
  onOpenMaintenance,
  onOpenCompliance,
  onOpenReportingHub,
  hubSpendSummary,
  cluster = true,
}: OverviewViewProps) {
  const { t: tr, i18n } = useTranslation();
  const resolvedSubtitle = subtitle ?? tr('overview.subtitleDefault');
  const resolvedMapFooter = mapFooter ?? tr('overview.mapFooter');
  const resolvedTrendTitle = trendTitle ?? tr('overview.trendTitle');
  const resolvedTrendCaption = trendCaption ?? tr('overview.trendCaption');
  const resolvedTrendAxis = trendAxis ?? ([
    tr('overview.trendAxisPast'),
    tr('overview.trendAxisMid'),
    tr('overview.trendAxisToday'),
  ] as [string, string, string]);
  const distTotal = statusSegments.reduce((a, s) => a + s.count, 0);
  const fleet = fleetSize(vehicles);
  const inView = positionedCount(vehicles);
  const countSplit = fleetCountSplit(inView, fleet);
  const donut = overviewDonutCenter(statusSegments);
  const offlineCount =
    statusSegments.find((s) => s.label.toLowerCase() === 'offline')?.count ?? 0;
  const movingCount =
    statusSegments.find((s) => s.label.toLowerCase() === 'moving')?.count ?? 0;

  const showOnboarding = Boolean(
    onboardingBanner && !onboardingBanner.ready && onOpenOnboarding,
  );
  const showDueSoon = Boolean(
    dueSoon && (dueSoon.workOrders > 0 || dueSoon.complianceDocs > 0),
  );

  const jobStats = useMemo(() => {
    let inProgress = 0;
    let needsAssignment = 0;
    let highPriority = 0;
    for (const j of activeJobs) {
      const st = String(j.status).toLowerCase();
      if (st === 'in_progress') inProgress += 1;
      if (String(j.priority).toLowerCase() === 'high') highPriority += 1;
      const missingDriver = !j.driverName && !j.driverId;
      const missingVehicle = !j.vehiclePlate && !j.vehicleId;
      if (['assigned', 'in_progress', 'unassigned'].includes(st) && (missingDriver || missingVehicle)) {
        needsAssignment += 1;
      }
    }
    return { inProgress, needsAssignment, highPriority };
  }, [activeJobs]);

  const pulseTotal = pulse
    ? pulse.openAlerts +
      pulse.exceptions +
      pulse.unreadInbox +
      pulse.lateStops +
      (pulse.offline > 0 ? 1 : 0)
    : 0;

  const trendDeltaLabel =
    trendDelta ??
    (trendMeta?.deltaPct != null
      ? tr('overview.trendDeltaVsPrior', {
          pct: Math.abs(trendMeta.deltaPct),
          dir:
            trendMeta.deltaPct >= 0
              ? tr('overview.trendDeltaUp')
              : tr('overview.trendDeltaDown'),
        })
      : '');

  const billingAction = onOpenBilling ? (
    <Button variant="primary" onClick={onOpenBilling}>
      {tr('overview.openBilling')}
    </Button>
  ) : null;

  const pulseItems = pulse
    ? [
        {
          key: 'alerts',
          label: tr('overview.pulse.alerts'),
          value: pulse.openAlerts,
          onClick: onOpenAlerts,
          warn: pulse.openAlerts > 0,
        },
        {
          key: 'exceptions',
          label: tr('overview.pulse.exceptions'),
          value: pulse.exceptions,
          onClick: onOpenExceptions,
          warn: pulse.exceptions > 0,
        },
        {
          key: 'inbox',
          label: tr('overview.pulse.inbox'),
          value: pulse.unreadInbox,
          onClick: onOpenInbox,
          warn: pulse.unreadInbox > 0,
        },
        {
          key: 'offline',
          label: tr('overview.pulse.offline'),
          value: pulse.offline,
          onClick: onOpenReliability ?? onOpenMap,
          warn: pulse.offline > 0 && movingCount === 0,
        },
        {
          key: 'late',
          label: tr('overview.pulse.lateStops'),
          value: pulse.lateStops,
          onClick: onOpenJobs ?? onOpenExceptions,
          warn: pulse.lateStops > 0,
        },
      ].filter((item) => item.value > 0 || item.key === 'alerts')
    : [];

  const queueItems = actionQueue.length > 0 ? actionQueue : [];

  return (
    <div className={styles.page}>
      <PageHeader
        className={styles.overviewPageHeader}
        title={tr('overview.title')}
        subtitle={resolvedSubtitle}
        actions={
          quickActions.length > 0 ? (
            <>
              {quickActions.map((qa) => (
                <Button key={qa.label} variant="secondary" onClick={qa.onSelect}>
                  <Icon name={qa.icon} size={14} className={styles.btnIconLeft} />
                  {qa.label}
                </Button>
              ))}
            </>
          ) : undefined
        }
      />

      {showOnboarding ? (
        <div className={`${styles.bannerWarn} ${styles.attentionBar}`}>
          <span className={styles.attentionChip}>{tr('overview.needsAttention')}</span>
          {onboardingBanner ? (
            <>
              <strong>{tr('overview.onboarding')}</strong>
              <span className={styles.muted}>
                {typeof onboardingBanner.percentComplete === 'number'
                  ? tr('overview.onboardingProgress', {
                      percent: onboardingBanner.percentComplete,
                      completed: onboardingBanner.completed,
                      total: onboardingBanner.total,
                    })
                  : tr('overview.stepsComplete', {
                      completed: onboardingBanner.completed,
                      total: onboardingBanner.total,
                    })}
              </span>
              <Button
                variant="secondary"
                onClick={onOpenOnboarding}
                className={styles.attentionBarAction}
              >
                {tr('overview.continueSetup')}
              </Button>
            </>
          ) : null}
        </div>
      ) : null}

      {pulse && pulseItems.length > 0 ? (
        <div className={styles.overviewPulseStrip}>
          <div className={styles.overviewPulseLead}>
            <span className={styles.overviewPulseTitle}>
              {pulseTotal > 0
                ? tr('overview.pulse.title', { count: pulseTotal })
                : tr('overview.pulse.allClear')}
            </span>
            {showDueSoon && dueSoon ? (
              <span className={`${styles.fuelBadge} ${styles.fuelBadgeWatch}`}>
                {dueSoon.workOrders > 0
                  ? tr('overview.pulse.dueMaintenance', { count: dueSoon.workOrders })
                  : null}
                {dueSoon.workOrders > 0 && dueSoon.complianceDocs > 0 ? ' · ' : null}
                {dueSoon.complianceDocs > 0
                  ? tr('overview.pulse.dueCompliance', { count: dueSoon.complianceDocs })
                  : null}
              </span>
            ) : null}
          </div>
          <div className={styles.overviewPulseChips}>
            {pulseItems.map((item) => (
              <button
                key={item.key}
                type="button"
                className={[
                  styles.overviewPulseChip,
                  item.warn ? styles.overviewPulseChipWarn : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={item.onClick}
                disabled={!item.onClick}
              >
                <span className={styles.overviewPulseChipLabel}>{item.label}</span>
                <span className={styles.overviewPulseChipValue}>{item.value}</span>
              </button>
            ))}
            {showDueSoon && dueSoon ? (
              <>
                {dueSoon.workOrders > 0 && onOpenMaintenance ? (
                  <button
                    type="button"
                    className={styles.overviewPulseChip}
                    onClick={onOpenMaintenance}
                  >
                    {tr('overview.dueSoonMaintenance')}
                  </button>
                ) : null}
                {dueSoon.complianceDocs > 0 && onOpenCompliance ? (
                  <button
                    type="button"
                    className={styles.overviewPulseChip}
                    onClick={onOpenCompliance}
                  >
                    {tr('overview.dueSoonCompliance')}
                  </button>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
      ) : null}

      {analyticsPlanRequired ? (
        <div className={`${styles.bannerWarn} ${styles.onboardingBanner}`}>
          <strong>{tr('overview.planRequired')}</strong>
          <span className={`${styles.muted} ${styles.onboardingBannerDetail}`}>
            {tr('overview.planHint')}
          </span>
          {onOpenBilling ? (
            <Button
              variant="secondary"
              onClick={onOpenBilling}
              className={styles.onboardingBannerAction}
            >
              {tr('overview.openBilling')}
            </Button>
          ) : null}
        </div>
      ) : onOpenReportingHub ? (
        <div
          className={styles.triageSummaryStrip}
          style={{ marginBottom: 14, borderRadius: 12, alignItems: 'center' }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            {hubSpendSummary ? (
              <>
                <div className={styles.triageSummaryLabel}>{tr('reports.hub.totalCost')}</div>
                <div className={styles.triageSummaryValue}>
                  {hubSpendSummary.totalCostMad.toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}{' '}
                  {hubSpendSummary.currency}
                </div>
                <p className={styles.muted} style={{ margin: '6px 0 0', fontSize: 12 }}>
                  {tr('reports.hub.overviewReconciliationHint', {
                    fuel: hubSpendSummary.fuelCostMad.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    }),
                    maintenance:
                      hubSpendSummary.maintenanceCostMad != null
                        ? hubSpendSummary.maintenanceCostMad.toLocaleString(undefined, {
                            maximumFractionDigits: 0,
                          })
                        : '—',
                    currency: hubSpendSummary.currency,
                    period: formatHubPeriod(
                      hubSpendSummary.periodStart,
                      hubSpendSummary.periodEnd,
                      i18n.language,
                    ),
                  })}
                </p>
              </>
            ) : (
              <p className={styles.muted} style={{ margin: 0, fontSize: 13 }}>
                {tr('reports.hub.overviewHubHint')}
              </p>
            )}
          </div>
          <SectionLink onClick={onOpenReportingHub}>{tr('reports.hub.viewInHub')}</SectionLink>
        </div>
      ) : null}

      {!analyticsPlanRequired ? (
        <div className={styles.statsGrid}>
          {stats.map((s) => {
            const cardClass = [
              styles.statCard,
              statCardToneClass(s.tone),
              s.onClick ? styles.statCardClickable : '',
            ]
              .filter(Boolean)
              .join(' ');
            const inner = (
              <>
                <div className={styles.statCardHead}>
                  <span className={styles.statLabel}>
                    {tr(s.label, { defaultValue: s.label })}
                  </span>
                  <Icon name={s.icon} size={15} className={styles.statCardIcon} />
                </div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>{s.value}</span>
                  {s.unit ? <span className={styles.statUnit}>{s.unit}</span> : null}
                </div>
                {s.delta || s.note ? (
                  <div className={styles.statDeltaRow}>
                    {s.delta ? (
                      <span className={[styles.statDelta, statDeltaClass(s.tone)].join(' ')}>
                        <Icon name={s.dir === 'up' ? 'trending-up' : 'trending-down'} size={13} />
                        {s.delta}
                      </span>
                    ) : null}
                    {s.note ? (
                      <span className={styles.statNote}>
                        {tr(s.note, { defaultValue: s.note })}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </>
            );
            return s.onClick ? (
              <button key={s.label} type="button" className={cardClass} onClick={s.onClick}>
                {inner}
              </button>
            ) : (
              <div key={s.label} className={cardClass}>
                {inner}
              </div>
            );
          })}
        </div>
      ) : null}

      <div className={styles.twoCol}>
        <div className={styles.colStack}>
          <Panel
            noBodyPadding
            header={
              <div className={styles.ovPanelHead}>
                <div className={styles.ovPanelHeadStart}>
                  <span className={styles.sectionTitle}>{tr('overview.livePositions')}</span>
                  <div className={styles.panelHeadMetaRow}>
                    {countSplit.split ? (
                      <>
                        <span>{tr('overview.inViewLabel', { count: countSplit.inView })}</span>
                        <span>{tr('overview.inFleetLabel', { count: countSplit.fleet })}</span>
                      </>
                    ) : (
                      <span>{tr('overview.trackedCount', { count: fleet })}</span>
                    )}
                    {offlineCount > 0 ? (
                      <span>{tr('overview.offlineCount', { count: offlineCount })}</span>
                    ) : null}
                  </div>
                </div>
                <SectionLink onClick={onOpenMap}>{tr('overview.openLiveMap')}</SectionLink>
              </div>
            }
          >
            {offlineCount === fleet && fleet > 0 && movingCount === 0 ? (
              <div className={styles.overviewMapCallout}>
                <strong>{tr('overview.mapNoLiveTitle')}</strong>
                <span className={styles.muted}>{tr('overview.mapNoLiveHint')}</span>
                {onOpenReliability ? (
                  <Button variant="secondary" onClick={onOpenReliability}>
                    {tr('overview.openReliability')}
                  </Button>
                ) : null}
              </div>
            ) : null}
            <FleetMapCanvas
              height={288}
              vehicles={vehicles}
              onVehicleSelect={onVehicleSelect}
              footer={resolvedMapFooter}
              cluster={cluster}
            />
          </Panel>

          <Panel
            noBodyPadding
            header={
              <div className={styles.ovPanelHead}>
                <div className={styles.ovPanelHeadStart}>
                  <span className={styles.sectionTitle}>{tr('overview.activeJobs')}</span>
                  {activeJobs.length > 0 ? (
                    <div className={styles.panelHeadMetaRow}>
                      <span>
                        {tr('overview.jobsInProgress', { count: jobStats.inProgress })}
                      </span>
                      <span>
                        {tr('overview.jobsNeedsAssignment', {
                          count: jobStats.needsAssignment,
                        })}
                      </span>
                      <span>
                        {tr('overview.jobsHighPriority', { count: jobStats.highPriority })}
                      </span>
                    </div>
                  ) : null}
                </div>
                <SectionLink onClick={onOpenJobs}>{tr('overview.allJobs')}</SectionLink>
              </div>
            }
          >
            <div className={styles.ovTableWrap}>
              <table className={styles.ovTable}>
                <thead>
                  <tr>
                    {[
                      tr('overview.col.reference'),
                      tr('overview.col.customer'),
                      tr('overview.col.vehicle'),
                      tr('overview.col.driver'),
                      tr('overview.col.eta'),
                      tr('overview.col.status'),
                    ].map((h) => (
                      <th key={h} className={styles.ovTh}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeJobs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className={`${styles.ovTd} ${styles.ovTdEmpty}`}>
                        {tr('overview.noActiveJobs')}
                      </td>
                    </tr>
                  ) : (
                    activeJobs.map((j) => {
                      const [, jobColor, jobBg] = jobMeta(j.status);
                      const isHigh = String(j.priority).toLowerCase() === 'high';
                      const missingDriver = !j.driverName && !j.driverId;
                      const missingVehicle = !j.vehiclePlate && !j.vehicleId;
                      const needsAttention =
                        isHigh ||
                        (['assigned', 'in_progress', 'unassigned'].includes(
                          String(j.status).toLowerCase(),
                        ) &&
                          (missingDriver || missingVehicle));
                      return (
                        <tr
                          key={j.id}
                          onClick={j.onSelect}
                          className={[
                            j.onSelect ? styles.ovTrClickable : '',
                            needsAttention ? styles.overviewJobAttentionRow : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          <td className={`${styles.ovTd} ${styles.ovTdStrong}`}>
                            {j.reference}
                            {isHigh ? (
                              <span className={`${styles.fuelBadge} ${styles.fuelBadgeBad}`}>
                                {tr('overview.priorityHigh')}
                              </span>
                            ) : null}
                          </td>
                          <td className={`${styles.ovTd} ${styles.ovTdMuted}`}>
                            {j.customerName || '—'}
                          </td>
                          <td
                            className={`${styles.ovTd} ${styles.ovTdMono}`}
                            style={missingVehicle ? { color: 'var(--warning, #b54708)' } : undefined}
                          >
                            {missingVehicle
                              ? tr('overview.missingVehicle')
                              : j.vehiclePlate || '—'}
                          </td>
                          <td
                            className={`${styles.ovTd} ${styles.ovTdMuted}`}
                            style={missingDriver ? { color: 'var(--warning, #b54708)' } : undefined}
                          >
                            {missingDriver ? tr('overview.missingDriver') : j.driverName || '—'}
                          </td>
                          <td className={`${styles.ovTd} ${styles.ovTdMuted} ${styles.ovTdSm}`}>
                            {j.nextEta || '—'}
                          </td>
                          <td className={styles.ovTd}>
                            <StatusPill
                              label={j.status.replace('_', ' ')}
                              color={jobColor}
                              background={jobBg}
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Panel>

          {analyticsPlanRequired ? (
            <Panel title={tr('overview.analyticsLockedTitle')}>
              <EmptyState
                title={tr('overview.planRequired')}
                hint={tr('overview.planHint')}
                icon="lock"
                action={billingAction}
              />
            </Panel>
          ) : (
            <Panel
              header={
                <div className={styles.ovPanelHeadTrend}>
                  <div className={styles.panelHeadStack}>
                    <div className={styles.sectionTitle}>{resolvedTrendTitle}</div>
                    <div className={styles.trendCaption}>{resolvedTrendCaption}</div>
                  </div>
                  <div className={styles.trendValueBlock}>
                    <div className={`${styles.serifNum} ${styles.trendValue}`}>{trendValue}</div>
                    {trendDeltaLabel ? (
                      <div className={styles.trendDelta}>{trendDeltaLabel}</div>
                    ) : null}
                  </div>
                </div>
              }
            >
              <TrendChart data={trend} />
              <div className={styles.trendAxis}>
                <span>{resolvedTrendAxis[0]}</span>
                <span>{resolvedTrendAxis[1]}</span>
                <span>{resolvedTrendAxis[2]}</span>
              </div>
              {trendMeta ? (
                <div className={styles.overviewTrendMeta}>
                  {trendMeta.min != null ? (
                    <span>{tr('overview.trendMin', { value: trendMeta.min })}</span>
                  ) : null}
                  {trendMeta.max != null ? (
                    <span>{tr('overview.trendMax', { value: trendMeta.max })}</span>
                  ) : null}
                  {trendMeta.latest != null ? (
                    <span>{tr('overview.trendLatest', { value: trendMeta.latest })}</span>
                  ) : null}
                </div>
              ) : null}
            </Panel>
          )}

          {!analyticsPlanRequired && activeTrips.length > 0 ? (
            <Panel
              noBodyPadding
              title={tr('overview.activeTrips')}
              action={<SectionLink onClick={onOpenTrips}>{tr('overview.allTrips')}</SectionLink>}
            >
              <div className={styles.ovTableWrap}>
                <table className={styles.ovTable}>
                  <thead>
                    <tr>
                      {[
                        tr('overview.col.vehicle'),
                        tr('overview.col.driver'),
                        tr('overview.col.route'),
                        tr('overview.col.distance'),
                        tr('overview.col.duration'),
                        tr('overview.col.status'),
                      ].map((h, i) => (
                        <th
                          key={h}
                          className={[styles.ovTh, i >= 3 && i <= 4 ? styles.ovThRight : '']
                            .filter(Boolean)
                            .join(' ')}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activeTrips.map((t) => (
                      <tr
                        key={t.plate + t.route}
                        onClick={t.onSelect}
                        className={t.onSelect ? styles.ovTrClickable : undefined}
                      >
                        <td className={`${styles.ovTd} ${styles.ovTdStrong} ${styles.ovTdMono}`}>
                          {t.plate}
                        </td>
                        <td className={`${styles.ovTd} ${styles.ovTdMuted}`}>{t.driver}</td>
                        <td className={`${styles.ovTd} ${styles.ovTdMuted}`}>{t.route}</td>
                        <td className={`${styles.ovTd} ${styles.ovTdRight} ${styles.ovTdMono}`}>
                          {t.dist}
                        </td>
                        <td
                          className={`${styles.ovTd} ${styles.ovTdRight} ${styles.ovTdMono} ${styles.ovTdMuted}`}
                        >
                          {t.dur}
                        </td>
                        <td className={styles.ovTd}>
                          <StatusPill
                            label={tr('overview.tripStatusActive')}
                            color="var(--green)"
                            background="var(--green-subtle)"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : null}
        </div>

        <div className={styles.colStack}>
          <Panel
            noBodyPadding
            title={tr('overview.actionQueue')}
            action={
              onOpenAlerts ? (
                <SectionLink onClick={onOpenAlerts}>{tr('overview.viewAll')}</SectionLink>
              ) : undefined
            }
          >
            {queueItems.length === 0 ? (
              <div className={styles.ovTdEmpty} style={{ padding: '1rem' }}>
                {tr('overview.actionQueueEmpty')}
              </div>
            ) : (
              queueItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={[styles.alertRowBtn, actionSeverityClass(item.severity)]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={item.onSelect}
                >
                  <span
                    className={styles.alertRowIcon}
                    style={{
                      color:
                        item.severity === 'critical'
                          ? 'var(--red)'
                          : item.severity === 'warning'
                            ? 'var(--amber)'
                            : 'var(--blue)',
                      background:
                        item.severity === 'critical'
                          ? 'var(--red-subtle)'
                          : item.severity === 'warning'
                            ? 'var(--amber-subtle)'
                            : 'var(--blue-subtle)',
                    }}
                  >
                    <Icon
                      name={
                        item.kind === 'exception'
                          ? 'octagon-alert'
                          : item.kind === 'inbox'
                            ? 'bell'
                            : 'triangle-alert'
                      }
                      size={14}
                    />
                  </span>
                  <div className={styles.alertRowBody}>
                    <div className={styles.alertRowTitle}>{item.title}</div>
                    <div className={styles.alertRowSub}>{item.subtitle}</div>
                    <span className={`${styles.fuelBadge} ${styles.fuelBadgeWatch}`}>
                      {item.actionHint}
                    </span>
                  </div>
                </button>
              ))
            )}
          </Panel>

          {analyticsPlanRequired ? (
            <Panel title={tr('overview.vehicleStatus')}>
              <EmptyState
                title={tr('overview.planRequired')}
                hint={tr('overview.planHint')}
                icon="lock"
                action={billingAction}
              />
            </Panel>
          ) : (
            <Panel title={tr('overview.vehicleStatus')}>
              <div className={styles.statusDonutRow}>
                <div className={styles.donutWrap}>
                  <DonutChart segments={statusSegments} />
                  <div className={styles.donutCenter}>
                    <span className={styles.donutTotal}>{donut.value}</span>
                    <span className={styles.donutLabel}>{tr(donut.labelKey)}</span>
                  </div>
                </div>
                <div className={styles.statusLegendList}>
                  {statusSegments.map((d) => (
                    <button
                      key={d.label}
                      type="button"
                      className={styles.statusLegendRowBtn}
                      onClick={onOpenMap}
                      disabled={!onOpenMap || d.count === 0}
                    >
                      <span className={styles.statusSwatch} style={{ background: d.color }} />
                      <span className={styles.statusLegendLabel}>
                        {tr(`overview.status.${d.label.toLowerCase()}`, {
                          defaultValue: d.label,
                        })}
                      </span>
                      <span className={styles.statusLegendCount}>{d.count}</span>
                      <span className={styles.statusLegendPct}>
                        {distTotal ? Math.round((d.count / distTotal) * 100) : 0}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </Panel>
          )}

          {recentAlerts.length > 0 ? (
            <Panel
              noBodyPadding
              title={tr('overview.recentAlerts')}
              action={<SectionLink onClick={onOpenAlerts}>{tr('overview.viewAll')}</SectionLink>}
            >
              {recentAlerts.map((a, i) => {
                const sm = sevMeta(a.sev);
                return (
                  <button
                    key={a.id ?? `${a.type}-${a.plate}-${i}`}
                    type="button"
                    className={styles.alertRowBtn}
                    onClick={() => (onOpenAlert ? onOpenAlert(a) : onOpenAlerts?.())}
                  >
                    <span
                      className={styles.alertRowIcon}
                      style={{ color: sm.color, background: sm.bg }}
                    >
                      <Icon name={sm.icon} size={14} />
                    </span>
                    <div className={styles.alertRowBody}>
                      <div className={styles.alertRowTitle}>{a.type}</div>
                      <div className={styles.alertRowSub}>
                        {a.plate} · {a.driver} · {a.city}
                      </div>
                    </div>
                    <span className={styles.alertRowTime}>{a.ago}</span>
                  </button>
                );
              })}
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
