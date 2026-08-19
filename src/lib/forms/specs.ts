import { dateOffset, datetimeOffset, toDateInputValue, toDateTimeLocalValue } from './dates';
import type { FormField, FormSpec } from './types';
import { serializeMapStopsValue } from '../../components/overlays/MapStopsField';
import {
  centsToMajorInput,
  currencySelectOptions,
  getStoredCurrency,
} from '../currency';
import {
  alertRuleThresholdHint,
  alertRuleTypeOptions,
} from '../alerts/rules';

const ruleTypeOpts = alertRuleTypeOptions;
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
  { value: 'hub', label: 'Hub' },
  { value: 'port', label: 'Port' },
  { value: 'yard', label: 'Yard' },
  { value: 'office', label: 'Office' },
];

const protocolOpts = [
  { value: 'OIDC', label: 'OIDC' },
  { value: 'SAML', label: 'SAML' },
];

function currencyField(defaultValue?: string, section?: string) {
  return {
    key: 'currency',
    label: 'Currency',
    type: 'select' as const,
    options: currencySelectOptions(),
    defaultValue: defaultValue || getStoredCurrency(),
    required: true,
    hint: 'Used for daily, hourly, and mileage amounts on this record.',
    section,
  };
}

function checkboxField(
  key: string,
  label: string,
  checked: boolean,
  extra?: Pick<FormField, 'hint' | 'section' | 'wide'>,
): FormField {
  return {
    key,
    label,
    type: 'checkbox',
    defaultValue: checked ? 'true' : 'false',
    required: false,
    ...extra,
  };
}

const scoreOpts = [
  { value: '1', label: '1 — Poor' },
  { value: '2', label: '2 — Fair' },
  { value: '3', label: '3 — Average' },
  { value: '4', label: '4 — Good' },
  { value: '5', label: '5 — Excellent' },
];

const amountHint = 'Major units in the selected currency (for example 250.00).';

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

/** Create / invite flows keyed by UI view or action id. */
export const createFormSpecs: Record<string, FormSpec> = {
  vehicles: {
    id: 'vehicles',
    title: 'Add vehicle',
    description: 'Register a vehicle in the fleet.',
    submitLabel: 'Add vehicle',
    collapsedSections: ['More details'],
    fields: [
      {
        key: 'plate',
        label: 'Plate',
        placeholder: 'e.g. 12345-A-6',
        required: true,
        section: 'Required',
      },
      {
        key: 'model',
        label: 'Model',
        placeholder: 'e.g. Mercedes Actros',
        required: true,
        section: 'Required',
      },
      {
        key: 'fleetId',
        label: 'Fleet',
        type: 'entity',
        entity: 'fleet',
        required: false,
        section: 'More details',
        hint: 'Optional — leave empty for the default fleet.',
      },
      {
        key: 'vin',
        label: 'VIN',
        required: false,
        placeholder: '17-character VIN',
        section: 'More details',
      },
      {
        key: 'classId',
        label: 'Class',
        type: 'entity',
        entity: 'vehicleClass',
        required: false,
        section: 'More details',
      },
      {
        key: 'groupId',
        label: 'Group',
        type: 'entity',
        entity: 'vehicleGroup',
        required: false,
        section: 'More details',
      },
      {
        key: 'deviceId',
        label: 'Device',
        type: 'entity',
        entity: 'deviceId',
        required: false,
        section: 'More details',
      },
      {
        key: 'branchId',
        label: 'Branch',
        type: 'entity',
        entity: 'branchId',
        required: false,
        section: 'More details',
      },
      {
        key: 'fuelType',
        label: 'Fuel type',
        type: 'select',
        options: fuelOpts,
        defaultValue: 'diesel',
        required: false,
        section: 'More details',
      },
      { key: 'year', label: 'Year', type: 'number', required: false, section: 'More details' },
      { key: 'color', label: 'Color', required: false, section: 'More details' },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        section: 'More details',
      },
      {
        key: 'photo',
        label: 'Photo',
        type: 'image',
        required: false,
        accept: 'image/jpeg,image/png,image/webp',
        wide: true,
        section: 'More details',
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
      { key: 'email', label: 'Email', type: 'email', required: false },
      { key: 'employeeId', label: 'Employee ID', required: false },
      {
        key: 'employmentStatus',
        label: 'Employment status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'on_leave', label: 'On leave' },
          { value: 'terminated', label: 'Terminated' },
          { value: 'contractor', label: 'Contractor' },
        ],
        defaultValue: 'active',
      },
      {
        key: 'license',
        label: 'License status',
        type: 'select',
        options: licenseOpts,
        defaultValue: 'valid',
      },
      { key: 'licenseClass', label: 'License class', placeholder: 'e.g. C, CE', required: false },
      { key: 'licenseNumber', label: 'License number', required: false },
      {
        key: 'licenseExpiry',
        label: 'License expiry',
        type: 'date',
        required: false,
      },
      { key: 'hireDate', label: 'Hire date', type: 'date', required: false },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false, wide: true },
      {
        key: 'photo',
        label: 'Photo',
        type: 'image',
        required: false,
        accept: 'image/jpeg,image/png,image/webp',
        wide: true,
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
      {
        key: 'customRoleId',
        label: 'Custom role',
        type: 'entity',
        entity: 'customRoleId',
        required: false,
        hint: 'Optional — overrides built-in role when set.',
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
      {
        key: 'blocksDispatch',
        label: 'Blocks dispatch',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: 'false',
      },
    ],
  },
  jobs: {
    id: 'jobs',
    title: 'New job',
    description: 'Pin pickup and delivery on the map, then add addresses.',
    submitLabel: 'Create job',
    fields: [
      { key: 'reference', label: 'Reference', required: false, hint: 'Auto-generated if empty' },
      { key: 'customerName', label: 'Customer', required: true },
      {
        key: 'priority',
        label: 'Priority',
        type: 'select',
        options: priorityOpts,
        defaultValue: 'Medium',
      },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false },
      {
        key: 'stop1Address',
        label: 'Pickup address',
        required: true,
        wide: true,
      },
      {
        key: 'stop2Address',
        label: 'Delivery address',
        required: true,
        wide: true,
      },
      {
        key: 'stopsMap',
        label: 'Route on map',
        type: 'mapStops',
        required: true,
        wide: true,
        hint: 'Place both pickup (P) and delivery (D) pins.',
      },
    ],
  },
  'job-assign': {
    id: 'job-assign',
    title: 'Assign job',
    submitLabel: 'Assign',
    fields: [
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        required: true,
      },
      {
        key: 'driverId',
        label: 'Driver',
        type: 'entity',
        entity: 'driverId',
        required: true,
      },
    ],
  },
  'job-pod': {
    id: 'job-pod',
    title: 'Proof of delivery',
    submitLabel: 'Submit POD',
    fields: [
      { key: 'signedBy', label: 'Signed by', required: true },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false },
      {
        key: 'photo',
        label: 'Photo',
        type: 'file',
        accept: 'image/*',
        required: false,
      },
      {
        key: 'signature',
        label: 'Signature',
        type: 'signature',
        wide: true,
        required: false,
      },
    ],
  },
  'fuel-log': {
    id: 'fuel-log',
    title: 'Log fuel',
    submitLabel: 'Save',
    fields: [
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        required: true,
      },
      { key: 'liters', label: 'Liters', required: true },
      { key: 'costMad', label: 'Cost', type: 'number', required: false },
      { key: 'odometer', label: 'Odometer', required: false },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false },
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
      { key: 'plate', label: 'Plate', required: false },
      {
        key: 'assignedVehicle',
        label: 'Assigned vehicle',
        type: 'entity',
        entity: 'vehiclePlate',
        required: false,
      },
      { key: 'serial', label: 'Serial', required: false },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false, wide: true },
      {
        key: 'photo',
        label: 'Photo',
        type: 'image',
        required: false,
        accept: 'image/jpeg,image/png,image/webp',
        wide: true,
      },
    ],
  },
  hardwareStock: {
    id: 'hardwareStock',
    title: 'Receive hardware stock',
    description:
      'Receiving a device provisions (or links) a telematics unit so assign does not need a second step.',
    submitLabel: 'Receive',
    fields: [
      {
        key: 'kind',
        label: 'Kind',
        type: 'select',
        options: [
          { value: 'item', label: 'Device' },
          { value: 'sim', label: 'SIM' },
        ],
        defaultValue: 'item',
        required: true,
      },
      {
        key: 'siteId',
        label: 'Site',
        type: 'entity',
        entity: 'siteId',
        required: true,
      },
      {
        key: 'model',
        label: 'Model',
        required: false,
        requiredWhen: { field: 'kind', equals: 'item', unlessField: 'deviceId' },
        hint: 'Used when provisioning the telematics device.',
      },
      { key: 'sku', label: 'SKU', required: false },
      {
        key: 'serial',
        label: 'Serial',
        required: false,
        requiredWhen: { field: 'kind', equals: 'item', unlessField: 'deviceId' },
      },
      {
        key: 'imei',
        label: 'IMEI',
        required: false,
        requiredWhen: { field: 'kind', equals: 'item', unlessField: 'deviceId' },
      },
      {
        key: 'iccid',
        label: 'ICCID',
        required: false,
        requiredWhen: { field: 'kind', equals: 'sim' },
      },
      { key: 'msisdn', label: 'MSISDN', required: false },
      { key: 'carrier', label: 'Carrier', required: false },
      {
        key: 'deviceId',
        label: 'Existing device',
        type: 'entity',
        entity: 'deviceId',
        required: false,
        hint: 'Optional. Leave empty to find-or-provision by IMEI.',
      },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false, wide: true },
    ],
  },
  warranties: {
    id: 'warranties',
    title: 'Add warranty',
    submitLabel: 'Create',
    fields: [
      {
        key: 'deviceId',
        label: 'Device',
        type: 'entity',
        entity: 'deviceId',
        required: true,
      },
      {
        key: 'startsAt',
        label: 'Starts',
        type: 'date',
        required: true,
        defaultValue: dateOffset(0),
      },
      {
        key: 'endsAt',
        label: 'Ends',
        type: 'date',
        required: true,
        defaultValue: dateOffset(365),
      },
      { key: 'provider', label: 'Provider', required: false },
      { key: 'terms', label: 'Terms', type: 'textarea', required: false, wide: true },
    ],
  },
  rma: {
    id: 'rma',
    title: 'Open RMA',
    submitLabel: 'Open',
    fields: [
      {
        key: 'deviceId',
        label: 'Device',
        type: 'entity',
        entity: 'deviceId',
        required: true,
      },
      {
        key: 'warrantyId',
        label: 'Warranty',
        type: 'entity',
        entity: 'warrantyId',
        required: false,
      },
      { key: 'reason', label: 'Reason', type: 'textarea', required: true, wide: true },
      {
        key: 'costAmount',
        label: 'Cost',
        type: 'number',
        required: false,
        defaultValue: '0',
      },
      currencyField(),
      { key: 'notes', label: 'Notes', type: 'textarea', required: false, wide: true },
    ],
  },
  tickets: {
    id: 'tickets',
    title: 'Open support ticket',
    submitLabel: 'Open',
    fields: [
      { key: 'subject', label: 'Subject', required: true },
      { key: 'description', label: 'Description', type: 'textarea', required: true, wide: true },
      {
        key: 'severity',
        label: 'Severity',
        type: 'select',
        options: [
          { value: 'low', label: 'Low' },
          { value: 'medium', label: 'Medium' },
          { value: 'high', label: 'High' },
          { value: 'critical', label: 'Critical' },
        ],
        defaultValue: 'medium',
        required: true,
      },
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        required: false,
      },
      {
        key: 'deviceId',
        label: 'Device',
        type: 'entity',
        entity: 'deviceId',
        required: false,
      },
      {
        key: 'assigneeUserId',
        label: 'Assignee',
        type: 'entity',
        entity: 'userId',
        required: false,
      },
      {
        key: 'slaDueAt',
        label: 'SLA due',
        type: 'datetime',
        required: false,
      },
    ],
  },
  immobilizeRequests: {
    id: 'immobilizeRequests',
    title: 'Request immobilize',
    description:
      'The vehicle must be stationary (speed 0). Moving vehicles are rejected. Commands go through the immobilize worker.',
    submitLabel: 'Submit request',
    fields: [
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        required: true,
        section: 'Request',
      },
      {
        key: 'agreementId',
        label: 'Related agreement',
        type: 'entity',
        entity: 'rentalAgreementId',
        required: false,
        section: 'Request',
      },
      {
        key: 'reason',
        label: 'Reason',
        type: 'textarea',
        required: true,
        wide: true,
        section: 'Request',
        placeholder: 'Why this vehicle should be immobilized…',
      },
    ],
  },
  rentalCustomers: {
    id: 'rentalCustomers',
    title: 'Add rental customer',
    description: 'Identity, contact details, and licence information for a renter.',
    submitLabel: 'Create customer',
    fields: [
      {
        key: 'name',
        label: 'Full name',
        placeholder: 'e.g. Sara El Fassi',
        required: true,
        section: 'Identity',
      },
      {
        key: 'nationalId',
        label: 'National ID',
        placeholder: 'CIN / passport',
        required: false,
        section: 'Identity',
      },
      {
        key: 'licenseNo',
        label: 'Driving licence',
        placeholder: 'Licence number',
        required: false,
        section: 'Identity',
      },
      {
        key: 'email',
        label: 'Email',
        type: 'email',
        placeholder: 'name@example.com',
        required: false,
        section: 'Contact',
      },
      {
        key: 'phone',
        label: 'Phone',
        placeholder: '+212 6 …',
        required: false,
        section: 'Contact',
      },
      checkboxField('blacklisted', 'Blacklisted', false, {
        section: 'Trust',
        hint: 'Block this renter from new agreements.',
      }),
      {
        key: 'docsNotes',
        label: 'Document notes',
        type: 'textarea',
        required: false,
        wide: true,
        section: 'Trust',
        placeholder: 'Licence copies, deposit receipts, KYC notes…',
      },
      {
        key: 'notes',
        label: 'Internal notes',
        type: 'textarea',
        required: false,
        wide: true,
        section: 'Trust',
      },
    ],
  },
  rentalRatePlans: {
    id: 'rentalRatePlans',
    title: 'Add rate plan',
    description: 'Daily, hourly, and mileage pricing used when charging an agreement.',
    submitLabel: 'Create plan',
    fields: [
      {
        key: 'name',
        label: 'Plan name',
        placeholder: 'e.g. Compact daily',
        required: true,
        section: 'Plan',
      },
      { ...currencyField(undefined, 'Plan') },
      {
        key: 'dailyAmount',
        label: 'Daily rate',
        type: 'number',
        defaultValue: '0',
        hint: amountHint,
        section: 'Rates',
      },
      {
        key: 'hourlyAmount',
        label: 'Hourly rate',
        type: 'number',
        defaultValue: '0',
        hint: amountHint,
        section: 'Rates',
      },
      {
        key: 'perKmAmount',
        label: 'Per kilometre',
        type: 'number',
        defaultValue: '0',
        hint: amountHint,
        section: 'Mileage',
      },
      {
        key: 'includedKmPerDay',
        label: 'Included km / day',
        type: 'number',
        defaultValue: '0',
        section: 'Mileage',
      },
      {
        key: 'overtimeAmount',
        label: 'Overtime',
        type: 'number',
        defaultValue: '0',
        hint: amountHint,
        section: 'Extras',
      },
      {
        key: 'excessKmAmount',
        label: 'Excess km',
        type: 'number',
        defaultValue: '0',
        hint: amountHint,
        section: 'Extras',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        section: 'Extras',
      },
    ],
  },
  rentalAgreements: {
    id: 'rentalAgreements',
    title: 'New agreement',
    description: 'Draft a rental against a customer, vehicle, and rate plan.',
    submitLabel: 'Create draft',
    fields: [
      {
        key: 'customerId',
        label: 'Customer',
        type: 'entity',
        entity: 'rentalCustomerId',
        required: true,
        section: 'Parties',
      },
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        required: false,
        section: 'Parties',
      },
      {
        key: 'ratePlanId',
        label: 'Rate plan',
        type: 'entity',
        entity: 'rentalRatePlanId',
        required: false,
        section: 'Parties',
      },
      {
        key: 'branchId',
        label: 'Branch',
        type: 'entity',
        entity: 'branchId',
        required: false,
        section: 'Parties',
      },
      {
        key: 'startAt',
        label: 'Start',
        type: 'datetime',
        required: false,
        defaultValue: datetimeOffset(0),
        section: 'Schedule',
      },
      {
        key: 'endAt',
        label: 'End',
        type: 'datetime',
        required: false,
        defaultValue: datetimeOffset(3),
        section: 'Schedule',
      },
      {
        key: 'depositAmount',
        label: 'Deposit',
        type: 'number',
        defaultValue: '0',
        hint: amountHint,
        section: 'Terms',
      },
      { ...currencyField(undefined, 'Terms') },
      {
        key: 'mileageLimitKm',
        label: 'Mileage limit (km)',
        type: 'number',
        required: false,
        placeholder: 'Leave empty for unlimited',
        section: 'Terms',
      },
      {
        key: 'overdueGraceMinutes',
        label: 'Overdue grace (minutes)',
        type: 'number',
        defaultValue: '60',
        hint: 'Minutes after the scheduled end before the agreement is overdue.',
        section: 'Terms',
      },
      {
        key: 'geofenceIds',
        label: 'Allowed geofences',
        type: 'entity',
        entity: 'geofenceId',
        multiple: true,
        required: false,
        wide: true,
        section: 'Limits',
        hint: 'Optional movement corridor. Leave empty to allow any area.',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        section: 'Limits',
      },
    ],
  },
  schoolStudents: {
    id: 'schoolStudents',
    title: 'Add student',
    description: 'Roster a student for school transport, including grade and medical notes.',
    submitLabel: 'Create student',
    fields: [
      {
        key: 'firstName',
        label: 'First name',
        placeholder: 'e.g. Amine',
        required: true,
        section: 'Student',
      },
      {
        key: 'lastName',
        label: 'Last name',
        placeholder: 'e.g. Benali',
        required: true,
        section: 'Student',
      },
      {
        key: 'externalRef',
        label: 'School ID',
        placeholder: 'SIS / student number',
        required: false,
        section: 'Class',
      },
      {
        key: 'grade',
        label: 'Grade',
        placeholder: 'e.g. 4',
        required: false,
        section: 'Class',
      },
      {
        key: 'className',
        label: 'Class',
        placeholder: 'e.g. 4B',
        required: false,
        section: 'Class',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'inactive', label: 'Inactive' },
        ],
        defaultValue: 'active',
        section: 'Class',
      },
      {
        key: 'medicalNotes',
        label: 'Medical notes',
        type: 'textarea',
        required: false,
        wide: true,
        section: 'Care',
        hint: 'Allergies, mobility, or other notes for dispatch. Sharing with drivers is controlled in transport settings.',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        section: 'Care',
      },
    ],
  },
  schoolGuardians: {
    id: 'schoolGuardians',
    title: 'Add guardian',
    description: 'Parent or carer contact, plus how they should be notified.',
    submitLabel: 'Create guardian',
    fields: [
      {
        key: 'name',
        label: 'Name',
        placeholder: 'e.g. Nadia Benali',
        required: true,
        section: 'Contact',
      },
      {
        key: 'email',
        label: 'Email',
        type: 'email',
        placeholder: 'name@example.com',
        required: false,
        section: 'Contact',
      },
      {
        key: 'phone',
        label: 'Phone',
        placeholder: '+212 6 …',
        required: false,
        section: 'Contact',
      },
      checkboxField('notifyEmail', 'Email alerts', true, { section: 'Notifications' }),
      checkboxField('notifySms', 'SMS alerts', false, { section: 'Notifications' }),
      checkboxField('notifyPush', 'Push alerts', true, {
        section: 'Notifications',
        hint: 'Push requires the parent app to be installed.',
      }),
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        section: 'Notifications',
      },
    ],
  },
  schoolRoutes: {
    id: 'schoolRoutes',
    title: 'Add route',
    description: 'Create a named inbound or outbound run. Stops are placed on the map after save.',
    submitLabel: 'Create route',
    fields: [
      {
        key: 'name',
        label: 'Route name',
        placeholder: 'e.g. North morning',
        required: true,
        section: 'Route',
      },
      {
        key: 'code',
        label: 'Code',
        placeholder: 'e.g. N-AM',
        required: false,
        section: 'Route',
      },
      {
        key: 'direction',
        label: 'Direction',
        type: 'select',
        options: [
          { value: 'outbound', label: 'Outbound — home to school' },
          { value: 'inbound', label: 'Inbound — school to home' },
        ],
        defaultValue: 'outbound',
        section: 'Route',
      },
      checkboxField('active', 'Active', true, { section: 'Route' }),
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        section: 'Route',
      },
    ],
  },
  schoolAssignments: {
    id: 'schoolAssignments',
    title: 'New assignment',
    description: 'Assign a vehicle and driver to a route for a date range.',
    submitLabel: 'Create assignment',
    fields: [
      {
        key: 'routeId',
        label: 'Route',
        type: 'entity',
        entity: 'schoolRouteId',
        required: true,
        section: 'Assignment',
      },
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        required: false,
        section: 'Assignment',
      },
      {
        key: 'driverId',
        label: 'Driver',
        type: 'entity',
        entity: 'driverId',
        required: false,
        section: 'Assignment',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'inactive', label: 'Inactive' },
        ],
        defaultValue: 'active',
        section: 'Assignment',
      },
      {
        key: 'effectiveFrom',
        label: 'Effective from',
        type: 'date',
        required: false,
        section: 'Window',
      },
      {
        key: 'effectiveTo',
        label: 'Effective to',
        type: 'date',
        required: false,
        section: 'Window',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        section: 'Window',
      },
    ],
  },
  branches: {
    id: 'branches',
    title: 'Add branch',
    submitLabel: 'Create branch',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'code', label: 'Code', required: false },
      { key: 'address', label: 'Address', required: false, wide: true },
      { key: 'city', label: 'City', required: false },
      { key: 'contact', label: 'Contact', required: false },
      {
        key: 'lat',
        label: 'Depot latitude',
        type: 'number',
        required: false,
        hint: 'WGS84 — used for return-to-depot ETA',
      },
      {
        key: 'lng',
        label: 'Depot longitude',
        type: 'number',
        required: false,
        hint: 'WGS84 — pair with latitude',
      },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false, wide: true },
    ],
  },
  roles: {
    id: 'roles',
    title: 'Create custom role',
    submitLabel: 'Create role',
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'description',
        label: 'Description',
        type: 'textarea',
        required: false,
        wide: true,
      },
      {
        key: 'permissions',
        label: 'Permissions',
        type: 'textarea',
        required: true,
        wide: true,
        hint: 'Comma-separated keys: vehicles.read, vehicles.write, drivers.read, drivers.write, jobs.read, jobs.write, work_orders.read, work_orders.write, work_orders.approve, catalog.write, users.admin, branches.admin, roles.admin',
        placeholder: 'vehicles.read, vehicles.write',
      },
    ],
  },
  maintenanceVendors: {
    id: 'maintenanceVendors',
    title: 'Add vendor',
    submitLabel: 'Create vendor',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'contact', label: 'Contact', required: false },
      { key: 'phone', label: 'Phone', required: false },
      { key: 'email', label: 'Email', type: 'email', required: false },
      { key: 'address', label: 'Address', required: false, wide: true },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false, wide: true },
    ],
  },
  maintenanceTemplates: {
    id: 'maintenanceTemplates',
    title: 'Add service template',
    submitLabel: 'Create template',
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'serviceType',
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
        key: 'intervalDays',
        label: 'Interval (days)',
        type: 'number',
        defaultValue: '90',
        required: false,
      },
      {
        key: 'intervalKm',
        label: 'Interval (km)',
        type: 'number',
        required: false,
      },
      {
        key: 'intervalHours',
        label: 'Interval (engine hours)',
        type: 'number',
        required: false,
      },
      {
        key: 'defaultVendorId',
        label: 'Default vendor',
        type: 'entity',
        entity: 'vendorId',
        required: false,
      },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false, wide: true },
      {
        key: 'active',
        label: 'Active',
        type: 'select',
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
        defaultValue: 'true',
      },
    ],
  },
  complianceDocTypes: {
    id: 'complianceDocTypes',
    title: 'Add document type',
    submitLabel: 'Create type',
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'entityType',
        label: 'Entity type',
        type: 'select',
        options: entityTypeOpts,
        defaultValue: 'vehicle',
        required: true,
      },
      {
        key: 'required',
        label: 'Required',
        type: 'select',
        options: [
          { value: 'false', label: 'Optional' },
          { value: 'true', label: 'Required' },
        ],
        defaultValue: 'false',
      },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false, wide: true },
    ],
  },
  maintenanceReminders: {
    id: 'maintenanceReminders',
    title: 'Configure reminders',
    submitLabel: 'Save settings',
    fields: [
      {
        key: 'daysBefore',
        label: 'Days before due',
        type: 'number',
        defaultValue: '7',
        required: true,
      },
      {
        key: 'recipients',
        label: 'Recipients',
        type: 'textarea',
        required: false,
        wide: true,
        hint: 'Comma or newline separated emails.',
      },
      {
        key: 'active',
        label: 'Active',
        type: 'select',
        options: [
          { value: 'true', label: 'On' },
          { value: 'false', label: 'Off' },
        ],
        defaultValue: 'true',
      },
    ],
  },
  driverReminders: {
    id: 'driverReminders',
    title: 'Configure expiry reminders',
    submitLabel: 'Save settings',
    fields: [
      {
        key: 'daysBefore',
        label: 'Days before expiry',
        type: 'number',
        defaultValue: '7',
        required: true,
      },
      {
        key: 'recipients',
        label: 'Recipients',
        type: 'textarea',
        required: false,
        wide: true,
        hint: 'Comma or newline separated emails.',
      },
      {
        key: 'active',
        label: 'Active',
        type: 'select',
        options: [
          { value: 'true', label: 'On' },
          { value: 'false', label: 'Off' },
        ],
        defaultValue: 'true',
      },
    ],
  },
  schoolSettings: {
    id: 'schoolSettings',
    title: 'Transport settings',
    description:
      'How school runs locate the bus, how precise parent tracking is, and when safety alerts fire.',
    submitLabel: 'Save settings',
    fields: [
      {
        key: 'positionSource',
        label: 'Position source',
        type: 'select',
        options: [
          { value: 'hybrid', label: 'Hybrid — tracker + phone (prefer fresher tracker)' },
          { value: 'tracker', label: 'Tracker only — reject phone GPS' },
          { value: 'phone', label: 'Phone GPS only' },
        ],
        defaultValue: 'hybrid',
        required: true,
        section: 'Location',
        hint: 'Phone GPS uses the driver app when allowed. Per-vehicle override is on Edit vehicle.',
      },
      {
        key: 'precisionM',
        label: 'Live precision (m)',
        type: 'number',
        defaultValue: '50',
        hint: 'Parent live location is snapped to this radius.',
        section: 'Location',
      },
      checkboxField('shareMedicalWithDriver', 'Share medical notes with driver', false, {
        section: 'Privacy',
        hint: 'When off, medical notes stay admin-only.',
      }),
      checkboxField('autoBoard', 'Auto-board on geofence', false, {
        section: 'Privacy',
        hint: 'Reserved — drivers still confirm boarding in the MVP.',
      }),
      {
        key: 'corridorRadiusM',
        label: 'Route corridor (m)',
        type: 'number',
        defaultValue: '200',
        hint: 'Alert school_route_deviation when the bus is farther than this from the stop polyline.',
        section: 'Safety',
      },
      {
        key: 'arrivalImminentM',
        label: 'Arrival imminent (m)',
        type: 'number',
        defaultValue: '500',
        hint: 'Parent push when the bus is within this distance of a waiting student’s stop.',
        section: 'Safety',
      },
      checkboxField('notifyParentOnDeviation', 'Notify parents on deviation', false, {
        section: 'Safety',
        hint: 'When off, only ops and the driver are notified.',
      }),
    ],
  },
  schoolCalendar: {
    id: 'schoolCalendar',
    title: 'Add calendar exception',
    description: 'Cancel service for a holiday or switch a day to an alternate route.',
    submitLabel: 'Create exception',
    fields: [
      {
        key: 'date',
        label: 'Date',
        type: 'date',
        required: true,
        section: 'Exception',
      },
      {
        key: 'kind',
        label: 'Kind',
        type: 'select',
        options: [
          { value: 'no_service', label: 'No service (holiday)' },
          { value: 'alt_route', label: 'Alternate route' },
        ],
        defaultValue: 'no_service',
        required: true,
        section: 'Exception',
      },
      {
        key: 'name',
        label: 'Label',
        placeholder: 'e.g. Eid al-Fitr',
        required: false,
        section: 'Exception',
      },
      {
        key: 'routeId',
        label: 'Affected route',
        type: 'entity',
        entity: 'schoolRouteId',
        required: false,
        hint: 'Leave empty to apply a no-service day to all routes.',
        section: 'Routing',
      },
      {
        key: 'altRouteId',
        label: 'Alternate route',
        type: 'entity',
        entity: 'schoolRouteId',
        required: false,
        hint: 'Required when kind is alternate route.',
        section: 'Routing',
      },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false, wide: true, section: 'Routing' },
    ],
  },
  rentalAvailability: {
    id: 'rentalAvailability',
    title: 'Block vehicle',
    description: 'Mark a vehicle unavailable for maintenance or an operational hold.',
    submitLabel: 'Create block',
    fields: [
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        required: true,
        section: 'Block',
      },
      {
        key: 'kind',
        label: 'Kind',
        type: 'select',
        options: [
          { value: 'maintenance', label: 'Maintenance' },
          { value: 'blocked', label: 'Blocked' },
        ],
        defaultValue: 'blocked',
        required: true,
        section: 'Block',
      },
      {
        key: 'startAt',
        label: 'From',
        type: 'datetime',
        defaultValue: datetimeOffset(0, 9, 0),
        required: true,
        section: 'Window',
      },
      {
        key: 'endAt',
        label: 'To',
        type: 'datetime',
        defaultValue: datetimeOffset(1, 18, 0),
        required: true,
        section: 'Window',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        section: 'Window',
      },
    ],
  },
  retention: {
    id: 'retention',
    title: 'Data retention',
    description:
      'Per-tenant position retention for prune-telemetry. Legal hold skips prune for this org.',
    submitLabel: 'Save settings',
    fields: [
      {
        key: 'retentionDays',
        label: 'Retention days',
        type: 'number',
        defaultValue: '90',
        required: true,
        hint: 'Between 7 and 365. Timescale may still drop chunks at the cluster ceiling.',
      },
      {
        key: 'legalHold',
        label: 'Legal hold',
        type: 'select',
        options: [
          { value: 'false', label: 'Off — allow prune' },
          { value: 'true', label: 'On — skip prune' },
        ],
        defaultValue: 'false',
      },
    ],
  },
  driverTraining: {
    id: 'driverTraining',
    title: 'Add training',
    submitLabel: 'Add training',
    fields: [
      {
        key: 'driverId',
        label: 'Driver',
        type: 'entity',
        entity: 'driverId',
        required: true,
      },
      { key: 'courseName', label: 'Course name', required: true },
      { key: 'provider', label: 'Provider', required: false },
      {
        key: 'completedAt',
        label: 'Completed at',
        type: 'date',
        required: false,
      },
      {
        key: 'expiresAt',
        label: 'Expires at',
        type: 'date',
        required: false,
      },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false, wide: true },
    ],
  },
  driverIncidents: {
    id: 'driverIncidents',
    title: 'Log incident',
    submitLabel: 'Log incident',
    fields: [
      {
        key: 'driverId',
        label: 'Driver',
        type: 'entity',
        entity: 'driverId',
        required: true,
      },
      {
        key: 'occurredAt',
        label: 'Occurred at',
        type: 'date',
        required: false,
      },
      {
        key: 'severity',
        label: 'Severity',
        type: 'select',
        options: [
          { value: 'low', label: 'Low' },
          { value: 'medium', label: 'Medium' },
          { value: 'high', label: 'High' },
        ],
        defaultValue: 'medium',
        required: true,
      },
      { key: 'category', label: 'Category', required: true },
      {
        key: 'description',
        label: 'Description',
        type: 'textarea',
        required: false,
        wide: true,
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'open', label: 'Open' },
          { value: 'closed', label: 'Closed' },
        ],
        defaultValue: 'open',
      },
    ],
  },
  jobTemplates: {
    id: 'jobTemplates',
    title: 'New job template',
    description: 'Reusable pickup/delivery blueprint for dispatch.',
    submitLabel: 'Create template',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'customerName', label: 'Customer', required: false },
      {
        key: 'priority',
        label: 'Priority',
        type: 'select',
        options: priorityOpts,
        defaultValue: 'Medium',
      },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false, wide: true },
      {
        key: 'branchId',
        label: 'Branch',
        type: 'entity',
        entity: 'branchId',
        required: false,
      },
      {
        key: 'requiredPayloadKg',
        label: 'Required payload (kg)',
        type: 'number',
        required: false,
      },
      {
        key: 'requiredLicenseClass',
        label: 'Required license class',
        required: false,
        hint: 'e.g. C, CE',
      },
      {
        key: 'stop1Address',
        label: 'Pickup address',
        required: true,
        wide: true,
      },
      {
        key: 'stop2Address',
        label: 'Delivery address',
        required: true,
        wide: true,
      },
      {
        key: 'stopsMap',
        label: 'Route on map',
        type: 'mapStops',
        required: true,
        wide: true,
        hint: 'Place both pickup (P) and delivery (D) pins.',
      },
      {
        key: 'active',
        label: 'Active',
        type: 'select',
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
        defaultValue: 'true',
      },
    ],
  },
  jobSchedules: {
    id: 'jobSchedules',
    title: 'New recurring schedule',
    submitLabel: 'Create schedule',
    fields: [
      {
        key: 'templateId',
        label: 'Template',
        type: 'entity',
        entity: 'jobTemplateId',
        required: true,
      },
      { key: 'name', label: 'Name', required: false },
      {
        key: 'intervalDays',
        label: 'Interval (days)',
        type: 'number',
        defaultValue: '7',
        required: true,
      },
      {
        key: 'nextRunAt',
        label: 'Next run',
        type: 'datetime',
        defaultValue: datetimeOffset(1, 8, 0),
        required: true,
      },
      {
        key: 'active',
        label: 'Active',
        type: 'select',
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
        defaultValue: 'true',
      },
    ],
  },
  jobFailureReasons: {
    id: 'jobFailureReasons',
    title: 'Add failure reason',
    submitLabel: 'Create reason',
    fields: [
      { key: 'code', label: 'Code', required: true, hint: 'Stable machine key, e.g. customer_absent' },
      { key: 'label', label: 'Label', required: true },
      {
        key: 'active',
        label: 'Active',
        type: 'select',
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
        defaultValue: 'true',
      },
    ],
  },
  jobImport: {
    id: 'jobImport',
    title: 'Import jobs (CSV)',
    description:
      'CSV headers: reference,customerName,priority,notes,pickupAddress,pickupLat,pickupLng,deliveryAddress,deliveryLat,deliveryLng,scheduledStart,requiredPayloadKg,requiredLicenseClass,branchId',
    submitLabel: 'Import',
    fields: [
      {
        key: 'file',
        label: 'CSV file',
        type: 'file',
        accept: '.csv,text/csv',
        required: true,
        wide: true,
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
    description: 'SKU catalogue entry. Capability flags and compatibility need hardware_catalog (Professional+).',
    submitLabel: 'Add model',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'manufacturer', label: 'Manufacturer', required: true },
      { key: 'protocol', label: 'Protocol', defaultValue: 'Ostoul-TCP' },
      { key: 'decoder', label: 'Decoder', required: false, defaultValue: '' },
      { key: 'firmwareCompat', label: 'Firmware compat', required: false, placeholder: 'e.g. 2.4.x' },
      {
        key: 'capCan',
        label: 'CAN',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: 'false',
      },
      {
        key: 'capFuelProbe',
        label: 'Fuel probe',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: 'false',
      },
      {
        key: 'capCamera',
        label: 'Camera',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: 'false',
      },
      {
        key: 'capTemp',
        label: 'Temperature',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: 'false',
      },
      {
        key: 'capIo',
        label: 'I/O',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: 'false',
      },
      {
        key: 'capBackupBattery',
        label: 'Backup battery',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: 'false',
      },
      {
        key: 'capImmobilize',
        label: 'Immobilize / engine stop',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: 'false',
        hint: 'Required for remote immobilize (Enterprise entitlement)',
      },
      {
        key: 'certifications',
        label: 'Certifications',
        required: false,
        placeholder: 'e.g. CE, ANRT (MA)',
        wide: true,
      },
      {
        key: 'protocolNotes',
        label: 'Protocol notes',
        type: 'textarea',
        required: false,
        wide: true,
      },
      {
        key: 'compatibilityRules',
        label: 'Compatibility rules (JSON)',
        type: 'textarea',
        required: false,
        defaultValue: '{}',
        placeholder: '{"minFirmware":"2.4.0","sim":"4G"}',
        hint: 'JSON object. Writing depth fields requires hardware_catalog.',
        wide: true,
      },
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
      {
        key: 'subject',
        label: 'Subject',
        required: true,
        placeholder: 'user:email | driver:id | student:id | guardian:id | tenant:id',
      },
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
    description: 'Location was set on the map. Add the site details.',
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
      {
        key: 'branchId',
        label: 'Branch',
        type: 'entity',
        entity: 'branchId',
        required: false,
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
      {
        key: 'metadataUrl',
        label: 'OIDC metadata URL',
        placeholder: 'https://…/.well-known/openid-configuration',
      },
      { key: 'clientId', label: 'Client ID' },
      { key: 'clientSecret', label: 'Client secret' },
      {
        key: 'redirectUri',
        label: 'Redirect URI',
        placeholder: 'https://app.example.com/',
      },
      {
        key: 'scimBaseUrl',
        label: 'SCIM base URL',
        placeholder: 'https://api.example.com/api/v1/scim/v2',
      },
      {
        key: 'defaultRole',
        label: 'JIT default role',
        type: 'select',
        options: [
          { value: 'Viewer', label: 'Viewer' },
          { value: 'Dispatcher', label: 'Dispatcher' },
          { value: 'Manager', label: 'Manager' },
          { value: 'Admin', label: 'Admin' },
        ],
        defaultValue: 'Viewer',
      },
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
      {
        key: 'file',
        label: 'File',
        type: 'file',
        required: true,
        accept: '.pdf,.png,.jpg,.jpeg,.webp,.doc,.docx',
        wide: true,
      },
    ],
  },
  'alert-rule': {
    id: 'alert-rule',
    title: 'New alert rule',
    description:
      'Choose a rule type and threshold. Seeded rules start paused — enable them when ready.',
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
        hint: alertRuleThresholdHint('overspeed'),
      },
      {
        key: 'active',
        label: 'State',
        type: 'select',
        options: [
          { value: 'true', label: 'Active' },
          { value: 'false', label: 'Paused' },
        ],
        defaultValue: 'false',
        hint: 'Paused rules do not generate alerts.',
      },
    ],
  },
  'tracking-link': {
    id: 'tracking-link',
    title: 'Share tracking link',
    description: 'Customers can open this link without signing in.',
    submitLabel: 'Create link',
    fields: [
      {
        key: 'visibilityHours',
        label: 'Visible for (hours)',
        type: 'select',
        required: true,
        defaultValue: '72',
        options: [
          { value: '24', label: '24 hours' },
          { value: '48', label: '48 hours' },
          { value: '72', label: '72 hours' },
          { value: '168', label: '7 days' },
        ],
      },
      {
        key: 'locationPrecisionM',
        label: 'Location precision',
        type: 'select',
        required: true,
        defaultValue: '200',
        options: [
          { value: '50', label: '≈ 50 m' },
          { value: '200', label: '≈ 200 m' },
          { value: '500', label: '≈ 500 m' },
        ],
      },
      {
        key: 'showVehicleApprox',
        label: 'Show approximate vehicle location',
        type: 'select',
        required: true,
        defaultValue: 'true',
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
      },
      {
        key: 'showPod',
        label: 'Show POD after delivery',
        type: 'select',
        required: true,
        defaultValue: 'true',
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
      },
      {
        key: 'label',
        label: 'Label (optional)',
        type: 'text',
        placeholder: 'Customer share',
        required: false,
      },
    ],
  },
  'report-schedule': {
    id: 'report-schedule',
    title: 'Report schedule',
    description:
      'Email a scheduled HTML report. Executive summary supports daily or weekly cadence. Maintenance costs uses a monthly cadence. Language is the default; override per recipient with |en, |fr, or |ar. PDF attachments are not available yet.',
    submitLabel: 'Save schedule',
    fields: [
      {
        key: 'template',
        label: 'Template',
        type: 'select',
        required: true,
        defaultValue: 'executive',
        options: [
          { value: 'executive', label: 'Executive summary' },
          { value: 'maintenance_monthly', label: 'Maintenance costs (monthly)' },
        ],
      },
      { key: 'name', label: 'Name', type: 'text', required: true, defaultValue: 'Weekly executive report' },
      {
        key: 'cadence',
        label: 'Cadence',
        type: 'select',
        required: true,
        defaultValue: 'weekly',
        options: [
          { value: 'weekly', label: 'Weekly' },
          { value: 'daily', label: 'Daily' },
          { value: 'monthly', label: 'Monthly' },
        ],
      },
      {
        key: 'dayOfWeek',
        label: 'Day of week (weekly only)',
        type: 'select',
        required: false,
        defaultValue: '1',
        options: [
          { value: '1', label: 'Monday' },
          { value: '2', label: 'Tuesday' },
          { value: '3', label: 'Wednesday' },
          { value: '4', label: 'Thursday' },
          { value: '5', label: 'Friday' },
          { value: '6', label: 'Saturday' },
          { value: '0', label: 'Sunday' },
        ],
      },
      {
        key: 'hourLocal',
        label: 'Hour (local)',
        type: 'select',
        required: true,
        defaultValue: '8',
        options: Array.from({ length: 24 }, (_, h) => ({
          value: String(h),
          label: `${String(h).padStart(2, '0')}:00`,
        })),
      },
      {
        key: 'timezone',
        label: 'Timezone',
        type: 'select',
        required: true,
        defaultValue: 'Africa/Casablanca',
        options: [
          { value: 'Africa/Casablanca', label: 'Africa/Casablanca' },
          { value: 'UTC', label: 'UTC' },
          { value: 'Europe/Paris', label: 'Europe/Paris' },
        ],
      },
      {
        key: 'locale',
        label: 'Default language',
        type: 'select',
        required: true,
        defaultValue: 'en',
        options: [
          { value: 'en', label: 'English' },
          { value: 'fr', label: 'Français' },
          { value: 'ar', label: 'العربية' },
        ],
      },
      {
        key: 'recipients',
        label: 'Recipients (one email per line)',
        type: 'textarea',
        required: true,
        wide: true,
        placeholder: 'ops@example.com\nmanager@example.com|fr\ncfo@example.com|ar',
      },
    ],
  },
};

export const editFormSpecs = {
  editVehicle: (defaults: {
    plate?: string;
    model?: string;
    vin?: string;
    classId?: string;
    groupId?: string;
    branchId?: string;
    fuelType?: string;
    year?: string;
    color?: string;
    notes?: string;
    schoolPositionSource?: string;
  }): FormSpec => ({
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
      { key: 'vin', label: 'VIN', required: false, defaultValue: defaults.vin ?? '' },
      {
        key: 'classId',
        label: 'Class',
        type: 'entity',
        entity: 'vehicleClass',
        required: false,
        defaultValue: defaults.classId ?? '',
      },
      {
        key: 'groupId',
        label: 'Group',
        type: 'entity',
        entity: 'vehicleGroup',
        required: false,
        defaultValue: defaults.groupId ?? '',
      },
      {
        key: 'branchId',
        label: 'Branch',
        type: 'entity',
        entity: 'branchId',
        required: false,
        defaultValue: defaults.branchId ?? '',
      },
      {
        key: 'fuelType',
        label: 'Fuel type',
        type: 'select',
        options: fuelOpts,
        required: false,
        defaultValue: defaults.fuelType ?? '',
      },
      {
        key: 'year',
        label: 'Year',
        type: 'number',
        required: false,
        defaultValue: defaults.year ?? '',
      },
      { key: 'color', label: 'Color', required: false, defaultValue: defaults.color ?? '' },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
      {
        key: 'schoolPositionSource',
        label: 'School position source override',
        type: 'select',
        options: [
          { value: '', label: 'Tenant default' },
          { value: 'hybrid', label: 'Hybrid' },
          { value: 'tracker', label: 'Tracker only' },
          { value: 'phone', label: 'Phone GPS only' },
        ],
        required: false,
        defaultValue: defaults.schoolPositionSource ?? '',
        hint: 'Optional override for school_transport (tenant default stays hybrid — D3).',
      },
      {
        key: 'photo',
        label: 'Photo',
        type: 'image',
        required: false,
        accept: 'image/jpeg,image/png,image/webp',
        wide: true,
      },
    ],
  }),
  editSchoolCalendarException: (defaults: {
    date?: string;
    kind?: string;
    routeId?: string;
    altRouteId?: string;
    name?: string;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-school-calendar',
    title: 'Edit calendar exception',
    submitLabel: 'Save',
    fields: [
      {
        key: 'date',
        label: 'Date',
        type: 'date',
        required: true,
        defaultValue: defaults.date ?? '',
      },
      {
        key: 'kind',
        label: 'Kind',
        type: 'select',
        options: [
          { value: 'no_service', label: 'No service (holiday)' },
          { value: 'alt_route', label: 'Alternate route' },
        ],
        defaultValue: defaults.kind || 'no_service',
        required: true,
      },
      {
        key: 'routeId',
        label: 'Route',
        type: 'entity',
        entity: 'schoolRouteId',
        required: false,
        defaultValue: defaults.routeId ?? '',
      },
      {
        key: 'altRouteId',
        label: 'Alternate route',
        type: 'entity',
        entity: 'schoolRouteId',
        required: false,
        defaultValue: defaults.altRouteId ?? '',
      },
      {
        key: 'name',
        label: 'Name',
        required: false,
        defaultValue: defaults.name ?? '',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
    ],
  }),
  editRentalBlock: (defaults: {
    vehicleId?: string;
    kind?: string;
    startAt?: string;
    endAt?: string;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-rental-block',
    title: 'Edit availability block',
    submitLabel: 'Save',
    fields: [
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        required: true,
        defaultValue: defaults.vehicleId ?? '',
      },
      {
        key: 'kind',
        label: 'Kind',
        type: 'select',
        options: [
          { value: 'maintenance', label: 'Maintenance' },
          { value: 'blocked', label: 'Blocked' },
        ],
        defaultValue: defaults.kind || 'blocked',
        required: true,
      },
      {
        key: 'startAt',
        label: 'From',
        type: 'datetime',
        required: true,
        defaultValue: defaults.startAt
          ? toDateTimeLocalValue(defaults.startAt)
          : datetimeOffset(0, 9, 0),
      },
      {
        key: 'endAt',
        label: 'To',
        type: 'datetime',
        required: true,
        defaultValue: defaults.endAt
          ? toDateTimeLocalValue(defaults.endAt)
          : datetimeOffset(1, 18, 0),
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
    ],
  }),
  editJob: (defaults: {
    reference?: string;
    customerName?: string;
    priority?: string;
    notes?: string;
    pickupAddress?: string;
    deliveryAddress?: string;
    pickup?: { lat: number; lng: number };
    delivery?: { lat: number; lng: number };
  }): FormSpec => ({
    id: 'edit-job',
    title: 'Edit job',
    description: 'Update details and move pickup / delivery on the map.',
    submitLabel: 'Save changes',
    fields: [
      {
        key: 'reference',
        label: 'Reference',
        required: false,
        defaultValue: defaults.reference ?? '',
      },
      {
        key: 'customerName',
        label: 'Customer',
        required: true,
        defaultValue: defaults.customerName ?? '',
      },
      {
        key: 'priority',
        label: 'Priority',
        type: 'select',
        options: priorityOpts,
        defaultValue: defaults.priority || 'Medium',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        defaultValue: defaults.notes ?? '',
      },
      {
        key: 'stop1Address',
        label: 'Pickup address',
        required: true,
        wide: true,
        defaultValue: defaults.pickupAddress ?? '',
      },
      {
        key: 'stop2Address',
        label: 'Delivery address',
        required: true,
        wide: true,
        defaultValue: defaults.deliveryAddress ?? '',
      },
      {
        key: 'stopsMap',
        label: 'Route on map',
        type: 'mapStops',
        required: true,
        wide: true,
        hint: 'Re-place pickup (P) and delivery (D) pins to move locations.',
        defaultValue: serializeMapStopsValue({
          pickup: defaults.pickup,
          delivery: defaults.delivery,
        }),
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
    title: 'Create work order',
    description: defaults.plate
      ? `Work order for ${defaults.plate}`
      : undefined,
    submitLabel: 'Create',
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
      {
        key: 'odometerDue',
        label: 'Odometer due (km)',
        type: 'number',
      },
      {
        key: 'meterIntervalKm',
        label: 'Meter interval (km)',
        type: 'number',
      },
      {
        key: 'blocksDispatch',
        label: 'Blocks dispatch',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: 'true',
      },
    ],
  }),
  hitchAsset: (defaults?: { vehicleId?: string }): FormSpec => ({
    id: 'hitch-asset',
    title: 'Hitch trailer',
    submitLabel: 'Hitch',
    fields: [
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        required: true,
        defaultValue: defaults?.vehicleId ?? '',
      },
      {
        key: 'assetId',
        label: 'Asset / trailer',
        type: 'entity',
        entity: 'asset',
        required: true,
      },
    ],
  }),
  dvir: (opts?: {
    vehicleId?: string;
    templates?: Array<{ value: string; label: string }>;
  }): FormSpec => ({
    id: 'dvir',
    title: 'Pre-trip DVIR',
    submitLabel: 'Submit DVIR',
    fields: [
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        required: true,
        defaultValue: opts?.vehicleId ?? '',
      },
      {
        key: 'templateId',
        label: 'Template',
        type: 'select',
        options: opts?.templates?.length
          ? opts.templates
          : [{ value: '', label: 'None' }],
        defaultValue: '',
        required: false,
      },
      {
        key: 'status',
        label: 'Result',
        type: 'select',
        options: [
          { value: 'passed', label: 'Passed' },
          { value: 'failed', label: 'Failed' },
        ],
        defaultValue: 'passed',
        required: true,
      },
      {
        key: 'defectSeverity',
        label: 'Worst defect severity',
        type: 'select',
        options: [
          { value: '', label: 'None' },
          { value: 'minor', label: 'Minor' },
          { value: 'major', label: 'Major' },
          { value: 'out_of_service', label: 'Out of service' },
        ],
        defaultValue: '',
        required: false,
      },
      {
        key: 'defectItem',
        label: 'Defect item',
        placeholder: 'e.g. Brakes',
        required: false,
      },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false },
    ],
  }),
  editAlertRule: (defaults: {
    name?: string;
    ruleType?: string;
    threshold?: string;
    active?: boolean;
  }): FormSpec => ({
    id: 'edit-alert-rule',
    title: 'Edit alert rule',
    submitLabel: 'Save changes',
    fields: [
      {
        key: 'name',
        label: 'Name',
        required: true,
        defaultValue: defaults.name ?? '',
      },
      {
        key: 'ruleType',
        label: 'Rule type',
        type: 'select',
        options: ruleTypeOpts,
        defaultValue: defaults.ruleType ?? 'overspeed',
        required: true,
      },
      {
        key: 'threshold',
        label: 'Threshold',
        type: 'number',
        defaultValue: defaults.threshold ?? '120',
        required: true,
        hint: alertRuleThresholdHint(defaults.ruleType ?? 'overspeed'),
      },
      {
        key: 'active',
        label: 'State',
        type: 'select',
        options: [
          { value: 'true', label: 'Active' },
          { value: 'false', label: 'Paused' },
        ],
        defaultValue: defaults.active ? 'true' : 'false',
        hint: 'Paused rules stop generating alerts immediately.',
      },
    ],
  }),
  editDriver: (defaults: {
    name?: string;
    phone?: string;
    email?: string;
    employeeId?: string;
    employmentStatus?: string;
    license?: string;
    licenseClass?: string;
    licenseNumber?: string;
    licenseExpiry?: string;
    hireDate?: string;
    notes?: string;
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
        key: 'email',
        label: 'Email',
        type: 'email',
        required: false,
        defaultValue: defaults.email ?? '',
      },
      {
        key: 'employeeId',
        label: 'Employee ID',
        required: false,
        defaultValue: defaults.employeeId ?? '',
      },
      {
        key: 'employmentStatus',
        label: 'Employment status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'on_leave', label: 'On leave' },
          { value: 'terminated', label: 'Terminated' },
          { value: 'contractor', label: 'Contractor' },
        ],
        defaultValue: defaults.employmentStatus || 'active',
      },
      {
        key: 'license',
        label: 'License status',
        type: 'select',
        options: licenseOpts,
        defaultValue: defaults.license || 'valid',
      },
      {
        key: 'licenseClass',
        label: 'License class',
        required: false,
        defaultValue: defaults.licenseClass ?? '',
      },
      {
        key: 'licenseNumber',
        label: 'License number',
        required: false,
        defaultValue: defaults.licenseNumber ?? '',
      },
      {
        key: 'licenseExpiry',
        label: 'License expiry',
        type: 'date',
        required: false,
        defaultValue: defaults.licenseExpiry ?? '',
      },
      {
        key: 'hireDate',
        label: 'Hire date',
        type: 'date',
        required: false,
        defaultValue: defaults.hireDate ?? '',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
      {
        key: 'photo',
        label: 'Photo',
        type: 'image',
        required: false,
        accept: 'image/jpeg,image/png,image/webp',
        wide: true,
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
  assignDevice: (): FormSpec => ({
    id: 'assign-device',
    title: 'Assign to vehicle',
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
  editSite: (defaults: {
    name?: string;
    type?: string;
    address?: string;
    city?: string;
    contact?: string;
    hours?: string;
    branchId?: string;
  }): FormSpec => ({
    id: 'edit-site',
    title: 'Edit site',
    submitLabel: 'Save changes',
    fields: [
      {
        key: 'name',
        label: 'Name',
        required: true,
        defaultValue: defaults.name ?? '',
      },
      {
        key: 'type',
        label: 'Type',
        type: 'select',
        options: siteTypeOpts,
        defaultValue: defaults.type ?? 'depot',
      },
      {
        key: 'address',
        label: 'Address',
        required: true,
        wide: true,
        defaultValue: defaults.address ?? '',
      },
      {
        key: 'city',
        label: 'City',
        required: true,
        defaultValue: defaults.city ?? '',
      },
      {
        key: 'contact',
        label: 'Contact',
        defaultValue: defaults.contact ?? '',
      },
      {
        key: 'hours',
        label: 'Hours',
        defaultValue: defaults.hours ?? '',
      },
      {
        key: 'branchId',
        label: 'Branch',
        type: 'entity',
        entity: 'branchId',
        required: false,
        defaultValue: defaults.branchId ?? '',
      },
    ],
  }),
  editSso: (defaults: {
    name?: string;
    protocol?: string;
    domain?: string;
    scimBaseUrl?: string;
    defaultRole?: string;
  }): FormSpec => ({
    id: 'edit-sso',
    title: 'Edit SSO connection',
    submitLabel: 'Save changes',
    fields: [
      {
        key: 'name',
        label: 'Name',
        required: true,
        defaultValue: defaults.name ?? '',
      },
      {
        key: 'protocol',
        label: 'Protocol',
        type: 'select',
        options: protocolOpts,
        defaultValue: defaults.protocol ?? 'OIDC',
      },
      {
        key: 'domain',
        label: 'Domain',
        placeholder: 'example.com',
        defaultValue: defaults.domain ?? '',
      },
      {
        key: 'scimBaseUrl',
        label: 'SCIM base URL',
        placeholder: 'https://api.example.com/api/v1/scim/v2',
        defaultValue: defaults.scimBaseUrl ?? '',
      },
      {
        key: 'defaultRole',
        label: 'JIT default role',
        type: 'select',
        options: [
          { value: 'Viewer', label: 'Viewer' },
          { value: 'Dispatcher', label: 'Dispatcher' },
          { value: 'Manager', label: 'Manager' },
          { value: 'Admin', label: 'Admin' },
        ],
        defaultValue: defaults.defaultRole ?? 'Viewer',
      },
    ],
  }),
  editAsset: (defaults: {
    name?: string;
    type?: string;
    site?: string;
    status?: string;
    plate?: string;
    assignedVehicle?: string;
    serial?: string;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-asset',
    title: 'Edit asset',
    submitLabel: 'Save',
    fields: [
      { key: 'name', label: 'Name', required: true, defaultValue: defaults.name ?? '' },
      {
        key: 'type',
        label: 'Type',
        type: 'select',
        options: assetTypeOpts,
        defaultValue: defaults.type ?? 'trailer',
      },
      {
        key: 'site',
        label: 'Site',
        type: 'entity',
        entity: 'site',
        defaultValue: defaults.site ?? '',
        required: true,
      },
      { key: 'plate', label: 'Plate', required: false, defaultValue: defaults.plate ?? '' },
      {
        key: 'assignedVehicle',
        label: 'Assigned vehicle',
        type: 'entity',
        entity: 'vehiclePlate',
        required: false,
        defaultValue: defaults.assignedVehicle ?? '',
      },
      { key: 'serial', label: 'Serial', required: false, defaultValue: defaults.serial ?? '' },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'idle', label: 'Idle' },
          { value: 'maintenance', label: 'Maintenance' },
          { value: 'retired', label: 'Retired' },
        ],
        defaultValue: defaults.status ?? 'active',
      },
      {
        key: 'photo',
        label: 'Photo',
        type: 'image',
        required: false,
        accept: 'image/jpeg,image/png,image/webp',
        wide: true,
      },
    ],
  }),
  editInventoryItem: (defaults: {
    notes?: string;
  }): FormSpec => ({
    id: 'edit-hardware-stock-item',
    title: 'Edit hardware stock',
    submitLabel: 'Save',
    fields: [
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
    ],
  }),
  inventoryReserve: (defaults: { reservedFor?: string } = {}): FormSpec => ({
    id: 'inventory-reserve',
    title: 'Reserve stock',
    submitLabel: 'Reserve',
    fields: [
      {
        key: 'reservedFor',
        label: 'Reserved for',
        defaultValue: defaults.reservedFor ?? '',
      },
    ],
  }),
  inventoryAssign: (defaults: {
    vehicleId?: string;
    deviceId?: string;
  } = {}): FormSpec => ({
    id: 'inventory-assign',
    title: 'Assign to vehicle',
    submitLabel: 'Assign',
    fields: [
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        required: true,
        defaultValue: defaults.vehicleId ?? '',
      },
      {
        key: 'deviceId',
        label: 'Device',
        type: 'entity',
        entity: 'deviceId',
        defaultValue: defaults.deviceId ?? '',
      },
    ],
  }),
  editWarranty: (defaults: {
    status?: string;
    provider?: string;
    terms?: string;
    endsAt?: string;
  }): FormSpec => ({
    id: 'edit-warranty',
    title: 'Update warranty',
    submitLabel: 'Save',
    fields: [
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'expired', label: 'Expired' },
          { value: 'void', label: 'Void' },
        ],
        defaultValue: defaults.status ?? 'active',
      },
      { key: 'provider', label: 'Provider', defaultValue: defaults.provider ?? '' },
      {
        key: 'endsAt',
        label: 'Ends',
        type: 'date',
        defaultValue: toDateInputValue(defaults.endsAt ?? ''),
      },
      {
        key: 'terms',
        label: 'Terms',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.terms ?? '',
      },
    ],
  }),
  editRentalCustomer: (defaults: {
    name?: string;
    email?: string;
    phone?: string;
    nationalId?: string;
    licenseNo?: string;
    docsNotes?: string;
    blacklisted?: boolean;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-rental-customer',
    title: 'Edit customer',
    description: 'Update renter identity, contact, and trust flags.',
    submitLabel: 'Save customer',
    fields: [
      {
        key: 'name',
        label: 'Full name',
        required: true,
        defaultValue: defaults.name ?? '',
        section: 'Identity',
      },
      {
        key: 'nationalId',
        label: 'National ID',
        defaultValue: defaults.nationalId ?? '',
        section: 'Identity',
      },
      {
        key: 'licenseNo',
        label: 'Driving licence',
        defaultValue: defaults.licenseNo ?? '',
        section: 'Identity',
      },
      {
        key: 'email',
        label: 'Email',
        type: 'email',
        defaultValue: defaults.email ?? '',
        section: 'Contact',
      },
      {
        key: 'phone',
        label: 'Phone',
        defaultValue: defaults.phone ?? '',
        section: 'Contact',
      },
      checkboxField('blacklisted', 'Blacklisted', !!defaults.blacklisted, {
        section: 'Trust',
        hint: 'Block this renter from new agreements.',
      }),
      {
        key: 'docsNotes',
        label: 'Document notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.docsNotes ?? '',
        section: 'Trust',
      },
      {
        key: 'notes',
        label: 'Internal notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
        section: 'Trust',
      },
    ],
  }),
  editSchoolStudent: (defaults: {
    firstName?: string;
    lastName?: string;
    externalRef?: string;
    grade?: string;
    className?: string;
    status?: string;
    medicalNotes?: string;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-school-student',
    title: 'Edit student',
    description: 'Update roster details and care notes.',
    submitLabel: 'Save student',
    fields: [
      {
        key: 'firstName',
        label: 'First name',
        required: true,
        defaultValue: defaults.firstName ?? '',
        section: 'Student',
      },
      {
        key: 'lastName',
        label: 'Last name',
        required: true,
        defaultValue: defaults.lastName ?? '',
        section: 'Student',
      },
      {
        key: 'externalRef',
        label: 'School ID',
        defaultValue: defaults.externalRef ?? '',
        section: 'Class',
      },
      { key: 'grade', label: 'Grade', defaultValue: defaults.grade ?? '', section: 'Class' },
      { key: 'className', label: 'Class', defaultValue: defaults.className ?? '', section: 'Class' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'inactive', label: 'Inactive' },
        ],
        defaultValue: defaults.status ?? 'active',
        section: 'Class',
      },
      {
        key: 'medicalNotes',
        label: 'Medical notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.medicalNotes ?? '',
        section: 'Care',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
        section: 'Care',
      },
    ],
  }),
  linkSchoolGuardian: (): FormSpec => ({
    id: 'link-school-guardian',
    title: 'Link guardian',
    description: 'Attach a parent or carer to this student.',
    submitLabel: 'Link guardian',
    fields: [
      {
        key: 'guardianId',
        label: 'Guardian',
        type: 'entity',
        entity: 'schoolGuardianId',
        required: true,
        section: 'Link',
      },
      {
        key: 'relationship',
        label: 'Relationship',
        defaultValue: 'guardian',
        placeholder: 'e.g. mother, father, carer',
        section: 'Link',
      },
      checkboxField('primaryContact', 'Primary contact', false, { section: 'Link' }),
    ],
  }),
  createSchoolShareLink: (): FormSpec => ({
    id: 'create-school-share-link',
    title: 'Create share link',
    description:
      'Parents without the app can open this link to see a privacy-safe live bus location.',
    submitLabel: 'Create & copy',
    fields: [
      {
        key: 'label',
        label: 'Label',
        defaultValue: 'Parent web share',
      },
      {
        key: 'visibilityHours',
        label: 'Visible for (hours)',
        type: 'select',
        required: true,
        defaultValue: '24',
        options: [
          { value: '24', label: '24 hours' },
          { value: '48', label: '48 hours' },
          { value: '72', label: '72 hours' },
          { value: '168', label: '7 days' },
        ],
      },
      {
        key: 'precisionM',
        label: 'Location precision',
        type: 'select',
        required: true,
        defaultValue: '200',
        options: [
          { value: '50', label: '≈ 50 m' },
          { value: '200', label: '≈ 200 m' },
          { value: '500', label: '≈ 500 m' },
        ],
      },
    ],
  }),
  editSchoolGuardian: (defaults: {
    name?: string;
    email?: string;
    phone?: string;
    notifyEmail?: boolean;
    notifySms?: boolean;
    notifyPush?: boolean;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-school-guardian',
    title: 'Edit guardian',
    description: 'Update contact details and notification channels.',
    submitLabel: 'Save guardian',
    fields: [
      {
        key: 'name',
        label: 'Name',
        required: true,
        defaultValue: defaults.name ?? '',
        section: 'Contact',
      },
      {
        key: 'email',
        label: 'Email',
        type: 'email',
        defaultValue: defaults.email ?? '',
        section: 'Contact',
      },
      {
        key: 'phone',
        label: 'Phone',
        defaultValue: defaults.phone ?? '',
        section: 'Contact',
      },
      checkboxField('notifyEmail', 'Email alerts', defaults.notifyEmail !== false, {
        section: 'Notifications',
      }),
      checkboxField('notifySms', 'SMS alerts', !!defaults.notifySms, { section: 'Notifications' }),
      checkboxField('notifyPush', 'Push alerts', defaults.notifyPush !== false, {
        section: 'Notifications',
      }),
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
        section: 'Notifications',
      },
    ],
  }),
  editSchoolRoute: (defaults: {
    name?: string;
    code?: string;
    direction?: string;
    active?: boolean;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-school-route',
    title: 'Edit route',
    submitLabel: 'Save route',
    fields: [
      {
        key: 'name',
        label: 'Route name',
        required: true,
        defaultValue: defaults.name ?? '',
        section: 'Route',
      },
      { key: 'code', label: 'Code', defaultValue: defaults.code ?? '', section: 'Route' },
      {
        key: 'direction',
        label: 'Direction',
        type: 'select',
        options: [
          { value: 'outbound', label: 'Outbound — home to school' },
          { value: 'inbound', label: 'Inbound — school to home' },
        ],
        defaultValue: defaults.direction ?? 'outbound',
        section: 'Route',
      },
      checkboxField('active', 'Active', defaults.active !== false, { section: 'Route' }),
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
        section: 'Route',
      },
    ],
  }),
  addSchoolStop: (): FormSpec => ({
    id: 'add-school-stop',
    title: 'Add stop',
    description: 'Name the stop and optional pickup window. Place it on the map after save.',
    submitLabel: 'Add stop',
    fields: [
      {
        key: 'name',
        label: 'Stop name',
        placeholder: 'e.g. Avenue Hassan II',
        required: true,
        section: 'Stop',
      },
      {
        key: 'radiusM',
        label: 'Geofence radius (m)',
        type: 'number',
        defaultValue: '50',
        section: 'Stop',
      },
      {
        key: 'windowStart',
        label: 'Window start',
        placeholder: '07:15',
        required: false,
        section: 'Window',
        hint: '24-hour local time, e.g. 07:15',
      },
      {
        key: 'windowEnd',
        label: 'Window end',
        placeholder: '07:25',
        required: false,
        section: 'Window',
      },
      { key: 'notes', label: 'Notes', type: 'textarea', required: false, wide: true, section: 'Window' },
    ],
  }),
  editSchoolStop: (defaults: {
    name?: string;
    windowStart?: string;
    windowEnd?: string;
    radiusM?: number;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-school-stop',
    title: 'Edit stop',
    submitLabel: 'Save stop',
    fields: [
      {
        key: 'name',
        label: 'Stop name',
        required: true,
        defaultValue: defaults.name ?? '',
        section: 'Stop',
      },
      {
        key: 'radiusM',
        label: 'Geofence radius (m)',
        type: 'number',
        defaultValue: String(defaults.radiusM ?? 50),
        section: 'Stop',
      },
      {
        key: 'windowStart',
        label: 'Window start',
        placeholder: '07:15',
        required: false,
        defaultValue: defaults.windowStart ?? '',
        section: 'Window',
      },
      {
        key: 'windowEnd',
        label: 'Window end',
        placeholder: '07:25',
        required: false,
        defaultValue: defaults.windowEnd ?? '',
        section: 'Window',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        required: false,
        wide: true,
        defaultValue: defaults.notes ?? '',
        section: 'Window',
      },
    ],
  }),
  setSchoolStopPassengers: (defaults?: {
    studentIds?: string[];
  }): FormSpec => ({
    id: 'set-school-stop-passengers',
    title: 'Set stop passengers',
    submitLabel: 'Save',
    fields: [
      {
        key: 'studentIds',
        label: 'Students',
        type: 'entity',
        entity: 'schoolStudentId',
        multiple: true,
        required: false,
        wide: true,
        defaultValue: (defaults?.studentIds ?? []).join(','),
        hint: 'Expected riders at this stop',
      },
    ],
  }),
  editSchoolAssignment: (defaults: {
    routeId?: string;
    vehicleId?: string;
    driverId?: string;
    status?: string;
    effectiveFrom?: string;
    effectiveTo?: string;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-school-assignment',
    title: 'Edit assignment',
    submitLabel: 'Save assignment',
    fields: [
      {
        key: 'routeId',
        label: 'Route',
        type: 'entity',
        entity: 'schoolRouteId',
        required: true,
        defaultValue: defaults.routeId ?? '',
        section: 'Assignment',
      },
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        defaultValue: defaults.vehicleId ?? '',
        section: 'Assignment',
      },
      {
        key: 'driverId',
        label: 'Driver',
        type: 'entity',
        entity: 'driverId',
        defaultValue: defaults.driverId ?? '',
        section: 'Assignment',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'inactive', label: 'Inactive' },
        ],
        defaultValue: defaults.status ?? 'active',
        section: 'Assignment',
      },
      {
        key: 'effectiveFrom',
        label: 'Effective from',
        type: 'date',
        defaultValue: defaults.effectiveFrom?.slice(0, 10) ?? '',
        section: 'Window',
      },
      {
        key: 'effectiveTo',
        label: 'Effective to',
        type: 'date',
        defaultValue: defaults.effectiveTo?.slice(0, 10) ?? '',
        section: 'Window',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
    ],
  }),
  materializeSchoolRuns: (defaults: { date?: string } = {}): FormSpec => ({
    id: 'materialize-school-runs',
    title: 'Materialize runs',
    submitLabel: 'Materialize',
    fields: [
      {
        key: 'date',
        label: 'Run date',
        type: 'date',
        required: true,
        defaultValue: defaults.date ?? new Date().toISOString().slice(0, 10),
      },
      {
        key: 'routeId',
        label: 'Route (optional)',
        type: 'entity',
        entity: 'schoolRouteId',
        required: false,
      },
      {
        key: 'assignmentId',
        label: 'Assignment ID (optional)',
        required: false,
        hint: 'Limit to a single assignment id',
      },
    ],
  }),
  viewSchoolRun: (defaults: {
    status?: string;
    notes?: string;
    routeId?: string;
    vehicleId?: string;
    driverId?: string;
    runDate?: string;
    attendanceSummary?: string;
    positionSource?: string;
  }): FormSpec => ({
    id: 'view-school-run',
    title: 'Run detail',
    submitLabel: 'Save',
    fields: [
      {
        key: 'runDate',
        label: 'Date',
        defaultValue: defaults.runDate ?? '',
        hint: 'Read-only context',
      },
      {
        key: 'positionSource',
        label: 'Position source',
        defaultValue: defaults.positionSource || 'hybrid',
        hint: 'Tenant policy: tracker, phone GPS, or hybrid',
      },
      {
        key: 'routeId',
        label: 'Route',
        defaultValue: defaults.routeId ?? '',
        hint: 'Read-only context',
      },
      {
        key: 'vehicleId',
        label: 'Vehicle',
        defaultValue: defaults.vehicleId ?? '',
        hint: 'Read-only context',
      },
      {
        key: 'driverId',
        label: 'Driver',
        defaultValue: defaults.driverId ?? '',
        hint: 'Read-only context',
      },
      {
        key: 'attendanceSummary',
        label: 'Attendance board',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.attendanceSummary ?? '',
        hint: 'Read-only boarding snapshot (ops)',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'scheduled', label: 'Scheduled' },
          { value: 'in_progress', label: 'In progress' },
          { value: 'completed', label: 'Completed' },
          { value: 'cancelled', label: 'Cancelled' },
        ],
        defaultValue: defaults.status ?? 'scheduled',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
    ],
  }),
  editRentalRatePlan: (defaults: {
    name?: string;
    currency?: string;
    dailyCents?: number;
    hourlyCents?: number;
    perKmCents?: number;
    overtimeCents?: number;
    excessKmCents?: number;
    includedKmPerDay?: number;
    active?: boolean;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-rental-rate-plan',
    title: 'Edit rate plan',
    description: 'Update daily, hourly, and mileage pricing.',
    submitLabel: 'Save plan',
    fields: [
      {
        key: 'name',
        label: 'Plan name',
        required: true,
        defaultValue: defaults.name ?? '',
        section: 'Plan',
      },
      { ...currencyField(defaults.currency, 'Plan') },
      {
        key: 'dailyAmount',
        label: 'Daily rate',
        type: 'number',
        defaultValue: centsToMajorInput(defaults.dailyCents),
        hint: amountHint,
        section: 'Rates',
      },
      {
        key: 'hourlyAmount',
        label: 'Hourly rate',
        type: 'number',
        defaultValue: centsToMajorInput(defaults.hourlyCents),
        hint: amountHint,
        section: 'Rates',
      },
      {
        key: 'perKmAmount',
        label: 'Per kilometre',
        type: 'number',
        defaultValue: centsToMajorInput(defaults.perKmCents),
        hint: amountHint,
        section: 'Mileage',
      },
      {
        key: 'includedKmPerDay',
        label: 'Included km / day',
        type: 'number',
        defaultValue: String(defaults.includedKmPerDay ?? 0),
        section: 'Mileage',
      },
      {
        key: 'overtimeAmount',
        label: 'Overtime',
        type: 'number',
        defaultValue: centsToMajorInput(defaults.overtimeCents),
        hint: amountHint,
        section: 'Extras',
      },
      {
        key: 'excessKmAmount',
        label: 'Excess km',
        type: 'number',
        defaultValue: centsToMajorInput(defaults.excessKmCents),
        hint: amountHint,
        section: 'Extras',
      },
      checkboxField('active', 'Active', defaults.active !== false, { section: 'Extras' }),
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
        section: 'Extras',
      },
    ],
  }),
  editRentalAgreement: (defaults: {
    vehicleId?: string;
    ratePlanId?: string;
    startAt?: string;
    endAt?: string;
    breaches?: string;
    charges?: string;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-rental-agreement',
    title: 'Edit agreement',
    description: 'Adjust the vehicle, rate plan, and rental window. Charges are informational.',
    submitLabel: 'Save agreement',
    fields: [
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'entity',
        entity: 'vehicleId',
        defaultValue: defaults.vehicleId ?? '',
        section: 'Parties',
      },
      {
        key: 'ratePlanId',
        label: 'Rate plan',
        type: 'entity',
        entity: 'rentalRatePlanId',
        defaultValue: defaults.ratePlanId ?? '',
        section: 'Parties',
      },
      {
        key: 'startAt',
        label: 'Start',
        type: 'datetime',
        defaultValue: defaults.startAt ? toDateTimeLocalValue(defaults.startAt) : '',
        section: 'Schedule',
      },
      {
        key: 'endAt',
        label: 'End',
        type: 'datetime',
        defaultValue: defaults.endAt ? toDateTimeLocalValue(defaults.endAt) : '',
        section: 'Schedule',
      },
      {
        key: 'breaches',
        label: 'Limit breaches',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.breaches ?? '(none)',
        section: 'Usage',
      },
      {
        key: 'charges',
        label: 'Usage charges (draft)',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.charges ?? '(none)',
        section: 'Usage',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
        section: 'Usage',
      },
    ],
  }),
  rentalCheckout: (): FormSpec => ({
    id: 'rental-checkout',
    title: 'Checkout',
    description: 'Record departure odometer and fuel before handing over the vehicle.',
    submitLabel: 'Checkout',
    fields: [
      {
        key: 'odoKm',
        label: 'Odometer (km)',
        type: 'number',
        placeholder: 'e.g. 45210',
        defaultValue: '',
        section: 'Condition',
      },
      {
        key: 'fuelLevel',
        label: 'Fuel / battery',
        placeholder: 'e.g. 75% or 3/8',
        defaultValue: '',
        section: 'Condition',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: '',
        section: 'Condition',
      },
    ],
  }),
  rentalReturn: (): FormSpec => ({
    id: 'rental-return',
    title: 'Return vehicle',
    description: 'Capture inbound condition, damage, and photos to close the rental.',
    submitLabel: 'Complete return',
    fields: [
      {
        key: 'odoKm',
        label: 'Odometer (km)',
        type: 'number',
        placeholder: 'e.g. 45890',
        defaultValue: '',
        section: 'Condition',
      },
      {
        key: 'fuelLevel',
        label: 'Fuel / battery',
        hint: 'e.g. 75%, 3/8, full',
        defaultValue: '',
        section: 'Condition',
      },
      {
        key: 'damageStatus',
        label: 'Damage status',
        type: 'select',
        required: true,
        defaultValue: 'none',
        section: 'Damage',
        options: [
          { value: 'none', label: 'None' },
          { value: 'minor', label: 'Minor' },
          { value: 'major', label: 'Major' },
        ],
      },
      {
        key: 'damageNotes',
        label: 'Damage notes',
        type: 'textarea',
        wide: true,
        defaultValue: '',
        section: 'Damage',
        placeholder: 'Describe scratches, dents, missing items…',
      },
      {
        key: 'photo1',
        label: 'Photo 1',
        type: 'image',
        accept: 'image/jpeg,image/png,image/webp',
        section: 'Photos',
      },
      {
        key: 'photo2',
        label: 'Photo 2',
        type: 'image',
        accept: 'image/jpeg,image/png,image/webp',
        section: 'Photos',
      },
      {
        key: 'photo3',
        label: 'Photo 3',
        type: 'image',
        accept: 'image/jpeg,image/png,image/webp',
        section: 'Photos',
      },
      {
        key: 'photo4',
        label: 'Photo 4',
        type: 'image',
        accept: 'image/jpeg,image/png,image/webp',
        section: 'Photos',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: '',
        section: 'Photos',
      },
    ],
  }),
  rentalRenterReview: (): FormSpec => ({
    id: 'rental-renter-review',
    title: 'Review renter',
    description: 'Score this renter after return. Averages appear on renter history.',
    submitLabel: 'Submit review',
    fields: [
      {
        key: 'punctuality',
        label: 'Punctuality',
        type: 'select',
        required: true,
        defaultValue: '5',
        options: scoreOpts,
        section: 'Scores',
      },
      {
        key: 'cleanliness',
        label: 'Cleanliness',
        type: 'select',
        required: true,
        defaultValue: '5',
        options: scoreOpts,
        section: 'Scores',
      },
      {
        key: 'communication',
        label: 'Communication',
        type: 'select',
        required: true,
        defaultValue: '5',
        options: scoreOpts,
        section: 'Scores',
      },
      {
        key: 'vehicleRespect',
        label: 'Respect for vehicle',
        type: 'select',
        required: true,
        defaultValue: '5',
        options: scoreOpts,
        section: 'Scores',
      },
      {
        key: 'comment',
        label: 'Comment',
        type: 'textarea',
        wide: true,
        defaultValue: '',
        section: 'Notes',
        placeholder: 'Optional context for this score…',
      },
    ],
  }),
  rentalExtend: (defaults: { endAt?: string } = {}): FormSpec => ({
    id: 'rental-extend',
    title: 'Extend agreement',
    submitLabel: 'Extend',
    fields: [
      {
        key: 'endAt',
        label: 'New end',
        type: 'datetime',
        required: true,
        defaultValue: defaults.endAt ? toDateTimeLocalValue(defaults.endAt) : '',
      },
    ],
  }),
  rentalSetLimits: (defaults: {
    mileageLimitKm?: number;
    overdueGraceMinutes?: number;
    geofenceIds?: string;
  } = {}): FormSpec => ({
    id: 'rental-set-limits',
    title: 'Set limits / geofences',
    submitLabel: 'Save limits',
    fields: [
      {
        key: 'mileageLimitKm',
        label: 'Mileage limit (km)',
        defaultValue:
          defaults.mileageLimitKm != null ? String(defaults.mileageLimitKm) : '',
      },
      {
        key: 'overdueGraceMinutes',
        label: 'Overdue grace (minutes)',
        defaultValue:
          defaults.overdueGraceMinutes != null
            ? String(defaults.overdueGraceMinutes)
            : '60',
      },
      {
        key: 'geofenceIds',
        label: 'Allowed geofences',
        type: 'entity',
        entity: 'geofenceId',
        multiple: true,
        required: false,
        defaultValue: defaults.geofenceIds ?? '',
        wide: true,
      },
    ],
  }),
  rentalDamage: (): FormSpec => ({
    id: 'rental-damage',
    title: 'Log damage',
    submitLabel: 'Log damage',
    fields: [
      { key: 'damageLabel', label: 'Damage label', defaultValue: 'Damage' },
      {
        key: 'damageAmount',
        label: 'Damage amount',
        type: 'number',
        defaultValue: '0',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: '',
      },
    ],
  }),
  rentalDeclareStolen: (): FormSpec => ({
    id: 'rental-declare-stolen',
    title: 'Declare stolen',
    submitLabel: 'Declare stolen',
    fields: [
      {
        key: 'stolenNotes',
        label: 'Notes / police ref (ref|notes)',
        type: 'textarea',
        wide: true,
        defaultValue: '',
      },
      {
        key: 'requestImmobilizeOnStolen',
        label: 'Also request immobilize (Enterprise)',
        type: 'select',
        options: [
          { value: 'no', label: 'No' },
          { value: 'yes', label: 'Yes — create immobilize request' },
        ],
        defaultValue: 'no',
      },
    ],
  }),
  rentalRequestImmobilize: (): FormSpec => ({
    id: 'rental-request-immobilize',
    title: 'Request immobilize',
    submitLabel: 'Request',
    fields: [
      {
        key: 'immobilizeReason',
        label: 'Reason',
        type: 'textarea',
        wide: true,
        required: true,
        defaultValue: '',
      },
    ],
  }),
  editImmobilizeRequest: (defaults: {
    vehicleId?: string;
    reason?: string;
    agreementId?: string;
  }): FormSpec => ({
    id: 'edit-immobilize-request',
    title: 'Immobilize request',
    description:
      'Approve re-checks speed (must be 0). Approve and restore send live Traccar engineStop / engineResume via the immobilize worker.',
    submitLabel: 'Close',
    fields: [
      {
        key: 'vehicleId',
        label: 'Vehicle',
        defaultValue: defaults.vehicleId ?? '',
      },
      {
        key: 'agreementId',
        label: 'Agreement',
        defaultValue: defaults.agreementId ?? '',
      },
      {
        key: 'reason',
        label: 'Request reason',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.reason ?? '',
      },
    ],
  }),
  immobilizeReject: (): FormSpec => ({
    id: 'immobilize-reject',
    title: 'Reject immobilize',
    submitLabel: 'Reject',
    fields: [
      {
        key: 'rejectReason',
        label: 'Reject reason (optional)',
        type: 'textarea',
        wide: true,
        defaultValue: '',
      },
    ],
  }),
  editStolenCase: (defaults: {
    agreementId?: string;
    vehicleId?: string;
    customerId?: string;
    policeRef?: string;
    notes?: string;
    immobilizeRequestId?: string;
    immobilizeSkippedReason?: string;
  }): FormSpec => ({
    id: 'edit-stolen-case',
    title: 'Stolen case',
    description: defaults.immobilizeSkippedReason
      ? `Immobilize skipped: ${defaults.immobilizeSkippedReason}`
      : defaults.immobilizeRequestId
        ? `Linked immobilize request: ${defaults.immobilizeRequestId}`
        : 'Stolen case details.',
    submitLabel: 'Close',
    fields: [
      {
        key: 'agreementId',
        label: 'Agreement',
        defaultValue: defaults.agreementId ?? '',
      },
      {
        key: 'vehicleId',
        label: 'Vehicle',
        defaultValue: defaults.vehicleId ?? '',
      },
      {
        key: 'customerId',
        label: 'Customer',
        defaultValue: defaults.customerId ?? '',
      },
      {
        key: 'policeRef',
        label: 'Police ref',
        defaultValue: defaults.policeRef ?? '',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
      {
        key: 'immobilizeRequestId',
        label: 'Immobilize request',
        defaultValue: defaults.immobilizeRequestId ?? '—',
      },
    ],
  }),
  stolenResolve: (defaults: { resolution?: string } = {}): FormSpec => ({
    id: 'stolen-resolve',
    title: 'Resolve stolen case',
    submitLabel: 'Resolve',
    fields: [
      {
        key: 'resolution',
        label: 'Resolution',
        type: 'select',
        options: [
          { value: 'recovered', label: 'Recovered' },
          { value: 'written_off', label: 'Written off' },
          { value: 'other', label: 'Other' },
        ],
        defaultValue: defaults.resolution || 'recovered',
      },
      {
        key: 'agreementStatus',
        label: 'Agreement after resolve',
        type: 'select',
        options: [
          { value: 'closed', label: 'Close agreement' },
          { value: 'active', label: 'Restore to active' },
        ],
        defaultValue: 'closed',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: '',
      },
    ],
  }),
  stolenRequestImmobilize: (): FormSpec => ({
    id: 'stolen-request-immobilize',
    title: 'Request immobilize',
    submitLabel: 'Request',
    fields: [
      {
        key: 'immobilizeReason',
        label: 'Reason',
        type: 'textarea',
        wide: true,
        defaultValue: 'Stolen vehicle',
      },
    ],
  }),
  editRma: (defaults: {
    notes?: string;
  }): FormSpec => ({
    id: 'edit-rma',
    title: 'Edit RMA',
    submitLabel: 'Save',
    fields: [
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
    ],
  }),
  rmaReplace: (defaults: { replacementDeviceId?: string } = {}): FormSpec => ({
    id: 'rma-replace',
    title: 'Replace device',
    submitLabel: 'Replace',
    fields: [
      {
        key: 'replacementDeviceId',
        label: 'Replacement device',
        type: 'entity',
        entity: 'deviceId',
        required: true,
        defaultValue: defaults.replacementDeviceId ?? '',
      },
    ],
  }),
  editTicket: (defaults: {
    status?: string;
    severity?: string;
    assigneeUserId?: string;
  }): FormSpec => ({
    id: 'edit-ticket',
    title: 'Edit support ticket',
    submitLabel: 'Save',
    fields: [
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'open', label: 'Open' },
          { value: 'in_progress', label: 'In progress' },
          { value: 'waiting', label: 'Waiting' },
          { value: 'resolved', label: 'Resolved' },
          { value: 'closed', label: 'Closed' },
        ],
        defaultValue: defaults.status ?? 'open',
      },
      {
        key: 'severity',
        label: 'Severity',
        type: 'select',
        options: [
          { value: 'low', label: 'Low' },
          { value: 'medium', label: 'Medium' },
          { value: 'high', label: 'High' },
          { value: 'critical', label: 'Critical' },
        ],
        defaultValue: defaults.severity ?? 'medium',
      },
      {
        key: 'assigneeUserId',
        label: 'Assignee',
        type: 'entity',
        entity: 'userId',
        defaultValue: defaults.assigneeUserId ?? '',
      },
    ],
  }),
  ticketNote: (): FormSpec => ({
    id: 'ticket-note',
    title: 'Add internal note',
    submitLabel: 'Add note',
    fields: [
      {
        key: 'note',
        label: 'Note body',
        type: 'textarea',
        wide: true,
        required: true,
        defaultValue: '',
      },
    ],
  }),
  editClass: (defaults: {
    name?: string;
    capacity?: string;
    fuelType?: string;
    markerColor?: string;
  }): FormSpec => ({
    id: 'edit-class',
    title: 'Edit vehicle class',
    submitLabel: 'Save',
    fields: [
      { key: 'name', label: 'Name', required: true, defaultValue: defaults.name ?? '' },
      { key: 'capacity', label: 'Capacity', defaultValue: defaults.capacity ?? '' },
      {
        key: 'fuelType',
        label: 'Fuel type',
        type: 'select',
        options: fuelOpts,
        defaultValue: defaults.fuelType ?? 'diesel',
      },
      {
        key: 'markerColor',
        label: 'Marker color',
        type: 'color',
        defaultValue: defaults.markerColor ?? '#3d7ea6',
      },
    ],
  }),
  editGroup: (defaults: {
    name?: string;
    manager?: string;
    region?: string;
  }): FormSpec => ({
    id: 'edit-group',
    title: 'Edit group',
    submitLabel: 'Save',
    fields: [
      { key: 'name', label: 'Name', required: true, defaultValue: defaults.name ?? '' },
      { key: 'manager', label: 'Manager', defaultValue: defaults.manager ?? '' },
      { key: 'region', label: 'Region', defaultValue: defaults.region ?? '' },
    ],
  }),
  editCoPair: (defaults: { status?: string }): FormSpec => ({
    id: 'edit-copair',
    title: 'Update pairing',
    submitLabel: 'Save',
    fields: [
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'scheduled', label: 'Scheduled' },
          { value: 'ended', label: 'Ended' },
        ],
        defaultValue: defaults.status ?? 'active',
      },
    ],
  }),
  editWebhook: (defaults: {
    name?: string;
    endpoint?: string;
    events?: string;
    active?: boolean;
    deliveriesSummary?: string;
  }): FormSpec => ({
    id: 'edit-webhook',
    title: 'Edit webhook',
    submitLabel: 'Save',
    fields: [
      { key: 'name', label: 'Name', required: true, defaultValue: defaults.name ?? '' },
      {
        key: 'endpoint',
        label: 'Endpoint URL',
        required: true,
        wide: true,
        defaultValue: defaults.endpoint ?? '',
      },
      {
        key: 'events',
        label: 'Events',
        required: true,
        wide: true,
        defaultValue: defaults.events ?? '',
      },
      {
        key: 'active',
        label: 'State',
        type: 'select',
        options: [
          { value: 'true', label: 'Active' },
          { value: 'false', label: 'Paused' },
        ],
        defaultValue: defaults.active ? 'true' : 'false',
      },
      {
        key: 'deliveries',
        label: 'Recent deliveries',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.deliveriesSummary ?? 'No recent deliveries.',
        hint: 'Read-only delivery log from the API',
      },
    ],
  }),
  editModel: (defaults: {
    name?: string;
    manufacturer?: string;
    protocol?: string;
    decoder?: string;
    firmwareCompat?: string;
    capCan?: boolean;
    capFuelProbe?: boolean;
    capCamera?: boolean;
    capTemp?: boolean;
    capIo?: boolean;
    capBackupBattery?: boolean;
    capImmobilize?: boolean;
    certifications?: string;
    protocolNotes?: string;
    compatibilityRules?: string;
  }): FormSpec => ({
    id: 'edit-model',
    title: 'Edit device model',
    description: 'Catalogue depth (flags, certs, compatibility) requires hardware_catalog.',
    submitLabel: 'Save',
    fields: [
      { key: 'name', label: 'Name', required: true, defaultValue: defaults.name ?? '' },
      {
        key: 'manufacturer',
        label: 'Manufacturer',
        required: true,
        defaultValue: defaults.manufacturer ?? '',
      },
      {
        key: 'protocol',
        label: 'Protocol',
        defaultValue: defaults.protocol ?? 'Ostoul-TCP',
      },
      {
        key: 'decoder',
        label: 'Decoder',
        defaultValue: defaults.decoder ?? '',
      },
      {
        key: 'firmwareCompat',
        label: 'Firmware compat',
        defaultValue: defaults.firmwareCompat ?? '',
      },
      {
        key: 'capCan',
        label: 'CAN',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: defaults.capCan ? 'true' : 'false',
      },
      {
        key: 'capFuelProbe',
        label: 'Fuel probe',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: defaults.capFuelProbe ? 'true' : 'false',
      },
      {
        key: 'capCamera',
        label: 'Camera',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: defaults.capCamera ? 'true' : 'false',
      },
      {
        key: 'capTemp',
        label: 'Temperature',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: defaults.capTemp ? 'true' : 'false',
      },
      {
        key: 'capIo',
        label: 'I/O',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: defaults.capIo ? 'true' : 'false',
      },
      {
        key: 'capBackupBattery',
        label: 'Backup battery',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: defaults.capBackupBattery ? 'true' : 'false',
      },
      {
        key: 'capImmobilize',
        label: 'Immobilize / engine stop',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Yes' },
        ],
        defaultValue: defaults.capImmobilize ? 'true' : 'false',
      },
      {
        key: 'certifications',
        label: 'Certifications',
        defaultValue: defaults.certifications ?? '',
        wide: true,
      },
      {
        key: 'protocolNotes',
        label: 'Protocol notes',
        type: 'textarea',
        defaultValue: defaults.protocolNotes ?? '',
        wide: true,
      },
      {
        key: 'compatibilityRules',
        label: 'Compatibility rules (JSON)',
        type: 'textarea',
        defaultValue: defaults.compatibilityRules || '{}',
        wide: true,
      },
    ],
  }),
  editFlag: (defaults: {
    name?: string;
    env?: string;
    enabled?: boolean;
    rolloutPct?: number;
  }): FormSpec => ({
    id: 'edit-flag',
    title: 'Edit feature flag',
    submitLabel: 'Save',
    fields: [
      { key: 'name', label: 'Name', required: true, defaultValue: defaults.name ?? '' },
      {
        key: 'env',
        label: 'Environment',
        type: 'select',
        options: envOpts,
        defaultValue: defaults.env ?? 'prod',
      },
      {
        key: 'enabled',
        label: 'State',
        type: 'select',
        options: [
          { value: 'true', label: 'On' },
          { value: 'false', label: 'Off' },
        ],
        defaultValue: defaults.enabled ? 'true' : 'false',
      },
      {
        key: 'rolloutPct',
        label: 'Rollout %',
        defaultValue: String(defaults.rolloutPct ?? 0),
      },
    ],
  }),
  editUser: (defaults: {
    name?: string;
    role?: string;
    status?: string;
    customRoleId?: string;
  }): FormSpec => ({
    id: 'edit-user',
    title: 'Edit user',
    submitLabel: 'Save',
    fields: [
      { key: 'name', label: 'Name', required: true, defaultValue: defaults.name ?? '' },
      {
        key: 'role',
        label: 'Role',
        type: 'select',
        options: roleOpts,
        defaultValue: defaults.role ?? 'Dispatcher',
      },
      {
        key: 'customRoleId',
        label: 'Custom role',
        type: 'entity',
        entity: 'customRoleId',
        required: false,
        defaultValue: defaults.customRoleId ?? '',
        hint: 'Optional — overrides built-in role when set.',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'invited', label: 'Invited' },
          { value: 'suspended', label: 'Suspended' },
        ],
        defaultValue: defaults.status ?? 'active',
      },
    ],
  }),
  editWorkOrder: (defaults: {
    status?: string;
    priority?: string;
    assignee?: string;
  }): FormSpec => ({
    id: 'edit-work-order',
    title: 'Edit work order',
    submitLabel: 'Save',
    fields: [
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'scheduled', label: 'Scheduled' },
          { value: 'due-soon', label: 'Due soon' },
          { value: 'overdue', label: 'Overdue' },
          { value: 'in-progress', label: 'In progress' },
          { value: 'completed', label: 'Completed' },
          { value: 'cancelled', label: 'Cancelled' },
        ],
        defaultValue: defaults.status ?? 'scheduled',
      },
      {
        key: 'priority',
        label: 'Priority',
        type: 'select',
        options: priorityOpts,
        defaultValue: defaults.priority ?? 'Medium',
      },
      {
        key: 'assignee',
        label: 'Assignee',
        defaultValue: defaults.assignee ?? '',
      },
    ],
  }),
  workOrderAddLine: (): FormSpec => ({
    id: 'work-order-add-line',
    title: 'Add line item',
    submitLabel: 'Add line',
    fields: [
      {
        key: 'lineKind',
        label: 'Line kind',
        type: 'select',
        options: [
          { value: 'parts', label: 'Parts' },
          { value: 'labour', label: 'Labour' },
        ],
        defaultValue: 'parts',
      },
      {
        key: 'lineDescription',
        label: 'Line description',
        defaultValue: '',
      },
      {
        key: 'lineQuantity',
        label: 'Quantity',
        type: 'number',
        defaultValue: '1',
      },
      {
        key: 'lineUnitCost',
        label: 'Unit cost',
        type: 'number',
        defaultValue: '0',
      },
      {
        key: 'lineCurrency',
        label: 'Currency',
        type: 'select',
        options: currencySelectOptions(),
        defaultValue: getStoredCurrency(),
      },
    ],
  }),
  editBranch: (defaults: {
    name?: string;
    code?: string;
    address?: string;
    city?: string;
    contact?: string;
    notes?: string;
    lat?: number;
    lng?: number;
  }): FormSpec => ({
    id: 'edit-branch',
    title: 'Edit branch',
    submitLabel: 'Save',
    fields: [
      {
        key: 'name',
        label: 'Name',
        required: true,
        defaultValue: defaults.name ?? '',
      },
      { key: 'code', label: 'Code', defaultValue: defaults.code ?? '' },
      {
        key: 'address',
        label: 'Address',
        wide: true,
        defaultValue: defaults.address ?? '',
      },
      { key: 'city', label: 'City', defaultValue: defaults.city ?? '' },
      { key: 'contact', label: 'Contact', defaultValue: defaults.contact ?? '' },
      {
        key: 'lat',
        label: 'Depot latitude',
        type: 'number',
        hint: 'WGS84 — used for return-to-depot ETA',
        defaultValue:
          defaults.lat != null && Number.isFinite(defaults.lat)
            ? String(defaults.lat)
            : '',
      },
      {
        key: 'lng',
        label: 'Depot longitude',
        type: 'number',
        hint: 'WGS84 — pair with latitude',
        defaultValue:
          defaults.lng != null && Number.isFinite(defaults.lng)
            ? String(defaults.lng)
            : '',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
    ],
  }),
  branchSetMembers: (defaults: { memberUserIds?: string } = {}): FormSpec => ({
    id: 'branch-set-members',
    title: 'Set branch members',
    submitLabel: 'Save members',
    fields: [
      {
        key: 'memberUserIds',
        label: 'Members',
        type: 'entity',
        entity: 'userId',
        multiple: true,
        required: false,
        wide: true,
        defaultValue: defaults.memberUserIds ?? '',
      },
    ],
  }),
  editRole: (defaults: {
    name?: string;
    description?: string;
    permissions?: string;
  }): FormSpec => ({
    id: 'edit-role',
    title: 'Edit custom role',
    submitLabel: 'Save',
    fields: [
      {
        key: 'name',
        label: 'Name',
        required: true,
        defaultValue: defaults.name ?? '',
      },
      {
        key: 'description',
        label: 'Description',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.description ?? '',
      },
      {
        key: 'permissions',
        label: 'Permissions',
        type: 'textarea',
        wide: true,
        required: true,
        defaultValue: defaults.permissions ?? '',
        hint: 'Comma-separated keys: vehicles.read, vehicles.write, drivers.read, drivers.write, jobs.read, jobs.write, work_orders.read, work_orders.write, work_orders.approve, catalog.write, users.admin, branches.admin, roles.admin',
      },
    ],
  }),
  editMaintenanceVendor: (defaults: {
    name?: string;
    contact?: string;
    phone?: string;
    email?: string;
    address?: string;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-maintenance-vendor',
    title: 'Edit vendor',
    submitLabel: 'Save',
    fields: [
      {
        key: 'name',
        label: 'Name',
        required: true,
        defaultValue: defaults.name ?? '',
      },
      { key: 'contact', label: 'Contact', defaultValue: defaults.contact ?? '' },
      { key: 'phone', label: 'Phone', defaultValue: defaults.phone ?? '' },
      {
        key: 'email',
        label: 'Email',
        type: 'email',
        defaultValue: defaults.email ?? '',
      },
      {
        key: 'address',
        label: 'Address',
        wide: true,
        defaultValue: defaults.address ?? '',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
    ],
  }),
  editMaintenanceTemplate: (defaults: {
    name?: string;
    serviceType?: string;
    priority?: string;
    intervalDays?: string;
    intervalKm?: string;
    intervalHours?: string;
    defaultVendorId?: string;
    notes?: string;
    active?: boolean;
    vehiclePlate?: string;
    due?: string;
    assignee?: string;
  }): FormSpec => ({
    id: 'edit-maintenance-template',
    title: 'Edit service template',
    submitLabel: 'Save',
    fields: [
      {
        key: 'name',
        label: 'Name',
        required: true,
        defaultValue: defaults.name ?? '',
      },
      {
        key: 'serviceType',
        label: 'Service type',
        type: 'select',
        options: serviceTypeOpts,
        defaultValue: defaults.serviceType ?? 'Service',
      },
      {
        key: 'priority',
        label: 'Priority',
        type: 'select',
        options: priorityOpts,
        defaultValue: defaults.priority ?? 'Medium',
      },
      {
        key: 'intervalDays',
        label: 'Interval (days)',
        type: 'number',
        defaultValue: defaults.intervalDays ?? '',
      },
      {
        key: 'intervalKm',
        label: 'Interval (km)',
        type: 'number',
        defaultValue: defaults.intervalKm ?? '',
      },
      {
        key: 'intervalHours',
        label: 'Interval (engine hours)',
        type: 'number',
        defaultValue: defaults.intervalHours ?? '',
      },
      {
        key: 'defaultVendorId',
        label: 'Default vendor',
        type: 'entity',
        entity: 'vendorId',
        defaultValue: defaults.defaultVendorId ?? '',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
      {
        key: 'active',
        label: 'Active',
        type: 'select',
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
        defaultValue: defaults.active === false ? 'false' : 'true',
      },
      {
        key: 'vehiclePlate',
        label: 'Vehicle (materialize)',
        type: 'entity',
        entity: 'vehiclePlate',
        defaultValue: defaults.vehiclePlate ?? '',
      },
      {
        key: 'due',
        label: 'Due (materialize)',
        type: 'date',
        defaultValue: defaults.due ?? dateOffset(7),
      },
      {
        key: 'assignee',
        label: 'Assignee (materialize)',
        type: 'entity',
        entity: 'user',
        defaultValue: defaults.assignee ?? '',
      },
    ],
  }),
  editComplianceDocType: (defaults: {
    name?: string;
    entityType?: string;
    required?: boolean;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-compliance-doc-type',
    title: 'Edit document type',
    submitLabel: 'Save',
    fields: [
      {
        key: 'name',
        label: 'Name',
        required: true,
        defaultValue: defaults.name ?? '',
      },
      {
        key: 'entityType',
        label: 'Entity type',
        type: 'select',
        options: entityTypeOpts,
        defaultValue: defaults.entityType ?? 'vehicle',
      },
      {
        key: 'required',
        label: 'Required',
        type: 'select',
        options: [
          { value: 'false', label: 'Optional' },
          { value: 'true', label: 'Required' },
        ],
        defaultValue: defaults.required ? 'true' : 'false',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
    ],
  }),
  editMaintenanceReminders: (defaults: {
    daysBefore?: string;
    recipients?: string;
    active?: boolean;
  }): FormSpec => ({
    id: 'edit-maintenance-reminders',
    title: 'Configure reminders',
    submitLabel: 'Save settings',
    fields: [
      {
        key: 'daysBefore',
        label: 'Days before due',
        type: 'number',
        required: true,
        defaultValue: defaults.daysBefore ?? '7',
      },
      {
        key: 'recipients',
        label: 'Recipients',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.recipients ?? '',
        hint: 'Comma or newline separated emails.',
      },
      {
        key: 'active',
        label: 'Active',
        type: 'select',
        options: [
          { value: 'true', label: 'On' },
          { value: 'false', label: 'Off' },
        ],
        defaultValue: defaults.active === false ? 'false' : 'true',
      },
    ],
  }),
  editDriverReminders: (defaults: {
    daysBefore?: string;
    recipients?: string;
    active?: boolean;
  }): FormSpec => ({
    id: 'edit-driver-reminders',
    title: 'Configure expiry reminders',
    submitLabel: 'Save settings',
    fields: [
      {
        key: 'daysBefore',
        label: 'Days before expiry',
        type: 'number',
        required: true,
        defaultValue: defaults.daysBefore ?? '7',
      },
      {
        key: 'recipients',
        label: 'Recipients',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.recipients ?? '',
        hint: 'Comma or newline separated emails.',
      },
      {
        key: 'active',
        label: 'Active',
        type: 'select',
        options: [
          { value: 'true', label: 'On' },
          { value: 'false', label: 'Off' },
        ],
        defaultValue: defaults.active === false ? 'false' : 'true',
      },
    ],
  }),
  editSchoolSettings: (defaults: {
    positionSource?: string;
    precisionM?: string;
    shareMedicalWithDriver?: boolean;
    autoBoard?: boolean;
    corridorRadiusM?: string;
    arrivalImminentM?: string;
    notifyParentOnDeviation?: boolean;
  }): FormSpec => ({
    id: 'edit-school-settings',
    title: 'Transport settings',
    description:
      'How school runs locate the bus, how precise parent tracking is, and when safety alerts fire.',
    submitLabel: 'Save settings',
    fields: [
      {
        key: 'positionSource',
        label: 'Position source',
        type: 'select',
        options: [
          { value: 'hybrid', label: 'Hybrid — tracker + phone (prefer fresher tracker)' },
          { value: 'tracker', label: 'Tracker only — reject phone GPS' },
          { value: 'phone', label: 'Phone GPS only' },
        ],
        defaultValue: defaults.positionSource || 'hybrid',
        required: true,
        section: 'Location',
        hint: 'Phone GPS uses the driver app when allowed. Per-vehicle override is on Edit vehicle.',
      },
      {
        key: 'precisionM',
        label: 'Live precision (m)',
        type: 'number',
        defaultValue: defaults.precisionM ?? '50',
        hint: 'Parent live location is snapped to this radius.',
        section: 'Location',
      },
      checkboxField(
        'shareMedicalWithDriver',
        'Share medical notes with driver',
        !!defaults.shareMedicalWithDriver,
        {
          section: 'Privacy',
          hint: 'When off, medical notes stay admin-only.',
        },
      ),
      checkboxField('autoBoard', 'Auto-board on geofence', !!defaults.autoBoard, {
        section: 'Privacy',
        hint: 'Reserved — drivers still confirm boarding in the MVP.',
      }),
      {
        key: 'corridorRadiusM',
        label: 'Route corridor (m)',
        type: 'number',
        defaultValue: defaults.corridorRadiusM ?? '200',
        hint: 'Alert school_route_deviation when the bus is farther than this from the stop polyline.',
        section: 'Safety',
      },
      {
        key: 'arrivalImminentM',
        label: 'Arrival imminent (m)',
        type: 'number',
        defaultValue: defaults.arrivalImminentM ?? '500',
        hint: 'Parent push when the bus is within this distance of a waiting student’s stop.',
        section: 'Safety',
      },
      checkboxField(
        'notifyParentOnDeviation',
        'Notify parents on deviation',
        !!defaults.notifyParentOnDeviation,
        {
          section: 'Safety',
          hint: 'When off, only ops and the driver are notified.',
        },
      ),
    ],
  }),
  editRetention: (defaults: {
    retentionDays?: string;
    legalHold?: boolean;
  }): FormSpec => ({
    id: 'edit-retention',
    title: 'Data retention',
    description:
      'Controls prune-telemetry for positions. Legal hold skips prune for this organization.',
    submitLabel: 'Save settings',
    fields: [
      {
        key: 'retentionDays',
        label: 'Retention days',
        type: 'number',
        required: true,
        defaultValue: defaults.retentionDays ?? '90',
        hint: 'Between 7 and 365.',
      },
      {
        key: 'legalHold',
        label: 'Legal hold',
        type: 'select',
        options: [
          { value: 'false', label: 'Off — allow prune' },
          { value: 'true', label: 'On — skip prune' },
        ],
        defaultValue: defaults.legalHold ? 'true' : 'false',
      },
    ],
  }),
  editDriverTraining: (defaults: {
    courseName?: string;
    provider?: string;
    completedAt?: string;
    expiresAt?: string;
    notes?: string;
  }): FormSpec => ({
    id: 'edit-driver-training',
    title: 'Edit training',
    submitLabel: 'Apply',
    fields: [
      {
        key: 'courseName',
        label: 'Course name',
        required: true,
        defaultValue: defaults.courseName ?? '',
      },
      {
        key: 'provider',
        label: 'Provider',
        defaultValue: defaults.provider ?? '',
      },
      {
        key: 'completedAt',
        label: 'Completed at',
        type: 'date',
        defaultValue: defaults.completedAt ?? '',
      },
      {
        key: 'expiresAt',
        label: 'Expires at',
        type: 'date',
        defaultValue: defaults.expiresAt ?? '',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
    ],
  }),
  editDriverIncident: (defaults: {
    occurredAt?: string;
    severity?: string;
    category?: string;
    description?: string;
    status?: string;
  }): FormSpec => ({
    id: 'edit-driver-incident',
    title: 'Edit incident',
    submitLabel: 'Apply',
    fields: [
      {
        key: 'occurredAt',
        label: 'Occurred at',
        type: 'date',
        defaultValue: defaults.occurredAt ?? '',
      },
      {
        key: 'severity',
        label: 'Severity',
        type: 'select',
        options: [
          { value: 'low', label: 'Low' },
          { value: 'medium', label: 'Medium' },
          { value: 'high', label: 'High' },
        ],
        defaultValue: defaults.severity || 'medium',
      },
      {
        key: 'category',
        label: 'Category',
        required: true,
        defaultValue: defaults.category ?? '',
      },
      {
        key: 'description',
        label: 'Description',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.description ?? '',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'open', label: 'Open' },
          { value: 'closed', label: 'Closed' },
        ],
        defaultValue: defaults.status || 'open',
      },
    ],
  }),
  editJobTemplate: (defaults: {
    name?: string;
    customerName?: string;
    priority?: string;
    notes?: string;
    branchId?: string;
    requiredPayloadKg?: string;
    requiredLicenseClass?: string;
    pickupAddress?: string;
    deliveryAddress?: string;
    pickup?: { lat: number; lng: number };
    delivery?: { lat: number; lng: number };
    active?: boolean;
  }): FormSpec => ({
    id: 'edit-job-template',
    title: 'Edit job template',
    submitLabel: 'Save',
    fields: [
      {
        key: 'name',
        label: 'Name',
        required: true,
        defaultValue: defaults.name ?? '',
      },
      {
        key: 'customerName',
        label: 'Customer',
        defaultValue: defaults.customerName ?? '',
      },
      {
        key: 'priority',
        label: 'Priority',
        type: 'select',
        options: priorityOpts,
        defaultValue: defaults.priority || 'Medium',
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'textarea',
        wide: true,
        defaultValue: defaults.notes ?? '',
      },
      {
        key: 'branchId',
        label: 'Branch',
        type: 'entity',
        entity: 'branchId',
        required: false,
        defaultValue: defaults.branchId ?? '',
      },
      {
        key: 'requiredPayloadKg',
        label: 'Required payload (kg)',
        type: 'number',
        defaultValue: defaults.requiredPayloadKg ?? '',
      },
      {
        key: 'requiredLicenseClass',
        label: 'Required license class',
        defaultValue: defaults.requiredLicenseClass ?? '',
      },
      {
        key: 'stop1Address',
        label: 'Pickup address',
        required: true,
        wide: true,
        defaultValue: defaults.pickupAddress ?? '',
      },
      {
        key: 'stop2Address',
        label: 'Delivery address',
        required: true,
        wide: true,
        defaultValue: defaults.deliveryAddress ?? '',
      },
      {
        key: 'stopsMap',
        label: 'Route on map',
        type: 'mapStops',
        required: true,
        wide: true,
        hint: 'Re-place pickup (P) and delivery (D) pins to move locations.',
        defaultValue: serializeMapStopsValue({
          pickup: defaults.pickup,
          delivery: defaults.delivery,
        }),
      },
      {
        key: 'active',
        label: 'Active',
        type: 'select',
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
        defaultValue: defaults.active === false ? 'false' : 'true',
      },
      {
        key: 'vehicleId',
        label: 'Vehicle (materialize)',
        type: 'entity',
        entity: 'vehicleId',
        required: false,
        defaultValue: '',
      },
      {
        key: 'driverId',
        label: 'Driver (materialize)',
        type: 'entity',
        entity: 'driverId',
        required: false,
        defaultValue: '',
      },
      {
        key: 'reference',
        label: 'Reference (materialize)',
        required: false,
        defaultValue: '',
      },
    ],
  }),
  editJobSchedule: (defaults: {
    name?: string;
    intervalDays?: string;
    nextRunAt?: string;
    active?: boolean;
  }): FormSpec => ({
    id: 'edit-job-schedule',
    title: 'Edit recurring schedule',
    submitLabel: 'Save',
    fields: [
      {
        key: 'name',
        label: 'Name',
        defaultValue: defaults.name ?? '',
      },
      {
        key: 'intervalDays',
        label: 'Interval (days)',
        type: 'number',
        required: true,
        defaultValue: defaults.intervalDays ?? '7',
      },
      {
        key: 'nextRunAt',
        label: 'Next run',
        type: 'datetime',
        required: true,
        defaultValue: defaults.nextRunAt
          ? toDateTimeLocalValue(defaults.nextRunAt)
          : datetimeOffset(1, 8, 0),
      },
      {
        key: 'active',
        label: 'Active',
        type: 'select',
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
        defaultValue: defaults.active === false ? 'false' : 'true',
      },
    ],
  }),
  editJobFailureReason: (defaults: {
    code?: string;
    label?: string;
    active?: boolean;
  }): FormSpec => ({
    id: 'edit-job-failure-reason',
    title: 'Edit failure reason',
    submitLabel: 'Save',
    fields: [
      {
        key: 'code',
        label: 'Code',
        required: true,
        defaultValue: defaults.code ?? '',
      },
      {
        key: 'label',
        label: 'Label',
        required: true,
        defaultValue: defaults.label ?? '',
      },
      {
        key: 'active',
        label: 'Active',
        type: 'select',
        options: [
          { value: 'true', label: 'Yes' },
          { value: 'false', label: 'No' },
        ],
        defaultValue: defaults.active === false ? 'false' : 'true',
      },
    ],
  }),
  exportIftaQuarter: (): FormSpec => ({
    id: 'export-ifta-quarter',
    title: 'Create quarter package',
    description:
      'Pick a quarter to create a jurisdiction mileage package. Mark submitted later after you file with the authority yourself — Ostoul does not electronic-file.',
    submitLabel: 'Create quarter package',
    fields: [
      {
        key: 'year',
        label: 'Year',
        required: true,
        defaultValue: String(new Date().getFullYear()),
      },
      {
        key: 'quarter',
        label: 'Quarter',
        type: 'select',
        options: [
          { value: '1', label: 'Q1 (Jan–Mar)' },
          { value: '2', label: 'Q2 (Apr–Jun)' },
          { value: '3', label: 'Q3 (Jul–Sep)' },
          { value: '4', label: 'Q4 (Oct–Dec)' },
        ],
        defaultValue: String(Math.floor(new Date().getMonth() / 3) + 1),
        required: true,
      },
    ],
  }),
  markFilingSubmitted: (defaults?: { externalRef?: string; notes?: string }): FormSpec => ({
    id: 'mark-filing-submitted',
    title: 'Mark submitted',
    description:
      'Confirm that you submitted this package to the authority outside Ostoul. Optional reference number only — no electronic filing.',
    submitLabel: 'Mark submitted',
    fields: [
      {
        key: 'externalRef',
        label: 'Authority reference (optional)',
        defaultValue: defaults?.externalRef || '',
      },
      {
        key: 'notes',
        label: 'Notes (optional)',
        defaultValue: defaults?.notes || '',
      },
    ],
  }),
  appSettings: (defaults: {
    theme?: string;
    density?: string;
    account?: string;
    notifyEmail?: boolean;
    emailProvider?: boolean;
    notifyWebPush?: boolean;
    webPushProvider?: boolean;
    locale?: string;
    currency?: string;
    currencyOptions?: Array<{ value: string; label: string }>;
    mapStyle?: string;
    mapStyleOptions?: Array<{ value: string; label: string }>;
    mfaEnabled?: boolean;
    mfaRequired?: boolean;
    canAdminMfaPolicy?: boolean;
  }): FormSpec => ({
    id: 'app-settings',
    title: 'Settings',
    description: defaults.account
      ? `Signed in as ${defaults.account}`
      : 'Appearance and session preferences.',
    submitLabel: 'Apply',
    fields: [
      {
        key: 'theme',
        label: 'Theme',
        type: 'select',
        options: [
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ],
        defaultValue: defaults.theme ?? 'light',
        required: true,
      },
      {
        key: 'locale',
        label: 'Language',
        type: 'select',
        options: [
          { value: 'en', label: 'English' },
          { value: 'fr', label: 'Français' },
          { value: 'ar', label: 'العربية' },
        ],
        defaultValue: defaults.locale ?? 'en',
        required: true,
      },
      {
        key: 'currency',
        label: 'Currency',
        type: 'select',
        options:
          defaults.currencyOptions && defaults.currencyOptions.length > 0
            ? defaults.currencyOptions
            : currencySelectOptions(),
        defaultValue: defaults.currency ?? getStoredCurrency(),
        required: true,
        hint: 'Organization default for money display and new rate plans, deposits, and costs.',
      },
      {
        key: 'density',
        label: 'Density',
        type: 'select',
        options: [
          { value: 'operational', label: 'Operational' },
          { value: 'calm', label: 'Calm' },
        ],
        defaultValue: defaults.density ?? 'operational',
        required: true,
      },
      {
        key: 'mapStyle',
        label: 'Map style',
        type: 'select',
        options:
          defaults.mapStyleOptions && defaults.mapStyleOptions.length > 0
            ? defaults.mapStyleOptions
            : [
                { value: 'bright', label: 'Bright' },
                { value: 'liberty', label: 'Liberty' },
                { value: 'positron', label: 'Positron' },
                { value: 'dark', label: 'Dark' },
                { value: 'fiord', label: 'Fiord' },
              ],
        defaultValue: defaults.mapStyle ?? 'bright',
        required: true,
      },
      {
        key: 'notifyEmail',
        label: 'Email notifications',
        type: 'select',
        options: [
          { value: 'off', label: 'Off' },
          {
            value: 'on',
            label: defaults.emailProvider
              ? 'On (alert emails)'
              : 'On (saved; SMTP not configured)',
          },
        ],
        defaultValue: defaults.notifyEmail ? 'on' : 'off',
        hint: defaults.emailProvider
          ? 'Sends overspeed and alert fan-out to your account email.'
          : 'Preference is stored; outbound email requires OSTOUL_EMAIL_* on the API.',
        required: true,
      },
      {
        key: 'notifyWebPush',
        label: 'Browser push notifications',
        type: 'select',
        options: [
          { value: 'off', label: 'Off' },
          {
            value: 'on',
            label: defaults.webPushProvider
              ? 'On (this browser)'
              : 'On (saved; VAPID not configured)',
          },
        ],
        defaultValue: defaults.notifyWebPush ? 'on' : 'off',
        hint: defaults.webPushProvider
          ? 'Alerts fan out to this browser when permission is granted.'
          : 'Preference is stored; outbound push requires OSTOUL_VAPID_* on the API.',
        required: true,
      },
      {
        key: 'mfaAction',
        label: 'Security — authenticator (TOTP)',
        type: 'select',
        options: defaults.mfaEnabled
          ? [
              { value: 'keep', label: 'Enabled — keep' },
              { value: 'disable', label: 'Disable MFA…' },
            ]
          : [
              { value: 'keep', label: 'Off — keep' },
              { value: 'enroll', label: 'Enroll authenticator…' },
            ],
        defaultValue: 'keep',
        required: true,
        hint: 'RFC 6238 TOTP. Backup codes are shown once after enrollment.',
      },
      ...(defaults.canAdminMfaPolicy
        ? [
            {
              key: 'mfaRequired',
              label: 'Require MFA for password login',
              type: 'select' as const,
              options: [
                { value: 'false', label: 'Optional (user opt-in)' },
                { value: 'true', label: 'Required for all users' },
              ],
              defaultValue: defaults.mfaRequired ? 'true' : 'false',
              required: true,
              hint: 'SSO logins skip Ostoul TOTP (IdP MFA trusted).',
            },
          ]
        : []),
      {
        key: 'currentPassword',
        label: 'Current password',
        type: 'password',
        placeholder: 'Leave blank to keep password',
        required: false,
        wide: true,
      },
      {
        key: 'newPassword',
        label: 'New password',
        type: 'password',
        placeholder: 'Leave blank to keep password',
        hint: 'At least 12 characters when changing password.',
        required: false,
        wide: true,
      },
      {
        key: 'action',
        label: 'After apply',
        type: 'select',
        options: [
          { value: 'save', label: 'Keep session' },
          { value: 'logout', label: 'Sign out' },
        ],
        defaultValue: 'save',
        required: true,
      },
    ],
  }),
  switchOrg: (defaults: {
    orgId?: string;
    options: { value: string; label: string }[];
  }): FormSpec => ({
    id: 'switch-org',
    title: 'Switch organization',
    description: 'Changes the active tenant for this session (X-Org-Id).',
    submitLabel: 'Switch',
    fields: [
      {
        key: 'orgId',
        label: 'Organization',
        type: 'select',
        options: defaults.options,
        defaultValue: defaults.orgId ?? defaults.options[0]?.value ?? '',
        required: true,
      },
    ],
  }),
  orgProfile: (defaults: {
    name?: string;
    plan?: string;
    orgId?: string;
    reportHeader?: string;
    reportFooter?: string;
    hasLogo?: boolean;
    brandingEnabled?: boolean;
  }): FormSpec => ({
    id: 'org-profile',
    title: 'Organization profile',
    description: defaults.orgId
      ? `Organization ${defaults.orgId}${defaults.plan ? ` · ${defaults.plan}` : ''}`
      : 'Update your organization display name.',
    submitLabel: 'Save',
    fields: [
      {
        key: 'name',
        label: 'Organization name',
        defaultValue: defaults.name ?? '',
        required: true,
        wide: true,
      },
      ...(defaults.brandingEnabled
        ? [
            {
              key: 'reportHeader',
              label: 'Report header',
              type: 'textarea' as const,
              defaultValue: defaults.reportHeader ?? '',
              wide: true,
              hint: 'Shown at the top of scheduled executive reports.',
            },
            {
              key: 'reportFooter',
              label: 'Report footer',
              type: 'textarea' as const,
              defaultValue: defaults.reportFooter ?? '',
              wide: true,
              hint: 'Shown at the bottom of scheduled executive reports.',
            },
            {
              key: 'logo',
              label: defaults.hasLogo ? 'Replace logo' : 'Organization logo',
              type: 'file' as const,
              accept: 'image/jpeg,image/png,image/webp',
              required: false,
              hint: defaults.hasLogo
                ? 'Leave empty to keep the current logo.'
                : 'JPEG, PNG, or WebP. Requires org_branding.',
            },
            ...(defaults.hasLogo
              ? [
                  {
                    key: 'clearLogo',
                    label: 'Remove logo',
                    type: 'select' as const,
                    options: [
                      { value: 'keep', label: 'Keep current logo' },
                      { value: 'clear', label: 'Remove logo' },
                    ],
                    defaultValue: 'keep',
                  },
                ]
              : []),
          ]
        : []),
    ],
  }),
  messageDriver: (defaults: {
    name?: string;
    smsEnabled?: boolean;
  }): FormSpec => ({
    id: 'message-driver',
    title: defaults.name ? `Message ${defaults.name}` : 'Message driver',
    description: defaults.smsEnabled
      ? 'Send an in-app note or SMS to the driver phone on file.'
      : 'Records a dispatcher note. SMS requires Twilio (OSTOUL_SMS_*) on the API.',
    submitLabel: 'Send',
    fields: [
      {
        key: 'body',
        label: 'Message',
        type: 'textarea',
        required: true,
        wide: true,
      },
      {
        key: 'channel',
        label: 'Channel',
        type: 'select',
        options: defaults.smsEnabled
          ? [
              { value: 'log', label: 'In-app log' },
              { value: 'sms', label: 'SMS' },
            ]
          : [{ value: 'log', label: 'In-app log' }],
        defaultValue: 'log',
        hint: defaults.smsEnabled
          ? undefined
          : 'SMS is unavailable until Twilio (OSTOUL_SMS_*) is configured on the API.',
        required: true,
      },
    ],
  }),
};

export function getCreateFormSpec(view: string): FormSpec | null {
  if (view === 'alerts') return createFormSpecs['alert-rule'] ?? null;
  return createFormSpecs[view] ?? null;
}
