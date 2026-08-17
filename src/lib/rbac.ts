export type AppRole = 'Admin' | 'Dispatcher' | 'Manager' | 'Viewer' | 'Driver' | string;

/** Normalize catalog / API role aliases. */
export function normalizeRole(role: string | undefined | null): AppRole {
  const r = (role || '').trim();
  if (r === 'Fleet Manager' || r === 'fleet_manager' || r === 'manager') return 'Manager';
  if (r === 'admin') return 'Admin';
  if (r === 'dispatcher') return 'Dispatcher';
  if (r === 'viewer') return 'Viewer';
  if (r === 'driver') return 'Driver';
  return r || 'Viewer';
}

export function canWrite(roles: string[] | undefined | null): boolean {
  const list = roles?.map(normalizeRole) ?? [];
  return list.some(
    (r) => r === 'Admin' || r === 'Dispatcher' || r === 'Manager',
  );
}

/** Driver-safe mutations (own jobs, POD, DVIR) plus full writers. */
export function canDriverWrite(roles: string[] | undefined | null): boolean {
  if (canWrite(roles)) return true;
  const list = roles?.map(normalizeRole) ?? [];
  return list.includes('Driver');
}

export function canAdmin(roles: string[] | undefined | null): boolean {
  const list = roles?.map(normalizeRole) ?? [];
  return list.some((r) => r === 'Admin');
}

export function isDriverRole(roles: string[] | undefined | null): boolean {
  const list = roles?.map(normalizeRole) ?? [];
  return list.includes('Driver') && !list.some((r) => r === 'Admin' || r === 'Dispatcher' || r === 'Manager');
}

/** Admin-only nav groups. Organization is visible to all; users/roles gated per item. */
const ADMIN_ONLY_GROUPS = new Set(['Administration']);

/** Hide Administration for non-admins; Drivers see Live + Dispatch + Maintenance (compliance). */
export function canAccessNavGroup(roles: string[] | undefined | null, group: string): boolean {
  if (ADMIN_ONLY_GROUPS.has(group)) return canAdmin(roles);
  if (isDriverRole(roles)) {
    return group === 'Live' || group === 'Dispatch' || group === 'Maintenance';
  }
  return (roles?.length ?? 0) > 0;
}

/** Driver Live: Map, Inbox, Exceptions only. */
const DRIVER_LIVE_ITEMS = new Set(['map', 'inbox', 'exceptions']);

/** Driver Dispatch: Jobs only. */
const DRIVER_DISPATCH_ITEMS = new Set(['jobs']);

/** Driver Maintenance: Compliance docs only. */
const DRIVER_MAINTENANCE_ITEMS = new Set(['compliance']);

/** Organization items that require Admin. */
const ORG_ADMIN_ITEMS = new Set(['users', 'roles']);

/** Screens that render an empty “Admin only” state for everyone else. */
const ADMIN_ONLY_ITEMS = new Set(['rentalReviewFlags']);

export function canAccessNavItem(
  roles: string[] | undefined | null,
  group: string,
  itemId: string,
): boolean {
  if (!canAccessNavGroup(roles, group)) return false;
  if (ADMIN_ONLY_ITEMS.has(itemId) && !canAdmin(roles)) {
    return false;
  }
  if (group === 'Organization' && ORG_ADMIN_ITEMS.has(itemId) && !canAdmin(roles)) {
    return false;
  }
  if (!isDriverRole(roles)) return true;
  if (group === 'Live') return DRIVER_LIVE_ITEMS.has(itemId);
  if (group === 'Dispatch') return DRIVER_DISPATCH_ITEMS.has(itemId);
  if (group === 'Maintenance') return DRIVER_MAINTENANCE_ITEMS.has(itemId);
  return false;
}

/** Default landing view after login when URL is bare overview. */
export function defaultLandingView(roles: string[] | undefined | null): 'jobs' | 'overview' {
  return isDriverRole(roles) ? 'jobs' : 'overview';
}
