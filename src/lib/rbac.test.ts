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
    expect(canAccessNavGroup(['Viewer'], 'Live')).toBe(true);
    expect(canAccessNavGroup(['Viewer'], 'Organization')).toBe(true);
    expect(canAccessNavGroup(['Driver'], 'Administration')).toBe(false);
    expect(canAccessNavGroup(['Driver'], 'Live')).toBe(true);
    expect(canAccessNavGroup(['Driver'], 'Fleet')).toBe(false);
  });

  it('restricts driver nav items', () => {
    expect(canAccessNavItem(['Driver'], 'Dispatch', 'jobs')).toBe(true);
    expect(canAccessNavItem(['Driver'], 'Live', 'inbox')).toBe(true);
    expect(canAccessNavItem(['Driver'], 'Live', 'map')).toBe(true);
    expect(canAccessNavItem(['Driver'], 'Live', 'exceptions')).toBe(true);
    expect(canAccessNavItem(['Driver'], 'Live', 'reliability')).toBe(false);
    expect(canAccessNavItem(['Driver'], 'Live', 'overview')).toBe(false);
    expect(canAccessNavItem(['Driver'], 'Live', 'alerts')).toBe(false);
    expect(canAccessNavItem(['Driver'], 'Dispatch', 'trips')).toBe(false);
    expect(canAccessNavItem(['Driver'], 'Maintenance', 'compliance')).toBe(true);
    expect(canAccessNavItem(['Driver'], 'Maintenance', 'maintenance')).toBe(false);
    expect(canAccessNavItem(['Driver'], 'People', 'drivers')).toBe(false);
    expect(canAccessNavItem(['Dispatcher'], 'Live', 'overview')).toBe(true);
  });

  it('hides Review flags from non-admins', () => {
    expect(canAccessNavItem(['Dispatcher'], 'Rental', 'rentalReviewFlags')).toBe(false);
    expect(canAccessNavItem(['Manager'], 'Rental', 'rentalReviewFlags')).toBe(false);
    expect(canAccessNavItem(['Viewer'], 'Rental', 'rentalReviewFlags')).toBe(false);
    expect(canAccessNavItem(['Admin'], 'Rental', 'rentalReviewFlags')).toBe(true);
  });

  it('gates organization admin items', () => {
    expect(canAccessNavItem(['Viewer'], 'Organization', 'branches')).toBe(true);
    expect(canAccessNavItem(['Viewer'], 'Organization', 'users')).toBe(false);
    expect(canAccessNavItem(['Viewer'], 'Organization', 'roles')).toBe(false);
    expect(canAccessNavItem(['Admin'], 'Organization', 'users')).toBe(true);
    expect(canAccessNavItem(['Admin'], 'Organization', 'roles')).toBe(true);
  });

  it('default landing', () => {
    expect(defaultLandingView(['Driver'])).toBe('jobs');
    expect(defaultLandingView(['Admin'])).toBe('overview');
    expect(isDriverRole(['Driver'])).toBe(true);
    expect(isDriverRole(['Admin', 'Driver'])).toBe(false);
  });
});
