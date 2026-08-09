import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isAllowedReturnPath,
  stashReturnUrl,
  takeReturnRoute,
  takeReturnUrl,
} from './returnUrl';

describe('isAllowedReturnPath', () => {
  it('allows built views and detail deep links', () => {
    expect(isAllowedReturnPath('/')).toBe(true);
    expect(isAllowedReturnPath('/overview')).toBe(true);
    expect(isAllowedReturnPath('/map')).toBe(true);
    expect(isAllowedReturnPath('/map?vehicle=veh_1')).toBe(true);
    expect(isAllowedReturnPath('/alerts')).toBe(true);
    expect(isAllowedReturnPath('/alerts?tab=active&alert=al_1')).toBe(true);
    expect(isAllowedReturnPath('/jobs/job_9')).toBe(true);
    expect(isAllowedReturnPath('/vehicles/veh_42')).toBe(true);
    expect(isAllowedReturnPath('/trips/trip_9')).toBe(true);
    expect(isAllowedReturnPath('/install/dev_1')).toBe(true);
    expect(isAllowedReturnPath('/billing')).toBe(true);
    expect(isAllowedReturnPath('/compliance')).toBe(true);
  });

  it('rejects open redirects and unknown fallbacks', () => {
    expect(isAllowedReturnPath('//evil.example')).toBe(false);
    expect(isAllowedReturnPath('/\\evil')).toBe(false);
    expect(isAllowedReturnPath('https://evil.example/jobs')).toBe(false);
    expect(isAllowedReturnPath('javascript:alert(1)')).toBe(false);
    expect(isAllowedReturnPath('data:text/html,hi')).toBe(false);
    expect(isAllowedReturnPath('/not-a-real-view')).toBe(false);
    expect(isAllowedReturnPath('/jobs/../admin')).toBe(false);
    expect(isAllowedReturnPath('')).toBe(false);
  });
});

describe('stashReturnUrl / takeReturnUrl', () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it('stores and clears allowlisted paths', () => {
    stashReturnUrl('/jobs/job_1');
    expect(takeReturnUrl()).toBe('/jobs/job_1');
    expect(takeReturnUrl()).toBeNull();
  });

  it('ignores disallowed paths', () => {
    stashReturnUrl('https://evil.example/x');
    expect(takeReturnUrl()).toBeNull();
  });

  it('takeReturnRoute parses stored path', () => {
    stashReturnUrl('/vehicles/veh_9');
    expect(takeReturnRoute()).toEqual({
      view: 'vehicle',
      detailId: 'veh_9',
    });
    expect(takeReturnUrl()).toBeNull();
  });
});
