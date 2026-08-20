/**
 * Playwright audit: Dispatch nav surfaces + create UX (modal vs full-page).
 * Pattern matches scripts/fuel-audit.mjs + scripts/views-audit.mjs.
 *
 *   node scripts/dispatch-audit.mjs
 */
import { chromium } from '@playwright/test';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  BASE,
  ensureOutDir,
  gatherSignals,
  login,
  navigateToView,
} from './audit-lib.mjs';

/** Prefer dispatcher/admin so create CTAs are not hidden by canWrite(). */
const EMAIL = process.env.OSTOUL_E2E_EMAIL || 'admin@atlas-transport.ma';
const PASSWORD = process.env.OSTOUL_E2E_PASSWORD || 'password';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'dispatch-audit-screenshots');
const REPORT = path.join(OUT, 'report.json');

const VIEWS = [
  { nav: 'Jobs', key: 'jobs', group: 'Dispatch' },
  { nav: 'Templates', key: 'templates', group: 'Dispatch' },
  { nav: 'Recurring', key: 'recurring', group: 'Dispatch' },
  { nav: 'Failure reasons', key: 'failure-reasons', group: 'Dispatch' },
  { nav: 'Import jobs', key: 'import-jobs', group: 'Dispatch' },
  { nav: 'Dispatch settings', key: 'dispatch-settings', group: 'Dispatch' },
  { nav: 'Trips', key: 'trips', group: 'Fleet' },
];

/** Primary CTA labels per view (first match wins). */
const PRIMARY_RE = {
  jobs: /new job|créer|مهمة جديدة/i,
  templates: /new|create|template|modèle|قالب/i,
  recurring: /new|create|schedule|récurrent|متكرر/i,
  'failure-reasons': /new|create|add|reason|motif|سبب/i,
  'import-jobs': /import|csv|upload|importer|استيراد/i,
  'dispatch-settings': /save|enregistrer|حفظ/i,
};

/**
 * @param {import('@playwright/test').Page} page
 */
async function dismissDialog(page) {
  const dialog = page.getByRole('dialog');
  if ((await dialog.count()) === 0) return;
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  if ((await dialog.count()) > 0) {
    const cancel = dialog.getByRole('button', { name: /cancel|close|annuler|إلغاء/i }).first();
    if ((await cancel.count()) > 0) await cancel.click();
    await page.waitForTimeout(300);
  }
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {string} key
 */
async function probeCreate(page, key) {
  const result = {
    primaryLabel: null,
    createIsModal: false,
    createUrl: null,
    dialogSnippet: null,
    hasPickup: false,
    hasDelivery: false,
    hasAddStop: false,
    hasWaypoint: false,
    hasVehicle: false,
    hasDriver: false,
    hasMapStops: false,
  };

  if (key === 'dispatch-settings') {
    result.createUrl = page.url();
    const body = (await page.locator('main').innerText()).toLowerCase();
    result.hasDetour = body.includes('detour') || body.includes('deviation') || body.includes('écart');
    result.hasCost = body.includes('cost per km') || body.includes('coût') || body.includes('تكلفة');
    return result;
  }

  const re = PRIMARY_RE[key] || /new|create|add|import/i;
  const primary = page.locator('main button').filter({ hasText: re }).first();
  if ((await primary.count()) === 0) return result;

  result.primaryLabel = (await primary.innerText()).trim();
  await primary.click();
  await page.waitForTimeout(1200);

  result.createUrl = page.url();
  const dialog = page.getByRole('dialog');
  result.createIsModal = (await dialog.count()) > 0;

  if (result.createIsModal) {
    const text = await dialog.innerText();
    result.dialogSnippet = text.slice(0, 1400);
    result.hasPickup = /pickup|enlèvement|استلام/i.test(text);
    result.hasDelivery = /delivery|livraison|تسليم/i.test(text);
    result.hasAddStop = /add stop|ajouter un arrêt|إضافة توقف/i.test(text);
    result.hasWaypoint = /waypoint|point de passage|نقطة مرور/i.test(text);
    result.hasMapStops = /route on map|place both|carte/i.test(text);
    result.hasVehicle = /vehicle|véhicule|مركبة/i.test(text);
    result.hasDriver = /driver|conducteur|سائق/i.test(text);
    await page.screenshot({
      path: path.join(OUT, `${key}-create-modal.png`),
      fullPage: true,
    });
    await dismissDialog(page);
  } else {
    const main = page.locator('main');
    const text = (await main.innerText()).toLowerCase();
    result.hasAddStop = text.includes('add stop') || text.includes('إضافة توقف');
    result.hasWaypoint = text.includes('waypoint') || text.includes('نقطة مرور');
    result.hasVehicle = /\bvehicle\b|véhicule|مركبة/.test(text);
    result.hasDriver = /\bdriver\b|conducteur|سائق/.test(text);
    result.hasPickup = text.includes('pickup') || text.includes('استلام');
    result.hasDelivery = text.includes('delivery') || text.includes('تسليم');
    await page.screenshot({
      path: path.join(OUT, `${key}-create-page.png`),
      fullPage: true,
    });
    // Leave full-page editor if we navigated away
    if (/\/jobs\/(new|[^/]+\/edit)/.test(result.createUrl) || /\/jobTemplates\/(new|[^/]+\/edit)/.test(result.createUrl)) {
      const back = page.getByRole('button', { name: /cancel|back|annuler|رجوع/i }).first();
      if ((await back.count()) > 0) {
        page.once('dialog', (d) => d.accept().catch(() => {}));
        await back.click();
        await page.waitForTimeout(600);
      } else if (/jobTemplates/.test(result.createUrl)) {
        await page.goto(`${BASE}/jobTemplates`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(800);
      } else {
        await page.goto(`${BASE}/jobs`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(800);
      }
    }
  }

  return result;
}

/**
 * @param {import('@playwright/test').Page} page
 */
async function navInventory(page) {
  // Expand Dispatch + Fleet
  for (const group of ['Dispatch', 'Fleet']) {
    const toggle = page.locator('nav button').filter({ hasText: group }).first();
    if ((await toggle.count()) === 0) continue;
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
      await toggle.click();
      await page.waitForTimeout(300);
    }
  }

  const dispatchGroup = page.locator('nav .navGroup').filter({ hasText: /^Dispatch/i }).first();
  const fleetGroup = page.locator('nav .navGroup').filter({ hasText: /^Fleet/i }).first();

  const dispatchItems = [];
  if ((await dispatchGroup.count()) > 0) {
    const texts = await dispatchGroup.locator('button').allTextContents();
    for (const t of texts) {
      const s = t.trim();
      if (s && s !== 'Dispatch') dispatchItems.push(s);
    }
  }

  const fleetItems = [];
  if ((await fleetGroup.count()) > 0) {
    const texts = await fleetGroup.locator('button').allTextContents();
    for (const t of texts) {
      const s = t.trim();
      if (s && s !== 'Fleet') fleetItems.push(s);
    }
  }

  return {
    dispatchItems,
    fleetItems,
    tripsUnderDispatch: dispatchItems.some((t) => /^Trips$/i.test(t)),
    tripsUnderFleet: fleetItems.some((t) => /^Trips$/i.test(t)),
    hasDispatchSettings: dispatchItems.some((t) => /Dispatch settings|Paramètres dispatch|إعدادات التوزيع/i.test(t)),
  };
}

async function run() {
  await ensureOutDir(OUT);

  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  await login(page, EMAIL, PASSWORD);

  const inventory = await navInventory(page);
  await page.screenshot({ path: path.join(OUT, '00-nav-dispatch-fleet.png'), fullPage: true });

  const report = { base: BASE, at: new Date().toISOString(), inventory, views: [] };

  for (const view of VIEWS) {
    const entry = { view: view.nav, key: view.key, group: view.group, ok: false };
    try {
      await navigateToView(page, view);
      entry.signals = await gatherSignals(page);
      entry.url = page.url();
      await page.screenshot({
        path: path.join(OUT, `${view.key}-desktop-full.png`),
        fullPage: true,
      });
      await page.screenshot({ path: path.join(OUT, `${view.key}-desktop-viewport.png`) });
      entry.create = await probeCreate(page, view.key);
      entry.ok = true;
    } catch (e) {
      entry.error = e instanceof Error ? e.message : String(e);
      await page.screenshot({
        path: path.join(OUT, `${view.key}-error.png`),
        fullPage: true,
      }).catch(() => {});
    }
    report.views.push(entry);
    console.log(JSON.stringify(entry, null, 2));
  }

  await fs.writeFile(REPORT, JSON.stringify(report, null, 2), 'utf8');
  await browser.close();
  console.log(`\nScreenshots → ${OUT}`);
  console.log(`Report → ${REPORT}`);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
