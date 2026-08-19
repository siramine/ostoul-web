import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const BASE = 'http://127.0.0.1:5173';
export const OUT = path.join(__dirname, '..', 'views-audit-screenshots');

/** @param {import('@playwright/test').Page} page */
export async function login(page) {
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('input[type="email"], input[name="email"]', { timeout: 15000 });
  await page.fill('input[type="email"], input[name="email"]', 'ops@atlas-transport.ma');
  await page.fill('input[type="password"]', 'password');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(3000);
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ nav: string, key: string, group?: string }} view
 */
export async function navigateToView(page, view) {
  if (view.group) {
    const toggle = page.locator('nav button').filter({ hasText: view.group }).first();
    await toggle.waitFor({ timeout: 10000 });
    const expanded = await toggle.getAttribute('aria-expanded');
    if (expanded !== 'true') {
      await toggle.click();
      await page.waitForTimeout(400);
    }
  }
  const item = page.locator('nav button').filter({ hasText: view.nav }).first();
  await item.waitFor({ timeout: 10000 });
  await item.click();
  await page.waitForTimeout(1800);
}

/** @param {import('@playwright/test').Page} page */
export async function gatherSignals(page) {
  const root = page.locator('main').first();
  const text = (await root.innerText()).toLowerCase();
  return {
    tableCount: await page.locator('table').count(),
    chartCount: await page.locator('svg').count(),
    buttonCount: await page.locator('button').count(),
    inputCount: await page.locator('input, select, textarea').count(),
    placeholderLike:
      text.includes('coming soon') ||
      text.includes('not available') ||
      text.includes('no data') ||
      text.includes('empty'),
  };
}

export async function ensureOutDir(dir = OUT) {
  await fs.mkdir(dir, { recursive: true });
}
