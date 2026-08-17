import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import MapGL, {
  Layer,
  Marker,
  Source,
  type MapLayerMouseEvent,
  type MapRef,
} from 'react-map-gl/maplibre';
import { LngLatBounds, type CircleLayerSpecification, type GeoJSONSource, type Map as MaplibreMap } from 'maplibre-gl';
import type { FeatureCollection, LineString, Point } from 'geojson';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Vehicle, VehicleStatus } from '../data/types';
import { Icon } from '../lib/icons';
import {
  MAP_DEFAULT_VIEW,
  MAP_FOLLOW_ZOOM,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  MAP_STREET_ZOOM,
} from '../lib/map/config';
import { useMapStyle } from '../lib/map/useMapStyle';
import { ensureMapRtlTextPlugin } from '../lib/map/rtl';
import { attachStyleImageFallback } from '../lib/map/styleImageFallback';
import styles from './views.module.css';

export interface FleetMapJobOverlay {
  stops: Array<{ lat: number; lng: number; kind?: string; seq?: number }>;
  /** OSRM road polyline as [lng, lat] pairs; when set, replaces straight stop segments. */
  geometry?: [number, number][];
  etaLabel?: string;
}

export interface FleetMapCanvasProps {
  height?: number | string;
  vehicles: Vehicle[];
  onVehicleSelect?: (v: Vehicle) => void;
  selectedId?: string | null;
  showLabelOnSelected?: boolean;
  /** @deprecated Unused with MapLibre; kept for call-site compatibility. */
  gridSize?: number;
  footer?: ReactNode;
  children?: ReactNode;
  heatmap?: boolean;
  follow?: boolean;
  /** Cluster vehicle points at low zoom (default true). */
  cluster?: boolean;
  jobOverlay?: FleetMapJobOverlay | null;
  /** Return-to-depot ETA chip (free-flow); server-sourced only. */
  depotEtaLabel?: string | null;
}

export interface FleetMapHandle {
  fit: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  /** Zoom into the selected (or first) vehicle at street level. */
  streetView: () => void;
}

/** Hex colors for MapLibre paint (CSS vars are not resolved in GL expressions). */
const STATUS_HEX: Record<VehicleStatus, string> = {
  moving: '#5C7A52',
  idling: '#B0812F',
  parked: '#4E6E82',
  offline: '#91897E',
  maintenance: '#7A6488',
  critical: '#B4432E',
};

const FLEET_CLUSTERED_SOURCE_ID = 'fleet-vehicles-clustered';
const FLEET_POINTS_SOURCE_ID = 'fleet-vehicles-points';
const CLUSTER_LAYER_ID = 'fleet-clusters';
const CLUSTER_COUNT_LAYER_ID = 'fleet-cluster-count';
const CLUSTER_UNCLUSTERED_LAYER_ID = 'fleet-cluster-unclustered';
const CLUSTER_SELECTED_LAYER_ID = 'fleet-cluster-selected';
const POINTS_LAYER_ID = 'fleet-points';
const POINTS_SELECTED_LAYER_ID = 'fleet-points-selected';

/** Above this count, skip CSS/DOM pulse affordances entirely. */
const PING_MARKER_CAP = 80;

const VEHICLE_CIRCLE_PAINT = {
  'circle-color': [
    'match',
    ['get', 'status'],
    'moving',
    STATUS_HEX.moving,
    'idling',
    STATUS_HEX.idling,
    'parked',
    STATUS_HEX.parked,
    'offline',
    STATUS_HEX.offline,
    'maintenance',
    STATUS_HEX.maintenance,
    'critical',
    STATUS_HEX.critical,
    STATUS_HEX.parked,
  ],
  'circle-radius': [
    'case',
    [
      'any',
      ['==', ['get', 'selected'], 1],
      ['==', ['get', 'selected'], '1'],
    ],
    7,
    5.5,
  ],
  'circle-stroke-width': 2,
  'circle-stroke-color': '#FFFCF7',
} as CircleLayerSpecification['paint'];

const SELECTED_RING_PAINT = {
  'circle-radius': 14,
  'circle-color': 'rgba(201, 102, 69, 0.22)',
  'circle-stroke-width': 2,
  'circle-stroke-color': '#C96645',
} as CircleLayerSpecification['paint'];

function markerColor(st: VehicleStatus): string {
  return STATUS_HEX[st] ?? STATUS_HEX.parked;
}

function positioned(vehicles: Vehicle[]): Vehicle[] {
  return vehicles.filter(
    (v) =>
      v.lat != null &&
      v.lng != null &&
      Number.isFinite(v.lat) &&
      Number.isFinite(v.lng),
  );
}

function getMapInstance(mapRef: MapRef | null) {
  return mapRef?.getMap?.() ?? null;
}

function fitToVehicles(map: MapRef, vehicles: Vehicle[]) {
  const pts = positioned(vehicles);
  const instance = getMapInstance(map) ?? map;
  if (pts.length === 0) {
    instance.flyTo({
      center: [MAP_DEFAULT_VIEW.longitude, MAP_DEFAULT_VIEW.latitude],
      zoom: MAP_DEFAULT_VIEW.zoom,
      duration: 600,
    });
    return;
  }
  if (pts.length === 1) {
    instance.flyTo({
      center: [pts[0].lng!, pts[0].lat!],
      zoom: Math.max(instance.getZoom(), MAP_STREET_ZOOM - 1),
      duration: 600,
    });
    return;
  }
  const bounds = new LngLatBounds();
  for (const v of pts) bounds.extend([v.lng!, v.lat!]);
  instance.fitBounds(bounds, { padding: 56, maxZoom: 14, duration: 700 });
}

function flyToStreet(
  map: MapRef,
  vehicles: Vehicle[],
  selectedId?: string | null,
) {
  const pts = positioned(vehicles);
  const target =
    (selectedId && pts.find((v) => v.id === selectedId)) || pts[0];
  const instance = getMapInstance(map) ?? map;
  if (!target) {
    instance.flyTo({
      center: [MAP_DEFAULT_VIEW.longitude, MAP_DEFAULT_VIEW.latitude],
      zoom: MAP_DEFAULT_VIEW.zoom,
      duration: 600,
    });
    return;
  }
  instance.flyTo({
    center: [target.lng!, target.lat!],
    zoom: MAP_STREET_ZOOM,
    duration: 700,
    essential: true,
  });
}

function expandCluster(
  map: MaplibreMap,
  clusterId: number,
  lng: number,
  lat: number,
) {
  const source = map.getSource(FLEET_CLUSTERED_SOURCE_ID) as GeoJSONSource | undefined;
  if (!source || typeof source.getClusterExpansionZoom !== 'function') {
    map.easeTo({ center: [lng, lat], zoom: Math.min(map.getZoom() + 2, 16) });
    return;
  }
  void source
    .getClusterExpansionZoom(clusterId)
    .then((zoom) => {
      map.easeTo({ center: [lng, lat], zoom, duration: 450 });
    })
    .catch(() => {
      map.easeTo({ center: [lng, lat], zoom: Math.min(map.getZoom() + 2, 16) });
    });
}

const FleetMapCanvasInner = forwardRef<FleetMapHandle, FleetMapCanvasProps>(
  function FleetMapCanvas(
    {
      height = 288,
      vehicles,
      onVehicleSelect,
      selectedId,
      showLabelOnSelected = false,
      footer,
      children,
      heatmap = false,
      follow = false,
      cluster = true,
      jobOverlay = null,
      depotEtaLabel = null,
    },
    ref,
  ) {
    ensureMapRtlTextPlugin();
    const { styleUrl } = useMapStyle();
    const mapRef = useRef<MapRef>(null);
    const didInitialFit = useRef(false);
    const vehiclesByIdRef = useRef<Map<string, Vehicle>>(new Map());

    const tracked = useMemo(() => positioned(vehicles), [vehicles]);
    const trackedRef = useRef(tracked);
    trackedRef.current = tracked;

    useEffect(() => {
      if (didInitialFit.current) return;
      if (tracked.length === 0) return;
      const map = mapRef.current;
      if (!map) return;
      didInitialFit.current = true;
      fitToVehicles(map, tracked);
    }, [tracked]);

    useEffect(() => {
      const m = new Map<string, Vehicle>();
      for (const v of tracked) m.set(v.id, v);
      vehiclesByIdRef.current = m;
    }, [tracked]);

    const jobRoute = useMemo<FeatureCollection<LineString> | null>(() => {
      const road = jobOverlay?.geometry;
      if (Array.isArray(road) && road.length >= 2) {
        return {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: road,
              },
            },
          ],
        };
      }
      const stops = (jobOverlay?.stops || []).filter(
        (s) => Number.isFinite(s.lat) && Number.isFinite(s.lng) && !(s.lat === 0 && s.lng === 0),
      );
      if (stops.length < 2) return null;
      return {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: stops.map((s) => [s.lng, s.lat]),
            },
          },
        ],
      };
    }, [jobOverlay]);

    const jobStops = useMemo(
      () =>
        (jobOverlay?.stops || []).filter(
          (s) => Number.isFinite(s.lat) && Number.isFinite(s.lng) && !(s.lat === 0 && s.lng === 0),
        ),
      [jobOverlay],
    );

    const heatData = useMemo<FeatureCollection<Point>>(
      () => ({
        type: 'FeatureCollection',
        features: tracked.map((v) => ({
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'Point',
            coordinates: [v.lng!, v.lat!],
          },
        })),
      }),
      [tracked],
    );

    const fleetData = useMemo<FeatureCollection<Point>>(
      () => ({
        type: 'FeatureCollection',
        features: tracked.map((v) => ({
          type: 'Feature',
          properties: {
            id: v.id,
            status: v.status,
            plate: v.plate,
            selected: selectedId === v.id ? 1 : 0,
          },
          geometry: {
            type: 'Point',
            coordinates: [v.lng!, v.lat!],
          },
        })),
      }),
      [tracked, selectedId],
    );

    const selectedVehicle = useMemo(
      () => (selectedId ? tracked.find((v) => v.id === selectedId) : undefined),
      [tracked, selectedId],
    );

    const useDomPulse =
      tracked.length > 0 &&
      tracked.length <= PING_MARKER_CAP &&
      !heatmap &&
      Boolean(selectedVehicle);

    useImperativeHandle(
      ref,
      () => ({
        fit: () => {
          const map = mapRef.current;
          if (map) fitToVehicles(map, vehicles);
        },
        zoomIn: () => {
          const map = getMapInstance(mapRef.current);
          map?.zoomIn({ duration: 250 });
        },
        zoomOut: () => {
          const map = getMapInstance(mapRef.current);
          map?.zoomOut({ duration: 250 });
        },
        streetView: () => {
          const map = mapRef.current;
          if (map) flyToStreet(map, vehicles, selectedId);
        },
      }),
      [vehicles, selectedId],
    );

    useEffect(() => {
      if (!follow || !selectedId) return;
      const map = getMapInstance(mapRef.current);
      const v = tracked.find((x) => x.id === selectedId);
      if (!map || !v) return;
      map.easeTo({
        center: [v.lng!, v.lat!],
        zoom: Math.max(map.getZoom(), MAP_FOLLOW_ZOOM),
        duration: 450,
      });
    }, [follow, selectedId, tracked]);

    const onMapClick = useCallback(
      (e: MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        if (!feature) return;
        const map = getMapInstance(mapRef.current);
        if (!map) return;

        if (feature.layer?.id === CLUSTER_LAYER_ID) {
          const clusterId = feature.properties?.cluster_id;
          const coords = (feature.geometry as Point | undefined)?.coordinates;
          if (typeof clusterId === 'number' && coords) {
            expandCluster(map, clusterId, coords[0], coords[1]);
          }
          return;
        }

        if (
          feature.layer?.id === CLUSTER_UNCLUSTERED_LAYER_ID ||
          feature.layer?.id === CLUSTER_SELECTED_LAYER_ID ||
          feature.layer?.id === POINTS_LAYER_ID ||
          feature.layer?.id === POINTS_SELECTED_LAYER_ID
        ) {
          const id = feature.properties?.id as string | undefined;
          if (!id) return;
          const v = vehiclesByIdRef.current.get(id);
          if (v) onVehicleSelect?.(v);
        }
      },
      [onVehicleSelect],
    );

    const onMouseMove = useCallback((e: MapLayerMouseEvent) => {
      const map = getMapInstance(mapRef.current);
      if (!map) return;
      map.getCanvas().style.cursor = e.features && e.features.length > 0 ? 'pointer' : '';
    }, []);

    const interactiveLayerIds = useMemo(() => {
      if (heatmap || fleetData.features.length === 0) return undefined;
      return cluster
        ? [CLUSTER_LAYER_ID, CLUSTER_UNCLUSTERED_LAYER_ID, CLUSTER_SELECTED_LAYER_ID]
        : [POINTS_LAYER_ID, POINTS_SELECTED_LAYER_ID];
    }, [heatmap, fleetData.features.length, cluster]);

    return (
      <div className={styles.mapCanvas} style={{ height }}>
        <MapGL
          ref={mapRef}
          mapStyle={styleUrl}
          initialViewState={MAP_DEFAULT_VIEW}
          minZoom={MAP_MIN_ZOOM}
          maxZoom={MAP_MAX_ZOOM}
          attributionControl={{ compact: true }}
          dragRotate={false}
          pitchWithRotate={false}
          interactiveLayerIds={interactiveLayerIds}
          onClick={onMapClick}
          onMouseMove={onMouseMove}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          onLoad={() => {
            attachStyleImageFallback(getMapInstance(mapRef.current));
            if (didInitialFit.current) return;
            const pts = trackedRef.current;
            if (pts.length === 0) return;
            didInitialFit.current = true;
            const map = mapRef.current;
            if (map) fitToVehicles(map, pts);
          }}
        >
          {heatmap && heatData.features.length > 0 ? (
            <Source id="fleet-heat" type="geojson" data={heatData}>
              <Layer
                id="fleet-heat-layer"
                type="heatmap"
                paint={{
                  'heatmap-weight': 1,
                  'heatmap-intensity': 1.1,
                  'heatmap-radius': 36,
                  'heatmap-opacity': 0.55,
                  'heatmap-color': [
                    'interpolate',
                    ['linear'],
                    ['heatmap-density'],
                    0,
                    'rgba(0,0,0,0)',
                    0.2,
                    'rgba(56,189,248,0.35)',
                    0.5,
                    'rgba(251,191,36,0.55)',
                    0.85,
                    'rgba(239,68,68,0.75)',
                  ],
                }}
              />
            </Source>
          ) : null}

          {jobRoute ? (
            <Source id="job-route" type="geojson" data={jobRoute}>
              <Layer
                id="job-route-line"
                type="line"
                paint={
                  jobOverlay?.geometry && jobOverlay.geometry.length >= 2
                    ? {
                        'line-color': '#C96645',
                        'line-width': 3,
                        'line-opacity': 0.85,
                      }
                    : {
                        'line-color': '#C96645',
                        'line-width': 3,
                        'line-opacity': 0.85,
                        'line-dasharray': [1.5, 1.2],
                      }
                }
              />
            </Source>
          ) : null}

          {jobStops.map((s, i) => (
            <Marker
              key={`job-stop-${i}`}
              longitude={s.lng}
              latitude={s.lat}
              anchor="center"
              style={{ zIndex: 3 }}
            >
              <span
                className={
                  (s.kind || '').toLowerCase() === 'pickup'
                    ? styles.jobMapPinPickup
                    : (s.kind || '').toLowerCase() === 'delivery'
                      ? styles.jobMapPinDelivery
                      : styles.jobMapPinOther
                }
                style={{ position: 'relative', transform: 'none' }}
                title={`${s.kind || 'stop'} #${(s.seq ?? i) + 1}`}
              >
                <span>
                  {(s.kind || '').toLowerCase() === 'pickup'
                    ? 'P'
                    : (s.kind || '').toLowerCase() === 'delivery'
                      ? 'D'
                      : String((s.seq ?? i) + 1)}
                </span>
              </span>
            </Marker>
          ))}

          {!heatmap && fleetData.features.length > 0 && cluster ? (
            <Source
              id={FLEET_CLUSTERED_SOURCE_ID}
              type="geojson"
              data={fleetData}
              cluster
              clusterMaxZoom={14}
              clusterRadius={52}
            >
              <Layer
                id={CLUSTER_LAYER_ID}
                type="circle"
                filter={['has', 'point_count']}
                paint={{
                  'circle-color': [
                    'step',
                    ['get', 'point_count'],
                    '#4E6E82',
                    25,
                    '#B0812F',
                    100,
                    '#C96645',
                  ],
                  'circle-radius': [
                    'step',
                    ['get', 'point_count'],
                    16,
                    25,
                    22,
                    100,
                    28,
                  ],
                  'circle-stroke-width': 2,
                  'circle-stroke-color': '#FFFCF7',
                }}
              />
              <Layer
                id={CLUSTER_SELECTED_LAYER_ID}
                type="circle"
                filter={[
                  'all',
                  ['!', ['has', 'point_count']],
                  [
                    'any',
                    ['==', ['get', 'selected'], 1],
                    ['==', ['get', 'selected'], '1'],
                  ],
                ]}
                paint={SELECTED_RING_PAINT}
              />
              <Layer
                id={CLUSTER_UNCLUSTERED_LAYER_ID}
                type="circle"
                filter={['!', ['has', 'point_count']]}
                paint={VEHICLE_CIRCLE_PAINT}
              />
              <Layer
                id={CLUSTER_COUNT_LAYER_ID}
                type="symbol"
                filter={['has', 'point_count']}
                layout={{
                  'text-field': ['get', 'point_count_abbreviated'],
                  'text-size': 11,
                  'text-font': ['Noto Sans Bold'],
                  'text-allow-overlap': true,
                }}
                paint={{
                  'text-color': '#FFFCF7',
                }}
              />
            </Source>
          ) : null}

          {!heatmap && fleetData.features.length > 0 && !cluster ? (
            <Source id={FLEET_POINTS_SOURCE_ID} type="geojson" data={fleetData}>
              <Layer
                id={POINTS_SELECTED_LAYER_ID}
                type="circle"
                filter={[
                  'any',
                  ['==', ['get', 'selected'], 1],
                  ['==', ['get', 'selected'], '1'],
                ]}
                paint={SELECTED_RING_PAINT}
              />
              <Layer
                id={POINTS_LAYER_ID}
                type="circle"
                paint={VEHICLE_CIRCLE_PAINT}
              />
            </Source>
          ) : null}

          {selectedVehicle && showLabelOnSelected ? (
            <Marker
              longitude={selectedVehicle.lng!}
              latitude={selectedVehicle.lat!}
              anchor="top"
              style={{ zIndex: 5 }}
              offset={[0, 10]}
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                onVehicleSelect?.(selectedVehicle);
              }}
            >
              <button
                type="button"
                className={styles.vehicleMarker}
                style={{
                  position: 'relative',
                  left: 0,
                  top: 0,
                  transform: 'none',
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                }}
                title={selectedVehicle.plate}
              >
                {useDomPulse ? (
                  <span
                    aria-hidden
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: -16,
                      width: 22,
                      height: 22,
                      marginLeft: -11,
                      marginTop: -11,
                      borderRadius: '50%',
                      background: markerColor(selectedVehicle.status),
                      opacity: 0.25,
                      animation: 'om-ping 2.4s var(--ease) infinite',
                      pointerEvents: 'none',
                    }}
                  />
                ) : null}
                <span
                  style={{
                    display: 'block',
                    fontSize: '10px',
                    fontWeight: 600,
                    padding: '2px 6px',
                    borderRadius: 5,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    whiteSpace: 'nowrap',
                    fontVariantNumeric: 'tabular-nums',
                    boxShadow: 'var(--shadow)',
                  }}
                >
                  {selectedVehicle.plate}
                </span>
              </button>
            </Marker>
          ) : null}
        </MapGL>

        {children ? <div className={styles.mapUiOverlay}>{children}</div> : null}

        {jobOverlay?.etaLabel ? (
          <div className={styles.jobEtaChip} aria-live="polite">
            Next stop ETA · {jobOverlay.etaLabel}
          </div>
        ) : null}

        {depotEtaLabel ? (
          <div
            className={styles.jobEtaChip}
            style={jobOverlay?.etaLabel ? { bottom: 64 } : undefined}
            aria-live="polite"
          >
            {depotEtaLabel}
          </div>
        ) : null}

        {footer ? (
          <div
            style={{
              position: 'absolute',
              right: 8,
              bottom: 7,
              zIndex: 2,
              fontSize: '9.5px',
              color: 'var(--muted)',
              background: 'var(--glass)',
              padding: '2px 7px',
              borderRadius: 5,
              pointerEvents: 'none',
            }}
          >
            {footer}
          </div>
        ) : null}
      </div>
    );
  },
);

export const FleetMapCanvas = memo(FleetMapCanvasInner);

export function LivePulse({ label }: { label?: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        fontSize: '11.5px',
        fontWeight: 600,
        color: 'var(--text-2)',
      }}
    >
      <span style={{ position: 'relative', display: 'flex', width: 8, height: 8 }}>
        <span
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            background: 'var(--green)',
          }}
        />
        <span
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            background: 'var(--green)',
            animation: 'om-ping 2.4s var(--ease) infinite',
          }}
        />
      </span>
      {label}
    </span>
  );
}

export function DetailTitleRow({
  title,
  subtitle,
  badge,
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
}) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h1 className={styles.detailTitle}>{title}</h1>
        {badge}
      </div>
      {subtitle ? <div className={styles.detailSub}>{subtitle}</div> : null}
    </div>
  );
}

export function StatusBadgeFromMeta(meta: { label: string; color: string; bg: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        height: 22,
        padding: '0 9px',
        borderRadius: 6,
        fontSize: '11.5px',
        fontWeight: 600,
        color: meta.color,
        background: meta.bg,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: meta.color,
          flex: 'none',
        }}
      />
      {meta.label}
    </span>
  );
}

export function MetaBadge({ triple }: { triple: [string, string, string] }) {
  const [label, color, background] = triple;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        height: 22,
        padding: '0 9px',
        borderRadius: 6,
        fontSize: '11.5px',
        fontWeight: 600,
        color,
        background,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: color,
          flex: 'none',
        }}
      />
      {label}
    </span>
  );
}

export function SectionLink({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button type="button" className={styles.linkAction} onClick={onClick}>
      {children}
      <Icon name="arrow-right" size={14} />
    </button>
  );
}
