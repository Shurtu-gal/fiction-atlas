import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const map = (page: Page) => page.locator('#map');
const picker = (page: Page) => page.locator('#checkpoint');
const overview = (page: Page) => page.getByRole('button', { name: 'Return to overview' });

async function find(page: Page, name: string) {
  await page.getByRole('searchbox', { name: 'Search the atlas' }).fill(name);
  await page
    .locator('#entries')
    .getByRole('button', { name: new RegExp(name, 'i') })
    .first()
    .click();
}

test('starts on the illustrated world and loads only the selected checkpoint', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/checkpoints/')) requested.push(new URL(request.url()).pathname);
  });
  await page.goto('/');
  await expect(map(page).locator('canvas')).toBeVisible();
  await expect(map(page)).toHaveAttribute('data-view', 'world');
  await expect(picker(page).locator('option')).toHaveCount(27);
  await expect(page.locator('#volume option')).toHaveCount(10);
  await expect(picker(page)).toHaveValue('start');
  await expect(picker(page).locator('option:checked')).toHaveText('Not started');
  await expect(picker(page).locator('option[value="chapter-14"]')).toHaveText('Chapter 14');
  await expect(map(page).locator('[data-map-panel="seven-cities"]')).toBeVisible();
  expect(await map(page).locator('[data-geographic="city"]').count()).toBeGreaterThanOrEqual(55);
  for (const id of ['lake-fort', 'lorest', 'falair', 'karakarang', 'gedry', 'drene']) {
    await expect(map(page).locator('[data-map-panel="' + id + '"][data-geographic="city"]')).toHaveCount(1);
  }
  await expect(map(page).locator('[data-map-marker], .active-story')).toHaveCount(0);
  await expect.poll(() => requested).toEqual(['/checkpoints/malazan/start.json']);

  await picker(page).selectOption('prologue');
  await expect(page.getByRole('searchbox')).toBeEnabled();
  await expect(map(page)).toHaveAttribute('data-view', 'world');
  await expect
    .poll(() => requested)
    .toEqual(['/checkpoints/malazan/start.json', '/checkpoints/malazan/prologue.json']);
  await page.reload();
  await expect(picker(page)).toHaveValue('prologue');
});

test('takes a Chapter 1 route into terrain and returns to the same overview', async ({ page }) => {
  await page.goto('/');
  await picker(page).selectOption('chapter-1');
  const region = map(page).locator('[data-map-panel="itko-kan"]');
  await expect(region).toBeVisible();
  await expect(map(page)).toHaveAttribute('data-view', 'world');
  const original = await region.boundingBox();
  await region.click();
  await expect(map(page)).toHaveAttribute('data-view', 'region');
  await find(page, 'Old Kan Road');
  await expect(map(page)).toHaveAttribute('data-view', /terrain|inset/);
  await expect.poll(async () => Number(await map(page).getAttribute('data-pitch'))).toBeGreaterThan(20);
  await expect(map(page).getByRole('button', { name: 'Open Old Kan Road on the map' })).toBeVisible();
  const card = page.getByRole('region', { name: 'Source card' });
  await expect(card).toContainText('Chapter 1');
  await expect(card).toContainText('Approximate');
  await overview(page).click();
  await expect(map(page)).toHaveAttribute('data-view', 'world');
  await expect
    .poll(async () => {
      const restored = await region.boundingBox();
      return !original || !restored ? Infinity : Math.hypot(restored.x - original.x, restored.y - original.y);
    })
    .toBeLessThan(5);
  await expect(map(page).locator('canvas')).toHaveCount(1);
});

test('the destination stays on screen throughout a long flight in either direction', async ({ page }) => {
  await page.setViewportSize({ width: 680, height: 870 });
  await page.goto('/');
  await picker(page).selectOption('chapter-5');
  const city = map(page).locator('[data-map-panel="darujhistan"]');
  await expect(city).toBeVisible();
  for (const control of [city, overview(page)]) {
    const samples = await control.evaluate(async (button) => {
      const place = document.querySelector<HTMLElement>('[data-map-panel="darujhistan"]')!;
      (button as HTMLElement).click();
      const start = performance.now();
      let frames = 0;
      let lost = 0;
      do {
        await new Promise(requestAnimationFrame);
        const rect = place.getBoundingClientRect();
        frames++;
        if (
          place.hidden ||
          rect.width === 0 ||
          rect.x < 0 ||
          rect.right > innerWidth ||
          rect.top < 0 ||
          rect.bottom > innerHeight
        )
          lost++;
      } while (performance.now() - start < 790);
      return { frames, lost };
    });
    expect(samples.frames).toBeGreaterThan(2);
    expect(samples.lost).toBe(0);
  }
});

test('keeps the city open while the story sightline and its landmarks remain chapter gated', async ({
  page,
}) => {
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const city = map(page).locator('[data-map-panel="darujhistan"]');
  await city.click();
  await expect(map(page)).toHaveAttribute('data-view', 'region');
  await city.click();
  await expect(map(page)).toHaveAttribute('data-view', 'terrain');
  await expect(map(page).locator('[data-map-marker="majesty-hill"]')).toHaveCount(0);
  await expect(map(page)).toHaveAttribute('data-relief', 'authored');
  await expect(map(page)).not.toHaveAttribute('data-sightline');
  await expect(page.locator('#sightline')).toBeHidden();
  await picker(page).selectOption('chapter-5');
  await find(page, 'Majesty Hill');
  await expect(map(page)).toHaveAttribute('data-view', 'terrain');
  await expect(map(page)).toHaveAttribute('data-relief', 'authored');
  await expect(map(page)).toHaveAttribute('data-sightline', 'darujhistan');
  await expect(map(page)).not.toHaveAttribute('data-sightline-active');
  await expect(page.locator('#map-note')).not.toContainText('Looking uphill');
  await page.locator('#sightline').click();
  await expect(map(page)).toHaveAttribute('data-sightline-active', 'darujhistan');
  await expect(page.locator('#map-note')).toContainText(
    'Looking uphill from Darujhistan wharf toward Majesty Hill',
  );
  await expect(page.locator('#reading-note')).toContainText('Chapter 5 · Scene 2 · ¶ 41');
  await expect(map(page).locator('[data-map-marker="majesty-hill"]')).toBeVisible();
});

test('rewinding during a descent clears later terrain, labels, and source cards', async ({ page }) => {
  const checkpointRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/checkpoints/')) checkpointRequests.push(new URL(request.url()).pathname);
  });
  let release!: () => void;
  let observed!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  const requestSeen = new Promise<void>((resolve) => {
    observed = resolve;
  });
  await page.route('**/checkpoints/malazan/prologue.json', async (route) => {
    observed();
    await waiting;
    await route.continue();
  });
  await page.goto('/');
  await picker(page).selectOption('chapter-5');
  await find(page, 'Majesty Hill');
  await expect(map(page)).toHaveAttribute('data-relief', 'authored');
  await expect
    .poll(async () => Number(await map(page).getAttribute('data-pitch')), {
      intervals: [16, 24, 32],
    })
    .toBeGreaterThan(1);
  await picker(page).selectOption('prologue');
  await requestSeen;
  await expect(map(page).locator('canvas')).toBeVisible();
  await expect(map(page)).toHaveAttribute('data-view', 'world');
  await expect(map(page)).not.toHaveAttribute('data-relief', 'authored');
  await expect(page.locator('footer')).not.toContainText('Majesty Hill');
  await expect(
    map(page).locator('[data-map-panel="darujhistan"], [data-map-marker="majesty-hill"]'),
  ).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Source card' })).toBeHidden();
  // Let the cancelled descent's original end time pass while the rewind is pending.
  await page.waitForTimeout(850);
  await expect(map(page)).toHaveAttribute('data-pitch', '0.0');
  await expect(map(page).locator('[data-map-marker]')).toHaveCount(0);
  release();
  await expect(page.getByRole('searchbox')).toBeEnabled();
  await page.getByRole('searchbox').fill('Majesty Hill');
  await expect(page.getByText('No matches at this checkpoint.')).toBeVisible();
  expect(checkpointRequests).toEqual([
    '/checkpoints/malazan/start.json',
    '/checkpoints/malazan/chapter-5.json',
    '/checkpoints/malazan/prologue.json',
  ]);
});

test('ignores a delayed Chapter 5 response after returning to the prologue', async ({ page }) => {
  let requestSeen!: () => void;
  let release!: () => void;
  const lateRequest = new Promise<void>((resolve) => {
    requestSeen = resolve;
  });
  const releaseRequest = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/checkpoints/malazan/chapter-5.json', async (route) => {
    const response = await route.fetch();
    requestSeen();
    await releaseRequest;
    await route.fulfill({ response }).catch(() => {});
  });
  await page.goto('/');
  await picker(page).selectOption('chapter-5');
  await lateRequest;
  await picker(page).selectOption('prologue');
  release();
  await expect(page.getByRole('searchbox')).toBeEnabled();
  await expect(map(page)).toHaveAttribute('data-view', 'world');
  await expect(map(page).locator('[data-map-panel="darujhistan"]')).toHaveCount(1);
  await expect(map(page).locator('[data-map-marker="majesty-hill"]')).toHaveCount(0);
  await expect(map(page)).not.toHaveAttribute('data-sightline');
});

test('rejects later terrain sent under an earlier checkpoint and keeps the world available', async ({
  page,
}) => {
  const earlier = await (await page.request.get('/checkpoints/malazan/prologue.json')).json();
  const panel = earlier.panels[0];
  await page.route(
    '**/checkpoints/malazan/prologue.json',
    (route) =>
      route.fulfill({
        json: {
          ...earlier,
          panels: [
            {
              ...panel,
              terrain: [
                ...panel.terrain,
                {
                  tone: 'building',
                  shape: [
                    [0, 0],
                    [1, 0],
                    [1, 1],
                  ],
                  after: 'chapter-5',
                  source: { section: 'Chapter 5', scene: 1, paragraph: 40 },
                },
              ],
            },
          ],
        },
      }),
    { times: 1 },
  );
  await page.goto('/');
  await picker(page).selectOption('prologue');
  await expect(page.getByRole('alert')).toContainText('Couldn’t load this checkpoint.');
  await expect(map(page).locator('canvas')).toBeVisible();
  await expect(map(page).locator('[data-map-panel], [data-map-marker]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('searchbox')).toBeEnabled();
  await expect(map(page)).toHaveAttribute('data-view', 'world');
});

test('supports split-window reading and reduced-motion navigation', async ({ page }) => {
  await page.setViewportSize({ width: 680, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await picker(page).selectOption('chapter-5');
  await map(page).locator('[data-map-panel="darujhistan"]').click();
  await expect(map(page)).toHaveAttribute('data-view', 'region');
  const blocked = await page.evaluate(() => {
    const controls = Array.from(
      document.querySelectorAll('.book-heading, .reading-control, .search-bar'),
    ).map((element) => element.getBoundingClientRect());
    const pins = Array.from(document.querySelectorAll<HTMLElement>('[data-map-panel]:not([hidden])'));
    return pins
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return controls.some(
          (other) =>
            rect.x < other.right && rect.right > other.x && rect.y < other.bottom && rect.bottom > other.y,
        );
      })
      .map((element) => element.dataset.mapPanel);
  });
  expect(blocked).toEqual([]);
  await find(page, 'Majesty Hill');
  await expect(map(page)).toHaveAttribute('data-view', 'terrain');
  await expect(picker(page)).toBeVisible();
  await expect(overview(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(680);
  await overview(page).click();
  await expect(map(page)).toHaveAttribute('data-view', 'world');
});

test('wheel and keyboard can descend and return on the same canvas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await picker(page).selectOption('chapter-1');
  await map(page).locator('[data-map-panel="itko-kan"]').click();
  await expect(map(page)).toHaveAttribute('data-view', 'region');
  const canvas = await map(page).locator('canvas').elementHandle();
  const bounds = await map(page).boundingBox();
  if (!bounds || !canvas) throw new Error('Map canvas is unavailable');
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.wheel(0, -250);
  await expect(map(page)).toHaveAttribute('data-view', 'terrain');
  const tilt = Number(await map(page).getAttribute('data-pitch'));
  await map(page).press('+');
  await expect.poll(async () => Number(await map(page).getAttribute('data-pitch'))).toBeGreaterThan(tilt);
  await map(page).press('Home');
  await expect(map(page)).toHaveAttribute('data-view', 'world');
  expect(await canvas.evaluate((element) => element === document.querySelector('#map canvas'))).toBe(true);
});

test('an army and its camp rewind while the walled city remains available', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await picker(page).selectOption('chapter-2');
  await find(page, '6th Army');
  const city = map(page).locator('[data-map-panel="pale"]');
  const story = map(page).locator('[data-map-marker="sixth-army"],[data-map-marker="pale-camp"]');
  await expect(story).toHaveCount(2);
  await expect(page.getByRole('region', { name: 'Source card' })).toContainText('6th Army');
  await picker(page).selectOption('chapter-1');
  await expect(city).toBeVisible();
  await expect(story).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Source card' })).toBeHidden();
  await page.getByRole('searchbox').fill('6th Army');
  await expect(page.getByText('No matches at this checkpoint.')).toBeVisible();
  await page.getByRole('searchbox').press('Escape');
  await city.click();
  await city.click();
  await expect(map(page)).toHaveAttribute('data-view', 'terrain');
  await expect(story).toHaveCount(0);
  expect(Number(await map(page).getAttribute('data-city-vertices'))).toBeGreaterThan(100);
});

test('one permanent landscape is shared by seven independently fetched story layers', async ({ page }) => {
  const expected = ['start', 'prologue', 'chapter-1', 'chapter-2', 'chapter-3', 'chapter-4', 'chapter-5'];
  const requests: string[] = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  await page.route('**/checkpoints/malazan/*.json', (route) => route.continue());
  const select = async (checkpoint: string, initial: boolean) => {
    const arrived = page.waitForResponse('**/checkpoints/malazan/' + checkpoint + '.json');
    if (initial) await page.goto('/');
    else await picker(page).selectOption(checkpoint);
    const payload = await (await arrived).json();
    await expect(page.getByRole('searchbox')).toBeEnabled();
    return payload;
  };
  for (const [index, checkpoint] of expected.entries()) {
    const payload = await select(checkpoint, checkpoint === 'start');
    expect(payload.panels.some((panel: { sightline?: unknown }) => panel.sightline)).toBe(
      checkpoint === 'chapter-5',
    );
    for (const panel of payload.panels) {
      expect(panel.relief).toBeUndefined();
      for (const shape of panel.terrain)
        expect(expected.slice(0, index + 1)).toContain(shape.after ?? panel.after);
    }
  }
  expect(requests.filter((path) => path === '/landscapes.json')).toHaveLength(1);
  expect(requests.filter((path) => path.startsWith('/checkpoints/'))).toEqual(
    expected.map((checkpoint) => '/checkpoints/malazan/' + checkpoint + '.json'),
  );
  expect(requests.filter((path) => /\.(blend|glb|gltf)$|details-[15]|relief-[15]/.test(path))).toEqual([]);
});
