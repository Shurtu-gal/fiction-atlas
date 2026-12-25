import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileSurvey, surveyMargin, type SurveyBounds } from '../engine/terrain/survey.ts';

const sheets: SurveyBounds[] = [
  [0, 0, 611.055, 600],
  [536.817, 388.945, 795.991, 600],
];

test('the eastern survey preserves the mapped ports, islands and waters', () => {
  const unknown = compileSurvey(sheets);
  const controls = {
    Qohor: [583.493, 313.214],
    Meereen: [757.232, 407.583],
    'New Ghis': [751, 516],
    Mantarys: [626.471, 425.185],
    'Gulf of Grief': [691.46, 493.006],
    'Summer Sea': [674.625, 547.108],
  };
  for (const [label, [x, z]] of Object.entries(controls)) {
    assert.equal(unknown(x, z), 0, label);
  }
  assert.equal(unknown(680, 330), 1);
  assert.equal(unknown(820, 465), 1);
});

test('survey edges feather through the coast endpoints and round the overlap', () => {
  const unknown = compileSurvey(sheets);
  for (const [x, z] of [
    [606.748, 258.76],
    [790.51, 511.903],
  ]) {
    assert.ok(unknown(x, z) > 0.25 && unknown(x, z) < 0.75);
  }
  const corner = unknown(611, 365);
  assert.ok(unknown(611, 375) < corner && corner < unknown(611, 355));
  assert.ok(unknown(601, 365) < corner && corner < unknown(621, 365));
  assert.equal(unknown(-40, 250), 0);
  assert.equal(unknown(750, 680), 0);

  const third: SurveyBounds = [650, 280, 740, 410];
  assert.equal(compileSurvey([...sheets, third])(680, 330), 0);
  assert.equal(compileSurvey([third, ...sheets])(680, 330), 0);
});

test('invalid bounds fail when preparing the survey', () => {
  assert.throws(() => compileSurvey([]), /requires at least one sheet/);
  assert.throws(() => compileSurvey([[4, 0, 4, 20]]), /Invalid survey bounds/);
  assert.throws(() => compileSurvey([[0, 10, 20, 5]]), /Invalid survey bounds/);
  assert.throws(() => compileSurvey([[0, 0, Infinity, 20]]), /Invalid survey bounds/);
});

import { read } from '../importer/files.ts';
import { compileReview } from '../importer/compile.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

test('the production chart feathers beyond the wider survey and between its actual southern limits', () => {
  const data = read<Review>('series/asoiaf/review.json');
  const chart = compileReview(data).get('worlds/asoiaf.json') as ChartData;
  const source = data.physicalSources!.find((p) => p.id === data.easternSurvey![0].plate)!;
  assert.deepEqual(chart.survey, [source.bounds]);
  const unknown = surveyMargin(chart.survey, chart.northernEdge, chart.southernEdges)!;
  for (const place of chart.source.geography) assert.ok(unknown(...place.at) < 0.02, place.id);
  for (const [x, z] of [
    [680, 330],
    [820, 465],
    [930, 512],
    [722, 570],
    [934, 570],
    [860, 600],
  ]) {
    assert.equal(unknown(x, z), 0, [x, z].join(','));
  }
  for (const [x, z] of [
    [1000, 270],
    [1000, 530],
    [625, 600],
    [715, 600],
    [794, 600],
    [911, 600],
    [960, 600],
  ]) {
    assert.equal(unknown(x, z), 1, [x, z].join(','));
  }
  assert(unknown(975, 280) > 0.2 && unknown(975, 280) < 0.6);
  assert(unknown(715, 590) > 0.2 && unknown(715, 590) < 0.8);
  assert(unknown(968, 575) > 0 && unknown(968, 575) < 0.5);
  data.easternSurvey![0].plate = 'nonexistent';
  assert.throws(() => compileReview(data), /Unregistered survey/);
});
