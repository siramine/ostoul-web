import { useState } from 'react';
import type { ComplianceDoc, IftaCrossing } from '../data/domains';
import { docMeta } from '../data/domains';
import { api } from '../lib/api/client';
import { Icon } from '../lib/icons';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import { SearchInput } from '../components/ui/SearchInput';
import styles from './views.module.css';

export type ComplianceTab = 'ifta' | 'docs' | 'driver' | 'vehicle';

const TABS: { id: ComplianceTab; label: string }[] = [
  { id: 'ifta', label: 'IFTA' },
  { id: 'docs', label: 'Document expiry' },
  { id: 'driver', label: 'Driver compliance' },
  { id: 'vehicle', label: 'Vehicle compliance' },
];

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
  onFileQuarter?: () => void;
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
  onFileQuarter,
  onSelectDoc,
  onSelectCrossing,
}: ComplianceViewProps) {
  const [tabLocal, setTabLocal] = useState<ComplianceTab>('ifta');
  const [queryLocal, setQueryLocal] = useState('');
  const tab = tabProp ?? tabLocal;
  const setTab = onTabChange ?? setTabLocal;
  const query = queryProp ?? queryLocal;
  const setQuery = onQueryChange ?? setQueryLocal;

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

  const iftaColumns: DataTableColumn[] = [
    { id: 'plate', label: 'Plate' },
    { id: 'from', label: 'From' },
    { id: 'to', label: 'To' },
    { id: 'date', label: 'Date' },
    { id: 'dist', label: 'Distance (km)', align: 'right' },
  ];

  const iftaRows: DataTableRow[] = filteredCrossings.map((c) => ({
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
    { id: 'entity', label: tab === 'docs' ? 'Entity' : tab === 'driver' ? 'Driver' : 'Vehicle' },
    { id: 'doc', label: 'Document' },
    { id: 'expiry', label: 'Expiry' },
    { id: 'status', label: 'Status' },
  ];

  const docRows: DataTableRow[] = filteredDocs.map((d) => {
    const st = docMeta(d.status);
    const typeLabel =
      d.entityType === 'driver'
        ? 'Driver'
        : d.entityType === 'asset'
          ? 'Asset'
          : 'Vehicle';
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
            .catch(() => onToast?.('Download failed'));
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
      ? 'Search plate, jurisdiction, date…'
      : 'Search entity, document, status…';

  const handleExport = () => {
    if (onExport) {
      onExport();
      return;
    }
    onToast?.('Export started — check your downloads');
  };

  const handlePrimary = () => {
    if (onPrimary) {
      onPrimary();
      return;
    }
    onToast?.('Upload document');
  };

  return (
    <div className={styles.pageFull}>
      <div className={[styles.alertsHeader, styles.complianceHeader].join(' ')}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h1 className={styles.pageTitleSm}>Compliance</h1>
            <p className={styles.subtitleSm}>
              IFTA mileage · document expiry · fleet compliance
            </p>
          </div>
          <Button variant="secondary" onClick={handleExport}>
            <Icon name="download" size={14} style={{ marginRight: 7, color: 'var(--text-2)' }} />
            Export
          </Button>
        </div>
        <div className={[styles.alertTabBar, styles.complianceTabBar].join(' ')}>
          {TABS.map((tb) => (
            <button
              key={tb.id}
              type="button"
              className={[
                styles.alertTab,
                styles.complianceTab,
                tab === tb.id ? styles.alertTabActive : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setTab(tb.id)}
            >
              {tb.label}
            </button>
          ))}
        </div>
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
              if (onFileQuarter) {
                onFileQuarter();
                return;
              }
              onToast?.('IFTA quarter filing');
            }}
          >
            File quarter
          </Button>
        ) : onPrimary ? (
          <Button variant="secondary" onClick={handlePrimary}>
            <Icon name="plus" size={14} style={{ marginRight: 6 }} />
            Add document
          </Button>
        ) : null}
      </div>

      <div style={{ flex: 1, overflow: 'auto' }}>
        {tab === 'ifta' ? (
          <DataTable
            columns={iftaColumns}
            rows={iftaRows}
            emptyState={
              <div className={styles.tableEmpty}>No IFTA crossings match this search.</div>
            }
          />
        ) : null}
        {showDocsTable ? (
          <DataTable
            columns={docColumns}
            rows={docRows}
            emptyState={
              <div className={styles.tableEmpty}>No compliance records match this filter.</div>
            }
          />
        ) : null}
      </div>
    </div>
  );
}
