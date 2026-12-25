import { expect, test } from '@playwright/test';

test('a book sheet frames the whole area and disappears on rewind', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?world=middle-earth');
  const list = page.locator('#entries'),
    search = page.locator('#search'),
    map = page.locator('#map');
  const checkpoint = page.locator('#checkpoint');
  await expect(search).toBeEnabled();
  await search.click();
  await expect(list).not.toContainText('A Part of the Shire');
  await checkpoint.selectOption('prologue');
  await search.click();
  await list.getByText('A Part of the Shire', { exact: true }).click();
  await expect(map).toHaveAttribute('data-sheet', '0');
  await expect(page.locator('#map-title')).toHaveText('A Part of the Shire');
  await expect(page.locator('#reading-note')).toContainText('Opening map 1');
  await expect.poll(async () => Number(await map.getAttribute('data-distance'))).toBeLessThan(145);
  await checkpoint.selectOption('book-2-chapter-10');
  await search.click();
  await list.getByText('The West of Middle-earth', { exact: true }).click();
  await expect(page.locator('#map-title')).toHaveText('The West of Middle-earth');
  await expect.poll(async () => Number(await map.getAttribute('data-distance'))).toBeGreaterThan(900);
  await checkpoint.selectOption('prologue');
  await expect(search).toBeEnabled();
  await expect(map).not.toHaveAttribute('data-sheet');
  await search.click();
  await expect(list).not.toContainText('The West of Middle-earth');
});

test('Appendix B compares the two tracks without switching volumes or checkpoints', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/checkpoints/')) requests.push(new URL(request.url()).pathname);
  });
  await page.goto('/?world=middle-earth');
  const volume = page.locator('#volume'),
    checkpoint = page.locator('#checkpoint');
  const search = page.locator('#search'),
    results = page.locator('#entries'),
    card = page.locator('#details');
  await expect(search).toBeEnabled();
  await volume.selectOption('two-towers');
  await checkpoint.selectOption('book-3-chapter-8');
  await search.fill('Théoden’s ride to Isengard');
  await results.getByText('Théoden’s ride to Isengard', { exact: true }).click();
  await expect(card).toContainText('the next day');
  await expect(card).not.toContainText('Journey comparison');
  await volume.selectOption('return-of-the-king');
  await checkpoint.selectOption('appendix-a');
  await search.fill('Isengard');
  const ride = results.getByText('Théoden’s ride to Isengard (Appendix B)', { exact: true });
  await expect(ride).toHaveCount(0);

  await checkpoint.selectOption('appendix-b');
  await search.fill('Isengard');
  await ride.click();
  await expect(card).toContainText('Overlap · March 4–5');
  await expect(card).toContainText('March table after ¶ 14');
  const fetched = requests.slice();
  await card
    .getByRole('button', { name: 'Show Through the Dead Marshes to the Black Gate (Appendix B)' })
    .click();
  await expect(
    card.getByRole('heading', { name: 'Through the Dead Marshes to the Black Gate (Appendix B)' }),
  ).toBeVisible();
  await expect(card).toContainText('March 1–5');
  await expect(checkpoint).toHaveValue('appendix-b');
  await expect(volume).toHaveValue('return-of-the-king');
  expect(requests).toEqual(fetched);

  await checkpoint.selectOption('appendix-a');
  await expect(card).toBeHidden();
  await expect(page.locator('#map')).not.toHaveAttribute('data-journey', /.+/);
  await search.fill('Isengard');
  await expect(ride).toHaveCount(0);
  await expect(results).not.toContainText('March table');
});
