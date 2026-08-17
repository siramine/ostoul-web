import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { FilterMenu } from '../components/ui/FilterMenu';
import { PageHeader } from '../components/ui/PageHeader';
import { api } from '../lib/api/client';
import { jobMeta } from '../lib/meta';
import styles from './views.module.css';

export interface FieldServiceBoardViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenJob?: (jobId: string) => void;
  onOpenPresets?: () => void;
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

function slaMetaFor(
  state: string | undefined,
  t: (key: string, opts?: Record<string, unknown>) => string,
): [string, string, string] {
  const labels: Record<string, [string, string, string]> = {
    breached: [t('fieldService.slaBreached'), 'var(--red)', 'var(--red-subtle)'],
    due_soon: [t('fieldService.slaDueSoon'), 'var(--amber)', 'var(--amber-subtle)'],
    rescued: [t('fieldService.slaRescued'), 'var(--blue)', 'var(--blue-subtle)'],
    ok: [t('fieldService.slaOk'), 'var(--green)', 'var(--green-subtle)'],
    none: [t('fieldService.slaNone'), 'var(--muted)', 'var(--surface-2)'],
  };
  return labels[state || ''] ?? [state || '—', 'var(--muted)', 'var(--surface-2)'];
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
  onOpenPresets,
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

  const columns: DataTableColumn[] = useMemo(
    () => [
      { id: 'reference', label: t('fieldService.reference') },
      { id: 'customer', label: t('fieldService.customer') },
      { id: 'customerRef', label: t('fieldService.customerRef') },
      { id: 'status', label: t('fieldService.status') },
      { id: 'priority', label: t('fieldService.priority') },
      { id: 'sla', label: t('fieldService.sla') },
      { id: 'due', label: t('fieldService.slaDue') },
      { id: 'actions', label: '', align: 'right' },
    ],
    [t],
  );

  const tableRows: DataTableRow[] = useMemo(
    () =>
      rows
        .filter((row) => row.jobId)
        .map((row) => {
          const [stLabel, stColor, stBg] = jobMeta(row.status || 'draft');
          const [slaLabelText, slaColor, slaBg] = slaMetaFor(row.slaState, t);
          return {
            id: row.jobId!,
            onClick: onOpenJob ? () => onOpenJob(row.jobId!) : undefined,
            cells: {
              reference: { kind: 'text', value: row.reference || row.jobId!, weight: 600 },
              customer: { kind: 'text', value: row.customerName || '—' },
              customerRef: { kind: 'text', value: row.customerRef || '—' },
              status: {
                kind: 'badge',
                label: stLabel,
                color: stColor,
                background: stBg,
                dot: true,
              },
              priority: { kind: 'text', value: row.priority || '—' },
              sla: {
                kind: 'badge',
                label: slaLabelText,
                color: slaColor,
                background: slaBg,
                dot: true,
              },
              due: { kind: 'text', value: fmtWhen(row.slaDueAt) },
              actions: {
                kind: 'actions',
                actions: [
                  ...(onOpenJob
                    ? [
                        {
                          id: 'open',
                          label: t('fieldService.openJob'),
                          icon: 'file-text' as const,
                          tone: 'accent' as const,
                          onClick: () => onOpenJob(row.jobId!),
                        },
                      ]
                    : []),
                  {
                    id: 'pack',
                    label: t('fieldService.downloadProofPack'),
                    icon: 'download' as const,
                    disabled: busyId === row.jobId,
                    onClick: () => {
                      setBusyId(row.jobId!);
                      void api
                        .downloadFieldServiceProofPack(row.jobId!)
                        .catch((e) => setError(e instanceof Error ? e.message : String(e)))
                        .finally(() => setBusyId(null));
                    },
                  },
                ],
              },
            },
          };
        }),
    [rows, onOpenJob, t, busyId],
  );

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
        <div className={styles.listToolbar}>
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
          <FilterMenu
            label={t('fieldService.slaFilter')}
            value={sla || null}
            onChange={(v) => setSla(v ?? '')}
            allLabel={t('fieldService.slaAll')}
            options={[
              { value: 'ok', label: t('fieldService.slaOk') },
              { value: 'due_soon', label: t('fieldService.slaDueSoon') },
              { value: 'breached', label: t('fieldService.slaBreached') },
              { value: 'rescued', label: t('fieldService.slaRescued') },
              { value: 'none', label: t('fieldService.slaNone') },
            ]}
          />
          <FilterMenu
            label={t('fieldService.status')}
            value={status || null}
            onChange={(v) => setStatus(v ?? '')}
            allLabel={t('fieldService.statusAll')}
            options={[
              { value: 'draft', label: jobMeta('draft')[0] },
              { value: 'assigned', label: jobMeta('assigned')[0] },
              { value: 'in_progress', label: jobMeta('in_progress')[0] },
              { value: 'completed', label: jobMeta('completed')[0] },
              { value: 'cancelled', label: jobMeta('cancelled')[0] },
              { value: 'failed', label: jobMeta('failed')[0] },
            ]}
          />
          <FilterMenu
            label={t('fieldService.priority')}
            value={priority || null}
            onChange={(v) => setPriority(v ?? '')}
            allLabel={t('fieldService.priorityAll')}
            options={[
              { value: 'Low', label: t('jobs.priorityLow', { defaultValue: 'Low' }) },
              { value: 'Medium', label: t('jobs.priorityMedium', { defaultValue: 'Medium' }) },
              { value: 'High', label: t('jobs.priorityHigh', { defaultValue: 'High' }) },
              { value: 'Urgent', label: t('jobs.priorityUrgent', { defaultValue: 'Urgent' }) },
            ]}
          />
          <Button variant="secondary" onClick={() => void load()}>
            {t('fieldService.refresh')}
          </Button>
        </div>

        {creating ? (
          <div className={styles.inlineFormCard}>
            <h3 className={styles.inlineFormCardTitle}>{t('fieldService.newJob')}</h3>
            <div className={styles.inlineFormGrid}>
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
                <span className={styles.ccFieldLabel}>{t('fieldService.customerName')}</span>
                <input
                  className={styles.select}
                  value={jobForm.customerName}
                  onChange={(e) => setJobForm((f) => ({ ...f, customerName: e.target.value }))}
                  placeholder={t('fieldService.customerNamePh', { defaultValue: 'Customer name' })}
                />
              </label>
              <label className={styles.ccField}>
                <span className={styles.ccFieldLabel}>{t('fieldService.customerRef')}</span>
                <input
                  className={styles.select}
                  value={jobForm.customerRef}
                  onChange={(e) => setJobForm((f) => ({ ...f, customerRef: e.target.value }))}
                  placeholder={t('fieldService.customerRefPh', { defaultValue: 'Work order / PO' })}
                />
              </label>
              <label className={styles.ccField}>
                <span className={styles.ccFieldLabel}>{t('fieldService.reference')}</span>
                <input
                  className={styles.select}
                  value={jobForm.reference}
                  onChange={(e) => setJobForm((f) => ({ ...f, reference: e.target.value }))}
                  placeholder={t('fieldService.referencePh', { defaultValue: 'Optional job reference' })}
                />
              </label>
              <div className={styles.inlineFormActions}>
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
          </div>
        ) : null}

        {error ? <p className={styles.bannerWarn}>{error}</p> : null}
        <DataTable
          columns={columns}
          rows={tableRows}
          loading={loading}
          skeletonRows={8}
          emptyState={
            <EmptyState
              title={t('fieldService.emptyBoard')}
              hint={t('fieldService.emptyBoardHint')}
              icon="file-text"
              action={
                onOpenPresets ? (
                  <Button variant="primary" onClick={onOpenPresets}>
                    {t('fieldService.openPresets')}
                  </Button>
                ) : null
              }
            />
          }
        />
      </div>
    </div>
  );
}
