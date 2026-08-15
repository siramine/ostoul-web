import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export interface FieldServiceBoardViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenJob?: (jobId: string) => void;
}

type BoardRow = {
  jobId?: string;
  reference?: string;
  customerName?: string;
  status?: string;
  priority?: string;
  branchId?: string;
  customerRef?: string;
  slaDueAt?: string;
  serviceWindowStart?: string;
  serviceWindowEnd?: string;
  slaState?: string;
  hasPod?: boolean;
  scheduledStart?: string;
};

function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}

function fmtWhen(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

export function FieldServiceBoardView({
  planRequired,
  onOpenBilling,
  onOpenJob,
}: FieldServiceBoardViewProps) {
  const { t } = useTranslation();
  const [date, setDate] = useState(todayISODate);
  const [branchId, setBranchId] = useState('');
  const [sla, setSla] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<BoardRow[]>([]);
  const [presets, setPresets] = useState<{ id: string; name: string }[]>([]);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [jobForm, setJobForm] = useState({
    presetId: '',
    customerRef: '',
    reference: '',
    customerName: '',
  });

  const load = useCallback(async () => {
    if (planRequired) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [board, presetRes] = await Promise.all([
        api.listFieldServiceBoard({
          date,
          branchId: branchId.trim() || undefined,
          sla: sla || undefined,
          status: status || undefined,
          priority: priority || undefined,
        }),
        api.listFieldServicePresets(),
      ]);
      setRows((board.items || []) as BoardRow[]);
      setPresets(
        ((presetRes.items || []) as { id: string; name: string; active?: boolean }[])
          .filter((p) => p.active !== false)
          .map((p) => ({ id: p.id, name: p.name })),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [planRequired, date, branchId, sla, status, priority]);

  useEffect(() => {
    void load();
  }, [load]);

  const createJob = async () => {
    if (!jobForm.presetId) return;
    setSaving(true);
    setError(null);
    try {
      const out = await api.createFieldServiceJob({
        presetId: jobForm.presetId,
        customerRef: jobForm.customerRef.trim(),
        reference: jobForm.reference.trim(),
        customerName: jobForm.customerName.trim(),
        scheduledStart: `${date}T09:00:00.000Z`,
      });
      const job = out.job as { id?: string } | undefined;
      setCreating(false);
      setJobForm({ presetId: '', customerRef: '', reference: '', customerName: '' });
      await load();
      if (job?.id && onOpenJob) onOpenJob(job.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const slaLabel = (state?: string) => {
    switch (state) {
      case 'breached':
        return t('fieldService.slaBreached');
      case 'due_soon':
        return t('fieldService.slaDueSoon');
      case 'rescued':
        return t('fieldService.slaRescued');
      case 'ok':
        return t('fieldService.slaOk');
      case 'none':
        return t('fieldService.slaNone');
      default:
        return state || '—';
    }
  };

  const slaPillClass = (state?: string) => {
    switch (state) {
      case 'breached':
        return styles.slaPillBreached;
      case 'due_soon':
        return styles.slaPillDueSoon;
      case 'rescued':
        return styles.slaPillRescued;
      case 'ok':
        return styles.slaPillOk;
      default:
        return '';
    }
  };

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('fieldService.title')} subtitle={t('fieldService.subtitle')} />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('fieldService.planRequired')}
            hint={t('fieldService.planRequiredHint')}
            icon="file-text"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('fieldService.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('fieldService.boardTitle')}
        subtitle={t('fieldService.boardSubtitle')}
        actions={
          <Button variant="primary" onClick={() => setCreating((v) => !v)}>
            {t('fieldService.newJob')}
          </Button>
        }
      />
      <div className={styles.jobsBody}>
        <div className={styles.ccToolbar}>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('fieldService.date')}</span>
            <input
              type="date"
              className={styles.select}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('fieldService.branchId')}</span>
            <input
              className={styles.select}
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              placeholder={t('fieldService.branchOptional')}
            />
          </label>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('fieldService.slaFilter')}</span>
            <select className={styles.select} value={sla} onChange={(e) => setSla(e.target.value)}>
              <option value="">{t('fieldService.slaAll')}</option>
              <option value="ok">{t('fieldService.slaOk')}</option>
              <option value="due_soon">{t('fieldService.slaDueSoon')}</option>
              <option value="breached">{t('fieldService.slaBreached')}</option>
              <option value="rescued">{t('fieldService.slaRescued')}</option>
              <option value="none">{t('fieldService.slaNone')}</option>
            </select>
          </label>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('fieldService.status')}</span>
            <select className={styles.select} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{t('fieldService.statusAll')}</option>
              <option value="draft">draft</option>
              <option value="assigned">assigned</option>
              <option value="in_progress">in_progress</option>
              <option value="completed">completed</option>
              <option value="cancelled">cancelled</option>
              <option value="failed">failed</option>
            </select>
          </label>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('fieldService.priority')}</span>
            <select
              className={styles.select}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="">{t('fieldService.priorityAll')}</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </label>
          <Button variant="secondary" onClick={() => void load()}>
            {t('fieldService.refresh')}
          </Button>
        </div>

        {creating ? (
          <div className={styles.ccToolbar} style={{ flexDirection: 'column', alignItems: 'stretch', marginBottom: 16 }}>
            <h3 style={{ margin: 0 }}>{t('fieldService.newJob')}</h3>
            <label className={styles.ccField}>
              <span className={styles.ccFieldLabel}>{t('fieldService.preset')}</span>
              <select
                className={styles.select}
                value={jobForm.presetId}
                onChange={(e) => setJobForm((f) => ({ ...f, presetId: e.target.value }))}
              >
                <option value="">{t('fieldService.selectPreset')}</option>
                {presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.ccField}>
              <span className={styles.ccFieldLabel}>{t('fieldService.customerRef')}</span>
              <input
                className={styles.select}
                value={jobForm.customerRef}
                onChange={(e) => setJobForm((f) => ({ ...f, customerRef: e.target.value }))}
              />
            </label>
            <label className={styles.ccField}>
              <span className={styles.ccFieldLabel}>{t('fieldService.reference')}</span>
              <input
                className={styles.select}
                value={jobForm.reference}
                onChange={(e) => setJobForm((f) => ({ ...f, reference: e.target.value }))}
              />
            </label>
            <label className={styles.ccField}>
              <span className={styles.ccFieldLabel}>{t('fieldService.customerName')}</span>
              <input
                className={styles.select}
                value={jobForm.customerName}
                onChange={(e) => setJobForm((f) => ({ ...f, customerName: e.target.value }))}
              />
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button variant="secondary" onClick={() => setCreating(false)} disabled={saving}>
                {t('fieldService.cancel')}
              </Button>
              <Button
                variant="primary"
                onClick={() => void createJob()}
                disabled={saving || !jobForm.presetId}
              >
                {saving ? t('fieldService.saving') : t('fieldService.createJob')}
              </Button>
            </div>
          </div>
        ) : null}

        {error ? <p className={styles.bannerWarn}>{error}</p> : null}
        {loading ? (
          <p className={styles.muted}>{t('fieldService.loading')}</p>
        ) : rows.length === 0 ? (
          <EmptyState
            title={t('fieldService.emptyBoard')}
            hint={t('fieldService.emptyBoardHint')}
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
                  <th>{t('fieldService.priority')}</th>
                  <th>{t('fieldService.sla')}</th>
                  <th>{t('fieldService.slaDue')}</th>
                  <th>{t('fieldService.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.jobId}
                    className={row.slaState === 'breached' ? styles.slaRowBreached : undefined}
                  >
                    <td>{row.reference || row.jobId}</td>
                    <td>{row.customerName || '—'}</td>
                    <td>{row.customerRef || '—'}</td>
                    <td>{row.status || '—'}</td>
                    <td>{row.priority || '—'}</td>
                    <td>
                      <span className={`${styles.pill} ${slaPillClass(row.slaState)}`}>
                        {slaLabel(row.slaState)}
                      </span>
                    </td>
                    <td>{fmtWhen(row.slaDueAt)}</td>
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
                            onClick={() => {
                              setBusyId(row.jobId!);
                              void api
                                .downloadFieldServiceProofPack(row.jobId!)
                                .catch((e) =>
                                  setError(e instanceof Error ? e.message : String(e)),
                                )
                                .finally(() => setBusyId(null));
                            }}
                          >
                            {t('fieldService.downloadProofPack')}
                          </Button>
                        ) : (
                          '—'
                        )}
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
