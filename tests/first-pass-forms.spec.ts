import { expect, test } from '@playwright/test';

// Produce a numbered set for a reviewer who has not seen the source list.
// The topographic paper stays visible. The removable ground scans, chapter
// picker, source cards and all lettering are absent from the comparison.
const views = [
  ['asoiaf', 'a-dance-with-dragons', 'chapter-2', 'Meereen', 'terraces'],
  ['middle-earth', 'fellowship', 'chapter-1', 'Hobbiton', 'hill-village'],
  ['asoiaf', 'a-clash-of-kings', 'start', 'King’s Landing', 'plan'],
  ['inheritance', 'eldest', 'chapter-27', 'Ellesméra', 'loft'],
];
for (const width of [1280, 680])
  test('unlabelled setting and approach comparison · ' + width, async ({ page }) => {
    test.setTimeout(85000);
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const faults: string[] = [],
      scans: string[] = [];
    page.on('pageerror', (error) => faults.push(error.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && /WebGL|THREE|shader/i.test(m.text())) faults.push(m.text());
    });
    page.on('request', (r) => {
      if (/aerial_grass_rock|forest_ground_04/.test(r.url())) scans.push(r.url());
    });
    for (const [i, [series, book, chapter, location, form]] of views.entries()) {
      await page.goto('/?world=' + series);
      const search = page.locator('#search'),
        volume = page.locator('#volume'),
        picker = page.locator('#checkpoint');
      await expect(search).toBeEnabled();
      await page.locator('html').evaluate((el) => el.setAttribute('data-no-textures', ''));
      if ((await volume.inputValue()) !== book) await volume.selectOption(book);
      await expect(search).toBeEnabled();
      if ((await picker.inputValue()) !== chapter) await picker.selectOption(chapter);
      await expect(search).toBeEnabled();
      const navigate = async () => {
        await search.fill(location);
        await page.locator('#entries').getByText(location, { exact: true }).first().click();
      };
      await navigate();
      if (form === 'plan') await page.locator('#plans').click();
      else await navigate();
      const map = page.locator('#map');
      await expect(map).toHaveAttribute('data-view', 'terrain');
      if (form !== 'plan') await expect(map).toHaveAttribute('data-approach', form);
      await page.addStyleTag({
        content: '#atlas > :not(#map),#map > :not(canvas) {visibility:hidden!important}',
      });
      await expect(page.locator('#labels')).toBeHidden();
      if (process.env.ATLAS_TOUR) {
        await page.waitForTimeout(300);
        const index = width === 1280 ? i + 1 : [8, 7, 5, 6][i];
        await page.screenshot({ path: '.review/' + process.env.ATLAS_TOUR + '/' + index + '.png' });
      }
    }
    expect(faults).toEqual([]);
    expect(scans).toEqual([]);
  });
