import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Review } from '../importer/model.ts';

// Opt-in evidence capture. Use a private saved production build and the same
// reader actions for the two revisions. No alternate server or public files.
const mode = process.env.ATLAS_COMPARE;
const before = resolve('.review/joint-9034d70');
for (const series of ['inheritance', 'middle-earth', 'asoiaf'])
  for (const width of [1280, 680]) {
    test('matched approaches across the three distances · ' + series + ' · ' + width, async ({ page }) => {
      test.skip(mode !== 'before' && mode !== 'after', 'Only used for local comparison captures');
      test.setTimeout(160_000);
      const review: Review = JSON.parse(await readFile('series/' + series + '/review.json', 'utf8'));
      const latest = new Map(review.approaches?.filter((a) => a.site).map((a) => [a.place, a]));
      expect(latest.size).toBeGreaterThanOrEqual(4);
      if (mode === 'before') {
        await page.route('**/*', async (route) => {
          const url = new URL(route.request().url());
          const path = resolve(before, url.pathname === '/' ? 'index.html' : url.pathname.slice(1));
          if (url.hostname !== '127.0.0.1' || !path.startsWith(before + sep)) return route.abort();
          await route.fulfill({ path });
        });
      }
      await page.setViewportSize({ width, height: 850 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto('/?world=' + series);
      const search = page.locator('#search'),
        map = page.locator('#map');
      await expect(search).toBeEnabled();
      for (const [place, record] of latest) {
        if (!('volume' in record)) throw Error('No release for ' + place);
        const name = review.places.find((p) => p.id === place)!.name;
        const open = async () => {
          await search.fill(name);
          await page.locator('#entries').getByText(name, { exact: true }).first().click();
        };
        const capture = async (scale: string) => {
          await page.waitForTimeout(250);
          const path =
            '.review/site-pairs/' + mode + '/' + series + '/' + width + '-' + place + '-' + scale + '.png';
          await page.screenshot({ path });
        };
        const book = page.locator('#volume');
        if ((await book.inputValue()) !== record.volume) await book.selectOption(record.volume);
        await expect(search).toBeEnabled();
        const checkpoint = page.locator('#checkpoint');
        if ((await checkpoint.inputValue()) !== record.section) await checkpoint.selectOption(record.section);
        await expect(search).toBeEnabled();
        await expect(map).toHaveAttribute('data-view', 'world');
        await capture('overview');
        await open();
        await expect(map).toHaveAttribute('data-view', 'region');
        await capture('region');
        await open();
        if (mode === 'after') {
          await expect(map).toHaveAttribute('data-view', 'terrain');
          await expect(map).toHaveAttribute('data-approach', 'site');
        }
        await capture('approach');
        await page.locator('#overview').click();
        await expect(map).toHaveAttribute('data-view', 'world');
      }
      expect(errors).toEqual([]);
    });
  }

test('the private comparison opens only after the spoiler warning and loads both revisions', async ({
  page,
}) => {
  test.skip(mode !== 'review', 'Needs the two local capture sets');
  const failures: string[] = [];
  page.on('pageerror', (error) => failures.push(error.message));
  await page.goto(pathToFileURL(resolve('.review/site-pairs/index.html')).href);
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('main')).toBeHidden();
  await expect(page.locator('img[src]')).toHaveCount(0);
  await page.getByText('View comparisons').click();
  await expect(page.locator('main')).toBeVisible();
  const count = await page.locator('#place option').count();
  expect(count).toBeGreaterThanOrEqual(14);
  for (let i = 0; i < count; i++) {
    for (const width of [680, 1280]) {
      await page.selectOption('#width', String(width));
      for (const level of ['overview', 'region', 'approach']) {
        await page.selectOption('#scale', level);
        await page
          .locator('img')
          .evaluateAll(async (images) => Promise.all(images.map((el) => (el as HTMLImageElement).decode())));
        expect(
          await page
            .locator('img')
            .evaluateAll((images) => images.map((el) => (el as HTMLImageElement).naturalWidth)),
        ).toEqual([width, width]);
      }
    }
    await page.getByText('Next place', { exact: false }).click();
  }
  expect(failures).toEqual([]);
});
