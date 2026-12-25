import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
const dest = resolve(process.argv[2] ?? '.review/reading');
await mkdir(dest, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 920 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error' && !e.text().includes('404')) errors.push(e.text());
  });
  await page.goto('http://127.0.0.1:4173/');
  const search = page.locator('#search');
  const volume = page.locator('#volume');
  const cloud = page.locator('#clouds');
  const capture = async (name) => {
    await page.locator('#search:enabled').waitFor({ timeout: 8000 });
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    await page.screenshot({ path: join(dest, name + '.png') });
  };
  for (const [size, width, height] of [
    ['desktop', 1440, 920],
    ['split', 680, 870],
    ['small', 390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await volume.selectOption('gardens-of-the-moon');
    await capture(size + '-open');
    await cloud.click();
    await capture(size + '-clouds');
    await page.locator('#checkpoint').selectOption('chapter-5');
    await capture(size + '-before-chapter-6');
    await page.locator('#checkpoint').selectOption('start');
    await page.locator('#search:enabled').waitFor();
    await volume.selectOption('deadhouse-gates');
    await capture(size + '-second');
    await search.click();
    await capture(size + '-plates');
    await search.press('Escape');
    await volume.selectOption('gardens-of-the-moon');
    await cloud.click();
    await search.fill('Genabaris');
    await page.locator('#entries button').first().click();
    await page.locator('[data-map-panel="genabaris"]').click({ timeout: 4500 });
    await capture(size + '-port');
    await page.locator('#overview').click();
    await search.fill('Letheras');
    await page.locator('#entries button').first().click();
    await page.locator('[data-map-panel="letheras"]').click({ timeout: 4500 });
    await capture(size + '-river');
    await page.locator('#overview').click();
    if ((await page.locator('canvas').count()) !== 1) errors.push('Extra canvas');
  }
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Verified opening maps, book changes, clouds and Genabaris at all three widths.');
} finally {
  await browser.close();
}
