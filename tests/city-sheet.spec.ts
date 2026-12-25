import { test, expect } from '@playwright/test';

for (const width of [1440, 680])
  test('city sheet locates both banks, markets and canals at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 870 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const requests: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/checkpoints/')) requests.push(new URL(request.url()).pathname);
    });
    await page.goto('/');
    await page.locator('#volume').selectOption({ index: 4 });
    const search = page.locator('#search');
    for (const name of [
      'South Tiers District',
      'Creeper Canal',
      'Up Markets',
      'Down Markets',
      'Settle Lake',
      'Quarry Road',
      'Shipyards',
    ]) {
      await search.fill(name);
      await page.locator('#entries').getByText(name, { exact: true }).first().click({ timeout: 2700 });
      await expect(page.locator('#map')).toHaveAttribute('data-panel', 'letheras', { timeout: 1500 });
      await expect(page.locator('#map-title')).toHaveText(name);
      await expect(page.locator('#details')).toContainText('Midnight Tides · Opening map 2');
      await expect(page.locator('.atlas-type .chosen textPath')).toBeVisible();
      await expect(page.locator('.atlas-type .chosen textPath')).toHaveText(name);
      await expect(page.locator('[data-map-marker]')).toHaveCount(0);
      await page.locator('#overview').click();
    }
    await expect(page.locator('#checkpoint')).toHaveValue('start');
    expect(requests.filter((path) => !path.endsWith('/start.json'))).toEqual([]);
  });

test('printed abbreviations and small physical labels have a searchable reading', async ({ page }) => {
  await page.goto('/');
  const search = page.locator('#search');
  for (const [volume, terms] of [
    [1, ['L. Blued', 'Vision Mts', 'Rhivi Trail', 'R. Catlin']],
    [2, ['Ehrlitan Sea', 'Ca’mon']],
    [3, ['W. Caravan Rd.', 'S. Caravan Rd.', 'Fort Rd.', 'E. Inside Tower']],
    [
      4,
      [
        'N. Stick-in-Hole',
        'S. Stick-in-Hole',
        'Greydog Lake',
        'Greydog Wood',
        'Groves',
        'Steppes',
        'Old West Coast Road',
      ],
    ],
    [5, ['Lookout Mtns.']],
    [6, ['Riverwalk N', 'Riverwalk S', 'Ridge Wall', 'Tiller', 'Autumn']],
  ] as const) {
    await page.locator('#volume').selectOption({ index: volume - 1 });
    for (const term of terms) {
      await search.fill(term);
      await expect(page.locator('#entries button').first(), term).toBeVisible({ timeout: 1500 });
    }
  }
});
