import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ComplianceDoc, IftaCrossing } from '../data/domains';
import { docMeta } from '../data/domains';
import { api } from '../lib/api/client';
import { Icon } from '../lib/icons';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { SearchInput } from '../components/ui/SearchInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { TablePagination } from '../components/ui/TablePagination';
import { useClientPager } from '../components/ui/useClientPager';
import styles from './views.module.css';

export type ComplianceTab = 'ifta' | 'docs' | 'driver' | 'vehicle';

export interface ComplianceViewProps {
  tab?: ComplianceTab;
  onTabChange?: (tab: ComplianceTab) => void;
  docs?: ComplianceDoc[];
  crossings?: IftaCrossing[];
  query?: string;
  onQueryChange?: (q: string) => void;
  onToast?: (msg?: string) => void;
  onPrimary?: () => void;
  onExport?: () => void;
  onExportPackage?: () => void;
  onSelectDoc?: (doc: ComplianceDoc) => void;
  onSelectCrossing?: (row: IftaCrossing) => void;
}

export function ComplianceView({
  tab: tabProp,
  onTabChange,
  docs = [],
  crossings = [],
  query: queryProp,
  onQueryChange,
  onToast,
  onPrimary,
  onExport,
  onExportPackage,
  onSelectDoc,
  onSelectCrossing,
}: ComplianceViewProps) {
  const { t } = useTranslation();
  const [tabLocal, setTabLocal] = useState<ComplianceTab>('ifta');
  const [queryLocal, setQueryLocal] = useState('');
  const tab = tabProp ?? tabLocal;
  const setTab = onTabChange ?? setTabLocal;
  const query = queryProp ?? queryLocal;
  const setQuery = onQueryChange ?? setQueryLocal;

  const tabs = useMemo(
    () => [
      { value: 'ifta' as const, label: t('compliance.tabs.ifta') },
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

  const iftaPager = useClientPager(filteredCrossings, `${tab}|${query}`);
  const docsPager = useClientPager(filteredDocs, `${tab}|${query}`);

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
    tab === 'ifta' ? t('compliance.searchIfta') : t('compliance.searchDocs');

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
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPh}
            wrapperClassName={styles.alertSearch}
          />
          <div style={{ flex: 1 }} />
          {tab === 'ifta' ? (
            <Button
              variant="secondary"
              onClick={() => {
                if (onExportPackage) {
                  onExportPackage();
                  return;
                }
                onToast?.(t('compliance.exportPackage'));
              }}
            >
              {t('compliance.exportPackage')}
            </Button>
          ) : onPrimary ? (
            <Button variant="secondary" onClick={handlePrimary}>
              <Icon name="plus" size={14} style={{ marginRight: 6 }} />
              {t('compliance.addDocument')}
            </Button>
          ) : null}
        </div>

        <div className={styles.complianceTableArea}>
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
