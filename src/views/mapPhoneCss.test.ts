import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/views/views.module.css', 'utf8');

describe('map phone CSS', () => {
  it('overlays the vehicle list on phone so the map stays full-bleed', () => {
    const mediaMatch = css.match(/@media\s*\(\s*max-width:\s*900px\s*\)/);
    expect(mediaMatch?.index).toBeGreaterThanOrEqual(0);
    const mediaBlock = css.slice(mediaMatch!.index!);
    expect(mediaBlock).toMatch(/\.mapSplit\s*\{[^}]*position:\s*relative/);
    expect(mediaBlock).toMatch(/\.mapList\s*\{[^}]*position:\s*absolute/);
  });
});
