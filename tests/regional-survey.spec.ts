import { test, expect } from '@playwright/test';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import { mkdirSync, writeFileSync } from 'node:fs';

// Only run for a private visual audit. No reader, plate or capture data ships.
const tour = process.env.ATLAS_TOUR;
const ids = process.env.ATLAS_PLACES?.split(',');
for (const world of ['inheritance', 'middle-earth', 'asoiaf'])
  for (const width of [1280, 680]) {
    test('inspect non-city search destinations · ' + world + ' · ' + width, async ({ page }) => {
      test.skip(!tour, 'Local visual survey');
      test.setTimeout(360_000);
      expect(tour).toMatch(/^[a-z0-9_-]+$/i);
      const dir = '.review/' + tour + '/' + world + '/';
      mkdirSync(dir, { recursive: true });
      const catalog = read<Review>('series/' + world + '/review.json');
      const results: Record<string, unknown> = {},
        failures: string[] = [];
      page.on('pageerror', (error) => failures.push(error.message));
      page.on('console', (m) => {
        if (m.type() === 'error' && /WebGL|THREE|shader/i.test(m.text())) failures.push(m.text());
      });
      await page.setViewportSize({ width, height: 850 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/?world=' + world);
      const search = page.locator('#search'),
        volume = page.locator('#volume'),
        checkpoint = page.locator('#checkpoint');
      const map = page.locator('#map'),
        title = page.locator('#map-title'),
        source = page.locator('#reading-note');
      await expect(search).toBeEnabled();
      for (const place of catalog.places.filter((p) => p.kind !== 'city' && (!ids || ids.includes(p.id)))) {
        const book = place.learned
          ? catalog.volumes.find((v) => v.id === place.learned!.volume)!
          : catalog.volumes.at(-1)!;
        const section = place.learned?.section ?? book.sections.at(-1)!.id;
        if ((await volume.inputValue()) !== book.id) {
          await volume.selectOption(book.id);
          await expect(search).toBeEnabled();
        }
        if ((await checkpoint.inputValue()) !== section) {
          await checkpoint.selectOption(section);
          await expect(search).toBeEnabled();
        }
        await test.step(place.id, async () => {
          await search.fill(place.name);
          const row = page.locator('#entries').getByText(place.name, { exact: true }).first();
          if (!(await row.count())) {
            await search.press('Escape');
            failures.push(place.id + ' missing');
            return;
          }
          await row.click();
          await page.waitForTimeout(180);
          const header = await title.innerText(),
            citation = await source.innerText(),
            view = await map.getAttribute('data-view');
          const at = (await map.getAttribute('data-panel')) || (await map.getAttribute('data-feature'));
          results[place.id] = {
            book: book.id,
            section,
            header,
            citation,
            view,
            at,
            distance: await map.getAttribute('data-distance'),
          };
          if (view === 'world' || at !== place.id || !citation.trim())
            failures.push(place.id + ' wrong destination or missing citation ' + header);
          await page.screenshot({ path: dir + width + '-' + place.id + '.png' });
          await page.locator('#overview').click();
          await expect(map).toHaveAttribute('data-view', 'world');
        });
      }
      writeFileSync(dir + width + '-index.json', JSON.stringify(results, null, 2));
      expect(failures).toEqual([]);
    });
  }

test('compare regional evidence and make private contact sheets', async ({ page }) => {
  const folder = process.env.ATLAS_COUNTRY_REVIEW;
  test.skip(!folder, 'Requires a complete regional survey');
  test.setTimeout(100_000);
  const { pathToFileURL } = await import('node:url');
  const { resolve } = await import('node:path');
  expect(folder).toMatch(/^[a-z0-9_-]+$/i);
  const dir = resolve('.review', folder!);
  const html = resolve(dir, 'index.html');
  writeFileSync(
    html,
    '<!doctype html><meta charset="utf-8"><title>Internal review</title><body>Contains later locations. Keep private.</body>',
  );
  await page.goto(pathToFileURL(html).href);
  for (const world of ['inheritance', 'middle-earth', 'asoiaf']) {
    const catalog = read<Review>('series/' + world + '/review.json');
    const places = catalog.places.filter((p) => p.kind !== 'city');
    const pages = places.map((p) => p.id);
    type Item = { view: string; at: string; citation: string; header: string; book: string; section: string };
    const list = (width: number) =>
      read<Record<string, Item>>('.review/' + folder + '/' + world + '/' + width + '-index.json');
    const desktop = list(1280),
      split = list(680);
    expect(Object.keys(desktop)).toEqual(pages);
    expect(Object.keys(split)).toEqual(pages);
    for (const place of places) {
      const { at, view, citation, header, book, section } = desktop[place.id];
      expect(at).toBe(place.id);
      expect(view).toBe('region');
      expect(citation.trim()).toBeTruthy();
      expect(split[place.id]).toMatchObject({ at, view, citation, header, book, section });
    }
    for (const width of [680, 1280]) {
      const cols = width === 680 ? 6 : 4;
      await page.setViewportSize({ width: 1092, height: 120 });
      const count = cols * 5;
      for (let i = 0; i < pages.length; i += count) {
        const items = pages.slice(i, i + count);
        await page.evaluate(
          async ({ world, width, cols, items }) => {
            document.body.style.cssText =
              'display:grid;grid-template-columns:repeat(' +
              cols +
              ',1fr);margin:0;gap:2px;font:13px/20px system-ui;text-align:center;background:#0d2530;color:#faf1de';
            document.body.replaceChildren();
            await Promise.all(
              items.map(async (id) => {
                const card = document.createElement('section');
                const img = new Image();
                img.src = world + '/' + width + '-' + id + '.png';
                img.style.cssText = 'display:block;width:100%';
                card.append(img, id);
                document.body.append(card);
                await img.decode();
                if (img.naturalWidth !== width || img.naturalHeight !== 850)
                  throw new Error(id + ' missing or wrong dimensions');
              }),
            );
          },
          { world, width, cols, items },
        );
        await page.screenshot({
          path: resolve(dir, world + '-' + width + '-' + (i / count + 1) + '.png'),
          fullPage: true,
        });
      }
    }
  }
});
