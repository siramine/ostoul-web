import { afterEach, describe, expect, it } from 'vitest';
import {
  listMapStyleOptions,
  readStoredMapStyleId,
  resolveMapStyleUrl,
  setStoredMapStyleId,
} from './config';

afterEach(() => {
  localStorage.removeItem('ostoul_map_style');
});

describe('map style preference', () => {
  it('lists OpenFreeMap builtins', () => {
    const ids = listMapStyleOptions().map((o) => o.id);
    expect(ids).toContain('bright');
    expect(ids).toContain('dark');
    expect(ids).toContain('liberty');
  });

  it('persists selection and resolves URL', () => {
    setStoredMapStyleId('dark');
    expect(readStoredMapStyleId()).toBe('dark');
    expect(resolveMapStyleUrl()).toBe('https://tiles.openfreemap.org/styles/dark');
  });
});
