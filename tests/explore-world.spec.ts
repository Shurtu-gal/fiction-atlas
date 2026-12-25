import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const atlas = (page: Page) => page.locator('#map');
const pin = (page: Page, id: string) => atlas(page).locator('[data-map-panel="' + id + '"] .anchor-dot');

async function cursorOnPin(page: Page, id: string) {
  const dot = pin(page, id);
  await expect(dot).toBeVisible();
  const position = await dot.boundingBox();
  expect(position).not.toBeNull();
  await page.mouse.move(position!.x + position!.width / 2, position!.y + position!.height / 2);
}

async function quietAtlas(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('combobox', { name: 'Completed through' })).toHaveValue('start');
  await expect(pin(page, 'malaz-city')).toBeVisible();
}

test.use({ viewport: { width: 1080, height: 780 } });

test('a wheel-only descent into Malaz City does not send the camera back overhead', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await quietAtlas(page);
  await cursorOnPin(page, 'malaz-city');

  const views = [];
  for (let step = 0; step < 11; step++) {
    await page.mouse.wheel(0, -140);
    // A closely spaced series exercises an ongoing flight, not just completed zooms.
    await page.waitForTimeout(85);
    views.push(await atlas(page).getAttribute('data-view'));
  }

  await expect(atlas(page)).toHaveAttribute('data-panel', 'malaz-city');
  await expect(atlas(page)).toHaveAttribute('data-view', 'terrain');
  await expect.poll(async () => Number(await atlas(page).getAttribute('data-pitch'))).toBeGreaterThan(20);
  const firstTerrain = views.indexOf('terrain');
  expect(firstTerrain).toBeGreaterThanOrEqual(0);
  expect(views.slice(firstTerrain)).not.toContain('region');
  await expect(atlas(page).locator('[data-map-marker], .active-story')).toHaveCount(0);
});

test('a wheel step into a compact city uses its zoom range immediately', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await quietAtlas(page);
  await page.locator('#search').fill('Malaz Island');
  await page.locator('#entries').getByText('Malaz Island', { exact: true }).click();
  await page.locator('#details').getByRole('button', { name: 'Close source card' }).click();
  await expect(atlas(page)).toHaveAttribute('data-distance', '42.000');
  await cursorOnPin(page, 'malaz-city');

  await page.mouse.wheel(0, -160);

  await expect(atlas(page)).toHaveAttribute('data-panel', 'malaz-city');
  await expect(atlas(page)).toHaveAttribute('data-view', 'terrain');
  await expect
    .poll(async () => Number(await atlas(page).getAttribute('data-distance')))
    .toBeCloseTo(42 * Math.exp(-0.64), 2);
  await expect(atlas(page).locator('[data-map-marker], .active-story')).toHaveCount(0);
});

test('wheel zoom into unlabelled terrain in Lether tilts the physical world without opening a story location', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await quietAtlas(page);
  // Inland between the Letheras and Kolanse City labels at the common overview size.
  const point = { x: 226, y: 505 };
  const target = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, point);
  expect(target).toBe('CANVAS');
  await page.mouse.move(point.x, point.y);
  for (let step = 0; step < 10; step++) await page.mouse.wheel(0, -140);

  await expect.poll(async () => Number(await atlas(page).getAttribute('data-pitch'))).toBeGreaterThan(15);
  await expect(atlas(page)).not.toHaveAttribute('data-panel');
  await expect(atlas(page).locator('[data-map-marker], .active-story')).toHaveCount(0);
  await page.getByRole('button', { name: 'Return to overview' }).click();
  await expect(atlas(page)).toHaveAttribute('data-pitch', '0.0');
});

test('a wheel descent follows the pointed city from an adjacent regional view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await quietAtlas(page);
  await page.getByRole('button', { name: 'Explore Darujhistan', exact: true }).click();
  await expect(atlas(page)).toHaveAttribute('data-view', 'region');
  await expect(atlas(page)).toHaveAttribute('data-panel', 'darujhistan');
  await cursorOnPin(page, 'gredfallan');
  await page.mouse.wheel(0, -160);

  await expect(atlas(page)).toHaveAttribute('data-panel', 'gredfallan');
  await expect(atlas(page)).toHaveAttribute('data-view', 'terrain');
  await expect.poll(async () => Number(await atlas(page).getAttribute('data-pitch'))).toBeGreaterThan(20);
  await expect(atlas(page).locator('[data-map-marker], .active-story')).toHaveCount(0);
});
