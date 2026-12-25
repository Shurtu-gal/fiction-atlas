import { test, expect } from '@playwright/test';

test('a region prepares terrain shaders without downloading detail or exposing it after a switch', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const compile = WebGL2RenderingContext.prototype.shaderSource;
    WebGL2RenderingContext.prototype.shaderSource = function (shader, source) {
      if (source.includes('groundPatternWeight')) document.documentElement.dataset.groundCompiled = 'true';
      return compile.call(this, shader, source);
    };
  });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let started = 0,
    settled = 0;
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/(aerial_grass_rock|forest_ground_04)_.*jpg$/, async (route) => {
    started++;
    const response = await route.fetch();
    await gate;
    await route.fulfill({ response }).catch(() => {});
    settled++;
  });
  await page.goto('/?world=inheritance');
  const map = page.locator('#map');
  await expect(page.locator('#search')).toBeEnabled();
  expect(started).toBe(0);
  const approach = async () => {
    await page.fill('#search', 'Kirtan');
    await page.locator('#entries').getByText('Kirtan', { exact: true }).first().click();
  };
  try {
    await approach();
    await expect(map).toHaveAttribute('data-view', 'region');
    const parallel = await page.evaluate(
      () =>
        !!document
          .querySelector<HTMLCanvasElement>('#map canvas')
          ?.getContext('webgl2')
          ?.getExtension('KHR_parallel_shader_compile'),
    );
    if (parallel) await expect(page.locator('html')).toHaveAttribute('data-ground-compiled', 'true');
    expect(started).toBe(0);
    await approach();
    await expect.poll(() => started).toBe(4);
    await page.selectOption('#library', 'middle-earth');
    await expect(page.locator('#search')).toBeEnabled();
  } finally {
    release();
  }
  await expect.poll(() => settled).toBe(4);
  await expect(page.locator('#library')).toHaveValue('middle-earth');
  await expect(map).toHaveAttribute('data-view', 'world');
  await expect(map.locator('canvas')).toHaveCount(1);
  await expect(page.locator('#labels')).not.toContainText('Kirtan');
  expect(errors).toEqual([]);
});

test('a chapter rewind closes late ground bitmaps and keeps the later bridge hidden', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.locator('#checkpoint').selectOption('chapter-5');
  // Resolve the actual decode after the patch has lost its final owner.
  // Aborting fetch alone cannot cancel an in-flight createImageBitmap.
  await page.evaluate(() => {
    const wait = new Promise<void>((resolve) =>
      window.addEventListener('resume-decode', () => resolve(), { once: true }),
    );
    const data = document.documentElement.dataset;
    const pending = new Set<ImageBitmap>();
    window.createImageBitmap = new Proxy(window.createImageBitmap, {
      async apply(decode, context, args) {
        const image: ImageBitmap = await Reflect.apply(decode, context, args);
        if (args[1]?.imageOrientation !== 'flipY') return image;
        pending.add(image);
        data.pending = String(pending.size);
        const close = image.close.bind(image);
        image.close = () => {
          close();
          pending.delete(image);
          data.pending = String(pending.size);
        };
        await wait;
        return image;
      },
    });
  });
  await page.fill('#search', 'Maiten River bridge');
  await page.locator('#entries').getByText('Maiten River bridge', { exact: true }).first().click();
  const marker = page.locator('[data-map-marker="maiten-bridge"]');
  await expect(marker).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-pending', '4');
  await page.selectOption('#checkpoint', 'start');
  await expect(marker).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('resume-decode')));
  await expect(page.locator('html')).toHaveAttribute('data-pending', '0');
  await expect(marker).toHaveCount(0);
  await expect(page.locator('#details')).toBeEmpty();
  expect(errors).toEqual([]);
});

test('neutral ground textures remain local and follow the close view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const maps = new Set<string>();
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (/(aerial_grass_rock|forest_ground_04)_.*jpg$/.test(url.pathname)) maps.add(url.pathname);
  });
  await page.goto('/');
  await expect(page.locator('#search')).toBeEnabled();
  expect(maps.size).toBe(0);
  await page.locator('#search').fill('Greenwater Lake');
  await page.locator('#entries').getByText('Greenwater Lake', { exact: true }).first().click();
  await expect.poll(() => maps.size).toBe(4);
  await page.locator('#overview').click();
  await expect(page.locator('#map')).toHaveAttribute('data-view', 'world');
  await page.locator('#checkpoint').selectOption('chapter-5');
  await page.locator('#search').fill('Maiten River bridge');
  await page.locator('#entries').getByText('Maiten River bridge', { exact: true }).first().click();
  await expect(page.locator('#map')).toHaveAttribute('data-lake-detail', 'darujhistan');
  await expect(page.locator('#map [data-map-marker="maiten-bridge"]')).toBeVisible();
  await page.locator('#checkpoint').selectOption('start');
  await expect(page.locator('[data-map-marker="maiten-bridge"]')).toHaveCount(0);
  await expect(page.locator('#map canvas')).toHaveCount(1);
  expect(maps.size).toBe(4);
});
