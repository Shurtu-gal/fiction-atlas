import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { Reading } from '../engine/reading/reading.ts';

function load(id: string) {
  return read<Review>('series/' + id + '/review.json');
}

test('a cited physical place does not expose a browsable sheet before release', () => {
  const files = compileReview(load('middle-earth'));
  const title = /A Part of the Shire/;
  assert.match(JSON.stringify(files.get('worlds/middle-earth.json')), title);
  const snapshot = (step: string) =>
    files.get('checkpoints/middle-earth/fellowship/' + step + '.json') as { reading: Reading };
  assert.doesNotMatch(JSON.stringify(snapshot('start')), title);
  const source = (step: string) =>
    snapshot(step).reading.approaches!.find((a) => a.place === 'hobbiton')!.source;
  assert.equal(source('start'), 'Physical geography');
  assert.match(source('prologue'), title);
});

test('physical charts keep story architecture out and earlier volumes carry forward at every position', () => {
  const cases = [
    {
      series: 'inheritance',
      count: 273,
      place: 'ellesmera',
      first: 'wood',
      changes: new Map([
        ['eldest/chapter-26', 'glade'],
        ['eldest/chapter-27', 'loft'],
      ]),
    },
    {
      series: 'middle-earth',
      count: 74,
      place: 'hobbiton',
      first: 'meadow',
      changes: new Map([['fellowship/chapter-1', 'hill-village']]),
    },
  ];
  for (const { series, count, place, first, changes } of cases) {
    const review = load(series);
    review.approaches!.reverse();
    const files = compileReview(review);
    const physical = JSON.stringify(files.get('worlds/' + series + '.json'));
    assert.doesNotMatch(physical, /"approaches"|"hill-village"|"glade"|"loft"/);
    let expected = first,
      visited = 0;
    for (const b of review.volumes)
      for (const id of ['start', ...b.sections.map((s) => s.id)]) {
        const step = b.id + '/' + id;
        expected = changes.get(step) ?? expected;
        const { reading } = files.get('checkpoints/' + series + '/' + step + '.json') as { reading: Reading };
        const matches = reading.approaches!.filter((a) => a.place === place);
        assert.equal(matches.length, 1);
        assert.equal(matches[0].form, expected, step);
        if (expected === first) assert.equal(matches[0].section, undefined);
        else assert.match(matches[0].source, /Scene \d+ · ¶ \d+/);
        visited++;
      }
    assert.equal(visited, count);
  }
});

test('an unrelated source, premature structure, bad framing or ambiguous release fails staging', () => {
  for (const modification of [
    { plate: 'false' },
    { form: 'loft' },
    { fit: 0 },
    { focus: [-1, 55] },
    { volume: 'eldest' },
  ]) {
    const data = load('inheritance');
    const record = data.approaches!.find((a) => a.place === 'ellesmera' && 'plate' in a)!;
    Object.assign(record, modification);
    assert.throws(
      () => compileReview(data),
      /Unrelated terrain plate|Invalid reading|Conflicting approach sources/,
    );
  }
  const data = load('inheritance');
  data.approaches!.push(data.approaches![0]);
  assert.throws(() => compileReview(data), /Conflicting approaches/);
});

test('the Shire map joins a real crossing to two banks and keeps it separate from travel', () => {
  const review = load('middle-earth');
  const files = compileReview(review);
  const frame = (key: string) =>
    (files.get('checkpoints/middle-earth/' + key + '.json') as { reading: Reading }).reading;
  assert.equal(frame('fellowship/start').names.filter((n) => n.roadRank).length, 0);
  const roads = frame('fellowship/prologue').names.filter((n) => n.roadRank);
  assert.deepEqual(
    roads.map((n) => n.id),
    [
      'great-east-road-shire',
      'bywater-road',
      'hobbiton-hill-lane',
      'stock-road-east',
      'shire-causeway',
      'budgeford-lane',
      'ferry-lane',
    ],
  );
  const inherited = new Set(
    frame('two-towers/start')
      .names.filter((n) => n.roadRank)
      .map((n) => n.id),
  );
  assert.ok(roads.every((n) => inherited.has(n.id)));
  const stream = review.water.find((w) => w.id === 'the-water')!.points;
  const lane = roads.find((n) => n.id === 'hobbiton-hill-lane')!.path;
  assert.ok(stream.some((p) => p[0] === lane[1][0] && p[1] === lane[1][1]));
  assert.ok(lane[0][1] > lane[1][1] && lane[1][1] > lane[2][1]);
  const bridge = roads.find((n) => n.id === 'great-east-road-shire')!.path.find(([x]) => x === 271.587)!;
  assert.ok(stream.at(-1)![1] < bridge[1]);
  const laneRecord = review.roads!.find((n) => n.id === 'hobbiton-hill-lane')!;
  laneRecord.points[0] = [230, 134];
  assert.throws(() => compileReview(review), /Invalid reading/);
});
