import { test, expect } from '@playwright/test';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import { resolve, sep } from 'node:path';

const tour = process.env.ATLAS_TOUR;
const filters = process.env.ATLAS_SETTLEMENTS?.split(',');
const saved = process.env.ATLAS_SAVED;
for (const id of ['inheritance', 'middle-earth', 'asoiaf'])
  for (const width of [1280, 680]) {
    test('every printed town · ' + id + ' · ' + width, async ({ page }) => {
      test.skip(!tour, 'Local visual survey');
      test.setTimeout(320_000);
      if (saved) {
        const dir = resolve('.review', saved);
        await page.route('**/*', async (route) => {
          const url = new URL(route.request().url());
          const path = resolve(dir, url.pathname === '/' ? 'index.html' : url.pathname.slice(1));
          if (url.hostname !== '127.0.0.1' || !path.startsWith(dir + sep)) return route.abort();
          await route.fulfill({ path });
        });
      }
      const series = read<Review>('series/' + id + '/review.json');
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error' && /WebGL|THREE|shader/i.test(m.text())) errors.push(m.text());
      });
      await page.setViewportSize({ width, height: 850 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/?world=' + id);
      const search = page.locator('#search'),
        map = page.locator('#map');
      const book = series.volumes.at(-1)!;
      await expect(search).toBeEnabled();
      await page.locator('#volume').selectOption(book.id);
      await expect(search).toBeEnabled();
      await page.locator('#checkpoint').selectOption(book.sections.at(-1)!.id);
      await expect(search).toBeEnabled();
      const capture = async (name: string) => {
        await page.waitForTimeout(180);
        await page.screenshot({ path: '.review/' + tour + '/' + id + '/' + width + '-' + name + '.png' });
      };
      await capture('world');
      for (const place of series.places.filter(
        (p) => p.kind === 'city' && (!filters || filters.includes(p.id)),
      )) {
        await test.step(place.name, async () => {
          const open = async () => {
            await search.fill(place.name);
            await page.locator('#entries').getByText(place.name, { exact: true }).first().click();
          };
          await open();
          await expect(map).toHaveAttribute('data-view', 'region');
          if (filters || process.env.ATLAS_REGIONS === '1') await capture(place.id + '-region');
          await open();
          await expect(map).toHaveAttribute('data-view', 'terrain');
          await expect(map).toHaveAttribute('data-panel', place.id);
          await capture(place.id);
          await page.locator('#overview').click();
          await expect(map).toHaveAttribute('data-view', 'world');
        });
      }
      expect(errors).toEqual([]);
    });
  }

test('private town comparison and contact sheets', async ({ page }) => {
  test.skip(process.env.ATLAS_TOWN_REVIEW !== '1', 'Needs paired local captures');
  test.setTimeout(105_000);
  const { pathToFileURL } = await import('node:url');
  const final = process.env.ATLAS_FINAL === '1';
  const latest = final ? 'joint-final' : 'joint-fitted';
  const joint = final || process.env.ATLAS_REGIONS === '1';
  const entry = pathToFileURL(
    resolve(final ? '.review/latest.html' : joint ? '.review/joint.html' : '.review/towns.html'),
  ).href;
  await page.goto(entry);
  await expect(page.locator('main')).toBeHidden();
  await expect(page.locator('img[src]')).toHaveCount(0);
  await page.getByText('View comparisons').click();
  await expect(page.locator('main')).toBeVisible();
  const total = await page.locator('#place option').count();
  expect(total).toBeGreaterThanOrEqual(97);
  for (const width of [1280, 680]) {
    await page.selectOption('#width', String(width));
    for (const i of [0, 38, total - 1]) {
      await page.selectOption('#place', { index: i });
      const widths = await page.locator('img').evaluateAll((images) =>
        Promise.all(
          images.map(async (el) => {
            const img = el as HTMLImageElement;
            await img.decode();
            return img.naturalWidth;
          }),
        ),
      );
      expect(widths).toEqual([width, width]);
      if (final) {
        const link = page.locator('#context');
        if (i === 0) await expect(link).toHaveAttribute('href', new RegExp('/' + width + '-.*-region.png$'));
        else await expect(link).toBeHidden();
      }
    }
  }
  for (const id of ['inheritance', 'middle-earth', 'asoiaf']) {
    const { places } = read<Review>('series/' + id + '/review.json');
    for (const width of [1280, 680]) {
      const size = width === 1280 ? 204 : 145;
      const cols = width === 1280 ? 5 : 7;
      await page.setViewportSize({ width: cols * size, height: 150 });
      for (const version of joint ? ['joint-original', latest, 'region'] : ['towns-before', 'towns-after']) {
        const area = version === 'region';
        const source = area ? latest : version;
        const towns = places
          .filter((p) => p.kind === 'city')
          .map((p) => ({
            src: source + '/' + id + '/' + width + '-' + p.id + (area ? '-region' : '') + '.png',
            name: p.name,
          }));
        await page.evaluate(
          async ({ towns, cols }) => {
            document.body.style.cssText =
              'display:grid;grid-template-columns:repeat(' + cols + ',1fr);margin:0;padding:0';
            document.body.replaceChildren();
            await Promise.all(
              towns.map(async ({ src, name }) => {
                const cell = document.createElement('section');
                cell.style.cssText = 'display:block;text-align:center;font:12px/18px system-ui';
                const img = new Image();
                img.style.cssText = 'display:block;width:100%;height:auto;margin:0;max-height:none';
                img.src = src;
                cell.append(img, name);
                document.body.append(cell);
                await img.decode();
              }),
            );
          },
          { towns, cols },
        );
        await page.screenshot({
          path: '.review/' + source + '/' + id + '-' + width + (area ? '-regions' : '') + '.png',
          fullPage: true,
        });
      }
    }
  }
});
