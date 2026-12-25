import { fileFor } from '../series/malazan/checkpoints.ts';
import { expect, test, type Page } from '@playwright/test';
import { library } from '../series/malazan/library.ts';

async function visit(page: Page, name: string) {
  await page.locator('#search').fill(name);
  await page.locator('#entries').getByText(name, { exact: true }).first().click();
}

test('the index offers only drawable journeys at the selected checkpoint', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const search = page.locator('#search'),
    index = page.locator('#entries'),
    picker = page.locator('#checkpoint');
  const routes = index.getByText('Mapped routes', { exact: true });
  await search.click();
  await expect(routes).toHaveCount(0);
  await picker.selectOption('chapter-7');
  await search.click();
  await routes.click({ timeout: 2200 });
  await expect(search).toHaveValue('Mapped routes');
  await expect(index).toContainText('Despot’s Barbican to the pier');
  await expect(index).toContainText('Pale to Jatem’s Worry');
  const names = await index.locator('.entry-kind').allTextContents();
  expect(names.length).toBeGreaterThanOrEqual(2);
  expect(names.every((t) => t.includes('On map') && t.includes('scene'))).toBeTruthy();
  await index.getByText('Despot’s Barbican to the pier', { exact: true }).click();
  await expect(page.locator('#map')).toHaveAttribute('data-street', /.+/);
  await picker.selectOption('chapter-6');
  await search.fill('mapped routes');
  await expect(index).not.toContainText('Despot’s Barbican');
  await expect(index).not.toContainText('Pale to Jatem’s Worry');
  await expect(page.locator('#map')).not.toHaveAttribute('data-isolated', /.+/);
  await picker.selectOption('start');
  await search.fill('mapped routes');
  await expect(index).toBeEmpty();
});

test('earlier sightings can be revisited without moving the latest sighting or the bookmark', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const picker = page.locator('#checkpoint'),
    map = page.locator('#map'),
    card = page.locator('#details');
  await picker.selectOption('chapter-11');
  await visit(page, 'Ganoes Paran');
  await expect(card.locator('.last-seen')).toContainText('South of the burn site');
  await card.getByRole('button', { name: 'View earlier area · Pale', exact: true }).first().click();
  await expect(map).toHaveAttribute('data-panel', 'pale');
  await expect(picker).toHaveValue('chapter-11');
  await expect(card.locator('.last-seen')).toContainText('South of the burn site');
  await picker.selectOption('chapter-1');
  await expect(card).toBeEmpty();
  await expect(page.locator('.prior-area')).toHaveCount(0);
});

test('a regional connection appears on its source chapter, follows known stops and clears on rewind', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const picker = page.locator('#checkpoint'),
    map = page.locator('#map');
  await picker.selectOption('chapter-7');
  await visit(page, 'Pale to Jatem’s Worry');
  await expect(map).toHaveAttribute('data-journey', /.+/);
  await expect(page.locator('[data-waypoint]')).toHaveCount(4);
  const pane = await page.locator('#details').boundingBox();
  for (const pin of await page.locator('[data-waypoint]').all()) {
    const box = await pin.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.x).toBeGreaterThan(0);
    expect(box!.x + box!.width).toBeLessThan(pane!.x);
  }
  const buttons = page.locator('#details .route-stop');
  await expect(buttons).toHaveCount(4);
  await buttons.nth(2).click();
  await expect(map).toHaveAttribute('data-stop', '2');
  await expect(buttons.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await expect(map).toHaveAttribute('data-relief', 'landscape');
  await expect(page.locator('footer')).toContainText('Gadrobi Hills');
  await page.locator('#details .route-all').click();
  await expect(map).not.toHaveAttribute('data-stop', '2');
  await page.locator('#checkpoint').selectOption('chapter-6');
  await expect(page.locator('#search')).toBeEnabled();
  await expect(page.locator('[data-journey],.route-stop,[data-stop]')).toHaveCount(0);
  await page.locator('#search').fill('Pale to Jatem’s Worry');
  await expect(page.locator('#entries')).toBeEmpty();
});

test('miniatures settle, respect reduced motion and clear on a rewind', async ({ page }) => {
  await page.goto('/');
  const picker = page.locator('#checkpoint'),
    map = page.locator('#map');
  await picker.selectOption('chapter-2');
  await visit(page, '6th Army');
  await expect(map).toHaveAttribute('data-figures', /^[1-9]/);
  await expect(map).toHaveAttribute('data-motion', 'arriving');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(map).toHaveAttribute('data-motion', 'still');
  await picker.selectOption('start');
  await expect(page.locator('#map[data-figures],#map[data-motion]')).toHaveCount(0);
  await picker.selectOption('chapter-1');
  await visit(page, 'Rigga');
  await expect(map).toHaveAttribute('data-figures', /^[1-9]/);
  await expect(map).toHaveAttribute('data-motion', 'still');
});

test('many scenes at a single printed site stay legible and individually accessible', async ({ page }) => {
  await page.setViewportSize({ width: 680, height: 870 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#checkpoint').selectOption('chapter-21');
  await visit(page, 'Phoenix Inn');
  const card = page.locator('#details');
  await expect(page.locator('#map')).toHaveAttribute('data-panel', 'darujhistan');
  await card.getByLabel('Close source card').click();
  const group = page.locator('.place-label').filter({ has: page.locator('[data-map-marker="phoenix-inn"]') });
  await expect(group).toBeVisible();
  await expect(group.locator('.map-marker:visible')).toHaveCount(1);
  await group.locator('.site-count').click();
  await expect(card).toContainText('At this map location');
  const place = card.getByRole('button', { name: /Upper room of the Phoenix Inn/ }).first();
  await place.click();
  await expect(card).toContainText('city plan · key 4');
  await expect(card.locator('.citation').last()).toContainText('Gardens of the Moon');
  await page.locator('#checkpoint').selectOption('chapter-1');
  await expect(page.locator('#details')).toBeEmpty();
  await expect(page.locator('.site-count,[data-map-marker]')).toHaveCount(0);
});

test('a late landform has no earlier asset request and cannot survive a delayed rewind or a new volume', async ({
  page,
}) => {
  test.setTimeout(35000);
  const v = library[9],
    requests: string[] = [];
  await page.setViewportSize({ width: 680, height: 870 });
  await page.addInitScript((id) => localStorage.setItem('fiction-atlas:malazan:volume', id), v.id);
  page.on('request', (r) => {
    const p = new URL(r.url()).pathname.slice(1);
    if (p.startsWith('checkpoints/') || /relief-\d|details-\d/.test(p)) requests.push(p);
  });
  await page.goto('/');
  const picker = page.locator('#checkpoint'),
    map = page.locator('#map'),
    search = page.locator('#search');
  await picker.selectOption('chapter-4');
  await expect(search).toBeEnabled();
  expect(requests).toEqual([fileFor(v, 'start'), fileFor(v, 'chapter-4')]);
  await search.fill('The Great Spire');
  await expect(page.locator('#entries')).toBeEmpty();
  await picker.selectOption('chapter-5');
  await visit(page, 'Crater-rim stair to the altar at the summit');
  await expect(map).toHaveAttribute('data-relief', 'authored');
  await expect(map).toHaveAttribute('data-panel', 'great-spire');
  await expect(page.locator('#details')).toContainText('Chapter 5');
  let release!: () => void, arrived!: () => void;
  const waiting = new Promise<void>((resolve) => (release = resolve));
  const held = new Promise<void>((resolve) => (arrived = resolve));
  await page.route('**/' + fileFor(v, 'chapter-4'), async (route) => {
    const response = await route.fetch();
    arrived();
    await waiting;
    await route.fulfill({ response }).catch(() => {});
  });
  await picker.selectOption('chapter-4');
  await held;
  await expect(map).toHaveAttribute('data-view', 'world');
  await expect(
    page.locator('#map[data-relief],#map[data-panel],.active-story,[data-map-marker],.notes-stop'),
  ).toHaveCount(0);
  await expect(page.locator('#details')).toBeEmpty();
  await page.locator('#volume').selectOption(library[2].id);
  await expect(search).toBeEnabled();
  release();
  await page.waitForTimeout(950);
  await expect(page.locator('#map[data-relief],.active-story,[data-map-marker],.site-count')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(/The Great Spire|Crater-rim stair/);
  await expect(map).toHaveAttribute('data-pitch', '0.0');
  expect(requests).toEqual([
    fileFor(v, 'start'),
    fileFor(v, 'chapter-4'),
    fileFor(v, 'chapter-5'),
    fileFor(v, 'chapter-4'),
    fileFor(library[2], 'start'),
  ]);
});

test('an inset opens without claiming a world pin, then disappears with the chapter', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#volume').selectOption(library[2].id);
  await page.locator('#checkpoint').selectOption('chapter-15');
  await visit(page, 'Catlin plain');
  await expect(page.locator('#map')).toHaveAttribute('data-view', 'inset');
  await expect(page.locator('footer')).toContainText('World position unresolved');
  await expect(page.locator('[data-map-panel="catlin-plain"]')).toHaveCount(0);
  await expect(page.locator('#map')).toHaveAttribute('data-relief', 'authored');
  await page.locator('#checkpoint').selectOption('chapter-14');
  await expect(page.locator('#search')).toBeEnabled();
  await expect(page.locator('#map')).toHaveAttribute('data-view', 'world');
  await page.locator('#search').fill('Catlin plain');
  await expect(page.locator('#entries')).toBeEmpty();
  await expect(page.locator('#map[data-relief],[data-map-marker],.site-count')).toHaveCount(0);
});
