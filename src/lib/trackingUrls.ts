/** Persist create-time tracking URLs (raw token is only returned once). */

const KEY = 'ostoul_tracking_urls';

function readMap(): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function rememberTrackingUrl(linkId: string, urlPath: string) {
  if (!linkId || !urlPath) return;
  const map = readMap();
  map[linkId] = urlPath;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

export function trackingUrlPath(linkId: string): string | undefined {
  return readMap()[linkId];
}
