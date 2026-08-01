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
    (r) => r === 'Admin' || r === 'Dispatcher' || r === 'Manager' || r === 'Driver',
  );
}

export function canAdmin(roles: string[] | undefined | null): boolean {
  const list = roles?.map(normalizeRole) ?? [];
  return list.some((r) => r === 'Admin');
}

export function isDriverRole(roles: string[] | undefined | null): boolean {
  const list = roles?.map(normalizeRole) ?? [];
  return list.includes('Driver') && !list.some((r) => r === 'Admin' || r === 'Dispatcher' || r === 'Manager');
}

/** Hide Administration nav for non-admins; Drivers see a reduced ops set. */
export function canAccessNavGroup(roles: string[] | undefined | null, group: string): boolean {
  if (group === 'Administration') return canAdmin(roles);
  if (isDriverRole(roles)) {
    return group === 'Operations' || group === 'Drivers';
  }
  return (roles?.length ?? 0) > 0;
}
