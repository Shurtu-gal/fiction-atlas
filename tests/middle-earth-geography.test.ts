import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { chartRelief } from '../engine/terrain/chart-relief.ts';
import { compileCover } from '../engine/terrain/cover.ts';
import { surveyMargin } from '../engine/terrain/survey.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review: Review = JSON.parse(
  readFileSync(new URL('../series/middle-earth/review.json', import.meta.url), 'utf8'),
);
const files = compileReview(review);
const chart = files.get('worlds/middle-earth.json') as ChartData;
const network = compileWater(chart.water);

test('additional headwaters, tributaries and lake feeders join their mapped receiving water', () => {
  const joins = {
    'little-lhun': 'lhun',
    langwell: 'anduin',
    greylin: 'anduin',
    celebrant: 'anduin',
    nimrodel: 'celebrant',
    limlight: 'anduin',
    'enchanted-river': 'forest-river',
    'nurnen-north-feed': 'nurnen-basin',
    'nurnen-south-feed': 'nurnen-basin',
    'nurnen-east-feed': 'nurnen-basin',
    'nurnen-west-feed': 'nurnen-basin',
  };
  for (const [id, host] of Object.entries(joins)) {
    const stream = network.features.find((feature) => feature.id === id);
    const receivingWater = network.features.find((feature) => feature.id === host);
    assert.equal(stream?.geometry.type, 'line', id);
    assert.ok(receivingWater, host);
    assert.ok(receivingWater.distance(...stream.geometry.points.at(-1)!) > 0, `${id} → ${host}`);
    assert.equal(review.water.find((feature) => feature.id === id)?.label, undefined, id);
  }
  assert.ok(network.shoreDistance(588, 365) > 0, 'Nen Hithoel opens into the Anduin');
});

test('the western water shapes and the margins distinguish published shores from sheet limits', () => {
  assert.ok(network.shoreDistance(118, 164) > 0, 'Gulf of Lune');
  assert.ok(network.shoreDistance(120, 153) < 0, 'land north of the gulf');
  assert.ok(network.shoreDistance(36, 51) < 0, 'Himling');
  assert.ok(network.shoreDistance(30, 51) > 0, 'sea west of the island');

  const survey = surveyMargin(chart.survey, chart.northernEdge, chart.southernEdges);
  assert.ok(survey);
  assert.ok(survey(370, 4) > 0.5);
  assert.ok(survey(997, 350) > 0.5);
  assert.ok(survey(700, 599) > 0.5);
  assert.equal(survey(460, 598), 0, 'charted western sea');
  assert.equal(survey(905, 260), 0, 'charted Rhovanion');
  assert.ok(network.shoreDistance(997, 350) < 0, 'the clipped eastern land does not turn into sea');
});

test('South Gondor has distinct coastal bends and the surveyed shores meet the sheet edges', () => {
  assert.ok(network.shoreDistance(540, 503) > 3, 'open water south of the Anduin delta');
  assert.ok(network.shoreDistance(534, 521) < -1, 'coastal projection south of the bay');
  assert.ok(network.shoreDistance(536, 545) > 1, 'recess midway to the Harnen');
  assert.ok(network.shoreDistance(536, 555) < -1, 'land before the Harnen estuary');
  assert.ok(network.shoreDistance(182, 1) > 2, 'water north of the rounded Forochel cape');
  assert.ok(network.shoreDistance(182, 9) < -1, 'land inside the rounded Forochel cape');
  assert.ok(network.shoreDistance(210, 1) > 0, 'Forochel opens beyond the north edge');
  assert.ok(network.shoreDistance(295, 1) < 0, 'land east of the icebay meets the north edge');
  assert.ok(network.shoreDistance(502, 599) > 0, 'sea west of the cropped Harad coast');
  assert.ok(network.shoreDistance(507, 599) < 0, 'land east of the cropped Harad coast');
});

test('woodland and marsh transitions retain their relation to roads and the rivers', () => {
  const cover = compileCover(chart.cover!);
  assert.equal(cover(625, 170).kind, 'forest');
  assert.ok(cover(625, 170).weight > 0.85, 'interior of Mirkwood');
  assert.ok(cover(658, 213).weight < 0.2, 'East Bight');
  assert.equal(cover(554, 196).kind, 'marsh');
  assert.equal(cover(375, 240).kind, 'marsh');

  const relief = chartRelief(chart.ridges);
  assert.ok(relief(520, 154) < relief(500, 162) * 0.6, 'lower approach to the High Pass');
  assert.ok(relief(430, 346) < relief(429, 321) * 0.6, 'open Gap of Rohan');
  assert.ok(relief(602, 353) > relief(588, 365), 'Emyn Muil rises above Nen Hithoel');
});

test('Mirkwood retains forest through the lighter road and river corridors', () => {
  const cover = compileCover(chart.cover!);
  assert.ok(cover(563, 126).weight < 0.4 && cover(574, 126).weight > 0.75, 'Forest Gate edge');
  for (const [east, south] of [
    [584, 103],
    [620, 115],
    [646, 113],
    [611, 146],
    [625, 146],
    [652, 144],
  ]) {
    const stand = cover(east, south);
    assert.equal(stand.kind, 'forest');
    assert.ok(stand.weight > 0.3 && stand.weight < 0.53, `lighter stand at ${east}, ${south}`);
  }
  assert.ok(cover(634, 145).weight > 0.65, 'wooded interval on the Old Forest Road');
  assert.ok(cover(615, 213).weight > 0.85, 'wooded connection west of the East Bight');
});
