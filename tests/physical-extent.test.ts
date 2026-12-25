import assert from 'node:assert/strict';
import { test } from 'node:test';
import { surveyMargin, southernMargin } from '../engine/terrain/survey.ts';
import { read } from '../importer/files.ts';
import { compileReview } from '../importer/compile.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';
import type { WaterPoint } from '../engine/terrain/water.ts';

test('refined shores never cut across themselves or nearby island rings', () => {
  const side = ([x, y]: WaterPoint, [a, b]: WaterPoint, [m, n]: WaterPoint) =>
    (a - x) * (n - y) - (m - x) * (b - y);
  for (const series of ['inheritance', 'middle-earth', 'asoiaf']) {
    const chart = read<ChartData>('public/worlds/' + series + '.json');
    const edges = chart.water
      .flatMap(({ id, geometry: g }) =>
        g.type === 'polygon'
          ? g.rings.flatMap((ring) =>
              ring.map((a, i) => {
                const b = ring[(i + 1) % ring.length];
                return { id, a, b, left: Math.min(a[0], b[0]), right: Math.max(a[0], b[0]) };
              }),
            )
          : [],
      )
      .sort((a, b) => a.left - b.left);
    for (let i = 0; i < edges.length; i++) {
      const { a, b, right, id } = edges[i];
      for (let j = i + 1; j < edges.length && edges[j].left <= right; j++) {
        const { a: c, b: d } = edges[j];
        if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0)
          assert.fail([series, id, a, b, edges[j].id, c, d].join(' · '));
      }
    }
  }
});

test('the northern edge of Alagaësia softens on both land arms and leaves the skerries clear', () => {
  const chart = read<ChartData>('public/worlds/inheritance.json');
  const mask = surveyMargin(chart.survey, chart.northernEdge, chart.southernEdges)!;
  assert.ok(mask(255, 0) > 0.75);
  assert.ok(mask(711, 1) > 0.95);
  assert.equal(mask(331, 0), 0);
  assert.equal(mask(200, 29), 0);
  assert.equal(mask(968, 340), 0);
});

test('independent southern limits preserve the channel and compose with the northern one', () => {
  const left = {
    points: [
      [0, 480],
      [200, 520],
    ] as const,
    fade: 40,
  };
  const right = {
    points: [
      [410, 560],
      [600, 560],
    ] as const,
    fade: 20,
  };
  const mask = surveyMargin(
    undefined,
    {
      points: [
        [0, 30],
        [700, 20],
      ],
      fade: 15,
    },
    [left, right],
  )!;
  assert.equal(mask(100, 500), 0);
  assert.equal(mask(100, 520), 0.5);
  assert.equal(mask(100, 540), 1);
  assert.equal(mask(320, 600), 0);
  assert.equal(mask(460, 570), 0.5);
  assert.equal(mask(460, 1), 1);
  assert.equal(surveyMargin(), undefined);
  assert.throws(() => southernMargin({ ...left, fade: 0 }), /southern/);
  assert.throws(
    () =>
      southernMargin({
        ...left,
        points: [
          [3, 10],
          [2, 11],
        ],
      }),
    /southern/,
  );
});

test('a physical study can place a river but cannot release a name or replace a book plate', () => {
  const review = read<Review>('series/inheritance/review.json');
  const study = { id: 'study-only', title: 'Control study' };
  review.physicalSources = [...(review.physicalSources ?? []), study];
  const river: Review['water'][number] = {
    id: 'test-headwaters',
    kind: 'river',
    width: 0.4,
    plate: study.id,
    points: [
      [470, 190],
      [472, 193],
    ],
  };
  review.water.push(river);
  const compiled = compileReview(review);
  const chart = compiled.get('worlds/inheritance.json') as ChartData;
  assert.equal(chart.water.find((line) => line.id === river.id)?.source, study.title);
  for (const [key, value] of compiled)
    if (key.startsWith('checkpoints/')) assert.ok(!JSON.stringify(value).includes(study.title));
  river.label = 'Name from another edition';
  assert.throws(() => compileReview(review), /Unregistered source plate/);
  delete river.label;
  review.places[0].plate = study.id;
  assert.throws(() => compileReview(review), /Unregistered source plate/);
  study.id = review.plates[0].id;
  assert.throws(() => compileReview(review), /Duplicate plate/);
});
