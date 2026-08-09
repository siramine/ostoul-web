import { describe, expect, it } from 'vitest';
import {
  canAccessNavGroup,
  canAccessNavItem,
  canAdmin,
  canDriverWrite,
  canWrite,
  defaultLandingView,
  isDriverRole,
  normalizeRole,
} from './rbac';

describe('rbac', () => {
  it('normalizes fleet manager', () => {
    expect(normalizeRole('Fleet Manager')).toBe('Manager');
  });

  it('gates write and admin', () => {
    expect(canWrite(['Viewer'])).toBe(false);
    expect(canWrite(['Dispatcher'])).toBe(true);
    expect(canWrite(['Driver'])).toBe(false);
    expect(canAdmin(['Dispatcher'])).toBe(false);
    expect(canAdmin(['Admin'])).toBe(true);
  });

  it('allows driver-safe writes separately', () => {
    expect(canDriverWrite(['Driver'])).toBe(true);
    expect(canDriverWrite(['Viewer'])).toBe(false);
    expect(canDriverWrite(['Dispatcher'])).toBe(true);
  });

  it('hides administration for non-admins', () => {
    expect(canAccessNavGroup(['Viewer'], 'Administration')).toBe(false);
    expect(canAccessNavGroup(['Admin'], 'Administration')).toBe(true);
    expect(canAccessNavGroup(['Viewer'], 'Operations')).toBe(true);
    expect(canAccessNavGroup(['Driver'], 'Administration')).toBe(false);
    expect(canAccessNavGroup(['Driver'], 'Operations')).toBe(true);
    expect(canAccessNavGroup(['Driver'], 'Fleet')).toBe(false);
  });

  it('narrows driver nav items', () => {
    expect(canAccessNavItem(['Driver'], 'Operations', 'jobs')).toBe(true);
    expect(canAccessNavItem(['Driver'], 'Operations', 'inbox')).toBe(true);
    expect(canAccessNavItem(['Driver'], 'Operations', 'map')).toBe(true);
    expect(canAccessNavItem(['Driver'], 'Operations', 'exceptions')).toBe(true);
    expect(canAccessNavItem(['Driver'], 'Operations', 'reliability')).toBe(false);
    expect(canAccessNavItem(['Driver'], 'Operations', 'overview')).toBe(false);
    expect(canAccessNavItem(['Driver'], 'Operations', 'trips')).toBe(false);
    expect(canAccessNavItem(['Driver'], 'Operations', 'alerts')).toBe(false);
    expect(canAccessNavItem(['Driver'], 'Drivers', 'compliance')).toBe(true);
    expect(canAccessNavItem(['Driver'], 'Drivers', 'drivers')).toBe(false);
    expect(canAccessNavItem(['Dispatcher'], 'Operations', 'overview')).toBe(true);
  });

  it('detects pure driver role and default landing', () => {
    expect(isDriverRole(['Driver'])).toBe(true);
    expect(isDriverRole(['Driver', 'Dispatcher'])).toBe(false);
    expect(defaultLandingView(['Driver'])).toBe('jobs');
    expect(defaultLandingView(['Dispatcher'])).toBe('overview');
  });
});
