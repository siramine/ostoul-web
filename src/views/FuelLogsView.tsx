import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { SearchInput } from '../components/ui/SearchInput';
import { TablePagination } from '../components/ui/TablePagination';
import { useClientPager } from '../components/ui/useClientPager';
import { TrendChart } from '../lib/charts';
import { formatDateTime, formatMoney, formatNumber } from '../i18n/format';
import { getStoredCurrency } from '../lib/currency';
import type { HubFuelReconciliation } from '../lib/reportingHubReconciliation';
import { formatHubPeriod } from '../lib/reportingHubReconciliation';
import type { FuelFraudException, FuelFraudSummary } from '../data/types';
import { SectionLink } from './shared';
import styles from './views.module.css';

export interface FuelLogRow {
  id: string;
  vehicleId: string;
  vehiclePlate?: string;
  jobId?: string;
  liters: number;
  costMad: number;
  odometer: number;
  notes?: string;
  loggedBy?: string;
  loggedAt: string;
  varianceTip?: string;
}

export interface FuelDailyPoint {
  day: string;
  liters: number;
  distanceKm: number;
  costMad: number;
  lPer100: number;
}

export interface FuelVehicleRow {
  vehicleId: string;
  plate: string;
  liters: number;
  costMad: number;
  distanceKm: number;
  litersPer100Km: number;
  costPerKm: number;
}

export interface FuelAnalyticsSummary {
  liters?: number;
  costMad?: number;
  distanceKm?: number;
  litersPer100Km?: number;
  costPerKm?: number;
  dataQuality?: string;
  daily?: FuelDailyPoint[];
}

export interface FuelSupplierMappingOption {
  id: string;
  supplierName: string;
}

export interface FuelImportPreview {
  stats?: { created?: number; skipped?: number; warnings?: number; rows?: number };
  errors?: Array<{ line?: number; message?: string }>;
  preview?: Array<{
    line?: number;
    plate?: string;
    liters?: number;
    costMad?: number;
    ok?: boolean;
    message?: string;
  }>;
  pendingFile?: File;
}

export interface FuelProbeSeries {
  vehicleId: string;
  currentPct?: number | null;
  currentUpdatedAt?: string | null;
  capFuelProbe?: boolean;
  points: Array<{ t: string; avgPct: number }>;
  theftTip?: boolean;
}

export interface FuelProbeVehicleOption {
  vehicleId: string;
  plate: string;
}

export interface FuelLogsViewProps {
  rows: FuelLogRow[];
  loading?: boolean;
  query: string;
  onQueryChange: (v: string) => void;
  onCreate?: () => void;
  allowWrite?: boolean;
  onOpenJob?: (jobId: string) => void;
  onOpenVehicle?: (vehicleId: string) => void;
  analytics?: FuelAnalyticsSummary | null;
  byVehicle?: FuelVehicleRow[];
  planRequired?: boolean;
  mappings?: FuelSupplierMappingOption[];
  mappingId?: string;
  onMappingChange?: (id: string) => void;
  onDownloadTemplate?: () => void;
  onCreateDefaultMapping?: () => void;
  onImportDryRun?: (file: File) => void;
  onImportConfirm?: () => void;
  onImportCancel?: () => void;
  importPreview?: FuelImportPreview | null;
  importBusy?: boolean;
  probeSeries?: FuelProbeSeries | null;
  probeVehicles?: FuelProbeVehicleOption[];
  probeVehicleId?: string;
  onProbeVehicleChange?: (vehicleId: string) => void;
  onOpenReportingHub?: () => void;
  hubReconciliation?: HubFuelReconciliation | null;
  fraudExceptions?: { summary: FuelFraudSummary; items: FuelFraudException[] } | null;
  fraudExceptionsLoading?: boolean;
  resolvingFraudId?: string | null;
  onResolveFraudException?: (item: FuelFraudException) => void;
  onOpenFraudVehicle?: (vehicleId: string) => void;
}

export function FuelLogsView({
  rows,
  loading,
  query,
  onQueryChange,
  onCreate,
  allowWrite,
  onOpenJob,
  onOpenVehicle,
  analytics,
  byVehicle = [],
  planRequired,
  mappings = [],
  mappingId = '',
  onMappingChange,
  onDownloadTemplate,
  onCreateDefaultMapping,
  onImportDryRun,
  onImportConfirm,
  onImportCancel,
  importPreview,
  importBusy,
  probeSeries,
  probeVehicles = [],
  probeVehicleId = '',
  onProbeVehicleChange,
  onOpenReportingHub,
  hubReconciliation,
  fraudExceptions,
  fraudExceptionsLoading,
  resolvingFraudId,
  onResolveFraudException,
  onOpenFraudVehicle,
}: FuelLogsViewProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const fileRef = useRef<HTMLInputElement>(null);
  const [localFileName, setLocalFileName] = useState('');
  const [fraudRiskFilter, setFraudRiskFilter] = useState<
    'all' | 'critical' | 'high' | 'medium' | 'low'
  >('all');
  const pager = useClientPager(rows, query);
  const currency = getStoredCurrency();
  const trend = (analytics?.daily || []).map((d) =>
    Number.isFinite(d.lPer100) ? d.lPer100 : 0,
  );
  const tankTrend = (probeSeries?.points || []).map((p) =>
    Number.isFinite(p.avgPct) ? p.avgPct : 0,
  );
  const canImport = !planRequired && allowWrite && !!onImportDryRun;
  const varianceCount = useMemo(
    () => rows.filter((row) => String(row.varianceTip || '').trim().length > 0).length,
    [rows],
  );
  const fraudItems = useMemo(() => {
    const items = fraudExceptions?.items || [];
    if (fraudRiskFilter === 'all') return items;
    return items.filter((it) => it.risk === fraudRiskFilter);
  }, [fraudExceptions, fraudRiskFilter]);
  const showFraudPanel = fraudExceptionsLoading || fraudExceptions != null;
  const rankedVehicles = useMemo(
    () => [...byVehicle].sort((a, b) => b.litersPer100Km - a.litersPer100Km),
    [byVehicle],
  );
  const topBurner = rankedVehicles[0];
  const mostEfficient = rankedVehicles.length > 0 ? rankedVehicles[rankedVehicles.length - 1] : null;
  const latestDay = analytics?.daily?.length ? analytics.daily[analytics.daily.length - 1] : null;
  const trendMin = trend.length ? Math.min(...trend) : null;
  const trendMax = trend.length ? Math.max(...trend) : null;
  const probePct =
    typeof probeSeries?.currentPct === 'number' ? Math.max(0, Math.min(100, probeSeries.currentPct)) : null;
  const probeTone =
    probePct == null ? 'neutral' : probePct < 20 ? 'bad' : probePct < 40 ? 'watch' : 'good';
  const probeToneClass =
    probeTone === 'bad'
      ? styles.fuelBadgeBad
      : probeTone === 'watch'
        ? styles.fuelBadgeWatch
        : probeTone === 'good'
          ? styles.fuelBadgeGood
          : styles.fuelBadgeNeutral;
  const varianceTone = varianceCount > 0 ? styles.fuelBadgeWatch : styles.fuelBadgeGood;
  const qualityTone =
    analytics?.dataQuality && /gap|missing|warning|partial/i.test(analytics.dataQuality)
      ? styles.fuelBadgeWatch
      : styles.fuelBadgeGood;

  const fuelRiskTone = (l100: number) => {
    if (l100 >= 32) return styles.fuelBadgeBad;
    if (l100 >= 24) return styles.fuelBadgeWatch;
    return styles.fuelBadgeGood;
  };

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('fuel.title')}
        subtitle={t('fuel.subtitle')}
        actions={
          allowWrite && onCreate ? (
            <Button variant="primary" onClick={onCreate}>
              {t('fuel.logFuel')}
            </Button>
          ) : null
        }
      />
      <div className={styles.jobsBody}>
        {planRequired ? <EmptyState title={t('fuel.planRequired')} icon="fuel" /> : null}

        {showFraudPanel && !planRequired ? (
          <div
            className={styles.triageSummaryStrip}
            style={{
              marginBottom: 12,
              borderRadius: 12,
              flexDirection: 'column',
              alignItems: 'stretch',
            }}
          >
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className={styles.triageSummaryLabel}>{t('fuel.fraud.title')}</div>
                <div className={styles.triageSummaryValue}>
                  {fraudExceptionsLoading
                    ? '…'
                    : t('fuel.fraud.count', { count: fraudExceptions?.summary.openTotal ?? 0 })}
                </div>
                <p className={styles.muted} style={{ margin: '6px 0 0', fontSize: 12 }}>
                  {t('fuel.fraud.hint', {
                    cost: formatMoney(
                      fraudExceptions?.summary.openCostMad ?? 0,
                      lang,
                      currency,
                    ),
                  })}
                </p>
              </div>
              <div className={styles.triageFilterRow}>
                {(['all', 'critical', 'high', 'medium', 'low'] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={[
                      styles.triageFilterBtn,
                      fraudRiskFilter === id ? styles.triageFilterBtnActive : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => setFraudRiskFilter(id)}
                  >
                    {t(`fuel.fraud.risk.${id}`)}
                    {id !== 'all' && (fraudExceptions?.summary.byRisk?.[id] || 0) > 0
                      ? ` (${fraudExceptions?.summary.byRisk?.[id]})`
                      : ''}
                  </button>
                ))}
              </div>
            </div>
            {!fraudExceptionsLoading && fraudItems.length > 0 ? (
              <ul
                className={styles.skeletonList}
                style={{ listStyle: 'none', padding: 0, margin: '12px 0 0' }}
              >
                {fraudItems.slice(0, 8).map((item) => (
                  <li
                    key={item.transactionId}
                    style={{
                      display: 'flex',
                      gap: 12,
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      marginBottom: 8,
                    }}
                  >
                    <strong>{item.plate || item.vehicleId}</strong>
                    <span className={styles.muted}>
                      {t(`fuel.fraud.risk.${item.risk}`)} · {t('fuel.fraud.score', {
                        score: item.telematicsMatchScore,
                      })}{' '}
                      · {formatMoney(item.costMad, lang, currency)} ·{' '}
                      {t(`fuel.fraud.recon.${item.reconciliationStatus}`, {
                        defaultValue: item.reconciliationStatus,
                      })}
                      {item.flags?.length
                        ? ` · ${item.flags
                            .slice(0, 3)
                            .map((f) => t(`fuel.fraud.flag.${f}`, { defaultValue: f }))
                            .join(', ')}`
                        : ''}
                    </span>
                    <span style={{ marginInlineStart: 'auto', display: 'flex', gap: 8 }}>
                      {onOpenFraudVehicle ? (
                        <button
                          type="button"
                          className={styles.linkBtn}
                          onClick={() => onOpenFraudVehicle(item.vehicleId)}
                        >
                          {t('fuel.fraud.openVehicle')}
                        </button>
                      ) : null}
                      {allowWrite && onResolveFraudException ? (
                        <button
                          type="button"
                          className={styles.linkBtn}
                          disabled={resolvingFraudId === item.transactionId}
                          onClick={() => onResolveFraudException(item)}
                        >
                          {resolvingFraudId === item.transactionId
                            ? t('common.loading')
                            : t('fuel.fraud.resolve')}
                        </button>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            ) : !fraudExceptionsLoading ? (
              <p className={styles.muted} style={{ margin: '12px 0 0', fontSize: 13 }}>
                {t('fuel.fraud.empty')}
              </p>
            ) : null}
          </div>
        ) : null}

        {analytics ? (
          <>
            <div className={styles.fuelHero}>
              <div>
                <div className={styles.sectionTitle}>{t('fuel.analyticsTitle')}</div>
                <p className={styles.fuelHeroText}>{t('fuel.summaryHint')}</p>
                {hubReconciliation ? (
                  <p className={styles.muted} style={{ margin: '8px 0 0', fontSize: 12 }}>
                    {hubReconciliation.aligned
                      ? t('reports.hub.fuelReconciliationMatches', {
                          cost: formatMoney(
                            hubReconciliation.hubCostMad,
                            lang,
                            hubReconciliation.currency,
                          ),
                          period: formatHubPeriod(
                            hubReconciliation.periodStart,
                            hubReconciliation.periodEnd,
                            i18n.language,
                          ),
                        })
                      : t('reports.hub.fuelReconciliationDiff', {
                          dashboard: formatMoney(
                            hubReconciliation.dashboardCostMad,
                            lang,
                            hubReconciliation.currency,
                          ),
                          hub: formatMoney(
                            hubReconciliation.hubCostMad,
                            lang,
                            hubReconciliation.currency,
                          ),
                          period: formatHubPeriod(
                            hubReconciliation.periodStart,
                            hubReconciliation.periodEnd,
                            i18n.language,
                          ),
                        })}
                  </p>
                ) : null}
              </div>
              <div className={styles.fuelBadgeRow}>
                {hubReconciliation ? (
                  <span
                    className={`${styles.fuelBadge} ${
                      hubReconciliation.aligned ? styles.fuelBadgeGood : styles.fuelBadgeWatch
                    }`}
                  >
                    {hubReconciliation.aligned
                      ? t('reports.hub.exportAligned')
                      : t('reports.hub.exportReview')}
                  </span>
                ) : null}
                {onOpenReportingHub ? (
                  <SectionLink onClick={onOpenReportingHub}>
                    {t('reports.hub.viewInHub')}
                  </SectionLink>
                ) : null}
                <span className={`${styles.fuelBadge} ${qualityTone}`}>
                  {t('fuel.quality')}: {analytics.dataQuality || t('fuel.importReady')}
                </span>
                <span className={`${styles.fuelBadge} ${varianceTone}`}>
                  {t('fuel.varianceCount', { count: varianceCount })}
                </span>
              </div>
            </div>

            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('fuel.l100')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>
                    {typeof analytics.litersPer100Km === 'number'
                      ? analytics.litersPer100Km.toFixed(1)
                      : '—'}
                  </span>
                </div>
                <div className={styles.fuelStatMeta}>{t('fuel.fleetAverage')}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('fuel.costPerKm')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>
                    {typeof analytics.costPerKm === 'number' ? analytics.costPerKm.toFixed(2) : '—'}
                  </span>
                </div>
                <div className={styles.fuelStatMeta}>{currency}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('fuel.liters')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>
                    {typeof analytics.liters === 'number' ? analytics.liters.toFixed(0) : '—'}
                  </span>
                </div>
                <div className={styles.fuelStatMeta}>{t('fuel.totalConsumed')}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>{t('fuel.distance')}</div>
                <div className={styles.statValueRow}>
                  <span className={styles.statValue}>
                    {typeof analytics.distanceKm === 'number'
                      ? `${analytics.distanceKm.toFixed(0)} km`
                      : '—'}
                  </span>
                </div>
                <div className={styles.fuelStatMeta}>{t('fuel.distanceTracked')}</div>
              </div>
            </div>

            <div className={styles.fuelLeadGrid}>
              <div className={styles.panel}>
                <div className={styles.fuelPanelHeader}>
                  <div className={styles.panelHeadStack}>
                    <h2 className={styles.panelTitle}>{t('fuel.trend')}</h2>
                    <p className={styles.fuelPanelMeta}>{t('fuel.rangeLabel')}</p>
                  </div>
                  {latestDay ? (
                    <div className={styles.fuelTrendValue}>
                      <strong>{formatNumber(latestDay.lPer100, lang, 1)}</strong>
                      <span>{formatDateTime(latestDay.day, lang)}</span>
                    </div>
                  ) : null}
                </div>
                {trend.length > 1 ? (
                  <>
                    <TrendChart data={trend} />
                    <div className={styles.trendAxis}>
                      <span>
                        {t('fuel.minLabel')} {trendMin == null ? '—' : formatNumber(trendMin, lang, 1)}
                      </span>
                      <span>
                        {t('fuel.maxLabel')} {trendMax == null ? '—' : formatNumber(trendMax, lang, 1)}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className={styles.muted}>{t('fuel.noTrendData')}</p>
                )}
              </div>

              <div className={styles.fuelCalloutGrid}>
                <div className={styles.fuelCalloutCard}>
                  <div className={styles.fuelCalloutLabel}>{t('fuel.topBurner')}</div>
                  <div className={styles.fuelCalloutValue}>
                    {topBurner ? topBurner.plate || topBurner.vehicleId : '—'}
                  </div>
                  <div className={styles.fuelCalloutMeta}>
                    {topBurner
                      ? `${formatNumber(topBurner.litersPer100Km, lang, 1)} ${t('fuel.l100')}`
                      : t('fuel.noVehicleData')}
                  </div>
                </div>
                <div className={styles.fuelCalloutCard}>
                  <div className={styles.fuelCalloutLabel}>{t('fuel.mostEfficient')}</div>
                  <div className={styles.fuelCalloutValue}>
                    {mostEfficient ? mostEfficient.plate || mostEfficient.vehicleId : '—'}
                  </div>
                  <div className={styles.fuelCalloutMeta}>
                    {mostEfficient
                      ? `${formatNumber(mostEfficient.litersPer100Km, lang, 1)} ${t('fuel.l100')}`
                      : t('fuel.noVehicleData')}
                  </div>
                </div>
                <div className={styles.fuelCalloutCard}>
                  <div className={styles.fuelCalloutLabel}>{t('fuel.logCount')}</div>
                  <div className={styles.fuelCalloutValue}>{rows.length}</div>
                  <div className={styles.fuelCalloutMeta}>{t('fuel.searchHint')}</div>
                </div>
              </div>
            </div>
          </>
        ) : null}

        <div className={styles.fuelSectionGrid}>
          {!planRequired && probeVehicles.length > 0 ? (
            <div className={styles.panel}>
              <div className={styles.fuelPanelHeader}>
                <div className={styles.panelHeadStack}>
                  <h2 className={styles.panelTitle}>{t('fuel.tankLevel')}</h2>
                  <p className={styles.fuelPanelMeta}>{t('fuel.liveSignal')}</p>
                </div>
                <span className={`${styles.fuelBadge} ${probeToneClass}`}>
                  {probePct == null ? '—' : `${probePct.toFixed(0)}%`}
                </span>
              </div>
              <div className={styles.fuelControlRow}>
                <select
                  className={styles.select}
                  value={probeVehicleId}
                  aria-label={t('fuel.probeVehicle')}
                  onChange={(e) => onProbeVehicleChange?.(e.target.value)}
                >
                  {probeVehicles.map((v) => (
                    <option key={v.vehicleId} value={v.vehicleId}>
                      {v.plate || v.vehicleId}
                    </option>
                  ))}
                </select>
                {probeSeries?.currentUpdatedAt ? (
                  <span className={styles.fuelPanelMeta}>
                    {t('fuel.lastSeen')} {formatDateTime(probeSeries.currentUpdatedAt, lang)}
                  </span>
                ) : null}
              </div>
              {probeSeries?.theftTip ? (
                <div className={styles.bannerWarn} style={{ marginTop: 10 }}>
                  {t('fuel.theftTip')}
                </div>
              ) : null}
              {!probeSeries?.capFuelProbe && probeSeries?.currentPct == null ? (
                <p className={styles.muted}>{t('fuel.noProbe')}</p>
              ) : tankTrend.length > 1 ? (
                <>
                  <TrendChart data={tankTrend} />
                  <div className={styles.trendAxis}>
                    <span>{t('fuel.emptyLevel')}</span>
                    <span>{t('fuel.fullLevel')}</span>
                  </div>
                </>
              ) : (
                <p className={styles.muted}>{t('fuel.noProbeData')}</p>
              )}
            </div>
          ) : null}

          {canImport ? (
            <div className={styles.panel}>
              <div className={styles.fuelPanelHeader}>
                <div className={styles.panelHeadStack}>
                  <h2 className={styles.panelTitle}>{t('fuel.importTitle')}</h2>
                  <p className={styles.fuelPanelMeta}>{t('fuel.importHelp')}</p>
                </div>
                <span className={`${styles.fuelBadge} ${styles.fuelBadgeNeutral}`}>
                  {t('fuel.importChecklist')}
                </span>
              </div>
              <div className={styles.fuelActionStack}>
                <div className={styles.pageActions}>
                  {onDownloadTemplate ? (
                    <Button variant="ghost" onClick={onDownloadTemplate} disabled={importBusy}>
                      {t('fuel.downloadTemplate')}
                    </Button>
                  ) : null}
                  {onCreateDefaultMapping ? (
                    <Button variant="ghost" onClick={onCreateDefaultMapping} disabled={importBusy}>
                      {t('fuel.createMapping')}
                    </Button>
                  ) : null}
                </div>
                <div className={styles.fuelControlRow}>
                  {mappings.length > 0 && onMappingChange ? (
                    <select
                      className={styles.search}
                      value={mappingId}
                      onChange={(e) => onMappingChange(e.target.value)}
                      aria-label={t('fuel.mapping')}
                    >
                      <option value="">{t('fuel.defaultMapping')}</option>
                      {mappings.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.supplierName}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  <Button
                    variant="secondary"
                    onClick={() => fileRef.current?.click()}
                    disabled={importBusy}
                  >
                    {t('fuel.importCsv')}
                  </Button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".csv,text/csv"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (!f || !onImportDryRun) return;
                      setLocalFileName(f.name);
                      onImportDryRun(f);
                    }}
                  />
                </div>
                {localFileName ? (
                  <span className={styles.fuelPanelMeta}>
                    {t('fuel.selectedFile')}: {localFileName}
                  </span>
                ) : null}
              </div>
              {importPreview ? (
                <div className={styles.fuelPreviewBlock}>
                  <p className={styles.fuelPreviewStats}>
                    {t('fuel.previewStats', {
                      rows: importPreview.stats?.rows ?? 0,
                      skipped: importPreview.stats?.skipped ?? 0,
                      warnings: importPreview.stats?.warnings ?? 0,
                    })}
                  </p>
                  {(importPreview.errors || []).length > 0 ? (
                    <div className={styles.tableWrap}>
                      <table className={styles.table}>
                        <thead>
                          <tr>
                            <th>{t('fuel.line')}</th>
                            <th>{t('fuel.message')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(importPreview.errors || []).slice(0, 20).map((e, i) => (
                            <tr key={`${e.line}-${i}`}>
                              <td>{e.line ?? '—'}</td>
                              <td>{e.message || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                  <div className={styles.pageActions}>
                    {onImportConfirm ? (
                      <Button variant="primary" onClick={onImportConfirm} disabled={importBusy}>
                        {t('fuel.confirmImport')}
                      </Button>
                    ) : null}
                    {onImportCancel ? (
                      <Button variant="ghost" onClick={onImportCancel} disabled={importBusy}>
                        {t('common.cancel')}
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {rankedVehicles.length > 0 ? (
          <div className={styles.panel} style={{ marginTop: 18 }}>
            <div className={styles.fuelPanelHeader}>
              <div className={styles.panelHeadStack}>
                <h2 className={styles.panelTitle}>{t('fuel.byVehicle')}</h2>
                <p className={styles.fuelPanelMeta}>{t('fuel.byVehicleHint')}</p>
              </div>
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t('fuel.vehicle')}</th>
                    <th>{t('fuel.l100')}</th>
                    <th>{t('fuel.costPerKm')}</th>
                    <th>{t('fuel.liters')}</th>
                    <th>{t('fuel.distance')}</th>
                    <th>{t('fuel.risk')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rankedVehicles.map((v) => (
                    <tr key={v.vehicleId}>
                      <td>
                        {onOpenVehicle ? (
                          <button
                            type="button"
                            className={styles.linkBtn}
                            onClick={() => onOpenVehicle(v.vehicleId)}
                          >
                            {v.plate || v.vehicleId}
                          </button>
                        ) : (
                          v.plate || v.vehicleId
                        )}
                      </td>
                      <td>{v.litersPer100Km.toFixed(1)}</td>
                      <td>{formatMoney(v.costPerKm, lang, currency)}</td>
                      <td>{v.liters.toFixed(0)}</td>
                      <td>{v.distanceKm.toFixed(0)} km</td>
                      <td>
                        <span className={`${styles.fuelBadge} ${fuelRiskTone(v.litersPer100Km)}`}>
                          {v.litersPer100Km >= 32
                            ? t('fuel.riskHigh')
                            : v.litersPer100Km >= 24
                              ? t('fuel.riskWatch')
                              : t('fuel.riskGood')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        <div className={styles.panel} style={{ marginTop: 18 }}>
          <div className={styles.fuelPanelHeader}>
            <div className={styles.panelHeadStack}>
              <h2 className={styles.panelTitle}>{t('fuel.logsTitle')}</h2>
              <p className={styles.fuelPanelMeta}>{t('fuel.logsHint')}</p>
            </div>
            <span className={`${styles.fuelBadge} ${styles.fuelBadgeNeutral}`}>
              {t('common.resultsCount', { count: pager.total })}
            </span>
          </div>
          <div className={styles.listToolbar}>
            <SearchInput
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={t('fuel.search')}
              wrapperClassName={styles.listSearch}
            />
          </div>

          {loading ? (
            <ul className={styles.skeletonList} aria-busy="true">
              {Array.from({ length: 5 }, (_, i) => (
                <li key={i} className={styles.skeletonListItem}>
                  <div className={styles.skeletonLine} style={{ width: '60%' }} />
                </li>
              ))}
            </ul>
          ) : rows.length === 0 ? (
            <EmptyState title={t('fuel.empty')} icon="fuel" />
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t('fuel.when')}</th>
                    <th>{t('fuel.vehicle')}</th>
                    <th>{t('fuel.liters')}</th>
                    <th>{t('fuel.cost')}</th>
                    <th>{t('fuel.odometer')}</th>
                    <th>{t('fuel.job')}</th>
                    <th>{t('fuel.notes')}</th>
                    <th>{t('fuel.variance')}</th>
                  </tr>
                </thead>
                <tbody>
                  {pager.paged.map((r) => {
                    const hasVariance = String(r.varianceTip || '').trim().length > 0;
                    return (
                      <tr
                        key={r.id}
                        className={hasVariance ? styles.fuelVarianceRow : undefined}
                      >
                        <td>{formatDateTime(r.loggedAt, lang)}</td>
                        <td>
                          {onOpenVehicle ? (
                            <button
                              type="button"
                              className={styles.linkBtn}
                              onClick={() => onOpenVehicle(r.vehicleId)}
                            >
                              {r.vehiclePlate || r.vehicleId || '—'}
                            </button>
                          ) : (
                            r.vehiclePlate || r.vehicleId || '—'
                          )}
                        </td>
                        <td>{Number.isFinite(r.liters) ? formatNumber(r.liters, lang, 1) : '—'}</td>
                        <td>
                          {Number.isFinite(r.costMad) && r.costMad > 0
                            ? formatMoney(r.costMad, lang, currency)
                            : '—'}
                        </td>
                        <td>
                          {Number.isFinite(r.odometer) && r.odometer > 0
                            ? formatNumber(r.odometer, lang, 0)
                            : '—'}
                        </td>
                        <td>
                          {r.jobId && onOpenJob ? (
                            <button
                              type="button"
                              className={styles.linkBtn}
                              onClick={() => onOpenJob(r.jobId!)}
                            >
                              {r.jobId}
                            </button>
                          ) : (
                            r.jobId || '—'
                          )}
                        </td>
                        <td>{r.notes || '—'}</td>
                        <td>
                          {hasVariance ? (
                            <div className={styles.fuelVarianceCell}>
                              <span className={`${styles.fuelBadge} ${styles.fuelBadgeWatch}`}>
                                {t('fuel.review')}
                              </span>
                              <span className={styles.muted}>{r.varianceTip}</span>
                            </div>
                          ) : (
                            <span className={styles.muted}>{t('fuel.noVariance')}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <TablePagination
                page={pager.page}
                pageSize={pager.pageSize}
                total={pager.total}
                onPageChange={pager.setPage}
                onPageSizeChange={pager.setPageSize}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
