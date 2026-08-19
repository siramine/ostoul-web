import { chromium } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'fuel-audit-screenshots');
const BASE = 'http://127.0.0.1:5173';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  // Login
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('input[type="email"], input[name="email"]', { timeout: 15000 });
  await page.fill('input[type="email"], input[name="email"]', 'ops@atlas-transport.ma');
  await page.fill('input[type="password"]', 'password');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(3000);

  // Navigate to Fuel Logs via sidebar
  const fuelNav = page.locator('text=Fuel Logs').first();
  await fuelNav.waitFor({ timeout: 10000 });
  await fuelNav.click();
  await page.waitForTimeout(2000);

  // Full page screenshot
  await page.screenshot({ path: path.join(OUT, '01-fuel-logs-full.png'), fullPage: true });

  // Viewport-only (above the fold)
  await page.screenshot({ path: path.join(OUT, '02-fuel-logs-viewport.png') });

  // Stats cards area
  const statsGrid = page.locator('[class*="statsGrid"]').first();
  if (await statsGrid.isVisible().catch(() => false)) {
    await statsGrid.screenshot({ path: path.join(OUT, '03-stats-cards.png') });
  }

  // Trend chart
  const trendPanel = page.locator('h2:has-text("Trend")').locator('..').first();
  if (await trendPanel.isVisible().catch(() => false)) {
    await trendPanel.screenshot({ path: path.join(OUT, '04-trend-chart.png') });
  }

  // By-vehicle table
  const byVehHeading = page.locator('h2:has-text("By Vehicle"), h2:has-text("vehicle")').first();
  if (await byVehHeading.isVisible().catch(() => false)) {
    const byVehSection = byVehHeading.locator('..').first();
    await byVehSection.screenshot({ path: path.join(OUT, '05-by-vehicle-table.png') });
  }

  // Fuel logs table
  const logsTable = page.locator('table').last();
  if (await logsTable.isVisible().catch(() => false)) {
    await logsTable.screenshot({ path: path.join(OUT, '06-fuel-logs-table.png') });
  }

  // Import section
  const importPanel = page.locator('h2:has-text("Import")').first();
  if (await importPanel.isVisible().catch(() => false)) {
    await importPanel.locator('..').first().screenshot({ path: path.join(OUT, '07-import-section.png') });
  }

  // Tank level / probe section
  const tankPanel = page.locator('h2:has-text("Tank")').first();
  if (await tankPanel.isVisible().catch(() => false)) {
    await tankPanel.locator('..').first().screenshot({ path: path.join(OUT, '08-tank-level.png') });
  }

  // Empty state (if no data)
  const emptyState = page.locator('[class*="emptyState"], [class*="EmptyState"]').first();
  if (await emptyState.isVisible().catch(() => false)) {
    await emptyState.screenshot({ path: path.join(OUT, '09-empty-state.png') });
  }

  // Narrow viewport (mobile)
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, '10-mobile-full.png'), fullPage: true });

  // Tablet
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, '11-tablet-full.png'), fullPage: true });

  await browser.close();
  console.log(`Screenshots saved to ${OUT}`);
}

run().catch((e) => { console.error(e); process.exit(1); });
