import { expect, test, type Page } from '@playwright/test';

const map = (page: Page) => page.locator('#map');
const city = (page: Page) => map(page).locator('[data-map-panel="darujhistan"]');
const hills = (page: Page) =>
  map(page).locator('[data-map-panel="gadrobi-hills"], [data-chart-name="gadrobi-hills"]');
const distance = async (page: Page) => Number(await map(page).getAttribute('data-distance'));

async function openChapterFive(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#checkpoint').selectOption('chapter-5');
  await expect(page.locator('#search')).toBeEnabled();
  await expect(city(page)).toBeVisible();
}

test('ordinary city descent holds north and the chapter sightline is explicit', async ({ page }) => {
  await openChapterFive(page);
  await city(page).click();
  await expect(map(page)).toHaveAttribute('data-view', 'region');
  await expect(hills(page)).toBeVisible();
  const east = await hills(page).boundingBox();
  const gate = await city(page).boundingBox();
  expect(east!.x).toBeGreaterThan(gate!.x + gate!.width);
  await city(page).click();
  await expect(map(page)).toHaveAttribute('data-view', 'terrain');
  await expect.poll(async () => Number(await map(page).getAttribute('data-pitch'))).toBeGreaterThan(20);
  await expect(map(page)).toHaveAttribute('data-yaw', '0.0');
  await expect(map(page)).not.toHaveAttribute('data-sightline-active');
  await expect(hills(page)).toBeHidden();
  await expect(map(page).locator('[data-chart-name="gadrobi-district"]')).toBeVisible();
  await page.locator('#search').fill('Gadrobi Hills');
  await expect(
    page
      .locator('#entries')
      .getByRole('button', { name: /Gadrobi Hills/i })
      .first(),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'View sightline' }).click();
  await expect(map(page)).toHaveAttribute('data-sightline-active', 'darujhistan');
  await expect(map(page)).not.toHaveAttribute('data-yaw', '0.0');
});

test('wheel zoom keeps its bearing, cursor focus and step size through a city round trip', async ({
  page,
}) => {
  await openChapterFive(page);
  await city(page).click();
  await expect(map(page)).toHaveAttribute('data-view', 'region');
  const dot = city(page).locator('.anchor-dot');
  const cityPoint = await dot.boundingBox();
  expect(cityPoint).not.toBeNull();
  await page.mouse.move(890, 515);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(965, 515, { steps: 3 });
  await page.mouse.up({ button: 'right' });
  await expect(map(page)).not.toHaveAttribute('data-yaw', '0.0');
  const yaw = await map(page).getAttribute('data-yaw');
  const regionalDistance = await distance(page);
  // Back out far enough for the next round trip to cross both detail thresholds.
  await page.mouse.move(cityPoint!.x + 12, cityPoint!.y + 15);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => distance(page)).toBeCloseTo(regionalDistance * Math.exp(0.4), 2);
  const original = await dot.boundingBox();
  expect(original).not.toBeNull();
  const startingDistance = await distance(page);

  await page.mouse.wheel(0, -158);
  await expect(map(page)).toHaveAttribute('data-view', 'terrain');
  await expect.poll(() => distance(page)).toBeCloseTo(startingDistance * Math.exp(-0.632), 2);
  await expect(map(page)).toHaveAttribute('data-yaw', yaw!);
  await expect(hills(page)).toBeHidden();

  await page.mouse.wheel(0, 158);
  await expect(map(page)).toHaveAttribute('data-view', 'region');
  await expect.poll(() => distance(page)).toBeCloseTo(startingDistance, 2);
  await expect(map(page)).toHaveAttribute('data-yaw', yaw!);
  const restored = await dot.boundingBox();
  expect(restored).not.toBeNull();
  expect(Math.hypot(restored!.x - original!.x, restored!.y - original!.y)).toBeLessThan(4);
});

test('keyboard orbit, auto tilt and overview restore the chosen world framing', async ({ page }) => {
  await openChapterFive(page);
  const auto = page.getByRole('button', { name: 'Auto tilt' });
  await map(page).press('Shift+ArrowRight');
  await map(page).press('Shift+ArrowDown');
  await expect(auto).toHaveAttribute('aria-pressed', 'false');
  const yaw = await map(page).getAttribute('data-yaw');
  const pitch = await map(page).getAttribute('data-pitch');
  const original = await distance(page);
  expect(Number(yaw)).not.toBe(0);
  expect(Number(pitch)).toBeGreaterThan(0);

  await city(page).click();
  await city(page).click();
  await expect(map(page)).toHaveAttribute('data-view', 'terrain');
  await expect(map(page)).toHaveAttribute('data-pitch', pitch!);
  await auto.click();
  await expect(auto).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(async () => Number(await map(page).getAttribute('data-pitch')))
    .toBeGreaterThan(Number(pitch));

  await page.getByRole('button', { name: 'Return to overview' }).click();
  await expect(map(page)).toHaveAttribute('data-view', 'world');
  await expect.poll(() => distance(page)).toBeCloseTo(original, 2);
  await expect(map(page)).toHaveAttribute('data-yaw', yaw!);
  await expect(map(page)).toHaveAttribute('data-pitch', pitch!);
  await page.getByRole('button', { name: 'Reset north' }).click();
  await expect(map(page)).toHaveAttribute('data-yaw', '0.0');
});

test('the neutral city loads its surfaces on demand and the printed harbour stays available on rewind', async ({
  page,
}) => {
  const surfaces = new Set<string>();
  const checkpoints: string[] = [];
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (path.endsWith('.jpg') && response.ok()) surfaces.add(path);
    if (path.includes('/checkpoints/')) checkpoints.push(path.split('/').at(-1)!);
  });
  await openChapterFive(page);
  expect(surfaces.size).toBe(0);
  await city(page).click();
  await expect.poll(() => surfaces.size).toBe(19);
  for (const id of ['rough_plaster_broken', 'wood_planks_dirt', 'rock_face_03']) {
    for (const map of ['diff', 'nor_gl', 'arm'])
      expect([...surfaces].filter((url) => url.includes(id + '_' + map))).toHaveLength(1);
  }
  for (const id of [
    'medieval_blocks_02',
    'clay_roof_tiles_02',
    'cobblestone_color',
    'aerial_grass_rock',
    'forest_ground_04',
  ]) {
    for (const map of ['diff', 'nor_gl'])
      expect([...surfaces].filter((url) => url.includes(id + '_' + map))).toHaveLength(1);
  }
  await city(page).click();
  await page.getByRole('button', { name: 'View sightline' }).click();
  await page.locator('#checkpoint').selectOption('chapter-4');
  await expect(page.locator('#search')).toBeEnabled();
  await expect(map(page)).not.toHaveAttribute('data-sightline-active');
  await expect(page.locator('#sightline')).toBeHidden();
  await expect(map(page).locator('[data-map-marker="majesty-hill"]')).toHaveCount(0);
  await page.locator('#search').fill('Lighthouse');
  await page.locator('#entries').getByText('Lighthouse', { exact: true }).first().click();
  await expect(page.locator('#details')).toContainText('Opening map 2');
  await expect(map(page).locator('[data-chart-name="daru-light"] textPath')).toBeVisible();
  await expect(page.locator('#sightline')).toBeHidden();
  expect(checkpoints.every((c) => ['start.json', 'chapter-5.json', 'chapter-4.json'].includes(c))).toBe(true);
});
