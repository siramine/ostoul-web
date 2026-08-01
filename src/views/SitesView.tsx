import { useState } from 'react';
import { type Site } from '../data/domains';
import { Icon } from '../lib/icons';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/Panel';
import { SearchInput } from '../components/ui/SearchInput';
import { LocationMap, type LocationMapDraft } from './LocationMap';
import styles from './views.module.css';

const SITE_TYPE_LABEL: Record<string, string> = {
  depot: 'Depot',
  hub: 'Hub',
  port: 'Port',
  yard: 'Yard',
  office: 'Office',
  warehouse: 'Warehouse',
  customer: 'Customer',
};

const SITE_TYPE_COLOR: Record<string, [string, string]> = {
  depot: ['var(--accent-hover)', 'var(--accent-subtle)'],
  hub: ['#3d7ea6', 'rgba(61, 126, 166, 0.12)'],
  port: ['#6b5b4f', 'var(--surface-2)'],
  yard: ['var(--amber)', 'rgba(180, 120, 40, 0.12)'],
  office: ['var(--text-2)', 'var(--surface-2)'],
  warehouse: ['#3d7ea6', 'rgba(61, 126, 166, 0.12)'],
  customer: ['var(--text-2)', 'var(--surface-2)'],
};

const DEFAULT_SITE_COLOR: [string, string] = [
  'var(--text-2)',
  'var(--surface-2)',
];

function siteTypeMeta(type: string): {
  label: string;
  color: string;
  background: string;
} {
  const [color, background] = SITE_TYPE_COLOR[type] ?? DEFAULT_SITE_COLOR;
  return {
    label: SITE_TYPE_LABEL[type] ?? (type || 'Site'),
    color,
    background,
  };
}

export interface SitesViewProps {
  sites?: Site[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Start map-first create (click map, then form). */
  onCreate?: () => void;
  onPrimary?: () => void;
  onEdit?: (site: Site) => void;
  onDelete?: (site: Site) => void;
  /** Start relocating an existing site on the map. */
  onRelocate?: (site: Site) => void;
  query?: string;
  onQueryChange?: (q: string) => void;
  placing?: boolean;
  placingMode?: 'create' | 'relocate' | null;
  draft?: LocationMapDraft | null;
  onDraftChange?: (draft: LocationMapDraft | null) => void;
  onPlaceConfirm?: () => void;
  onPlaceCancel?: () => void;
}

export function SitesView({
  sites = [],
  selectedId: selectedIdProp,
  onSelect,
  onCreate,
  onPrimary,
  onEdit,
  onDelete,
  onRelocate,
  query: queryProp,
  onQueryChange,
  placing = false,
  placingMode = null,
  draft = null,
  onDraftChange,
  onPlaceConfirm,
  onPlaceCancel,
}: SitesViewProps) {
  const [selectedLocal, setSelectedLocal] = useState<string | null>(
    sites[0]?.id ?? null,
  );
  const [queryLocal, setQueryLocal] = useState('');
  const selectedId = selectedIdProp ?? selectedLocal;
  const query = queryProp ?? queryLocal;
  const setQuery = onQueryChange ?? setQueryLocal;

  const q = query.toLowerCase().trim();
  const filtered = sites.filter((s) => {
    if (!q) return true;
    const hay = [s.name, s.city, s.type, s.address, s.contact].join(' ').toLowerCase();
    return hay.includes(q);
  });

  const selected = placing
    ? null
    : (sites.find((s) => s.id === selectedId) ?? filtered[0] ?? null);
  const selectedMeta = selected ? siteTypeMeta(selected.type) : null;

  const pick = (id: string) => {
    if (placing) return;
    if (selectedIdProp == null) setSelectedLocal(id);
    onSelect?.(id);
  };

  const handleCreate = () => {
    onCreate?.();
    onPrimary?.();
  };

  const pinReady = Boolean(draft?.points[0]);
  const hint = placing
    ? pinReady
      ? placingMode === 'relocate'
        ? 'Pin placed — click again to move, or confirm to save'
        : 'Pin placed — click again to move, or continue to details'
      : 'Click the map to place the site'
    : null;

  return (
    <div className={styles.pageFull}>
      <div className={styles.listPageHeader}>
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
            <h1 className={styles.pageTitleSm}>Sites</h1>
            <p className={styles.subtitleSm}>
              {sites.length} locations · depots, hubs, and ports
            </p>
          </div>
          {onCreate || onPrimary ? (
            <Button
              variant="primary"
              onClick={handleCreate}
              disabled={placing}
            >
              <Icon name="plus" size={14} style={{ marginRight: 7 }} />
              Add site
            </Button>
          ) : null}
        </div>
        <div className={styles.listToolbar}>
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search site, city, type…"
            wrapperClassName={styles.listSearch}
          />
        </div>
      </div>

      <div className={styles.sitesLayout}>
        <div className={styles.sitesList}>
          <div className={styles.sitesListHead}>
            <span className={styles.sectionTitle}>Locations · {filtered.length}</span>
          </div>
          <div className={styles.sitesListScroll}>
            {filtered.length === 0 ? (
              <div className={styles.sitesListEmpty}>No sites match this search.</div>
            ) : (
              filtered.map((s) => {
                const active = !placing && s.id === selectedId;
                const meta = siteTypeMeta(s.type);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={[
                      styles.sitesListRow,
                      active ? styles.sitesListRowActive : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => pick(s.id)}
                    disabled={placing}
                  >
                    <span className={styles.sitesListIcon}>
                      <Icon name="building-2" size={16} />
                    </span>
                    <div className={styles.sitesListBody}>
                      <div className={styles.sitesListTitle}>{s.name}</div>
                      <div className={styles.sitesListSub}>
                        {s.city} · {s.vehiclesPresent} vehicles
                      </div>
                    </div>
                    <Badge
                      color={meta.color}
                      background={meta.background}
                      dot={false}
                    >
                      {meta.label}
                    </Badge>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className={styles.sitesMapPane}>
          {hint ? (
            <div className={styles.sitesPlaceBanner} role="status">
              <span>{hint}</span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {pinReady && onPlaceConfirm ? (
                  <Button variant="primary" onClick={onPlaceConfirm}>
                    {placingMode === 'relocate' ? 'Save location' : 'Continue'}
                  </Button>
                ) : null}
                {onPlaceCancel ? (
                  <Button variant="secondary" onClick={onPlaceCancel}>
                    Cancel
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
          <LocationMap
            className={styles.sitesMapCanvas}
            points={filtered}
            selectedId={placing ? null : selected?.id}
            onSelect={pick}
            drawMode={placing ? 'point' : null}
            draft={draft}
            onDrawClick={(lat, lng) => {
              onDraftChange?.({ shape: 'point', points: [{ lat, lng }] });
            }}
            renderPoint={(p, active) => {
              const site = filtered.find((s) => s.id === p.id);
              return (
                <button
                  type="button"
                  className={[
                    styles.sitesMapMarker,
                    active ? styles.sitesMapMarkerActive : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{
                    position: 'relative',
                    left: 0,
                    top: 0,
                    transform: active ? 'scale(1.08)' : 'none',
                  }}
                  title={site?.name ?? p.id}
                >
                  <Icon name="building-2" size={14} />
                </button>
              );
            }}
          />

          {selected && selectedMeta ? (
            <Panel
              title={selected.name}
              action={
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Badge
                    color={selectedMeta.color}
                    background={selectedMeta.background}
                    dot={false}
                  >
                    {selectedMeta.label}
                  </Badge>
                  {onRelocate ? (
                    <Button variant="secondary" onClick={() => onRelocate(selected)}>
                      Move on map
                    </Button>
                  ) : null}
                  {onEdit ? (
                    <Button variant="secondary" onClick={() => onEdit(selected)}>
                      Edit
                    </Button>
                  ) : null}
                  {onDelete ? (
                    <Button variant="danger" onClick={() => onDelete(selected)}>
                      Delete
                    </Button>
                  ) : null}
                </div>
              }
              className={styles.sitesDetailPanel}
            >
              <dl className={styles.sitesKv}>
                <div className={styles.sitesKvRow}>
                  <dt>Address</dt>
                  <dd>{selected.address}</dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>City</dt>
                  <dd>{selected.city}</dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>Contact</dt>
                  <dd>{selected.contact}</dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>Hours</dt>
                  <dd>{selected.hours}</dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>Vehicles on site</dt>
                  <dd className={styles.serifNum}>{selected.vehiclesPresent}</dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>Coordinates</dt>
                  <dd className={styles.serifNum}>
                    {Number.isFinite(selected.lat) && Number.isFinite(selected.lng)
                      ? `${selected.lat.toFixed(5)}, ${selected.lng.toFixed(5)}`
                      : '—'}
                  </dd>
                </div>
              </dl>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
