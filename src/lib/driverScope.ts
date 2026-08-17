import { isDriverRole } from './rbac';

/** Org chip: hide the switcher when the user only belongs to one tenant. */
export type OrgChromeMode = 'switcher' | 'static' | 'hidden';

export function orgChromeMode(orgCount: number, driver: boolean): OrgChromeMode {
  if (orgCount > 1) return 'switcher';
  return driver ? 'hidden' : 'static';
}

/** Vehicle ids the driver may see on the map: roster assignment + current job units. */
export function assignedVehicleIds(opts: {
  driverId?: string | null;
  vehicles: Array<{ id: string; driverId?: string }>;
  jobVehicleIds?: Array<string | undefined | null>;
}): Set<string> {
  const ids = new Set<string>();
  const did = opts.driverId?.trim();
  if (did) {
    for (const v of opts.vehicles) {
      if (v.driverId && v.driverId === did) ids.add(v.id);
    }
  }
  for (const vid of opts.jobVehicleIds || []) {
    const id = vid?.trim();
    if (id) ids.add(id);
  }
  return ids;
}

/**
 * Scope a vehicle list to assigned ids.
 * Empty assignment → empty list (never fall back to the tenant fleet).
 */
export function scopeVehiclesForDriver<T extends { id: string }>(
  vehicles: T[],
  assignedIds: Set<string>,
): T[] {
  if (assignedIds.size === 0) return [];
  return vehicles.filter((v) => assignedIds.has(v.id));
}

export function driverMapVehicles<T extends { id: string; driverId?: string }>(
  vehicles: T[],
  opts: {
    roles?: string[] | null;
    driverId?: string | null;
    jobVehicleIds?: Array<string | undefined | null>;
  },
): T[] {
  if (!isDriverRole(opts.roles)) return vehicles;
  return scopeVehiclesForDriver(
    vehicles,
    assignedVehicleIds({
      driverId: opts.driverId,
      vehicles,
      jobVehicleIds: opts.jobVehicleIds,
    }),
  );
}
