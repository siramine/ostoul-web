import { dateOffset } from './entities';
import type { FormSpec } from './types';

const licenseOpts = [
  { value: 'valid', label: 'Valid' },
  { value: 'expiring', label: 'Expiring' },
  { value: 'expired', label: 'Expired' },
];

const priorityOpts = [
  { value: 'Low', label: 'Low' },
  { value: 'Medium', label: 'Medium' },
  { value: 'High', label: 'High' },
  { value: 'Critical', label: 'Critical' },
];

const siteTypeOpts = [
  { value: 'depot', label: 'Depot' },
  { value: 'warehouse', label: 'Warehouse' },
  { value: 'yard', label: 'Yard' },
  { value: 'customer', label: 'Customer' },
];

const shapeOpts = [
  { value: 'circle', label: 'Circle' },
  { value: 'polygon', label: 'Polygon' },
];

const protocolOpts = [
  { value: 'OIDC', label: 'OIDC' },
  { value: 'SAML', label: 'SAML' },
];

const entityTypeOpts = [
  { value: 'vehicle', label: 'Vehicle' },
  { value: 'driver', label: 'Driver' },
  { value: 'asset', label: 'Asset' },
];

const gdprTypeOpts = [
  { value: 'export', label: 'Export' },
  { value: 'delete', label: 'Delete' },
  { value: 'rectify', label: 'Rectify' },
];

const fuelOpts = [
  { value: 'diesel', label: 'Diesel' },
  { value: 'petrol', label: 'Petrol' },
  { value: 'electric', label: 'Electric' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'lng', label: 'LNG' },
];

const roleOpts = [
  { value: 'Admin', label: 'Admin' },
  { value: 'Dispatcher', label: 'Dispatcher' },
  { value: 'Manager', label: 'Manager' },
  { value: 'Viewer', label: 'Viewer' },
];

const assetTypeOpts = [
  { value: 'trailer', label: 'Trailer' },
  { value: 'container', label: 'Container' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'other', label: 'Other' },
];

const envOpts = [
  { value: 'prod', label: 'Production' },
  { value: 'staging', label: 'Staging' },
  { value: 'dev', label: 'Development' },
];

const serviceTypeOpts = [
  { value: 'Service', label: 'Service' },
  { value: 'Inspection', label: 'Inspection' },
  { value: 'Repair', label: 'Repair' },
  { value: 'Tire', label: 'Tire' },
  { value: 'Oil change', label: 'Oil change' },
];

const ruleTypeOpts = [
  { value: 'overspeed', label: 'Overspeed' },
  { value: 'geofence', label: 'Geofence' },
  { value: 'idle', label: 'Idle' },
  { value: 'harsh', label: 'Harsh event' },
  { value: 'offline', label: 'Offline' },
];

/** Create / invite flows keyed by UI view or action id. */
export const createFormSpecs: Record<string, FormSpec> = {
  vehicles: {
    id: 'vehicles',
    title: 'Add vehicle',
    description: 'Register a vehicle in the fleet.',
    submitLabel: 'Add vehicle',
    fields: [
      { key: 'plate', label: 'Plate', placeholder: 'e.g. 12345-A-6', required: true },
      { key: 'model', label: 'Model', placeholder: 'e.g. Mercedes Actros', required: true },
      {
        key: 'fleetId',
        label: 'Fleet',
        type: 'entity',
        entity: 'fleet',
        required: false,
        hint: 'Optional — leave empty for the default fleet.',
      },
    ],
  },
  devices: {
    id: 'devices',
    title: 'Provision device',
    description: 'Register a telematics device.',
    submitLabel: 'Provision',
    fields: [
      { key: 'imei', label: 'IMEI', required: true },
      { key: 'serial', label: 'Serial', required: true },
      {
        key: 'model',
        label: 'Model',
        type: 'entity',
        entity: 'deviceModel',
        required: true,
      },
    ],
  },
  drivers: {
    id: 'drivers',
    title: 'Add driver',
    submitLabel: 'Add driver',
    fields: [
      { key: 'name', label: 'Full name', required: true },
      { key: 'phone', label: 'Phone', required: true },
      {
        key: 'license',
        label: 'License status',
        type: 'select',
        options: licenseOpts,
        defaultValue: 'valid',
      },
    ],
  },
  users: {
    id: 'users',
    title: 'Invite user',
    submitLabel: 'Send invite',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'email', label: 'Email', type: 'email', required: true },
      {
        key: 'role',
        label: 'Role',
        type: 'select',
        options: roleOpts,
        defaultValue: 'Dispatcher',
        required: true,
      },
    ],
  },
  apikeys: {
    id: 'apikeys',
    title: 'Create API key',
    submitLabel: 'Create key',
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'scopes',
        label: 'Scopes',
        defaultValue: 'read,write',
        hint: 'Comma-separated scopes.',
        required: true,
      },
    ],
  },
  maintenance: {
    id: 'maintenance',
    title: 'New work order',
    submitLabel: 'Create work order',
    fields: [
      {
        key: 'vehicle',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehiclePlate',
        required: true,
      },
      {
        key: 'type',
        label: 'Service type',
        type: 'select',
        options: serviceTypeOpts,
        defaultValue: 'Service',
        required: true,
      },
      {
        key: 'priority',
        label: 'Priority',
        type: 'select',
        options: priorityOpts,
        defaultValue: 'Medium',
      },
      {
        key: 'due',
        label: 'Due date',
        type: 'date',
        defaultValue: dateOffset(7),
        required: true,
      },
      {
        key: 'assignee',
        label: 'Assignee',
        type: 'entity',
        entity: 'user',
        required: false,
      },
    ],
  },
  ota: {
    id: 'ota',
    title: 'New OTA campaign',
    submitLabel: 'Create campaign',
    fields: [
      { key: 'name', label: 'Campaign name', required: true },
      {
        key: 'model',
        label: 'Device model',
        type: 'entity',
        entity: 'deviceModel',
        required: true,
      },
      {
        key: 'firmware',
        label: 'Firmware',
        type: 'entity',
        entity: 'firmware',
        required: true,
      },
    ],
  },
  assets: {
    id: 'assets',
    title: 'Add asset',
    submitLabel: 'Add asset',
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'type',
        label: 'Type',
        type: 'select',
        options: assetTypeOpts,
        defaultValue: 'trailer',
        required: true,
      },
      {
        key: 'site',
        label: 'Site',
        type: 'entity',
        entity: 'site',
        required: true,
      },
    ],
  },
  classes: {
    id: 'classes',
    title: 'Add vehicle class',
    submitLabel: 'Add class',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'capacity', label: 'Capacity', defaultValue: '3.5t' },
      {
        key: 'fuelType',
        label: 'Fuel type',
        type: 'select',
        options: fuelOpts,
        defaultValue: 'diesel',
      },
      {
        key: 'markerColor',
        label: 'Marker color',
        type: 'color',
        defaultValue: '#3d7ea6',
      },
    ],
  },
  groups: {
    id: 'groups',
    title: 'Create group',
    submitLabel: 'Create group',
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'manager',
        label: 'Manager',
        type: 'entity',
        entity: 'user',
        required: true,
      },
      { key: 'region', label: 'Region', defaultValue: 'Casablanca' },
    ],
  },
  copairs: {
    id: 'copairs',
    title: 'New co-driver pairing',
    submitLabel: 'Create pairing',
    fields: [
      {
        key: 'primaryDriver',
        label: 'Primary driver',
        type: 'entity',
        entity: 'driver',
        required: true,
      },
      {
        key: 'coDriver',
        label: 'Co-driver',
        type: 'entity',
        entity: 'driver',
        required: true,
      },
      {
        key: 'vehicle',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehiclePlate',
        required: true,
      },
      {
        key: 'effectiveFrom',
        label: 'Effective from',
        type: 'date',
        defaultValue: dateOffset(0),
        required: true,
      },
    ],
  },
  webhooks: {
    id: 'webhooks',
    title: 'Add webhook',
    submitLabel: 'Add webhook',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'endpoint', label: 'Endpoint URL', required: true, wide: true },
      {
        key: 'events',
        label: 'Events',
        defaultValue: 'alert.created',
        hint: 'Comma-separated event names.',
        required: true,
        wide: true,
      },
    ],
  },
  models: {
    id: 'models',
    title: 'Add device model',
    submitLabel: 'Add model',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'manufacturer', label: 'Manufacturer', required: true },
      { key: 'protocol', label: 'Protocol', defaultValue: 'teltonika' },
    ],
  },
  firmware: {
    id: 'firmware',
    title: 'Upload firmware',
    description: 'Register a firmware package metadata.',
    submitLabel: 'Upload',
    fields: [
      { key: 'version', label: 'Version', required: true },
      {
        key: 'model',
        label: 'Device model',
        type: 'entity',
        entity: 'deviceModel',
        required: true,
      },
      {
        key: 'notes',
        label: 'Release notes',
        type: 'textarea',
        required: false,
        wide: true,
      },
    ],
  },
  flags: {
    id: 'flags',
    title: 'Create feature flag',
    submitLabel: 'Create flag',
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'env',
        label: 'Environment',
        type: 'select',
        options: envOpts,
        defaultValue: 'prod',
        required: true,
      },
      {
        key: 'owner',
        label: 'Owner',
        type: 'entity',
        entity: 'user',
        required: true,
      },
    ],
  },
  gdpr: {
    id: 'gdpr',
    title: 'New GDPR request',
    submitLabel: 'Submit request',
    fields: [
      {
        key: 'type',
        label: 'Type',
        type: 'select',
        options: gdprTypeOpts,
        defaultValue: 'export',
      },
      { key: 'subject', label: 'Subject', required: true },
      {
        key: 'due',
        label: 'Due date',
        type: 'date',
        defaultValue: dateOffset(20),
        required: true,
      },
    ],
  },
  sites: {
    id: 'sites',
    title: 'Create site',
    submitLabel: 'Create site',
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'type',
        label: 'Type',
        type: 'select',
        options: siteTypeOpts,
        defaultValue: 'depot',
      },
      { key: 'address', label: 'Address', required: true, wide: true },
      { key: 'city', label: 'City', defaultValue: 'Casablanca', required: true },
      {
        key: 'contact',
        label: 'Contact',
        type: 'entity',
        entity: 'user',
        required: false,
      },
    ],
  },
  geofences: {
    id: 'geofences',
    title: 'Create geofence',
    description: 'Place the zone on the map first, then name it.',
    submitLabel: 'Continue',
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'shape',
        label: 'Shape',
        type: 'select',
        options: shapeOpts,
        defaultValue: 'circle',
      },
    ],
  },
  sso: {
    id: 'sso',
    title: 'Add SSO connection',
    submitLabel: 'Add connection',
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'protocol',
        label: 'Protocol',
        type: 'select',
        options: protocolOpts,
        defaultValue: 'OIDC',
      },
      { key: 'domain', label: 'Domain', placeholder: 'example.com', required: true },
    ],
  },
  compliance: {
    id: 'compliance',
    title: 'Upload document',
    submitLabel: 'Add document',
    fields: [
      {
        key: 'entityType',
        label: 'Entity type',
        type: 'select',
        options: entityTypeOpts,
        defaultValue: 'vehicle',
      },
      {
        key: 'entity',
        label: 'Entity',
        type: 'entity',
        entity: 'complianceEntity',
        required: true,
      },
      { key: 'doc', label: 'Document name', required: true },
      {
        key: 'expiry',
        label: 'Expiry',
        type: 'date',
        defaultValue: dateOffset(365),
        required: true,
      },
    ],
  },
  'alert-rule': {
    id: 'alert-rule',
    title: 'New alert rule',
    submitLabel: 'Create rule',
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'ruleType',
        label: 'Rule type',
        type: 'select',
        options: ruleTypeOpts,
        defaultValue: 'overspeed',
        required: true,
      },
      {
        key: 'threshold',
        label: 'Threshold',
        type: 'number',
        defaultValue: '120',
        required: true,
      },
    ],
  },
};

export const editFormSpecs = {
  editVehicle: (defaults: { plate?: string; model?: string }): FormSpec => ({
    id: 'edit-vehicle',
    title: 'Edit vehicle',
    submitLabel: 'Save changes',
    fields: [
      {
        key: 'plate',
        label: 'Plate',
        required: true,
        defaultValue: defaults.plate ?? '',
      },
      {
        key: 'model',
        label: 'Model',
        required: true,
        defaultValue: defaults.model ?? '',
      },
    ],
  }),
  assignDriver: (): FormSpec => ({
    id: 'assign-driver',
    title: 'Assign driver',
    submitLabel: 'Assign',
    fields: [
      {
        key: 'driverId',
        label: 'Driver',
        type: 'entity',
        entity: 'driverId',
        required: true,
      },
    ],
  }),
  scheduleService: (defaults: { plate?: string }): FormSpec => ({
    id: 'schedule-service',
    title: 'Schedule service',
    description: defaults.plate
      ? `Work order for ${defaults.plate}`
      : undefined,
    submitLabel: 'Schedule',
    fields: [
      {
        key: 'type',
        label: 'Service type',
        type: 'select',
        options: serviceTypeOpts,
        defaultValue: 'Service',
        required: true,
      },
      {
        key: 'priority',
        label: 'Priority',
        type: 'select',
        options: priorityOpts,
        defaultValue: 'Medium',
      },
      {
        key: 'due',
        label: 'Due date',
        type: 'date',
        defaultValue: dateOffset(7),
        required: true,
      },
      {
        key: 'assignee',
        label: 'Assignee',
        type: 'entity',
        entity: 'user',
        required: false,
      },
    ],
  }),
  editDriver: (defaults: {
    name?: string;
    phone?: string;
    license?: string;
  }): FormSpec => ({
    id: 'edit-driver',
    title: 'Edit driver',
    submitLabel: 'Save changes',
    fields: [
      {
        key: 'name',
        label: 'Full name',
        required: true,
        defaultValue: defaults.name ?? '',
      },
      {
        key: 'phone',
        label: 'Phone',
        required: true,
        defaultValue: defaults.phone ?? '',
      },
      {
        key: 'license',
        label: 'License status',
        type: 'select',
        options: licenseOpts,
        defaultValue: defaults.license || 'valid',
      },
    ],
  }),
  assignVehicle: (): FormSpec => ({
    id: 'assign-vehicle',
    title: 'Assign vehicle',
    submitLabel: 'Assign',
    fields: [
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        required: true,
      },
    ],
  }),
  assignAlert: (): FormSpec => ({
    id: 'assign-alert',
    title: 'Assign alert',
    submitLabel: 'Assign',
    fields: [
      {
        key: 'assignee',
        label: 'Assignee',
        type: 'entity',
        entity: 'user',
        required: true,
      },
    ],
  }),
  geofenceDetails: (defaults: {
    shape?: string;
    hint?: string;
    name?: string;
  }): FormSpec => ({
    id: 'geofence-details',
    title: 'Name geofence',
    description:
      defaults.hint ??
      'Geometry comes from the map. Add a name to finish creating the zone.',
    submitLabel: 'Create geofence',
    fields: [
      {
        key: 'name',
        label: 'Name',
        required: true,
        defaultValue: defaults.name ?? '',
        placeholder: defaults.shape === 'polygon' ? 'Yard perimeter' : 'Depot zone',
      },
    ],
  }),
};

export function getCreateFormSpec(view: string): FormSpec | null {
  if (view === 'alerts') return createFormSpecs['alert-rule'] ?? null;
  return createFormSpecs[view] ?? null;
}
