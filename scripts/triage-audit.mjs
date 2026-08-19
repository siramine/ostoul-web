import { chromium } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';
import { BASE, OUT, ensureOutDir, login, navigateToView } from './audit-lib.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const UPDATED_VIEWS = [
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

async function capture(page, view) {
  await navigateToView(page, view);
  await page.screenshot({
    path: path.join(OUT, `${view.key}-updated-full.png`),
    fullPage: true,
  });
  await page.screenshot({ path: path.join(OUT, `${view.key}-updated-viewport.png`) });
}

async function run() {
  await ensureOutDir(OUT);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newContext({ viewport: { width: 1440, height: 900 } }).then((c) => c.newPage());
  await login(page);
  for (const view of UPDATED_VIEWS) {
    await capture(page, view);
  }
  await browser.close();
  console.log('Updated screenshots saved');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
