import { describe, expect, it } from 'vitest';
import ar from '../i18n/locales/ar.json';
import en from '../i18n/locales/en.json';
import fr from '../i18n/locales/fr.json';
import { jobsEmptyI18nKeys } from './JobsView';

describe('jobsEmptyI18nKeys', () => {
  it('uses none-yet copy when query and statusFilter are empty', () => {
    expect(jobsEmptyI18nKeys('', '')).toEqual({
      title: 'jobs.emptyNone',
      hint: 'jobs.emptyNoneHint',
    });
    expect(jobsEmptyI18nKeys('   ', '')).toEqual({
      title: 'jobs.emptyNone',
      hint: 'jobs.emptyNoneHint',
    });
  });

  it('uses active-set copy for the default assigned/in_progress filter', () => {
    expect(jobsEmptyI18nKeys('', 'active')).toEqual({
      title: 'jobs.emptyActive',
      hint: 'jobs.emptyActiveHint',
    });
  });

  it('keeps filter language when a query or status is set', () => {
    expect(jobsEmptyI18nKeys('atlas', '')).toEqual({
      title: 'jobs.empty',
      hint: 'jobs.emptyHint',
    });
    expect(jobsEmptyI18nKeys('', 'assigned')).toEqual({
      title: 'jobs.empty',
      hint: 'jobs.emptyHint',
    });
  });
  it('uses assignment language for driver empty states (no filter lecture)', () => {
    expect(jobsEmptyI18nKeys('', 'active', 'driver')).toEqual({
      title: 'jobs.emptyDriver',
      hint: 'jobs.emptyDriverHint',
    });
    expect(jobsEmptyI18nKeys('', '', 'driver')).toEqual({
      title: 'jobs.emptyDriver',
      hint: 'jobs.emptyDriverHint',
    });
    expect(jobsEmptyI18nKeys('atlas', 'active', 'driver')).toEqual({
      title: 'jobs.emptyDriverSearch',
      hint: 'jobs.emptyDriverSearchHint',
    });
  });
});

describe('jobs empty i18n keys', () => {
  const locales = { en, fr, ar };

  it('has none-yet and filter keys in en/fr/ar', () => {
    for (const [locale, messages] of Object.entries(locales)) {
      const jobs = messages.jobs;
      expect(jobs.emptyNone, locale).toBeTruthy();
      expect(jobs.emptyNoneHint, locale).toBeTruthy();
      expect(jobs.emptyActive, locale).toBeTruthy();
      expect(jobs.emptyActiveHint, locale).toBeTruthy();
      expect(jobs.empty, locale).toBeTruthy();
      expect(jobs.emptyHint, locale).toBeTruthy();
      expect(jobs.emptyDriver, locale).toBeTruthy();
      expect(jobs.emptyDriverHint, locale).toBeTruthy();
      expect(jobs.emptyDriverSearch, locale).toBeTruthy();
      expect(jobs.emptyDriverSearchHint, locale).toBeTruthy();
      expect(jobs.myTitle, locale).toBeTruthy();
      expect(jobs.new, locale).toBeTruthy();
    }
  });

  it('does not reuse filter language for an unfiltered empty list', () => {
    expect(en.jobs.emptyNone).toBe('No jobs yet');
    expect(en.jobs.empty).toMatch(/filter/i);
    expect(en.jobs.emptyNone).not.toBe(en.jobs.empty);
    expect(fr.jobs.emptyNone).not.toBe(fr.jobs.empty);
    expect(ar.jobs.emptyNone).not.toBe(ar.jobs.empty);
  });

  it('driver empty copy is assignment language, not filter lecture', () => {
    expect(en.jobs.emptyDriver).toBe('No jobs assigned to you');
    expect(en.jobs.emptyDriverHint).toMatch(/clear/i);
    expect(en.jobs.emptyDriverHint).not.toMatch(/filter/i);
    expect(en.jobs.emptyDriver).not.toBe(en.jobs.emptyActive);
  });
});
