import { expect, test } from '@playwright/test';
import { library } from '../series/malazan/library.ts';
import { platesByBook } from '../series/malazan/plate-index.ts';

test('each novel draws only its own opening maps and restores its own bookmark', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (req) => {
    const path = new URL(req.url()).pathname;
    if (path.includes('/checkpoints/')) requests.push(path);
  });
  await page.goto('/');
  const picker = page.locator('#volume');
  const checkpoint = page.locator('#checkpoint');
  const search = page.locator('#search');
  await checkpoint.selectOption('chapter-1');
  await expect(page.locator('.active-story')).not.toHaveCount(0);
  for (const [index, volume] of library.entries()) {
    if (index) await picker.selectOption(volume.id);
    await expect(search).toBeEnabled();
    await expect(checkpoint).toHaveValue(index ? 'start' : 'chapter-1');
    if (index) await expect(page.locator('.active-story, [data-map-marker]')).toHaveCount(0);
    await search.click();
    const rows = page.locator('#entries');
    for (const plate of platesByBook[index]) await expect(rows).toContainText(plate.reference);
    await search.press('Escape');
  }
  expect(requests).toEqual([
    '/checkpoints/malazan/start.json',
    '/checkpoints/malazan/chapter-1.json',
    ...library.slice(1).map((b) => '/checkpoints/malazan/' + b.id + '/start.json'),
  ]);
  await checkpoint.selectOption('epilogue-2');
  await expect(search).toBeEnabled();
  await page.reload();
  await expect(picker).toHaveValue(library[9].id);
  await expect(checkpoint).toHaveValue('epilogue-2');
  await picker.selectOption(library[0].id);
  await expect(checkpoint).toHaveValue('chapter-1');
  await expect(page.locator('.active-story')).not.toHaveCount(0);
});

test('clouds follow the reading order, lift on zoom and return on a rewind', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const clouds = page.locator('#clouds');
  const map = page.locator('#map');
  const malaz = page.locator('[data-map-panel="malaz-city"]');
  await expect(clouds).toHaveAttribute('aria-pressed', 'false');
  await clouds.click();
  await expect(map).toHaveAttribute('data-clouds', 'on');
  await expect(malaz).toBeHidden();
  await page.locator('#checkpoint').selectOption('prologue');
  await expect(malaz).toBeVisible();
  await page.locator('#search').fill('Malaz City');
  await expect(page.locator('#entries')).toContainText('Mentioned in Prologue');
  await page.locator('#search').press('Escape');
  await malaz.click();
  await malaz.click();
  await expect(map).toHaveAttribute('data-clouds', 'off');
  await page.locator('#checkpoint').selectOption('start');
  await expect(map).toHaveAttribute('data-clouds', 'on');
  await expect(malaz).toBeHidden();
  await expect(page.locator('#entries')).toBeEmpty();
  await page.locator('#volume').selectOption(library[1].id);
  await expect(page.locator('#checkpoint')).toHaveValue('start');
  await expect(malaz).toBeVisible();
  await expect(malaz).not.toHaveClass(/active-story/);
  await page.locator('#volume').selectOption(library[0].id);
  await expect(malaz).toBeHidden();
  await page.reload();
  await expect(clouds).toHaveAttribute('aria-pressed', 'true');
  await expect(map).toHaveAttribute('data-clouds', 'on');
  await clouds.click();
  await expect(malaz).toBeVisible();
});

test('a late reply from another novel cannot reintroduce its story or clouds', async ({ page }) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  let arrived!: () => void;
  const pending = new Promise<void>((resolve) => {
    arrived = resolve;
  });
  await page.route('**/checkpoints/malazan/chapter-5.json', async (route) => {
    const response = await route.fetch();
    arrived();
    await hold;
    await route.fulfill({ response }).catch(() => {});
  });
  await page.goto('/');
  await page.locator('#checkpoint').selectOption('chapter-1');
  await page.locator('#clouds').click();
  await page.locator('#search').fill('Gerrom');
  await page.locator('#entries button').first().click();
  await expect(page.locator('#details')).toBeVisible();
  await page.locator('#checkpoint').selectOption('chapter-5');
  await pending;
  await expect(page.locator('#map')).toHaveAttribute('data-clouds', 'on');
  await page.locator('#volume').selectOption(library[1].id);
  await page.locator('#checkpoint').selectOption('chapter-5');
  release();
  await expect(page.locator('#search')).toBeEnabled();
  await expect(page.locator('#map')).toHaveAttribute('data-view', 'world');
  await expect(page.locator('#details')).toBeEmpty();
  await expect(
    page.locator('[data-map-marker], [data-sightline], .active-story[data-map-panel="darujhistan"]'),
  ).toHaveCount(0);
  await expect(page.locator('.active-story[data-map-panel="unta"]')).toHaveCount(1);
  await page.locator('#search').fill('Majesty Hill');
  await expect(page.locator('#entries')).toBeEmpty();
  await page.locator('#search').fill('Judgment’s Round');
  await page.locator('#entries').getByText('Judgment’s Round', { exact: true }).first().click();
  await expect(page.locator('#details')).toContainText('Deadhouse Gates · Prologue');
  await expect(page.locator('#details')).not.toContainText('Gardens of the Moon');
});

test('a later section keeps the cutoff on the story card even when the caption is hidden', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('#checkpoint').selectOption('epilogue');
  await page.locator('#search').fill('Paran');
  await page.locator('#entries button').first().click();
  if ((await page.locator('#coverage').textContent()) !== '26/26 reviewed') {
    await expect(page.locator('#details .coverage-warning')).toContainText(/stop at|selected scenes|gaps/);
  }
  await expect(page.locator('#details')).toContainText('Gardens of the Moon');
  await page.locator('#coverage').click();
  await expect(page.locator('#details')).toContainText('Story coverage');
  await expect(page.locator('#details')).toContainText('Epilogue');
  await page.locator('#volume').selectOption(library[9].id);
  await expect(page.locator('#details')).toBeEmpty();
  await expect(page.locator('#map .charted[data-map-panel="genabaris"]')).toHaveCount(0);
});

test('exploring through an uncharted cloud bank does not advance the book or leave a hole', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#clouds').click();
  const map = page.locator('#map');
  const korel = page.locator('[data-map-panel="korel"]');
  await expect(map).toHaveAttribute('data-clouds', 'on');
  await expect(korel).toBeVisible();
  await expect(korel).toHaveClass(/covered-region/);
  await page.locator('#search').fill('Korel');
  await page.locator('#entries').getByText('Korel', { exact: true }).click();
  await korel.click();
  await expect(map).toHaveAttribute('data-view', 'terrain');
  await expect(map).toHaveAttribute('data-clouds', 'off');
  await page.locator('#overview').click();
  await expect(korel).toBeVisible();
  await expect(korel).toHaveClass(/covered-region/);
  await expect(map).toHaveAttribute('data-clouds', 'on');
  await expect(page.locator('#checkpoint')).toHaveValue('start');
  expect(await page.evaluate(() => localStorage.getItem('fiction-atlas:malazan:checkpoint'))).toEqual(
    'start',
  );
});

test('through Chapter 5 clouded continents have names and their interior places stay hidden', async ({
  page,
}) => {
  await page.setViewportSize({ width: 680, height: 870 });
  await page.goto('/');
  await page.locator('#clouds').click();
  const map = page.locator('#map');
  for (const id of ['start', 'chapter-5']) {
    if (id !== 'start') await page.locator('#checkpoint').selectOption(id);
    await expect(page.locator('#search')).toBeEnabled();
    await expect(map).toHaveAttribute('data-clouds', 'on');
    for (const place of ['korel', 'seven-cities', 'quon-tali']) {
      const label = page.locator('[data-map-panel="' + place + '"]');
      await expect(label).toBeVisible();
      await expect(label).toHaveClass(/covered-region/);
      await expect(label).not.toHaveClass(/charted/);
    }
    for (const place of ['aren', 'yghatan', 'li-heng']) {
      const label = page.locator('[data-map-panel="' + place + '"]');
      await expect(label).toBeHidden({ timeout: 1200 });
      await expect(label).not.toHaveClass(/charted/);
    }
    await expect(page.locator('[data-map-panel="genabackis"]')).toBeVisible();
  }
  await expect(page.locator('[data-map-panel="malaz-city"]')).toBeVisible();
  await expect(page.locator('[data-map-panel="itko-kan"]')).toBeVisible();
  await page.locator('#search').fill('Korel');
  await expect(page.locator('#entries')).toContainText('Mentioned in Prologue');
  await page.locator('#volume').selectOption('deadhouse-gates');
  await expect(page.locator('[data-map-panel="seven-cities"]')).toBeVisible();
  await expect(page.locator('[data-map-panel="seven-cities"]')).not.toHaveClass(/covered-region/);
  await expect(page.locator('[data-map-panel="korel"]')).toHaveClass(/covered-region/);
  await page.locator('#volume').selectOption('gardens-of-the-moon');
  await expect(page.locator('#checkpoint')).toHaveValue('chapter-5');
  await expect(page.locator('#search')).toBeEnabled();
  await expect(page.locator('[data-map-panel="seven-cities"]')).toHaveClass(/covered-region/);
  await page.locator('#clouds').click();
  await expect(page.locator('[data-map-panel="seven-cities"]')).toBeVisible();
  await expect(page.locator('[data-map-panel="korel"]')).toBeVisible();
  await expect(page.locator('[data-map-panel="korel"]')).not.toHaveClass(/covered-region/);
});

test('the last epilogue preserves crossings from prior books without clearing the whole chart', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('#clouds').click();
  const volume = page.locator('#volume'),
    checkpoint = page.locator('#checkpoint');
  await volume.selectOption(library[9].id);
  await checkpoint.selectOption('epilogue-2');
  await expect(page.locator('#search')).toBeEnabled();
  await expect(page.locator('#map')).toHaveAttribute('data-clouds', 'on');
  for (const id of ['korel', 'seven-cities', 'genabackis']) {
    const name = page.locator('[data-map-panel="' + id + '"]');
    await expect(name).toBeVisible();
    await expect(name).not.toHaveClass(/covered-region/);
  }
  await volume.selectOption(library[0].id);
  await expect(page.locator('#search')).toBeEnabled();
  await expect(checkpoint).toHaveValue('start');
  await expect(page.locator('[data-map-panel="korel"]')).toHaveClass(/covered-region/);
  await expect(page.locator('[data-map-panel="seven-cities"]')).toHaveClass(/covered-region/);
});
