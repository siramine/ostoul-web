import { useState } from 'react';
import { type Site } from '../data/domains';
import { Icon } from '../lib/icons';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/Panel';
import { SearchInput } from '../components/ui/SearchInput';
import { LocationMap } from './LocationMap';
import styles from './views.module.css';

const SITE_TYPE_LABEL: Record<Site['type'], string> = {
  depot: 'Depot',
  hub: 'Hub',
  port: 'Port',
  yard: 'Yard',
  office: 'Office',
};

const SITE_TYPE_COLOR: Record<Site['type'], [string, string]> = {
  depot: ['var(--accent-hover)', 'var(--accent-subtle)'],
  hub: ['#3d7ea6', 'rgba(61, 126, 166, 0.12)'],
  port: ['#6b5b4f', 'var(--surface-2)'],
  yard: ['var(--amber)', 'rgba(180, 120, 40, 0.12)'],
  office: ['var(--text-2)', 'var(--surface-2)'],
};

export interface SitesViewProps {
  sites?: Site[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onCreate?: () => void;
  onPrimary?: () => void;
  onEdit?: (site: Site) => void;
  onDelete?: (site: Site) => void;
  query?: string;
  onQueryChange?: (q: string) => void;
}

export function SitesView({
  sites = [],
  selectedId: selectedIdProp,
  onSelect,
  onCreate,
  onPrimary,
  onEdit,
  onDelete,
  query: queryProp,
  onQueryChange,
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

  const selected = sites.find((s) => s.id === selectedId) ?? filtered[0] ?? null;

  const pick = (id: string) => {
    if (selectedIdProp == null) setSelectedLocal(id);
    onSelect?.(id);
  };

  const handleCreate = () => {
    onCreate?.();
    onPrimary?.();
  };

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
            <Button variant="primary" onClick={handleCreate}>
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
                const active = s.id === selectedId;
                const [color, bg] = SITE_TYPE_COLOR[s.type];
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
                    <Badge color={color} background={bg} dot={false}>
                      {SITE_TYPE_LABEL[s.type]}
                    </Badge>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className={styles.sitesMapPane}>
          <LocationMap
            className={styles.sitesMapCanvas}
            points={filtered}
            selectedId={selected?.id}
            onSelect={pick}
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
                  style={{ position: 'relative', left: 0, top: 0, transform: active ? 'scale(1.08)' : 'none' }}
                  title={site?.name ?? p.id}
                >
                  <Icon name="building-2" size={14} />
                </button>
              );
            }}
          />

          {selected ? (
            <Panel
              title={selected.name}
              action={
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <Badge
                    color={SITE_TYPE_COLOR[selected.type][0]}
                    background={SITE_TYPE_COLOR[selected.type][1]}
                    dot={false}
                  >
                    {SITE_TYPE_LABEL[selected.type]}
                  </Badge>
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
              </dl>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
