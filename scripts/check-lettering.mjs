import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const out = resolve(process.argv[2] ?? '.review/names');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const [size, width, height] of [
    ['desktop', 1440, 920],
    ['split', 680, 870],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    page.on('pageerror', (e) => console.error(e.message));
    await page.goto('http://127.0.0.1:4173/');
    const map = page.locator('#map');
    const capture = async (key) => {
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      const names = await page.locator('textPath:visible').allTextContents();
      const issues = await page.evaluate(() => {
        const boxes = [
          ...document.querySelectorAll(
            'textPath,.map-anchor,.map-label,.source-card,.map-caption,.reading-control,.map-controls,.search-bar,.book-heading',
          ),
        ]
          .map((el) => ({ el, rect: el.getBoundingClientRect() }))
          .filter(({ rect }) => rect.width && rect.height);
        const overlaps = [];
        for (const [i, { el, rect: a }] of boxes.entries()) {
          const isLabel = el.matches('textPath,.map-anchor,.map-label');
          if (!isLabel) continue;
          for (const [j, { el: other, rect: b }] of boxes.entries()) {
            if (i === j || (!el.matches('textPath') && !other.matches('.source-card'))) continue;
            if (
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
            ) {
              overlaps.push([el.textContent.trim(), other.textContent.trim().slice(0, 30)]);
            }
          }
        }
        return overlaps;
      });
      if (issues.length) {
        console.error('Overlap', size, key, issues);
        process.exitCode = 1;
      }
      console.log(size, key, names.join(' / '));
      await page.screenshot({ path: out + '/' + size + '-' + key + '.png' });
    };
    if (process.argv.includes('--hills')) {
      for (const [index, name, key] of [
        [1, 'Kundesh Hills', 'kundesh'],
        [1, 'Lador Hills', 'lador'],
        [1, 'Saniphir Hills', 'saniphir'],
        [1, 'Benich Hill', 'benich'],
        [1, 'Bylan’sh Hills', 'bylansh'],
        [1, 'Kahr Hills', 'kahr'],
        [3, 'Hole Hills', 'hole'],
        [5, 'Raven Hill Park', 'park'],
      ]) {
        await page.locator('#volume').selectOption({ index });
        await page.locator('#search').fill(name);
        await page.locator('#entries').getByText(name, { exact: true }).click({ timeout: 5000 });
        await page.locator('textPath:visible').filter({ hasText: name }).waitFor({ timeout: 4500 });
        await capture(key + '-card');
        await page.locator('#details button').click();
        await capture(key);
        await page.locator('#overview').click();
      }
      await page.close();
      continue;
    }
    if (process.argv.includes('--river-city')) {
      await page.locator('#volume').selectOption({ index: 4 });
      const select = async (name) => {
        await page.locator('#search').fill(name);
        await page.locator('#entries').getByText(name, { exact: true }).first().click({ timeout: 4000 });
      };
      await select('Letheras');
      await map.locator('[data-map-panel="letheras"]').click({ timeout: 4000 });
      await capture('river');
      await page.locator('#overview').click();
      for (const [name, key] of [
        ['Settle Lake', 'lake'],
        ['Creeper Canal', 'canal'],
        ['Shipyards', 'yards'],
        ['South Tiers District', 'southern'],
        ['Down Markets', 'market'],
      ]) {
        await select(name);
        await capture(key + '-card');
        await page.locator('#details button').click();
        await capture(key);
        await page.locator('#overview').click();
      }
      await page.close();
      continue;
    }
    for (const [term, key] of [
      ['High Gallows Hill', 'hill'],
      ['Great Fenn Range', 'range'],
      ['Catlin River', 'river'],
      ['Grinning Face Range', 'north'],
      ['Gadrobi District', 'district'],
      ['Raven Hills', 'hills'],
    ]) {
      await page.locator('#search').fill(term);
      await page.locator('#entries').getByText(term, { exact: true }).first().click({ timeout: 3500 });
      await capture(key + '-card');
      await page.locator('#details button').click();
      await capture(key);
      await page.locator('#overview').click();
    }
    for (const id of ['start', 'chapter-5']) {
      await page.locator('#checkpoint').selectOption(id);
      await page.locator('#search:enabled').waitFor();
      await page.locator('#search').fill('Darujhistan');
      await page
        .locator('#entries .entry-name')
        .filter({ hasText: /^Darujhistan$/ })
        .last()
        .click({ timeout: 4000 });
      await map.locator('[data-map-panel="darujhistan"]').click({ timeout: 4000 });
      await capture('city-' + id);
      await page.locator('#overview').click();
    }
    await page.close();
  }
} finally {
  await browser.close();
}
