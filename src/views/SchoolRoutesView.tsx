import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type SchoolRoute, type SchoolStop } from '../data/domains';
import { Icon } from '../lib/icons';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/Panel';
import { SearchInput } from '../components/ui/SearchInput';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import { LocationMap, type LocationMapDraft, type LocationMapPoint } from './LocationMap';
import styles from './views.module.css';

export interface SchoolRoutesViewProps {
  routes?: SchoolRoute[];
  stops?: SchoolStop[];
  selectedRouteId?: string | null;
  selectedStopId?: string | null;
  onSelectRoute?: (id: string) => void;
  onSelectStop?: (id: string | null) => void;
  onCreateRoute?: () => void;
  onEditRoute?: (route: SchoolRoute) => void;
  onAddStop?: () => void;
  onEditStop?: (stop: SchoolStop) => void;
  onRelocateStop?: (stop: SchoolStop) => void;
  onDeleteStop?: (stop: SchoolStop) => void;
  onPassengers?: (stop: SchoolStop) => void;
  onMoveStop?: (stop: SchoolStop, direction: 'up' | 'down') => void;
  query?: string;
  onQueryChange?: (q: string) => void;
  placing?: boolean;
  placingMode?: 'create' | 'relocate' | null;
  draft?: LocationMapDraft | null;
  onDraftChange?: (draft: LocationMapDraft | null) => void;
  onPlaceConfirm?: () => void;
  onPlaceCancel?: () => void;
  /** OSRM free-flow corridor [lng,lat] when available. */
  routeGeometry?: [number, number][];
}

function directionLabel(
  direction: string,
  t: (key: string, opts?: Record<string, unknown>) => string,
): string {
  if (direction === 'inbound') {
    return t('schoolRoutes.direction.inbound', { defaultValue: 'Inbound' });
  }
  return t('schoolRoutes.direction.outbound', { defaultValue: 'Outbound' });
}

export function SchoolRoutesView({
  routes = [],
  stops = [],
  selectedRouteId: selectedRouteIdProp,
  selectedStopId: selectedStopIdProp,
  onSelectRoute,
  onSelectStop,
  onCreateRoute,
  onEditRoute,
  onAddStop,
  onEditStop,
  onRelocateStop,
  onDeleteStop,
  onPassengers,
  onMoveStop,
  query: queryProp,
  onQueryChange,
  placing = false,
  placingMode = null,
  draft = null,
  onDraftChange,
  onPlaceConfirm,
  onPlaceCancel,
  routeGeometry,
}: SchoolRoutesViewProps) {
  const { t } = useTranslation();
  const [selectedRouteLocal, setSelectedRouteLocal] = useState<string | null>(
    routes[0]?.id ?? null,
  );
  const [selectedStopLocal, setSelectedStopLocal] = useState<string | null>(null);
  const [queryLocal, setQueryLocal] = useState('');

  const selectedRouteId = selectedRouteIdProp ?? selectedRouteLocal;
  const selectedStopId = selectedStopIdProp ?? selectedStopLocal;
  const query = queryProp ?? queryLocal;
  const setQuery = onQueryChange ?? setQueryLocal;

  const q = query.toLowerCase().trim();
  const filtered = routes.filter((r) => {
    if (!q) return true;
    const hay = [r.name, r.code, r.direction, r.notes].join(' ').toLowerCase();
    return hay.includes(q);
  });

  const selectedRoute = placing
    ? routes.find((r) => r.id === selectedRouteId) ?? null
    : (routes.find((r) => r.id === selectedRouteId) ?? filtered[0] ?? null);

  const orderedStops = [...stops].sort((a, b) => a.seq - b.seq || a.name.localeCompare(b.name));
  const selectedStop =
    !placing && selectedStopId
      ? (orderedStops.find((s) => s.id === selectedStopId) ?? null)
      : null;

  const mapPoints: LocationMapPoint[] = orderedStops
    .filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng))
    .map((s) => ({ id: s.id, lat: s.lat as number, lng: s.lng as number }));

  const pickRoute = (id: string) => {
    if (placing) return;
    if (selectedRouteIdProp == null) setSelectedRouteLocal(id);
    onSelectRoute?.(id);
    if (selectedStopIdProp == null) setSelectedStopLocal(null);
    onSelectStop?.(null);
  };

  const pickStop = (id: string) => {
    if (placing) return;
    if (selectedStopIdProp == null) setSelectedStopLocal(id);
    onSelectStop?.(id);
  };

  const pinReady = Boolean(draft?.points[0]);
  const hint = placing
    ? pinReady
      ? placingMode === 'relocate'
        ? t('schoolRoutes.hintPinRelocate')
        : t('schoolRoutes.hintPinCreate')
      : t('schoolRoutes.hintClick')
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
            <h1 className={styles.pageTitleSm}>{t('schoolRoutes.title')}</h1>
            <p className={styles.subtitleSm}>
              {t('schoolRoutes.subtitle', { count: routes.length })}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {onAddStop && selectedRoute && !placing ? (
              <Button variant="secondary" onClick={onAddStop}>
                <Icon name="map-pin" size={14} style={{ marginRight: 7 }} />
                {t('schoolRoutes.addStop')}
              </Button>
            ) : null}
            {onCreateRoute ? (
              <Button variant="primary" onClick={onCreateRoute} disabled={placing}>
                <Icon name="plus" size={14} style={{ marginRight: 7 }} />
                {t('schoolRoutes.add')}
              </Button>
            ) : null}
          </div>
        </div>
        <div className={styles.listToolbar}>
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('schoolRoutes.search')}
            wrapperClassName={styles.listSearch}
          />
        </div>
      </div>

      <div className={styles.sitesLayout}>
        <div className={styles.sitesList}>
          <div className={styles.sitesListHead}>
            <span className={styles.sectionTitle}>
              {t('schoolRoutes.routes', { count: filtered.length })}
            </span>
          </div>
          <div className={styles.sitesListScroll}>
            {filtered.length === 0 ? (
              <div className={styles.sitesListEmpty}>{t('schoolRoutes.empty')}</div>
            ) : (
              filtered.map((r) => {
                const active = !placing && r.id === selectedRouteId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={[
                      styles.sitesListRow,
                      active ? styles.sitesListRowActive : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => pickRoute(r.id)}
                    disabled={placing && r.id !== selectedRouteId}
                  >
                    <span className={styles.sitesListIcon}>
                      <Icon name="route" size={16} />
                    </span>
                    <div className={styles.sitesListBody}>
                      <div className={styles.sitesListTitle}>{r.name}</div>
                      <div className={styles.sitesListSub}>
                        {[r.code, directionLabel(r.direction, t)]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                    <Badge
                      color={r.active ? 'var(--accent-hover)' : 'var(--text-2)'}
                      background={
                        r.active ? 'var(--accent-subtle)' : 'var(--surface-2)'
                      }
                      dot={false}
                    >
                      {r.active
                        ? t('schoolRoutes.status.active')
                        : t('schoolRoutes.status.inactive')}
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
                      ? t('schoolRoutes.saveLocation')
                      : t('schoolRoutes.continue')}
                  </Button>
                ) : null}
                {onPlaceCancel ? (
                  <Button variant="secondary" onClick={onPlaceCancel}>
                    {t('schoolRoutes.cancel')}
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          <LocationMap
            className={styles.sitesMapCanvas}
            points={mapPoints}
            route={
              routeGeometry && routeGeometry.length >= 2
                ? routeGeometry
                : undefined
            }
            selectedId={placing ? null : selectedStop?.id}
            onSelect={pickStop}
            drawMode={placing ? 'point' : null}
            draft={draft}
            onDrawClick={(lat, lng) => {
              onDraftChange?.({ shape: 'point', points: [{ lat, lng }] });
            }}
            renderPoint={(p, active) => {
              const stop = orderedStops.find((s) => s.id === p.id);
              const seqLabel = stop ? String(stop.seq + 1) : '';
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
                    minWidth: 28,
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                  title={stop?.name ?? p.id}
                >
                  {seqLabel || <Icon name="map-pin" size={14} />}
                </button>
              );
            }}
          />

          {selectedRoute && !placing ? (
            <Panel
              title={
                selectedStop
                  ? t('schoolRoutes.stopTitle', {
                      name: selectedStop.name,
                      seq: selectedStop.seq + 1,
                    })
                  : selectedRoute.name
              }
              action={
                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  {(() => {
                    const actions: RowAction[] = [];
                    if (selectedStop) {
                      if (onRelocateStop) {
                        actions.push({
                          id: 'relocate',
                          label: t('schoolRoutes.moveOnMap'),
                          icon: 'map-pin',
                          onClick: () => onRelocateStop(selectedStop),
                        });
                      }
                      if (onEditStop) {
                        actions.push({
                          id: 'edit',
                          label: t('schoolRoutes.editStop'),
                          icon: 'pencil',
                          onClick: () => onEditStop(selectedStop),
                        });
                      }
                      if (onPassengers) {
                        actions.push({
                          id: 'passengers',
                          label: t('schoolRoutes.passengers'),
                          icon: 'users',
                          onClick: () => onPassengers(selectedStop),
                        });
                      }
                      if (onDeleteStop) {
                        actions.push({
                          id: 'delete',
                          label: t('schoolRoutes.deleteStop'),
                          icon: 'trash',
                          tone: 'danger',
                          onClick: () => onDeleteStop(selectedStop),
                        });
                      }
                    } else if (onEditRoute) {
                      actions.push({
                        id: 'edit-route',
                        label: t('schoolRoutes.editRoute'),
                        icon: 'pencil',
                        onClick: () => onEditRoute(selectedRoute),
                      });
                    }
                    return actions.length > 0 ? (
                      <RowActions actions={actions} size="md" />
                    ) : null;
                  })()}
                </div>
              }
              className={styles.sitesDetailPanel}
            >
              {selectedStop ? (
                <dl className={styles.sitesKv}>
                  <div className={styles.sitesKvRow}>
                    <dt>{t('schoolRoutes.field.window')}</dt>
                    <dd>
                      {selectedStop.windowStart || selectedStop.windowEnd
                        ? `${selectedStop.windowStart || '—'} – ${selectedStop.windowEnd || '—'}`
                        : t('common.emDash')}
                    </dd>
                  </div>
                  <div className={styles.sitesKvRow}>
                    <dt>{t('schoolRoutes.field.radius')}</dt>
                    <dd className={styles.serifNum}>{selectedStop.radiusM} m</dd>
                  </div>
                  <div className={styles.sitesKvRow}>
                    <dt>{t('schoolRoutes.field.coordinates')}</dt>
                    <dd className={styles.serifNum}>
                      {Number.isFinite(selectedStop.lat) &&
                      Number.isFinite(selectedStop.lng)
                        ? `${(selectedStop.lat as number).toFixed(5)}, ${(selectedStop.lng as number).toFixed(5)}`
                        : t('schoolRoutes.noCoords')}
                    </dd>
                  </div>
                  {selectedStop.notes ? (
                    <div className={styles.sitesKvRow}>
                      <dt>{t('schoolRoutes.field.notes')}</dt>
                      <dd>{selectedStop.notes}</dd>
                    </div>
                  ) : null}
                  <div className={styles.sitesKvRow}>
                    <dt>{t('schoolRoutes.field.order')}</dt>
                    <dd>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span className={styles.serifNum}>{selectedStop.seq + 1}</span>
                        {onMoveStop ? (
                          <>
                            <Button
                              variant="secondary"
                              onClick={() => onMoveStop(selectedStop, 'up')}
                              disabled={orderedStops[0]?.id === selectedStop.id}
                            >
                              {t('schoolRoutes.moveUp')}
                            </Button>
                            <Button
                              variant="secondary"
                              onClick={() => onMoveStop(selectedStop, 'down')}
                              disabled={
                                orderedStops[orderedStops.length - 1]?.id ===
                                selectedStop.id
                              }
                            >
                              {t('schoolRoutes.moveDown')}
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </dd>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        if (selectedStopIdProp == null) setSelectedStopLocal(null);
                        onSelectStop?.(null);
                      }}
                    >
                      {t('schoolRoutes.backToRoute')}
                    </Button>
                  </div>
                </dl>
              ) : (
                <>
                  <dl className={styles.sitesKv}>
                    <div className={styles.sitesKvRow}>
                      <dt>{t('schoolRoutes.field.code')}</dt>
                      <dd>{selectedRoute.code || t('common.emDash')}</dd>
                    </div>
                    <div className={styles.sitesKvRow}>
                      <dt>{t('schoolRoutes.field.direction')}</dt>
                      <dd>{directionLabel(selectedRoute.direction, t)}</dd>
                    </div>
                    <div className={styles.sitesKvRow}>
                      <dt>{t('schoolRoutes.field.status')}</dt>
                      <dd>
                        {selectedRoute.active
                          ? t('schoolRoutes.status.active')
                          : t('schoolRoutes.status.inactive')}
                      </dd>
                    </div>
                    {selectedRoute.notes ? (
                      <div className={styles.sitesKvRow}>
                        <dt>{t('schoolRoutes.field.notes')}</dt>
                        <dd>{selectedRoute.notes}</dd>
                      </div>
                    ) : null}
                  </dl>
                  <div style={{ marginTop: 12 }}>
                    <div className={styles.sectionTitle} style={{ marginBottom: 8 }}>
                      {t('schoolRoutes.stops', { count: orderedStops.length })}
                    </div>
                    {orderedStops.length === 0 ? (
                      <div className={styles.sitesListEmpty}>
                        {t('schoolRoutes.noStops')}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {orderedStops.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            className={[
                              styles.sitesListRow,
                              s.id === selectedStopId ? styles.sitesListRowActive : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            style={{ width: '100%', textAlign: 'start' }}
                            onClick={() => pickStop(s.id)}
                          >
                            <span className={styles.sitesListIcon}>
                              <span className={styles.serifNum}>{s.seq + 1}</span>
                            </span>
                            <div className={styles.sitesListBody}>
                              <div className={styles.sitesListTitle}>{s.name}</div>
                              <div className={styles.sitesListSub}>
                                {Number.isFinite(s.lat) && Number.isFinite(s.lng)
                                  ? `${(s.lat as number).toFixed(4)}, ${(s.lng as number).toFixed(4)}`
                                  : t('schoolRoutes.noCoords')}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
