import type { CatalogSlice } from '../../app/catalogLoaders';
import type { Driver, User, Vehicle } from '../../data/types';
import { formatCents } from '../../i18n/format';
import type {
  Asset,
  CustomRole,
  DeviceModel,
  DeviceWarranty,
  FirmwareRelease,
  Branch,
  Geofence,
  JobTemplate,
  MaintenanceVendor,
  RentalAgreement,
  RentalCustomer,
  RentalRatePlan,
  SchoolGuardian,
  SchoolRoute,
  SchoolStudent,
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
  warranties: DeviceWarranty[];
  branches: Branch[];
  maintenanceVendors: MaintenanceVendor[];
  jobTemplates: JobTemplate[];
  rentalCustomers: RentalCustomer[];
  rentalRatePlans: RentalRatePlan[];
  rentalAgreements: RentalAgreement[];
  schoolStudents: SchoolStudent[];
  schoolGuardians: SchoolGuardian[];
  schoolRoutes: SchoolRoute[];
  roles: CustomRole[];
  geofences: Geofence[];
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
      case 'siteId':
        keys.add('sites');
        break;
      case 'user':
      case 'userId':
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
      case 'warrantyId':
        keys.add('warranties');
        break;
      case 'branchId':
        keys.add('branches');
        break;
      case 'vendorId':
        keys.add('maintenanceVendors');
        break;
      case 'jobTemplateId':
        keys.add('jobTemplates');
        break;
      case 'rentalCustomerId':
        keys.add('rentalCustomers');
        break;
      case 'rentalRatePlanId':
        keys.add('rentalRatePlans');
        break;
      case 'rentalAgreementId':
        keys.add('rentalAgreements');
        keys.add('rentalCustomers');
        break;
      case 'schoolStudentId':
        keys.add('schoolStudents');
        break;
      case 'schoolGuardianId':
        keys.add('schoolGuardians');
        break;
      case 'schoolRouteId':
        keys.add('schoolRoutes');
        break;
      case 'customRoleId':
        keys.add('roles');
        break;
      case 'geofenceId':
        // Loaded in FormModal (not catalog).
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
    case 'siteId':
      return uniqOptions(
        lists.sites.map((s) => ({
          value: s.id,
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
    case 'userId':
      return uniqOptions(
        lists.users.map((u) => {
          const id = u.id || u.userId || '';
          return {
            value: id,
            label: u.email ? `${u.name} · ${u.email}` : u.name,
          };
        }),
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
          value: a.id,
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
    case 'warrantyId':
      return uniqOptions(
        lists.warranties.map((w) => ({
          value: w.id,
          label: w.provider
            ? `${w.deviceId} · ${w.provider} · ${w.status}`
            : `${w.deviceId} · ${w.status}`,
        })),
      );
    case 'branchId':
      return uniqOptions(
        lists.branches.map((b) => ({
          value: b.id,
          label: b.code ? `${b.name} · ${b.code}` : b.name,
        })),
      );
    case 'vendorId':
      return uniqOptions(
        lists.maintenanceVendors.map((v) => ({
          value: v.id,
          label: v.contact ? `${v.name} · ${v.contact}` : v.name,
        })),
      );
    case 'jobTemplateId':
      return uniqOptions(
        lists.jobTemplates.map((t) => ({
          value: t.id,
          label: t.customerName ? `${t.name} · ${t.customerName}` : t.name,
        })),
      );
    case 'rentalCustomerId':
      return uniqOptions(
        lists.rentalCustomers.map((c) => ({
          value: c.id,
          label: c.email ? `${c.name} · ${c.email}` : c.name,
        })),
      );
    case 'rentalRatePlanId':
      return uniqOptions(
        lists.rentalRatePlans.map((p) => ({
          value: p.id,
          label: `${p.name} · ${formatCents(p.dailyCents, 'en', p.currency)}/day`,
        })),
      );
    case 'rentalAgreementId':
      return uniqOptions(
        lists.rentalAgreements.map((a) => {
          const customer = lists.rentalCustomers.find((c) => c.id === a.customerId);
          const vehicle = a.vehicleId
            ? lists.vehicles.find((v) => v.id === a.vehicleId)
            : undefined;
          const parts = [
            customer?.name || a.customerId.slice(0, 8),
            a.status,
            vehicle?.plate,
          ].filter(Boolean);
          return { value: a.id, label: parts.join(' · ') };
        }),
      );
    case 'schoolStudentId':
      return uniqOptions(
        lists.schoolStudents.map((s) => ({
          value: s.id,
          label: `${s.firstName} ${s.lastName}`,
        })),
      );
    case 'schoolGuardianId':
      return uniqOptions(
        lists.schoolGuardians.map((g) => ({
          value: g.id,
          label: g.email ? `${g.name} · ${g.email}` : g.name,
        })),
      );
    case 'schoolRouteId':
      return uniqOptions(
        lists.schoolRoutes.map((r) => ({
          value: r.id,
          label: r.code ? `${r.name} · ${r.code}` : r.name,
        })),
      );
    case 'customRoleId':
      return uniqOptions(
        lists.roles.map((r) => ({
          value: r.id,
          label: r.description ? `${r.name} · ${r.description}` : r.name,
        })),
      );
    case 'geofenceId':
      return uniqOptions(
        lists.geofences.map((g) => ({
          value: g.id,
          label: g.active ? g.name : `${g.name} (inactive)`,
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

/** Parse multi-select values stored as comma/whitespace-separated ids. */
export function parseMultiValues(raw: string): string[] {
  return raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function joinMultiValues(ids: string[]): string {
  return ids.filter(Boolean).join(', ');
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

export { dateOffset, datetimeOffset } from './dates';
