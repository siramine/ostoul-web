/** Default style: OpenFreeMap Bright (street map, no API key). Override for production. */
export const MAP_STYLE_URL =
  (import.meta.env.VITE_MAP_STYLE_URL as string | undefined)?.trim() ||
  'https://tiles.openfreemap.org/styles/bright';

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
