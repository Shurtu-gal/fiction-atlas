import { test, expect, type Page } from '@playwright/test';

async function visit(page: Page, name: string) {
  await page.locator('#search').fill(name);
  await page.locator('#entries').getByText(name, { exact: true }).first().click();
}

// Sample the actual composited view, including the depth test, to catch
// missing fragment output even when the DOM and mesh attributes are right.
async function sample(page: Page) {
  const bytes = await page.locator('#map canvas').screenshot({ scale: 'css' });
  return page.evaluate(async (encoded) => {
    const png = await createImageBitmap(new Blob([Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))]));
    const ctx = new OffscreenCanvas(png.width, png.height).getContext('2d')!;
    ctx.drawImage(png, 0, 0);
    const pixels = ctx.getImageData(
      Math.floor(0.12 * png.width),
      Math.floor(0.18 * png.height),
      Math.floor(0.76 * png.width),
      Math.floor(0.64 * png.height),
    ).data;
    let water = 0,
      land = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
      if (b - r > 24 && g - r > 22 && g > 55) water++;
      if ((r - b > 24 || g - b > 26) && g > 54) land++;
    }
    return { water: (water * 4) / pixels.length, land: (land * 4) / pixels.length };
  }, bytes.toString('base64'));
}

for (const width of [680, 1440])
  test('wet basin, dry land and a clean return at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 680 ? 870 : 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const faults: string[] = [];
    page.on('console', (m) => {
      if (/WebGLProgram|Shader Error|GL_INVALID/i.test(m.text())) faults.push(m.text());
    });
    await page.goto('/');
    await expect(page.locator('#search')).toBeEnabled();
    const start = await sample(page);
    const distance = await page.locator('#map').getAttribute('data-distance');
    await page.screenshot({ path: '.review/goal2/zoom-' + width + '-before.png' });
    await visit(page, 'Lake Azur');
    await expect(page.locator('#map')).toHaveAttribute('data-lake-detail', 'darujhistan');
    const lake = await sample(page);
    expect(lake.water).toBeGreaterThan(0.23);
    expect(lake.land).toBeGreaterThan(0.06);
    await visit(page, 'Greenwater Lake');
    const greenwater = await sample(page);
    expect(greenwater.land).toBeGreaterThan(0.35);
    expect(greenwater.water).toBeGreaterThan(0.004);
    await page.locator('#overview').click();
    await expect(page.locator('#map')).toHaveAttribute('data-view', 'world');
    await expect(page.locator('#map')).toHaveAttribute('data-distance', distance!);
    await page.screenshot({ path: '.review/goal2/zoom-' + width + '-after.png' });
    expect((await sample(page)).water).toBeCloseTo(start.water, 2);
    expect(faults).toEqual([]);
  });
