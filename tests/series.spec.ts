import { expect, test } from '@playwright/test';
import { library } from '../malazan/library.ts';
import { platesByBook } from '../malazan/plate-index.ts';

test('each novel draws only its own opening maps and restores its own bookmark', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', req => {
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
  expect(requests).toEqual(['/checkpoints/malazan/start.json','/checkpoints/malazan/chapter-1.json',
    ...library.slice(1).map(b => '/checkpoints/malazan/' + b.id + '/start.json')]);
  await checkpoint.selectOption('epilogue-2');
  await expect(search).toBeEnabled();
  await page.reload();
  await expect(picker).toHaveValue(library[9].id);
  await expect(checkpoint).toHaveValue('epilogue-2');
  await picker.selectOption(library[0].id);
  await expect(checkpoint).toHaveValue('chapter-1');
  await expect(page.locator('.active-story')).not.toHaveCount(0);
});

test('clouds follow the current book, lift on zoom and clear on a rewind', async ({ page }) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const clouds = page.locator('#clouds');
  const map = page.locator('#map');
  const malaz = page.locator('[data-map-panel="malaz-city"]');
  await expect(clouds).toHaveAttribute('aria-pressed','false');
  await clouds.click();
  await expect(map).toHaveAttribute('data-clouds','on');
  await expect(malaz).toBeHidden();
  await page.locator('#checkpoint').selectOption('prologue');
  await expect(malaz).toBeVisible();
  await page.locator('#search').fill('Malaz City');
  await expect(page.locator('#entries')).toContainText('Mentioned in Prologue');
  await page.locator('#search').press('Escape');
  await malaz.click();
  await malaz.click();
  await expect(map).toHaveAttribute('data-clouds','off');
  await page.locator('#checkpoint').selectOption('start');
  await expect(map).toHaveAttribute('data-clouds','on');
  await expect(malaz).toBeHidden();
  await expect(page.locator('#entries')).toBeEmpty();
  await page.reload();
  await expect(clouds).toHaveAttribute('aria-pressed','true');
  await expect(map).toHaveAttribute('data-clouds','on');
  await clouds.click();
  await expect(malaz).toBeVisible();
});

test('a late reply from another novel cannot reintroduce its story or clouds', async ({ page }) => {
  let release!: () => void;
  const hold = new Promise<void>(resolve => { release = resolve; });
  let arrived!: () => void;
  const pending = new Promise<void>(resolve => { arrived = resolve; });
  await page.route('**/checkpoints/malazan/chapter-5.json', async route => {
    const response = await route.fetch();
    arrived();
    await hold;
    await route.fulfill({ response }).catch(() => {});
  });
  await page.goto('/');
  await page.locator('#checkpoint').selectOption('chapter-1');
  await page.locator('#search').fill('Gerrom');
  await page.locator('#entries button').first().click();
  await expect(page.locator('#details')).toBeVisible();
  await page.locator('#checkpoint').selectOption('chapter-5');
  await pending;
  await page.locator('#volume').selectOption(library[1].id);
  await page.locator('#checkpoint').selectOption('chapter-5');
  release();
  await expect(page.locator('#search')).toBeEnabled();
  await expect(page.locator('#map')).toHaveAttribute('data-view','world');
  await expect(page.locator('#details')).toBeEmpty();
  await expect(page.locator('[data-map-marker], [data-sightline], .active-story[data-map-panel="darujhistan"]')).toHaveCount(0);
  await expect(page.locator('.active-story[data-map-panel="unta"]')).toHaveCount(1);
  await page.locator('#search').fill('Majesty Hill');
  await expect(page.locator('#entries')).toBeEmpty();
  await page.locator('#search').fill('Judgment’s Round');
  await page.locator('#entries').getByText('Judgment’s Round',{exact:true}).first().click();
  await expect(page.locator('#details')).toContainText('Deadhouse Gates · Prologue');
  await expect(page.locator('#details')).not.toContainText('Gardens of the Moon');
});

test('a later section keeps the cutoff on the story card even when the caption is hidden', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.locator('#checkpoint').selectOption('epilogue');
  await page.locator('#search').fill('Paran');
  await page.locator('#entries button').first().click();
  if ((await page.locator('#coverage').textContent())!=='26/26 reviewed') {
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

test('exploring through an uncharted cloud bank does not advance the book or leave a hole', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#clouds').click();
  const map = page.locator('#map');
  const korel = page.locator('[data-map-panel="korel"]');
  await expect(map).toHaveAttribute('data-clouds','on');
  await expect(korel).toBeHidden();
  await page.locator('#search').fill('Korel');
  await page.locator('#entries').getByText('Korel', {exact:true}).click();
  await korel.click();
  await expect(map).toHaveAttribute('data-view','terrain');
  await expect(map).toHaveAttribute('data-clouds','off');
  await page.locator('#overview').click();
  await expect(korel).toBeHidden();
  await expect(map).toHaveAttribute('data-clouds','on');
  await expect(page.locator('#checkpoint')).toHaveValue('start');
  expect(await page.evaluate(() => localStorage.getItem('fiction-atlas:malazan:checkpoint'))).toEqual('start');
});

test('before Chapter 6 distant mentions stay under clouds until a book actually charts them', async ({page}) => {
  await page.setViewportSize({width:680,height:870});
  await page.goto('/');
  await page.locator('#clouds').click();
  const map = page.locator('#map');
  for (const id of ['start','prologue','chapter-1','chapter-2','chapter-3','chapter-4','chapter-5']) {
    if (id !== 'start') await page.locator('#checkpoint').selectOption(id);
    await expect(page.locator('#search')).toBeEnabled();
    await expect(map).toHaveAttribute('data-clouds','on');
    for (const place of ['korel','seven-cities','aren','yghatan','li-heng','quon-tali']) {
      const label = page.locator('[data-map-panel="'+place+'"]');
      await expect(label).toBeHidden({ timeout: 1200 });
      await expect(label).not.toHaveClass(/charted/);
    }
    await expect(page.locator('[data-map-panel="genabackis"]')).toBeVisible();
  }
  await expect(page.locator('[data-map-panel="malaz-city"]')).toBeVisible();
  await expect(page.locator('[data-map-panel="itko-kan"]')).toBeVisible();
  const origin = await page.locator('[data-map-panel="malaz-city"] .anchor-dot').boundingBox();
  // The city is anchored at [543,321] on the 1000×600 north-up chart.
  expect(origin).not.toBeNull();
  expect(Math.abs(origin!.x + origin!.width / 2 - (340 + 43*680/1030))).toBeLessThan(3);
  expect(Math.abs(origin!.y + origin!.height / 2 - (435 + 21*680/1030))).toBeLessThan(3);
  await page.locator('#search').fill('Korel');
  await expect(page.locator('#entries')).toContainText('Mentioned in Prologue');
  await page.locator('#volume').selectOption('deadhouse-gates');
  await expect(page.locator('[data-map-panel="seven-cities"]')).toBeVisible();
  await expect(page.locator('[data-map-panel="korel"]')).toBeHidden();
  await page.locator('#volume').selectOption('gardens-of-the-moon');
  await expect(page.locator('#checkpoint')).toHaveValue('chapter-5');
  await expect(page.locator('#search')).toBeEnabled();
  await expect(page.locator('[data-map-panel="seven-cities"]')).toBeHidden();
  await page.locator('#clouds').click();
  await expect(page.locator('[data-map-panel="seven-cities"]')).toBeVisible();
  await expect(page.locator('[data-map-panel="korel"]')).toBeVisible();
});
