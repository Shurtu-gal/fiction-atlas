import { expect, test } from '@playwright/test';

for (const width of [1280, 680])
  test(
    'a confirmed airborne landmark clears on rewind, report and world change · ' + width,
    async ({ page }) => {
      test.setTimeout(48000);
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (e) => {
        if (e.type() === 'error' && /GL_INVALID|THREE|Shader Error/i.test(e.text())) errors.push(e.text());
      });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      const input = page.locator('#search'),
        map = page.locator('#map'),
        picker = page.locator('#checkpoint');
      const check = async (chapter: number, observed: boolean) => {
        await picker.selectOption('chapter-' + chapter);
        await expect(input).toBeEnabled();
        if (observed) await expect(map).toHaveAttribute('data-landmark', 'moons-spawn');
        else await expect(map).not.toHaveAttribute('data-landmark');
      };
      await expect(input).toBeEnabled();
      await check(1, false);
      await check(2, true);
      await input.fill('Pale');
      await page.locator('#entries').getByText('Pale', { exact: true }).first().click();
      await expect(map).toHaveAttribute('data-view', 'region');
      await page.mouse.move(width / 2, 414);
      await page.mouse.wheel(0, -220);
      await expect(map).toHaveAttribute('data-view', 'terrain');
      await page.mouse.wheel(0, -220);
      await expect.poll(async () => Number(await map.getAttribute('data-pitch'))).toBeGreaterThan(45);
      await expect(map).toHaveAttribute('data-landmark', 'moons-spawn');
      // In a split window, pan from the town towards the sighting to frame both.
      if (width === 680) {
        await page.mouse.move(475, 438);
        await page.mouse.down();
        await page.mouse.move(350, 438, { steps: 10 });
        await page.mouse.up();
        await expect(map).toHaveAttribute('data-landmark', 'moons-spawn');
      }
      if (process.env.ATLAS_MAP_REVIEW)
        await page.screenshot({ path: '.review/maps-2/pale-' + width + '.png' });
      await check(1, false);
      await check(2, true);
      await check(3, false);
      await check(23, true);
      await page.locator('#library').selectOption('inheritance');
      await expect(page.locator('#volume')).toHaveValue('eragon');
      await expect(input).toBeEnabled();
      await expect(map).not.toHaveAttribute('data-landmark');
      await expect(map.locator('canvas')).toHaveCount(1);
      expect(errors).toEqual([]);
    },
  );
