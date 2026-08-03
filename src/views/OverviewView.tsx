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
import { sevMeta } from '../lib/meta';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/Panel';
import { StatusPill } from '../components/ui/Badge';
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
  onOpenMap?: () => void;
  onOpenTrips?: () => void;
  onOpenJobs?: () => void;
  onOpenAlerts?: () => void;
  onOpenAlert?: (a: OverviewAlert) => void;
  onVehicleSelect?: (v: Vehicle) => void;
  onboardingBanner?: {
    completed: number;
    total: number;
    ready: boolean;
  } | null;
  onOpenOnboarding?: () => void;
}

function deltaColor(tone: StatCard['tone']): string {
  if (tone === 'good') return 'var(--green)';
  if (tone === 'bad') return 'var(--red)';
  return 'var(--text-2)';
}

export function OverviewView({
  stats,
  trend,
  statusSegments,
  vehicles,
  activeTrips,
  activeJobs = [],
  recentAlerts,
  quickActions = [],
  subtitle = 'Live operational summary · Africa/Casablanca · updated just now',
  mapFooter = 'Stylized fleet canvas · positions simulated',
  trendTitle = 'Operational Trend',
  trendCaption = 'Trips completed · last 14 days',
  trendValue = '8,930',
  trendDelta = '▲ 11% vs. prev.',
  trendAxis = ['14d ago', '7d ago', 'Today'] as [string, string, string],
  onOpenMap,
  onOpenTrips,
  onOpenJobs,
  onOpenAlerts,
  onOpenAlert,
  onVehicleSelect,
  onboardingBanner,
  onOpenOnboarding,
}: OverviewViewProps) {
  const { t: tr } = useTranslation();
  const distTotal = statusSegments.reduce((a, s) => a + s.count, 0);
  const tracked = vehicles.slice(0, 10);
  const activeTotal = statusSegments
    .filter((s) => s.label !== 'Offline')
    .reduce((a, s) => a + s.count, 0);

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>{tr('overview.title')}</h1>
          <p className={styles.pageSubtitle}>
            {subtitle}
          </p>
        </div>
        {quickActions.length > 0 ? (
          <div className={styles.toolbar}>
            {quickActions.map((qa) => (
              <Button key={qa.label} variant="secondary" onClick={qa.onSelect}>
                <Icon name={qa.icon} size={14} style={{ marginRight: 7 }} />
                {qa.label}
              </Button>
            ))}
          </div>
        ) : null}
      </div>

      {onboardingBanner && !onboardingBanner.ready && onOpenOnboarding ? (
        <div className={styles.bannerWarn} style={{ marginBottom: 16 }}>
          <strong>{tr('overview.onboarding')}</strong>
          <span className={styles.muted} style={{ marginLeft: 8 }}>
            {tr('overview.stepsComplete', {
              completed: onboardingBanner.completed,
              total: onboardingBanner.total,
            })}
          </span>
          <Button variant="secondary" onClick={onOpenOnboarding} style={{ marginLeft: 12 }}>
            {tr('overview.continueSetup')}
          </Button>
        </div>
      ) : null}

      <div className={styles.statsGrid}>
        {stats.map((s) => (
          <div key={s.label} className={styles.statCard}>
            <div className={styles.statCardHead}>
              <span className={styles.statLabel}>{s.label}</span>
              <Icon name={s.icon} size={15} style={{ color: 'var(--muted)' }} />
            </div>
            <div className={styles.statValueRow}>
              <span className={styles.statValue}>{s.value}</span>
              {s.unit ? <span className={styles.statUnit}>{s.unit}</span> : null}
            </div>
            <div className={styles.statDeltaRow}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: deltaColor(s.tone),
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <Icon name={s.dir === 'up' ? 'trending-up' : 'trending-down'} size={13} />
                {s.delta}
              </span>
              <span className={styles.statNote}>{s.note}</span>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.twoCol}>
        <div className={styles.colStack}>
          <Panel
            noBodyPadding
            header={
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 15px',
                  borderBottom: '1px solid var(--border)',
                  width: '100%',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span className={styles.sectionTitle}>Live Positions</span>
                  <span style={{ fontSize: 11, color: 'var(--text-2)' }}>
                    {tracked.length} tracked
                  </span>
                </div>
                <SectionLink onClick={onOpenMap}>{tr('overview.openLiveMap')}</SectionLink>
              </div>
            }
          >
            <FleetMapCanvas
              height={288}
              vehicles={tracked}
              onVehicleSelect={onVehicleSelect}
              footer={mapFooter}
            />
          </Panel>

          <Panel
            header={
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 8,
                  width: '100%',
                }}
              >
                <div>
                  <div className={styles.sectionTitle}>{trendTitle}</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-2)', marginTop: 3 }}>
                    {trendCaption}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className={styles.serifNum} style={{ fontSize: 22 }}>
                    {trendValue}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--green)', fontWeight: 600 }}>
                    {trendDelta}
                  </div>
                </div>
              </div>
            }
          >
            <TrendChart data={trend} />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: 6,
                fontSize: '10.5px',
                color: 'var(--muted)',
              }}
            >
              <span>{trendAxis[0]}</span>
              <span>{trendAxis[1]}</span>
              <span>{trendAxis[2]}</span>
            </div>
          </Panel>

          <Panel
            noBodyPadding
            title={tr('overview.activeJobs')}
            action={<SectionLink onClick={onOpenJobs}>{tr('overview.allJobs')}</SectionLink>}
          >
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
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
                      <th
                        key={h}
                        style={{
                          textAlign: 'left',
                          padding: '8px 14px',
                          fontSize: 10,
                          fontWeight: 600,
                          letterSpacing: '0.06em',
                          textTransform: 'uppercase',
                          color: 'var(--muted)',
                          borderBottom: '1px solid var(--border)',
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeJobs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        style={{
                          padding: 'var(--pad-y) 14px',
                          color: 'var(--muted)',
                          borderBottom: '1px solid var(--border)',
                        }}
                      >
                        No active jobs
                      </td>
                    </tr>
                  ) : (
                    activeJobs.map((j) => (
                      <tr
                        key={j.id}
                        onClick={j.onSelect}
                        style={{ cursor: j.onSelect ? 'pointer' : undefined }}
                        onMouseEnter={(e) => {
                          if (j.onSelect) e.currentTarget.style.background = 'var(--surface-2)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = '';
                        }}
                      >
                        <td
                          style={{
                            padding: 'var(--pad-y) 14px',
                            borderBottom: '1px solid var(--border)',
                            fontWeight: 600,
                          }}
                        >
                          {j.reference}
                        </td>
                        <td
                          style={{
                            padding: 'var(--pad-y) 14px',
                            borderBottom: '1px solid var(--border)',
                            color: 'var(--text-2)',
                          }}
                        >
                          {j.customerName || '—'}
                        </td>
                        <td
                          style={{
                            padding: 'var(--pad-y) 14px',
                            borderBottom: '1px solid var(--border)',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {j.vehiclePlate || '—'}
                        </td>
                        <td
                          style={{
                            padding: 'var(--pad-y) 14px',
                            borderBottom: '1px solid var(--border)',
                            color: 'var(--text-2)',
                          }}
                        >
                          {j.driverName || '—'}
                        </td>
                        <td
                          style={{
                            padding: 'var(--pad-y) 14px',
                            borderBottom: '1px solid var(--border)',
                            color: 'var(--text-2)',
                            fontSize: 12,
                          }}
                        >
                          {j.nextEta || '—'}
                        </td>
                        <td
                          style={{
                            padding: 'var(--pad-y) 14px',
                            borderBottom: '1px solid var(--border)',
                          }}
                        >
                          <StatusPill
                            label={j.status.replace('_', ' ')}
                            color="var(--amber)"
                            background="var(--amber-subtle)"
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel
            noBodyPadding
            title={tr('overview.activeTrips')}
            action={<SectionLink onClick={onOpenTrips}>{tr('overview.allTrips')}</SectionLink>}
          >
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                <thead>
                  <tr>
                    {[
                      tr('overview.col.vehicle'),
                      tr('overview.col.driver'),
                      tr('overview.col.route'),
                      tr('overview.col.distance'),
                      tr('overview.col.duration'),
                      tr('overview.col.status'),
                    ].map(
                      (h, i) => (
                        <th
                          key={h}
                          style={{
                            textAlign: i >= 3 && i <= 4 ? 'right' : 'left',
                            padding: '8px 14px',
                            fontSize: 10,
                            fontWeight: 600,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            color: 'var(--muted)',
                            borderBottom: '1px solid var(--border)',
                          }}
                        >
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {activeTrips.map((t) => (
                    <tr
                      key={t.plate + t.route}
                      onClick={t.onSelect}
                      style={{ cursor: t.onSelect ? 'pointer' : undefined }}
                      onMouseEnter={(e) => {
                        if (t.onSelect) e.currentTarget.style.background = 'var(--surface-2)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '';
                      }}
                    >
                      <td
                        style={{
                          padding: 'var(--pad-y) 14px',
                          borderBottom: '1px solid var(--border)',
                          fontWeight: 600,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {t.plate}
                      </td>
                      <td
                        style={{
                          padding: 'var(--pad-y) 14px',
                          borderBottom: '1px solid var(--border)',
                          color: 'var(--text-2)',
                        }}
                      >
                        {t.driver}
                      </td>
                      <td
                        style={{
                          padding: 'var(--pad-y) 14px',
                          borderBottom: '1px solid var(--border)',
                          color: 'var(--text-2)',
                        }}
                      >
                        {t.route}
                      </td>
                      <td
                        style={{
                          padding: 'var(--pad-y) 14px',
                          borderBottom: '1px solid var(--border)',
                          textAlign: 'right',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {t.dist}
                      </td>
                      <td
                        style={{
                          padding: 'var(--pad-y) 14px',
                          borderBottom: '1px solid var(--border)',
                          textAlign: 'right',
                          fontVariantNumeric: 'tabular-nums',
                          color: 'var(--text-2)',
                        }}
                      >
                        {t.dur}
                      </td>
                      <td
                        style={{
                          padding: 'var(--pad-y) 14px',
                          borderBottom: '1px solid var(--border)',
                        }}
                      >
                        <StatusPill
                          label="Active"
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
        </div>

        <div className={styles.colStack}>
          <Panel title="Vehicle Status">
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div className={styles.donutWrap}>
                <DonutChart segments={statusSegments} />
                <div className={styles.donutCenter}>
                  <span className={styles.donutTotal}>{activeTotal || distTotal}</span>
                  <span
                    style={{
                      fontSize: 10,
                      color: 'var(--muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      marginTop: 2,
                    }}
                  >
                    Active
                  </span>
                </div>
              </div>
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  minWidth: 0,
                }}
              >
                {statusSegments.map((d) => (
                  <div key={d.label} className={styles.statusLegendRow}>
                    <span className={styles.statusSwatch} style={{ background: d.color }} />
                    <span
                      style={{
                        flex: 1,
                        fontSize: 12,
                        color: 'var(--text-2)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {d.label}
                    </span>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {d.count}
                    </span>
                    <span
                      style={{
                        fontSize: '10.5px',
                        color: 'var(--muted)',
                        fontVariantNumeric: 'tabular-nums',
                        width: 34,
                        textAlign: 'right',
                      }}
                    >
                      {distTotal ? Math.round((d.count / distTotal) * 100) : 0}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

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
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 8,
                      display: 'grid',
                      placeItems: 'center',
                      color: sm.color,
                      background: sm.bg,
                      flex: 'none',
                    }}
                  >
                    <Icon name={sm.icon} size={14} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {a.type}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--muted)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {a.plate} · {a.driver} · {a.city}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      color: 'var(--muted)',
                      fontVariantNumeric: 'tabular-nums',
                      flex: 'none',
                    }}
                  >
                    {a.ago}
                  </span>
                </button>
              );
            })}
          </Panel>
        </div>
      </div>
    </div>
  );
}
