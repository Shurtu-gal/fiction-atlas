import { expect, test } from '@playwright/test';

for (const [name, id, width] of [
  ['Malaz City', 'malaz-city', 680],
  ['Letheras', 'letheras', 1260],
  ['Mott', 'mott', 860],
] as const) {
  test('a fresh descent into ' + name + ' displays the shared materials', async ({ page }) => {
    test.setTimeout(50_000);
    const requests: string[] = [],
      errors: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('.jpg')) requests.push(request.url());
    });
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (m) => {
      if (/Shader Error|WebGLProgram|GL_INVALID|VALIDATE_STATUS/.test(m.text())) errors.push(m.text());
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 830 });
    await page.goto('/');
    const plans = page.locator('#plans'),
      map = page.locator('#map'),
      search = page.locator('#search');
    await expect(plans).toBeVisible();
    expect(requests).toHaveLength(0);
    if (id === 'mott') await search.fill(name);
    else await plans.click();
    const row = page.locator('#entries').getByText(name, { exact: true }).first();
    await row.click();
    if (id === 'mott') {
      await search.fill(name);
      await row.click();
    }
    await expect(map).toHaveAttribute('data-view', 'terrain');
    await expect(map).toHaveAttribute('data-panel', id);
    await expect(plans).toBeHidden();
    await expect(map.locator('.active-story')).toHaveCount(0);
    for (const image of [
      'rough_plaster_broken',
      'medieval_blocks_02',
      'clay_roof_tiles_02',
      'cobblestone_color',
    ]) {
      for (const suffix of ['_diff', '_nor_gl'])
        await expect.poll(() => requests.some((url) => url.includes(image + suffix))).toBeTruthy();
    }
    await page.locator('#overview').click();
    await expect(plans).toBeVisible();
    expect(errors).toEqual([]);
  });
}
