import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type UIEvent,
} from 'react';
import { useTranslation } from 'react-i18next';
import type { Vehicle, VehicleStatus } from '../data/types';
import type { IconName } from '../lib/icons';
import { Icon } from '../lib/icons';
import { statusMeta } from '../lib/meta';
import { useMapStyle } from '../lib/map/useMapStyle';
import type { MapStyleId } from '../lib/map/config';
import { fleetCountSplit, positionedCount } from '../lib/fleet';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { IconButton } from '../components/ui/IconButton';
import { FleetMapCanvas, LivePulse, type FleetMapHandle, type FleetMapJobOverlay } from './shared';
import styles from './views.module.css';

export interface MapStatusChip {
  id: string;
  label: string;
  count: number;
  active: boolean;
  status?: VehicleStatus | 'all';
  onSelect: () => void;
}

export interface MapVehicleRow {
  vehicle: Vehicle;
  selected: boolean;
  onSelect: () => void;
}

/** @deprecated Prefer MapVehicleRow */
export type MapVehicleListItem = MapVehicleRow;

export interface MapLegendItem {
  label: string;
  color: string;
}

export interface MapViewProps {
  query: string;
  onQueryChange: (q: string) => void;
  statusChips: MapStatusChip[];
  vehicles: Vehicle[];
  onVehicleSelect: (v: Vehicle) => void;
  mapCount: number;
  listOpen: boolean;
  onToggleList: () => void;
  selectedId?: string | null;
  heatmap?: boolean;
  follow?: boolean;
  cluster?: boolean;
  onFit?: () => void;
  onToggleHeatmap?: () => void;
  onToggleFollow?: () => void;
  onToggleCluster?: () => void;
  onGroupFilter?: () => void;
  onTimeFilter?: () => void;
  groupLabel?: string;
  timeLabel?: string;
  legend: MapLegendItem[];
  jobOverlay?: FleetMapJobOverlay | null;
  depotEtaLabel?: string | null;
  /** Driver map: assigned units only — no “in fleet” copy or group filters. */
  driverPersona?: boolean;
  onOpenReliability?: () => void;
}

const MAP_LIST_ROW_H = 54;
const MAP_LIST_OVERSCAN = 8;

function VirtualVehicleList({
  vehicles,
  selectedId,
  onVehicleSelect,
}: {
  vehicles: Vehicle[];
  selectedId?: string | null;
  onVehicleSelect: (v: Vehicle) => void;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportH, setViewportH] = useState(0);

  useEffect(() => {
    const el = parentRef.current;
    if (!el) return;
    const sync = () => setViewportH(el.clientHeight);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onScroll = useCallback((e: UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const totalH = vehicles.length * MAP_LIST_ROW_H;
  const start = Math.max(
    0,
    Math.floor(scrollTop / MAP_LIST_ROW_H) - MAP_LIST_OVERSCAN,
  );
  const visible = Math.ceil((viewportH || 400) / MAP_LIST_ROW_H) + MAP_LIST_OVERSCAN * 2;
  const end = Math.min(vehicles.length, start + visible);
  const slice = vehicles.slice(start, end);

  return (
    <div
      ref={parentRef}
      style={{ flex: 1, overflowY: 'auto', position: 'relative' }}
      onScroll={onScroll}
    >
      <div style={{ height: totalH, position: 'relative' }}>
        {slice.map((v, i) => {
          const index = start + i;
          const st = statusMeta(v.status);
          const selected = selectedId === v.id;
          return (
            <button
              key={v.id}
              type="button"
              className={[
                styles.mapListRow,
                selected ? styles.mapListRowSelected : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                position: 'absolute',
                top: index * MAP_LIST_ROW_H,
                left: 0,
                right: 0,
                height: MAP_LIST_ROW_H,
                boxSizing: 'border-box',
              }}
              onClick={() => onVehicleSelect(v)}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: st.color,
                  flex: 'none',
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {v.plate}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--muted)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {v.rentalCustomerId || v.driver}
                </div>
              </div>
              <div style={{ textAlign: 'right', flex: 'none' }}>
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                    color: v.status === 'moving' ? 'var(--text)' : 'var(--muted)',
                  }}
                >
                  {v.status === 'moving' ? `${Math.round(v.speed)} km/h` : st.label}
                </div>
                <div style={{ fontSize: '10.5px', color: 'var(--muted)' }}>
                  {v.updated}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MapViewInner({
  query,
  onQueryChange,
  statusChips,
  vehicles,
  onVehicleSelect,
  mapCount,
  listOpen,
  onToggleList,
  selectedId,
  heatmap = false,
  follow = false,
  cluster = true,
  onFit,
  onToggleHeatmap,
  onToggleFollow,
  onToggleCluster,
  onGroupFilter,
  onTimeFilter,
  groupLabel = 'Group',
  timeLabel = 'Any time',
  legend,
  jobOverlay = null,
  depotEtaLabel = null,
  driverPersona = false,
  onOpenReliability,
}: MapViewProps) {
  const { t } = useTranslation();
  const mapRef = useRef<FleetMapHandle>(null);
  const { styleId, options: mapStyleOptions, setStyleId } = useMapStyle();
  const activeChip = statusChips.find((c) => c.active)?.id ?? statusChips[0]?.id ?? 'all';
  const inView = positionedCount(vehicles);
  const countSplit = driverPersona
    ? { inView, fleet: mapCount, split: false }
    : fleetCountSplit(inView, mapCount);
  const movingCount = vehicles.filter((v) => v.status === 'moving').length;
  const offlineCount = vehicles.filter((v) => v.status === 'offline').length;
  const allOffline = mapCount > 0 && movingCount === 0 && offlineCount === mapCount;
  const listToggleLabel = driverPersona
    ? t('map.assigned', { count: mapCount })
    : t('map.vehicles', { count: mapCount });
  const liveLabel = driverPersona
    ? t('map.live', { count: mapCount })
    : countSplit.split
      ? t('map.inViewOfFleet', { inView: countSplit.inView, fleet: countSplit.fleet })
      : t('map.live', { count: mapCount });

  const chipOptions = useMemo(
    () =>
      statusChips.map((c) => ({
        value: c.id,
        label: (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {c.status && c.status !== 'all' ? (
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: statusMeta(c.status).color,
                }}
              />
            ) : null}
            {c.label}
            <span style={{ opacity: 0.65, fontVariantNumeric: 'tabular-nums' }}>
              {c.count}
            </span>
          </span>
        ),
      })),
    [statusChips],
  );

  return (
    <div className={styles.pageFull}>
      <div className={styles.mapToolbar}>
        <SearchInput
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={driverPersona ? t('map.searchMine') : t('map.search')}
          wrapperClassName={styles.mapSearch}
        />
        <SegmentedControl
          value={activeChip}
          onChange={(id) => statusChips.find((c) => c.id === id)?.onSelect()}
          options={chipOptions}
        />
        {driverPersona ? null : (
          <>
            <Button variant="secondary" onClick={onGroupFilter}>
              <Icon name="sliders-horizontal" size={14} style={{ marginRight: 6 }} />
              {groupLabel}
            </Button>
            <Button variant="secondary" onClick={onTimeFilter}>
              <Icon name="clock" size={14} style={{ marginRight: 6 }} />
              {timeLabel}
            </Button>
          </>
        )}
        <select
          className={styles.mapStyleSelect}
          value={styleId}
          aria-label={t('map.mapStyle')}
          title={t('map.mapStyle')}
          onChange={(e) => setStyleId(e.target.value as MapStyleId)}
        >
          {mapStyleOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {t(`map.styles.${opt.labelKey}`)}
            </option>
          ))}
        </select>
        <div style={{ flex: 1 }} />
        <LivePulse label={liveLabel} />
      </div>

      {!driverPersona && mapCount > 0 ? (
        <div className={styles.mapHealthStrip}>
          <div className={styles.panelHeadMetaRow}>
            {countSplit.split ? (
              <>
                <span>{t('map.inViewLabel', { count: countSplit.inView })}</span>
                <span>{t('map.inFleetLabel', { count: countSplit.fleet })}</span>
              </>
            ) : (
              <span>{t('map.inFleetLabel', { count: mapCount })}</span>
            )}
            <span>{t('map.movingLabel', { count: movingCount })}</span>
            {offlineCount > 0 ? (
              <span>{t('map.offlineLabel', { count: offlineCount })}</span>
            ) : null}
          </div>
          {allOffline && onOpenReliability ? (
            <Button variant="secondary" onClick={onOpenReliability}>
              {t('map.openReliability')}
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className={styles.mapSplit}>
        {listOpen ? (
          <div className={styles.mapList}>
            <div className={styles.mapListHead}>
              <div className={styles.panelHeadStack}>
                <span className={styles.sectionTitle}>{t('map.vehicleList')}</span>
                <div className={styles.panelHeadMetaRow}>
                  {countSplit.split ? (
                    <>
                      <span>{t('map.inViewLabel', { count: countSplit.inView })}</span>
                      <span>{t('map.inFleetLabel', { count: countSplit.fleet })}</span>
                    </>
                  ) : (
                    <span>{t('map.inFleetLabel', { count: mapCount })}</span>
                  )}
                </div>
              </div>
              <IconButton label={t('map.collapseList')} onClick={onToggleList}>
                <Icon name="panel-left" size={16} />
              </IconButton>
            </div>
            {vehicles.length === 0 ? (
              <div
                style={{
                  padding: '26px 16px',
                  textAlign: 'center',
                  fontSize: '12.5px',
                  color: 'var(--muted)',
                }}
              >
                {driverPersona && !query.trim()
                  ? t('map.emptyAssigned')
                  : t('map.emptyFilter')}
              </div>
            ) : (
              <VirtualVehicleList
                vehicles={vehicles}
                selectedId={selectedId}
                onVehicleSelect={onVehicleSelect}
              />
            )}
          </div>
        ) : null}

        <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
          <FleetMapCanvas
            ref={mapRef}
            height="100%"
            vehicles={vehicles}
            selectedId={selectedId}
            showLabelOnSelected
            heatmap={heatmap}
            follow={follow}
            cluster={cluster}
            jobOverlay={jobOverlay}
            depotEtaLabel={depotEtaLabel}
            onVehicleSelect={onVehicleSelect}
          />

          <div className={styles.mapUiOverlay}>
            {!listOpen ? (
              <button
                type="button"
                onClick={onToggleList}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: 12,
                  height: 32,
                  padding: '0 12px',
                  borderRadius: 8,
                  background: 'var(--surface)',
                  border: '1px solid var(--border-strong)',
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  boxShadow: 'var(--shadow)',
                  cursor: 'pointer',
                  pointerEvents: 'auto',
                }}
              >
                <Icon name="panel-left" size={15} />
                {listToggleLabel}
              </button>
            ) : null}

            {allOffline && !driverPersona ? (
              <div className={styles.mapOfflineCallout}>
                <strong>{t('map.mapNoLiveTitle')}</strong>
                <span className={styles.muted}>{t('map.mapNoLiveHint')}</span>
              </div>
            ) : null}

            <div
              style={{
                position: 'absolute',
                right: 12,
                top: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                pointerEvents: 'auto',
              }}
            >
              <MapToolBtn
                title={driverPersona ? t('map.fitView') : t('map.fitToFleet')}
                onClick={() => {
                  mapRef.current?.fit();
                  onFit?.();
                }}
                icon="crosshair"
                active={false}
              />
              <MapToolBtn
                title={t('map.streetView')}
                onClick={() => mapRef.current?.streetView()}
                icon="navigation"
                active={false}
              />
              <MapToolBtn
                title={t('map.toggleHeatmap')}
                onClick={onToggleHeatmap}
                icon="activity"
                active={heatmap}
              />
              <MapToolBtn
                title={t('map.toggleCluster')}
                onClick={onToggleCluster}
                icon="layers"
                active={cluster}
              />
              <MapToolBtn
                title={t('map.followSelected')}
                onClick={onToggleFollow}
                icon="pin"
                active={follow}
              />
              <div style={{ height: 1, background: 'var(--border)', margin: '1px 5px' }} />
              <MapToolBtn
                title={t('map.zoomIn')}
                onClick={() => mapRef.current?.zoomIn()}
                icon="plus"
                active={false}
              />
              <MapToolBtn
                title={t('map.zoomOut')}
                onClick={() => mapRef.current?.zoomOut()}
                icon="minus"
                active={false}
              />
            </div>

            <div
              style={{
                position: 'absolute',
                left: 12,
                bottom: 12,
                background: 'var(--glass-strong)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: '9px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                boxShadow: 'var(--shadow)',
                pointerEvents: 'none',
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: 'var(--muted)',
                  marginBottom: 1,
                }}
              >
                Status
              </span>
              {legend.map((l) => (
                <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: l.color,
                      flex: 'none',
                    }}
                  />
                  <span style={{ fontSize: '11.5px', color: 'var(--text-2)' }}>{l.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const MapView = memo(MapViewInner);

function MapToolBtn({
  icon,
  title,
  onClick,
  active,
}: {
  icon: IconName;
  title: string;
  onClick?: () => void;
  active: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      style={{
        width: 34,
        height: 34,
        borderRadius: 8,
        border: '1px solid var(--border-strong)',
        background: active ? 'var(--accent-subtle)' : 'var(--surface)',
        color: active ? 'var(--accent-hover)' : 'var(--text-2)',
        display: 'grid',
        placeItems: 'center',
        boxShadow: 'var(--shadow)',
        cursor: 'pointer',
      }}
    >
      <Icon name={icon} size={17} />
    </button>
  );
}
