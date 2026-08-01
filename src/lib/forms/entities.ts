import type { CatalogSlice } from '../../app/catalogLoaders';
import type { Driver, User, Vehicle } from '../../data/types';
import type {
  Asset,
  DeviceModel,
  FirmwareRelease,
  Site,
  VehicleClass,
  VehicleGroup,
} from '../../data/domains';
import type { ApiDevice, ApiFleet } from '../api/client';
import type { FormEntity, FormField, FormFieldOption, FormSpec, FormValues } from './types';
import { formString } from './types';

export interface EntityLists {
  fleets: ApiFleet[];
  vehicles: Vehicle[];
  drivers: Driver[];
  sites: Site[];
  users: User[];
  deviceModels: DeviceModel[];
  firmware: FirmwareRelease[];
  assets: Asset[];
  classes: VehicleClass[];
  groups: VehicleGroup[];
  devices: ApiDevice[];
}

export function catalogKeysForEntities(
  entities: FormEntity[],
): (keyof CatalogSlice)[] {
  const keys = new Set<keyof CatalogSlice>();
  for (const e of entities) {
    switch (e) {
      case 'driver':
      case 'driverId':
        keys.add('drivers');
        break;
      case 'site':
        keys.add('sites');
        break;
      case 'user':
        keys.add('users');
        break;
      case 'deviceModel':
        keys.add('deviceModels');
        break;
      case 'firmware':
        keys.add('firmware');
        break;
      case 'asset':
      case 'complianceEntity':
        keys.add('assets');
        keys.add('drivers');
        break;
      case 'vehicleClass':
        keys.add('classes');
        break;
      case 'vehicleGroup':
        keys.add('groups');
        break;
      default:
        break;
    }
  }
  return [...keys];
}

export function entitiesInSpec(spec: FormSpec): FormEntity[] {
  return spec.fields
    .map((f) => f.entity)
    .filter((e): e is FormEntity => !!e);
}

function uniqOptions(opts: FormFieldOption[]): FormFieldOption[] {
  const seen = new Set<string>();
  const out: FormFieldOption[] = [];
  for (const o of opts) {
    if (!o.value || seen.has(o.value)) continue;
    seen.add(o.value);
    out.push(o);
  }
  return out;
}

export function resolveEntityOptions(
  entity: FormEntity,
  lists: EntityLists,
  values: FormValues,
): FormFieldOption[] {
  switch (entity) {
    case 'fleet':
      return uniqOptions(
        lists.fleets.map((f) => ({
          value: f.id,
          label: f.region ? `${f.name} · ${f.region}` : f.name,
        })),
      );
    case 'vehiclePlate':
      return uniqOptions(
        lists.vehicles.map((v) => ({
          value: v.plate,
          label: `${v.plate} · ${v.model}`,
        })),
      );
    case 'vehicleId':
      return uniqOptions(
        lists.vehicles.map((v) => ({
          value: v.id,
          label: `${v.plate} · ${v.model}`,
        })),
      );
    case 'driver':
      return uniqOptions(
        lists.drivers.map((d) => ({
          value: d.name,
          label: d.vehicle ? `${d.name} · ${d.vehicle}` : d.name,
        })),
      );
    case 'driverId':
      return uniqOptions(
        lists.drivers.map((d) => ({
          value: d.id,
          label: d.vehicle ? `${d.name} · ${d.vehicle}` : d.name,
        })),
      );
    case 'site':
      return uniqOptions(
        lists.sites.map((s) => ({
          value: s.name,
          label: s.city ? `${s.name} · ${s.city}` : s.name,
        })),
      );
    case 'user':
      return uniqOptions(
        lists.users.map((u) => ({
          value: u.email || u.name,
          label: u.email ? `${u.name} · ${u.email}` : u.name,
        })),
      );
    case 'deviceModel':
      return uniqOptions(
        lists.deviceModels.map((m) => ({
          value: m.name,
          label: m.manufacturer ? `${m.name} · ${m.manufacturer}` : m.name,
        })),
      );
    case 'firmware':
      return uniqOptions(
        lists.firmware.map((f) => ({
          value: f.version,
          label: f.model ? `${f.version} · ${f.model}` : f.version,
        })),
      );
    case 'asset':
      return uniqOptions(
        lists.assets.map((a) => ({
          value: a.name,
          label: a.type ? `${a.name} · ${a.type}` : a.name,
        })),
      );
    case 'vehicleClass':
      return uniqOptions(
        lists.classes.map((c) => ({
          value: c.id,
          label: c.name,
        })),
      );
    case 'vehicleGroup':
      return uniqOptions(
        lists.groups.map((g) => ({
          value: g.id,
          label: g.name,
        })),
      );
    case 'deviceId':
      return uniqOptions(
        lists.devices.map((d) => ({
          value: d.id,
          label: d.serial ? `${d.imei} · ${d.serial}` : d.imei,
        })),
      );
    case 'complianceEntity': {
      const kind = formString(values, 'entityType').toLowerCase() || 'vehicle';
      if (kind === 'driver') return resolveEntityOptions('driver', lists, values);
      if (kind === 'asset') return resolveEntityOptions('asset', lists, values);
      return resolveEntityOptions('vehiclePlate', lists, values);
    }
    default:
      return [];
  }
}

export function optionsForField(
  field: FormField,
  lists: EntityLists,
  values: FormValues,
): FormFieldOption[] {
  if (field.type === 'entity' && field.entity) {
    return resolveEntityOptions(field.entity, lists, values);
  }
  return field.options || [];
}

/** ISO date (YYYY-MM-DD) offset from today. */
export function dateOffset(days: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
