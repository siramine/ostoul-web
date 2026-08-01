import { describe, expect, it } from 'vitest';
import { canAccessNavGroup, canAdmin, canWrite, normalizeRole } from './rbac';

describe('rbac', () => {
  it('normalizes fleet manager', () => {
    expect(normalizeRole('Fleet Manager')).toBe('Manager');
  });

  it('gates write and admin', () => {
    expect(canWrite(['Viewer'])).toBe(false);
    expect(canWrite(['Dispatcher'])).toBe(true);
    expect(canWrite(['Driver'])).toBe(true);
    expect(canAdmin(['Dispatcher'])).toBe(false);
    expect(canAdmin(['Admin'])).toBe(true);
  });

  it('hides administration for non-admins', () => {
    expect(canAccessNavGroup(['Viewer'], 'Administration')).toBe(false);
    expect(canAccessNavGroup(['Admin'], 'Administration')).toBe(true);
    expect(canAccessNavGroup(['Viewer'], 'Operations')).toBe(true);
    expect(canAccessNavGroup(['Driver'], 'Administration')).toBe(false);
    expect(canAccessNavGroup(['Driver'], 'Operations')).toBe(true);
    expect(canAccessNavGroup(['Driver'], 'Fleet')).toBe(false);
  });
});