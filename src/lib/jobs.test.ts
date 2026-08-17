import { describe, expect, it } from 'vitest';
import {
  DEFAULT_JOB_STATUS_FILTER,
  isActiveJobFilter,
  isActiveJobStatus,
  jobMatchesStatusFilter,
  mergeJobPages,
} from './jobs';

describe('active job filter', () => {
  it('defaults to the active set used by Overview', () => {
    expect(DEFAULT_JOB_STATUS_FILTER).toBe('active');
    expect(isActiveJobFilter('active')).toBe(true);
    expect(isActiveJobFilter('')).toBe(false);
  });

  it('treats assigned, in_progress, and active as the same Overview set', () => {
    expect(isActiveJobStatus('assigned')).toBe(true);
    expect(isActiveJobStatus('in_progress')).toBe(true);
    expect(isActiveJobStatus('active')).toBe(true);
    expect(isActiveJobStatus('completed')).toBe(false);
    expect(isActiveJobStatus('draft')).toBe(false);
  });

  it('keeps Overview rows visible on Jobs with the default filter', () => {
    expect(jobMatchesStatusFilter('in_progress', DEFAULT_JOB_STATUS_FILTER)).toBe(true);
    expect(jobMatchesStatusFilter('assigned', DEFAULT_JOB_STATUS_FILTER)).toBe(true);
    expect(jobMatchesStatusFilter('completed', DEFAULT_JOB_STATUS_FILTER)).toBe(false);
    expect(jobMatchesStatusFilter('completed', '')).toBe(true);
  });
});

describe('mergeJobPages', () => {
  it('dedupes by id across assigned + in_progress fetches', () => {
    const items = mergeJobPages([
      { items: [{ id: 'j1', status: 'assigned' }, { id: 'j2', status: 'assigned' }] },
      { items: [{ id: 'j2', status: 'in_progress' }, { id: 'j3', status: 'in_progress' }] },
    ]);
    expect(items.map((j) => j.id).sort()).toEqual(['j1', 'j2', 'j3']);
  });
});
