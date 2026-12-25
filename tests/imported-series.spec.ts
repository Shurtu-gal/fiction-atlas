import { test, expect } from '@playwright/test';

const trials = [
  [
    'inheritance',
    'eragon',
    'Carvahall',
    'palancar-valley',
    'Past Igualda Falls to Carvahall',
    'Discovery',
    'discovery',
  ],
  [
    'middle-earth',
    'fellowship',
    'Hobbiton',
    'chapter-3',
    'From Hobbiton into the Green Hills',
    'The Shadow of the Past',
    'chapter-2',
  ],
  [
    'asoiaf',
    'a-game-of-thrones',
    'Winterfell',
    'prologue',
    'Ranging beyond the Wall',
    'Not started',
    'start',
  ],
];

for (const width of [1280, 680])
  for (const [id, volume, town, step, route, earlier, before] of trials) {
    test('opening on one canvas · ' + id + ' · ' + width, async ({ page }) => {
      const errors: string[] = [],
        requests: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (/Shader Error|WebGLProgram|GL_INVALID|VALIDATE_STATUS/.test(m.text())) errors.push(m.text());
      });
      page.on('request', (r) => {
        if (r.url().includes('/checkpoints/')) requests.push(new URL(r.url()).pathname);
      });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: 870 });
      const search = page.locator('#search'),
        list = page.locator('#entries'),
        picker = page.locator('#checkpoint');
      const map = page.locator('#map'),
        card = page.locator('#details');
      const capture = async (kind: string) => {
        if (process.env.ATLAS_IMPORT_VIEWS) {
          await page.waitForTimeout(300);
          await page.screenshot({
            path:
              '.review/goal4/' +
              process.env.ATLAS_IMPORT_VIEWS +
              '/' +
              width +
              '-' +
              id +
              '-' +
              kind +
              '.png',
          });
        }
      };
      await page.goto('/?world=' + id);
      await expect(page.locator('#volume')).toHaveValue(volume);
      await expect(search).toBeEnabled();
      await expect(map.locator('canvas')).toHaveCount(1);
      expect(requests).toEqual(['/checkpoints/' + id + '/' + volume + '/start.json']);
      await capture('map');
      await search.fill(town);
      await list.getByText(town, { exact: true }).first().click();
      await expect(page.locator('#map-title')).toHaveText(town);
      await expect(page.locator('#reading-note')).toContainText(
        id === 'middle-earth' ? 'A Part of the Shire' : 'Opening map',
      );
      await search.fill(town);
      await list.getByText(town, { exact: true }).first().click();
      await expect(map).toHaveAttribute('data-view', 'terrain');
      await capture('town');
      await page.locator('#overview').click();
      await search.fill(route);
      await expect(list).not.toContainText(route);
      await picker.selectOption(step);
      await search.fill(route);
      await list.getByText(route, { exact: true }).click();
      await expect(card).toContainText('Approximate course');
      await expect(card).toContainText('scene ');
      await expect(card).not.toContainText('Omnibus');
      await expect(card.locator('.route-stop').first()).toBeVisible();
      const stops = page.locator('[data-waypoint]');
      await expect(stops).toHaveCount(await card.locator('.route-stop').count());
      const cardBox = await card.boundingBox();
      for (const stop of await stops.all()) {
        await expect(stop).toBeVisible();
        const box = await stop.boundingBox();
        expect(box!.x).toBeGreaterThan(0);
        expect(box!.x + box!.width).toBeLessThan(cardBox!.x);
        expect(box!.y).toBeGreaterThan(65);
        expect(box!.y + box!.height).toBeLessThan(870);
      }
      await capture('route');
      await card.locator('.route-stop').last().click();
      await picker.selectOption(before);
      await expect(picker.locator('option:checked')).toHaveText(earlier);
      await expect(card).toBeHidden();
      await expect(map).not.toHaveAttribute('data-journey', /.+/);
      await search.fill(route);
      await expect(list).not.toContainText(route);
      expect(requests.every((p) => p.startsWith('/checkpoints/' + id + '/' + volume + '/'))).toBeTruthy();
      expect(errors).toEqual([]);
    });
  }

test('the library separates bookmarks and aborts slower chart switches', async ({ page }) => {
  const search = page.locator('#search'),
    library = page.locator('#library'),
    picker = page.locator('#checkpoint');
  let release!: () => void;
  const blocked = new Promise<void>((done) => (release = done));
  await page.route('**/worlds/asoiaf.json', async (route) => {
    await blocked;
    await route.continue().catch(() => {});
  });
  await page.goto('/');
  await picker.selectOption('chapter-1');
  await expect(search).toBeEnabled();
  const pending = page.waitForRequest('**/worlds/asoiaf.json');
  await library.selectOption('asoiaf');
  await pending;
  await expect(page.locator('#map canvas')).toHaveCount(0);
  await library.selectOption('middle-earth');
  await expect(page.locator('#volume')).toHaveValue('fellowship');
  release();
  await picker.selectOption('chapter-3');
  await expect(search).toBeEnabled();
  await page.reload();
  await expect(picker).toHaveValue('chapter-3');
  await expect(library).toHaveValue('middle-earth');
  await expect(page.locator('#map canvas')).toHaveCount(1);
  await library.selectOption('malazan');
  await expect(search).toBeEnabled();
  await expect(picker).toHaveValue('chapter-1');
  await expect(page.locator('#map canvas')).toHaveCount(1);
  await expect(page.locator('#atlas')).not.toContainText('Hobbiton');
});

test('unavailable world clears the old story and retries only the failed selection', async ({ page }) => {
  await page.route('**/worlds/inheritance.json', (r) => r.abort(), { times: 1 });
  await page.goto('/');
  await expect(page.locator('#search')).toBeEnabled();
  await page.locator('#library').selectOption('inheritance');
  await expect(page.locator('#load-error')).toBeVisible();
  await expect(page.locator('#map canvas')).toHaveCount(0);
  await page.locator('#retry').click();
  await expect(page.locator('#volume')).toHaveValue('eragon');
  await expect(page.locator('#search')).toBeEnabled();
  await expect(page.locator('#load-error')).toBeHidden();
});

test('a phone reader can switch series and a report stays distinct from a sighting', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 830 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?world=middle-earth');
  const select = page.locator('#library'),
    search = page.locator('#search'),
    picker = page.locator('#checkpoint');
  await expect(search).toBeEnabled();
  await select.click({ trial: true });
  await select.selectOption('asoiaf');
  await expect(page.locator('#volume')).toHaveValue('a-game-of-thrones');
  await picker.selectOption('catelyn-one');
  await search.fill('Robert');
  const entry = page.locator('#entries').getByText('Robert’s visit is announced', { exact: true });
  await entry.click();
  const card = page.locator('#details');
  await expect(card).toContainText('Reported');
  await expect(card).not.toContainText('Last confirmed sighting');
  await expect(card).toContainText('That evening');
  await picker.selectOption('start');
  await expect(card).toBeHidden();
  await search.fill('Robert');
  await expect(entry).toHaveCount(0);
});
