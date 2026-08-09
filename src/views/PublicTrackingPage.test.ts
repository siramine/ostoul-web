import { describe, expect, it, beforeEach } from 'vitest';
import i18n from '../i18n';
import {
  isPublicTrackingPath,
  publicTrackBackoffMs,
  trackJobStatusLabel,
  trackStopKindLabel,
  trackStopStatusLabel,
} from './PublicTrackingPage';

describe('PublicTrackingPage helpers', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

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

  it('maps job status, stop kind, and stop status', async () => {
    const t = (key: string, opts?: { defaultValue?: string }) =>
      String(i18n.t(key, { defaultValue: opts?.defaultValue }));
    expect(trackJobStatusLabel('in_progress', t)).toBe('In progress');
    expect(trackStopKindLabel('pickup', t)).toBe('Pickup');
    expect(trackStopStatusLabel('en_route', t)).toBe('En route');
    await i18n.changeLanguage('fr');
    expect(trackJobStatusLabel('in_progress', t)).toBe('En cours');
    expect(trackStopKindLabel('delivery', t)).toBe('Livraison');
  });
});
