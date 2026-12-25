import { expect, test, type Page } from '@playwright/test';

async function visit(page: Page, name: string) {
  await page.locator('#search').fill(name);
  await page.locator('#entries').getByText(name, { exact: true }).first().click();
}

for (const width of [1240, 680])
  test(
    'the same detailed shore stays visible from the lake into Darujhistan at ' + width + 'px',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 780 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      const map = page.locator('#map');
      await page.locator('#checkpoint').selectOption('chapter-5');
      await visit(page, 'Lake Azur');
      await expect(map).toHaveAttribute('data-lake-detail', 'darujhistan');
      await expect(map).toHaveAttribute('data-relief', 'landscape');
      await expect(page.locator('#details')).toBeHidden();
      // Descend on the city, switch to the close model and back out through
      // the middle zoom range where the lake previously became a faceted raster.
      const city = map.locator('[data-map-panel="darujhistan"]');
      await city.click();
      await expect(map).toHaveAttribute('data-panel', 'darujhistan');
      await expect(map).toHaveAttribute('data-lake-detail', 'darujhistan');
      expect(Number(await map.getAttribute('data-city-vertices'))).toBeGreaterThan(50000);
      await page.mouse.move(width / 2, 390);
      for (let i = 0; i < 2; i++) {
        const before = Number(await map.getAttribute('data-distance'));
        await page.mouse.wheel(0, 160);
        await expect
          .poll(async () => Number(await map.getAttribute('data-distance')))
          .toBeGreaterThan(before);
        await expect(map).toHaveAttribute('data-lake-detail', 'darujhistan');
      }
      await expect(map).toHaveAttribute('data-view', 'region');
      await visit(page, 'Two Ox Gate');
      await expect(map.locator('[data-map-marker="two-ox-gate"]')).toBeVisible();
      await expect.poll(async () => Number(await map.getAttribute('data-distance'))).toBeLessThan(5);
      await visit(page, 'Maiten River bridge');
      await expect(map.locator('[data-map-marker="maiten-bridge"]')).toBeVisible();
      await page.locator('#checkpoint').selectOption('chapter-4');
      await expect(map).not.toHaveAttribute('data-lake-detail');
      await expect(map.locator('[data-map-marker="maiten-bridge"]')).toHaveCount(0);
      await visit(page, 'Lake Azur');
      await expect(map).toHaveAttribute('data-lake-detail', 'darujhistan');
      await expect(map.locator('[data-map-marker="two-ox-gate"]')).toHaveCount(0);
    },
  );

test('zooming a regional itinerary over the city retains the selected stop until rewind', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#checkpoint').selectOption('chapter-7');
  await visit(page, 'Pale to Jatem’s Worry');
  const map = page.locator('#map');
  await page.locator('#details .route-stop').last().click();
  await expect(map).toHaveAttribute('data-stop', '3');
  await expect(map).toHaveAttribute('data-lake-detail', 'darujhistan');
  await page.locator('#zoom-in').click();
  await expect.poll(async () => Number(await map.getAttribute('data-distance'))).toBeLessThan(29);
  await expect(map).toHaveAttribute('data-stop', '3');
  await expect(map.locator('[data-waypoint]')).toHaveCount(4);
  await page.locator('#checkpoint').selectOption('chapter-6');
  await expect(map.locator('[data-waypoint]')).toHaveCount(0);
  await expect(map).not.toHaveAttribute('data-journey');
});

test('campaign rivers are labelled at overview scale and the printed city features have real map targets', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1250, height: 780 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const map = page.locator('#map');
  await page.locator('#checkpoint').selectOption('chapter-5');
  await visit(page, 'Lake Azur');
  await page.mouse.move(625, 395);
  for (let step = 0; step < 2; step++) {
    const distance = Number(await map.getAttribute('data-distance'));
    await page.mouse.wheel(0, 160);
    await expect.poll(async () => Number(await map.getAttribute('data-distance'))).toBeGreaterThan(distance);
  }
  await expect(map).not.toHaveAttribute('data-lake-detail');
  for (const id of ['maiten-watershed', 'catlin-river']) {
    await expect(map.locator('[data-chart-name="' + id + '"] textPath')).toBeVisible();
  }
  for (const [query, name, id] of [
    ['Caitly', 'Catlin River', 'catlin-river'],
    ['Tener', 'Tender Island', 'tender-island'],
    ['River Foss', 'River Foss', 'river-foss'],
    ['Ridge Road', 'Ridge Road', 'ridge-road'],
    ['Maiten', 'Maiten', 'daru-maiten'],
    ['Gadar Quarry', 'Gadar Quarry', 'gadar-quarry'],
    ['Cemetery', 'Cemetery', 'daru-cemetery'],
    ['Urs', 'Urs', 'daru-urs'],
    ['Raven', 'Raven', 'daru-raven'],
    ['Ridge', 'Ridge', 'daru-ridge'],
    ['Farms', 'Farms', 'daru-farms'],
  ]) {
    await page.locator('#search').fill(query);
    await page.locator('#entries').getByText(name, { exact: true }).first().click({ timeout: 3500 });
    await expect(map).toHaveAttribute('data-feature', id);
    await expect(map.locator('.chosen textPath')).toHaveText(name);
    await expect(map.locator('.chosen textPath')).toBeVisible();
    await expect(page.locator('#details')).toContainText('Opening map');
  }
});
