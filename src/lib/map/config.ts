/** OpenFreeMap + optional build-time override for MapLibre styles. */

export type MapStyleId = 'bright' | 'liberty' | 'positron' | 'dark' | 'fiord' | 'custom';

export interface MapStyleOption {
  id: MapStyleId;
  url: string;
  /** i18n key under map.styles.* */
  labelKey: string;
}

const OPENFREEMAP_BASE = 'https://tiles.openfreemap.org/styles';

/** Built-in OpenFreeMap styles (no API key). */
export const BUILTIN_MAP_STYLES: readonly MapStyleOption[] = [
  { id: 'bright', url: `${OPENFREEMAP_BASE}/bright`, labelKey: 'bright' },
  { id: 'liberty', url: `${OPENFREEMAP_BASE}/liberty`, labelKey: 'liberty' },
  { id: 'positron', url: `${OPENFREEMAP_BASE}/positron`, labelKey: 'positron' },
  { id: 'dark', url: `${OPENFREEMAP_BASE}/dark`, labelKey: 'dark' },
  { id: 'fiord', url: `${OPENFREEMAP_BASE}/fiord`, labelKey: 'fiord' },
] as const;

/** Build-time override (e.g. MapTiler). Empty → OpenFreeMap Bright default. */
export const MAP_STYLE_ENV_URL =
  (import.meta.env.VITE_MAP_STYLE_URL as string | undefined)?.trim() || '';

/** @deprecated Prefer resolveMapStyleUrl() / useMapStyle(). Kept for call-site compatibility. */
export const MAP_STYLE_URL = MAP_STYLE_ENV_URL || `${OPENFREEMAP_BASE}/bright`;

const STORAGE_KEY = 'ostoul_map_style';

type Listener = (id: MapStyleId) => void;
const listeners = new Set<Listener>();

function notify(id: MapStyleId) {
  for (const l of listeners) l(id);
}

export function subscribeMapStyle(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function listMapStyleOptions(): MapStyleOption[] {
  const opts = [...BUILTIN_MAP_STYLES];
  if (MAP_STYLE_ENV_URL) {
    const known = BUILTIN_MAP_STYLES.some((s) => s.url === MAP_STYLE_ENV_URL);
    if (!known) {
      opts.unshift({
        id: 'custom',
        url: MAP_STYLE_ENV_URL,
        labelKey: 'custom',
      });
    }
  }
  return opts;
}

function isMapStyleId(v: string): v is MapStyleId {
  return (
    v === 'bright' ||
    v === 'liberty' ||
    v === 'positron' ||
    v === 'dark' ||
    v === 'fiord' ||
    v === 'custom'
  );
}

function defaultMapStyleId(): MapStyleId {
  if (MAP_STYLE_ENV_URL) {
    const match = BUILTIN_MAP_STYLES.find((s) => s.url === MAP_STYLE_ENV_URL);
    if (match) return match.id;
    return 'custom';
  }
  return 'bright';
}

export function readStoredMapStyleId(): MapStyleId {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw && isMapStyleId(raw)) {
      if (raw === 'custom' && !MAP_STYLE_ENV_URL) return defaultMapStyleId();
      return raw;
    }
  } catch {
    /* ignore */
  }
  return defaultMapStyleId();
}

export function setStoredMapStyleId(id: MapStyleId) {
  const opts = listMapStyleOptions();
  const next = opts.some((o) => o.id === id) ? id : defaultMapStyleId();
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* ignore */
  }
  notify(next);
}

export function resolveMapStyleUrl(id: MapStyleId = readStoredMapStyleId()): string {
  const opt = listMapStyleOptions().find((o) => o.id === id);
  return opt?.url || MAP_STYLE_URL;
}

/** Morocco-centered initial view for Ostoul fleets. */
export const MAP_DEFAULT_VIEW = {
  longitude: -6.8,
  latitude: 32.5,
  zoom: 5.6,
} as const;

export const MAP_MIN_ZOOM = 3;
/** Allow street-level detail when zooming into a vehicle. */
export const MAP_MAX_ZOOM = 20;

export const MAP_STREET_ZOOM = 16;
export const MAP_FOLLOW_ZOOM = 15;
