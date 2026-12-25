import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { geography } from '../series/malazan/geography.ts';

const [folder = '.review/landscape', ...names] = process.argv.slice(2);
const out = resolve(folder);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 800 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' && /webgl|shader/i.test(msg.text())) errors.push(msg.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (req) => {
    if (req.url().includes('/checkpoints/') && !req.url().endsWith('/start.json')) errors.push(req.url());
  });
  await page.goto('http://127.0.0.1:4173/');
  await page.locator('#search:enabled').waitFor();
  await page.screenshot({ path: out + '/world.png' });
  for (const id of names) {
    const name = geography.find((item) => item.id === id)?.name;
    if (!name) throw Error('Unknown place ' + id);
    await page.locator('#search').fill(name);
    await page.locator('#entries').getByText(name, { exact: true }).click();
    const marker = page.locator('[data-map-panel="' + id + '"]');
    await marker.waitFor({ state: 'visible', timeout: 4000 });
    await page.screenshot({ path: out + '/' + id + '-region.png' });
    await marker.click();
    await page.locator('#map[data-view="terrain"]').waitFor({ timeout: 4000 });
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    );
    if (await page.locator('[data-map-marker], .active-story').count()) errors.push('Story in ' + id);
    await page.screenshot({ path: out + '/' + id + '.png' });
    console.log(id, await page.locator('#map').getAttribute('data-pitch'));
    await page.locator('#overview').click();
  }
  if (errors.length) throw Error(errors.join('\n'));
} finally {
  await browser.close();
}
