import assert from 'node:assert/strict';
import test from 'node:test';
import { read } from '../importer/files.ts';
import type { ChartData } from '../engine/series/chart-data.ts';
import { openCoast, outerRanges } from '../series/outer-shores.ts';
import { compileWater, type WaterPoint } from '../engine/terrain/water.ts';
import { outsideSurvey } from '../engine/terrain/outside.ts';
import { chartRelief } from '../engine/terrain/chart-relief.ts';
import { chartWater } from '../series/malazan/water-world.ts';
import { worldWaterNoise } from '../series/malazan/water-world-controls.ts';

const samples: Record<string, { land: WaterPoint[]; sea: WaterPoint[] }> = {
  inheritance: {
    land: [
      [260, -35],
      [562, -70],
      [756, 616],
      [1090, 430],
      [1092, 674],
    ],
    sea: [
      [270, 648],
      [450, 622],
      [325, -25],
      [188, -76],
    ],
  },
  'middle-earth': {
    land: [
      [343, -68],
      [650, 671],
      [1075, 240],
      [1060, -56],
      [1054, 655],
    ],
    sea: [
      [250, -18],
      [114, 653],
      [457, 639],
    ],
  },
  asoiaf: {
    land: [
      [157, -65],
      [572, 665],
      [1055, 318],
      [923, 653],
      [1050, 588],
    ],
    sea: [
      [395, -50],
      [737, 674],
      [1030, 525],
      [1072, 127],
    ],
  },
};
for (const [world, { land, sea }] of Object.entries(samples)) {
  test(world + ' keeps the open coast, straits and inland heights through the survey limit', () => {
    const source = read<ChartData>('public/worlds/' + world + '.json');
    const network = compileWater(source.water.map(openCoast));
    const field = outsideSurvey(network, chartRelief([...source.ridges, ...outerRanges[world]]));
    for (const p of [...land, ...sea]) {
      assert.equal(network.shoreDistance(...p) < 0, land.includes(p), 'bank ' + p);
      assert.equal(field.height(...p) > 0, land.includes(p), 'mesh ' + p);
    }
    // Opening a fill must not move any coast inside the original survey.
    const old = compileWater(source.water.filter((f) => f.kind === 'coast'));
    const revised = compileWater(network.features.filter((f) => f.kind === 'coast'));
    for (const z of [1, 16, 155, 315, 540, 599])
      for (let x = 1; x < 1000; x += 7) {
        assert.equal(revised.shoreDistance(x, z) < 0, old.shoreDistance(x, z) < 0, [x, z].join(','));
      }
  });
}

test('the polar interior extends through all three open sides of the Malazan chart', () => {
  let seed = 460917;
  const field = outsideSurvey(
    chartWater(
      () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296,
      worldWaterNoise,
    ),
  );
  for (const x of [-80, 20, 480, 980, 1110]) {
    assert.ok(field.height(x, 665) > 0);
    assert.ok(field.height(x, 490) < 0);
  }
});
