import { expect, test } from '@playwright/test';

for (const width of [1280, 680])
  test('a prose road cites the book, follows clouds and rewinds cleanly · ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?world=inheritance');
    const search = page.locator('#search'),
      selector = page.locator('#checkpoint');
    const title = 'Road from Carvahall to Therinsford';
    const road = page.locator('[data-standing-road="carvahall-therinsford-road"]');
    const card = page.locator('#details');
    await expect(search).toBeEnabled();
    await page.locator('#clouds').click();
    await selector.selectOption('chapter-15');
    await expect(search).toBeEnabled();
    await search.fill(title);
    await expect(page.locator('#entries')).not.toContainText(title);
    await selector.selectOption('chapter-16');
    await expect(search).toBeEnabled();
    await search.fill(title);
    await page.locator('#entries').getByText(title, { exact: true }).click();
    await expect(card.locator('.citation')).toContainText(/Eragon.*Scene 3.*80–98/);
    await expect(card).not.toContainText('Published map series');
    await expect(page.locator('#reading-note')).toContainText('Eragon');
    await expect(road).toBeVisible();
    await expect(road).toHaveAttribute('d', /^M[^M]+L/);
    await selector.selectOption('chapter-15');
    await expect(search).toBeEnabled();
    await expect(card).toBeHidden();
    await expect(road).toHaveCount(0);
    await expect(page.locator('#reading-note')).not.toContainText('80–98');
  });
