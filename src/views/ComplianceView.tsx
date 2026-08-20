import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ComplianceDoc, ComplianceFiling, IftaCrossing } from '../data/domains';
import { docMeta, filingMeta } from '../data/domains';
import { api } from '../lib/api/client';
import { Icon } from '../lib/icons';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import type { RowAction } from '../components/ui/RowActions';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { SearchInput } from '../components/ui/SearchInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { TablePagination } from '../components/ui/TablePagination';
import { useClientPager } from '../components/ui/useClientPager';
import { ComplianceWorkspacePanel } from './ComplianceWorkspacePanel';
import styles from './views.module.css';

export type ComplianceTab =
  | 'workspace'
  | 'expiring'
  | 'readiness'
  | 'ifta'
  | 'filings'
  | 'docs'
  | 'driver'
  | 'vehicle';

export interface ComplianceViewProps {
  tab?: ComplianceTab;
  onTabChange?: (tab: ComplianceTab) => void;
  docs?: ComplianceDoc[];
  crossings?: IftaCrossing[];
  filings?: ComplianceFiling[];
  query?: string;
  onQueryChange?: (q: string) => void;
  onToast?: (msg?: string) => void;
  onPrimary?: () => void;
  onExport?: () => void;
  onCreateQuarterPackage?: () => void;
  onMarkSubmitted?: (filing: ComplianceFiling) => void;
  onArchiveFiling?: (filing: ComplianceFiling) => void;
  onPackageFiling?: (filing: ComplianceFiling) => void;
  onRefreshFilings?: () => void;
  onSelectDoc?: (doc: ComplianceDoc) => void;
  onSelectCrossing?: (row: IftaCrossing) => void;
  allowWrite?: boolean;
  workspaceEnabled?: boolean;
  onOpenDriver?: (driverId: string) => void;
  onOpenVehicle?: (vehicleId: string) => void;
  onAddVehicleDocument?: (vehicleId: string, plate: string) => void;
  onAddDriverDocument?: (driverId: string, name: string) => void;
}

export function ComplianceView({
  tab: tabProp,
  onTabChange,
  docs = [],
  crossings = [],
  filings = [],
  query: queryProp,
  onQueryChange,
  onToast,
  onPrimary,
  onExport,
  onCreateQuarterPackage,
  onMarkSubmitted,
  onArchiveFiling,
  onPackageFiling,
  onSelectDoc,
  onSelectCrossing,
  allowWrite = true,
  workspaceEnabled = false,
  onOpenDriver,
  onOpenVehicle,
  onAddVehicleDocument,
  onAddDriverDocument,
}: ComplianceViewProps) {
  const { t } = useTranslation();
  const [tabLocal, setTabLocal] = useState<ComplianceTab>('workspace');
  const [queryLocal, setQueryLocal] = useState('');
  const tab = tabProp ?? tabLocal;
  const setTab = onTabChange ?? setTabLocal;
  const query = queryProp ?? queryLocal;
  const setQuery = onQueryChange ?? setQueryLocal;

  const tabs = useMemo(
    () => [
      { value: 'workspace' as const, label: t('compliance.tabs.workspace') },
      { value: 'expiring' as const, label: t('compliance.tabs.expiring') },
      { value: 'readiness' as const, label: t('compliance.tabs.readiness') },
      { value: 'ifta' as const, label: t('compliance.tabs.ifta') },
      { value: 'filings' as const, label: t('compliance.tabs.filings') },
      { value: 'docs' as const, label: t('compliance.tabs.docs') },
      { value: 'driver' as const, label: t('compliance.tabs.driver') },
      { value: 'vehicle' as const, label: t('compliance.tabs.vehicle') },
    ],
    [t],
  );

  const q = query.toLowerCase().trim();

  const filteredCrossings = crossings.filter((c) => {
    if (!q) return true;
    const hay = [c.plate, c.fromJuris, c.toJuris, c.date, c.id].join(' ').toLowerCase();
    return hay.includes(q);
  });

  const filteredDocs = docs.filter((d) => {
    if (tab === 'driver' && d.entityType !== 'driver') return false;
    if (tab === 'vehicle' && d.entityType !== 'vehicle') return false;
    if (!q) return true;
    const hay = [d.entity, d.doc, d.expiry, d.status, d.id].join(' ').toLowerCase();
    return hay.includes(q);
  });

  const filteredFilings = filings.filter((f) => {
    if (!q) return true;
    const hay = [
      f.periodStart,
      f.periodEnd,
      f.status,
      f.externalRef,
      f.notes,
      f.id,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  const iftaPager = useClientPager(filteredCrossings, `${tab}|${query}`);
  const docsPager = useClientPager(filteredDocs, `${tab}|${query}`);
  const filingsPager = useClientPager(filteredFilings, `${tab}|${query}`);

  const iftaColumns: DataTableColumn[] = [
    { id: 'plate', label: t('compliance.col.plate') },
    { id: 'from', label: t('compliance.col.from') },
    { id: 'to', label: t('compliance.col.to') },
    { id: 'date', label: t('compliance.col.date') },
    { id: 'dist', label: t('compliance.col.distance'), align: 'right' },
  ];

  const iftaRows: DataTableRow[] = iftaPager.paged.map((c) => ({
    id: c.id,
    cells: {
      plate: { kind: 'text', value: c.plate, mono: true, weight: 600 },
      from: { kind: 'text', value: c.fromJuris, color: 'var(--text-2)' },
      to: { kind: 'text', value: c.toJuris, color: 'var(--text-2)' },
      date: { kind: 'text', value: c.date, mono: true, color: 'var(--text-2)' },
      dist: { kind: 'text', value: String(c.distance), mono: true },
    },
    onClick: () => onSelectCrossing?.(c),
  }));

  const filingColumns: DataTableColumn[] = [
    { id: 'period', label: t('compliance.col.period') },
    { id: 'status', label: t('compliance.col.status') },
    { id: 'ref', label: t('compliance.col.externalRef') },
    { id: 'actions', label: t('compliance.col.actions'), align: 'right' },
  ];

  const filingRows: DataTableRow[] = filingsPager.paged.map((f) => {
    const st = filingMeta(f.status);
    const statusLabel = t(`compliance.filingStatus.${f.status}`, { defaultValue: st[0] });
    const actions: RowAction[] = [];
    if (f.status === 'draft' && allowWrite) {
      actions.push({
        id: 'package',
        label: t('compliance.packageFiling'),
        icon: 'download',
        tone: 'accent',
        onClick: () => onPackageFiling?.(f),
      });
    }
    if (
      (f.status === 'packaged' || f.status === 'submitted' || f.status === 'archived') &&
      f.downloadUrl
    ) {
      actions.push({
        id: 'download',
        label: t('compliance.downloadPackage'),
        icon: 'download',
        onClick: () => {
          void api
            .downloadComplianceFiling(f.id)
            .catch(() => onToast?.(t('common.requestFailed')));
        },
      });
    }
    if (f.status === 'packaged' && allowWrite) {
      actions.push({
        id: 'submit',
        label: t('compliance.markSubmitted'),
        icon: 'check',
        tone: 'accent',
        onClick: () => onMarkSubmitted?.(f),
      });
    }
    if ((f.status === 'packaged' || f.status === 'submitted') && allowWrite) {
      actions.push({
        id: 'archive',
        label: t('compliance.archive'),
        icon: 'archive',
        onClick: () => onArchiveFiling?.(f),
      });
    }
    return {
      id: f.id,
      cells: {
        period: {
          kind: 'two-line',
          primary: `${f.periodStart} → ${f.periodEnd}`,
          secondary: f.notes || f.id,
        },
        status: {
          kind: 'badge',
          label: statusLabel,
          color: st[1],
          background: st[2],
          dot: true,
        },
        ref: {
          kind: 'text',
          value: f.externalRef || '—',
          mono: true,
          color: 'var(--text-2)',
        },
        actions: { kind: 'actions', actions },
      },
    };
  });

  const docColumns: DataTableColumn[] = [
    {
      id: 'entity',
      label:
        tab === 'docs'
          ? t('compliance.col.entity')
          : tab === 'driver'
            ? t('compliance.col.driver')
            : t('compliance.col.vehicle'),
    },
    { id: 'doc', label: t('compliance.col.document') },
    { id: 'expiry', label: t('compliance.col.expiry') },
    { id: 'status', label: t('compliance.col.status') },
  ];

  const docRows: DataTableRow[] = docsPager.paged.map((d) => {
    const st = docMeta(d.status);
    const typeLabel =
      d.entityType === 'driver'
        ? t('compliance.entityType.driver')
        : d.entityType === 'asset'
          ? t('compliance.entityType.asset')
          : t('compliance.entityType.vehicle');
    return {
      id: d.id,
      cells: {
        entity:
          tab === 'docs'
            ? {
                kind: 'two-line',
                primary: d.entity,
                secondary: typeLabel,
              }
            : { kind: 'text', value: d.entity, weight: 600 },
        doc: {
          kind: 'text',
          value: d.downloadUrl ? `${d.doc} ↓` : d.doc,
          weight: 600,
        },
        expiry: { kind: 'text', value: d.expiry, mono: true, color: 'var(--text-2)' },
        status: {
          kind: 'badge',
          label: st[0],
          color: st[1],
          background: st[2],
          dot: true,
        },
      },
      onClick: () => {
        if (d.downloadUrl) {
          void api
            .downloadComplianceDocument(d.id, d.originalName || d.doc)
            .catch(() => onToast?.(t('common.requestFailed')));
          return;
        }
        onSelectDoc?.(d);
        onToast?.(`${d.entity} · ${d.doc}`);
      },
    };
  });

  const showDocsTable = tab === 'docs' || tab === 'driver' || tab === 'vehicle';
  const searchPh =
    tab === 'ifta'
      ? t('compliance.searchIfta')
      : tab === 'filings'
        ? t('compliance.searchFilings')
        : tab === 'workspace' || tab === 'expiring' || tab === 'readiness'
          ? t('compliance.searchWorkspace')
          : t('compliance.searchDocs');

  const handleExport = () => {
    if (onExport) {
      onExport();
      return;
    }
    onToast?.(t('compliance.export'));
  };

  const handlePrimary = () => {
    if (onPrimary) {
      onPrimary();
      return;
    }
    onToast?.(t('compliance.addDocument'));
  };

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('compliance.title')}
        subtitle={t('compliance.subtitle')}
        actions={
          <Button variant="secondary" onClick={handleExport}>
            <Icon name="download" size={14} style={{ marginRight: 7, color: 'var(--text-2)' }} />
            {t('compliance.export')}
          </Button>
        }
      />
      <div className={styles.complianceBody}>
        <div className={styles.complianceTabs}>
          <SegmentedControl
            aria-label={t('compliance.sectionAria')}
            value={tab}
            onChange={setTab}
            options={tabs}
          />
        </div>
        <div className={styles.alertsToolbar}>
          {tab === 'workspace' || tab === 'expiring' || tab === 'readiness' ? null : (
            <SearchInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPh}
              wrapperClassName={styles.alertSearch}
            />
          )}
          <div style={{ flex: 1 }} />
          {tab === 'ifta' || tab === 'filings' ? (
            allowWrite ? (
              <Button
                variant="secondary"
                onClick={() => {
                  if (onCreateQuarterPackage) {
                    onCreateQuarterPackage();
                    return;
                  }
                  onToast?.(t('compliance.createQuarterPackage'));
                }}
              >
                {t('compliance.createQuarterPackage')}
              </Button>
            ) : null
          ) : tab === 'workspace' || tab === 'expiring' || tab === 'readiness' ? null : onPrimary ? (
            <Button variant="secondary" onClick={handlePrimary}>
              <Icon name="plus" size={14} style={{ marginRight: 6 }} />
              {t('compliance.addDocument')}
            </Button>
          ) : null}
        </div>

        <div className={styles.complianceTableArea}>
          {tab === 'workspace' || tab === 'expiring' || tab === 'readiness' ? (
            <ComplianceWorkspacePanel
              mode={tab}
              enabled={workspaceEnabled}
              allowWrite={allowWrite}
              onOpenDriver={onOpenDriver}
              onOpenVehicle={onOpenVehicle}
              onAddVehicleDocument={onAddVehicleDocument}
              onAddDriverDocument={onAddDriverDocument}
            />
          ) : null}
          {tab === 'ifta' ? (
            <>
              <DataTable
                columns={iftaColumns}
                rows={iftaRows}
                emptyState={
                  <EmptyState
                    title={t('compliance.emptyIfta')}
                    icon="route"
                    className={styles.sectionEmpty}
                  />
                }
              />
              {iftaPager.total > 0 ? (
                <TablePagination
                  page={iftaPager.page}
                  pageSize={iftaPager.pageSize}
                  total={iftaPager.total}
                  onPageChange={iftaPager.setPage}
                  onPageSizeChange={iftaPager.setPageSize}
                />
              ) : null}
            </>
          ) : null}
          {tab === 'filings' ? (
            <>
              <DataTable
                columns={filingColumns}
                rows={filingRows}
                emptyState={
                  <EmptyState
                    title={t('compliance.emptyFilings')}
                    icon="shield-check"
                    className={styles.sectionEmpty}
                  />
                }
              />
              {filingsPager.total > 0 ? (
                <TablePagination
                  page={filingsPager.page}
                  pageSize={filingsPager.pageSize}
                  total={filingsPager.total}
                  onPageChange={filingsPager.setPage}
                  onPageSizeChange={filingsPager.setPageSize}
                />
              ) : null}
            </>
          ) : null}
          {showDocsTable ? (
            <>
              <DataTable
                columns={docColumns}
                rows={docRows}
                emptyState={
                  <EmptyState
                    title={t('compliance.emptyDocs')}
                    icon="shield-check"
                    className={styles.sectionEmpty}
                  />
                }
              />
              {docsPager.total > 0 ? (
                <TablePagination
                  page={docsPager.page}
                  pageSize={docsPager.pageSize}
                  total={docsPager.total}
                  onPageChange={docsPager.setPage}
                  onPageSizeChange={docsPager.setPageSize}
                />
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
