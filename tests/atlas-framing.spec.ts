import { expect, test } from '@playwright/test';

test('the chart road waits for Winterfell to recede on return', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?world=asoiaf');
  const map = page.locator('#map');
  for (const view of ['region', 'terrain']) {
    await page.fill('#search', 'Winterfell');
    await page.locator('#entries').getByText('Winterfell', { exact: true }).first().click();
    await expect(map).toHaveAttribute('data-view', view);
  }
  await expect(page.locator('[data-standing-road]')).not.toHaveCount(0);
  // data-view changes when the target is selected. Distance and road
  // visibility are committed on the next draw, which may still be queued.
  await expect.poll(async () => Number(await map.getAttribute('data-distance'))).toBeLessThan(30);
  await expect(map.locator('[data-standing-road]:visible')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const result = await map.evaluate(async (element) => {
    const distance = () => Number(element.getAttribute('data-distance'));
    const start = distance();
    const exposed: number[] = [];
    let restored = false,
      near = 0;
    document.getElementById('overview')!.click();
    const until = performance.now() + 1100;
    while (performance.now() < until) {
      await new Promise(requestAnimationFrame);
      const visible = Array.from(element.querySelectorAll<SVGElement>('[data-standing-road]')).some(
        (line) => line.style.display !== 'none',
      );
      if (distance() < start * 1.15) {
        near++;
        if (visible) exposed.push(distance());
      }
      if (distance() > start * 2 && visible) restored = true;
    }
    return { start, near, exposed, restored };
  });
  expect(result.near).toBeGreaterThan(0);
  expect(result.exposed, 'Road visible near starting distance ' + result.start).toEqual([]);
  expect(result.restored).toBe(true);
});

for (const width of [1280, 680])
  test('search shows the surrounding country before an approach · ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [world, place] of [
      ['middle-earth', 'Stock'],
      ['asoiaf', 'Riverrun'],
      ['inheritance', 'Carvahall'],
    ]) {
      await page.goto('/?world=' + world);
      const map = page.locator('#map'),
        search = page.locator('#search');
      await expect(search).toBeEnabled();
      await page.locator('#checkpoint').selectOption({ index: 1 });
      await expect(search).toBeEnabled();
      const distance = async () => Number(await map.getAttribute('data-distance'));
      await expect.poll(distance).toBeGreaterThan(500);
      const overview = await distance();
      const select = async () => {
        await search.fill(place);
        await page.locator('#entries').getByText(place, { exact: true }).first().click();
      };
      await select();
      await expect(map).toHaveAttribute('data-view', 'region');
      await expect.poll(distance).toBeLessThan(overview * 0.75);
      const region = await distance();
      // At a 36-degree field of view the short axis must span the country
      // around the local sheet, even in a narrow reading window.
      expect(region * 2 * Math.tan(Math.PI / 10) * Math.min(1, width / 850), world).toBeGreaterThan(78);
      if (place === 'Stock')
        await expect(page.locator('[data-standing-road="shire-causeway"]')).toBeVisible();
      await select();
      await expect(map).toHaveAttribute('data-view', 'terrain');
      await expect.poll(distance).toBeLessThan(region * 0.4);
      await page.locator('#overview').click();
      await expect(map).toHaveAttribute('data-view', 'world');
      await expect.poll(distance).toBeCloseTo(overview, 2);
    }
  });

for (const width of [1280, 680])
  test('the live camera travels through all three scales and back · ' + width, async ({ page }) => {
    test.setTimeout(65_000);
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    for (const [world, place, id, section] of [
      ['inheritance', 'Carvahall', 'carvahall', 'palancar-valley'],
      ['middle-earth', 'Rivendell', 'rivendell', 'book-2-chapter-1'],
      ['asoiaf', 'The Eyrie', 'the-eyrie', 'chapter-34'],
    ]) {
      await page.goto('/?world=' + world);
      const map = page.locator('#map'),
        search = page.locator('#search');
      await expect(search).toBeEnabled();
      await page.locator('#checkpoint').selectOption(section);
      await expect(search).toBeEnabled();
      await expect(map).toHaveAttribute('data-view', 'world');
      const initial = Number(await map.getAttribute('data-distance'));
      // Observe actual frames from the viewport, including the first frame
      // after the click. Reduced motion is covered by the adjacent test.
      const flight = async (returning: boolean) => {
        const target = returning
          ? page.locator('#overview')
          : page.locator('#entries').getByText(place, { exact: true }).first();
        if (!returning) await search.fill(place);
        await expect(target).toBeVisible();
        const before = Number(await map.getAttribute('data-distance'));
        await target.click();
        const frames = await map.evaluate(async (element) => {
          const start = performance.now();
          const samples: { d: number; angle: number; bearing: number; panel?: string }[] = [];
          while (performance.now() - start < 1100) {
            await new Promise(requestAnimationFrame);
            const { distance, pitch, yaw, panel } = (element as HTMLElement).dataset;
            samples.push({ d: Number(distance), angle: Number(pitch), bearing: Number(yaw), panel });
          }
          return samples;
        });
        expect(new Set(frames.map((f) => f.d)).size, world).toBeGreaterThan(2);
        let previous = before;
        for (const frame of frames) {
          expect(returning ? frame.d >= previous : frame.d <= previous, world + ' distance').toBeTruthy();
          expect(Math.abs(frame.bearing), world).toBeLessThan(0.1);
          if (!returning) expect(frame.panel, world).toBe(id);
          previous = frame.d;
        }
        return frames.at(-1)!;
      };
      const district = await flight(false);
      await expect(map).toHaveAttribute('data-view', 'region');
      const street = await flight(false);
      await expect(map).toHaveAttribute('data-view', 'terrain');
      expect(street.angle, world).toBeGreaterThan(district.angle);
      expect(street.d).toBeLessThan(district.d);
      const back = await flight(true);
      await expect(map).toHaveAttribute('data-view', 'world');
      expect(back.d, world).toBeCloseTo(initial, 2);
      expect(back.angle, world).toBeCloseTo(0, 1);
    }
  });
