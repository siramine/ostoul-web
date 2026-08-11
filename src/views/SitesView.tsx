import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Site } from '../data/domains';
import { Icon } from '../lib/icons';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/Panel';
import { SearchInput } from '../components/ui/SearchInput';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import { LocationMap, type LocationMapDraft } from './LocationMap';
import styles from './views.module.css';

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

function siteTypeMeta(
  type: string,
  t: (key: string, opts?: Record<string, unknown>) => string,
): {
  label: string;
  color: string;
  background: string;
} {
  const [color, background] = SITE_TYPE_COLOR[type] ?? DEFAULT_SITE_COLOR;
  return {
    label: t(`sites.type.${type || 'fallback'}`, {
      defaultValue: t('sites.type.fallback'),
    }),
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
  const { t } = useTranslation();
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
  const selectedMeta = selected ? siteTypeMeta(selected.type, t) : null;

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
        ? t('sites.hintPinRelocate')
        : t('sites.hintPinCreate')
      : t('sites.hintClick')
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
            <h1 className={styles.pageTitleSm}>{t('sites.title')}</h1>
            <p className={styles.subtitleSm}>
              {t('sites.subtitle', { count: sites.length })}
            </p>
          </div>
          {onCreate || onPrimary ? (
            <Button
              variant="primary"
              onClick={handleCreate}
              disabled={placing}
            >
              <Icon name="plus" size={14} style={{ marginRight: 7 }} />
              {t('sites.add')}
            </Button>
          ) : null}
        </div>
        <div className={styles.listToolbar}>
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('sites.search')}
            wrapperClassName={styles.listSearch}
          />
        </div>
      </div>

      <div className={styles.sitesLayout}>
        <div className={styles.sitesList}>
          <div className={styles.sitesListHead}>
            <span className={styles.sectionTitle}>
              {t('sites.locations', { count: filtered.length })}
            </span>
          </div>
          <div className={styles.sitesListScroll}>
            {filtered.length === 0 ? (
              <div className={styles.sitesListEmpty}>{t('sites.empty')}</div>
            ) : (
              filtered.map((s) => {
                const active = !placing && s.id === selectedId;
                const meta = siteTypeMeta(s.type, t);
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
                        {t('sites.vehiclesCount', {
                          city: s.city,
                          count: s.vehiclesPresent,
                        })}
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
                    {placingMode === 'relocate'
                      ? t('sites.saveLocation')
                      : t('sites.continue')}
                  </Button>
                ) : null}
                {onPlaceCancel ? (
                  <Button variant="secondary" onClick={onPlaceCancel}>
                    {t('sites.cancel')}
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
                  {(() => {
                    const actions: RowAction[] = [];
                    if (onRelocate) {
                      actions.push({
                        id: 'relocate',
                        label: t('sites.moveOnMap'),
                        icon: 'map-pin',
                        onClick: () => onRelocate(selected),
                      });
                    }
                    if (onEdit) {
                      actions.push({
                        id: 'edit',
                        label: t('sites.edit'),
                        icon: 'pencil',
                        onClick: () => onEdit(selected),
                      });
                    }
                    if (onDelete) {
                      actions.push({
                        id: 'delete',
                        label: t('sites.delete'),
                        icon: 'trash',
                        tone: 'danger',
                        onClick: () => onDelete(selected),
                      });
                    }
                    return actions.length > 0 ? <RowActions actions={actions} size="md" /> : null;
                  })()}
                </div>
              }
              className={styles.sitesDetailPanel}
            >
              <dl className={styles.sitesKv}>
                <div className={styles.sitesKvRow}>
                  <dt>{t('sites.field.address')}</dt>
                  <dd>{selected.address}</dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>{t('sites.field.city')}</dt>
                  <dd>{selected.city}</dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>{t('sites.field.contact')}</dt>
                  <dd>{selected.contact}</dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>{t('sites.field.hours')}</dt>
                  <dd>{selected.hours}</dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>{t('sites.field.vehiclesOnSite')}</dt>
                  <dd className={styles.serifNum}>{selected.vehiclesPresent}</dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>{t('sites.field.coordinates')}</dt>
                  <dd className={styles.serifNum}>
                    {Number.isFinite(selected.lat) && Number.isFinite(selected.lng)
                      ? `${selected.lat.toFixed(5)}, ${selected.lng.toFixed(5)}`
                      : t('common.emDash')}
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
