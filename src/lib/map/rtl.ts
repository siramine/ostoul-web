import maplibregl from 'maplibre-gl';

let started = false;

/**
 * Register MapLibre RTL shaping so Arabic/Hebrew labels render correctly.
 * Plugin is served from /mapbox-gl-rtl-text.js (copied from node_modules at build/dev start)
 * so CSP can stay script-src 'self' + 'wasm-unsafe-eval' without unpkg.
 */
export function ensureMapRtlTextPlugin(): void {
  if (started) return;
  started = true;
  try {
    // Lazy-load when RTL glyphs are first needed (Morocco basemap labels).
    void maplibregl.setRTLTextPlugin('/mapbox-gl-rtl-text.js', true);
  } catch {
    // Already registered (HMR / multiple map mounts).
  }
}
