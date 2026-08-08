import type { Map as MaplibreMap } from 'maplibre-gl';

const FALLBACK_IDS = new Set([
  'circle-11',
  'circle_11',
  'circle_11_black',
  'circle-11-black',
  'dot-11',
]);

/** Provide tiny circle sprites when a style references icons missing from its sprite sheet. */
export function attachStyleImageFallback(map: MaplibreMap | null | undefined): void {
  if (!map) return;
  map.on('styleimagemissing', (e) => {
    const id = e?.id;
    if (!id || map.hasImage(id)) return;
    if (!FALLBACK_IDS.has(id) && !/circle/i.test(id)) return;
    const size = 22;
    const data = new Uint8Array(size * size * 4);
    const cx = (size - 1) / 2;
    const r = 4.5;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - cx;
        const dy = y - cx;
        const d = Math.sqrt(dx * dx + dy * dy);
        const i = (y * size + x) * 4;
        if (d <= r) {
          data[i] = 30;
          data[i + 1] = 30;
          data[i + 2] = 30;
          data[i + 3] = d > r - 1 ? 180 : 220;
        }
      }
    }
    try {
      map.addImage(id, { width: size, height: size, data }, { pixelRatio: 2 });
    } catch {
      /* race / already added */
    }
  });
}
