import { describe, expect, it } from 'vitest';
import ar from '../i18n/locales/ar.json';
import en from '../i18n/locales/en.json';
import fr from '../i18n/locales/fr.json';
import {
  EMPTY_VERTICAL_EXCEPTIONS,
  verticalGroupBadges,
} from './verticalExceptions';

describe('verticalGroupBadges', () => {
  it('does not badge when every count is zero', () => {
    expect(verticalGroupBadges(EMPTY_VERTICAL_EXCEPTIONS)).toEqual({});
  });

  it('badges only groups with open exceptions', () => {
    expect(
      verticalGroupBadges({
        rentalOverdue: 3,
        wasteMisses: 0,
        coldChainOpen: 2,
      }),
    ).toEqual({
      Rental: { label: '3', tone: 'warn' },
      'Cold-chain': { label: '2', tone: 'critical' },
    });
  });

  it('never badges Construction or Field service', () => {
    const badges = verticalGroupBadges({
      rentalOverdue: 1,
      wasteMisses: 4,
      coldChainOpen: 1,
    });
    expect(badges.Construction).toBeUndefined();
    expect(badges['Field service']).toBeUndefined();
    expect(Object.keys(badges).sort()).toEqual(['Cold-chain', 'Rental', 'Waste']);
  });
});

describe('idle vertical empty i18n', () => {
  const locales = { en, fr, ar };

  it('drops Professional+ from entitled construction empty hints', () => {
    for (const [locale, messages] of Object.entries(locales)) {
      expect(messages.construction.emptyHint, locale).toBeTruthy();
      expect(messages.construction.emptyMovementHint, locale).toBeTruthy();
      expect(messages.construction.emptyHint, locale).not.toMatch(/Professional\+/);
      expect(messages.construction.emptyMovementHint, locale).not.toMatch(/Professional\+/);
    }
  });

  it('keeps upgrade copy on the plan-required screen', () => {
    expect(en.construction.planRequiredHint).toMatch(/plan|Upgrade/i);
    expect(en.construction.emptyHint).not.toBe(en.construction.planRequiredHint);
  });

  it('has create-screen links for construction / field service / waste', () => {
    for (const [locale, messages] of Object.entries(locales)) {
      expect(messages.construction.openWorksites, locale).toBeTruthy();
      expect(messages.fieldService.openPresets, locale).toBeTruthy();
      expect(messages.waste.openContracts, locale).toBeTruthy();
      expect(messages.waste.emptyContractsHint, locale).toBeTruthy();
    }
  });

  it('has renter-history list keys in en/fr/ar', () => {
    for (const [locale, messages] of Object.entries(locales)) {
      const rental = messages.rental;
      expect(rental.historyTitle, locale).toBeTruthy();
      expect(rental.searchCustomers, locale).toBeTruthy();
      expect(rental.colCompleted, locale).toBeTruthy();
      expect(rental.colAvgScore, locale).toBeTruthy();
      expect(rental.emptyList, locale).toBeTruthy();
      expect(rental.emptyListHint, locale).toBeTruthy();
    }
  });
});
