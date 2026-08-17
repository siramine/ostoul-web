import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Panel } from '../components/ui/Panel';
import { SearchInput } from '../components/ui/SearchInput';
import { Icon } from '../lib/icons';
import { api, type ApiGeofence } from '../lib/api/client';
import { LocationMap, type LocationMapDraft, type LocationMapPoint, type LocationMapZone } from './LocationMap';
import styles from './views.module.css';

export interface WasteRoutesViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenGeofences?: () => void;
  onOpenContracts?: () => void;
}

type Route = {
  id: string;
  name: string;
  code?: string;
  contractId?: string;
  defaultVehicleId?: string;
  defaultDriverId?: string;
  weekdayMask?: number;
  active?: boolean;
  notes?: string;
};

type Stop = {
  id: string;
  routeId: string;
  seq: number;
  name: string;
  geofenceId?: string;
  lat?: number;
  lng?: number;
  radiusM?: number;
  notes?: string;
};

type ContractOpt = { id: string; name: string };
type VehicleOpt = { id: string; plate?: string };
type DriverOpt = { id: string; name?: string };

const WEEKDAY_BITS = [
  { bit: 1, key: 'mon' },
  { bit: 2, key: 'tue' },
  { bit: 4, key: 'wed' },
  { bit: 8, key: 'thu' },
  { bit: 16, key: 'fri' },
  { bit: 32, key: 'sat' },
  { bit: 64, key: 'sun' },
] as const;

function maskLabel(mask: number | undefined, t: (k: string) => string): string {
  const m = mask ?? 31;
  const days = WEEKDAY_BITS.filter((d) => (m & d.bit) !== 0).map((d) =>
    t(`waste.day.${d.key}`),
  );
  return days.length ? days.join('·') : t('waste.noDays');
}

export function WasteRoutesView({
  planRequired,
  onOpenBilling,
  onOpenGeofences,
  onOpenContracts,
}: WasteRoutesViewProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [stops, setStops] = useState<Stop[]>([]);
  const [contracts, setContracts] = useState<ContractOpt[]>([]);
  const [geofences, setGeofences] = useState<ApiGeofence[]>([]);
  const [vehicles, setVehicles] = useState<VehicleOpt[]>([]);
  const [drivers, setDrivers] = useState<DriverOpt[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [creatingRoute, setCreatingRoute] = useState(false);
  const [saving, setSaving] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placingMode, setPlacingMode] = useState<'create' | 'relocate' | null>(null);
  const [relocateId, setRelocateId] = useState<string | null>(null);
  const [draft, setDraft] = useState<LocationMapDraft | null>(null);
  const [stopName, setStopName] = useState('');
  const [stopGeofenceId, setStopGeofenceId] = useState('');
  const [stopRadiusM, setStopRadiusM] = useState('50');
  const [routeForm, setRouteForm] = useState({
    name: '',
    code: '',
    contractId: '',
    defaultVehicleId: '',
    defaultDriverId: '',
    weekdayMask: 31,
    notes: '',
  });

  const loadRoutes = useCallback(async () => {
    if (planRequired) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [rt, ct, geo, veh, drv] = await Promise.all([
        api.listWasteRoutes(),
        api.listWasteContracts(),
        api.listGeofences(),
        api.listAllVehicles(200),
        api.listDrivers(),
      ]);
      const items = (rt.items || []) as Route[];
      setRoutes(items);
      setContracts(
        ((ct.items || []) as { id: string; name: string }[]).map((c) => ({
          id: c.id,
          name: c.name,
        })),
      );
      setGeofences(geo.items || []);
      setVehicles(
        (veh.items || []).map((v) => ({
          id: String(v.id),
          plate: typeof v.plate === 'string' ? v.plate : undefined,
        })),
      );
      setDrivers(
        ((drv.items || []) as {
          id: string;
          name?: string;
          displayName?: string;
          firstName?: string;
          lastName?: string;
        }[]).map((d) => ({
          id: d.id,
          name:
            d.name ||
            d.displayName ||
            [d.firstName, d.lastName].filter(Boolean).join(' ') ||
            undefined,
        })),
      );
      setSelectedRouteId((prev) => prev ?? items[0]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setRoutes([]);
    } finally {
      setLoading(false);
    }
  }, [planRequired]);

  const loadStops = useCallback(async (routeId: string | null) => {
    if (!routeId || planRequired) {
      setStops([]);
      return;
    }
    try {
      const res = await api.listWasteRouteStops(routeId);
      setStops((res.items || []) as Stop[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStops([]);
    }
  }, [planRequired]);

  useEffect(() => {
    void loadRoutes();
  }, [loadRoutes]);

  useEffect(() => {
    void loadStops(selectedRouteId);
    setSelectedStopId(null);
  }, [selectedRouteId, loadStops]);

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? null;
  const q = query.toLowerCase().trim();
  const filtered = routes.filter((r) => {
    if (!q) return true;
    return [r.name, r.code, r.contractId].join(' ').toLowerCase().includes(q);
  });

  const orderedStops = useMemo(
    () => [...stops].sort((a, b) => a.seq - b.seq || a.name.localeCompare(b.name)),
    [stops],
  );
  const selectedStop = orderedStops.find((s) => s.id === selectedStopId) ?? null;

  const mapPoints: LocationMapPoint[] = useMemo(() => {
    const byGeo = new Map(geofences.map((g) => [g.id, g]));
    const out: LocationMapPoint[] = [];
    for (const s of orderedStops) {
      if (Number.isFinite(s.lat) && Number.isFinite(s.lng)) {
        out.push({ id: s.id, lat: s.lat as number, lng: s.lng as number });
        continue;
      }
      if (s.geofenceId) {
        const g = byGeo.get(s.geofenceId);
        const lat = g?.centerLat ?? g?.ring?.[0]?.lat;
        const lng = g?.centerLng ?? g?.ring?.[0]?.lng;
        if (lat != null && lng != null) out.push({ id: s.id, lat, lng });
      }
    }
    return out;
  }, [orderedStops, geofences]);

  const zones: LocationMapZone[] = useMemo(() => {
    const byGeo = new Map(geofences.map((g) => [g.id, g]));
    const out: LocationMapZone[] = [];
    for (const s of orderedStops) {
      if (!s.geofenceId) continue;
      const g = byGeo.get(s.geofenceId);
      if (!g) continue;
      const lat = g.centerLat ?? g.ring?.[0]?.lat;
      const lng = g.centerLng ?? g.ring?.[0]?.lng;
      if (lat == null || lng == null) continue;
      out.push({
        id: s.id,
        lat,
        lng,
        shape: g.shape === 'polygon' ? 'polygon' : 'circle',
        active: Boolean(g.active),
        radiusM: g.radiusM ?? s.radiusM,
        ring: g.ring,
      });
    }
    return out;
  }, [orderedStops, geofences]);

  const resetPlace = () => {
    setPlacing(false);
    setPlacingMode(null);
    setRelocateId(null);
    setDraft(null);
    setStopName('');
    setStopGeofenceId('');
    setStopRadiusM('50');
  };

  const startCreateRoute = () => {
    resetPlace();
    setCreatingRoute(true);
    setSelectedRouteId(null);
    setRouteForm({
      name: '',
      code: '',
      contractId: contracts[0]?.id ?? '',
      defaultVehicleId: '',
      defaultDriverId: '',
      weekdayMask: 31,
      notes: '',
    });
  };

  const createRoute = async () => {
    if (!routeForm.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const created = (await api.createWasteRoute({
        name: routeForm.name.trim(),
        code: routeForm.code.trim(),
        contractId: routeForm.contractId || undefined,
        defaultVehicleId: routeForm.defaultVehicleId || undefined,
        defaultDriverId: routeForm.defaultDriverId || undefined,
        weekdayMask: routeForm.weekdayMask,
        notes: routeForm.notes.trim(),
      })) as Route;
      setCreatingRoute(false);
      setSelectedRouteId(created.id);
      await loadRoutes();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const confirmPlace = async () => {
    if (!selectedRouteId) return;
    const pin = draft?.points[0];
    if (placingMode === 'relocate' && relocateId) {
      if (!pin) return;
      setSaving(true);
      setError(null);
      try {
        await api.patchWasteStop(relocateId, { lat: pin.lat, lng: pin.lng });
        resetPlace();
        await loadStops(selectedRouteId);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setSaving(false);
      }
      return;
    }
    if (!stopName.trim()) return;
    if (!pin && !stopGeofenceId) return;
    setSaving(true);
    setError(null);
    try {
      await api.createWasteRouteStop(selectedRouteId, {
        name: stopName.trim(),
        geofenceId: stopGeofenceId || undefined,
        lat: pin?.lat,
        lng: pin?.lng,
        radiusM: Number(stopRadiusM) || 50,
      });
      resetPlace();
      await loadStops(selectedRouteId);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const moveStop = async (stop: Stop, direction: 'up' | 'down') => {
    if (!selectedRouteId) return;
    const ids = orderedStops.map((s) => s.id);
    const idx = ids.indexOf(stop.id);
    if (idx < 0) return;
    const swap = direction === 'up' ? idx - 1 : idx + 1;
    if (swap < 0 || swap >= ids.length) return;
    const next = [...ids];
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setSaving(true);
    setError(null);
    try {
      const res = await api.reorderWasteRouteStops(selectedRouteId, { stopIds: next });
      setStops((res.items || []) as Stop[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const deleteStop = async (stop: Stop) => {
    if (!selectedRouteId) return;
    setSaving(true);
    setError(null);
    try {
      await api.deleteWasteStop(stop.id);
      if (selectedStopId === stop.id) setSelectedStopId(null);
      await loadStops(selectedRouteId);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const toggleDay = (bit: number) => {
    setRouteForm((f) => ({
      ...f,
      weekdayMask: (f.weekdayMask & bit) !== 0 ? f.weekdayMask & ~bit : f.weekdayMask | bit,
    }));
  };

  const pinReady = Boolean(draft?.points[0]);
  const canConfirmCreate =
    placingMode === 'create' &&
    stopName.trim() &&
    (pinReady || Boolean(stopGeofenceId));

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <div className={styles.listPageHeader}>
          <h1 className={styles.pageTitleSm}>{t('waste.routesTitle')}</h1>
          <p className={styles.subtitleSm}>{t('waste.subtitle')}</p>
        </div>
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('waste.planRequired')}
            hint={t('waste.planRequiredHint')}
            icon="route"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('waste.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  if (!loading && routes.length === 0 && !creatingRoute && !query.trim()) {
    return (
      <div className={styles.pageFull}>
        <div className={styles.listPageHeader}>
          <h1 className={styles.pageTitleSm}>{t('waste.routesTitle')}</h1>
          <p className={styles.subtitleSm}>{t('waste.subtitle')}</p>
        </div>
        <div className={styles.jobsBody}>
          {error ? <p className={styles.bannerWarn}>{error}</p> : null}
          <EmptyState
            title={t('waste.emptyRoutes')}
            hint={t('waste.emptyRoutesHint')}
            icon="route"
            action={
              <>
                {onOpenContracts ? (
                  <Button variant="primary" onClick={onOpenContracts}>
                    {t('waste.openContracts')}
                  </Button>
                ) : null}
                <Button variant="secondary" onClick={startCreateRoute}>
                  {t('waste.newRoute')}
                </Button>
              </>
            }
          />
        </div>
      </div>
    );
  }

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
            <h1 className={styles.pageTitleSm}>{t('waste.routesTitle')}</h1>
            <p className={styles.subtitleSm}>
              {t('waste.routesSubtitle', { count: routes.length })}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {selectedRoute && !creatingRoute && !placing ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setPlacingMode('create');
                  setRelocateId(null);
                  setDraft(null);
                  setStopName('');
                  setStopGeofenceId('');
                  setPlacing(true);
                }}
              >
                <Icon name="map-pin" size={14} style={{ marginRight: 7 }} />
                {t('waste.addStop')}
              </Button>
            ) : null}
            <Button variant="primary" onClick={startCreateRoute} disabled={creatingRoute || placing}>
              <Icon name="plus" size={14} style={{ marginRight: 7 }} />
              {t('waste.newRoute')}
            </Button>
          </div>
        </div>
        <div className={styles.listToolbar}>
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('waste.searchRoutes')}
            wrapperClassName={styles.listSearch}
          />
          <Button variant="secondary" onClick={() => void loadRoutes()}>
            {t('waste.refresh')}
          </Button>
        </div>
      </div>

      {error ? <p className={styles.bannerWarn}>{error}</p> : null}

      <div className={styles.sitesLayout}>
        <div className={styles.sitesList}>
          <div className={styles.sitesListHead}>
            <span className={styles.sectionTitle}>
              {t('waste.routeList', { count: filtered.length })}
            </span>
          </div>
          <div className={styles.sitesListScroll}>
            {loading ? (
              <div className={styles.sitesListEmpty}>{t('waste.loading')}</div>
            ) : filtered.length === 0 && !creatingRoute ? (
              <div className={styles.sitesListEmpty}>{t('waste.emptyRoutes')}</div>
            ) : (
              filtered.map((r) => {
                const active = !creatingRoute && !placing && r.id === selectedRouteId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={[styles.sitesListRow, active ? styles.sitesListRowActive : '']
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => {
                      if (placing) return;
                      setCreatingRoute(false);
                      setSelectedRouteId(r.id);
                    }}
                    disabled={(creatingRoute || placing) && r.id !== selectedRouteId}
                  >
                    <span className={styles.sitesListIcon}>
                      <Icon name="route" size={16} />
                    </span>
                    <div className={styles.sitesListBody}>
                      <div className={styles.sitesListTitle}>{r.name}</div>
                      <div className={styles.sitesListSub}>
                        {[r.code, maskLabel(r.weekdayMask, t)].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <Badge
                      color={r.active !== false ? 'var(--accent-hover)' : 'var(--text-2)'}
                      background={
                        r.active !== false ? 'var(--accent-subtle)' : 'var(--surface-2)'
                      }
                      dot={false}
                    >
                      {r.active !== false ? t('waste.status.active') : t('waste.status.inactive')}
                    </Badge>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className={styles.sitesMapPane}>
          {placing ? (
            <div className={styles.sitesPlaceBanner} role="status">
              <span>
                {placingMode === 'relocate'
                  ? pinReady
                    ? t('waste.hintPinRelocate')
                    : t('waste.hintClick')
                  : pinReady || stopGeofenceId
                    ? t('waste.hintPinCreate')
                    : t('waste.hintClickOrGeofence')}
              </span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(placingMode === 'relocate' ? pinReady : canConfirmCreate) ? (
                  <Button variant="primary" onClick={() => void confirmPlace()} disabled={saving}>
                    {placingMode === 'relocate' ? t('waste.saveLocation') : t('waste.continue')}
                  </Button>
                ) : null}
                <Button variant="secondary" onClick={resetPlace}>
                  {t('waste.cancel')}
                </Button>
              </div>
            </div>
          ) : null}

          <LocationMap
            className={styles.sitesMapCanvas}
            points={mapPoints}
            zones={zones}
            selectedId={placing ? null : selectedStop?.id}
            onSelect={(id) => {
              if (placing || creatingRoute) return;
              setSelectedStopId(id);
            }}
            drawMode={placing ? 'point' : null}
            draft={draft}
            onDrawClick={(lat, lng) => {
              setDraft({ shape: 'point', points: [{ lat, lng }] });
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
                  style={{ position: 'relative', left: 0, top: 0 }}
                >
                  {seqLabel || <Icon name="map-pin" size={14} />}
                </button>
              );
            }}
          />

          {creatingRoute ? (
            <Panel title={t('waste.newRoute')} className={styles.sitesDetailPanel}>
              <div className={styles.inlineFormGrid}>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.name')}</span>
                  <input
                    className={styles.select}
                    value={routeForm.name}
                    onChange={(e) => setRouteForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.code')}</span>
                  <input
                    className={styles.select}
                    value={routeForm.code}
                    onChange={(e) => setRouteForm((f) => ({ ...f, code: e.target.value }))}
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.contract')}</span>
                  <select
                    className={styles.select}
                    value={routeForm.contractId}
                    onChange={(e) => setRouteForm((f) => ({ ...f, contractId: e.target.value }))}
                  >
                    <option value="">{t('waste.noContract')}</option>
                    {contracts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.defaultVehicle')}</span>
                  <select
                    className={styles.select}
                    value={routeForm.defaultVehicleId}
                    onChange={(e) =>
                      setRouteForm((f) => ({ ...f, defaultVehicleId: e.target.value }))
                    }
                  >
                    <option value="">{t('waste.none')}</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.plate || v.id}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.defaultDriver')}</span>
                  <select
                    className={styles.select}
                    value={routeForm.defaultDriverId}
                    onChange={(e) =>
                      setRouteForm((f) => ({ ...f, defaultDriverId: e.target.value }))
                    }
                  >
                    <option value="">{t('waste.none')}</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name || d.id}
                      </option>
                    ))}
                  </select>
                </label>
                <div className={styles.ccField + ' ' + styles.inlineFormSpan}>
                  <span className={styles.ccFieldLabel}>{t('waste.weekdays')}</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {WEEKDAY_BITS.map((d) => {
                      const on = (routeForm.weekdayMask & d.bit) !== 0;
                      return (
                        <Button
                          key={d.key}
                          variant={on ? 'primary' : 'secondary'}
                          onClick={() => toggleDay(d.bit)}
                        >
                          {t(`waste.day.${d.key}`)}
                        </Button>
                      );
                    })}
                  </div>
                </div>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.notes')}</span>
                  <textarea
                    className={styles.select}
                    rows={2}
                    value={routeForm.notes}
                    onChange={(e) => setRouteForm((f) => ({ ...f, notes: e.target.value }))}
                  />
                </label>
                <div className={styles.inlineFormActions}>
                  <Button
                    variant="primary"
                    onClick={() => void createRoute()}
                    disabled={saving || !routeForm.name.trim()}
                  >
                    {saving ? t('waste.saving') : t('waste.create')}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setCreatingRoute(false);
                      setSelectedRouteId(routes[0]?.id ?? null);
                    }}
                  >
                    {t('waste.cancel')}
                  </Button>
                </div>
              </div>
            </Panel>
          ) : placing && placingMode === 'create' ? (
            <Panel title={t('waste.newStop')} className={styles.sitesDetailPanel}>
              <div className={styles.inlineFormGrid}>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.stopName')}</span>
                  <input
                    className={styles.select}
                    value={stopName}
                    onChange={(e) => setStopName(e.target.value)}
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.geofenceOptional')}</span>
                  <select
                    className={styles.select}
                    value={stopGeofenceId}
                    onChange={(e) => setStopGeofenceId(e.target.value)}
                  >
                    <option value="">{t('waste.none')}</option>
                    {geofences.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name || g.id}
                      </option>
                    ))}
                  </select>
                </label>
                {geofences.length === 0 && onOpenGeofences ? (
                  <p className={styles.muted}>
                    <button type="button" className={styles.linkBtn} onClick={onOpenGeofences}>
                      {t('waste.openGeofences')}
                    </button>
                  </p>
                ) : null}
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.radiusM')}</span>
                  <input
                    type="number"
                    min={1}
                    className={styles.select}
                    value={stopRadiusM}
                    onChange={(e) => setStopRadiusM(e.target.value)}
                  />
                </label>
                <p className={styles.muted}>
                  {pinReady
                    ? t('waste.pinSet')
                    : t('waste.clickMapForPin')}
                </p>
              </div>
            </Panel>
          ) : selectedRoute ? (
            <Panel title={selectedRoute.name} className={styles.sitesDetailPanel}>
              <p className={styles.muted}>
                {[selectedRoute.code, maskLabel(selectedRoute.weekdayMask, t)]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <div className={styles.sitesListHead}>
                <span className={styles.sectionTitle}>
                  {t('waste.stopList', { count: orderedStops.length })}
                </span>
              </div>
              {orderedStops.length === 0 ? (
                <div className={styles.sitesListEmpty}>{t('waste.emptyStops')}</div>
              ) : (
                <div className={styles.sitesListScroll} style={{ maxHeight: 280 }}>
                  {orderedStops.map((s) => (
                    <div
                      key={s.id}
                      className={[
                        styles.sitesListRow,
                        s.id === selectedStopId ? styles.sitesListRowActive : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedStopId(s.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setSelectedStopId(s.id);
                      }}
                      role="button"
                      tabIndex={0}
                    >
                      <span className={styles.sitesListIcon}>{s.seq + 1}</span>
                      <div className={styles.sitesListBody}>
                        <div className={styles.sitesListTitle}>{s.name}</div>
                        <div className={styles.sitesListSub}>
                          {s.geofenceId
                            ? t('waste.hasGeofence')
                            : s.lat != null
                              ? t('waste.hasPin')
                              : t('waste.noLocation')}
                          {s.radiusM ? ` · ${s.radiusM}m` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <Button
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            void moveStop(s, 'up');
                          }}
                          disabled={saving}
                        >
                          ↑
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            void moveStop(s, 'down');
                          }}
                          disabled={saving}
                        >
                          ↓
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStopId(s.id);
                            setPlacingMode('relocate');
                            setRelocateId(s.id);
                            setDraft(null);
                            setPlacing(true);
                          }}
                        >
                          {t('waste.relocate')}
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            void deleteStop(s);
                          }}
                          disabled={saving}
                        >
                          {t('waste.delete')}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          ) : (
            <div className={styles.sitesListEmpty}>{t('waste.selectRoute')}</div>
          )}
        </div>
      </div>
    </div>
  );
}
