import { expect, test } from '@playwright/test';
import { geography } from '../series/malazan/geography.ts';
import { hillSpines } from '../series/malazan/hill-relief.ts';
import { regionalJourney } from '../series/malazan/journeys.ts';

test('the passage between the Malyn ports stays afloat at landscape scale', async ({ page }) => {
  await page.goto('/');
  const course = regionalJourney('house-of-chains', 'chapter-3', 125, 'Across the Malyn Sea from Tanys');
  const dry = await page.evaluate(async (points) => {
    const path = '/series/malazan/scene/world-art.ts';
    const art = (await import(path)).createWorldArt();
    const heights = art.hillside(698, 154, 0.05, 337);
    const invalid = [];
    for (let i = 1; i < points.length; i++)
      for (let j = 0; j <= 30; j++) {
        const x = points[i - 1][0] + ((points[i][0] - points[i - 1][0]) * j) / 30;
        const z = points[i - 1][1] + ((points[i][1] - points[i - 1][1]) * j) / 30;
        if (heights(Math.round((x - 698) * 20), Math.round((z - 154) * 20)) >= 0) invalid.push([x, z]);
      }
    return invalid;
  }, course.path);
  expect(dry).toEqual([]);
});

test('each northern hill guide runs over land and the two sides leave a valley', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async (spines) => {
    const path = '/series/malazan/scene/world-art.ts';
    const art = (await import(path)).createWorldArt();
    const wet: string[] = [];
    for (const [name, line] of Object.entries(spines)) {
      const x0 = line[0][0] - 6,
        z0 = line[0][1] - 10;
      const elevation = art.hillside(x0, z0, 0.1, 241);
      for (let i = 1; i < line.length; i++)
        for (let k = 0; k <= 10; k++) {
          const x = line[i - 1][0] + ((line[i][0] - line[i - 1][0]) * k) / 10;
          const z = line[i - 1][1] + ((line[i][1] - line[i - 1][1]) * k) / 10;
          if (elevation(Math.round((x - x0) * 10), Math.round((z - z0) * 10)) <= 0) {
            wet.push(name + ' at ' + x.toFixed(1) + ',' + z.toFixed(1));
          }
        }
    }
    const heights = art.hillside(467, 132, 0.1, 241);
    return { wet, west: heights(84, 87), valley: heights(120, 90), east: heights(179, 92) };
  }, hillSpines);
  expect(result.wet).toEqual([]);
  expect(result.west).toBeGreaterThan(result.valley);
  expect(result.east).toBeGreaterThan(result.valley);
});

test('the detailed terrain puts settlements and labelled bodies of water on the appropriate surface', async ({
  page,
}) => {
  expect(geography.some((place) => place.id === 'malyn-sea' && place.kind === 'lake')).toBe(true);
  await page.goto('/');
  const questions = geography.filter(
    (p) => ['lake', 'city', 'channel', 'island'].includes(p.kind) || p.radius,
  );
  const misplaced = await page.evaluate(async (questions) => {
    const mod = '/series/malazan/scene/world-art.ts';
    const art = (await import(mod)).createWorldArt();
    const errors: string[] = [];
    for (const entry of questions) {
      const [x, z] = entry.at;
      const elevation = art.hillside(x - 4, z - 4, 0.1, 81);
      const dry = entry.kind === 'city' || entry.kind === 'island' || entry.kind === 'region';
      if (elevation(40, 40) > 0 !== dry) {
        let nearest = Infinity,
          corrected = '';
        for (let i = 1; i < 80; i++)
          for (let j = 1; j < 80; j++) {
            const d = Math.hypot(i - 40, j - 40);
            if (d >= nearest || (dry ? elevation(i, j) < 0.08 : elevation(i, j) > -0.24)) continue;
            nearest = d;
            corrected = [(x - 4 + i * 0.1).toFixed(1), (z - 4 + j * 0.1).toFixed(1)].join(',');
          }
        errors.push(entry.id + ' ' + x + ',' + z + ' nearest ' + corrected);
      }
    }
    return errors;
  }, questions);
  expect(misplaced).toEqual([]);
});

test('the river past Li Heng has a wet channel at the spacing used for the open landscape', async ({
  page,
}) => {
  await page.goto('/');
  const dry = await page.evaluate(async () => {
    const path = '/series/malazan/scene/world-art.ts';
    const art = (await import(path)).createWorldArt();
    const step = 1000 / (art.grid.columns - 1) / 8;
    const left = 487.5,
      top = 262.5;
    const height = art.hillside(left, top, step, 161);
    const samples = art.channels[0].filter((p: { x: number }) => p.x >= 504 && p.x <= 536);
    if (!samples.length) throw new Error('Missing river samples');
    return samples.filter(
      ({ x, y }: { x: number; y: number }) =>
        height(Math.round((x - left) / step), Math.round((y - top) / step)) >= 0,
    ).length;
  });
  expect(dry).toBe(0);
});

test('campaign towns stand on land and named waters stay connected at both terrain resolutions', async ({
  page,
}) => {
  await page.goto('/');
  const results = await page.evaluate(async () => {
    const artPath = '/series/malazan/scene/world-art.ts',
      labels = '/series/malazan/campaign-names.ts',
      waters = '/series/malazan/genabackis-water.ts';
    const art = (await import(artPath)).createWorldArt();
    const { campaignNames } = await import(labels);
    const { campaignChannels, rhiviTrail } = await import(waters);
    const worldWater = '/series/malazan/water-world.ts';
    const reath = (await import(worldWater)).channelGuide('reath-river');
    const errors: string[] = [];
    for (const step of [0.1, 1000 / (art.grid.columns - 1) / 8]) {
      const x0 = 662.5,
        z0 = 112.5;
      const elevation = art.hillside(x0, z0, step, Math.ceil(170 / step) + 1);
      const bed = (x: number, z: number) =>
        elevation(Math.round((x - x0) / step), Math.round((z - z0) / step));
      for (const place of campaignNames) {
        if (!['town', 'water'].includes(place.kind)) continue;
        const [x, z] = place.path[1];
        if (bed(x, z) > 0 !== (place.kind === 'town'))
          errors.push(place.name + ' ' + step + ' ' + bed(x, z).toFixed(2));
      }
      for (const [id, path] of Object.entries({ ...campaignChannels, reath, road: rhiviTrail }) as [
        string,
        number[][],
      ][]) {
        for (let i = 1; i < path.length; i++) {
          const [x, z] = path[i - 1],
            [a, b] = path[i];
          for (let j = 0; j <= 12; j++) {
            if (bed(x + ((a - x) * j) / 12, z + ((b - z) * j) / 12) > 0 !== (id === 'road')) {
              errors.push(id + ' near ' + x + ',' + z);
              break;
            }
          }
        }
      }
      for (const [x, z] of [
        [738, 187.5],
        [745.9, 184.6],
        [733, 195.6],
        [728.1, 260.7],
        [713.1, 250.5],
        [716, 250.8],
      ]) {
        if (bed(x, z) <= 0) errors.push('lost dry bank at ' + x + ',' + z);
      }
    }
    return errors;
  });
  expect(results).toEqual([]);
});
