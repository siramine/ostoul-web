import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api/client';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { SearchInput } from '../components/ui/SearchInput';
import styles from './views.module.css';

export type WorkspacePanelTab = 'workspace' | 'expiring' | 'readiness';

type Summary = Awaited<ReturnType<typeof api.getComplianceWorkspaceSummary>>;
type Expiring = Awaited<ReturnType<typeof api.getComplianceWorkspaceExpiring>>;
type Readiness = Awaited<ReturnType<typeof api.getComplianceInspectionReadiness>>;
type DQF = Awaited<ReturnType<typeof api.getDriverQualificationFile>>;

export interface ComplianceWorkspacePanelProps {
  mode: WorkspacePanelTab;
  enabled: boolean;
  allowWrite?: boolean;
  onOpenDriver?: (driverId: string) => void;
  onOpenVehicle?: (vehicleId: string) => void;
  onAddVehicleDocument?: (vehicleId: string, plate: string) => void;
  onAddDriverDocument?: (driverId: string, name: string) => void;
}

export function ComplianceWorkspacePanel({
  mode,
  enabled,
  allowWrite = false,
  onOpenDriver,
  onOpenVehicle,
  onAddVehicleDocument,
  onAddDriverDocument,
}: ComplianceWorkspacePanelProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [expiring, setExpiring] = useState<Expiring | null>(null);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [dqfId, setDqfId] = useState('');
  const [dqf, setDqf] = useState<DQF | null>(null);
  const [dqfLoading, setDqfLoading] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        if (mode === 'workspace') {
          const s = await api.getComplianceWorkspaceSummary();
          if (!cancelled) setSummary(s);
        } else if (mode === 'expiring') {
          const e = await api.getComplianceWorkspaceExpiring({ days: 30 });
          if (!cancelled) setExpiring(e);
        } else {
          const r = await api.getComplianceInspectionReadiness();
          if (!cancelled) setReadiness(r);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : t('compliance.workspace.loadFailed'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, enabled, t]);

  if (!enabled) {
    return (
      <EmptyState
        title={t('compliance.workspace.planRequired')}
        icon="shield-check"
        className={styles.sectionEmpty}
      />
    );
  }

  if (loading) {
    return <p className={styles.mutedNote}>{t('compliance.workspace.loading')}</p>;
  }
  if (error) {
    return <p className={styles.mutedNote}>{error}</p>;
  }

  if (mode === 'workspace' && summary) {
    const cards = [
      {
        label: t('compliance.workspace.docsExpired'),
        value: summary.documents?.expired ?? 0,
      },
      {
        label: t('compliance.workspace.docsExpiring'),
        value: summary.documents?.expiringSoon ?? 0,
      },
      {
        label: t('compliance.workspace.oosDvir'),
        value: summary.dvir?.openOos ?? 0,
      },
      {
        label: t('compliance.workspace.notReady'),
        value: summary.readiness?.notReady ?? 0,
      },
      {
        label: t('compliance.workspace.missingQual'),
        value: summary.drivers?.missingQualification ?? 0,
      },
      {
        label: t('compliance.workspace.filingsDraft'),
        value: summary.filings?.draft ?? 0,
      },
    ];
    return (
      <div className={styles.workspacePanel}>
        <p className={styles.mutedNote}>{t('compliance.workspace.summaryHint')}</p>
        <div className={styles.statGrid}>
          {cards.map((c) => (
            <div key={c.label} className={styles.statCard}>
              <div className={styles.statValue}>{c.value}</div>
              <div className={styles.statLabel}>{c.label}</div>
            </div>
          ))}
        </div>
        <h3 className={styles.workspaceSubhead}>{t('compliance.workspace.topIssues')}</h3>
        {(summary.topIssues || []).length === 0 ? (
          <EmptyState
            title={t('compliance.workspace.noIssues')}
            icon="check"
            className={styles.sectionEmpty}
          />
        ) : (
          <ul className={styles.workspaceIssueList}>
            {(summary.topIssues || []).map((issue, i) => (
              <li key={`${issue.kind}-${i}`}>
                <strong>{issue.label}</strong>
                {issue.detail ? <span> — {issue.detail}</span> : null}
                {issue.entityType === 'vehicle' && issue.entityId && onOpenVehicle ? (
                  <>
                    {' '}
                    <Button variant="ghost" onClick={() => onOpenVehicle(issue.entityId!)}>
                      {t('compliance.workspace.openVehicle')}
                    </Button>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <div className={styles.workspaceDqf}>
          <h3 className={styles.workspaceSubhead}>{t('compliance.workspace.dqfTitle')}</h3>
          <div className={styles.alertsToolbar}>
            <SearchInput
              value={dqfId}
              onChange={(e) => setDqfId(e.target.value)}
              placeholder={t('compliance.workspace.dqfPlaceholder')}
              wrapperClassName={styles.alertSearch}
            />
            <Button
              variant="secondary"
              disabled={!dqfId.trim() || dqfLoading}
              onClick={() => {
                const id = dqfId.trim();
                if (!id) return;
                setDqfLoading(true);
                void api
                  .getDriverQualificationFile(id)
                  .then((file) => {
                    setDqf(file);
                  })
                  .catch((e) =>
                    setError(e instanceof Error ? e.message : t('compliance.workspace.loadFailed')),
                  )
                  .finally(() => setDqfLoading(false));
              }}
            >
              {t('compliance.workspace.openDqf')}
            </Button>
          </div>
          {dqf ? (
            <div className={styles.workspaceDqfCard}>
              <p>
                <strong>{String(dqf.name || '')}</strong>
                {dqf.completeness && typeof dqf.completeness === 'object'
                  ? ` · ${t('compliance.workspace.score')}: ${String((dqf.completeness as { score?: number }).score ?? 0)}`
                  : null}
              </p>
              <p className={styles.mutedNote}>
                {t('compliance.workspace.licence')}:{' '}
                {dqf.licence && typeof dqf.licence === 'object'
                  ? String((dqf.licence as { expiry?: string; status?: string }).expiry || '—')
                  : '—'}{' '}
                (
                {dqf.licence && typeof dqf.licence === 'object'
                  ? String((dqf.licence as { status?: string }).status || '')
                  : ''}
                )
              </p>
              <p className={styles.mutedNote}>
                {t('compliance.workspace.docs')}:{' '}
                {Array.isArray(dqf.documents) ? dqf.documents.length : 0} ·{' '}
                {t('compliance.workspace.training')}:{' '}
                {Array.isArray(dqf.training) ? dqf.training.length : 0} ·{' '}
                {t('compliance.workspace.incidents')}:{' '}
                {Array.isArray(dqf.incidents) ? dqf.incidents.length : 0}
              </p>
              {onOpenDriver && dqf.driverId ? (
                <Button variant="ghost" onClick={() => onOpenDriver(String(dqf.driverId))}>
                  {t('compliance.workspace.openDriver')}
                </Button>
              ) : null}
              {allowWrite && onAddDriverDocument && dqf.driverId ? (
                <Button
                  variant="secondary"
                  onClick={() =>
                    onAddDriverDocument(String(dqf.driverId), String(dqf.name || dqf.driverId))
                  }
                >
                  {t('compliance.workspace.addDocument')}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (mode === 'expiring' && expiring) {
    const rows: DataTableRow[] = [];
    for (const b of expiring.branches || []) {
      for (const it of b.items || []) {
        rows.push({
          id: String(it.id || `${b.branchId}-${it.label}`),
          cells: {
            branch: { kind: 'text', value: String(b.branchName || b.branchId || '—') },
            entity: { kind: 'text', value: String(it.entityLabel || it.entityId || '') },
            label: { kind: 'text', value: String(it.label || '') },
            source: { kind: 'text', value: String(it.source || ''), color: 'var(--text-2)' },
            expiry: { kind: 'text', value: String(it.expiry || ''), mono: true },
            status: {
              kind: 'text',
              value: t(`compliance.workspace.status.${String(it.status || '')}`, {
                defaultValue: String(it.status || ''),
              }),
            },
          },
        });
      }
    }
    const columns: DataTableColumn[] = [
      { id: 'branch', label: t('compliance.workspace.col.branch') },
      { id: 'entity', label: t('compliance.workspace.col.entity') },
      { id: 'label', label: t('compliance.workspace.col.label') },
      { id: 'source', label: t('compliance.workspace.col.source') },
      { id: 'expiry', label: t('compliance.col.expiry') },
      { id: 'status', label: t('compliance.col.status') },
    ];
    return (
      <div className={styles.workspacePanel}>
        <p className={styles.mutedNote}>
          {t('compliance.workspace.expiringHint', { days: expiring.days ?? 30 })}
        </p>
        <DataTable
          columns={columns}
          rows={rows}
          emptyState={
            <EmptyState
              title={t('compliance.workspace.emptyExpiring')}
              icon="calendar"
              className={styles.sectionEmpty}
            />
          }
        />
      </div>
    );
  }

  if (mode === 'readiness' && readiness) {
    const columns: DataTableColumn[] = [
      { id: 'plate', label: t('compliance.col.plate') },
      { id: 'status', label: t('compliance.col.status') },
      { id: 'checks', label: t('compliance.workspace.col.checks') },
      { id: 'actions', label: t('compliance.col.actions'), align: 'right' },
    ];
    const rows: DataTableRow[] = (readiness.vehicles || []).map((v) => {
      const fails = (v.items || [])
        .filter((i) => !i.pass && !i.unknown)
        .map((i) => i.id)
        .join(', ');
      return {
        id: String(v.vehicleId),
        cells: {
          plate: { kind: 'text', value: String(v.plate || v.vehicleId || ''), mono: true, weight: 600 },
          status: {
            kind: 'text',
            value: t(`compliance.workspace.readyStatus.${String(v.status || 'unknown')}`, {
              defaultValue: String(v.status || ''),
            }),
          },
          checks: {
            kind: 'text',
            value: fails || t('compliance.workspace.allPass'),
            color: 'var(--text-2)',
          },
          actions:
            allowWrite && onAddVehicleDocument && v.vehicleId
              ? {
                  kind: 'actions',
                  actions: [
                    {
                      id: 'add-doc',
                      label: t('compliance.workspace.addDocument'),
                      icon: 'upload',
                      onClick: () =>
                        onAddVehicleDocument(String(v.vehicleId), String(v.plate || v.vehicleId)),
                    },
                  ],
                }
              : { kind: 'text', value: '' },
        },
        onClick: onOpenVehicle && v.vehicleId ? () => onOpenVehicle(v.vehicleId!) : undefined,
      };
    });
    return (
      <div className={styles.workspacePanel}>
        <p className={styles.mutedNote}>
          {t('compliance.workspace.readinessHint', {
            ready: readiness.summary?.ready ?? 0,
            notReady: readiness.summary?.notReady ?? 0,
            unknown: readiness.summary?.unknown ?? 0,
          })}
        </p>
        <DataTable
          columns={columns}
          rows={rows}
          emptyState={
            <EmptyState
              title={t('compliance.workspace.emptyReadiness')}
              icon="truck"
              className={styles.sectionEmpty}
            />
          }
        />
      </div>
    );
  }

  return null;
}
