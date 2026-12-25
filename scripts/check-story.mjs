import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
const dest = resolve(process.argv[2] ?? '.review/story');
await mkdir(dest, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
try {
  for (const [size, width, height] of [
    ['split', 680, 870],
    ['desktop', 1440, 920],
    ['small', 390, 844],
  ]) {
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width, height } });
    page.setDefaultTimeout(6000);
    page.on('pageerror', (error) => errors.push(error.message));
    const pick = async (selector, value) => {
      await page.locator(selector).selectOption(value);
      await page.waitForSelector('#search:enabled');
    };
    const find = async (name) => {
      await page.locator('#search').fill(name);
      await page
        .locator('#entries button')
        .filter({ has: page.getByText(name, { exact: true }) })
        .first()
        .click();
    };
    const shot = async (name) => {
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      await page.screenshot({ path: join(dest, size + '-' + name + '.png') });
    };
    await page.goto('http://127.0.0.1:4173/');
    await pick('#checkpoint', 'chapter-1');
    await page.locator('#field-notes').click();
    await shot('chapter-one');
    await pick('#checkpoint', 'chapter-5');
    await find('Darujhistan');
    await page.locator('#field-notes').click();
    await shot('area-five');
    await pick('#checkpoint', 'chapter-7');
    await find('Pale to Jatem’s Worry');
    await shot('overland');
    await page.locator('.route-stop').nth(2).click();
    await shot('waypoint');
    await page.locator('.route-all').click();
    await page.locator('#details button.icon-close').click();
    await shot('overland-route');
    await find('Despot’s Barbican to the pier');
    await page.locator('#details button.icon-close').click();
    await shot('pier-descent');
    await pick('#checkpoint', 'chapter-21');
    await page.locator('#field-notes').click();
    await shot('chapter-index');
    await pick('#checkpoint', 'epilogue');
    await shot('world-late');
    await pick('#volume', 'deadhouse-gates');
    await pick('#checkpoint', 'chapter-20');
    await find('Balahn down Aren Way');
    await page.locator('#details button.icon-close').click();
    await shot('avenue');
    await pick('#checkpoint', 'chapter-24');
    await find('Crest above the entrance to Aren Way');
    await page.locator('#details button.icon-close').click();
    await shot('avenue-later');
    await pick('#checkpoint', 'chapter-23');
    await find('Balahn down Aren Way');
    await page.waitForFunction(() =>
      document.querySelector('#reading-note').textContent.includes('Chapter 20, scene 9'),
    );
    await pick('#checkpoint', 'chapter-19');
    if (await page.locator('#map[data-relief],[data-map-panel="aren-way"]').count())
      throw new Error('Rewind retained avenue');
    await pick('#volume', 'house-of-chains');
    await pick('#checkpoint', 'chapter-3');
    await find('Across the Malyn Sea from Tanys');
    await shot('sea-road');
    await find('Culvern Crossing to Ninsano Moat');
    await shot('crossing');
    await pick('#checkpoint', 'chapter-25');
    await find('Coral islands above the dry basin');
    await page.locator('#details button.icon-close').click();
    await shot('basin-early');
    await pick('#checkpoint', 'chapter-26');
    await find('Water from the oasis through the trenches');
    await page.locator('#details button.icon-close').click();
    await shot('basin-late');
    await pick('#volume', 'memories-of-ice');
    await pick('#checkpoint', 'chapter-15');
    await find('Catlin plain');
    await page.waitForSelector('#map[data-view=inset][data-relief=authored]');
    await shot('valley');
    await pick('#checkpoint', 'chapter-14');
    if (await page.locator('#map[data-relief],#map[data-view=inset]').count())
      throw new Error('Rewind retained inset');
    await pick('#checkpoint', 'chapter-24');
    await find('Trader road to the north gate');
    await page.locator('#details button.icon-close').click();
    await shot('approach');
    await find('From the line to the hilltop');
    await page.locator('#details button.icon-close').click();
    await shot('approach-rise');
    await pick('#checkpoint', 'chapter-23');
    if (await page.locator('#map[data-relief],[data-map-panel="coral-approach"]').count())
      throw new Error('Rewind retained road');
    await pick('#volume', 'midnight-tides');
    await pick('#checkpoint', 'epilogue');
    await find('Tehol’s rooftop');
    await shot('city-plot');
    await page.locator('#details button.icon-close').click();
    await shot('city-labels');
    await pick('#checkpoint', 'chapter-20');
    await find('High Fort to the gates of Letheras');
    await shot('rider');
    await pick('#volume', 'the-bonehunters');
    await pick('#checkpoint', 'chapter-23');
    await find('Along the park wall to Admiral Bridge');
    await page.locator('#details button.icon-close').click();
    await shot('harbour');
    await find('Out through the gatehouse and down Rampart Way');
    await shot('steps');
    await pick('#volume', 'reapers-gale');
    await pick('#checkpoint', 'chapter-11');
    await find('Bridge to the alley by the Tolls Repository');
    await page.locator('#details button.icon-close').click();
    await shot('canal');
    await pick('#volume', 'toll-the-hounds');
    await pick('#checkpoint', 'chapter-3');
    await find('Past Despot’s Barbican and around High Gallows Hill to Sirik’s estate');
    await page.locator('#details button.icon-close').click();
    await shot('hill-road');
    await pick('#volume', 'dust-of-dreams');
    await pick('#checkpoint', 'chapter-16');
    await find('Downstream on the Gress towards the Dracons Sea');
    await shot('barges');
    await pick('#volume', 'the-crippled-god');
    await pick('#checkpoint', 'chapter-5');
    await find('The Great Spire');
    await page.locator('[data-map-panel="great-spire"]').click();
    await page.waitForSelector('#map[data-view=terrain][data-relief=authored]');
    await shot('headland');
    await find('Crater-rim stair to the altar at the summit');
    await shot('headland-card');
    await pick('#checkpoint', 'chapter-23');
    await find('Scorched bedrock at the base of the Great Spire');
    await page.locator('#details button.icon-close').click();
    await shot('headland-late');
    await pick('#checkpoint', 'epilogue-1');
    await find('Barrows below the fissured Spire');
    await page.locator('#details button.icon-close').click();
    await shot('headland-end');
    await pick('#checkpoint', 'chapter-22');
    await find('Crater-rim stair to the altar at the summit');
    await page.waitForFunction(() =>
      document.querySelector('#reading-note').textContent.includes('Chapter 5, scene 4'),
    );
    await pick('#checkpoint', 'chapter-4');
    if (await page.locator('[data-map-panel="great-spire"],[data-relief],.notes-stop').count())
      throw new Error('Rewind retained site');
    await page.close();
  }
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Recorded chapter and local index, area, headland, route, and rewind across three widths.');
} finally {
  await browser.close();
}
