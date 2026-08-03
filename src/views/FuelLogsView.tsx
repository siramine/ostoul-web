import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { TrendChart } from '../lib/charts';
import { formatDateTime, formatMad, formatNumber } from '../i18n/format';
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
}: FuelLogsViewProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const trend = (analytics?.daily || []).map((d) =>
    Number.isFinite(d.lPer100) ? d.lPer100 : 0,
  );

  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{t('fuel.title')}</h1>
          <p className={styles.pageSub}>{t('fuel.subtitle')}</p>
        </div>
        <div className={styles.pageActions}>
          {allowWrite && onCreate ? (
            <Button variant="primary" onClick={onCreate}>
              {t('fuel.logFuel')}
            </Button>
          ) : null}
        </div>
      </div>

      {planRequired ? (
        <p className={styles.muted}>{t('fuel.planRequired')}</p>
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

      <div className={styles.toolbar}>
        <input
          className={styles.search}
          placeholder={t('fuel.search')}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
      </div>

      {loading ? (
        <p className={styles.muted}>{t('common.loading')}</p>
      ) : rows.length === 0 ? (
        <p className={styles.muted}>{t('fuel.empty')}</p>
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
              {rows.map((r) => (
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
                      ? formatMad(r.costMad, lang)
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
        </div>
      )}
    </div>
  );
}
