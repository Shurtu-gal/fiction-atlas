import { expect, test, type Page } from '@playwright/test';

async function find(page: Page, name: string) {
  await page.locator('#search').fill(name);
  return page
    .locator('#entries .index-entry')
    .filter({ has: page.getByText(name, { exact: true }) })
    .first();
}

test('a report names its source location without creating a pin and leaves on rewind', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const checkpoint = page.locator('#checkpoint');
  const card = page.locator('#details');
  await checkpoint.selectOption('prologue');
  const claw = await find(page, 'The Claw');
  await expect(claw).toContainText('Report only');
  await claw.click();
  await expect(card.locator('.evidence-label')).toHaveText('Reported · Mock’s Hold');
  await expect(card.locator('.last-seen')).toHaveCount(0);
  await expect(page.locator('[data-map-marker="claw"]')).toHaveCount(0);
  await checkpoint.selectOption('chapter-1');
  const host = await find(page, 'Onearm’s Host');
  await expect(host).toContainText('Mention only');
  await host.click();
  await expect(card).toContainText('Mention only');
  await checkpoint.selectOption('chapter-2');
  await expect(await find(page, 'Onearm’s Host')).toContainText('Report only');
  await checkpoint.selectOption('chapter-3');
  await (await find(page, 'Sorry')).click();
  await expect(card.locator('.last-seen')).toContainText('Third hill slope');
  await expect(card.locator('.reference').first()).toContainText('Chapter 3 · scene 5 · ¶ 134');
  await expect(card.locator('.reference').first()).toContainText('Last confirmed sighting');
  await expect(card).toContainText('Earlier sighting');
  await checkpoint.selectOption('chapter-1');
  await expect(card).toBeEmpty();
  await (await find(page, 'Sorry')).click();
  await expect(card).not.toContainText('Third hill slope');
  await expect(card.locator('.last-seen')).toContainText('Kan recruiting office');
  await expect(page.locator('#map')).not.toContainText('Third hill slope');
});

for (const width of [1440, 680, 390, 320])
  test(
    'book coverage stays readable with a city card or a missing result at ' + width + 'px',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 840 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      const coverage = page.locator('#coverage');
      await expect(page.locator('#volume')).toHaveAccessibleDescription(
        /Story to Ch\.|26\/26 reviewed|Story to Epilogue/,
      );
      const fits = () =>
        coverage.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const column = el.closest('.reading-control')!.getBoundingClientRect();
          return (
            box.left >= column.left &&
            box.right <= column.right + 1 &&
            el.scrollWidth <= el.clientWidth + 1 &&
            box.height < 18 &&
            document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === el
          );
        });
      await (await find(page, 'High Gallows Hill')).click();
      await expect(page.locator('#details')).toBeVisible();
      expect(await fits()).toBe(true);
      await page.locator('#volume').selectOption('deadhouse-gates');
      await expect(coverage).toHaveText(/Story to|Selected scenes|26\/26 reviewed/);
      await coverage.click();
      await expect(page.locator('#details')).toContainText('Deadhouse Gates');
      await expect(page.locator('#details')).toContainText('Prologue');
      await page.locator('#details button').first().click();
      await page.locator('#search').fill('xyzzzz');
      await expect(page.locator('#empty-search')).toContainText('No matches');
      expect(await fits()).toBe(true);
      await page.locator('#volume').selectOption('gardens-of-the-moon');
      await page.locator('#checkpoint').selectOption('chapter-6');
      await page.locator('#search').fill('xyzzzz');
      await expect(page.locator('#empty-search')).toHaveText('No matches at this checkpoint.');
      await expect(coverage).toHaveText(/Story to|26\/26 reviewed/);
    },
  );
