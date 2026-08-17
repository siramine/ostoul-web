import { describe, expect, it } from 'vitest';
import ar from '../i18n/locales/ar.json';
import en from '../i18n/locales/en.json';
import fr from '../i18n/locales/fr.json';
import { listEmptyI18nKeys, listIsFiltered } from './listEmpty';

describe('listIsFiltered', () => {
  it('treats blank query and empty filters as unfiltered', () => {
    expect(listIsFiltered('', {})).toBe(false);
    expect(listIsFiltered('   ', {})).toBe(false);
    expect(listIsFiltered('', { status: 'all' })).toBe(false);
  });

  it('detects query or non-all filters', () => {
    expect(listIsFiltered('atlas', {})).toBe(true);
    expect(listIsFiltered('', { status: 'active' })).toBe(true);
  });
});

describe('listEmptyI18nKeys', () => {
  it('uses none-yet copy when unfiltered', () => {
    expect(listEmptyI18nKeys('', {}, false)).toEqual({
      title: 'list.emptyNone',
      hint: 'list.emptyNoneHint',
    });
    expect(listEmptyI18nKeys('', {}, true)).toEqual({
      title: 'list.emptyNone',
      hint: 'list.emptyNoneHintCreate',
    });
  });

  it('uses filter language when query or filter is set', () => {
    expect(listEmptyI18nKeys('x', {}, true)).toEqual({
      title: 'list.emptyFilter',
      hint: 'list.emptyFilterHint',
    });
    expect(listEmptyI18nKeys('', { group: 'North' }, false)).toEqual({
      title: 'list.emptyFilter',
      hint: 'list.emptyFilterHint',
    });
  });
});

describe('list empty i18n keys', () => {
  const locales = { en, fr, ar };

  it('has empty keys in en/fr/ar', () => {
    for (const [locale, messages] of Object.entries(locales)) {
      const list = messages.list;
      expect(list.emptyNone, locale).toBeTruthy();
      expect(list.emptyNoneHint, locale).toBeTruthy();
      expect(list.emptyNoneHintCreate, locale).toBeTruthy();
      expect(list.emptyFilter, locale).toBeTruthy();
      expect(list.emptyFilterHint, locale).toBeTruthy();
    }
  });

  it('does not reuse filter language for an unfiltered empty list', () => {
    expect(en.list.emptyNone).not.toBe(en.list.emptyFilter);
    expect(en.list.emptyNone).toMatch(/yet/i);
    expect(en.list.emptyFilter).toMatch(/filter|match/i);
  });
});
