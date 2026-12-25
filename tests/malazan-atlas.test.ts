import assert from 'node:assert/strict';
import test from 'node:test';
import type { WaterPoint } from '../engine/terrain/water.ts';
import { geography } from '../series/malazan/geography.ts';
import { surveyedCanopy, surveyedCrests, surveyedLowland } from '../series/malazan/physical-relief.ts';
import { worldWaterNoise } from '../series/malazan/water-world-controls.ts';
import { chartWater } from '../series/malazan/water-world.ts';

let seed = 460917;
const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296;
const chart = chartWater(random, worldWaterNoise);

function checkSurface(points: readonly WaterPoint[], wet: boolean) {
  for (const point of points) {
    assert.equal(chart.shoreDistance(...point) > 0, wet, String(point));
  }
}

test('the new Kolanse waters leave separate basins and keep existing settlements on land', () => {
  checkSurface(
    [
      [335.85, 382.75],
      [339, 390],
      [291, 427],
      [298, 416],
    ],
    true,
  );
  checkSurface(
    [
      [328, 394],
      [332, 399],
      [331, 425],
      [333, 389],
      [333, 382.5],
      [332, 385],
    ],
    false,
  );
});

test('the revised Fist and Falari cuts retain their dividing shores and islands', () => {
  checkSurface(
    [
      [564, 399],
      [614, 342],
      [597, 448.5],
      [534.5, 234],
      [534.3, 241],
    ],
    true,
  );
  checkSurface(
    [
      [562, 392],
      [585, 449],
      [533, 247],
      [538.8, 273.3],
      [562, 266],
      [543, 321],
    ],
    false,
  );
});

test('the broken Falari and Napan coasts keep city anchors dry and water passages open', () => {
  for (const site of geography.filter(
    (p) => p.kind === 'city' && p.at[0] > 450 && p.at[0] < 590 && p.at[1] > 185 && p.at[1] < 330,
  ))
    assert.ok(chart.shoreDistance(...site.at) < 0, site.name);
  checkSurface(
    [
      [549, 207],
      [527, 221],
      [549, 292],
      [552, 302],
      [506, 214],
      [536, 228],
    ],
    true,
  );
  assert.ok(surveyedCrests(532, 195) > surveyedCrests(529, 221) + 1.8);
  assert.ok(surveyedCrests(561, 235) > surveyedCrests(546, 248) + 1.2);
});

test('the Bluerose Sea has an open reach around islands and shoreline settlements', () => {
  checkSurface(
    [
      [149, 358],
      [151.5, 357.7],
      [156.7, 358.9],
      [162.3, 347.9],
      [166.5, 359],
    ],
    true,
  );
  checkSurface(
    [
      [159, 341],
      [154.5, 348],
      [152, 352],
      [167, 354.5],
      [170, 349],
      [156.4, 357.3],
      [161.7, 351],
      [158.65, 353.65],
    ],
    false,
  );
  assert.ok(surveyedCrests(139, 349) > surveyedCrests(145, 354) + 3);
  assert.ok(surveyedCrests(115, 325) > surveyedCrests(118, 331) + 2);
});

test('the unsurveyed polar land continues beyond the southern chart edge', () => {
  for (const z of [598, 600, 605]) {
    checkSurface(
      Array.from({ length: 11 }, (_, i) => [i * 100, z]),
      false,
    );
  }
  checkSurface(
    [
      [847.5, 516],
      [905, 496],
      [200, 510],
    ],
    true,
  );
});

test('mapped ridgelines frame open country and woods occupy their supported slopes', () => {
  assert.ok(surveyedCrests(317, 374) > surveyedCrests(319, 380) + 4);
  assert.ok(surveyedCrests(313, 383.8) > surveyedCrests(297, 387) + 3);
  assert.ok(surveyedLowland(319, 380) > 0.8);
  assert.ok(surveyedCrests(523, 256) > surveyedCrests(514, 285) + 2);
  assert.ok(surveyedCanopy(506, 298) > 0.5);
  assert.ok(surveyedCanopy(547, 248) < 0.2);
  assert.ok(surveyedCanopy(457, 398) > 0.5);
  assert.equal(surveyedCanopy(425, 399), 0);
});

test('the expanded woods preserve open ground between stands', () => {
  assert.ok(surveyedCanopy(541.9, 250.6) > 0.6);
  assert.equal(surveyedCanopy(514, 285), 0);
  assert.ok(surveyedCanopy(447, 361) > 0.6 && surveyedCanopy(460, 419) > 0.6);
  assert.ok(surveyedCanopy(790, 348) > 0.6 && surveyedCanopy(783, 361) > 0.6);
  assert.ok(surveyedCanopy(778, 356) < 0.2);
  assert.ok(surveyedCrests(587, 410) > surveyedCrests(590, 425) + 2);
});

test('new tributaries meet the registered parent channels at shared vertices', () => {
  assert.deepEqual(chart.junctions.get('lether-upper-reach'), [136, 359]);
  assert.deepEqual(chart.junctions.get('ero-confluence'), [535, 275]);
  assert.deepEqual(chart.junctions.get('wickan-confluence'), [555.4, 262]);
  assert.deepEqual(chart.junctions.get('himatan-north-confluence'), [456, 392]);
  assert.deepEqual(chart.junctions.get('himatan-south-confluence'), [463.6, 395.9]);
  assert.ok(chart.features.every((feature) => feature.release === 'permanent'));
});

test('the main world shoreline keeps original coastal and inland city anchors dry', () => {
  const sites = [
    'unta',
    'li-heng',
    'malaz-city',
    'bastion',
    'elingarth',
    'bluerose-city',
    'anditi-pura',
    'isana-pura',
    'paliss',
    'banith',
    'aamil',
    'lorest',
    'thol',
    'kolanse-city',
    'lake-fort',
    'kurzan',
    'mantle',
  ];
  const anchors = sites.map((id) => {
    const place = geography.find((entry) => entry.id === id);
    assert.ok(place, id);
    return place.at;
  });
  checkSurface(anchors, false);
});
