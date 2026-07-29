export type AppRole = 'Admin' | 'Dispatcher' | 'Manager' | 'Viewer' | string;

/** Normalize catalog / API role aliases. */
export function normalizeRole(role: string | undefined | null): AppRole {
  const r = (role || '').trim();
  if (r === 'Fleet Manager' || r === 'fleet_manager' || r === 'manager') return 'Manager';
  if (r === 'admin') return 'Admin';
  if (r === 'dispatcher') return 'Dispatcher';
  if (r === 'viewer') return 'Viewer';
  return r || 'Viewer';
}

export function canWrite(roles: string[] | undefined | null): boolean {
  const list = roles?.map(normalizeRole) ?? [];
  return list.some((r) => r === 'Admin' || r === 'Dispatcher' || r === 'Manager');
}

export function canAdmin(roles: string[] | undefined | null): boolean {
  const list = roles?.map(normalizeRole) ?? [];
  return list.some((r) => r === 'Admin');
}

/** Hide Administration nav for non-admins. */
export function canAccessNavGroup(roles: string[] | undefined | null, group: string): boolean {
  if (group === 'Administration') return canAdmin(roles);
  return (roles?.length ?? 0) > 0;
}
