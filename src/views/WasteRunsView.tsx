import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Panel } from '../components/ui/Panel';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export interface WasteRunsViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenContracts?: () => void;
}

type Run = {
  id: string;
  routeId: string;
  routeName?: string;
  vehicleId?: string;
  driverId?: string;
  runDate?: string;
  status?: string;
  stopCount?: number;
  notes?: string;
};

type ProgressStop = {
  stopId: string;
  seq: number;
  name: string;
  status: string;
  evidenceObjectKey?: string;
};

type Progress = {
  run: Run;
  stops: ProgressStop[];
  total: number;
  pending: number;
  serviced: number;
  skipped: number;
};

function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function WasteRunsView({ planRequired, onOpenBilling, onOpenContracts }: WasteRunsViewProps) {
  const { t } = useTranslation();
  const [date, setDate] = useState(todayISODate);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [photoByStop, setPhotoByStop] = useState<Record<string, File | null>>({});

  const load = useCallback(async () => {
    if (planRequired) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.listWasteRuns({
        date,
        status: status || undefined,
      });
      const items = (res.items || []) as Run[];
      setRuns(items);
      setSelectedId((prev) => {
        if (prev && items.some((r) => r.id === prev)) return prev;
        return items[0]?.id ?? null;
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setRuns([]);
    } finally {
      setLoading(false);
    }
  }, [planRequired, date, status]);

  const loadProgress = useCallback(async (runId: string | null) => {
    if (!runId || planRequired) {
      setProgress(null);
      return;
    }
    try {
      const res = (await api.getWasteRunProgress(runId)) as Progress;
      setProgress(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setProgress(null);
    }
  }, [planRequired]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void loadProgress(selectedId);
  }, [selectedId, loadProgress]);

  const generate = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.generateWasteRuns({ date });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const startRun = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await api.startWasteRun(id);
      await load();
      if (selectedId === id) await loadProgress(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  const completeRun = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await api.completeWasteRun(id);
      await load();
      if (selectedId === id) await loadProgress(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  const cancelRun = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await api.patchWasteRun(id, { status: 'cancelled' });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  const serviceStop = async (runId: string, stopId: string) => {
    setBusyId(`${runId}:${stopId}:service`);
    setError(null);
    try {
      const photo = photoByStop[stopId];
      if (photo) {
        const form = new FormData();
        form.set('method', 'driver_confirm');
        form.set('photo', photo);
        await api.serviceWasteRunStop(runId, stopId, form);
        setPhotoByStop((prev) => ({ ...prev, [stopId]: null }));
      } else {
        await api.serviceWasteRunStop(runId, stopId, { method: 'driver_confirm' });
      }
      await loadProgress(runId);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  const skipStop = async (runId: string, stopId: string) => {
    setBusyId(`${runId}:${stopId}:skip`);
    setError(null);
    try {
      await api.skipWasteRunStop(runId, stopId);
      await loadProgress(runId);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <div className={styles.listPageHeader}>
          <h1 className={styles.pageTitleSm}>{t('waste.runsTitle')}</h1>
          <p className={styles.subtitleSm}>{t('waste.subtitle')}</p>
        </div>
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('waste.planRequired')}
            hint={t('waste.planRequiredHint')}
            icon="file-text"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('waste.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  const selected = runs.find((r) => r.id === selectedId) ?? null;

  return (
    <div className={styles.pageFull}>
      <div className={styles.listPageHeader}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h1 className={styles.pageTitleSm}>{t('waste.runsTitle')}</h1>
            <p className={styles.subtitleSm}>
              {t('waste.runsSubtitle', { count: runs.length, date })}
            </p>
          </div>
          <Button variant="primary" onClick={() => void generate()} disabled={saving}>
            {saving ? t('waste.saving') : t('waste.generateRuns')}
          </Button>
        </div>
        <div className={styles.listToolbar} style={{ gap: 8, flexWrap: 'wrap' }}>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('waste.date')}</span>
            <input
              type="date"
              className={styles.select}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('waste.status')}</span>
            <select
              className={styles.select}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">{t('waste.statusAll')}</option>
              <option value="scheduled">{t('waste.runStatus.scheduled')}</option>
              <option value="in_progress">{t('waste.runStatus.in_progress')}</option>
              <option value="completed">{t('waste.runStatus.completed')}</option>
              <option value="cancelled">{t('waste.runStatus.cancelled')}</option>
            </select>
          </label>
          <Button variant="secondary" onClick={() => void load()}>
            {t('waste.refresh')}
          </Button>
        </div>
      </div>

      {error ? <p className={styles.bannerWarn}>{error}</p> : null}

      <div className={styles.sitesLayout}>
        <div className={styles.sitesList}>
          <div className={styles.sitesListHead}>
            <span className={styles.sectionTitle}>
              {t('waste.runList', { count: runs.length })}
            </span>
          </div>
          <div className={styles.sitesListScroll}>
            {loading ? (
              <div className={styles.sitesListEmpty}>{t('waste.loading')}</div>
            ) : runs.length === 0 ? (
              <EmptyState
                title={t('waste.emptyRuns')}
                hint={t('waste.emptyRunsHint')}
                icon="file-text"
                action={
                  onOpenContracts ? (
                    <Button variant="primary" onClick={onOpenContracts}>
                      {t('waste.openContracts')}
                    </Button>
                  ) : null
                }
              />
            ) : (
              runs.map((r) => {
                const active = r.id === selectedId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={[styles.sitesListRow, active ? styles.sitesListRowActive : '']
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => setSelectedId(r.id)}
                  >
                    <div className={styles.sitesListBody}>
                      <div className={styles.sitesListTitle}>
                        {r.routeName || r.routeId}
                      </div>
                      <div className={styles.sitesListSub}>
                        {[
                          t(`waste.runStatus.${r.status || 'scheduled'}`),
                          r.stopCount != null
                            ? t('waste.stopCount', { count: r.stopCount })
                            : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className={styles.sitesMapPane}>
          {selected ? (
            <Panel title={selected.routeName || selected.routeId} className={styles.sitesDetailPanel}>
              <div className={styles.ccToolbar} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
                <p className={styles.muted}>
                  {t(`waste.runStatus.${selected.status || 'scheduled'}`)}
                  {selected.vehicleId ? ` · ${selected.vehicleId}` : ''}
                  {selected.driverId ? ` · ${selected.driverId}` : ''}
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {selected.status === 'scheduled' ? (
                    <Button
                      variant="primary"
                      onClick={() => void startRun(selected.id)}
                      disabled={busyId === selected.id}
                    >
                      {t('waste.startRun')}
                    </Button>
                  ) : null}
                  {selected.status === 'in_progress' ? (
                    <Button
                      variant="primary"
                      onClick={() => void completeRun(selected.id)}
                      disabled={busyId === selected.id}
                    >
                      {t('waste.completeRun')}
                    </Button>
                  ) : null}
                  {selected.status === 'scheduled' || selected.status === 'in_progress' ? (
                    <Button
                      variant="secondary"
                      onClick={() => void cancelRun(selected.id)}
                      disabled={busyId === selected.id}
                    >
                      {t('waste.cancelRun')}
                    </Button>
                  ) : null}
                </div>
                {progress ? (
                  <>
                    <p>
                      {t('waste.progressSummary', {
                        total: progress.total,
                        pending: progress.pending,
                        serviced: progress.serviced,
                        skipped: progress.skipped,
                      })}
                    </p>
                    <div className={styles.sitesListScroll} style={{ maxHeight: 320 }}>
                      {(progress.stops || []).map((s) => (
                        <div key={s.stopId} className={styles.sitesListRow}>
                          <span className={styles.sitesListIcon}>{s.seq + 1}</span>
                          <div className={styles.sitesListBody}>
                            <div className={styles.sitesListTitle}>{s.name}</div>
                            <div className={styles.sitesListSub}>
                              {t(`waste.stopStatus.${s.status || 'pending'}`)}
                            </div>
                          </div>
                          {selected.status === 'in_progress' && s.status === 'pending' ? (
                            <div style={{ display: 'flex', gap: 6, flexShrink: 0, alignItems: 'center', flexWrap: 'wrap' }}>
                              <label className={styles.muted} style={{ fontSize: 12 }}>
                                {t('waste.photoOptional')}
                                <input
                                  type="file"
                                  accept="image/*"
                                  style={{ display: 'block', maxWidth: 140 }}
                                  onChange={(e) => {
                                    const file = e.target.files?.[0] ?? null;
                                    setPhotoByStop((prev) => ({ ...prev, [s.stopId]: file }));
                                  }}
                                />
                              </label>
                              <Button
                                variant="primary"
                                onClick={() => void serviceStop(selected.id, s.stopId)}
                                disabled={busyId === `${selected.id}:${s.stopId}:service`}
                              >
                                {t('waste.serviceStop')}
                              </Button>
                              <Button
                                variant="secondary"
                                onClick={() => void skipStop(selected.id, s.stopId)}
                                disabled={busyId === `${selected.id}:${s.stopId}:skip`}
                              >
                                {t('waste.skipStop')}
                              </Button>
                            </div>
                          ) : s.status === 'serviced' && s.evidenceObjectKey ? (
                            <span className={styles.muted}>{t('waste.evidenceYes')}</span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
            </Panel>
          ) : (
            <div className={styles.sitesListEmpty}>{t('waste.selectRun')}</div>
          )}
        </div>
      </div>
    </div>
  );
}
