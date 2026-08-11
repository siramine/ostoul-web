import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Geofence } from '../data/domains';
import { Icon } from '../lib/icons';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { ToggleSwitch } from '../components/ui/ToggleSwitch';
import { RowActions } from '../components/ui/RowActions';
import {
  LocationMap,
  mapHaversineM,
  type LocationMapDraft,
} from './LocationMap';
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
  /** Starts map-first create (place on map, then name). */
  onPrimary?: () => void;
  onDelete?: (id: string) => void;
  query?: string;
  onQueryChange?: (q: string) => void;
  dirty?: boolean;
  draft?: LocationMapDraft | null;
  onDraftChange?: (draft: LocationMapDraft | null) => void;
  /** True while placing a brand-new zone (Save will create, not PATCH). */
  creating?: boolean;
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
  onDelete,
  query: queryProp,
  onQueryChange,
  dirty = false,
  draft: draftProp,
  onDraftChange,
  creating = false,
}: GeofencesViewProps) {
  const { t } = useTranslation();
  const geofences = geofencesProp ?? items ?? [];
  const [selectedLocal, setSelectedLocal] = useState<string | null>(
    geofences[0]?.id ?? null,
  );
  const [toolLocal, setToolLocal] = useState<GeofenceDrawTool>(null);
  const [queryLocal, setQueryLocal] = useState('');
  const [draftLocal, setDraftLocal] = useState<LocationMapDraft | null>(null);
  const [activeMap, setActiveMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(geofences.map((g) => [g.id, g.active])),
  );

  const selectedId = selectedIdProp ?? selectedLocal;
  const activeTool = toolProp ?? toolLocal;
  const setTool = onToolChange ?? setToolLocal;
  const query = queryProp ?? queryLocal;
  const setQuery = onQueryChange ?? setQueryLocal;
  const draft = draftProp !== undefined ? draftProp : draftLocal;
  const setDraft = onDraftChange ?? setDraftLocal;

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

  const selected = creating
    ? null
    : (rows.find((g) => g.id === selectedId) ?? filtered[0] ?? null);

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

  const startTool = (tool: GeofenceDrawTool) => {
    const next = activeTool === tool ? null : tool;
    setTool(next);
    if (!next) {
      if (!creating) setDraft(null);
      return;
    }
    if (creating) {
      setDraft({ shape: next, points: [] });
      return;
    }
    const sel = rows.find((g) => g.id === selectedId);
    if (next === 'polygon' && sel?.shape === 'polygon' && sel.ring && sel.ring.length >= 3) {
      setDraft({ shape: 'polygon', points: [...sel.ring] });
    } else if (next === 'circle' && sel?.shape === 'circle') {
      setDraft({
        shape: 'circle',
        points: [{ lat: sel.lat, lng: sel.lng }],
        radiusM: sel.radius && sel.radius > 0 ? sel.radius : 500,
      });
    } else {
      setDraft({ shape: next, points: [] });
    }
  };

  const onDrawClick = (lat: number, lng: number) => {
    if (!activeTool) return;
    if (activeTool === 'polygon') {
      const prev = draft?.shape === 'polygon' ? draft.points : [];
      setDraft({ shape: 'polygon', points: [...prev, { lat, lng }] });
      return;
    }
    if (!draft || draft.shape !== 'circle' || draft.points.length === 0) {
      setDraft({ shape: 'circle', points: [{ lat, lng }], radiusM: 500 });
      return;
    }
    const center = draft.points[0]!;
    const radiusM = Math.max(50, Math.round(mapHaversineM(center, { lat, lng })));
    setDraft({ shape: 'circle', points: [center, { lat, lng }], radiusM });
  };

  const draftReady =
    draft?.shape === 'polygon'
      ? draft.points.length >= 3
      : draft?.shape === 'circle'
        ? Boolean(draft.points[0] && (draft.radiusM ?? 0) > 0)
        : false;

  const hint = (() => {
    if (creating && !activeTool) {
      return t('geofences.hintChooseTool');
    }
    if (!activeTool) return null;
    const action = creating
      ? t('geofences.actionNameCreate')
      : t('geofences.actionApply');
    if (activeTool === 'polygon') {
      const n = draft?.shape === 'polygon' ? draft.points.length : 0;
      return n < 3
        ? t('geofences.hintPolygonMin', { n })
        : t('geofences.hintPolygonReady', { n, action });
    }
    if (!draft?.points[0]) {
      return creating
        ? t('geofences.hintCircleCenterCreate')
        : t('geofences.hintCircleCenterEdit');
    }
    return t('geofences.hintCircleRadius', {
      m: Math.round(draft.radiusM ?? 0),
      action,
    });
  })();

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
            <h1 className={styles.pageTitleSm}>{t('geofences.title')}</h1>
            <p className={styles.subtitleSm}>
              {t('geofences.subtitle', { count: geofences.length })}
            </p>
          </div>
          {onPrimary ? (
            <Button variant="primary" onClick={onPrimary} disabled={creating}>
              <Icon name="plus" size={14} style={{ marginRight: 7 }} />
              {creating ? t('geofences.placing') : t('geofences.new')}
            </Button>
          ) : null}
        </div>
        <div className={[styles.geoToolbar, styles.listToolbar].join(' ')}>
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('geofences.search')}
            wrapperClassName={styles.listSearch}
          />
          <span className={styles.geoToolLabel}>{t('geofences.draw')}</span>
          <button
            type="button"
            className={[
              styles.geoToolBtn,
              activeTool === 'polygon' ? styles.geoToolBtnActive : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => startTool('polygon')}
          >
            <Icon name="hexagon" size={15} />
            {t('geofences.polygon')}
          </button>
          <button
            type="button"
            className={[
              styles.geoToolBtn,
              activeTool === 'circle' ? styles.geoToolBtnActive : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => startTool('circle')}
          >
            <Icon name="circle" size={15} />
            {t('geofences.circle')}
          </button>
          <div className={styles.geoToolDivider} aria-hidden />
          <Button variant="ghost" onClick={onUndo} disabled={!dirty && !draft && !creating}>
            {t('geofences.undo')}
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            {t('geofences.cancel')}
          </Button>
          <Button variant="primary" onClick={onSave} disabled={!dirty || !draftReady}>
            {creating ? t('geofences.saveAndName') : t('geofences.save')}
          </Button>
        </div>
      </div>

      <div className={styles.sitesLayout}>
        <div className={styles.sitesList}>
          <div className={styles.sitesListHead}>
            <span className={styles.sectionTitle}>
              {t('geofences.zones', { count: filtered.length })}
              {creating ? ` ${t('geofences.placingNew')}` : ''}
            </span>
          </div>
          <div className={styles.sitesListScroll}>
            {filtered.map((g) => {
              const activeRow = !creating && g.id === selectedId;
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
                    aria-label={t('geofences.activeAria', { name: g.name })}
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
            drawMode={activeTool}
            draft={draft}
            onDrawClick={onDrawClick}
          >
            {hint ? (
              <div className={styles.geoDrawHint} style={{ pointerEvents: 'none' }}>
                {hint}
              </div>
            ) : null}
          </LocationMap>

          {selected ? (
            <div className={styles.geoDetail}>
              <div className={styles.geoDetailHeader}>
                <div className={styles.geoDetailTitle}>{selected.name}</div>
                {onDelete ? (
                  <RowActions
                    actions={[
                      {
                        id: 'delete',
                        label: t('common.delete'),
                        icon: 'trash',
                        tone: 'danger',
                        onClick: () => onDelete(selected.id),
                      },
                    ]}
                    size="md"
                  />
                ) : null}
              </div>
              <div className={styles.geoDetailGrid}>
                <span className={styles.geoDetailKey}>{t('geofences.field.entry')}</span>
                <span>{selected.entryRule}</span>
                <span className={styles.geoDetailKey}>{t('geofences.field.exit')}</span>
                <span>{selected.exitRule}</span>
                <span className={styles.geoDetailKey}>{t('geofences.field.shape')}</span>
                <span style={{ textTransform: 'capitalize' }}>{selected.shape}</span>
                <span className={styles.geoDetailKey}>{t('geofences.field.groups')}</span>
                <span>{selected.groups}</span>
              </div>
            </div>
          ) : creating ? (
            <div className={styles.geoDetail}>
              <div className={styles.geoDetailTitle}>{t('geofences.newTitle')}</div>
              <p className={styles.subtitleSm} style={{ margin: 0 }}>
                {t('geofences.newHint')}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
