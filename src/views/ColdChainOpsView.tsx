import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api/client';
import { formatDateTime } from '../i18n/format';
import { Icon } from '../lib/icons';
import { Badge, StatusPill } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { Panel } from '../components/ui/Panel';
import { Button } from '../components/ui/Button';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { ToggleSwitch } from '../components/ui/ToggleSwitch';
import styles from './views.module.css';

export type ColdChainVehicleOption = { id: string; plate?: string };

export interface ColdChainOpsViewProps {
  vehicles: ColdChainVehicleOption[];
  mode: 'calibrations' | 'compliance';
  allowWrite?: boolean;
}

type Calibration = {
  id: string;
  vehicleId: string;
  probeId?: string;
  channelKey: string;
  calibratedAt: string;
  dueAt?: string;
  hasCertificate?: boolean;
  notes?: string;
};

type ComplianceReport = {
  from?: string;
  to?: string;
  generatedAt?: string;
  exportId?: string;
  summary?: {
    excursionCount?: number;
    openExcursionCount?: number;
    vehicleCount?: number;
    calibrationCount?: number;
    calibrationDueCount?: number;
  };
  excursions?: Array<Record<string, unknown>>;
  calibrations?: Array<Record<string, unknown>>;
};

function asNum(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

function parseCal(raw: Record<string, unknown>): Calibration | null {
  const id = String(raw.id || '');
  if (!id) return null;
  return {
    id,
    vehicleId: String(raw.vehicleId || ''),
    probeId: raw.probeId ? String(raw.probeId) : undefined,
    channelKey: String(raw.channelKey || 'temp_c'),
    calibratedAt: String(raw.calibratedAt || ''),
    dueAt: raw.dueAt ? String(raw.dueAt) : undefined,
    hasCertificate: Boolean(raw.hasCertificate),
    notes: raw.notes ? String(raw.notes) : undefined,
  };
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86400_000).toISOString();
}

function channelLabel(
  key: string,
  t: (k: string, o?: Record<string, unknown>) => string,
): string {
  if (key === 'temp_c') return t('coldChain.tempC');
  if (key === 'humidity_pct') return t('coldChain.humidity');
  return key;
}

function excursionStatusMeta(
  status: string,
  t: (k: string, o?: Record<string, unknown>) => string,
): {
  label: string;
  color: string;
  bg: string;
} {
  const s = status.toLowerCase();
  if (s === 'open') {
    return {
      label: t('coldChain.statusOpen'),
      color: 'var(--red)',
      bg: 'var(--red-subtle)',
    };
  }
  if (s === 'closed') {
    return {
      label: t('coldChain.statusClosed'),
      color: 'var(--amber)',
      bg: 'var(--amber-subtle)',
    };
  }
  if (s === 'acked' || s === 'acknowledged') {
    return {
      label: t('coldChain.statusAcked'),
      color: 'var(--green)',
      bg: 'var(--green-subtle)',
    };
  }
  return { label: status || '—', color: 'var(--text-2)', bg: 'var(--surface-2)' };
}

function calDueMeta(
  dueAt: string | undefined,
  t: (k: string) => string,
): { overdue: boolean; dueSoon: boolean; label: string; color: string; bg: string } | null {
  if (!dueAt) return null;
  const due = Date.parse(dueAt);
  if (!Number.isFinite(due)) return null;
  const now = Date.now();
  const days = (due - now) / 86400_000;
  if (days < 0) {
    return {
      overdue: true,
      dueSoon: false,
      label: t('coldChain.overdue'),
      color: 'var(--red)',
      bg: 'var(--red-subtle)',
    };
  }
  if (days <= 14) {
    return {
      overdue: false,
      dueSoon: true,
      label: t('coldChain.dueSoon'),
      color: 'var(--amber)',
      bg: 'var(--amber-subtle)',
    };
  }
  return {
    overdue: false,
    dueSoon: false,
    label: t('coldChain.calOk'),
    color: 'var(--green)',
    bg: 'var(--green-subtle)',
  };
}

export function ColdChainOpsView({ vehicles, mode, allowWrite }: ColdChainOpsViewProps) {
  const { t, i18n } = useTranslation();
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id || '');
  const [items, setItems] = useState<Calibration[]>([]);
  const [report, setReport] = useState<ComplianceReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [probeId, setProbeId] = useState('');
  const [channelKey, setChannelKey] = useState('temp_c');
  const [calibratedAt, setCalibratedAt] = useState(() =>
    new Date().toISOString().slice(0, 16),
  );
  const [dueAt, setDueAt] = useState('');
  const [notes, setNotes] = useState('');
  const [rangeDays, setRangeDays] = useState(7);
  const [dueOnly, setDueOnly] = useState(false);

  useEffect(() => {
    if (!vehicleId && vehicles[0]?.id) setVehicleId(vehicles[0].id);
  }, [vehicles, vehicleId]);

  // One-shot: prefer a vehicle that already has calibrations on file.
  useEffect(() => {
    if (!vehicles.length || mode !== 'calibrations') return;
    let cancelled = false;
    (async () => {
      try {
        const res = await api.listColdChainCalibrations({});
        const ids = new Set(vehicles.map((v) => v.id));
        const hit = (res.items || []).find((r) => {
          const vid = String((r as { vehicleId?: string }).vehicleId || '');
          return vid && ids.has(vid);
        }) as { vehicleId?: string } | undefined;
        if (!cancelled && hit?.vehicleId) setVehicleId(hit.vehicleId);
      } catch {
        /* keep default */
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot prefer
  }, [vehicles.length, mode]);

  const plateFor = (id: string) => vehicles.find((v) => v.id === id)?.plate || id;

  const refreshCals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listColdChainCalibrations({
        vehicleId: vehicleId || undefined,
        dueOnly,
      });
      setItems(
        (res.items || [])
          .map((r) => parseCal(r))
          .filter((c): c is Calibration => Boolean(c)),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [vehicleId, dueOnly]);

  const refreshReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const to = new Date().toISOString();
      const from = daysAgoIso(rangeDays);
      const raw = await api.coldChainComplianceReport({
        vehicleId: vehicleId || undefined,
        from,
        to,
      });
      setReport(raw as ComplianceReport);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [vehicleId, rangeDays]);

  useEffect(() => {
    if (mode === 'calibrations') void refreshCals();
    else void refreshReport();
  }, [mode, refreshCals, refreshReport]);

  const createCal = async () => {
    if (!vehicleId) return;
    setBusy(true);
    setError(null);
    try {
      const calIso = calibratedAt
        ? new Date(calibratedAt).toISOString()
        : new Date().toISOString();
      const body: Record<string, unknown> = {
        vehicleId,
        probeId: probeId.trim() || undefined,
        channelKey,
        calibratedAt: calIso,
        notes: notes.trim() || undefined,
      };
      if (dueAt) body.dueAt = new Date(dueAt).toISOString();
      await api.createColdChainCalibration(body);
      setShowCreate(false);
      setProbeId('');
      setNotes('');
      setDueAt('');
      await refreshCals();
    } catch (e) {
      setError(e instanceof Error ? e.message : t('coldChain.createCalFailed'));
    } finally {
      setBusy(false);
    }
  };

  const downloadCsv = async () => {
    setBusy(true);
    setError(null);
    try {
      const to = new Date().toISOString();
      const from = daysAgoIso(rangeDays);
      await api.downloadColdChainComplianceCsv({
        vehicleId: vehicleId || undefined,
        from,
        to,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : t('coldChain.exportFailed'));
    } finally {
      setBusy(false);
    }
  };

  const title =
    mode === 'compliance' ? t('coldChain.complianceTitle') : t('coldChain.calibrationsTitle');
  const subtitle =
    mode === 'compliance'
      ? t('coldChain.complianceSubtitle')
      : t('coldChain.calibrationsSubtitle');

  const summary = report?.summary;

  const overdueCount = useMemo(
    () =>
      items.filter((c) => c.dueAt && Date.parse(c.dueAt) < Date.now()).length,
    [items],
  );
  const certCount = useMemo(
    () => items.filter((c) => c.hasCertificate).length,
    [items],
  );

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <div className={styles.pageActions}>
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                void (mode === 'calibrations' ? refreshCals() : refreshReport())
              }
              disabled={loading}
            >
              <Icon name="rotate-cw" size={14} />
              {t('common.refresh')}
            </Button>
            {mode === 'compliance' ? (
              <Button type="button" disabled={busy} onClick={() => void downloadCsv()}>
                <Icon name="download" size={14} />
                {t('coldChain.downloadCsv')}
              </Button>
            ) : null}
            {mode === 'calibrations' && allowWrite ? (
              <Button type="button" onClick={() => setShowCreate((v) => !v)}>
                <Icon name={showCreate ? 'x' : 'plus'} size={14} />
                {t('coldChain.addCalibration')}
              </Button>
            ) : null}
          </div>
        }
      />

      <div className={styles.jobsBody}>
        {!vehicles.length ? (
          <EmptyState title={t('coldChain.noVehicles')} icon="truck" />
        ) : (
          <>
            <div className={styles.ccToolbar}>
              <label className={styles.ccField}>
                <span className={styles.ccFieldLabel}>{t('coldChain.vehicle')}</span>
                <select
                  className={styles.select}
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                >
                  <option value="">{t('coldChain.allVehicles')}</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.plate || v.id}
                    </option>
                  ))}
                </select>
              </label>

              {mode === 'calibrations' ? (
                <label className={styles.ccToggleRow}>
                  <ToggleSwitch checked={dueOnly} onChange={setDueOnly} />
                  <span>{t('coldChain.dueOnly')}</span>
                </label>
              ) : (
                <div className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('coldChain.range')}</span>
                  <SegmentedControl
                    aria-label={t('coldChain.range')}
                    value={String(rangeDays)}
                    onChange={(v) => setRangeDays(Number(v))}
                    options={[
                      { value: '7', label: '7d' },
                      { value: '30', label: '30d' },
                      { value: '90', label: '90d' },
                    ]}
                  />
                </div>
              )}
            </div>

            {error ? <p className={styles.bannerWarn}>{error}</p> : null}

            {mode === 'calibrations' && showCreate ? (
              <Panel title={t('coldChain.addCalibration')} className={styles.ccFormPanel}>
                <div className={styles.ccFormGrid}>
                  <label className={styles.ccField}>
                    <span className={styles.ccFieldLabel}>{t('coldChain.probeId')}</span>
                    <input
                      className={styles.search}
                      placeholder={t('coldChain.probeId')}
                      value={probeId}
                      onChange={(e) => setProbeId(e.target.value)}
                    />
                  </label>
                  <label className={styles.ccField}>
                    <span className={styles.ccFieldLabel}>{t('coldChain.channel')}</span>
                    <select
                      className={styles.select}
                      value={channelKey}
                      onChange={(e) => setChannelKey(e.target.value)}
                    >
                      <option value="temp_c">{t('coldChain.tempC')}</option>
                      <option value="humidity_pct">{t('coldChain.humidity')}</option>
                    </select>
                  </label>
                  <label className={styles.ccField}>
                    <span className={styles.ccFieldLabel}>{t('coldChain.calibratedAt')}</span>
                    <input
                      className={styles.search}
                      type="datetime-local"
                      value={calibratedAt}
                      onChange={(e) => setCalibratedAt(e.target.value)}
                    />
                  </label>
                  <label className={styles.ccField}>
                    <span className={styles.ccFieldLabel}>{t('coldChain.dueAt')}</span>
                    <input
                      className={styles.search}
                      type="datetime-local"
                      value={dueAt}
                      onChange={(e) => setDueAt(e.target.value)}
                    />
                  </label>
                  <label className={`${styles.ccField} ${styles.ccFormWide}`}>
                    <span className={styles.ccFieldLabel}>{t('coldChain.notes')}</span>
                    <input
                      className={styles.search}
                      placeholder={t('coldChain.notes')}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </label>
                </div>
                <div className={styles.pageActions} style={{ marginTop: 12 }}>
                  <Button
                    type="button"
                    disabled={busy || !vehicleId}
                    onClick={() => void createCal()}
                  >
                    {t('common.save')}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShowCreate(false)}
                  >
                    {t('common.cancel')}
                  </Button>
                </div>
                {!vehicleId ? (
                  <p className={styles.muted} style={{ marginTop: 8 }}>
                    {t('coldChain.selectVehicleFirst')}
                  </p>
                ) : null}
              </Panel>
            ) : null}

            {mode === 'calibrations' ? (
              <>
                <div className={styles.statsGrid} style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  <div className={styles.statCard}>
                    <div className={styles.statCardHead}>
                      <div className={styles.statLabel}>{t('coldChain.calibrationsTitle')}</div>
                      <Icon name="clipboard-list" size={14} className={styles.statCardIcon} />
                    </div>
                    <div className={styles.statValueRow}>
                      <span className={styles.statValue}>{items.length}</span>
                    </div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statCardHead}>
                      <div className={styles.statLabel}>{t('coldChain.overdue')}</div>
                      <Icon name="triangle-alert" size={14} className={styles.statCardIcon} />
                    </div>
                    <div className={styles.statValueRow}>
                      <span
                        className={styles.statValue}
                        style={overdueCount > 0 ? { color: 'var(--red)' } : undefined}
                      >
                        {overdueCount}
                      </span>
                    </div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statCardHead}>
                      <div className={styles.statLabel}>{t('coldChain.hasCert')}</div>
                      <Icon name="file-text" size={14} className={styles.statCardIcon} />
                    </div>
                    <div className={styles.statValueRow}>
                      <span className={styles.statValue}>{certCount}</span>
                    </div>
                  </div>
                </div>

                {loading && !items.length ? (
                  <ul className={styles.skeletonList} aria-busy="true">
                    {Array.from({ length: 4 }, (_, i) => (
                      <li key={i} className={styles.skeletonListItem}>
                        <div className={styles.skeletonLine} style={{ width: '45%' }} />
                        <div className={styles.skeletonLine} style={{ width: '80%' }} />
                      </li>
                    ))}
                  </ul>
                ) : items.length === 0 ? (
                  <EmptyState
                    title={t('coldChain.noCalibrations')}
                    hint={t('coldChain.noCalibrationsHint')}
                    icon="clipboard-list"
                  />
                ) : (
                  <ul className={styles.ccCalList}>
                    {items.map((c) => {
                      const due = calDueMeta(c.dueAt, t);
                      return (
                        <li
                          key={c.id}
                          className={styles.ccCalCard}
                          data-overdue={due?.overdue ? 'true' : undefined}
                        >
                          <div className={styles.ccCalMain}>
                            <div className={styles.ccCalTop}>
                              <strong>
                                {plateFor(c.vehicleId)}
                                <span className={styles.muted}>
                                  {' '}
                                  · {channelLabel(c.channelKey, t)}
                                </span>
                              </strong>
                              {due ? (
                                <StatusPill
                                  label={due.label}
                                  color={due.color}
                                  background={due.bg}
                                />
                              ) : null}
                              {c.hasCertificate ? (
                                <Badge
                                  color="var(--blue)"
                                  background="var(--blue-subtle)"
                                  dot
                                >
                                  {t('coldChain.hasCert')}
                                </Badge>
                              ) : null}
                            </div>
                            <div className={styles.ccCalMeta}>
                              <span>
                                {t('coldChain.calibratedAt')}:{' '}
                                {c.calibratedAt
                                  ? formatDateTime(c.calibratedAt, i18n.language)
                                  : '—'}
                              </span>
                              {c.dueAt ? (
                                <span>
                                  {t('coldChain.dueAt')}:{' '}
                                  {formatDateTime(c.dueAt, i18n.language)}
                                </span>
                              ) : null}
                              {c.probeId ? (
                                <span>
                                  {t('coldChain.probeId')}: {c.probeId}
                                </span>
                              ) : null}
                            </div>
                            {c.notes ? (
                              <div className={styles.ccCalNotes}>{c.notes}</div>
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            ) : (
              <>
                {loading && !report ? (
                  <ul className={styles.skeletonList} aria-busy="true">
                    {Array.from({ length: 3 }, (_, i) => (
                      <li key={i} className={styles.skeletonListItem}>
                        <div className={styles.skeletonLine} style={{ width: '50%' }} />
                        <div className={styles.skeletonLine} style={{ width: '75%' }} />
                      </li>
                    ))}
                  </ul>
                ) : report ? (
                  <>
                    <div className={styles.statsGrid}>
                      <div className={styles.statCard}>
                        <div className={styles.statCardHead}>
                          <div className={styles.statLabel}>{t('coldChain.excursions')}</div>
                          <Icon
                            name="triangle-alert"
                            size={14}
                            className={styles.statCardIcon}
                          />
                        </div>
                        <div className={styles.statValueRow}>
                          <span className={styles.statValue}>
                            {asNum(summary?.excursionCount) ?? 0}
                          </span>
                        </div>
                        <div className={styles.statNote}>
                          {summary?.openExcursionCount
                            ? t('coldChain.openCountNote', {
                                count: summary.openExcursionCount,
                              })
                            : t('coldChain.noneOpen')}
                        </div>
                      </div>
                      <div className={styles.statCard}>
                        <div className={styles.statCardHead}>
                          <div className={styles.statLabel}>
                            {t('coldChain.calibrationsTitle')}
                          </div>
                          <Icon
                            name="clipboard-list"
                            size={14}
                            className={styles.statCardIcon}
                          />
                        </div>
                        <div className={styles.statValueRow}>
                          <span className={styles.statValue}>
                            {asNum(summary?.calibrationCount) ?? 0}
                          </span>
                        </div>
                        <div className={styles.statNote}>
                          {summary?.calibrationDueCount
                            ? t('coldChain.dueCountNote', {
                                count: summary.calibrationDueCount,
                              })
                            : t('coldChain.noneDue')}
                        </div>
                      </div>
                      <div className={styles.statCard}>
                        <div className={styles.statCardHead}>
                          <div className={styles.statLabel}>{t('coldChain.vehicle')}</div>
                          <Icon name="truck" size={14} className={styles.statCardIcon} />
                        </div>
                        <div className={styles.statValueRow}>
                          <span className={styles.statValue}>
                            {asNum(summary?.vehicleCount) ?? 0}
                          </span>
                        </div>
                      </div>
                      <div className={styles.statCard}>
                        <div className={styles.statCardHead}>
                          <div className={styles.statLabel}>{t('coldChain.jobWindow')}</div>
                          <Icon name="calendar" size={14} className={styles.statCardIcon} />
                        </div>
                        <div className={styles.statValueRow}>
                          <span className={styles.statValue} style={{ fontSize: 15 }}>
                            {report.from && report.to
                              ? `${formatDateTime(report.from, i18n.language)} → ${formatDateTime(report.to, i18n.language)}`
                              : '—'}
                          </span>
                        </div>
                        {report.generatedAt ? (
                          <div className={styles.statNote}>
                            {t('coldChain.generatedAt')}:{' '}
                            {formatDateTime(report.generatedAt, i18n.language)}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <Panel title={t('coldChain.excursions')}>
                      {(report.excursions?.length ?? 0) === 0 ? (
                        <EmptyState
                          title={t('coldChain.noExcursions')}
                          icon="shield-check"
                        />
                      ) : (
                        <ul className={styles.ccCalList}>
                          {(report.excursions || []).slice(0, 50).map((raw) => {
                            const e = raw as Record<string, unknown>;
                            const st = excursionStatusMeta(String(e.status || ''), t);
                            return (
                              <li key={String(e.id)} className={styles.ccCalCard}>
                                <div className={styles.ccCalMain}>
                                  <div className={styles.ccCalTop}>
                                    <strong>
                                      {plateFor(String(e.vehicleId || ''))}
                                      <span className={styles.muted}>
                                        {' '}
                                        ·{' '}
                                        {channelLabel(String(e.channelKey || ''), t)}
                                      </span>
                                    </strong>
                                    <StatusPill
                                      label={st.label}
                                      color={st.color}
                                      background={st.bg}
                                    />
                                  </div>
                                  <div className={styles.ccCalMeta}>
                                    {e.startedAt
                                      ? formatDateTime(
                                          String(e.startedAt),
                                          i18n.language,
                                        )
                                      : ''}
                                  </div>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </Panel>
                  </>
                ) : (
                  <EmptyState
                    title={t('coldChain.noReport')}
                    hint={t('coldChain.noReportHint')}
                    icon="scroll-text"
                  />
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
