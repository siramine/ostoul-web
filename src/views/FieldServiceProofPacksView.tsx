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

export interface FieldServiceProofPacksViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenJob?: (jobId: string) => void;
  onOpenPresets?: () => void;
  onManageTemplates?: () => void;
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

type TemplateRow = {
  id?: string;
  name?: string;
  locale?: string;
  isDefault?: boolean;
};

function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function FieldServiceProofPacksView({
  planRequired,
  onOpenBilling,
  onOpenJob,
  onOpenPresets,
  onManageTemplates,
}: FieldServiceProofPacksViewProps) {
  const { t } = useTranslation();
  const [date, setDate] = useState(todayISODate);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<BoardRow[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [analytics, setAnalytics] = useState<{
    opens?: number;
    linksOpened?: number;
    honesty?: string;
  } | null>(null);

  const loadTemplates = useCallback(async () => {
    if (planRequired) {
      setTemplates([]);
      return;
    }
    try {
      const res = await api.listProofPackTemplates();
      const items = (res.items || []) as TemplateRow[];
      setTemplates(items);
      const def = items.find((x) => x.isDefault);
      if (def?.id) setTemplateId(def.id);
    } catch {
      setTemplates([]);
    }
  }, [planRequired]);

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

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  useEffect(() => {
    if (planRequired) {
      setAnalytics(null);
      return;
    }
    let cancelled = false;
    void api
      .getTrackingLinksAnalytics(7)
      .then((res) => {
        if (!cancelled) setAnalytics(res);
      })
      .catch(() => {
        if (!cancelled) setAnalytics(null);
      });
    return () => {
      cancelled = true;
    };
  }, [planRequired]);

  const downloadPack = useCallback(
    async (jobId: string, format?: 'zip' | 'pdf') => {
      setBusyId(jobId);
      setError(null);
      try {
        await api.downloadFieldServiceProofPack(jobId, format, templateId || undefined);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setBusyId(null);
      }
    },
    [templateId],
  );

  const shareTracking = useCallback(async (jobId: string) => {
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
  }, [t]);

  const columns: DataTableColumn[] = useMemo(
    () => [
      { id: 'reference', label: t('fieldService.reference') },
      { id: 'customer', label: t('fieldService.customer') },
      { id: 'customerRef', label: t('fieldService.customerRef') },
      { id: 'status', label: t('fieldService.status') },
      { id: 'pod', label: t('fieldService.pod') },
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
              pod: {
                kind: 'badge',
                label: row.hasPod ? t('fieldService.podYes') : t('fieldService.podNo'),
                color: row.hasPod ? 'var(--green)' : 'var(--muted)',
                background: row.hasPod ? 'var(--green-subtle)' : 'var(--surface-2)',
              },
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
                    id: 'zip',
                    label: t('fieldService.downloadProofPack'),
                    icon: 'download' as const,
                    disabled: busyId === row.jobId,
                    onClick: () => void downloadPack(row.jobId!),
                  },
                  {
                    id: 'share',
                    label: t('fieldService.shareTracking'),
                    icon: 'copy' as const,
                    disabled: busyId === row.jobId,
                    onClick: () => void shareTracking(row.jobId!),
                  },
                ],
              },
            },
          };
        }),
    [rows, onOpenJob, t, busyId, downloadPack, shareTracking],
  );

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('fieldService.proofPacksTitle')} subtitle={t('fieldService.subtitle')} />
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
              ) : undefined
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('fieldService.proofPacksTitle')}
        subtitle={t('fieldService.proofPacksSubtitle')}
        actions={
          onManageTemplates ? (
            <Button variant="secondary" onClick={onManageTemplates}>
              {t('fieldService.manageTemplates')}
            </Button>
          ) : undefined
        }
      />
      <div className={styles.jobsBody}>
        {analytics ? (
          <p className={styles.muted}>
            {t('tracking.shareAnalyticsSummary', {
              opens: analytics.opens ?? 0,
              links: analytics.linksOpened ?? 0,
            })}
            {analytics.honesty ? ` — ${analytics.honesty}` : ''}
          </p>
        ) : null}
        <div className={styles.listToolbar}>
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('fieldService.date')}</span>
            <input
              className={styles.select}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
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
            ]}
          />
          <label className={styles.ccField}>
            <span className={styles.ccFieldLabel}>{t('fieldService.template')}</span>
            <select
              className={styles.select}
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
            >
              <option value="">{t('fieldService.templateLegacy')}</option>
              {templates.map((tmpl) => (
                <option key={tmpl.id} value={tmpl.id}>
                  {tmpl.name}
                  {tmpl.isDefault ? ` (${t('fieldService.templateDefault')})` : ''}
                  {tmpl.locale ? ` · ${tmpl.locale}` : ''}
                </option>
              ))}
            </select>
          </label>
          <Button variant="secondary" onClick={() => void load()}>
            {t('fieldService.refresh')}
          </Button>
        </div>

        {error ? <p className={styles.bannerWarn}>{error}</p> : null}
        {shareMsg ? <p className={styles.muted}>{shareMsg}</p> : null}

        <DataTable
          columns={columns}
          rows={tableRows}
          loading={loading}
          skeletonRows={6}
          emptyState={
            <EmptyState
              title={t('fieldService.emptyProofPacks')}
              hint={t('fieldService.emptyProofPacksHint')}
              icon="file-text"
              action={
                onOpenPresets ? (
                  <Button variant="primary" onClick={onOpenPresets}>
                    {t('fieldService.openPresets')}
                  </Button>
                ) : undefined
              }
            />
          }
        />
      </div>
    </div>
  );
}
