import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Panel } from '../components/ui/Panel';
import { SearchInput } from '../components/ui/SearchInput';
import { Icon } from '../lib/icons';
import { api, type ApiGeofence } from '../lib/api/client';
import { LocationMap, type LocationMapZone } from './LocationMap';
import styles from './views.module.css';

export interface ConstructionWorksitesViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenGeofences?: () => void;
}

type Worksite = {
  id: string;
  name: string;
  geofenceId: string;
  geofenceName?: string;
  projectCode?: string;
  contractor?: string;
  scheduleStart?: string;
  scheduleEnd?: string;
  timezone?: string;
  active?: boolean;
  notes?: string;
};

type Assignment = {
  id: string;
  worksiteId: string;
  vehicleId: string;
  plate?: string;
  siteName?: string;
  startsAt?: string;
  endsAt?: string;
};

type VehicleOpt = { id: string; plate?: string };

export function ConstructionWorksitesView({
  planRequired,
  onOpenBilling,
  onOpenGeofences,
}: ConstructionWorksitesViewProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sites, setSites] = useState<Worksite[]>([]);
  const [geofences, setGeofences] = useState<ApiGeofence[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [vehicles, setVehicles] = useState<VehicleOpt[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    geofenceId: '',
    projectCode: '',
    contractor: '',
    scheduleStart: '07:00',
    scheduleEnd: '18:00',
    timezone: 'UTC',
  });
  const [assignVehicleId, setAssignVehicleId] = useState('');

  const load = useCallback(async () => {
    if (planRequired) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [ws, geo, asg, veh] = await Promise.all([
        api.listConstructionWorksites(),
        api.listGeofences(),
        api.listConstructionAssignments({ active: true }),
        api.listAllVehicles(200),
      ]);
      const items = (ws.items || []) as Worksite[];
      setSites(items);
      setGeofences(geo.items || []);
      setAssignments((asg.items || []) as Assignment[]);
      setVehicles(
        (veh.items || []).map((v) => ({
          id: String(v.id),
          plate: typeof v.plate === 'string' ? v.plate : undefined,
        })),
      );
      setSelectedId((prev) => prev ?? items[0]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setSites([]);
    } finally {
      setLoading(false);
    }
  }, [planRequired]);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = sites.find((s) => s.id === selectedId) ?? null;
  const q = query.toLowerCase().trim();
  const filtered = sites.filter((s) => {
    if (!q) return true;
    return [s.name, s.projectCode, s.contractor, s.geofenceName]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const zones: LocationMapZone[] = useMemo(() => {
    const byId = new Map(geofences.map((g) => [g.id, g]));
    const out: LocationMapZone[] = [];
    for (const s of filtered) {
      const g = byId.get(s.geofenceId);
      if (!g) continue;
      const lat = g.centerLat ?? g.ring?.[0]?.lat;
      const lng = g.centerLng ?? g.ring?.[0]?.lng;
      if (lat == null || lng == null) continue;
      out.push({
        id: s.id,
        lat,
        lng,
        shape: g.shape === 'polygon' ? 'polygon' : 'circle',
        active: s.active !== false && Boolean(g.active),
        radiusM: g.radiusM,
        ring: g.ring,
      });
    }
    return out;
  }, [filtered, geofences]);

  const siteAssignments = assignments.filter((a) => a.worksiteId === selected?.id);

  const startCreate = () => {
    setCreating(true);
    setSelectedId(null);
    setForm({
      name: '',
      geofenceId: geofences[0]?.id ?? '',
      projectCode: '',
      contractor: '',
      scheduleStart: '07:00',
      scheduleEnd: '18:00',
      timezone: 'UTC',
    });
  };

  const saveCreate = async () => {
    if (!form.name.trim() || !form.geofenceId) return;
    setSaving(true);
    setError(null);
    try {
      const created = (await api.createConstructionWorksite({
        name: form.name.trim(),
        geofenceId: form.geofenceId,
        projectCode: form.projectCode.trim() || undefined,
        contractor: form.contractor.trim() || undefined,
        scheduleStart: form.scheduleStart,
        scheduleEnd: form.scheduleEnd,
        timezone: form.timezone,
      })) as Worksite;
      setCreating(false);
      setSelectedId(created.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const assignAsset = async () => {
    if (!selected || !assignVehicleId) return;
    setSaving(true);
    setError(null);
    try {
      await api.createConstructionAssignment({
        worksiteId: selected.id,
        vehicleId: assignVehicleId,
        startsAt: new Date().toISOString(),
      });
      setAssignVehicleId('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <div className={styles.listPageHeader}>
          <h1 className={styles.pageTitleSm}>{t('construction.worksitesTitle')}</h1>
          <p className={styles.subtitleSm}>{t('construction.subtitle')}</p>
        </div>
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('construction.planRequired')}
            hint={t('construction.planRequiredHint')}
            icon="hexagon"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('construction.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  if (!loading && sites.length === 0 && !creating && !query.trim()) {
    return (
      <div className={styles.pageFull}>
        <div className={styles.listPageHeader}>
          <h1 className={styles.pageTitleSm}>{t('construction.worksitesTitle')}</h1>
          <p className={styles.subtitleSm}>{t('construction.subtitle')}</p>
        </div>
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('construction.emptyWorksites')}
            hint={t('construction.needGeofence')}
            icon="hexagon"
            action={
              <>
                {onOpenGeofences ? (
                  <Button variant="secondary" onClick={onOpenGeofences}>
                    {t('construction.openGeofences')}
                  </Button>
                ) : null}
                <Button variant="primary" onClick={startCreate}>
                  {t('construction.addWorksite')}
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
            <h1 className={styles.pageTitleSm}>{t('construction.worksitesTitle')}</h1>
            <p className={styles.subtitleSm}>
              {t('construction.worksitesSubtitle', { count: sites.length })}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {onOpenGeofences ? (
              <Button variant="secondary" onClick={onOpenGeofences}>
                {t('construction.openGeofences')}
              </Button>
            ) : null}
            <Button variant="primary" onClick={startCreate} disabled={creating}>
              <Icon name="plus" size={14} style={{ marginRight: 7 }} />
              {t('construction.addWorksite')}
            </Button>
          </div>
        </div>
        <div className={styles.listToolbar}>
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('construction.searchWorksites')}
            wrapperClassName={styles.listSearch}
          />
          <Button variant="secondary" onClick={() => void load()}>
            {t('construction.refresh')}
          </Button>
        </div>
      </div>

      {error ? <p className={styles.bannerWarn}>{error}</p> : null}

      <div className={styles.sitesLayout}>
        <div className={styles.sitesList}>
          <div className={styles.sitesListHead}>
            <span className={styles.sectionTitle}>
              {t('construction.worksiteList', { count: filtered.length })}
            </span>
          </div>
          <div className={styles.sitesListScroll}>
            {loading ? (
              <div className={styles.sitesListEmpty}>{t('construction.loading')}</div>
            ) : filtered.length === 0 && !creating ? (
              <div className={styles.sitesListEmpty}>{t('construction.emptyWorksites')}</div>
            ) : (
              filtered.map((s) => {
                const active = !creating && s.id === selectedId;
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
                    onClick={() => {
                      setCreating(false);
                      setSelectedId(s.id);
                    }}
                    disabled={creating}
                  >
                    <span className={styles.sitesListIcon}>
                      <Icon name="hexagon" size={16} />
                    </span>
                    <div className={styles.sitesListBody}>
                      <div className={styles.sitesListTitle}>{s.name}</div>
                      <div className={styles.sitesListSub}>
                        {s.geofenceName || s.geofenceId}
                        {s.scheduleStart && s.scheduleEnd
                          ? ` · ${s.scheduleStart}–${s.scheduleEnd}`
                          : ''}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className={styles.sitesMapPane}>
          <LocationMap
            className={styles.sitesMapCanvas}
            zones={zones}
            selectedId={creating ? null : selected?.id}
            onSelect={(id) => {
              if (creating) return;
              setSelectedId(id);
            }}
          />

          {creating ? (
            <Panel title={t('construction.newWorksite')} className={styles.sitesDetailPanel}>
              {geofences.length === 0 ? (
                <p className={styles.muted}>
                  {t('construction.needGeofence')}{' '}
                  {onOpenGeofences ? (
                    <button type="button" className={styles.linkBtn} onClick={onOpenGeofences}>
                      {t('construction.openGeofences')}
                    </button>
                  ) : null}
                </p>
              ) : (
                <div className={styles.inlineFormGrid}>
                  <label className={styles.ccField}>
                    <span className={styles.ccFieldLabel}>{t('construction.siteName')}</span>
                    <input
                      className={styles.select}
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    />
                  </label>
                  <label className={styles.ccField}>
                    <span className={styles.ccFieldLabel}>{t('construction.geofence')}</span>
                    <select
                      className={styles.select}
                      value={form.geofenceId}
                      onChange={(e) => setForm((f) => ({ ...f, geofenceId: e.target.value }))}
                    >
                      {geofences.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.ccField}>
                    <span className={styles.ccFieldLabel}>{t('construction.projectCode')}</span>
                    <input
                      className={styles.select}
                      value={form.projectCode}
                      onChange={(e) => setForm((f) => ({ ...f, projectCode: e.target.value }))}
                    />
                  </label>
                  <label className={styles.ccField}>
                    <span className={styles.ccFieldLabel}>{t('construction.schedule')}</span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="time"
                        className={styles.select}
                        value={form.scheduleStart}
                        onChange={(e) => setForm((f) => ({ ...f, scheduleStart: e.target.value }))}
                      />
                      <input
                        type="time"
                        className={styles.select}
                        value={form.scheduleEnd}
                        onChange={(e) => setForm((f) => ({ ...f, scheduleEnd: e.target.value }))}
                      />
                    </div>
                  </label>
                    <div className={styles.inlineFormActions}>
                    <Button variant="primary" onClick={() => void saveCreate()} disabled={saving}>
                      {t('construction.save')}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setCreating(false)}
                      disabled={saving}
                    >
                      {t('construction.cancel')}
                    </Button>
                  </div>
                </div>
              )}
            </Panel>
          ) : selected ? (
            <Panel title={selected.name} className={styles.sitesDetailPanel}>
              <dl className={styles.sitesKv}>
                <div className={styles.sitesKvRow}>
                  <dt>{t('construction.geofence')}</dt>
                  <dd>{selected.geofenceName || selected.geofenceId}</dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>{t('construction.projectCode')}</dt>
                  <dd>{selected.projectCode || '—'}</dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>{t('construction.schedule')}</dt>
                  <dd>
                    {selected.scheduleStart || '—'}–{selected.scheduleEnd || '—'} (
                    {selected.timezone || 'UTC'})
                  </dd>
                </div>
                <div className={styles.sitesKvRow}>
                  <dt>{t('construction.activeAssignments')}</dt>
                  <dd>
                    {siteAssignments.length === 0
                      ? t('construction.noAssignments')
                      : siteAssignments
                          .map((a) => a.plate || a.vehicleId)
                          .join(', ')}
                  </dd>
                </div>
              </dl>
              <div className={styles.ccToolbar} style={{ marginTop: 12 }}>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('construction.assignVehicle')}</span>
                  <select
                    className={styles.select}
                    value={assignVehicleId}
                    onChange={(e) => setAssignVehicleId(e.target.value)}
                  >
                    <option value="">{t('construction.selectVehicle')}</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.plate || v.id}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  variant="primary"
                  onClick={() => void assignAsset()}
                  disabled={!assignVehicleId || saving}
                >
                  {t('construction.assign')}
                </Button>
              </div>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
