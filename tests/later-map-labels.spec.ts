import { test, expect } from '@playwright/test';

test('a mention gains a location, then loses both across a delayed rewind', async ({ page }) => {
  const seen: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/checkpoints/')) seen.push(new URL(r.url()).pathname);
  });
  await page.setViewportSize({ width: 680, height: 850 });
  await page.goto('/?world=asoiaf');
  const search = page.locator('#search'),
    list = page.locator('#entries'),
    volume = page.locator('#volume');
  const picker = page.locator('#checkpoint'),
    pin = page.locator('[data-map-panel="braavos"]');
  const name = 'Braavos';
  const row = list.getByText(name, { exact: true });
  await expect(search).toBeEnabled();
  await search.fill(name);
  await expect(row).toHaveCount(0);
  await expect(pin).toHaveCount(0);
  expect(seen).toEqual(['/checkpoints/asoiaf/a-game-of-thrones/start.json']);
  await picker.selectOption('chapter-3');
  await expect(search).toBeEnabled();
  await search.fill(name);
  await row.click();
  await expect(page.locator('.detail-heading')).toContainText('Mentioned');
  await expect(page.locator('.detail-heading').locator('..')).toContainText('¶ 16');
  await expect(pin).toHaveCount(0);
  await volume.selectOption('a-feast-for-crows');
  await expect(search).toBeEnabled();
  await picker.selectOption('chapter-6');
  await expect(search).toBeEnabled();
  await expect(pin).toHaveCount(1);
  await search.fill(name);
  await row.first().click();
  let release!: () => void;
  const held = new Promise<void>((r) => {
    release = r;
  });
  await page.route('**/a-feast-for-crows/chapter-7.json', async (r) => {
    await held;
    await r.continue().catch(() => {});
  });
  const pending = page.waitForRequest('**/a-feast-for-crows/chapter-7.json');
  await picker.selectOption('chapter-7');
  await pending;
  await expect(pin).toHaveCount(0);
  await volume.selectOption('a-game-of-thrones');
  await expect(search).toBeEnabled();
  await picker.selectOption('start');
  await expect(search).toBeEnabled();
  release();
  await search.fill(name);
  await page.waitForTimeout(900);
  await expect(row).toHaveCount(0);
  await expect(pin).toHaveCount(0);
  await expect(page.locator('#map')).toHaveAttribute('data-view', 'world');
  await expect(page.locator('.detail-heading')).toHaveCount(0);
  expect(seen.every((url) => !/dance-with-dragons/.test(url))).toBe(true);
});
