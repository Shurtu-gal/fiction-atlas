import { test, expect } from '@playwright/test';
import { profile } from '../series/malazan/scene/profile.ts';
import { geography } from '../series/malazan/geography.ts';

for (const width of [1280, 680])
  test('all physical city plans open on the same canvas at ' + width, async ({ page }) => {
    test.setTimeout(105000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (/Shader Error|WebGLProgram|GL_INVALID|VALIDATE_STATUS/.test(m.text())) errors.push(m.text());
    });
    await page.setViewportSize({ width, height: 870 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const map = page.locator('#map');
    const canvas = await page.locator('#map canvas').first().elementHandle();
    for (const id of profile.cityPlans!) {
      const place = geography.find((p) => p.id === id);
      if (!place) continue;
      await page.locator('#plans').click();
      await page.locator('#entries').getByText(place.name, { exact: true }).click();
      await expect(map).toHaveAttribute('data-view', 'terrain');
      await expect(map).toHaveAttribute('data-panel', id);
      await expect
        .poll(async () => Number(await map.getAttribute('data-city-vertices')), { message: id })
        .toBeGreaterThan(3000);
      if (process.env.ATLAS_CAPTURE_PLATES) {
        await page.waitForTimeout(300);
        await page.screenshot({ path: '.review/goal3/catalogue/' + width + '-' + id + '.png' });
      }
      expect(await canvas?.evaluate((el) => el.isConnected)).toBeTruthy();
      await page.locator('#overview').click();
      await expect(map).toHaveAttribute('data-view', 'world');
      expect(errors).toEqual([]);
    }
  });
