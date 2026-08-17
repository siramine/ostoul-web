import { describe, expect, it, beforeEach } from 'vitest';
import { markDensityHintSeen, readDensityHintSeen } from './Topbar';

describe('density first-use hint storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('starts unseen and marks seen after dismiss', () => {
    expect(readDensityHintSeen(window.localStorage)).toBe(false);
    markDensityHintSeen(window.localStorage);
    expect(readDensityHintSeen(window.localStorage)).toBe(true);
  });
});
