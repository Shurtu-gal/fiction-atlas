import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import type { Review } from '../importer/model.ts';

async function openSite(page: Page, name: string) {
  await page.locator('#search').fill(name);
  await page.locator('#entries').getByText(name, { exact: true }).first().click();
}

for (const series of ['inheritance', 'middle-earth', 'asoiaf']) {
  for (const width of [1280, 680]) {
    test(`surveyed sites follow reading progress · ${series} · ${width}`, async ({ page }) => {
      test.setTimeout(100_000);
      const review: Review = JSON.parse(await readFile(new URL(`../series/${series}/review.json`, import.meta.url), 'utf8'));
      const sites = review.approaches?.filter(approach => approach.form === 'site') ?? [];
      expect(sites.length).toBeGreaterThan(0);

      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => {
        if (message.type() === 'error' && /WebGL|THREE|shader/i.test(message.text())) errors.push(message.text());
      });
      await page.setViewportSize({ width, height: 850 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/?world=${series}`);

      const volume = page.locator('#volume');
      const checkpoint = page.locator('#checkpoint');
      const search = page.locator('#search');
      const map = page.locator('#map');
      const note = page.locator('#map-note');
      const citation = page.locator('#reading-note');
      await expect(search).toBeEnabled();

      for (const [index, approach] of sites.entries()) {
        if (!('volume' in approach)) throw new Error(`Missing release for ${approach.place}`);
        const { place, section } = approach;
        const location = review.places.find(entry => entry.id === place);
        const book = review.volumes.find(entry => entry.id === approach.volume);
        const sectionIndex = book?.sections.findIndex(entry => entry.id === section) ?? -1;
        if (!location || !book || sectionIndex < 0) throw new Error(`Unknown site or release for ${place} · ${section}`);
        const source = `${book.title} · ${book.sections[sectionIndex].name} · Scene ${approach.scene} · ¶ ${approach.paragraph}`;

        await test.step(`${location.name} · ${book.id} · ${section}`, async () => {
          if (await volume.inputValue() !== book.id) await volume.selectOption(book.id);
          await expect(search).toBeEnabled();
          if (await checkpoint.inputValue() !== section) await checkpoint.selectOption(section);
          await expect(search).toBeEnabled();

          if(place==='braavos'){
            await page.locator('#clouds').click();
            await expect(map).toHaveAttribute('data-clouds','on');
            await expect(page.locator('[data-map-panel="braavos"]')).toHaveClass(/charted/);
          }
          await openSite(page, location.name);
          await expect(map).toHaveAttribute('data-view', 'region');
          await openSite(page, location.name);
          await expect(map).toHaveAttribute('data-view', 'terrain');
          await expect(map).toHaveAttribute('data-panel', place);
          await expect(map).toHaveAttribute('data-approach', 'site');
          await expect(note).toBeVisible();
          await expect(note).toHaveText(approach.note);
          await expect(citation).toContainText(source);

          const tour = process.env.ATLAS_TOUR;
          if (tour) {
            await page.waitForTimeout(400);
            await page.screenshot({ path: `.review/${tour}/${width}-${place}-${section}.png` });
          }
        });

        const previous=sites.slice(0,index).reverse().find(a=>a.place===place);
        await test.step(`rewind before ${location.name}`, async () => {
          await checkpoint.selectOption(book.sections[sectionIndex - 1]?.id ?? 'start');
          await expect(search).toBeEnabled();
          await expect(map).not.toHaveAttribute('data-approach');
          if(place==='braavos'){
            await expect(map).toHaveAttribute('data-clouds','on');
            await expect(page.locator('[data-map-panel="braavos"]')).not.toHaveClass(/charted/);
            await page.locator('#clouds').click();
          }
          await openSite(page, location.name);
          await openSite(page, location.name);
          await expect(map).toHaveAttribute('data-panel', place);
          if(previous){
            await expect(map).toHaveAttribute('data-approach','site');
            await expect(note).toHaveText(previous.note);
          }else await expect(map).not.toHaveAttribute('data-approach', 'site');
          await expect(note).not.toContainText(approach.note);
          await expect(citation).not.toContainText(source);
        });
      }

      expect(errors).toEqual([]);
    });
  }
}
