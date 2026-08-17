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
  vehiclePlate?: string;
  driverName?: string;
  nextEta?: string;
  onSelect?: () => void;
}

export interface OverviewViewProps {
  stats: StatCard[];
  trend: number[];
  statusSegments: StatusSegment[];
  vehicles: Vehicle[];
  activeTrips: OverviewActiveTripRow[];
  activeJobs?: OverviewActiveJobRow[];
  recentAlerts: OverviewAlert[];
  quickActions?: OverviewQuickAction[];
  subtitle?: string;
  mapFooter?: string;
  trendTitle?: string;
  trendCaption?: string;
  trendValue?: string;
  trendDelta?: string;
  trendAxis?: [string, string, string];
  /** Starter / plans without `analytics` entitlement — hide fake zero charts. */
  analyticsPlanRequired?: boolean;
  onOpenMap?: () => void;
  onOpenTrips?: () => void;
  onOpenJobs?: () => void;
  onOpenAlerts?: () => void;
  onOpenAlert?: (a: OverviewAlert) => void;
  onVehicleSelect?: (v: Vehicle) => void;
  onOpenBilling?: () => void;
  onboardingBanner?: {
    completed: number;
    total: number;
    ready: boolean;
  } | null;
  onOpenOnboarding?: () => void;
  dueSoon?: {
    workOrders: number;
    complianceDocs: number;
  } | null;
  onOpenMaintenance?: () => void;
  onOpenCompliance?: () => void;
}

function statDeltaClass(tone: StatCard['tone']): string {
  if (tone === 'good') return styles.statDeltaGood;
  if (tone === 'bad') return styles.statDeltaBad;
  return styles.statDeltaNeutral;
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
  quickActions = [],
  subtitle,
  mapFooter,
  trendTitle,
  trendCaption,
  trendValue = '8,930',
  trendDelta,
  trendAxis,
  analyticsPlanRequired = false,
  onOpenMap,
  onOpenTrips,
  onOpenJobs,
  onOpenAlerts,
  onOpenAlert,
  onVehicleSelect,
  onOpenBilling,
  onboardingBanner,
  onOpenOnboarding,
  dueSoon,
  onOpenMaintenance,
  onOpenCompliance,
}: OverviewViewProps) {
  const { t: tr } = useTranslation();
  const resolvedSubtitle = subtitle ?? tr('overview.subtitleDefault');
  const resolvedMapFooter = mapFooter ?? tr('overview.mapFooter');
  const resolvedTrendTitle = trendTitle ?? tr('overview.trendTitle');
  const resolvedTrendCaption = trendCaption ?? tr('overview.trendCaption');
  const resolvedTrendDelta = trendDelta ?? tr('overview.trendDelta');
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
  const showOnboarding = Boolean(
    onboardingBanner && !onboardingBanner.ready && onOpenOnboarding,
  );
  const showDueSoon = Boolean(
    dueSoon && (dueSoon.workOrders > 0 || dueSoon.complianceDocs > 0),
  );
  const billingAction = onOpenBilling ? (
    <Button variant="primary" onClick={onOpenBilling}>
      {tr('overview.openBilling')}
    </Button>
  ) : null;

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

      {showOnboarding || showDueSoon ? (
        <div className={`${styles.bannerWarn} ${styles.attentionBar}`}>
          {showOnboarding && showDueSoon ? (
            <span className={styles.attentionChip}>{tr('overview.needsAttention')}</span>
          ) : null}
          {showOnboarding && onboardingBanner ? (
            <>
              <strong>{tr('overview.onboarding')}</strong>
              <span className={styles.muted}>
                {tr('overview.stepsComplete', {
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
          {showDueSoon && dueSoon ? (
            <>
              {showOnboarding ? <span className={styles.attentionSep} aria-hidden="true" /> : null}
              <strong>{tr('overview.dueSoonTitle')}</strong>
              <span className={styles.muted}>
                {tr('overview.dueSoonDetail', {
                  workOrders: dueSoon.workOrders,
                  docs: dueSoon.complianceDocs,
                })}
              </span>
              {dueSoon.workOrders > 0 && onOpenMaintenance ? (
                <Button
                  variant="secondary"
                  onClick={onOpenMaintenance}
                  className={styles.attentionBarAction}
                >
                  {tr('overview.dueSoonMaintenance')}
                </Button>
              ) : null}
              {dueSoon.complianceDocs > 0 && onOpenCompliance ? (
                <Button
                  variant="secondary"
                  onClick={onOpenCompliance}
                  className={styles.attentionBarAction}
                >
                  {tr('overview.dueSoonCompliance')}
                </Button>
              ) : null}
            </>
          ) : null}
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
      ) : (
        <div className={styles.statsGrid}>
          {stats.map((s) => (
            <div key={s.label} className={styles.statCard}>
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
            </div>
          ))}
        </div>
      )}

      <div className={styles.twoCol}>
        <div className={styles.colStack}>
          <Panel
            noBodyPadding
            header={
              <div className={styles.ovPanelHead}>
                <div className={styles.ovPanelHeadStart}>
                  <span className={styles.sectionTitle}>{tr('overview.livePositions')}</span>
                  <span className={styles.ovPanelHeadMeta}>
                    {countSplit.split
                      ? tr('overview.inViewOfFleet', {
                          inView: countSplit.inView,
                          fleet: countSplit.fleet,
                        })
                      : tr('overview.trackedCount', { count: fleet })}
                  </span>
                </div>
                <SectionLink onClick={onOpenMap}>{tr('overview.openLiveMap')}</SectionLink>
              </div>
            }
          >
            <FleetMapCanvas
              height={288}
              vehicles={vehicles}
              onVehicleSelect={onVehicleSelect}
              footer={resolvedMapFooter}
            />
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
                  <div>
                    <div className={styles.sectionTitle}>{resolvedTrendTitle}</div>
                    <div className={styles.trendCaption}>{resolvedTrendCaption}</div>
                  </div>
                  <div className={styles.trendValueBlock}>
                    <div className={`${styles.serifNum} ${styles.trendValue}`}>{trendValue}</div>
                    <div className={styles.trendDelta}>{resolvedTrendDelta}</div>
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
            </Panel>
          )}

          <Panel
            noBodyPadding
            title={tr('overview.activeJobs')}
            action={<SectionLink onClick={onOpenJobs}>{tr('overview.allJobs')}</SectionLink>}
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
                      return (
                        <tr
                          key={j.id}
                          onClick={j.onSelect}
                          className={j.onSelect ? styles.ovTrClickable : undefined}
                        >
                          <td className={`${styles.ovTd} ${styles.ovTdStrong}`}>{j.reference}</td>
                          <td className={`${styles.ovTd} ${styles.ovTdMuted}`}>
                            {j.customerName || '—'}
                          </td>
                          <td className={`${styles.ovTd} ${styles.ovTdMono}`}>
                            {j.vehiclePlate || '—'}
                          </td>
                          <td className={`${styles.ovTd} ${styles.ovTdMuted}`}>
                            {j.driverName || '—'}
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

          {!analyticsPlanRequired ? (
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
                    <div key={d.label} className={styles.statusLegendRow}>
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
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          )}

          <Panel
            noBodyPadding
            title={tr('overview.recentAlerts')}
            action={<SectionLink onClick={onOpenAlerts}>{tr('overview.viewAll')}</SectionLink>}
          >
            {recentAlerts.length === 0 ? (
              <div className={styles.ovTdEmpty} style={{ padding: '1rem' }}>
                {tr('overview.noRecentAlerts')}
              </div>
            ) : (
              recentAlerts.map((a, i) => {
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
              })
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
