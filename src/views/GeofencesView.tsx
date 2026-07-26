import { useState } from 'react';
import { type Geofence } from '../data/domains';
import { Icon } from '../lib/icons';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { ToggleSwitch } from '../components/ui/ToggleSwitch';
import { LocationMap } from './LocationMap';
import styles from './views.module.css';

export type GeofenceDrawTool = 'polygon' | 'circle' | null;

export interface GeofencesViewProps {
  geofences?: Geofence[];
  items?: Geofence[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  activeTool?: GeofenceDrawTool;
  onToolChange?: (tool: GeofenceDrawTool) => void;
  onUndo?: () => void;
  onSave?: () => void;
  onCancel?: () => void;
  onToggleActive?: (id: string, active: boolean) => void;
  onToggle?: (geofence: Geofence) => void;
  onPrimary?: () => void;
  query?: string;
  onQueryChange?: (q: string) => void;
  dirty?: boolean;
}

export function GeofencesView({
  geofences: geofencesProp,
  items,
  selectedId: selectedIdProp,
  onSelect,
  activeTool: toolProp,
  onToolChange,
  onUndo,
  onSave,
  onCancel,
  onToggleActive,
  onToggle,
  onPrimary,
  query: queryProp,
  onQueryChange,
  dirty = false,
}: GeofencesViewProps) {
  const geofences = geofencesProp ?? items ?? [];
  const [selectedLocal, setSelectedLocal] = useState<string | null>(
    geofences[0]?.id ?? null,
  );
  const [toolLocal, setToolLocal] = useState<GeofenceDrawTool>(null);
  const [queryLocal, setQueryLocal] = useState('');
  const [activeMap, setActiveMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(geofences.map((g) => [g.id, g.active])),
  );

  const selectedId = selectedIdProp ?? selectedLocal;
  const activeTool = toolProp ?? toolLocal;
  const setTool = onToolChange ?? setToolLocal;
  const query = queryProp ?? queryLocal;
  const setQuery = onQueryChange ?? setQueryLocal;

  const rows = geofences.map((g) => ({
    ...g,
    active: activeMap[g.id] ?? g.active,
  }));

  const q = query.toLowerCase().trim();
  const filtered = rows.filter((g) => {
    if (!q) return true;
    const hay = [g.name, g.category, g.groups, g.entryRule].join(' ').toLowerCase();
    return hay.includes(q);
  });

  const selected = rows.find((g) => g.id === selectedId) ?? filtered[0] ?? null;

  const pick = (id: string) => {
    if (selectedIdProp == null) setSelectedLocal(id);
    onSelect?.(id);
  };

  const toggle = (id: string, active: boolean) => {
    setActiveMap((m) => ({ ...m, [id]: active }));
    onToggleActive?.(id, active);
    const g = rows.find((x) => x.id === id);
    if (g) onToggle?.({ ...g, active });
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
            <h1 className={styles.pageTitleSm}>Geofences</h1>
            <p className={styles.subtitleSm}>
              {geofences.length} zones · entry and exit rules
            </p>
          </div>
          <Button variant="primary" onClick={onPrimary}>
            <Icon name="plus" size={14} style={{ marginRight: 7 }} />
            New geofence
          </Button>
        </div>
        <div className={[styles.geoToolbar, styles.listToolbar].join(' ')}>
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search geofence, category…"
            wrapperClassName={styles.listSearch}
          />
          <span className={styles.geoToolLabel}>Draw</span>
          <button
            type="button"
            className={[
              styles.geoToolBtn,
              activeTool === 'polygon' ? styles.geoToolBtnActive : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => setTool(activeTool === 'polygon' ? null : 'polygon')}
          >
            <Icon name="hexagon" size={15} />
            Polygon
          </button>
          <button
            type="button"
            className={[
              styles.geoToolBtn,
              activeTool === 'circle' ? styles.geoToolBtnActive : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => setTool(activeTool === 'circle' ? null : 'circle')}
          >
            <Icon name="circle" size={15} />
            Circle
          </button>
          <div className={styles.geoToolDivider} aria-hidden />
          <Button variant="ghost" onClick={onUndo} disabled={!dirty}>
            Undo
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onSave} disabled={!dirty}>
            Save
          </Button>
        </div>
      </div>

      <div className={styles.sitesLayout}>
        <div className={styles.sitesList}>
          <div className={styles.sitesListHead}>
            <span className={styles.sectionTitle}>Zones · {filtered.length}</span>
          </div>
          <div className={styles.sitesListScroll}>
            {filtered.map((g) => {
              const activeRow = g.id === selectedId;
              return (
                <div
                  key={g.id}
                  className={[
                    styles.geoListRow,
                    activeRow ? styles.sitesListRowActive : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <button
                    type="button"
                    className={styles.geoListMain}
                    onClick={() => pick(g.id)}
                  >
                    <span className={styles.geoShapeIcon}>
                      <Icon name={g.shape === 'circle' ? 'circle' : 'hexagon'} size={14} />
                    </span>
                    <div className={styles.sitesListBody}>
                      <div className={styles.sitesListTitle}>{g.name}</div>
                      <div className={styles.sitesListSub}>
                        {g.category} · {g.groups}
                      </div>
                    </div>
                  </button>
                  <ToggleSwitch
                    checked={g.active}
                    onChange={(v) => toggle(g.id, v)}
                    aria-label={`${g.name} active`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className={styles.sitesMapPane}>
          <LocationMap
            className={styles.geoMapCanvas}
            zones={filtered.map((g) => ({
              id: g.id,
              lat: g.lat,
              lng: g.lng,
              shape: g.shape,
              active: g.active,
              radiusM: g.radius,
              ring: g.ring,
            }))}
            selectedId={selected?.id}
            onSelect={pick}
          >
            {activeTool ? (
              <div className={styles.geoDrawHint} style={{ pointerEvents: 'none' }}>
                Drawing {activeTool} — click map to place points (coming soon)
              </div>
            ) : null}
          </LocationMap>

          {selected ? (
            <div className={styles.geoDetail}>
              <div className={styles.geoDetailTitle}>{selected.name}</div>
              <div className={styles.geoDetailGrid}>
                <span className={styles.geoDetailKey}>Entry</span>
                <span>{selected.entryRule}</span>
                <span className={styles.geoDetailKey}>Exit</span>
                <span>{selected.exitRule}</span>
                <span className={styles.geoDetailKey}>Shape</span>
                <span style={{ textTransform: 'capitalize' }}>{selected.shape}</span>
                <span className={styles.geoDetailKey}>Groups</span>
                <span>{selected.groups}</span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
