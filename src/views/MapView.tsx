import { useRef } from 'react';
import type { Vehicle, VehicleStatus, CityTag } from '../data/types';
import type { IconName } from '../lib/icons';
import { Icon } from '../lib/icons';
import { statusMeta } from '../lib/meta';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { IconButton } from '../components/ui/IconButton';
import { FleetMapCanvas, LivePulse, type FleetMapHandle } from './shared';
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
  vehicles: MapVehicleRow[];
  mapCount: number;
  listOpen: boolean;
  onToggleList: () => void;
  selectedId?: string | null;
  heatmap?: boolean;
  follow?: boolean;
  onFit?: () => void;
  onToggleHeatmap?: () => void;
  onToggleFollow?: () => void;
  onGroupFilter?: () => void;
  onTimeFilter?: () => void;
  groupLabel?: string;
  timeLabel?: string;
  legend: MapLegendItem[];
  cities?: CityTag[];
  showCities?: boolean;
  onToggleCities?: () => void;
}

export function MapView({
  query,
  onQueryChange,
  statusChips,
  vehicles,
  mapCount,
  listOpen,
  onToggleList,
  selectedId,
  heatmap = false,
  follow = false,
  onFit,
  onToggleHeatmap,
  onToggleFollow,
  onGroupFilter,
  onTimeFilter,
  groupLabel = 'Group',
  timeLabel = 'Any time',
  legend,
  cities = [],
  showCities = true,
  onToggleCities,
}: MapViewProps) {
  const mapRef = useRef<FleetMapHandle>(null);
  const mapVehicles = vehicles.map((r) => r.vehicle);
  const activeChip = statusChips.find((c) => c.active)?.id ?? statusChips[0]?.id ?? 'all';

  return (
    <div className={styles.pageFull}>
      <div className={styles.mapToolbar}>
        <SearchInput
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Plate, driver, device…"
          wrapperClassName={styles.mapSearch}
        />
        <SegmentedControl
          value={activeChip}
          onChange={(id) => statusChips.find((c) => c.id === id)?.onSelect()}
          options={statusChips.map((c) => ({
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
          }))}
        />
        <Button variant="secondary" onClick={onGroupFilter}>
          <Icon name="sliders-horizontal" size={14} style={{ marginRight: 6 }} />
          {groupLabel}
        </Button>
        <Button variant="secondary" onClick={onTimeFilter}>
          <Icon name="clock" size={14} style={{ marginRight: 6 }} />
          {timeLabel}
        </Button>
        <div style={{ flex: 1 }} />
        <LivePulse label={`Live · ${mapCount} shown`} />
      </div>

      <div className={styles.mapSplit}>
        {listOpen ? (
          <div className={styles.mapList}>
            <div className={styles.mapListHead}>
              <span className={styles.sectionTitle}>Vehicles · {mapCount}</span>
              <IconButton label="Collapse list" onClick={onToggleList}>
                <Icon name="panel-left" size={16} />
              </IconButton>
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {vehicles.length === 0 ? (
                <div
                  style={{
                    padding: '26px 16px',
                    textAlign: 'center',
                    fontSize: '12.5px',
                    color: 'var(--muted)',
                  }}
                >
                  No vehicles match this filter.
                </div>
              ) : (
                vehicles.map(({ vehicle: v, selected, onSelect }) => {
                  const st = statusMeta(v.status);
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
                      onClick={onSelect}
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
                          {v.driver}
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
                })
              )}
            </div>
          </div>
        ) : null}

        <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
          <FleetMapCanvas
            ref={mapRef}
            height="100%"
            vehicles={mapVehicles}
            selectedId={selectedId}
            showLabelOnSelected
            heatmap={heatmap}
            follow={follow}
            cities={showCities ? cities : []}
            onVehicleSelect={(v) => vehicles.find((r) => r.vehicle.id === v.id)?.onSelect()}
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
                Vehicles · {mapCount}
              </button>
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
                title="Fit to fleet"
                onClick={() => {
                  mapRef.current?.fit();
                  onFit?.();
                }}
                icon="crosshair"
                active={false}
              />
              <MapToolBtn
                title="Street view"
                onClick={() => mapRef.current?.streetView()}
                icon="navigation"
                active={false}
              />
              <MapToolBtn
                title="Toggle heatmap"
                onClick={onToggleHeatmap}
                icon="activity"
                active={heatmap}
              />
              <MapToolBtn
                title="Follow selected"
                onClick={onToggleFollow}
                icon="pin"
                active={follow}
              />
              {onToggleCities ? (
                <MapToolBtn
                  title={showCities ? 'Hide cities' : 'Show cities'}
                  onClick={onToggleCities}
                  icon="map-pin"
                  active={showCities}
                />
              ) : null}
              <div style={{ height: 1, background: 'var(--border)', margin: '1px 5px' }} />
              <MapToolBtn
                title="Zoom in"
                onClick={() => mapRef.current?.zoomIn()}
                icon="plus"
                active={false}
              />
              <MapToolBtn
                title="Zoom out"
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
