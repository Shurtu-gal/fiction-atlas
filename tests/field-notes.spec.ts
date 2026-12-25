import { expect, test } from '@playwright/test';
import { library } from '../series/malazan/library.ts';

test('read the last section by scene, follow a person, return, and remove the whole trail on rewind', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const button = page.locator('#field-notes'),
    card = page.locator('#details');
  await expect(button).toBeHidden();
  await page.locator('#checkpoint').selectOption('chapter-16');
  await expect(button).toHaveText(/Chapter 16 · 6 scenes/);
  await button.click();
  await expect(card.locator('.scene-heading')).toHaveCount(6);
  await expect(page.locator('#clouds')).toBeInViewport();
  await page.locator('#clouds').click({ trial: true, timeout: 1500 });
  await expect(card).toContainText('Road back from the Gadrobi Hills');
  await card.getByRole('button', { name: 'Apsalar', exact: true }).first().click();
  await expect(card.locator('h3')).toHaveText('Apsalar');
  await expect(card).toContainText('Sorry');
  await card.getByRole('button', { name: 'Back to Chapter 16' }).click();
  await expect(card.locator('.scene-heading')).toHaveCount(6);
  await page.locator('#checkpoint').selectOption('chapter-15');
  await expect(card).toBeEmpty();
  await expect(button).toContainText('Chapter 15');
  await page.locator('#search').fill('Apsalar');
  await expect(page.locator('#entries')).toBeEmpty();
  await page.locator('#checkpoint').selectOption('start');
  await expect(button).toBeHidden();
  await expect(button).toBeEmpty();
});

test('in a split view, a long chapter card leaves all bottom controls usable', async ({ page }) => {
  await page.setViewportSize({ width: 680, height: 870 });
  await page.goto('/');
  await page.locator('#checkpoint').selectOption('chapter-1');
  await page.locator('#field-notes').click();
  const card = await page.locator('#details').boundingBox();
  const control = await page.locator('#clouds').boundingBox();
  expect(card!.y + card!.height).toBeLessThan(control!.y);
  await expect(page.locator('#coverage')).toHaveText('26/26 reviewed');
  await expect(page.locator('#details')).not.toContainText('Named in this scene.');
});

test('a place gives access to the last sightings there, sorted by the selected book only', async ({
  page,
}) => {
  await page.setViewportSize({ width: 680, height: 870 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#checkpoint').selectOption('chapter-5');
  await page.locator('#search').fill('Darujhistan');
  await page.locator('#entries button').first().click();
  await expect(page.locator('#map')).toHaveAttribute('data-panel', 'darujhistan');
  const button = page.locator('#field-notes'),
    card = page.locator('#details');
  await expect(button).toContainText('last seen here');
  await button.click();
  await expect(card.locator('h3')).toHaveText('Darujhistan');
  await card.locator('button').filter({ hasText: 'Crokus' }).first().click();
  await expect(card.locator('h3')).toContainText('Crokus');
  await expect(card).toContainText('Chapter 5');
  await page.locator('#volume').selectOption(library[1].id);
  await expect(card).toBeEmpty();
  await expect(button).toBeHidden();
});

test('a revealed identity unifies the two histories only at the confirming chapter', async ({ page }) => {
  await page.goto('/');
  const search = page.locator('#search'),
    card = page.locator('#details');
  for (const [pos, title] of [
    ['chapter-20', 'The Eel'],
    ['chapter-21', 'Kruppe'],
    ['chapter-20', 'The Eel'],
  ]) {
    await page.locator('#checkpoint').selectOption(pos);
    await search.fill('The Eel');
    await page.locator('#entries button').first().click();
    await expect(card.locator('h3')).toHaveText(title);
    if (pos === 'chapter-21') await expect(card).toContainText('Also in the text as The Eel');
    else await expect(card).not.toContainText('Chapter 21 · scene');
  }
});
