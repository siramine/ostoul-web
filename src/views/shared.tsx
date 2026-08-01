import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import Map, {
  Layer,
  Marker,
  Source,
  type MapRef,
} from 'react-map-gl/maplibre';
import { LngLatBounds } from 'maplibre-gl';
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
  MAP_STYLE_URL,
} from '../lib/map/config';
import { ensureMapRtlTextPlugin } from '../lib/map/rtl';
import { statusMeta } from '../lib/meta';
import styles from './views.module.css';

export interface FleetMapJobOverlay {
  stops: Array<{ lat: number; lng: number; kind?: string; seq?: number }>;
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
  jobOverlay?: FleetMapJobOverlay | null;
}

export interface FleetMapHandle {
  fit: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  /** Zoom into the selected (or first) vehicle at street level. */
  streetView: () => void;
}

function markerColor(st: VehicleStatus): string {
  return statusMeta(st).color;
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

export const FleetMapCanvas = forwardRef<FleetMapHandle, FleetMapCanvasProps>(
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
      jobOverlay = null,
    },
    ref,
  ) {
    ensureMapRtlTextPlugin();
    const mapRef = useRef<MapRef>(null);
    const didInitialFit = useRef(false);

    const tracked = useMemo(() => positioned(vehicles), [vehicles]);

    const jobRoute = useMemo<FeatureCollection<LineString> | null>(() => {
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

    return (
      <div className={styles.mapCanvas} style={{ height }}>
        <Map
          ref={mapRef}
          mapStyle={MAP_STYLE_URL}
          initialViewState={MAP_DEFAULT_VIEW}
          minZoom={MAP_MIN_ZOOM}
          maxZoom={MAP_MAX_ZOOM}
          attributionControl={{ compact: true }}
          dragRotate={false}
          pitchWithRotate={false}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          onLoad={() => {
            if (didInitialFit.current) return;
            didInitialFit.current = true;
            const map = mapRef.current;
            if (map && tracked.length > 0) fitToVehicles(map, tracked);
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
                paint={{
                  'line-color': '#C96645',
                  'line-width': 3,
                  'line-opacity': 0.85,
                  'line-dasharray': [1.5, 1.2],
                }}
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

          {tracked.map((v) => {
            const color = markerColor(v.status);
            const selected = selectedId === v.id;
            const pulse = v.status === 'moving' || v.status === 'critical';
            return (
              <Marker
                key={v.id}
                longitude={v.lng!}
                latitude={v.lat!}
                anchor="center"
                style={{ zIndex: selected ? 4 : 2 }}
                onClick={(e) => {
                  e.originalEvent.stopPropagation();
                  onVehicleSelect?.(v);
                }}
              >
                <button
                  type="button"
                  className={styles.vehicleMarker}
                  style={{ position: 'relative', left: 0, top: 0, transform: 'none' }}
                  title={v.plate}
                >
                  {selected ? (
                    <span
                      aria-hidden
                      style={{
                        position: 'absolute',
                        inset: -10,
                        borderRadius: '50%',
                        border: '2px solid var(--accent)',
                        opacity: 0.45,
                      }}
                    />
                  ) : null}
                  {pulse ? (
                    <span
                      aria-hidden
                      style={{
                        position: 'absolute',
                        inset: -6,
                        borderRadius: '50%',
                        background: color,
                        opacity: 0.25,
                        animation: 'om-ping 2.4s var(--ease) infinite',
                      }}
                    />
                  ) : null}
                  <span
                    style={{
                      display: 'block',
                      width: 11,
                      height: 11,
                      borderRadius: '50%',
                      background: color,
                      boxShadow:
                        '0 0 0 2px var(--surface), 0 1px 3px rgba(0,0,0,.25)',
                    }}
                  />
                  {selected && showLabelOnSelected ? (
                    <span
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: '100%',
                        transform: 'translate(-50%, 6px)',
                        fontSize: '10px',
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: 5,
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        whiteSpace: 'nowrap',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {v.plate}
                    </span>
                  ) : null}
                </button>
              </Marker>
            );
          })}
        </Map>

        {children ? <div className={styles.mapUiOverlay}>{children}</div> : null}

        {jobOverlay?.etaLabel ? (
          <div className={styles.jobEtaChip} aria-live="polite">
            Next stop ETA · {jobOverlay.etaLabel}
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
