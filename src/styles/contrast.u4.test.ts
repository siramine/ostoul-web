import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function relativeLuminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const channels = [n >> 16, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

function contrastRatio(fg: string, bg: string): number {
  const L1 = relativeLuminance(fg);
  const L2 = relativeLuminance(bg);
  const [hi, lo] = L1 > L2 ? [L1, L2] : [L2, L1];
  return (hi + 0.05) / (lo + 0.05);
}

function token(css: string, name: string): string {
  const m = css.match(new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m?.[1]) throw new Error(`missing token ${name}`);
  return m[1];
}

describe('U4 contrast tokens', () => {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  const rootBlock = css.slice(0, css.indexOf("[data-theme='dark']"));

  it('muted and text-2 meet WCAG AA (≥4.5) on canvas', () => {
    const canvas = token(rootBlock, '--canvas');
    const muted = token(rootBlock, '--muted');
    const text2 = token(rootBlock, '--text-2');
    expect(contrastRatio(muted, canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(text2, canvas)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('document title charset', () => {
  it('index.html keeps the em dash in the title', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('Ostoul — Fleet Control');
    expect(html).toMatch(/charset=["']?UTF-8/i);
  });

  it('nginx declares utf-8 charset for HTML', () => {
    const conf = readFileSync('nginx.conf', 'utf8');
    expect(conf).toMatch(/charset\s+utf-8\s*;/);
    expect(conf).toMatch(/charset_types[\s\S]*text\/html/);
  });
});
