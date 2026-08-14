import {
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import Map, {
  Layer,
  Marker,
  Source,
  type MapLayerMouseEvent,
  type MapRef,
} from 'react-map-gl/maplibre';
import { LngLatBounds } from 'maplibre-gl';
import type { Feature, FeatureCollection, LineString, Polygon, Position } from 'geojson';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  MAP_DEFAULT_VIEW,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  MAP_STREET_ZOOM,
} from '../lib/map/config';
import { useMapStyle } from '../lib/map/useMapStyle';
import { ensureMapRtlTextPlugin } from '../lib/map/rtl';
import { attachStyleImageFallback } from '../lib/map/styleImageFallback';
import styles from './views.module.css';

export interface LocationMapPoint {
  id: string;
  lat: number;
  lng: number;
}

export interface LocationMapZone {
  id: string;
  lat: number;
  lng: number;
  shape: 'circle' | 'polygon';
  active?: boolean;
  /** Circle radius in meters. */
  radiusM?: number;
  ring?: { lat: number; lng: number }[];
}

export type LocationMapDrawMode = 'polygon' | 'circle' | 'point' | null;

export interface LocationMapDraft {
  shape: 'polygon' | 'circle' | 'point';
  points: { lat: number; lng: number }[];
  /** Circle radius in meters when shape is circle and center is set. */
  radiusM?: number;
}

export interface LocationMapProps {
  height?: number | string;
  className?: string;
  points?: LocationMapPoint[];
  zones?: LocationMapZone[];
  /** Optional road polyline as [lng, lat] (GeoJSON order). */
  route?: [number, number][];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Custom marker renderer for points. */
  renderPoint?: (point: LocationMapPoint, selected: boolean) => ReactNode;
  children?: ReactNode;
  fitPadding?: number;
  drawMode?: LocationMapDrawMode;
  draft?: LocationMapDraft | null;
  onDrawClick?: (lat: number, lng: number) => void;
}

function circleRing(
  lng: number,
  lat: number,
  radiusM: number,
  steps = 64,
): Position[] {
  const coords: Position[] = [];
  const earth = 6371000;
  const latRad = (lat * Math.PI) / 180;
  for (let i = 0; i <= steps; i++) {
    const bearing = (i / steps) * 2 * Math.PI;
    const dLat = (radiusM / earth) * Math.cos(bearing);
    const dLng = (radiusM / (earth * Math.cos(latRad))) * Math.sin(bearing);
    coords.push([
      lng + (dLng * 180) / Math.PI,
      lat + (dLat * 180) / Math.PI,
    ]);
  }
  return coords;
}

function squareRing(lng: number, lat: number, halfM = 450): Position[] {
  const earth = 6371000;
  const latRad = (lat * Math.PI) / 180;
  const dLat = ((halfM / earth) * 180) / Math.PI;
  const dLng = ((halfM / (earth * Math.cos(latRad))) * 180) / Math.PI;
  return [
    [lng - dLng, lat - dLat],
    [lng + dLng, lat - dLat],
    [lng + dLng, lat + dLat],
    [lng - dLng, lat + dLat],
    [lng - dLng, lat - dLat],
  ];
}

function haversineM(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function zoneToFeature(z: LocationMapZone): Feature<Polygon> {
  let coordinates: Position[][];
  if (z.shape === 'circle') {
    coordinates = [circleRing(z.lng, z.lat, z.radiusM && z.radiusM > 0 ? z.radiusM : 800)];
  } else if (z.ring && z.ring.length >= 3) {
    const ring = z.ring.map((p) => [p.lng, p.lat] as Position);
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) ring.push([...first]);
    coordinates = [ring];
  } else {
    coordinates = [squareRing(z.lng, z.lat)];
  }
  return {
    type: 'Feature',
    properties: {
      id: z.id,
      active: z.active !== false,
      selected: false,
    },
    geometry: { type: 'Polygon', coordinates },
  };
}

function draftToFeature(draft: LocationMapDraft): Feature<Polygon> | null {
  if (draft.shape === 'point') return null;
  const pts = draft.points ?? [];
  if (draft.shape === 'circle') {
    const center = pts[0];
    if (!center) return null;
    const radius =
      draft.radiusM && draft.radiusM > 0
        ? draft.radiusM
        : pts[1]
          ? haversineM(center, pts[1])
          : 0;
    if (radius <= 0) return null;
    return {
      type: 'Feature',
      properties: { id: '__draft__', active: true, selected: true },
      geometry: {
        type: 'Polygon',
        coordinates: [circleRing(center.lng, center.lat, radius)],
      },
    };
  }
  if (pts.length < 3) return null;
  const ring = pts.map((p) => [p.lng, p.lat] as Position);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) ring.push([...first]);
  return {
    type: 'Feature',
    properties: { id: '__draft__', active: true, selected: true },
    geometry: { type: 'Polygon', coordinates: [ring] },
  };
}

function fitMap(
  map: MapRef,
  points: LocationMapPoint[],
  zones: LocationMapZone[],
  padding: number,
  route?: [number, number][],
) {
  const bounds = new LngLatBounds();
  let n = 0;
  for (const p of points) {
    if (Number.isFinite(p.lat) && Number.isFinite(p.lng)) {
      bounds.extend([p.lng, p.lat]);
      n++;
    }
  }
  for (const z of zones) {
    if (Number.isFinite(z.lat) && Number.isFinite(z.lng)) {
      bounds.extend([z.lng, z.lat]);
      n++;
    }
  }
  for (const c of route ?? []) {
    if (Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1])) {
      bounds.extend([c[0], c[1]]);
      n++;
    }
  }
  const instance = map.getMap?.() ?? map;
  if (n === 0) {
    instance.flyTo({
      center: [MAP_DEFAULT_VIEW.longitude, MAP_DEFAULT_VIEW.latitude],
      zoom: MAP_DEFAULT_VIEW.zoom,
      duration: 500,
    });
    return;
  }
  if (n === 1) {
    const c = bounds.getCenter();
    instance.flyTo({
      center: [c.lng, c.lat],
      zoom: MAP_STREET_ZOOM - 1,
      duration: 500,
    });
    return;
  }
  instance.fitBounds(bounds, { padding, maxZoom: 13, duration: 600 });
}

export function LocationMap({
  height = '100%',
  className,
  points = [],
  zones = [],
  route,
  selectedId,
  onSelect,
  renderPoint,
  children,
  fitPadding = 48,
  drawMode = null,
  draft = null,
  onDrawClick,
}: LocationMapProps) {
  ensureMapRtlTextPlugin();
  const { styleUrl } = useMapStyle();
  const mapRef = useRef<MapRef>(null);
  const didFit = useRef(false);

  const zoneData = useMemo<FeatureCollection<Polygon>>(() => {
    const features = zones.map((z) => {
      const f = zoneToFeature(z);
      f.properties = {
        ...f.properties,
        selected: z.id === selectedId,
      };
      return f;
    });
    if (draft) {
      const df = draftToFeature(draft);
      if (df) features.push(df);
    }
    return { type: 'FeatureCollection', features };
  }, [zones, selectedId, draft]);

  const routeData = useMemo<FeatureCollection<LineString> | null>(() => {
    if (!route || route.length < 2) return null;
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: route },
        },
      ],
    };
  }, [route]);

  const fitKey = useMemo(
    () =>
      [
        ...(points ?? []).map((p) => `${p.id}:${p.lat},${p.lng}`),
        ...(zones ?? []).map((z) => `${z.id}:${z.lat},${z.lng}`),
        route && route.length >= 2 ? `r:${route.length}:${route[0]?.join(',')}` : '',
      ].join('|'),
    [points, zones, route],
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId || drawMode) return;
    const point = points.find((p) => p.id === selectedId);
    const zone = zones.find((z) => z.id === selectedId);
    const target = point ?? zone;
    if (!target) return;
    const instance = map.getMap?.() ?? map;
    instance.easeTo({
      center: [target.lng, target.lat],
      zoom: Math.max(instance.getZoom(), 12),
      duration: 450,
    });
  }, [selectedId, drawMode, fitKey, points, zones]);

  useEffect(() => {
    if (!didFit.current) return;
    const map = mapRef.current;
    if (!map || drawMode) return;
    fitMap(map, points, zones, fitPadding, route);
  }, [fitKey, drawMode, fitPadding, points, zones, route]);

  const onMapClick = (e: MapLayerMouseEvent) => {
    if (drawMode && onDrawClick) {
      onDrawClick(e.lngLat.lat, e.lngLat.lng);
      return;
    }
    const id = e.features?.[0]?.properties?.id;
    if (typeof id === 'string' && id !== '__draft__') onSelect?.(id);
  };

  return (
    <div
      className={[styles.mapCanvas, className].filter(Boolean).join(' ')}
      style={{ height }}
    >
      <Map
        ref={mapRef}
        mapStyle={styleUrl}
        initialViewState={MAP_DEFAULT_VIEW}
        minZoom={MAP_MIN_ZOOM}
        maxZoom={MAP_MAX_ZOOM}
        attributionControl={{ compact: true }}
        dragRotate={false}
        pitchWithRotate={false}
        interactiveLayerIds={
          drawMode ? undefined : zones.length ? ['location-zone-fill'] : undefined
        }
        onClick={onMapClick}
        cursor={drawMode ? 'crosshair' : zones.length ? 'pointer' : undefined}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        onLoad={() => {
          attachStyleImageFallback(mapRef.current?.getMap?.() ?? null);
          if (didFit.current) return;
          didFit.current = true;
          const map = mapRef.current;
          if (map) fitMap(map, points, zones, fitPadding, route);
        }}
      >
        {routeData ? (
          <Source id="location-route" type="geojson" data={routeData}>
            <Layer
              id="location-route-line"
              type="line"
              paint={{
                'line-color': '#C96645',
                'line-width': 3,
                'line-opacity': 0.85,
              }}
            />
          </Source>
        ) : null}
        {zoneData.features.length > 0 ? (
          <Source id="location-zones" type="geojson" data={zoneData}>
            <Layer
              id="location-zone-fill"
              type="fill"
              paint={{
                'fill-color': [
                  'case',
                  ['==', ['get', 'id'], '__draft__'],
                  '#f59e0b',
                  ['get', 'selected'],
                  '#2563eb',
                  ['get', 'active'],
                  '#0d9488',
                  '#94a3b8',
                ],
                'fill-opacity': [
                  'case',
                  ['==', ['get', 'id'], '__draft__'],
                  0.32,
                  ['get', 'selected'],
                  0.28,
                  ['get', 'active'],
                  0.18,
                  0.1,
                ],
              }}
            />
            <Layer
              id="location-zone-line"
              type="line"
              paint={{
                'line-color': [
                  'case',
                  ['==', ['get', 'id'], '__draft__'],
                  '#d97706',
                  ['get', 'selected'],
                  '#1d4ed8',
                  ['get', 'active'],
                  '#0f766e',
                  '#64748b',
                ],
                'line-width': [
                  'case',
                  ['==', ['get', 'id'], '__draft__'],
                  2.5,
                  ['get', 'selected'],
                  2.5,
                  1.5,
                ],
              }}
            />
          </Source>
        ) : null}

        {(draft?.points ?? []).map((p, i) => (
          <Marker
            key={`draft-${i}`}
            longitude={p.lng}
            latitude={p.lat}
            anchor="center"
            style={{ zIndex: 5 }}
          >
            <span
              className={styles.sitesMapMarker}
              style={{
                position: 'relative',
                left: 0,
                top: 0,
                transform: 'none',
                background: '#f59e0b',
                borderColor: '#b45309',
                width: 10,
                height: 10,
              }}
              title={`Point ${i + 1}`}
            />
          </Marker>
        ))}

        {points.map((p) => {
          const selected = p.id === selectedId;
          return (
            <Marker
              key={p.id}
              longitude={p.lng}
              latitude={p.lat}
              anchor="center"
              style={{ zIndex: selected ? 4 : 2 }}
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                onSelect?.(p.id);
              }}
            >
              {renderPoint ? (
                renderPoint(p, selected)
              ) : (
                <button
                  type="button"
                  className={[
                    styles.sitesMapMarker,
                    selected ? styles.sitesMapMarkerActive : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{ position: 'relative', left: 0, top: 0, transform: 'none' }}
                  title={p.id}
                />
              )}
            </Marker>
          );
        })}
      </Map>
      {children ? <div className={styles.mapUiOverlay}>{children}</div> : null}
    </div>
  );
}

/** Distance in meters between two lat/lng points (exported for circle draft UX). */
export function mapHaversineM(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  return haversineM(a, b);
}
