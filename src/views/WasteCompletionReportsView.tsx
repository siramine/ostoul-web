import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export interface WasteCompletionReportsViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenContracts?: () => void;
}

type Contract = {
  id: string;
  name: string;
  municipality?: string;
};

type ReportRow = {
  runId?: string;
  runDate?: string;
  routeId?: string;
  routeName?: string;
  stopId?: string;
  stopName?: string;
  seq?: number;
  status?: string;
  verifyMethod?: string;
  evidenceObjectKey?: string;
  missReason?: string;
};

type Report = {
  contractId?: string;
  contractName?: string;
  municipality?: string;
  from?: string;
  to?: string;
  runs?: number;
  stopsTotal?: number;
  serviced?: number;
  skipped?: number;
  missed?: number;
  pending?: number;
  withEvidence?: number;
  items?: ReportRow[];
};

function defaultDates(): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to.getTime() - 7 * 24 * 60 * 60 * 1000);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

export function WasteCompletionReportsView({
  planRequired,
  onOpenBilling,
  onOpenContracts,
}: WasteCompletionReportsViewProps) {
  const { t } = useTranslation();
  const initial = defaultDates();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [contractId, setContractId] = useState('');
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);

  const loadContracts = useCallback(async () => {
    if (planRequired) return;
    try {
      const res = await api.listWasteContracts();
      const items = (res.items || []) as Contract[];
      setContracts(items);
      setContractId((prev) => prev || items[0]?.id || '');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [planRequired]);

  const load = useCallback(async () => {
    if (planRequired) {
      setLoading(false);
      return;
    }
    if (!contractId) {
      setReport(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const out = (await api.getWasteCompletionReport({
        contractId,
        from,
        to,
      })) as Report;
      setReport(out);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [planRequired, contractId, from, to]);

  useEffect(() => {
    void loadContracts();
  }, [loadContracts]);

  useEffect(() => {
    void load();
  }, [load]);

  const download = async (format: 'csv' | 'pdf') => {
    if (!contractId) return;
    setDownloading(true);
    setError(null);
    try {
      if (format === 'csv') {
        await api.downloadWasteCompletionCsv({ contractId, from, to });
      } else {
        await api.downloadWasteCompletionPdf({ contractId, from, to });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setDownloading(false);
    }
  };

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('waste.completionTitle')} subtitle={t('waste.subtitle')} />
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

  const statusLabel = (status?: string) => {
    if (!status) return '—';
    if (status === 'missed') return t('waste.stopStatus.missed');
    return t(`waste.stopStatus.${status}`, { defaultValue: status });
  };

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('waste.completionTitle')}
        subtitle={t('waste.completionSubtitle')}
      />
      <div className={styles.listToolbar} style={{ gap: 8, flexWrap: 'wrap' }}>
        <label className={styles.ccField}>
          <span className={styles.ccFieldLabel}>{t('waste.contract')}</span>
          <select
            className={styles.select}
            value={contractId}
            onChange={(e) => setContractId(e.target.value)}
          >
            {contracts.length === 0 ? (
              <option value="">{t('waste.emptyContracts')}</option>
            ) : null}
            {contracts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.municipality ? ` · ${c.municipality}` : ''}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.ccField}>
          <span className={styles.ccFieldLabel}>{t('waste.from')}</span>
          <input
            type="date"
            className={styles.select}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label className={styles.ccField}>
          <span className={styles.ccFieldLabel}>{t('waste.to')}</span>
          <input
            type="date"
            className={styles.select}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <Button variant="secondary" onClick={() => void load()} disabled={loading}>
          {t('waste.refresh')}
        </Button>
        <Button
          variant="secondary"
          onClick={() => void download('csv')}
          disabled={!contractId || downloading}
        >
          {t('waste.downloadCsv')}
        </Button>
        <Button
          variant="secondary"
          onClick={() => void download('pdf')}
          disabled={!contractId || downloading}
        >
          {t('waste.downloadPdf')}
        </Button>
      </div>

      {error ? <p className={styles.bannerWarn}>{error}</p> : null}

      {loading ? (
        <p className={styles.muted}>{t('waste.loading')}</p>
      ) : !contractId ? (
        <EmptyState
          title={t('waste.emptyContracts')}
          hint={t('waste.emptyContractsHint')}
          icon="file-text"
          action={
            onOpenContracts ? (
              <Button variant="primary" onClick={onOpenContracts}>
                {t('waste.openContracts')}
              </Button>
            ) : null
          }
        />
      ) : report ? (
        <>
          <div className={styles.listToolbar} style={{ gap: 16, flexWrap: 'wrap' }}>
            <span>
              {t('waste.completionSummary', {
                runs: report.runs ?? 0,
                serviced: report.serviced ?? 0,
                missed: report.missed ?? 0,
                skipped: report.skipped ?? 0,
                evidence: report.withEvidence ?? 0,
              })}
            </span>
          </div>
          {(report.items || []).length === 0 ? (
            <EmptyState
              title={t('waste.completionNoRows')}
              hint={t('waste.completionEmptyHint')}
              icon="file-text"
            />
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t('waste.date')}</th>
                    <th>{t('waste.route')}</th>
                    <th>{t('waste.stopName')}</th>
                    <th>{t('waste.status')}</th>
                    <th>{t('waste.evidence')}</th>
                    <th>{t('waste.reason')}</th>
                  </tr>
                </thead>
                <tbody>
                  {(report.items || []).map((row, i) => (
                    <tr key={`${row.runId}-${row.stopId}-${i}`}>
                      <td>{row.runDate || '—'}</td>
                      <td>{row.routeName || row.routeId || '—'}</td>
                      <td>{row.stopName || row.stopId || '—'}</td>
                      <td>{statusLabel(row.status)}</td>
                      <td>
                        {row.evidenceObjectKey
                          ? t('waste.evidenceYes')
                          : t('waste.evidenceNo')}
                      </td>
                      <td>
                        {row.missReason
                          ? t(`waste.missReason.${row.missReason}`, {
                              defaultValue: row.missReason,
                            })
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
