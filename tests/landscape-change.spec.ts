import { fileFor } from '../series/malazan/checkpoints.ts';
import { expect, test } from '@playwright/test';
import { library } from '../series/malazan/library.ts';

test('the last volume restores earlier terrain, labels and cards across consecutive changes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#volume').selectOption(library[9].id);
  const step = page.locator('#checkpoint'),
    search = page.locator('#search');
  const later = 'Barrows below the fissured Spire';
  for (const [chapter, subject, locator] of [
    ['epilogue-1', later, '¶92'],
    ['chapter-24', 'Scorched bedrock at the base of the Great Spire', '¶1276'],
    ['chapter-22', 'Crater-rim stair to the altar at the summit', '¶195'],
  ]) {
    await step.selectOption(chapter);
    await expect(page.locator('#details')).toBeEmpty();
    if (chapter !== 'epilogue-1') {
      await search.fill(later);
      await expect(page.locator('#entries')).toBeEmpty();
    }
    await search.fill(subject);
    await page.locator('#entries').getByText(subject, { exact: true }).first().click();
    await expect(page.locator('#map')).toHaveAttribute('data-panel', 'great-spire');
    await expect(page.locator('#reading-note')).toContainText(locator);
  }
  await step.selectOption('chapter-4');
  await expect(page.locator('#map[data-relief], [data-map-panel="great-spire"]')).toHaveCount(0);
  await expect(page.locator('#details')).toBeEmpty();
});

for (const width of [680, 1440])
  test(
    'rewinding the same terrain replaces its relief and cancels an interrupted change · ' + width,
    async ({ page }) => {
      test.setTimeout(45000);
      const volume = library[3],
        requests: string[] = [];
      const route = 'Water from the oasis through the trenches';
      const early = 'Coral islands above the dry basin';
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((id) => localStorage.setItem('fiction-atlas:malazan:volume', id), volume.id);
      page.on('request', (request) => {
        const p = new URL(request.url()).pathname.slice(1);
        if (p.startsWith('checkpoints/') || /(details|relief)-42[46]/.test(p)) requests.push(p);
      });
      const step = page.locator('#checkpoint'),
        map = page.locator('#map'),
        note = page.locator('#map-note');
      const search = page.locator('#search'),
        details = page.locator('#details');
      async function open(name: string) {
        await search.fill(name);
        await page.locator('#entries').getByText(name, { exact: true }).first().click();
        await expect(map).toHaveAttribute('data-view', 'inset');
        await expect(map).toHaveAttribute('data-panel', 'oasis-basin');
      }
      await page.goto('/');
      await step.selectOption('chapter-23');
      await search.fill(early);
      await expect(page.locator('#entries')).toBeEmpty();
      await step.selectOption('chapter-25');
      await open(early);
      await expect(note).toContainText('Chapter 24, scene 1, ¶4');
      await step.selectOption('chapter-26');
      await open(route);
      await expect(note).toContainText('Chapter 26, scene 18, ¶554');
      await step.selectOption('chapter-25');
      await expect(details).toBeEmpty();
      await expect(map).toHaveAttribute('data-view', 'world');
      let release!: () => void, ready!: () => void;
      const hold = new Promise<void>((resolve) => (release = resolve));
      const held = new Promise<void>((resolve) => (ready = resolve));
      await page.route('**/' + fileFor(volume, 'chapter-26'), async (r) => {
        const response = await r.fetch();
        ready();
        await hold;
        await r.fulfill({ response }).catch(() => {});
      });
      await step.selectOption('chapter-26');
      await held;
      await step.selectOption('chapter-25');
      await open(early);
      release();
      await expect(note).toContainText('Chapter 24, scene 1, ¶4');
      await expect(details).not.toContainText(route);
      await expect(page.locator('#map[data-relief="authored"]')).toBeVisible();
      await search.fill(route);
      await expect(page.locator('#entries')).toBeEmpty();
      await step.selectOption('start');
      await expect(search).toBeEnabled();
      await expect(page.locator('#map[data-relief],#map[data-panel],[data-map-marker]')).toHaveCount(0);
      expect(requests).toEqual(
        [
          'start',
          'chapter-23',
          'chapter-25',
          'chapter-26',
          'chapter-25',
          'chapter-26',
          'chapter-25',
          'start',
        ].map((id) => fileFor(volume, id)),
      );
    },
  );
