import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/components/layout/layout.module.css', 'utf8');

describe('nav hamburger CSS', () => {
  it('declares display:none before the 900px media query so display:grid wins on phone', () => {
    const hideMatch = css.match(/\.navMenuBtn\s*\{[^}]*display:\s*none/);
    const mediaMatch = css.match(/@media\s*\(\s*max-width:\s*900px\s*\)/);
    expect(hideMatch?.index).toBeGreaterThanOrEqual(0);
    expect(mediaMatch?.index).toBeGreaterThan(hideMatch!.index!);

    const mediaBlock = css.slice(mediaMatch!.index!);
    expect(mediaBlock).toMatch(/\.navMenuBtn\s*\{[^}]*display:\s*grid/);
    expect(mediaBlock).not.toMatch(/\.navMenuBtn\s*\{[^}]*display:\s*none/);
  });
});
