import { describe, expect, it, beforeEach } from 'vitest';
import i18n from './index';
import { localizeToastMsg, localizeToastTitle } from './toast';

describe('toast localization templates', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('localizes interpolated export messages', () => {
    expect(localizeToastMsg('Building trips file…')).toContain('trips');
    expect(localizeToastMsg('trips download started.')).toContain('trips');
    expect(localizeToastMsg('3 crossing(s) in range — exporting compliance package.')).toContain('3');
  });

  it('localizes alert ack/resolve templates', () => {
    expect(localizeToastMsg('2 alert(s) acknowledged.')).toContain('2');
    expect(localizeToastMsg('alrt_1 acknowledged.')).toContain('alrt_1');
    expect(localizeToastMsg('alrt_1 → alice')).toContain('alice');
  });

  it('localizes dynamic titles', () => {
    expect(localizeToastTitle('Q2 2026')).toMatch(/Q2/);
    expect(localizeToastTitle('Document uploaded')).toBeTruthy();
    expect(localizeToastTitle('Export failed')).toMatch(/fail/i);
  });

  it('translates known titles in French', async () => {
    await i18n.changeLanguage('fr');
    expect(localizeToastTitle('Activated')).toBe('Activé');
    expect(localizeToastMsg('Created successfully.')).toMatch(/succès/i);
  });
});
