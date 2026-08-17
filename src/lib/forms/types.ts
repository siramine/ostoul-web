export type FormFieldType =
  | 'text'
  | 'number'
  | 'email'
  | 'password'
  | 'select'
  | 'textarea'
  | 'date'
  | 'datetime'
  | 'color'
  | 'entity'
  | 'image'
  | 'file'
  /** Click map to set pickup + delivery lat/lng (JSON string value). */
  | 'mapStops'
  /** Canvas signature → PNG File. */
  | 'signature'
  /** Boolean stored as "true" / "false". */
  | 'checkbox';

/** Live entity pickers — options resolved from API/app state. */
export type FormEntity =
  | 'fleet'
  | 'vehiclePlate'
  | 'vehicleId'
  | 'driver'
  | 'driverId'
  | 'site'
  | 'user'
  | 'userId'
  | 'deviceModel'
  | 'firmware'
  | 'asset'
  | 'vehicleClass'
  | 'vehicleGroup'
  | 'deviceId'
  | 'siteId'
  | 'warrantyId'
  | 'branchId'
  | 'vendorId'
  | 'jobTemplateId'
  | 'rentalCustomerId'
  | 'rentalRatePlanId'
  | 'rentalAgreementId'
  | 'schoolStudentId'
  | 'schoolGuardianId'
  | 'schoolRouteId'
  | 'customRoleId'
  | 'geofenceId'
  /** Resolves from sibling `entityType` field (vehicle | driver | asset). */
  | 'complianceEntity';

export interface FormFieldOption {
  value: string;
  label: string;
}

export interface FormField {
  key: string;
  label: string;
  type?: FormFieldType;
  placeholder?: string;
  required?: boolean;
  /**
   * When set, the field is required only if another field equals this value
   * (e.g. IMEI required when kind === 'item').
   * If `unlessField` is set and non-empty, the conditional requirement is skipped
   * (e.g. skip IMEI when linking an existing deviceId).
   */
  requiredWhen?: { field: string; equals: string; unlessField?: string };
  defaultValue?: string;
  options?: FormFieldOption[];
  /** When type is `entity`, which live list to bind. */
  entity?: FormEntity;
  /**
   * Multi-select for `select` / `entity` fields.
   * Value is stored as a comma-separated string of option values.
   */
  multiple?: boolean;
  hint?: string;
  /** Full-width row spanning both columns when layout is grid */
  wide?: boolean;
  /** Group consecutive fields under a section heading in the modal. */
  section?: string;
  /** Accept attribute for file/image inputs */
  accept?: string;
}

export interface FormSpec {
  id: string;
  title: string;
  description?: string;
  submitLabel?: string;
  fields: FormField[];
  /**
   * Section titles that start collapsed as a disclosure
   * (e.g. vehicle “More details”). Required fields stay visible.
   */
  collapsedSections?: string[];
}

export type FormValue = string | File | null;
export type FormValues = Record<string, FormValue>;

export function formString(values: FormValues, key: string): string {
  const v = values[key];
  return typeof v === 'string' ? v : '';
}

export function formFile(values: FormValues, key: string): File | null {
  const v = values[key];
  return v instanceof File ? v : null;
}
