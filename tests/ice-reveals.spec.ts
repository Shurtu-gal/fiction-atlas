import { test, expect } from '@playwright/test';

test('a change of control and a viewpoint rewind together, even while a request is held', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/checkpoints/')) requests.push(new URL(r.url()).pathname);
  });
  await page.goto('/?world=asoiaf');
  const volume = page.locator('#volume'),
    picker = page.locator('#checkpoint'),
    search = page.locator('#search');
  const list = page.locator('#entries'),
    card = page.locator('#details'),
    source = page.locator('#reading-note');
  await expect(search).toBeEnabled();
  await volume.selectOption('a-clash-of-kings');
  await picker.selectOption('chapter-45');
  await expect(search).toBeEnabled();
  const next = picker.locator('option[value="chapter-46"]');
  const title = 'Theon Greyjoy takes Winterfell';
  await expect(next).toHaveText('Chapter 46');
  await search.fill('Winterfell');
  await expect(list).not.toContainText(title);
  await list.getByText('Winterfell', { exact: true }).first().click();
  await expect(source).toContainText('Last recorded control · House Stark');
  await picker.selectOption('chapter-46');
  await expect(next).toHaveText('Chapter 46 · Bran VI');
  await search.fill('Winterfell');
  await list.getByText('Winterfell', { exact: true }).first().click();
  await expect(source).toContainText('Last recorded control · Theon Greyjoy');
  await search.fill('Winterfell');
  await list.getByText(title, { exact: true }).click();
  await expect(card).toContainText('Chapter 46 · Bran VI');
  await expect(card).toContainText('scene 3 · ¶ 45–65');
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  await page.route('**/a-clash-of-kings/chapter-45.json', async (route) => {
    await held;
    await route.continue();
  });
  await picker.selectOption('chapter-45');
  try {
    await expect(card).toBeHidden();
    await expect(next).toHaveText('Chapter 46');
    await expect(source).not.toContainText('Theon Greyjoy');
    await expect(search).toBeDisabled();
    await expect(list).not.toContainText(title);
  } finally {
    release();
  }
  await expect(search).toBeEnabled();
  await search.fill('Winterfell');
  await expect(list).not.toContainText(title);
  await list.getByText('Winterfell', { exact: true }).first().click();
  await expect(source).toContainText('Last recorded control · House Stark');
  expect(requests.filter((url) => url.endsWith('/chapter-46.json'))).toHaveLength(1);
  expect(requests.every((url) => url.startsWith('/checkpoints/asoiaf/'))).toBeTruthy();
});
