import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { geography } from '../series/malazan/geography.ts';

const destination = resolve(process.argv[2] ?? '.review/cities');
await mkdir(destination, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 780 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (req) => {
    if (req.url().includes('/checkpoints/') && !req.url().endsWith('/start.json')) errors.push(req.url());
  });
  await page.goto('http://127.0.0.1:4173/');
  const search = page.getByRole('searchbox');
  await page.locator('[data-map-panel="seven-cities"]').waitFor({ state: 'visible' });
  await page.screenshot({ path: join(destination, 'world.png') });
  const cities = geography.filter((place) => place.kind === 'city');
  const coverage = {};
  for (const city of cities) {
    await search.fill(city.name);
    await page.locator('#entries').getByText(city.name, { exact: true }).click();
    const anchor = page.locator('[data-map-panel="' + city.id + '"]');
    await anchor.click({ timeout: 4000 });
    await page.locator('#map[data-view="terrain"][data-panel="' + city.id + '"]').waitFor({ timeout: 4000 });
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    );
    if (await page.locator('[data-map-marker], [data-sightline], .active-story').count())
      errors.push(city.id);
    coverage[city.id] = await page.locator('#map').getAttribute('data-city-vertices');
    if (!(Number(coverage[city.id]) > 0)) errors.push('No architecture rendered in ' + city.id);
    if (
      [
        'malaz-city',
        'unta',
        'pale',
        'darujhistan',
        'letheras',
        'capustan',
        'li-heng',
        'aren',
        'genabaris',
        'kartool',
        'bluerose-city',
        'trate',
        'dresh',
        'kurzan',
        'saltoan',
        'ubaryd',
        'banith',
      ].includes(city.id)
    ) {
      await page.screenshot({ path: join(destination, city.id + '.png') });
    }
    await page.getByRole('button', { name: 'Return to overview' }).click();
  }
  console.log(cities.length + ' cities entered before the Prologue.', coverage);
  if (errors.length) throw new Error(errors.join(', '));
} finally {
  await browser.close();
}
