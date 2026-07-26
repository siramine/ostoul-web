import maplibregl from 'maplibre-gl';

const RTL_PLUGIN_URL =
  'https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js';

let started = false;

/** Register MapLibre RTL shaping so Arabic/Hebrew labels render correctly. */
export function ensureMapRtlTextPlugin(): void {
  if (started) return;
  started = true;
  try {
    // Lazy-load when RTL glyphs are first needed (Morocco basemap labels).
    void maplibregl.setRTLTextPlugin(RTL_PLUGIN_URL, true);
  } catch {
    // Already registered (HMR / multiple map mounts).
  }
}
