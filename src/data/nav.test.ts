import { describe, expect, it } from 'vitest';
import ar from '../i18n/locales/ar.json';
import en from '../i18n/locales/en.json';
import fr from '../i18n/locales/fr.json';
import {
  isNavGroupExpanded,
  NAV_GROUPS,
  NAV_GROUPS_EXPANDED_BY_DEFAULT,
  parseNavGroupPrefs,
  toggleNavGroupPref,
} from './nav';

const LOCALES = { en, fr, ar } as const;

function navItemIds(): string[] {
  return NAV_GROUPS.flatMap((g) => g.items.map((item) => item.id));
}

describe('nav group collapse defaults', () => {
  it('expands Live, Dispatch, Fleet, People and collapses the rest', () => {
    expect([...NAV_GROUPS_EXPANDED_BY_DEFAULT].sort()).toEqual(
      ['Dispatch', 'Fleet', 'Live', 'People'].sort(),
    );
    expect(isNavGroupExpanded('Live', {})).toBe(true);
    expect(isNavGroupExpanded('Dispatch', {})).toBe(true);
    expect(isNavGroupExpanded('School', {})).toBe(false);
    expect(isNavGroupExpanded('Waste', {})).toBe(false);
    expect(isNavGroupExpanded('Administration', {})).toBe(false);
  });

  it('parses ostoul_nav_groups overrides and ignores junk', () => {
    expect(parseNavGroupPrefs('{"School":true}')).toEqual({ School: true });
    expect(parseNavGroupPrefs('not-json')).toEqual({});
    expect(parseNavGroupPrefs('{"School":"yes"}')).toEqual({});
  });

  it('toggle stores only overrides from the default', () => {
    const opened = toggleNavGroupPref('School', {});
    expect(opened).toEqual({ School: true });
    expect(toggleNavGroupPref('School', opened)).toEqual({});
    const closedLive = toggleNavGroupPref('Live', {});
    expect(closedLive).toEqual({ Live: false });
  });
});

describe('nav locale keys', () => {
  it('has a locale key for every NAV_GROUPS id in en/fr/ar', () => {
    for (const [locale, messages] of Object.entries(LOCALES)) {
      const nav = messages.nav as Record<string, unknown>;
      for (const id of navItemIds()) {
        expect(typeof nav[id], `${locale} nav.${id}`).toBe('string');
        expect(String(nav[id]).length, `${locale} nav.${id}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('unique nav labels', () => {
  it('has unique visible labels in each locale', () => {
    for (const [locale, messages] of Object.entries(LOCALES)) {
      const nav = messages.nav as Record<string, unknown>;
      const labels = navItemIds().map((id) => String(nav[id] ?? ''));
      const dupes = labels.filter((label, i) => labels.indexOf(label) !== i);
      expect(dupes, locale).toEqual([]);
    }
  });

  it('uses distinct English fallbacks in NAV_GROUPS', () => {
    const labels = NAV_GROUPS.flatMap((g) => g.items.map((item) => item.label));
    const dupes = labels.filter((label, i) => labels.indexOf(label) !== i);
    expect(dupes).toEqual([]);
  });
});
