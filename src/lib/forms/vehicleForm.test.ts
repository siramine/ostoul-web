import { describe, expect, it } from 'vitest';
import ar from '../../i18n/locales/ar.json';
import en from '../../i18n/locales/en.json';
import fr from '../../i18n/locales/fr.json';
import { defaultsFromSpec, validateForm } from './helpers';
import { createFormSpecs } from './specs';

describe('vehicles create form (U6.1)', () => {
  const spec = createFormSpecs.vehicles;

  it('keeps plate and model required; optional fields start under More details', () => {
    expect(spec.collapsedSections).toEqual(['More details']);
    const required = spec.fields.filter((f) => f.section === 'Required');
    const more = spec.fields.filter((f) => f.section === 'More details');
    expect(required.map((f) => f.key)).toEqual(['plate', 'model']);
    expect(required.every((f) => f.required === true)).toBe(true);
    expect(more.map((f) => f.key)).toEqual([
      'fleetId',
      'vin',
      'classId',
      'groupId',
      'deviceId',
      'branchId',
      'fuelType',
      'year',
      'color',
      'notes',
      'photo',
    ]);
    expect(more.every((f) => f.required === false)).toBe(true);
  });

  it('accepts first save with only plate and model', () => {
    const values = defaultsFromSpec(spec);
    values.plate = '12345-A-6';
    values.model = 'Actros';
    expect(validateForm(spec, values)).toBeNull();
  });

  it('rejects submit without plate or model', () => {
    const values = defaultsFromSpec(spec);
    expect(validateForm(spec, values)).toMatch(/Plate/i);
    values.plate = '12345-A-6';
    expect(validateForm(spec, values)).toMatch(/Model/i);
  });
});

describe('vehicle form section i18n', () => {
  it('has Required / More details in en/fr/ar', () => {
    for (const [locale, messages] of Object.entries({ en, fr, ar })) {
      const sections = messages.forms.sections;
      expect(sections.Required, locale).toBeTruthy();
      expect(sections['More details'], locale).toBeTruthy();
    }
  });
});
