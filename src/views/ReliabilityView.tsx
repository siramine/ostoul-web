import { useEffect, useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { StatusPill } from '../components/ui/Badge';
import { TablePagination } from '../components/ui/TablePagination';
import { Icon } from '../lib/icons';
import { deviceMeta, statusMeta } from '../lib/meta';
import overlayStyles from '../components/overlays/overlays.module.css';
import styles from './views.module.css';

export type ReliabilityPresenceFilter = 'all' | 'online' | 'stale' | 'offline';

export interface ReliabilitySummary {
  totalVehicles: number;
  online: number;
  stale: number;
  offline: number;
  withDevice: number;
  withoutDevice: number;
  staleOrOffline: number;
  openSupportTickets?: number;
}

export interface ReliabilityVehicleRow {
  vehicleId: string;
  plate: string;
  presence: string;
  motion: string;
  status: string;
  deviceId?: string;
  deviceState?: string;
  firmware?: string;
  lastMessageAt?: string;
  lastPositionAt?: string;
  lastOnlineAt?: string;
  ignition?: boolean | null;
  extPower?: boolean | null;
  batteryPct?: number | null;
  gsmSignal?: number | null;
  satellites?: number | null;
  gpsAccuracyM?: number | null;
  diagUpdatedAt?: string | null;
  activeFaultCodes?: string[];
  recommendations?: string[];
}

export interface ReliabilityTimelineEvent {
  id: string;
  at?: string;
  kind?: string;
  summary?: string;
  message?: string;
}

export interface ReliabilityOpsTicket {
  id: string;
  subject: string;
  severity: string;
  status: string;
  slaDueAt?: string;
  createdAt?: string;
}

export interface ReliabilityOpsInstall {
  id: string;
  status: string;
  deviceId: string;
  createdAt?: string;
}

export interface ReliabilityOpsWarranty {
  id: string;
  status: string;
  provider?: string;
  endsAt?: string;
}

export interface ReliabilityOpsRma {
  id: string;
  status: string;
  reason?: string;
  createdAt?: string;
}

export interface ReliabilityOpsContext {
  openTickets: ReliabilityOpsTicket[];
  activeInstallSessions: ReliabilityOpsInstall[];
  warranty?: ReliabilityOpsWarranty | null;
  openRmaCases?: ReliabilityOpsRma[];
  actions: Array<{ code: string; target?: string }>;
}

export interface ReliabilityViewProps {
  summary: ReliabilitySummary | null;
  rows: ReliabilityVehicleRow[];
  loading?: boolean;
  planRequired?: boolean;
  presenceFilter: ReliabilityPresenceFilter;
  onPresenceFilterChange: (value: ReliabilityPresenceFilter) => void;
  onOpenVehicle?: (vehicleId: string) => void;
  onOpenBilling?: () => void;
  onSelectVehicle?: (vehicleId: string) => void;
  onCloseTimeline?: () => void;
  selectedVehicleId?: string | null;
  timelineEvents?: ReliabilityTimelineEvent[];
  timelineLoading?: boolean;
  opsContext?: ReliabilityOpsContext | null;
  opsContextLoading?: boolean;
  canWrite?: boolean;
  hasSupport?: boolean;
  hasInstall?: boolean;
  hasWarranty?: boolean;
  hasMaintenanceDepth?: boolean;
  creatingTicket?: boolean;
  creatingFaultWo?: boolean;
  onCreateSupportTicket?: () => void;
  onCreateFaultWorkOrder?: (code: string) => void;
  onViewSupportTicket?: (ticketId: string) => void;
  onCreateInstallSession?: () => void;
  onViewInstallSession?: (sessionId: string) => void;
  onViewWarranty?: (warrantyId: string) => void;
  onViewRma?: (rmaId: string) => void;
  page?: number;
  pageSize?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  /** Same helper as Overview / Map — vehicles only, not unpaired devices. */
  fleetSize?: number;
  unpairedDevices?: number;
}

function fmtTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString();
}

function fmtOptBool(v: boolean | null | undefined): string {
  if (v === true) return 'On';
  if (v === false) return 'Off';
  return '—';
}

function fmtOptNum(v: number | null | undefined, suffix = ''): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return `${v}${suffix}`;
}

function presenceMeta(
  p: string,
  t: (key: string) => string,
) {
  if (p === 'online') {
    return { label: t('reliability.online'), color: 'var(--green)', bg: 'var(--green-subtle)' };
  }
  if (p === 'stale') {
    return { label: t('reliability.stale'), color: 'var(--amber)', bg: 'var(--amber-subtle)' };
  }
  return { label: t('reliability.offline'), color: 'var(--muted)', bg: 'var(--surface-2)' };
}

export function ReliabilityView({
  summary,
  rows,
  loading,
  planRequired,
  presenceFilter,
  onPresenceFilterChange,
  onOpenVehicle,
  onOpenBilling,
  onSelectVehicle,
  onCloseTimeline,
  selectedVehicleId,
  timelineEvents = [],
  timelineLoading,
  opsContext,
  opsContextLoading,
  canWrite,
  hasSupport,
  hasInstall,
  hasWarranty,
  hasMaintenanceDepth,
  creatingTicket,
  creatingFaultWo,
  onCreateSupportTicket,
  onCreateFaultWorkOrder,
  onViewSupportTicket,
  onCreateInstallSession,
  onViewInstallSession,
  onViewWarranty,
  onViewRma,
  page = 1,
  pageSize = 10,
  total,
  onPageChange,
  onPageSizeChange,
  fleetSize: fleetSizeProp,
  unpairedDevices = 0,
}: ReliabilityViewProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const [localSelected, setLocalSelected] = useState<string | null>(null);
  const selected = selectedVehicleId !== undefined ? selectedVehicleId : localSelected;
  const selectedRow = selected ? rows.find((r) => r.vehicleId === selected) : undefined;

  const closeTimeline = () => {
    setLocalSelected(null);
    onCloseTimeline?.();
  };

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeTimeline();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('reliability.title')} subtitle={t('reliability.subtitle')} />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('reliability.planRequired')}
            hint={t('reliability.planHint')}
            icon="activity"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('reliability.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  const s = summary || {
    totalVehicles: 0,
    online: 0,
    stale: 0,
    offline: 0,
    withDevice: 0,
    withoutDevice: 0,
    staleOrOffline: 0,
  };
  const totalVehicles = fleetSizeProp ?? s.totalVehicles;
  const attentionPct =
    totalVehicles > 0 ? Math.round((s.staleOrOffline / totalVehicles) * 100) : 0;

  const groupedRecCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of rows) {
      const primary = (r.recommendations || [])[0];
      if (!primary) continue;
      counts.set(primary, (counts.get(primary) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [rows]);

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('reliability.title')}
        subtitle={t('reliability.subtitle')}
        actions={
          <SegmentedControl
            aria-label={t('reliability.filter')}
            value={presenceFilter}
            onChange={onPresenceFilterChange}
            options={[
              { value: 'all', label: t('reliability.all') },
              { value: 'stale', label: t('reliability.stale') },
              { value: 'offline', label: t('reliability.offline') },
              { value: 'online', label: t('reliability.online') },
            ]}
          />
        }
      />
      <div className={styles.jobsBody}>
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>{t('reliability.total')}</div>
          <div className={styles.statValueRow}>
            <span className={styles.statValue}>{totalVehicles}</span>
          </div>
          <div className={styles.fuelStatMeta}>{t('reliability.stats.totalHint')}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>{t('reliability.online')}</div>
          <div className={styles.statValueRow}>
            <span className={styles.statValue}>{s.online}</span>
          </div>
          <div className={styles.fuelStatMeta}>{t('reliability.stats.onlineHint')}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>{t('reliability.stale')}</div>
          <div className={styles.statValueRow}>
            <span className={styles.statValue}>{s.stale}</span>
          </div>
          <div className={styles.fuelStatMeta}>{t('reliability.stats.staleHint')}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>{t('reliability.stats.needsAttention')}</div>
          <div className={styles.statValueRow}>
            <span className={styles.statValue}>{s.staleOrOffline}</span>
          </div>
          <div className={styles.fuelStatMeta}>
            {t('reliability.stats.needsAttentionHint', { pct: attentionPct })}
          </div>
        </div>
        {hasSupport && typeof s.openSupportTickets === 'number' ? (
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{t('reliability.stats.openTickets')}</div>
            <div className={styles.statValueRow}>
              <span className={styles.statValue}>{s.openSupportTickets}</span>
            </div>
            <div className={styles.fuelStatMeta}>{t('reliability.stats.openTicketsHint')}</div>
          </div>
        ) : null}
      </div>

      {s.staleOrOffline > 0 ? (
        <div className={styles.triageSummaryStrip} style={{ marginBottom: 12, borderRadius: 12 }}>
          <div className={styles.triageSummaryCard}>
            <div className={styles.triageSummaryLabel}>{t('reliability.stats.offline')}</div>
            <div className={styles.triageSummaryValue}>{s.offline}</div>
          </div>
          <div className={styles.triageSummaryCard}>
            <div className={styles.triageSummaryLabel}>{t('reliability.stats.withoutDevice')}</div>
            <div className={styles.triageSummaryValue}>{s.withoutDevice}</div>
          </div>
          {groupedRecCounts.map(([rec, count]) => (
            <span key={rec} className={`${styles.fuelBadge} ${styles.fuelBadgeWatch}`}>
              {t(`reliability.rec.${rec}`, { defaultValue: rec })} ({count})
            </span>
          ))}
        </div>
      ) : null}

      <p className={styles.muted} style={{ marginBottom: 12 }}>
        {t('reliability.summaryLine', {
          withDevice: s.withDevice,
          withoutDevice: s.withoutDevice,
          attention: s.staleOrOffline,
        })}
        {unpairedDevices > 0
          ? ` · ${t('reliability.unpairedDevices', { count: unpairedDevices })}`
          : null}
        {fleetSizeProp != null && s.totalVehicles !== fleetSizeProp
          ? ` · ${t('reliability.countDiffers', { api: s.totalVehicles, fleet: fleetSizeProp })}`
          : null}
      </p>

      {loading ? (
        <ul className={styles.skeletonList} aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => (
            <li key={i} className={styles.skeletonListItem}>
              <div className={styles.skeletonLine} style={{ width: '70%' }} />
            </li>
          ))}
        </ul>
      ) : rows.length === 0 ? (
        <EmptyState
          title={
            presenceFilter === 'all' ? t('reliability.emptyAll') : t('reliability.emptyFilter')
          }
          hint={
            presenceFilter === 'all'
              ? t('reliability.emptyAllHint')
              : t('reliability.emptyFilterHint')
          }
          icon="activity"
        />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('reliability.vehicle')}</th>
                <th>{t('reliability.presence')}</th>
                <th>{t('reliability.status')}</th>
                <th>{t('reliability.device')}</th>
                <th>{t('reliability.recommendations')}</th>
                <th>{t('reliability.lastPosition')}</th>
                <th>{t('reliability.powerBattery')}</th>
                <th>{t('reliability.gsmSats')}</th>
                <th>{t('reliability.diagUpdated')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const pm = presenceMeta(r.presence, t);
                const sm = statusMeta(r.status);
                const dm = r.deviceState ? deviceMeta(r.deviceState) : null;
                const needsAttention = r.presence === 'stale' || r.presence === 'offline';
                const primaryRec = (r.recommendations || [])[0];
                return (
                  <tr
                    key={r.vehicleId}
                    className={needsAttention ? styles.reliabilityAttentionRow : undefined}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      setLocalSelected(r.vehicleId);
                      onSelectVehicle?.(r.vehicleId);
                    }}
                  >
                    <td>
                      {onOpenVehicle ? (
                        <button
                          type="button"
                          className={styles.linkBtn}
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenVehicle(r.vehicleId);
                          }}
                        >
                          {r.plate || r.vehicleId}
                        </button>
                      ) : (
                        r.plate || r.vehicleId
                      )}
                    </td>
                    <td>
                      <StatusPill label={pm.label} color={pm.color} background={pm.bg} />
                    </td>
                    <td>
                      <StatusPill label={sm.label} color={sm.color} background={sm.bg} />
                    </td>
                    <td>
                      <div>{r.deviceId || '—'}</div>
                      <div className={styles.muted}>
                        {dm ? dm[0] : t('reliability.unassigned')}
                        {r.firmware ? ` · ${r.firmware}` : ''}
                      </div>
                    </td>
                    <td>
                      {(r.recommendations || []).length === 0 ? (
                        <span className={styles.muted}>—</span>
                      ) : (
                        <div className={styles.reliabilityRecCell}>
                          <span className={`${styles.fuelBadge} ${styles.fuelBadgeWatch}`}>
                            {t(`reliability.rec.${primaryRec}`, { defaultValue: primaryRec })}
                          </span>
                          {(r.recommendations || []).length > 1 ? (
                            <span className={styles.muted}>
                              +{(r.recommendations || []).length - 1}
                            </span>
                          ) : null}
                        </div>
                      )}
                    </td>
                    <td className={styles.muted}>{fmtTime(r.lastPositionAt)}</td>
                    <td className={styles.muted}>
                      {fmtOptBool(r.extPower)} / {fmtOptNum(r.batteryPct, '%')}
                    </td>
                    <td className={styles.muted}>
                      {fmtOptNum(r.gsmSignal)} / {fmtOptNum(r.satellites)}
                    </td>
                    <td className={styles.muted}>{fmtTime(r.diagUpdatedAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {onPageChange && (total ?? rows.length) > 0 ? (
            <TablePagination
              page={page}
              pageSize={pageSize}
              total={total ?? rows.length}
              onPageChange={onPageChange}
              onPageSizeChange={onPageSizeChange}
            />
          ) : null}
        </div>
      )}

      {selected ? (
        <div
          className={overlayStyles.formBackdrop}
          onClick={closeTimeline}
          role="presentation"
        >
          <div
            className={overlayStyles.formModal}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal
            aria-labelledby={titleId}
          >
            <header className={overlayStyles.formHeader}>
              <div className={overlayStyles.formHeaderText}>
                <h2 id={titleId} className={overlayStyles.formTitle}>
                  {t('reliability.timeline')}
                </h2>
                <p className={overlayStyles.formDescription}>
                  {selectedRow?.plate || selected}
                  {' · '}
                  {t('reliability.timelineHint')}
                </p>
              </div>
              <button
                type="button"
                className={overlayStyles.closeBtn}
                onClick={closeTimeline}
                aria-label={t('common.close')}
              >
                <Icon name="x" size={16} />
              </button>
            </header>
            <div className={overlayStyles.formBody}>
              {(opsContextLoading || opsContext) && (
                <section style={{ marginBottom: 16 }}>
                  <h3 className={overlayStyles.formTitle} style={{ fontSize: '0.95rem' }}>
                    {t('reliability.ops.title')}
                  </h3>
                  {opsContextLoading ? (
                    <p className={styles.muted}>{t('common.loading')}</p>
                  ) : opsContext ? (
                    <>
                      {hasMaintenanceDepth && (selectedRow?.activeFaultCodes || []).length > 0 ? (
                        <div style={{ marginBottom: 12 }}>
                          <div className={styles.muted} style={{ marginBottom: 6 }}>
                            {t('reliability.ops.activeFaults')}
                          </div>
                          <ul className={styles.skeletonList} style={{ listStyle: 'none', padding: 0 }}>
                            {(selectedRow?.activeFaultCodes || []).map((code) => (
                              <li
                                key={code}
                                style={{
                                  marginBottom: 8,
                                  display: 'flex',
                                  gap: 8,
                                  flexWrap: 'wrap',
                                  alignItems: 'center',
                                }}
                              >
                                <strong>{code}</strong>
                                {canWrite ? (
                                  <button
                                    type="button"
                                    className={styles.linkBtn}
                                    disabled={creatingFaultWo}
                                    onClick={() => onCreateFaultWorkOrder?.(code)}
                                  >
                                    {creatingFaultWo
                                      ? t('common.loading')
                                      : t('reliability.ops.createWorkOrder')}
                                  </button>
                                ) : null}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {hasSupport && opsContext.openTickets.length > 0 ? (
                        <div style={{ marginBottom: 12 }}>
                          <div className={styles.muted} style={{ marginBottom: 6 }}>
                            {t('reliability.ops.openTickets')}
                          </div>
                          <ul className={styles.skeletonList} style={{ listStyle: 'none', padding: 0 }}>
                            {opsContext.openTickets.map((tk) => (
                              <li key={tk.id} style={{ marginBottom: 8 }}>
                                <button
                                  type="button"
                                  className={styles.linkBtn}
                                  onClick={() => onViewSupportTicket?.(tk.id)}
                                >
                                  {tk.subject}
                                </button>
                                <span className={styles.muted}>
                                  {' · '}
                                  {tk.status}
                                  {tk.slaDueAt ? ` · SLA ${fmtTime(tk.slaDueAt)}` : ''}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {hasInstall && opsContext.activeInstallSessions.length > 0 ? (
                        <div style={{ marginBottom: 12 }}>
                          <div className={styles.muted} style={{ marginBottom: 6 }}>
                            {t('reliability.ops.activeInstalls')}
                          </div>
                          <ul className={styles.skeletonList} style={{ listStyle: 'none', padding: 0 }}>
                            {opsContext.activeInstallSessions.map((sess) => (
                              <li key={sess.id} style={{ marginBottom: 8 }}>
                                <button
                                  type="button"
                                  className={styles.linkBtn}
                                  onClick={() => onViewInstallSession?.(sess.id)}
                                >
                                  {sess.id}
                                </button>
                                <span className={styles.muted}>
                                  {' · '}
                                  {sess.status}
                                  {sess.deviceId ? ` · ${sess.deviceId}` : ''}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {hasWarranty && opsContext.warranty ? (
                        <div style={{ marginBottom: 12 }}>
                          <div className={styles.muted} style={{ marginBottom: 6 }}>
                            {t('reliability.ops.warranty')}
                          </div>
                          <button
                            type="button"
                            className={styles.linkBtn}
                            onClick={() => onViewWarranty?.(opsContext.warranty!.id)}
                          >
                            {opsContext.warranty.provider || opsContext.warranty.id}
                          </button>
                          <span className={styles.muted}>
                            {' · '}
                            {opsContext.warranty.status}
                            {opsContext.warranty.endsAt
                              ? ` · ${t('reliability.ops.warrantyEnds', { date: fmtTime(opsContext.warranty.endsAt) })}`
                              : ''}
                          </span>
                        </div>
                      ) : null}
                      {hasWarranty && (opsContext.openRmaCases || []).length > 0 ? (
                        <div style={{ marginBottom: 12 }}>
                          <div className={styles.muted} style={{ marginBottom: 6 }}>
                            {t('reliability.ops.openRma')}
                          </div>
                          <ul className={styles.skeletonList} style={{ listStyle: 'none', padding: 0 }}>
                            {(opsContext.openRmaCases || []).map((rma) => (
                              <li key={rma.id} style={{ marginBottom: 8 }}>
                                <button
                                  type="button"
                                  className={styles.linkBtn}
                                  onClick={() => onViewRma?.(rma.id)}
                                >
                                  {rma.reason || rma.id}
                                </button>
                                <span className={styles.muted}>
                                  {' · '}
                                  {rma.status}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      <div className={styles.triageFilterRow}>
                        {opsContext.actions.map((action) => {
                          if (action.code === 'create_support_ticket' && hasSupport && canWrite) {
                            return (
                              <Button
                                key={action.code}
                                variant="primary"
                                disabled={creatingTicket}
                                onClick={() => onCreateSupportTicket?.()}
                              >
                                {t('reliability.ops.createTicket')}
                              </Button>
                            );
                          }
                          if (action.code === 'view_support_ticket' && action.target && hasSupport) {
                            return (
                              <Button
                                key={`${action.code}-${action.target}`}
                                variant="secondary"
                                onClick={() => onViewSupportTicket?.(action.target!)}
                              >
                                {t('reliability.ops.viewTicket')}
                              </Button>
                            );
                          }
                          if (action.code === 'create_install_session' && hasInstall && canWrite) {
                            return (
                              <Button
                                key={action.code}
                                variant="secondary"
                                onClick={() => onCreateInstallSession?.()}
                              >
                                {t('reliability.ops.createInstall')}
                              </Button>
                            );
                          }
                          if (action.code === 'view_install_session' && action.target && hasInstall) {
                            return (
                              <Button
                                key={`${action.code}-${action.target}`}
                                variant="secondary"
                                onClick={() => onViewInstallSession?.(action.target!)}
                              >
                                {t('reliability.ops.viewInstall')}
                              </Button>
                            );
                          }
                          return null;
                        })}
                      </div>
                    </>
                  ) : null}
                </section>
              )}
              {timelineLoading ? (
                <p className={styles.muted}>{t('common.loading')}</p>
              ) : timelineEvents.length === 0 ? (
                <EmptyState
                  title={t('reliability.timelineEmpty')}
                  icon="activity"
                  className={styles.sectionEmpty}
                />
              ) : (
                <div className={styles.timelineWrap}>
                  <div className={styles.timelineRail} aria-hidden />
                  {timelineEvents.map((e) => {
                    const label = e.kind
                      ? t(`reliability.event.${e.kind}`, { defaultValue: e.kind })
                      : e.summary || e.message || e.id;
                    const detail = e.summary || e.message;
                    return (
                      <div key={e.id} className={styles.timelineCard} style={{ marginLeft: 18 }}>
                        <div>
                          <div>{label}</div>
                          {detail && detail !== label ? (
                            <div className={styles.muted}>{detail}</div>
                          ) : null}
                          <div className={styles.muted}>{fmtTime(e.at)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
      </div>
    </div>
  );
}
