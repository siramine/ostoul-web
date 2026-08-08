import { describe, expect, it } from 'vitest';
import { isPublicTrackingPath, publicTrackBackoffMs } from './PublicTrackingPage';

describe('PublicTrackingPage helpers', () => {
  it('parses /t/:token paths', () => {
    expect(isPublicTrackingPath('/t/abc123')).toBe('abc123');
    expect(isPublicTrackingPath('/t/abc%2Fdef')).toBe('abc/def');
    expect(isPublicTrackingPath('/jobs')).toBeNull();
  });

  it('backs off poll interval on failures', () => {
    expect(publicTrackBackoffMs(0)).toBe(20_000);
    expect(publicTrackBackoffMs(1)).toBe(20_000);
    expect(publicTrackBackoffMs(2)).toBe(40_000);
    expect(publicTrackBackoffMs(3)).toBe(80_000);
    expect(publicTrackBackoffMs(4)).toBe(120_000);
    expect(publicTrackBackoffMs(8)).toBe(120_000);
  });
});
