export type FormFieldType =
  | 'text'
  | 'number'
  | 'email'
  | 'select'
  | 'textarea'
  | 'date'
  | 'color'
  | 'entity';

/** Live entity pickers — options resolved from API/app state. */
export type FormEntity =
  | 'fleet'
  | 'vehiclePlate'
  | 'vehicleId'
  | 'driver'
  | 'driverId'
  | 'site'
  | 'user'
  | 'deviceModel'
  | 'firmware'
  | 'asset'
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
  defaultValue?: string;
  options?: FormFieldOption[];
  /** When type is `entity`, which live list to bind. */
  entity?: FormEntity;
  hint?: string;
  /** Full-width row spanning both columns when layout is grid */
  wide?: boolean;
}

export interface FormSpec {
  id: string;
  title: string;
  description?: string;
  submitLabel?: string;
  fields: FormField[];
}

export type FormValues = Record<string, string>;
