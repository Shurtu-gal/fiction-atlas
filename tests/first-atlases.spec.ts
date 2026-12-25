import { test, expect } from '@playwright/test';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';

type Check = [volume: string, place: string, section: string, event: string];
const samples: Record<string, Check[]> = {
  asoiaf: [
    ['a-game-of-thrones', 'Winterfell', 'prologue', 'Ranging beyond the Wall'],
    ['a-clash-of-kings', 'King’s Landing', 'chapter-4', 'Stark administration at Winterfell'],
    ['a-storm-of-swords', 'Dragonstone', 'prologue', 'Castle Black to the Fist'],
    ['a-feast-for-crows', 'Pyke', 'chapter-15', 'Eastwatch into the Bay'],
    ['a-dance-with-dragons', 'Meereen', 'chapter-3', 'Jon looks across Castle Black'],
  ],
  'middle-earth': [
    ['fellowship', 'Hobbiton', 'chapter-3', 'From Hobbiton into the Green Hills'],
    ['two-towers', 'Isengard', 'book-3-chapter-8', 'Théoden’s ride'],
    ['return-of-the-king', 'Minas Tirith', 'book-5-chapter-1', 'Minas Tirith'],
  ],
  inheritance: [
    ['eragon', 'Carvahall', 'discovery', 'Eragon tracks a doe'],
    ['eldest', 'Farthen Dûr', 'chapter-4', 'Roran returns to the farm'],
    ['brisingr', 'Dras-Leona', 'chapter-1', 'Helgrind'],
    ['inheritance', 'Belatona', 'chapter-1', 'Belatona'],
  ],
};

for (const [id, checks] of Object.entries(samples))
  for (const width of [1280, 680]) {
    test('first atlas · ' + id + ' · ' + width, async ({ page }) => {
      test.setTimeout(85000);
      const review = read<Review>('series/' + id + '/review.json');
      const errors: string[] = [],
        requests: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('request', (r) => {
        if (r.url().includes('/checkpoints/')) requests.push(new URL(r.url()).pathname);
      });
      await page.setViewportSize({ width, height: 850 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/?world=' + id);
      const capture = async (tag: string) => {
        if (process.env.ATLAS_TOUR) {
          await page.waitForTimeout(320);
          await page.screenshot({
            path: '.review/' + process.env.ATLAS_TOUR + '/' + width + '-' + tag + '.png',
          });
        }
      };
      const search = page.locator('#search'),
        index = page.locator('#entries'),
        card = page.locator('#details');
      const volume = page.locator('#volume'),
        checkpoint = page.locator('#checkpoint');
      await expect(volume.locator('option')).toHaveCount(review.volumes.length);
      for (const [book, destination, reveal, term] of checks) {
        const source = review.volumes.find((v) => v.id === book)!;
        const event = review.events.find(
          (e) => e.volume === book && (e.after ?? e.section) === reveal && e.name.includes(term),
        )!;
        expect(event, book + ' · ' + term).toBeDefined();
        if ((await volume.inputValue()) !== book) await volume.selectOption(book);
        await expect(search).toBeEnabled();
        await expect(checkpoint).toHaveValue('start');
        await expect(checkpoint.locator('option')).toHaveCount(source.sections.length + 1);
        await capture(book + '-overview');
        await search.fill(destination);
        await index.getByText(destination, { exact: true }).first().click();
        await expect(page.locator('#map-title')).toHaveText(destination);
        if (id === 'inheritance' && book === 'eldest')
          await expect(page.locator('#reading-note')).toContainText('Eragon');
        await capture(book + '-place');
        await page.locator('#overview').click();
        await search.fill(event.name);
        await expect(index).not.toContainText(event.name);
        await checkpoint.selectOption(reveal);
        await search.fill(event.name);
        await index.getByText(event.name, { exact: true }).first().click();
        await expect(card).toContainText(source.title);
        await expect(card).toContainText('¶ ' + event.paragraph);
        await capture(book + '-reading');
        await checkpoint.selectOption('start');
        await expect(card).toBeHidden();
        await search.fill(event.name);
        await expect(index).not.toContainText(event.name);
        await search.press('Escape');
        await checkpoint.selectOption(source.sections.at(-1)!.id);
        await expect(search).toBeEnabled();
      }
      await volume.selectOption(checks[0][0]);
      await expect(checkpoint).toHaveValue(review.volumes[0].sections.at(-1)!.id);
      expect(requests.every((url) => url.startsWith('/checkpoints/' + id + '/'))).toBe(true);
      expect(errors).toEqual([]);
    });
  }

test('a descent into the northern woods and back keeps the current reading', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?world=inheritance');
  const search = page.locator('#search'),
    index = page.locator('#entries');
  for (const term of ['Du Weldenvarden', 'The Spine', 'Belatona']) {
    for (let i = 0; i < 2; i++) {
      await search.fill(term);
      await index.getByText(term, { exact: true }).first().click();
    }
    await expect(page.locator('#map-title')).toHaveText(term);
    if (process.env.ATLAS_TOUR) {
      await page.waitForTimeout(400);
      await page.screenshot({
        path: '.review/' + process.env.ATLAS_TOUR + '/1280-' + term.split(' ').at(-1) + '-descent.png',
      });
    }
    await page.locator('#overview').click();
    await expect(page.locator('#checkpoint')).toHaveValue('start');
    await expect(page.locator('#map')).toHaveAttribute('data-view', 'world');
  }
});
