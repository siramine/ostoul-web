import type { FormSpec, FormValues } from './types';
import { formFile, formString } from './types';
import { toDateInputValue, toDateTimeLocalValue } from './dates';
import {
  mapStopsComplete,
  parseMapStopsValue,
} from '../../components/overlays/MapStopsField';

export function defaultsFromSpec(spec: FormSpec): FormValues {
  const values: FormValues = {};
  for (const f of spec.fields) {
    if (f.type === 'image' || f.type === 'file' || f.type === 'signature') {
      values[f.key] = null;
    } else if (f.type === 'mapStops') {
      values[f.key] = f.defaultValue ?? '{}';
    } else if (f.type === 'date') {
      values[f.key] = f.defaultValue
        ? toDateInputValue(f.defaultValue)
        : '';
    } else if (f.type === 'datetime') {
      values[f.key] = f.defaultValue
        ? toDateTimeLocalValue(f.defaultValue)
        : '';
    } else if (f.type === 'checkbox') {
      values[f.key] = f.defaultValue === 'true' ? 'true' : 'false';
    } else {
      values[f.key] = f.defaultValue ?? '';
    }
  }
  return values;
}

export function validateForm(
  spec: FormSpec,
  values: FormValues,
): string | null {
  for (const f of spec.fields) {
    // Notes are always optional across forms.
    if (f.key === 'notes') continue;
    let mustFill = false;
    if (f.requiredWhen) {
      const when = f.requiredWhen;
      if (when.unlessField && formString(values, when.unlessField).trim()) {
        mustFill = false;
      } else {
        mustFill = formString(values, when.field).trim() === when.equals;
      }
    } else if (f.required !== false) {
      mustFill = true;
    }
    if (f.type === 'image' || f.type === 'file' || f.type === 'signature') {
      if (mustFill && !formFile(values, f.key)) return `${f.label} is required.`;
      continue;
    }
    if (f.type === 'mapStops') {
      if (!mustFill) continue;
      const parsed = parseMapStopsValue(formString(values, f.key));
      if (!mapStopsComplete(parsed)) {
        return 'Place both pickup and delivery pins on the map.';
      }
      continue;
    }
    if (f.type === 'checkbox') continue;
    const v = formString(values, f.key).trim();
    if (mustFill && !v) return `${f.label} is required.`;
    if (f.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      return `Enter a valid email for ${f.label}.`;
    }
    if (f.type === 'number' && v && !Number.isFinite(Number(v))) {
      return `${f.label} must be a number.`;
    }
  }
  return null;
}

export function numOr(v: string, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}
