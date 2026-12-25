import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { digest, read, published } from '../importer/files.ts';
import { verifyEdition } from '../importer/evidence.ts';
import { compileReview } from '../importer/compile.ts';
import type { Inventory, Review } from '../importer/model.ts';

const eragon = () => read<Review>('series/inheritance/review.json');
test('unreleased prose locations and story facts stay outside physical geography and earlier snapshots', () => {
  const files = published();
  const chart = JSON.stringify(files.get('worlds/inheritance.json'));
  const opening = JSON.stringify(files.get('checkpoints/inheritance/eragon/start.json'));
  const first = JSON.stringify(files.get('checkpoints/inheritance/eragon/discovery.json'));
  const later = JSON.stringify(files.get('checkpoints/inheritance/eragon/palancar-valley.json'));
  for (const doc of [chart, opening]) {
    assert.doesNotMatch(doc, /hunting-glen|anora-ravine|garrows-farm|dragon-at-the-farm|\.epub/);
  }
  assert.match(first, /hunting-glen/);
  assert.doesNotMatch(first, /anora-ravine|trail-to-the-anora/);
  assert.match(later, /trail-to-the-anora/);
  assert.doesNotMatch(later, /dragon-at-the-farm/);
});

test('reviewed labels survive a rebuild and an unreviewed change has a new digest', () => {
  const source = eragon();
  const snapshot = structuredClone(source);
  const a = compileReview(source),
    b = compileReview(source);
  assert.deepEqual(source, snapshot);
  assert.deepEqual(a, b);
  source.places[0].note += ' Additional review.';
  assert.notEqual(digest(snapshot), digest(source));
});

test('a blank citation, unknown stop or early location release fails before staging', () => {
  const data = eragon();
  const route = data.events.find((e) => e.id === 'trail-to-the-anora')!;
  route.stops!.push('not-on-this-sheet');
  assert.throws(() => compileReview(data), /Unverified route/);
  route.stops!.pop();
  route.after = 'discovery';
  assert.throws(() => compileReview(data), /Invalid disclosure/);
  route.section = 'discovery';
  assert.throws(() => compileReview(data), /precedes the location/);
  route.text = '';
  assert.throws(() => compileReview(data), /Missing context/);
});

test('paragraph boundaries inside a shared XHTML member prevent early release', () => {
  const source = eragon(),
    volume = source.volumes[0];
  const pages = [...new Set(volume.sections.map((s) => s.file))];
  const inventory: Inventory = {
    digest: 'fixture',
    title: 'Fixture',
    creator: 'Test',
    images: source.plates.map((p) => p.file),
    spine: pages.map((file) => ({ file, paragraphs: 999, images: [] })),
  };
  verifyEdition(source, 0, inventory);
  const event = source.events.find((e) => e.id === 'dragon-at-the-farm')!;
  event.section = 'dragon-tales';
  assert.throws(() => verifyEdition(source, 0, inventory), /outside its section/);
  inventory.images = [];
  assert.throws(() => verifyEdition(source, 0, inventory), /Missing plate/);
});

test('route bends cross the Water west of Hobbiton without adding unverified stops', () => {
  const review = read<Review>('series/middle-earth/review.json');
  const files = compileReview(review);
  const data = files.get(
    'checkpoints/middle-earth/fellowship/chapter-3.json',
  ) as import('../engine/series/atlas-types.ts').Snapshot;
  const { path, stops } = data.entries.find((e) => e.id === 'walk-to-green-hills')!.route!.regional!;
  const water = review.water.find((w) => w.id === 'the-water')!.points;
  const village = review.places.find((p) => p.id === 'hobbiton')!.at;
  type Point = readonly [number, number];
  const side = ([x, y]: Point, [a, b]: Point, [c, d]: Point) => (a - x) * (d - y) - (b - y) * (c - x);
  const crosses = (a: Point, b: Point, c: Point, d: Point) =>
    side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  assert.ok(
    path
      .slice(1)
      .some(
        (b, i) =>
          Math.max(path[i][0], b[0]) < village[0] &&
          water.slice(1).some((d, j) => crosses(path[i], b, water[j], d)),
      ),
  );
  assert.deepEqual(
    stops.map((s) => s.index),
    [0, path.length - 1],
  );
  review.events.find((e) => e.id === 'walk-to-green-hills')!.via = [];
  assert.throws(() => compileReview(review), /bends per leg/);
});

test('an excerpt ending before the next section cannot cite a later spine file', () => {
  const source = eragon(),
    volume = source.volumes[0];
  const pages = [...new Set(volume.sections.map((s) => s.file)), 'later.xhtml'];
  const inventory: Inventory = {
    digest: 'fixture',
    title: 'Fixture',
    creator: 'Test',
    images: source.plates.map((p) => p.file),
    spine: pages.map((file) => ({ file, paragraphs: 999, images: [] })),
  };
  source.events.push({ ...source.events[0], section: volume.sections.at(-1)!.id, file: 'later.xhtml' });
  assert.throws(() => verifyEdition(source, 0, inventory), /outside its section/);
});
