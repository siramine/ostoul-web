import { chromium } from '@playwright/test';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  BASE,
  OUT,
  ensureOutDir,
  gatherSignals,
  login,
  navigateToView,
} from './audit-lib.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORT = path.join(__dirname, '..', 'views-audit-screenshots', 'report.json');

const VIEWS = [
  { nav: 'Overview', key: 'overview' },
  { nav: 'Live Map', key: 'live-map' },
  { nav: 'Exceptions', key: 'exceptions' },
  { nav: 'Alerts', key: 'alerts' },
  { nav: 'Inbox', key: 'inbox' },
  { nav: 'Reliability', key: 'reliability' },
  { nav: 'Jobs', key: 'jobs' },
  { nav: 'Fuel Logs', key: 'fuel-logs', group: 'Fleet' },
  { nav: 'Maintenance', key: 'maintenance', group: 'Maintenance' },
];

async function run() {
  await ensureOutDir(OUT);

  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  await login(page);

  const report = [];
  for (const view of VIEWS) {
    await navigateToView(page, view);
    const signals = await gatherSignals(page);
    await page.screenshot({ path: path.join(OUT, `${view.key}-desktop-full.png`), fullPage: true });
    await page.screenshot({ path: path.join(OUT, `${view.key}-desktop-viewport.png`) });
    report.push({
      view: view.nav,
      key: view.key,
      ...signals,
    });
  }

  await fs.writeFile(REPORT, JSON.stringify(report, null, 2), 'utf8');
  await browser.close();
  console.log(`Screenshots saved to ${OUT}`);
  console.log(`Report saved to ${REPORT}`);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
