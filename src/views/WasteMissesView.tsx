import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Panel } from '../components/ui/Panel';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export interface WasteMissesViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenContracts?: () => void;
}

type Miss = {
  id: string;
  runId: string;
  stopId: string;
  routeId?: string;
  routeName?: string;
  contractId?: string;
  runDate?: string;
  stopName?: string;
  seq?: number;
  reason?: string;
  vehicleId?: string;
  createdAt?: string;
};

function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function WasteMissesView({ planRequired, onOpenBilling, onOpenContracts }: WasteMissesViewProps) {
  const { t } = useTranslation();
  const [date, setDate] = useState(todayISODate);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [misses, setMisses] = useState<Miss[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (planRequired) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.listWasteMisses({ date: date || undefined });
      const items = (res.items || []) as Miss[];
      setMisses(items);
      setSelectedId((prev) => {
        if (prev && items.some((m) => m.id === prev)) return prev;
        return items[0]?.id ?? null;
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setMisses([]);
    } finally {
      setLoading(false);
    }
  }, [planRequired, date]);

  useEffect(() => {
    void load();
  }, [load]);

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <div className={styles.listPageHeader}>
          <h1 className={styles.pageTitleSm}>{t('waste.missesTitle')}</h1>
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

  const selected = misses.find((m) => m.id === selectedId) ?? null;

  return (
    <div className={styles.pageFull}>
      <div className={styles.listPageHeader}>
        <div>
          <h1 className={styles.pageTitleSm}>{t('waste.missesTitle')}</h1>
          <p className={styles.subtitleSm}>
            {t('waste.missesSubtitle', { count: misses.length, date })}
          </p>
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
              {t('waste.missList', { count: misses.length })}
            </span>
          </div>
          <div className={styles.sitesListScroll}>
            {loading ? (
              <div className={styles.sitesListEmpty}>{t('waste.loading')}</div>
            ) : misses.length === 0 ? (
              <EmptyState
                title={t('waste.emptyMisses')}
                hint={t('waste.emptyMissesHint')}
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
              misses.map((m) => {
                const active = m.id === selectedId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={[styles.sitesListRow, active ? styles.sitesListRowActive : '']
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => setSelectedId(m.id)}
                  >
                    <div className={styles.sitesListBody}>
                      <div className={styles.sitesListTitle}>
                        {m.stopName || m.stopId}
                      </div>
                      <div className={styles.sitesListSub}>
                        {[
                          m.routeName || m.routeId,
                          m.reason
                            ? t(`waste.missReason.${m.reason}`, {
                                defaultValue: m.reason,
                              })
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
            <Panel
              title={selected.stopName || selected.stopId}
              className={styles.sitesDetailPanel}
            >
              <div className={styles.ccToolbar} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                <p className={styles.muted}>
                  {selected.routeName || selected.routeId}
                  {selected.runDate ? ` · ${selected.runDate}` : ''}
                </p>
                <p>
                  <strong>{t('waste.reason')}:</strong>{' '}
                  {selected.reason
                    ? t(`waste.missReason.${selected.reason}`, {
                        defaultValue: selected.reason,
                      })
                    : '—'}
                </p>
                <p>
                  <strong>{t('waste.runId')}:</strong> {selected.runId}
                </p>
                {selected.vehicleId ? (
                  <p>
                    <strong>{t('waste.defaultVehicle')}:</strong> {selected.vehicleId}
                  </p>
                ) : null}
                {selected.seq != null ? (
                  <p>
                    <strong>{t('waste.seq')}:</strong> {selected.seq + 1}
                  </p>
                ) : null}
              </div>
            </Panel>
          ) : (
            <div className={styles.sitesListEmpty}>{t('waste.selectMiss')}</div>
          )}
        </div>
      </div>
    </div>
  );
}
