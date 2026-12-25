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
      const review: Review = JSON.parse(
        await readFile(new URL(`../series/${series}/review.json`, import.meta.url), 'utf8'),
      );
      const sites = review.approaches?.filter((approach) => approach.form === 'site') ?? [];
      expect(sites.length).toBeGreaterThan(0);

      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error' && /WebGL|THREE|shader/i.test(message.text()))
          errors.push(message.text());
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
        const location = review.places.find((entry) => entry.id === place);
        const book = review.volumes.find((entry) => entry.id === approach.volume);
        const sectionIndex = book?.sections.findIndex((entry) => entry.id === section) ?? -1;
        if (!location || !book || sectionIndex < 0)
          throw new Error(`Unknown site or release for ${place} · ${section}`);
        const scenes = approach.lastScene
          ? 'Scenes ' + approach.scene + '–' + approach.lastScene
          : 'Scene ' + approach.scene;
        const source = `${book.title} · ${book.sections[sectionIndex].name} · ${scenes} · ¶ ${approach.paragraph}`;

        await test.step(`${location.name} · ${book.id} · ${section}`, async () => {
          if ((await volume.inputValue()) !== book.id) await volume.selectOption(book.id);
          await expect(search).toBeEnabled();
          if ((await checkpoint.inputValue()) !== section) await checkpoint.selectOption(section);
          await expect(search).toBeEnabled();

          if (place === 'braavos') {
            await page.locator('#clouds').click();
            await expect(map).toHaveAttribute('data-clouds', 'on');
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

        const previous = sites
          .slice(0, index)
          .reverse()
          .find((a) => a.place === place);
        await test.step(`rewind before ${location.name}`, async () => {
          await checkpoint.selectOption(book.sections[sectionIndex - 1]?.id ?? 'start');
          await expect(search).toBeEnabled();
          await expect(map).not.toHaveAttribute('data-approach');
          if (place === 'braavos') {
            await expect(map).toHaveAttribute('data-clouds', 'on');
            await expect(page.locator('[data-map-panel="braavos"]')).toHaveCount(0);
            await page.locator('#clouds').click();
            await openSite(page, location.name);
            await expect(page.locator('.detail-heading')).toContainText('Mentioned');
            await expect(map).toHaveAttribute('data-view', 'world');
            await page.getByRole('button', { name: 'Close source card' }).click();
            return;
          }
          await openSite(page, location.name);
          await openSite(page, location.name);
          await expect(map).toHaveAttribute('data-panel', place);
          if (previous) {
            await expect(map).toHaveAttribute('data-approach', 'site');
            await expect(note).toHaveText(previous.note);
          } else await expect(map).not.toHaveAttribute('data-approach', 'site');
          await expect(note).not.toContainText(approach.note);
          await expect(citation).not.toContainText(source);
        });
      }

      expect(errors).toEqual([]);
    });
  }
}

// Independent samples. Filenames carry no geography or reading position.
// Keep the response paths here explicit so the release is not its own oracle.
const samples = [
  [1280, 'middle-earth', 'fellowship', 'book-1-chapter-9', 'Bree'],
  [680, 'asoiaf', 'a-clash-of-kings', 'chapter-11', 'Pyke'],
  [1280, 'inheritance', 'eragon', 'chapter-24', 'Teirm'],
  [680, 'middle-earth', 'two-towers', 'book-3-chapter-8', 'Isengard'],
  [1280, 'asoiaf', 'a-feast-for-crows', 'chapter-6', 'Braavos'],
  [680, 'inheritance', 'eragon', 'palancar-valley', 'Carvahall'],
  [1280, 'asoiaf', 'a-game-of-thrones', 'chapter-8', 'Winterfell'],
  [680, 'middle-earth', 'fellowship', 'book-2-chapter-1', 'Rivendell'],
  [1280, 'inheritance', 'inheritance', 'chapter-3', 'Belatona'],
  [680, 'asoiaf', 'a-dance-with-dragons', 'chapter-27', 'Volantis'],
  [1280, 'middle-earth', 'two-towers', 'book-3-chapter-6', 'Edoras'],
  [680, 'asoiaf', 'a-game-of-thrones', 'chapter-71', 'Riverrun'],
  [1280, 'inheritance', 'eldest', 'chapter-20', 'Ceris'],
  [1280, 'middle-earth', 'return-of-the-king', 'book-5-chapter-9', 'Pelargir'],
  [680, 'asoiaf', 'a-game-of-thrones', 'chapter-19', 'Castle Black'],
  [1280, 'asoiaf', 'a-game-of-thrones', 'chapter-59', 'The Twins'],
  [680, 'middle-earth', 'return-of-the-king', 'book-6-chapter-9', 'Grey Havens'],
  [1280, 'inheritance', 'eragon', 'chapter-16', 'Therinsford'],
  [1280, 'asoiaf', 'a-game-of-thrones', 'chapter-34', 'The Eyrie'],
  [680, 'inheritance', 'eldest', 'chapter-25', 'Sílthrim'],
  [1280, 'middle-earth', 'return-of-the-king', 'book-5-chapter-1', 'Dol Amroth'],
] as const;

test('the approaches retain their silhouettes without scans or labels', async ({ page }) => {
  test.setTimeout(100_000);
  const scans: string[] = [];
  page.on('request', (request) => {
    if (/clay_roof_tiles|medieval_blocks|aerial_grass_rock|forest_ground_04/.test(request.url()))
      scans.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [i, [width, id, book, step, name]] of samples.entries()) {
    if (process.env.ATLAS_NEW_SAMPLES && i < 11) continue;
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/?world=' + id);
    const search = page.locator('#search');
    await expect(search).toBeEnabled();
    await page.locator('html').evaluate((el) => el.setAttribute('data-no-textures', ''));
    const volume = page.locator('#volume');
    if ((await volume.inputValue()) !== book) await volume.selectOption(book);
    await expect(search).toBeEnabled();
    await page.locator('#checkpoint').selectOption(step);
    await expect(search).toBeEnabled();
    await openSite(page, name);
    await openSite(page, name);
    const map = page.locator('#map');
    await expect(map).toHaveAttribute('data-approach', 'site');
    await expect(map).toHaveAttribute('data-view', 'terrain');
    await page.addStyleTag({
      content: '#atlas > :not(#map),#map > :not(canvas) {visibility:hidden!important}',
    });
    await expect(page.locator('#labels')).toBeHidden();
    if (process.env.ATLAS_TOUR) {
      await page.waitForTimeout(180);
      await page.screenshot({ path: '.review/' + process.env.ATLAS_TOUR + '/blind/' + (i + 1) + '.png' });
    }
  }
  expect(scans).toEqual([]);
});

test('a held rewind during a moving descent disposes the old study before the new response', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const files: string[] = [],
    faults: string[] = [];
  page.on('pageerror', (e) => faults.push(e.message));
  page.on('request', (r) => {
    if (r.url().includes('/checkpoints/')) files.push(new URL(r.url()).pathname);
  });
  await page.goto('/?world=asoiaf');
  const search = page.locator('#search'),
    picker = page.locator('#checkpoint'),
    map = page.locator('#map');
  await expect(search).toBeEnabled();
  await picker.selectOption('chapter-24');
  await expect(search).toBeEnabled();
  await openSite(page, 'Winterfell');
  await openSite(page, 'Winterfell');
  await expect(map).toHaveAttribute('data-approach', 'site');
  let resume!: () => void;
  const hold = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route('**/checkpoints/asoiaf/a-game-of-thrones/chapter-23.json', async (route) => {
    await hold;
    await route.continue();
  });
  files.length = 0;
  try {
    await picker.selectOption('chapter-23');
    await expect(search).toBeDisabled();
    await expect(map).not.toHaveAttribute('data-approach');
    await expect(page.locator('#map-note')).not.toContainText('winter town');
    await page.waitForTimeout(950);
    await expect(map).not.toHaveAttribute('data-approach');
    expect(files).toEqual(['/checkpoints/asoiaf/a-game-of-thrones/chapter-23.json']);
  } finally {
    resume();
  }
  await expect(search).toBeEnabled();
  await openSite(page, 'Winterfell');
  await openSite(page, 'Winterfell');
  await expect(page.locator('#map-note')).toContainText('Double walls');
  await expect(page.locator('#map-note')).not.toContainText('winter town');
  expect(faults).toEqual([]);
});
