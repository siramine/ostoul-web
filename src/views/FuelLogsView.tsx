import { useRef, useState } from 'react';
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
}: FuelLogsViewProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const fileRef = useRef<HTMLInputElement>(null);
  const [localFileName, setLocalFileName] = useState('');
  const pager = useClientPager(rows, query);
  const trend = (analytics?.daily || []).map((d) =>
    Number.isFinite(d.lPer100) ? d.lPer100 : 0,
  );
  const tankTrend = (probeSeries?.points || []).map((p) =>
    Number.isFinite(p.avgPct) ? p.avgPct : 0,
  );
  const canImport = !planRequired && allowWrite && !!onImportDryRun;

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
      {planRequired ? (
        <EmptyState title={t('fuel.planRequired')} icon="fuel" />
      ) : null}

      {canImport ? (
        <div className={styles.panel} style={{ marginTop: 12, padding: 12 }}>
          <h2 className={styles.panelTitle}>{t('fuel.importTitle')}</h2>
          <p className={styles.muted}>{t('fuel.importHelp')}</p>
          <div className={styles.pageActions} style={{ marginTop: 8, flexWrap: 'wrap', gap: 8 }}>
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
            {mappings.length > 0 && onMappingChange ? (
              <select
                className={styles.search}
                style={{ maxWidth: 220 }}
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
            {localFileName ? <span className={styles.muted}>{localFileName}</span> : null}
          </div>
          {importPreview ? (
            <div style={{ marginTop: 12 }}>
              <p>
                {t('fuel.previewStats', {
                  rows: importPreview.stats?.rows ?? 0,
                  skipped: importPreview.stats?.skipped ?? 0,
                  warnings: importPreview.stats?.warnings ?? 0,
                })}
              </p>
              {(importPreview.errors || []).length > 0 ? (
                <div className={styles.tableWrap} style={{ marginTop: 8 }}>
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
              <div className={styles.pageActions} style={{ marginTop: 8, gap: 8 }}>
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

      {analytics ? (
        <>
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
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>{t('fuel.costPerKm')}</div>
              <div className={styles.statValueRow}>
                <span className={styles.statValue}>
                  {typeof analytics.costPerKm === 'number' ? analytics.costPerKm.toFixed(2) : '—'}
                </span>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>{t('fuel.liters')}</div>
              <div className={styles.statValueRow}>
                <span className={styles.statValue}>
                  {typeof analytics.liters === 'number' ? analytics.liters.toFixed(0) : '—'}
                </span>
              </div>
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
            </div>
          </div>
          {trend.length > 1 ? (
            <div className={styles.panel} style={{ marginTop: 12, padding: 12 }}>
              <h2 className={styles.panelTitle}>{t('fuel.trend')}</h2>
              <TrendChart data={trend} />
            </div>
          ) : null}
        </>
      ) : null}
      {analytics?.dataQuality ? <p className={styles.muted}>{analytics.dataQuality}</p> : null}

      {!planRequired && probeVehicles.length > 0 ? (
        <div className={styles.panel} style={{ marginTop: 16, padding: 12 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <h2 className={styles.panelTitle} style={{ margin: 0 }}>
              {t('fuel.tankLevel')}
            </h2>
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
            <span className={styles.statValue}>
              {typeof probeSeries?.currentPct === 'number'
                ? `${probeSeries.currentPct.toFixed(0)}%`
                : '—'}
            </span>
          </div>
          {probeSeries?.theftTip ? (
            <p className={styles.muted} style={{ marginTop: 8 }}>
              {t('fuel.theftTip')}
            </p>
          ) : null}
          {!probeSeries?.capFuelProbe && probeSeries?.currentPct == null ? (
            <p className={styles.muted} style={{ marginTop: 8 }}>
              {t('fuel.noProbe')}
            </p>
          ) : tankTrend.length > 1 ? (
            <div style={{ marginTop: 8 }}>
              <TrendChart data={tankTrend} />
            </div>
          ) : (
            <p className={styles.muted} style={{ marginTop: 8 }}>
              {t('fuel.noProbeData')}
            </p>
          )}
        </div>
      ) : null}

      {byVehicle.length > 0 ? (
        <div style={{ marginTop: 20 }}>
          <h2 className={styles.sectionTitle}>{t('fuel.byVehicle')}</h2>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t('fuel.vehicle')}</th>
                  <th>{t('fuel.l100')}</th>
                  <th>{t('fuel.costPerKm')}</th>
                  <th>{t('fuel.liters')}</th>
                  <th>{t('fuel.distance')}</th>
                </tr>
              </thead>
              <tbody>
                {byVehicle.map((v) => (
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
                    <td>{v.costPerKm.toFixed(2)}</td>
                    <td>{v.liters.toFixed(0)}</td>
                    <td>{v.distanceKm.toFixed(0)} km</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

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
              {pager.paged.map((r) => (
                <tr key={r.id}>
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
                      ? formatMoney(r.costMad, lang, getStoredCurrency())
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
                  <td className={styles.muted}>{r.varianceTip || '—'}</td>
                </tr>
              ))}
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
  );
}
