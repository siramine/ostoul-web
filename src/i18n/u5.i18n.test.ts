import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import i18n from './index';

const HOT_VEHICLE_FIELDS = [
  'plate',
  'model',
  'vin',
  'fleetId',
  'classId',
  'groupId',
  'deviceId',
  'branchId',
  'fuelType',
  'year',
  'color',
  'notes',
  'photo',
] as const;

const HOT_JOB_FIELDS = [
  'reference',
  'customerName',
  'priority',
  'notes',
  'stop1Address',
  'stop2Address',
  'stopsMap',
] as const;

const HOT_REVIEW_FIELDS = [
  'punctuality',
  'cleanliness',
  'communication',
  'vehicleRespect',
  'comment',
] as const;

const KPI_KEYS = [
  'overview.kpi.activeVehicles',
  'overview.kpi.activeVehiclesNote',
  'overview.kpi.activeTrips',
  'overview.kpi.activeTripsNote',
  'overview.kpi.openAlerts',
  'overview.kpi.openAlertsNote',
  'overview.kpi.distance24h',
  'overview.kpi.distance24hNote',
] as const;

const STATUS_KEYS = [
  'overview.status.moving',
  'overview.status.idling',
  'overview.status.parked',
  'overview.status.offline',
  'overview.status.maintenance',
  'overview.status.critical',
] as const;

describe('U5 i18n coverage', () => {
  it('Arabic overview KPIs and status labels are translated (not English leftovers)', async () => {
    await i18n.changeLanguage('ar');
    for (const key of KPI_KEYS) {
      const v = String(i18n.t(key));
      expect(v).not.toBe(key);
      expect(v).not.toMatch(/Active vehicles|In motion|Open alerts|Distance 24h/i);
    }
    for (const key of STATUS_KEYS) {
      const v = String(i18n.t(key));
      expect(v).not.toBe(key);
      expect(v).not.toMatch(/^(Moving|Idling|Parked|Offline|Maintenance|Critical)$/);
    }
    expect(String(i18n.t('overview.donutActive'))).not.toBe('Active');
    expect(String(i18n.t('topbar.connected'))).not.toBe('Connected');
    expect(String(i18n.t('topbar.density.operational'))).not.toBe('Operational');
    expect(String(i18n.t('map.styles.bright'))).not.toBe('Bright');
  });

  it('Arabic vehicle / job / renter-review field labels resolve without English defaults', async () => {
    await i18n.changeLanguage('ar');
    for (const key of HOT_VEHICLE_FIELDS) {
      const scoped = String(i18n.t(`forms.vehicles.fields.${key}`));
      const flat = String(i18n.t(`forms.fields.${key}`));
      const resolved =
        scoped !== `forms.vehicles.fields.${key}` ? scoped : flat;
      expect(resolved).not.toBe(`forms.fields.${key}`);
      if (key !== 'vin') {
        expect(resolved).not.toMatch(/^(Plate|Model|Fleet|Class|Group|Device|Branch|Fuel type|Year|Color|Notes|Photo)$/);
      }
    }
    for (const key of HOT_JOB_FIELDS) {
      const scoped = String(i18n.t(`forms.jobs.fields.${key}`));
      const flat = String(i18n.t(`forms.fields.${key}`));
      const resolved = scoped !== `forms.jobs.fields.${key}` ? scoped : flat;
      expect(resolved).not.toMatch(/Stop 1 address|Stop 2 address/);
      expect(resolved).not.toBe(`forms.fields.${key}`);
    }
    for (const key of HOT_REVIEW_FIELDS) {
      const scoped = String(i18n.t(`forms.rental-renter-review.fields.${key}`));
      expect(scoped).not.toBe(`forms.rental-renter-review.fields.${key}`);
      expect(scoped).not.toMatch(/Punctuality|Cleanliness|Respect for vehicle/);
    }
  });

  it('sidebar footer uses logical text-align start', () => {
    const css = readFileSync('src/components/layout/layout.module.css', 'utf8');
    expect(css).toMatch(/\.userMeta\s*\{[^}]*text-align:\s*start/);
    const tsx = readFileSync('src/components/layout/Sidebar.tsx', 'utf8');
    expect(tsx).not.toMatch(/textAlign:\s*['"]left['"]/);
    expect(tsx).toMatch(/styles\.userMeta/);
  });

  it('plan names keep translator note and RMA stays product abbreviation', () => {
    const en = JSON.parse(readFileSync('src/i18n/locales/en.json', 'utf8')) as {
      billing: { plans: Record<string, string> };
      nav: Record<string, string>;
    };
    expect(en.billing.plans._translatorNote).toMatch(/Professional|Enterprise|product/i);
    expect(en.nav.rma).toBe('RMA');
    expect(en.nav._translatorNoteRma).toMatch(/RMA/);
  });
});
