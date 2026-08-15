import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export interface FieldServiceProofPacksViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenJob?: (jobId: string) => void;
}

type BoardRow = {
  jobId?: string;
  reference?: string;
  customerName?: string;
  customerRef?: string;
  status?: string;
  priority?: string;
  slaState?: string;
  hasPod?: boolean;
  scheduledStart?: string;
};

function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function FieldServiceProofPacksView({
  planRequired,
  onOpenBilling,
  onOpenJob,
}: FieldServiceProofPacksViewProps) {
  const { t } = useTranslation();
  const [date, setDate] = useState(todayISODate);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<BoardRow[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (planRequired) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const board = await api.listFieldServiceBoard({
        date,
        status: status || undefined,
      });
      setRows((board.items || []) as BoardRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [planRequired, date, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const downloadPack = async (jobId: string, format?: 'zip' | 'pdf') => {
    setBusyId(jobId);
    setError(null);
    try {
      await api.downloadFieldServiceProofPack(jobId, format);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  const shareTracking = async (jobId: string) => {
    setBusyId(jobId);
    setError(null);
    setShareMsg(null);
    try {
      const link = await api.createFieldServiceTrackingLink(jobId);
      const path = String(link.urlPath || (link.token ? `/t/${link.token}` : ''));
      const url = path.startsWith('http') ? path : `${window.location.origin}${path}`;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setShareMsg(t('fieldService.trackingCopied'));
      } else {
        setShareMsg(url);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  if (planRequired) {
    return (
      <div className={styles.page}>
        <PageHeader title={t('fieldService.proofPacksTitle')} subtitle={t('fieldService.subtitle')} />
        <div className={styles.panelPad}>
          <EmptyState
            title={t('fieldService.planRequired')}
            hint={t('fieldService.planRequiredHint')}
            icon="file-text"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('fieldService.openBilling')}
                </Button>
              ) : undefined
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title={t('fieldService.proofPacksTitle')}
        subtitle={t('fieldService.proofPacksSubtitle')}
      />
      <div className={styles.panelPad}>
        <div className={styles.ccToolbar}>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('fieldService.date')}</span>
            <input
              className={styles.input}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('fieldService.status')}</span>
            <select className={styles.input} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{t('fieldService.statusAll')}</option>
              <option value="draft">draft</option>
              <option value="assigned">assigned</option>
              <option value="in_progress">in_progress</option>
              <option value="completed">completed</option>
              <option value="cancelled">cancelled</option>
            </select>
          </label>
          <Button variant="secondary" onClick={() => void load()}>
            {t('fieldService.refresh')}
          </Button>
        </div>

        {error ? <p className={styles.bannerWarn}>{error}</p> : null}
        {shareMsg ? <p className={styles.muted}>{shareMsg}</p> : null}

        {loading ? (
          <p className={styles.muted}>{t('fieldService.loading')}</p>
        ) : rows.length === 0 ? (
          <EmptyState
            title={t('fieldService.emptyProofPacks')}
            hint={t('fieldService.emptyProofPacksHint')}
            icon="file-text"
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t('fieldService.reference')}</th>
                  <th>{t('fieldService.customer')}</th>
                  <th>{t('fieldService.customerRef')}</th>
                  <th>{t('fieldService.status')}</th>
                  <th>{t('fieldService.pod')}</th>
                  <th>{t('fieldService.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.jobId}>
                    <td>{row.reference || row.jobId}</td>
                    <td>{row.customerName || '—'}</td>
                    <td>{row.customerRef || '—'}</td>
                    <td>{row.status || '—'}</td>
                    <td>{row.hasPod ? t('fieldService.podYes') : t('fieldService.podNo')}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {row.jobId && onOpenJob ? (
                          <Button variant="secondary" onClick={() => onOpenJob(row.jobId!)}>
                            {t('fieldService.openJob')}
                          </Button>
                        ) : null}
                        {row.jobId ? (
                          <Button
                            variant="secondary"
                            disabled={busyId === row.jobId}
                            onClick={() => void downloadPack(row.jobId!)}
                          >
                            {t('fieldService.downloadProofPack')}
                          </Button>
                        ) : null}
                        {row.jobId ? (
                          <Button
                            variant="secondary"
                            disabled={busyId === row.jobId}
                            onClick={() => void shareTracking(row.jobId!)}
                          >
                            {t('fieldService.shareTracking')}
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
