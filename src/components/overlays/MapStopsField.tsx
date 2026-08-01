import { useMemo, useState } from 'react';
import { LocationMap, type LocationMapPoint } from '../../views/LocationMap';
import styles from './overlays.module.css';

export interface MapStopPoint {
  lat: number;
  lng: number;
}

export interface MapStopsValue {
  pickup?: MapStopPoint;
  delivery?: MapStopPoint;
}

export function parseMapStopsValue(raw: string): MapStopsValue {
  if (!raw.trim()) return {};
  try {
    const v = JSON.parse(raw) as MapStopsValue;
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

export function serializeMapStopsValue(v: MapStopsValue): string {
  return JSON.stringify(v);
}

export function mapStopsComplete(v: MapStopsValue): boolean {
  return Boolean(
    v.pickup &&
      Number.isFinite(v.pickup.lat) &&
      Number.isFinite(v.pickup.lng) &&
      v.delivery &&
      Number.isFinite(v.delivery.lat) &&
      Number.isFinite(v.delivery.lng),
  );
}

type PlaceTarget = 'pickup' | 'delivery';

export function MapStopsField({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  onChange: (next: string) => void;
}) {
  const parsed = useMemo(() => parseMapStopsValue(value), [value]);
  const [target, setTarget] = useState<PlaceTarget>(
    parsed.pickup ? 'delivery' : 'pickup',
  );

  const points: LocationMapPoint[] = useMemo(() => {
    const out: LocationMapPoint[] = [];
    if (parsed.pickup) {
      out.push({ id: 'pickup', lat: parsed.pickup.lat, lng: parsed.pickup.lng });
    }
    if (parsed.delivery) {
      out.push({
        id: 'delivery',
        lat: parsed.delivery.lat,
        lng: parsed.delivery.lng,
      });
    }
    return out;
  }, [parsed]);

  const onDrawClick = (lat: number, lng: number) => {
    if (disabled) return;
    const next: MapStopsValue = {
      ...parsed,
      [target]: { lat, lng },
    };
    onChange(serializeMapStopsValue(next));
    if (target === 'pickup' && !parsed.delivery) {
      setTarget('delivery');
    }
  };

  const fmt = (p?: MapStopPoint) =>
    p ? `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}` : 'Not set — click the map';

  return (
    <div className={styles.mapStopsField}>
      <div className={styles.mapStopsToolbar} role="group" aria-label="Stop to place">
        <button
          type="button"
          className={
            target === 'pickup'
              ? styles.mapStopsChipActive
              : styles.mapStopsChip
          }
          disabled={disabled}
          onClick={() => setTarget('pickup')}
        >
          Pickup {parsed.pickup ? '✓' : ''}
        </button>
        <button
          type="button"
          className={
            target === 'delivery'
              ? styles.mapStopsChipActive
              : styles.mapStopsChip
          }
          disabled={disabled}
          onClick={() => setTarget('delivery')}
        >
          Delivery {parsed.delivery ? '✓' : ''}
        </button>
      </div>
      <p className={styles.mapStopsHint}>
        Click the map to place the{' '}
        <strong>{target === 'pickup' ? 'pickup' : 'delivery'}</strong> stop.
      </p>
      <div className={styles.mapStopsCanvas}>
        <LocationMap
          height="100%"
          points={points}
          drawMode="point"
          onDrawClick={onDrawClick}
          fitPadding={56}
          renderPoint={(point) => (
            <div
              className={
                point.id === 'pickup'
                  ? styles.mapPinPickup
                  : styles.mapPinDelivery
              }
              title={point.id}
            >
              <span>{point.id === 'pickup' ? 'P' : 'D'}</span>
            </div>
          )}
        />
      </div>
      <div className={styles.mapStopsMeta}>
        <div>
          <span className={styles.mapStopsMetaLabel}>Pickup</span>
          <span>{fmt(parsed.pickup)}</span>
        </div>
        <div>
          <span className={styles.mapStopsMetaLabel}>Delivery</span>
          <span>{fmt(parsed.delivery)}</span>
        </div>
      </div>
    </div>
  );
}
