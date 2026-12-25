import { expect, test } from '@playwright/test';

for (const width of [390, 680, 1440])
  test('a selected street journey leaves the line readable at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 870 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const map = page.locator('#map');
    const search = page.locator('#search');
    for (const [book, section, name] of [
      ['the-bonehunters', 'chapter-23', 'Along the park wall to Admiral Bridge'],
      ['reapers-gale', 'chapter-11', 'Bridge to the alley by the Tolls Repository'],
      [
        'toll-the-hounds',
        'chapter-3',
        'Past Despot’s Barbican and around High Gallows Hill to Sirik’s estate',
      ],
    ]) {
      await page.locator('#volume').selectOption(book);
      await page.locator('#checkpoint').selectOption(section);
      await search.fill(name);
      await page.locator('#entries').getByText(name, { exact: true }).first().click();
      await expect(map).toHaveAttribute('data-view', 'terrain');
      const active = map.locator('.route-label:visible .map-marker[aria-pressed=true]');
      await expect(active).toHaveText(name);
      await expect(page.locator('#details')).not.toContainText('Area only');
      await expect(page.locator('#details')).toContainText('Approximate course');
      await page.locator('#details').getByLabel('Close source card').click();
      await expect(map.locator('.route-label:visible')).toHaveCount(1);
      await expect(map.locator('.place-label:visible')).toHaveCount(0);
      const bounds = await active.boundingBox();
      expect(bounds).toBeTruthy();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);
      await active.click();
      await expect(page.locator('#details')).toContainText(name);
      await page.locator('#details').getByLabel('Close source card').click();
      await page.getByRole('button', { name: 'Show city markers' }).click();
      await expect(map).not.toHaveAttribute('data-street', /.+/);
      await expect(map.locator('.place-label:visible').first()).toBeVisible();
      await page.locator('#checkpoint').selectOption('start');
      await expect(map.locator('.route-label')).toHaveCount(0);
      await expect(page.locator('#details')).toBeEmpty();
    }
  });

test('a crowded site keeps the selected place and can restore nearby markers without changing chapter', async ({
  page,
}) => {
  await page.setViewportSize({ width: 680, height: 870 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#volume').selectOption('the-bonehunters');
  await page.locator('#checkpoint').selectOption('chapter-23');
  const name = 'Rampart Way above the Upper Estates';
  await page.locator('#search').fill(name);
  await page.locator('#entries').getByText(name, { exact: true }).first().click();
  await expect(page.locator('#details')).toContainText('Approximate area');
  await page.locator('#details').getByLabel('Close source card').click();
  await expect(page.locator('.map-label:visible')).toHaveCount(1);
  await expect(page.locator('.map-label:visible')).toContainText(name);
  await page.getByRole('button', { name: 'Show city markers' }).click();
  await expect(page.locator('.map-label:visible').nth(2)).toBeVisible();
  await expect(page.locator('#checkpoint')).toHaveValue('chapter-23');
});
