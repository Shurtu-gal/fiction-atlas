import { test, expect } from '@playwright/test';

for (const width of [1440, 680])
  test(
    'terrain names follow the map at ' + width + 'px and never persist after a rewind',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 870 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      const search = page.locator('#search');
      const find = async (name: string) => {
        await search.fill(name);
        await page.locator('#entries').getByText(name, { exact: true }).first().click({ timeout: 3500 });
      };
      await find('High Gallows Hill');
      await expect(page.locator('#map')).toHaveAttribute('data-panel', 'darujhistan');
      await expect(page.locator('#details')).toContainText('Opening map 2');
      await expect(page.locator('[data-chart-name="high-gallows-hill"] textPath')).toBeVisible();
      await expect(page.locator('#map-title')).toHaveText('High Gallows Hill', { timeout: 1600 });
      await expect(page.locator('#map')).not.toContainText('Majesty Hill');
      await page.locator('#overview').click();
      await expect(page.locator('#map-title')).toHaveText('World overview');
      await find('Maiten River');
      await expect(page.locator('[data-chart-name="maiten-river"] textPath')).toBeVisible();
      await page.locator('#overview').click();
      await find('Great Fenn Range');
      await expect(page.locator('#map')).toHaveAttribute('data-view', 'terrain');
      await expect(page.locator('textPath').filter({ hasText: 'Great Fenn Range' })).toBeVisible();
      await expect
        .poll(() =>
          page.evaluate(() => {
            const card = document.querySelector('#details')!.getBoundingClientRect();
            return [...document.querySelectorAll('.map-anchor,.map-label,textPath')]
              .filter((el) => {
                const box = el.getBoundingClientRect();
                return (
                  box.width &&
                  box.height &&
                  box.left < card.right &&
                  box.right > card.left &&
                  box.top < card.bottom &&
                  box.bottom > card.top
                );
              })
              .map((el) => el.textContent);
          }),
        )
        .toEqual([]);
      await page.getByRole('button', { name: 'Close source card' }).click();
      await expect(page.locator('#map-title')).toHaveText('Great Fenn Range');
      await page.locator('#volume').selectOption('deadhouse-gates');
      await expect(page.locator('#details')).toBeEmpty();
      await expect(page.locator('#map')).toHaveAttribute('data-view', 'world');
      await expect(page.locator('#map canvas')).toHaveCount(1);
      await expect(page.locator('#search')).toHaveValue('');
    },
  );

test('a printed name with no ground position stays on its own sheet', async ({ page }) => {
  await page.goto('/');
  const search = page.locator('#search');
  await search.fill('Morn');
  await page.locator('#entries').getByText('Morn', { exact: true }).click();
  await expect(page.locator('#details')).toContainText('position on the 3D map is unresolved');
  await expect(page.locator('#details')).toContainText('Gardens of the Moon · Opening map 1');
  await expect(page.locator('#map')).toHaveAttribute('data-view', 'world');
  await expect(page.locator('#map')).not.toContainText('Morn');
  await page.locator('#volume').selectOption('deadhouse-gates');
  await search.fill('Morn');
  await expect(page.locator('#entries')).not.toContainText('Morn');
  await expect(page.locator('#details')).toBeEmpty();
});

test('homonyms open the selected book’s reference first and aliases use its plate', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const search = page.locator('#search');
  await search.fill('Meningalle Ocean');
  await page.locator('#entries').getByText('Meningalle Ocean', { exact: true }).click({ timeout: 2500 });
  await expect(page.locator('#map')).toHaveAttribute('data-panel', 'seekers-deep');
  await expect(page.locator('#details')).toContainText('Opening map 1');
  for (const [volume, term, region] of [
    [5, 'The Reach', 'Northern Lether'],
    [6, 'Ice Fields', 'Quon Tali'],
    [4, 'Tundra', 'Northwestern Genabackis'],
  ] as const) {
    await page.locator('#volume').selectOption({ index: volume - 1 });
    await search.fill(term);
    const match = page.locator('#entries button').first();
    await expect(match).toContainText(region);
    await match.click();
    await expect(page.locator('#details')).toContainText(region);
    if (term === 'The Reach') {
      await expect(page.locator('#map-title')).toHaveText(term);
      await expect(page.locator('#details')).toContainText('Approximate placement');
      await page.locator('#overview').click();
    } else {
      await expect(page.locator('#map')).toHaveAttribute('data-view', 'world');
      await expect(page.locator('#details')).toContainText(/unresolved|exact location|position/i);
    }
  }
  await search.fill('Cawn Sea');
  await page.locator('#entries').getByText('Cawn Sea', { exact: true }).click();
  await expect(page.locator('#map')).toHaveAttribute('data-panel', 'bay-of-nap');
  await expect(page.locator('#details')).toContainText('Nap Sea');
});

for (const width of [1250, 680])
  test(
    'campaign basins, towns and an overland track navigate to real terrain at ' + width + 'px',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 850 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      const search = page.locator('#search');
      for (const name of [
        'Lead Sea',
        'Lead',
        'Greenwater Lake',
        'Pilgrim Lake',
        'Lake Blued',
        'Rhivi Trail',
      ]) {
        await search.fill(name);
        await page.locator('#entries').getByText(name, { exact: true }).first().click();
        await expect(page.locator('#map')).toHaveAttribute('data-view', 'terrain');
        await expect(page.locator('.atlas-type .chosen textPath')).toBeVisible();
        await expect(page.locator('.atlas-type .chosen textPath')).toHaveText(name);
        await expect(page.locator('#details')).toContainText('Gardens of the Moon · Opening map 1');
        if (name === 'Lead') await expect(page.locator('.atlas-type .chosen circle')).toBeVisible();
        if (name === 'Lake Blued')
          await expect(
            page.locator('[data-geographic="lake"]').filter({ hasText: 'Owndos Sea' }),
          ).not.toBeVisible();
      }
      await page.locator('#volume').selectOption('deadhouse-gates');
      await expect(page.locator('#details')).toBeEmpty();
      await expect(page.locator('.atlas-type .chosen')).toHaveCount(0);
    },
  );
