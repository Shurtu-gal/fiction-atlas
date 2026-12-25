import { test, expect } from '@playwright/test';

test('switch during a delayed load, then reveal and rewind an independent world', async ({ page }) => {
  test.setTimeout(45000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error' && /Shader Error|WebGLProgram/i.test(msg.text())) errors.push(msg.text());
  });
  const requests: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/checkpoints/')) requests.push(new URL(req.url()).pathname);
  });
  let release!: () => void;
  const pending = new Promise<void>((r) => (release = r));
  await page.route('**/checkpoints/malazan/chapter-5.json', async (route) => {
    await pending;
    await route.continue().catch(() => {});
  });
  await page.route('**/landscapes/estuary.json', (route) =>
    route.fulfill({
      json: {
        'chalk-ford': {
          terrain: [
            {
              tone: 'river',
              shape: [
                [57, 0],
                [63, 0],
                [63, 90],
                [57, 90],
              ],
            },
          ],
        },
      },
    }),
  );
  let late = false,
    finish!: () => void;
  const delayed = new Promise<void>((r) => (finish = r));
  await page.route('**/checkpoints/estuary/*/*.json', async (route) => {
    const parts = new URL(route.request().url()).pathname.split('/');
    const volume = parts.at(-2)!,
      id = parts.at(-1)!.slice(0, -5);
    const flooded = id === 'chapter-2';
    if (late && flooded) await delayed;
    const source = { volume, scene: 1, paragraph: 5, section: 'Chapter 2' };
    await route
      .fulfill({
        json: {
          checkpoint: id,
          reading: {
            volume,
            checkpoint: id,
            plates: [],
            names: [],
            index: [],
            mentions: [],
            scenes: [],
            priorDiscovery: [],
            coverage: { reviewed: [], partial: [] },
          },
          panels: flooded
            ? [
                {
                  id: 'chalk-ford',
                  name: 'Chalk Ford',
                  period: 'Dawn',
                  after: id,
                  source,
                  terrain: [
                    {
                      tone: 'water',
                      shape: [
                        [36, 20],
                        [100, 20],
                        [100, 72],
                        [36, 72],
                      ],
                    },
                  ],
                },
              ]
            : [],
          entries: flooded
            ? [
                {
                  id: 'tidal-surge',
                  kind: 'place',
                  name: 'Tidal surge',
                  aliases: [],
                  plot: { panel: 'chalk-ford', at: [60, 45] },
                  references: [{ text: 'The ford has flooded.', after: id, certainty: 'stated', source }],
                },
              ]
            : [],
        },
      })
      .catch(() => {});
  });
  await page.goto('/');
  const checkpoint = page.locator('#checkpoint'),
    search = page.locator('#search');
  await expect(search).toBeEnabled();
  await checkpoint.selectOption('chapter-5');
  await expect.poll(() => requests.length).toBe(2);
  await page.evaluate(async () => {
    const path = '/tests/fixtures/estuary/open.ts';
    await (await import(path)).open();
  });
  release();
  await expect(page.locator('#title')).toHaveText('Estuary');
  await expect(page.locator('#map canvas')).toHaveCount(1);
  await expect(search).toBeEnabled();
  await expect(checkpoint).toHaveValue('start');
  await expect(page.locator('#labels')).not.toContainText('Darujhistan');
  await search.fill('Tidal surge');
  await expect(page.locator('#entries')).not.toContainText('Tidal surge');
  await checkpoint.selectOption('chapter-2');
  await expect(search).toBeEnabled();
  await search.fill('Tidal surge');
  await page.locator('#entries button').first().click();
  await expect(page.locator('#details')).toContainText('The ford has flooded');
  await expect(page.locator('[data-map-marker="tidal-surge"]')).toHaveCount(1);
  await checkpoint.selectOption('chapter-1');
  await expect(search).toBeEnabled();
  late = true;
  await checkpoint.selectOption('chapter-2');
  await expect.poll(() => requests.filter((r) => r.includes('/tides/chapter-2')).length).toBe(2);
  await checkpoint.selectOption('start');
  await expect(search).toBeEnabled();
  finish();
  await search.fill('Tidal surge');
  await expect(page.locator('#entries')).not.toContainText('Tidal surge');
  await expect(page.locator('#details')).not.toContainText('The ford has flooded');
  await expect(page.locator('[data-map-marker="tidal-surge"]')).toHaveCount(0);
  expect(requests.slice(2).every((r) => r.startsWith('/checkpoints/estuary/'))).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('fiction-atlas:malazan:checkpoint'))).toBe(
    'chapter-5',
  );
  expect(await page.evaluate(() => localStorage.getItem('fiction-atlas:estuary:checkpoint:tides'))).toBe(
    'start',
  );
  expect(errors).toEqual([]);
});

test('a successful response containing an invalid landscape can be retried', async ({ page }) => {
  let requests = 0;
  await page.route('**/landscapes.json', async (route) => {
    requests++;
    if (requests === 1) await route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
    else await route.continue();
  });
  await page.goto('/');
  await expect(page.locator('#retry')).toBeVisible();
  await page.locator('#retry').click();
  await expect(page.locator('#search')).toBeEnabled();
  expect(requests).toBe(2);
});
