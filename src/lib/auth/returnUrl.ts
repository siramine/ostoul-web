import { BUILT_VIEWS } from '../meta';
import { parseLocation } from '../../app/routing';

const RETURN_URL_KEY = 'ostoul_return_url';

function splitPathSearch(pathWithSearch: string): { pathname: string; search: string } {
  const q = pathWithSearch.indexOf('?');
  if (q < 0) return { pathname: pathWithSearch, search: '' };
  return {
    pathname: pathWithSearch.slice(0, q),
    search: pathWithSearch.slice(q),
  };
}

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '') || '/';
}

/** Same-origin relative app paths only (no open redirects). */
export function isAllowedReturnPath(path: string): boolean {
  if (!path || typeof path !== 'string') return false;
  const trimmed = path.trim();
  if (!trimmed) return false;

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:')) return false;
  if (!trimmed.startsWith('/')) return false;
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return false;
  if (trimmed.includes('://')) return false;

  const { pathname, search } = splitPathSearch(trimmed);
  if (!pathname.startsWith('/') || pathname.startsWith('//') || pathname.startsWith('/\\')) {
    return false;
  }
  if (pathname.split('/').some((seg) => seg === '..' || seg === '.')) {
    return false;
  }

  const route = parseLocation(pathname, search);
  const normalized = normalizePathname(pathname);

  // parseLocation falls back to overview for unknown paths — only allow real overview URLs.
  if (route.view === 'overview' && !route.detailId) {
    return normalized === '/' || normalized === '/overview';
  }

  return BUILT_VIEWS.includes(route.view);
}

export function stashReturnUrl(pathWithSearch?: string): void {
  const value =
    pathWithSearch ??
    (typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}`
      : '');
  if (!isAllowedReturnPath(value)) return;
  try {
    sessionStorage.setItem(RETURN_URL_KEY, value);
  } catch {
    /* private mode / quota */
  }
}

export function takeReturnUrl(): string | null {
  try {
    const value = sessionStorage.getItem(RETURN_URL_KEY);
    sessionStorage.removeItem(RETURN_URL_KEY);
    return value;
  } catch {
    return null;
  }
}

/** Read+clear an allowlisted return URL and parse it into a route. */
export function takeReturnRoute(): ReturnType<typeof parseLocation> | null {
  const stored = takeReturnUrl();
  if (!stored || !isAllowedReturnPath(stored)) return null;
  const { pathname, search } = splitPathSearch(stored);
  return parseLocation(pathname, search);
}
