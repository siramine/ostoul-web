import { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import Map, {
  Layer,
  Marker,
  Source,
  type MapRef,
} from 'react-map-gl/maplibre';
import { LngLatBounds } from 'maplibre-gl';
import type { Feature, FeatureCollection, LineString } from 'geojson';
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
import { Icon, type IconName } from '../lib/icons';
import styles from './views.module.css';

export interface TripRoutePoint {
  lat: number;
  lng: number;
}

export interface TripRouteEventMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  color: string;
  type?: string;
}

export interface TripRouteMapProps {
  points: TripRoutePoint[];
  /** Playback progress 0–100. */
  playProgress: number;
  /** Alert / geofence pins along the route. */
  eventMarkers?: TripRouteEventMarker[];
  /** Shared id with timeline — flashes matching marker. */
  activeEventId?: string | null;
  /** Bumps to re-trigger flash animation on the same id. */
  flashKey?: number;
  startEventId?: string | null;
  endEventId?: string | null;
  onEventMarkerClick?: (eventId: string) => void;
  height?: number | string;
}

const ACCENT = '#C96645';
const ROUTE_MUTED = '#94a3b8';

function getMapInstance(mapRef: MapRef | null) {
  return mapRef?.getMap?.() ?? null;
}

function interpolate(
  points: TripRoutePoint[],
  playProgress: number,
): { traversed: TripRoutePoint[]; car: TripRoutePoint | null } {
  const n = points.length;
  if (n === 0) return { traversed: [], car: null };
  if (n === 1) return { traversed: [points[0]!], car: points[0]! };

  const f = (Math.min(100, Math.max(0, playProgress)) / 100) * (n - 1);
  const i = Math.min(n - 2, Math.floor(f));
  const fr = f - i;
  const a = points[i]!;
  const b = points[i + 1]!;
  const car = {
    lat: a.lat + (b.lat - a.lat) * fr,
    lng: a.lng + (b.lng - a.lng) * fr,
  };
  return {
    traversed: [...points.slice(0, i + 1), car],
    car,
  };
}

function toLineFeature(points: TripRoutePoint[]): Feature<LineString> | null {
  if (points.length < 2) return null;
  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: points.map((p) => [p.lng, p.lat]),
    },
  };
}

function fitToRoute(map: MapRef, points: TripRoutePoint[]) {
  const instance = getMapInstance(map) ?? map;
  const valid = points.filter(
    (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng),
  );
  if (valid.length === 0) {
    instance.flyTo({
      center: [MAP_DEFAULT_VIEW.longitude, MAP_DEFAULT_VIEW.latitude],
      zoom: MAP_DEFAULT_VIEW.zoom,
      duration: 500,
    });
    return;
  }
  if (valid.length === 1) {
    instance.flyTo({
      center: [valid[0]!.lng, valid[0]!.lat],
      zoom: MAP_STREET_ZOOM - 1,
      duration: 500,
    });
    return;
  }
  const bounds = new LngLatBounds();
  for (const p of valid) bounds.extend([p.lng, p.lat]);
  instance.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 600 });
}

function MapToolBtn({
  icon,
  title,
  onClick,
}: {
  icon: IconName;
  title: string;
  onClick?: () => void;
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
        background: 'var(--surface)',
        color: 'var(--text-2)',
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

function EndpointMarker({
  label,
  color,
  flashing,
}: {
  label: string;
  color: string;
  flashing?: boolean;
}) {
  return (
    <span
      className={flashing ? styles.mapMarkerFlash : undefined}
      style={{
        width: 20,
        height: 20,
        borderRadius: '50%',
        background: color,
        color: '#fff',
        display: 'grid',
        placeItems: 'center',
        fontSize: 9,
        fontWeight: 700,
        boxShadow: '0 0 0 2px var(--surface), 0 1px 3px rgba(0,0,0,.3)',
      }}
    >
      {label}
    </span>
  );
}

function EventMarker({
  label,
  color,
  flashing,
  onClick,
}: {
  label: string;
  color: string;
  flashing?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className={flashing ? styles.mapMarkerFlash : undefined}
      style={{
        width: 14,
        height: 14,
        borderRadius: '50%',
        background: color,
        border: 'none',
        padding: 0,
        boxShadow: '0 0 0 2px var(--surface), 0 1px 4px rgba(0,0,0,.35)',
        display: 'block',
        cursor: onClick ? 'pointer' : 'default',
      }}
    />
  );
}

export function TripRouteMap({
  points,
  playProgress,
  eventMarkers = [],
  activeEventId = null,
  flashKey = 0,
  startEventId = null,
  endEventId = null,
  onEventMarkerClick,
  height = '100%',
}: TripRouteMapProps) {
  const { t } = useTranslation();
  ensureMapRtlTextPlugin();
  const { styleUrl } = useMapStyle();
  const mapRef = useRef<MapRef>(null);
  const fitKeyRef = useRef('');

  const { traversed, car } = useMemo(
    () => interpolate(points, playProgress),
    [points, playProgress],
  );

  const fullLine = useMemo(() => toLineFeature(points), [points]);
  const traveledLine = useMemo(() => toLineFeature(traversed), [traversed]);

  const fullCollection = useMemo<FeatureCollection<LineString>>(
    () => ({
      type: 'FeatureCollection',
      features: fullLine ? [fullLine] : [],
    }),
    [fullLine],
  );

  const traveledCollection = useMemo<FeatureCollection<LineString>>(
    () => ({
      type: 'FeatureCollection',
      features: traveledLine ? [traveledLine] : [],
    }),
    [traveledLine],
  );

  const start = points[0];
  const end = points.length >= 2 ? points[points.length - 1] : undefined;

  const routeKey = useMemo(
    () =>
      points.length >= 2
        ? `${points[0]!.lat},${points[0]!.lng}-${points[points.length - 1]!.lat},${points[points.length - 1]!.lng}-${points.length}`
        : '',
    [points],
  );

  useEffect(() => {
    if (!routeKey || routeKey === fitKeyRef.current) return;
    const map = mapRef.current;
    if (!map) return;
    fitKeyRef.current = routeKey;
    fitToRoute(map, points);
  }, [routeKey, points]);

  useEffect(() => {
    if (!activeEventId || flashKey < 1) return;
    const map = mapRef.current;
    if (!map) return;
    let target: TripRoutePoint | null = null;
    if (activeEventId === startEventId && start) target = start;
    else if (activeEventId === endEventId && end) target = end;
    else {
      const m = eventMarkers.find((x) => x.id === activeEventId);
      if (m) target = { lat: m.lat, lng: m.lng };
    }
    if (!target) return;
    const instance = getMapInstance(map);
    instance?.easeTo({
      center: [target.lng, target.lat],
      duration: 450,
      padding: { top: 60, bottom: 60, left: 60, right: 60 },
    });
  }, [
    activeEventId,
    flashKey,
    startEventId,
    endEventId,
    start,
    end,
    eventMarkers,
  ]);

  const flashStart = Boolean(activeEventId && activeEventId === startEventId);
  const flashEnd = Boolean(activeEventId && activeEventId === endEventId);

  return (
    <div className={styles.mapCanvas} style={{ height, position: 'relative' }}>
      <Map
        ref={mapRef}
        mapStyle={styleUrl}
        initialViewState={MAP_DEFAULT_VIEW}
        minZoom={MAP_MIN_ZOOM}
        maxZoom={MAP_MAX_ZOOM}
        attributionControl={{ compact: true }}
        dragRotate={false}
        pitchWithRotate={false}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        onLoad={() => {
          attachStyleImageFallback(mapRef.current?.getMap?.() ?? null);
          const map = mapRef.current;
          if (!map || points.length < 2) return;
          if (fitKeyRef.current === routeKey) return;
          fitKeyRef.current = routeKey;
          fitToRoute(map, points);
        }}
      >
        {fullCollection.features.length > 0 ? (
          <Source id="trip-route-full" type="geojson" data={fullCollection}>
            <Layer
              id="trip-route-full-line"
              type="line"
              paint={{
                'line-color': ROUTE_MUTED,
                'line-width': 3,
                'line-opacity': 0.7,
                'line-dasharray': [1.5, 1.5],
              }}
              layout={{
                'line-join': 'round',
                'line-cap': 'round',
              }}
            />
          </Source>
        ) : null}

        {traveledCollection.features.length > 0 ? (
          <Source id="trip-route-traveled" type="geojson" data={traveledCollection}>
            <Layer
              id="trip-route-traveled-line"
              type="line"
              paint={{
                'line-color': ACCENT,
                'line-width': 4,
                'line-opacity': 0.95,
              }}
              layout={{
                'line-join': 'round',
                'line-cap': 'round',
              }}
            />
          </Source>
        ) : null}

        {start ? (
          <Marker longitude={start.lng} latitude={start.lat} anchor="center">
            {startEventId && onEventMarkerClick ? (
              <button
                type="button"
                title={t('trips.mapStarted')}
                aria-label={t('trips.mapStarted')}
                onClick={(e) => {
                  e.stopPropagation();
                  onEventMarkerClick(startEventId);
                }}
                style={{
                  border: 'none',
                  padding: 0,
                  background: 'transparent',
                  cursor: 'pointer',
                  display: 'block',
                }}
              >
                <EndpointMarker
                  key={flashStart ? `s-${flashKey}` : 's'}
                  label="S"
                  color="var(--green)"
                  flashing={flashStart}
                />
              </button>
            ) : (
              <EndpointMarker
                key={flashStart ? `s-${flashKey}` : 's'}
                label="S"
                color="var(--green)"
                flashing={flashStart}
              />
            )}
          </Marker>
        ) : null}

        {end ? (
          <Marker longitude={end.lng} latitude={end.lat} anchor="center">
            {endEventId && onEventMarkerClick ? (
              <button
                type="button"
                title={t('trips.mapEnded')}
                aria-label={t('trips.mapEnded')}
                onClick={(e) => {
                  e.stopPropagation();
                  onEventMarkerClick(endEventId);
                }}
                style={{
                  border: 'none',
                  padding: 0,
                  background: 'transparent',
                  cursor: 'pointer',
                  display: 'block',
                }}
              >
                <EndpointMarker
                  key={flashEnd ? `e-${flashKey}` : 'e'}
                  label="E"
                  color="var(--red)"
                  flashing={flashEnd}
                />
              </button>
            ) : (
              <EndpointMarker
                key={flashEnd ? `e-${flashKey}` : 'e'}
                label="E"
                color="var(--red)"
                flashing={flashEnd}
              />
            )}
          </Marker>
        ) : null}

        {eventMarkers.map((m) => {
          const flashing = activeEventId === m.id;
          return (
            <Marker
              key={m.id}
              longitude={m.lng}
              latitude={m.lat}
              anchor="center"
            >
              <EventMarker
                key={flashing ? `${m.id}-${flashKey}` : m.id}
                label={m.label}
                color={m.color}
                flashing={flashing}
                onClick={
                  onEventMarkerClick ? () => onEventMarkerClick(m.id) : undefined
                }
              />
            </Marker>
          );
        })}

        {car ? (
          <Marker longitude={car.lng} latitude={car.lat} anchor="center">
            <span
              aria-hidden
              style={{
                width: 15,
                height: 15,
                borderRadius: '50%',
                background: ACCENT,
                boxShadow:
                  '0 0 0 3px var(--surface),0 0 0 5px rgba(201,102,69,.35),0 2px 6px rgba(0,0,0,.4)',
              }}
            />
          </Marker>
        ) : null}
      </Map>

      {points.length < 2 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            color: 'var(--muted)',
            fontSize: 12,
            pointerEvents: 'none',
            background: 'rgba(0,0,0,0.04)',
            zIndex: 2,
          }}
        >
          No GPS breadcrumbs for this trip
        </div>
      ) : (
        <div
          style={{
            position: 'absolute',
            right: 12,
            top: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            zIndex: 2,
          }}
        >
          <MapToolBtn
            title={t('trips.fitRoute')}
            icon="crosshair"
            onClick={() => {
              const map = mapRef.current;
              if (map) fitToRoute(map, points);
            }}
          />
          <MapToolBtn
            title={t('trips.zoomIn')}
            icon="plus"
            onClick={() => getMapInstance(mapRef.current)?.zoomIn({ duration: 250 })}
          />
          <MapToolBtn
            title={t('trips.zoomOut')}
            icon="minus"
            onClick={() => getMapInstance(mapRef.current)?.zoomOut({ duration: 250 })}
          />
        </div>
      )}
    </div>
  );
}
