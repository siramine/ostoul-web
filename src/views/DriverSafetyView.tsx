import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { PlanUpgradeEmpty } from '../components/billing/PlanUpgradeEmpty';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { StatusPill } from '../components/ui/Badge';
import { Icon } from '../lib/icons';
import styles from './views.module.css';

export type DriverSafetyTab = 'overview' | 'coaching';

export interface SafetyScoreExplanation {
  formula?: string;
  coachingThreshold?: number;
  narrative?: string;
  totalDeduction?: number;
  score?: number | null;
  lines?: Array<{
    type: string;
    count: number;
    cap: number;
    weight: number;
    points: number;
  }>;
}

export interface FleetSafetySummaryData {
  date: string;
  driversScored: number;
  driversActive: number;
  averageScore?: number | null;
  medianScore?: number | null;
  belowThreshold: number;
  bands: { excellent: number; good: number; fair: number; poor: number };
  components: {
    overspeed: number;
    harshBraking: number;
    idleTimeout: number;
    deduction: number;
  };
  coaching: {
    open: number;
    acknowledged: number;
    done: number;
    dismissed: number;
    slaBreached: number;
    slaDueSoon: number;
    acknowledgeSlaHours: number;
    completeSlaHours: number;
  };
  lowestScores: Array<{
    driverId: string;
    name?: string;
    score: number;
    date: string;
  }>;
  explanation: SafetyScoreExplanation;
  updatedAt?: string;
}

export interface CoachingQueueRow {
  id: string;
  driverId: string;
  driverName?: string;
  alertId?: string;
  status: string;
  scoreDate?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  sla: {
    acknowledgeDueAt?: string;
    completeDueAt?: string;
    state: string;
    phase: string;
  };
}

export interface DriverSafetyViewProps {
  tab: DriverSafetyTab;
  onTabChange: (tab: DriverSafetyTab) => void;
  loading?: boolean;
  planRequired?: boolean;
  summary?: FleetSafetySummaryData | null;
  coaching?: CoachingQueueRow[];
  coachingLoading?: boolean;
  coachingStatusFilter?: string;
  coachingSlaFilter?: string;
  onCoachingStatusFilter?: (status: string) => void;
  onCoachingSlaFilter?: (sla: string) => void;
  canWrite?: boolean;
  onPatchCoaching?: (id: string, status: string) => void;
  onOpenDriver?: (driverId: string) => void;
  onOpenAlert?: (alertId: string) => void;
  onOpenBilling?: () => void;
}

function slaColors(state: string): { color: string; bg: string } {
  if (state === 'breached') return { color: 'var(--red)', bg: 'var(--red-subtle, #fee2e2)' };
  if (state === 'due_soon') return { color: 'var(--amber)', bg: 'var(--amber-subtle, #fef3c7)' };
  if (state === 'ok') return { color: 'var(--green)', bg: 'var(--green-subtle, #dcfce7)' };
  return { color: 'var(--muted)', bg: 'var(--surface-2)' };
}

function statusColors(status: string): { color: string; bg: string } {
  if (status === 'done') return { color: 'var(--green)', bg: 'var(--green-subtle, #dcfce7)' };
  if (status === 'dismissed') return { color: 'var(--muted)', bg: 'var(--surface-2)' };
  if (status === 'acknowledged') return { color: 'var(--accent)', bg: 'var(--accent-subtle)' };
  return { color: 'var(--amber)', bg: 'var(--amber-subtle, #fef3c7)' };
}

function scoreTone(score: number): string {
  if (score >= 90) return 'var(--green)';
  if (score >= 70) return 'var(--accent)';
  if (score >= 50) return 'var(--amber)';
  return 'var(--red)';
}

export function DriverSafetyView({
  tab,
  onTabChange,
  loading,
  planRequired,
  summary,
  coaching = [],
  coachingLoading,
  coachingStatusFilter = '',
  coachingSlaFilter = '',
  onCoachingStatusFilter,
  onCoachingSlaFilter,
  canWrite,
  onPatchCoaching,
  onOpenDriver,
  onOpenAlert,
  onOpenBilling,
}: DriverSafetyViewProps) {
  const { t } = useTranslation();

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('driverSafety.title')} subtitle={t('driverSafety.subtitle')} />
        <div className={styles.jobsBody}>
          <PlanUpgradeEmpty
            title={t('driverSafety.planRequired')}
            hint={t('driverSafety.planHint')}
            entitlement="driver_safety"
            icon="shield-alert"
            onOpenBilling={onOpenBilling}
          />
        </div>
      </div>
    );
  }

  const tabOptions = [
    { value: 'overview' as const, label: t('driverSafety.tabOverview') },
    { value: 'coaching' as const, label: t('driverSafety.tabCoaching') },
  ];

  return (
    <div className={styles.pageFull}>
      <PageHeader title={t('driverSafety.title')} subtitle={t('driverSafety.subtitle')} />
      <div className={styles.jobsBody}>
        <SegmentedControl
          value={tab}
          onChange={(v) => onTabChange(v as DriverSafetyTab)}
          options={tabOptions}
        />

        {tab === 'overview' ? (
          loading && !summary ? (
            <EmptyState title={t('driverSafety.loading')} icon="shield-alert" />
          ) : !summary ? (
            <EmptyState
              title={t('driverSafety.emptyTitle')}
              hint={t('driverSafety.emptyHint')}
              icon="shield-alert"
            />
          ) : (
            <>
              <div className={styles.triageSummaryStrip}>
                <div className={styles.triageSummaryCard}>
                  <div className={styles.triageSummaryLabel}>{t('driverSafety.kpi.avgScore')}</div>
                  <div className={styles.triageSummaryValue}>
                    {summary.averageScore == null ? '—' : summary.averageScore}
                  </div>
                </div>
                <div className={styles.triageSummaryCard}>
                  <div className={styles.triageSummaryLabel}>{t('driverSafety.kpi.scored')}</div>
                  <div className={styles.triageSummaryValue}>
                    {summary.driversScored}
                    <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 500 }}>
                      {' '}
                      / {summary.driversActive}
                    </span>
                  </div>
                </div>
                <div className={styles.triageSummaryCard}>
                  <div className={styles.triageSummaryLabel}>{t('driverSafety.kpi.belowThreshold')}</div>
                  <div
                    className={styles.triageSummaryValue}
                    style={{ color: summary.belowThreshold > 0 ? 'var(--red)' : undefined }}
                  >
                    {summary.belowThreshold}
                  </div>
                </div>
                <div className={styles.triageSummaryCard}>
                  <div className={styles.triageSummaryLabel}>{t('driverSafety.kpi.openCoaching')}</div>
                  <div className={styles.triageSummaryValue}>
                    {summary.coaching.open + summary.coaching.acknowledged}
                  </div>
                </div>
                <div className={styles.triageSummaryCard}>
                  <div className={styles.triageSummaryLabel}>{t('driverSafety.kpi.slaBreached')}</div>
                  <div
                    className={styles.triageSummaryValue}
                    style={{ color: summary.coaching.slaBreached > 0 ? 'var(--red)' : undefined }}
                  >
                    {summary.coaching.slaBreached}
                  </div>
                </div>
              </div>

              <div className={styles.fuelBadgeRow} style={{ marginTop: 8 }}>
                <span className={`${styles.fuelBadge} ${styles.fuelBadgeGood}`}>
                  {t('driverSafety.band.excellent')}: {summary.bands.excellent}
                </span>
                <span className={`${styles.fuelBadge} ${styles.fuelBadgeNeutral}`}>
                  {t('driverSafety.band.good')}: {summary.bands.good}
                </span>
                <span className={`${styles.fuelBadge} ${styles.fuelBadgeWatch}`}>
                  {t('driverSafety.band.fair')}: {summary.bands.fair}
                </span>
                <span className={`${styles.fuelBadge} ${styles.fuelBadgeBad}`}>
                  {t('driverSafety.band.poor')}: {summary.bands.poor}
                </span>
                {summary.coaching.slaDueSoon > 0 ? (
                  <span className={`${styles.fuelBadge} ${styles.fuelBadgeWatch}`}>
                    {t('driverSafety.slaDueSoon', { count: summary.coaching.slaDueSoon })}
                  </span>
                ) : null}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 16,
                  marginTop: 16,
                }}
              >
                <section>
                  <h3 style={{ fontSize: 13, fontWeight: 650, margin: '0 0 8px' }}>
                    {t('driverSafety.lowestScores')}
                  </h3>
                  {summary.lowestScores.length === 0 ? (
                    <EmptyState title={t('driverSafety.noScoresToday')} icon="shield-check" />
                  ) : (
                    <div
                      style={{
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        overflow: 'hidden',
                      }}
                    >
                      {summary.lowestScores.map((row) => (
                        <button
                          key={row.driverId}
                          type="button"
                          onClick={() => onOpenDriver?.(row.driverId)}
                          style={{
                            display: 'flex',
                            width: '100%',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                            padding: '10px 14px',
                            border: 'none',
                            borderBottom: '1px solid var(--border)',
                            background: 'var(--surface)',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <span style={{ fontSize: 13, fontWeight: 600 }}>
                            {row.name || row.driverId}
                          </span>
                          <span
                            style={{
                              fontFamily: 'var(--mono)',
                              fontWeight: 700,
                              color: scoreTone(row.score),
                            }}
                          >
                            {row.score}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <h3 style={{ fontSize: 13, fontWeight: 650, margin: '0 0 8px' }}>
                    {t('driverSafety.scoreExplanation')}
                  </h3>
                  <div
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: 14,
                      background: 'var(--surface)',
                      fontSize: 12.5,
                      lineHeight: 1.5,
                      color: 'var(--text-2)',
                    }}
                  >
                    <p style={{ margin: '0 0 10px', color: 'var(--text)' }}>
                      {summary.explanation.narrative || t('driverSafety.formulaFallback')}
                    </p>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                      {t('driverSafety.slaPolicy', {
                        ack: summary.coaching.acknowledgeSlaHours,
                        complete: summary.coaching.completeSlaHours,
                      })}
                    </div>
                  </div>
                  {summary.coaching.open + summary.coaching.acknowledged > 0 ? (
                    <div style={{ marginTop: 12 }}>
                      <Button variant="secondary" onClick={() => onTabChange('coaching')}>
                        <Icon name="clipboard-list" size={14} style={{ marginRight: 6 }} />
                        {t('driverSafety.openCoachingQueue')}
                      </Button>
                    </div>
                  ) : null}
                </section>
              </div>
            </>
          )
        ) : null}

        {tab === 'coaching' ? (
          <>
            <div className={styles.alertsToolbar} style={{ marginTop: 8 }}>
              <SegmentedControl
                value={coachingStatusFilter || 'active'}
                onChange={(v) => {
                  if (v === 'active') onCoachingStatusFilter?.('');
                  else onCoachingStatusFilter?.(v);
                }}
                options={[
                  { value: 'active', label: t('driverSafety.filter.active') },
                  { value: 'open', label: t('driverSafety.filter.open') },
                  { value: 'acknowledged', label: t('driverSafety.filter.acknowledged') },
                  { value: 'done', label: t('driverSafety.filter.done') },
                ]}
              />
              <div style={{ flex: 1 }} />
              <SegmentedControl
                value={coachingSlaFilter || 'all'}
                onChange={(v) => onCoachingSlaFilter?.(v === 'all' ? '' : v)}
                options={[
                  { value: 'all', label: t('driverSafety.filter.slaAll') },
                  { value: 'breached', label: t('driverSafety.filter.slaBreached') },
                  { value: 'due_soon', label: t('driverSafety.filter.slaDueSoon') },
                ]}
              />
            </div>

            {coachingLoading && coaching.length === 0 ? (
              <EmptyState title={t('driverSafety.loading')} icon="clipboard-list" />
            ) : coaching.length === 0 ? (
              <EmptyState
                title={t('driverSafety.coachingEmpty')}
                hint={t('driverSafety.coachingEmptyHint')}
                icon="clipboard-list"
              />
            ) : (
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  overflow: 'hidden',
                  marginTop: 8,
                }}
              >
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                  <thead>
                    <tr>
                      {[
                        t('driverSafety.col.driver'),
                        t('driverSafety.col.status'),
                        t('driverSafety.col.sla'),
                        t('driverSafety.col.due'),
                        t('driverSafety.col.notes'),
                        t('driverSafety.col.actions'),
                      ].map((h) => (
                        <th
                          key={h}
                          style={{
                            padding: '9px 14px',
                            fontSize: 10,
                            fontWeight: 600,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            color: 'var(--muted)',
                            borderBottom: '1px solid var(--border)',
                            textAlign: 'left',
                          }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {coaching.map((row) => {
                      const due =
                        row.sla.phase === 'acknowledge'
                          ? row.sla.acknowledgeDueAt
                          : row.sla.phase === 'complete'
                            ? row.sla.completeDueAt
                            : undefined;
                      const actions: RowAction[] = [];
                      if (onOpenDriver) {
                        actions.push({
                          id: 'driver',
                          label: t('driverSafety.action.openDriver'),
                          icon: 'users',
                          onClick: () => onOpenDriver(row.driverId),
                        });
                      }
                      if (row.alertId && onOpenAlert) {
                        actions.push({
                          id: 'alert',
                          label: t('driverSafety.action.openAlert'),
                          icon: 'triangle-alert',
                          onClick: () => onOpenAlert(row.alertId!),
                        });
                      }
                      if (canWrite && onPatchCoaching && row.status === 'open') {
                        actions.push({
                          id: 'ack',
                          label: t('driverSafety.action.acknowledge'),
                          icon: 'check',
                          onClick: () => onPatchCoaching(row.id, 'acknowledged'),
                        });
                      }
                      if (
                        canWrite &&
                        onPatchCoaching &&
                        (row.status === 'open' || row.status === 'acknowledged')
                      ) {
                        actions.push({
                          id: 'done',
                          label: t('driverSafety.action.done'),
                          icon: 'check',
                          onClick: () => onPatchCoaching(row.id, 'done'),
                        });
                      }
                      return (
                        <tr key={row.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '12px 14px', fontWeight: 600 }}>
                            {row.driverName || row.driverId}
                            {row.scoreDate ? (
                              <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 500 }}>
                                {row.scoreDate}
                              </div>
                            ) : null}
                          </td>
                          <td style={{ padding: '12px 14px' }}>
                            {(() => {
                              const sc = statusColors(row.status);
                              return (
                                <StatusPill
                                  label={t(`driverSafety.status.${row.status}`, {
                                    defaultValue: row.status,
                                  })}
                                  color={sc.color}
                                  background={sc.bg}
                                />
                              );
                            })()}
                          </td>
                          <td style={{ padding: '12px 14px' }}>
                            {(() => {
                              const sc = slaColors(row.sla.state);
                              return (
                                <StatusPill
                                  label={t(`driverSafety.sla.${row.sla.state}`, {
                                    defaultValue: row.sla.state,
                                  })}
                                  color={sc.color}
                                  background={sc.bg}
                                />
                              );
                            })()}
                          </td>
                          <td
                            style={{
                              padding: '12px 14px',
                              fontFamily: 'var(--mono)',
                              fontSize: 11.5,
                            }}
                          >
                            {due ? new Date(due).toLocaleString() : '—'}
                          </td>
                          <td style={{ padding: '12px 14px', color: 'var(--text-2)', maxWidth: 220 }}>
                            {row.notes || '—'}
                          </td>
                          <td style={{ padding: '12px 14px' }}>
                            {actions.length ? <RowActions actions={actions} /> : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
