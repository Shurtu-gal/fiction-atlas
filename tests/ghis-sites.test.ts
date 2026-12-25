import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Reading } from '../engine/reading/reading.ts';
import type { Point } from '../engine/series/atlas-types.ts';
import { siteRelief } from '../engine/terrain/site-relief.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review = read<Review>('series/asoiaf/review.json');
const output = compileReview(review);
const chart = output.get('worlds/asoiaf.json') as ChartData;
const water = compileWater(chart.water);
const storms = 'a-storm-of-swords';
const readingAt = (book: string, section: string) =>
  (output.get(`checkpoints/asoiaf/${book}/${section}.json`) as { reading: Reading }).reading;
const studies = [
  ['astapor', 22, 23, '3–157', [74, 52]],
  ['yunkai', 41, 42, '3–183', [80, 40]],
] as const;

test('the Valyria pins precede the site forms and the architecture carries across chapters', () => {
  for (const [name, before, after, paragraphs] of studies) {
    const chapter = `chapter-${after}`;
    const opening = readingAt(storms, 'start');
    assert(opening.plates.find((p) => p.title === 'Valyria')?.places.includes(name));
    const earlier = readingAt(storms, `chapter-${before}`);
    const first = readingAt(storms, chapter);
    const baseline = earlier.locations?.find((p) => p.id === name);
    assert(baseline);
    assert.deepEqual(
      first.locations?.find((p) => p.id === name),
      baseline,
    );
    const model = first.approaches?.find((p) => p.place === name);
    assert(model?.site);
    assert(model.source.endsWith(`¶ ${paragraphs}`));
    let discovered = false;
    for (const volume of review.volumes) {
      for (const section of ['start', ...volume.sections.map((s) => s.id)]) {
        if (volume.id === storms && section === chapter) discovered = true;
        const reading = readingAt(volume.id, section);
        assert.deepEqual(
          reading.approaches?.find((a) => a.place === name),
          discovered ? model : undefined,
          `${name} · ${volume.id}/${section}`,
        );
      }
    }
  }
});

function footprint([, x, z, w, d, turn = 0]: readonly [
  unknown,
  number,
  number,
  number,
  number,
  number?,
]): Point[] {
  const radians = (turn * Math.PI) / 180;
  const c = Math.cos(radians),
    s = Math.sin(radians);
  return [
    [-0.55, -0.55],
    [-0.55, 0.55],
    [0.55, -0.55],
    [0.55, 0.55],
  ].map(([u, v]) => [x + c * u * w - s * v * d, z + s * u * w + c * v * d]);
}

test('both city bodies sit on dry ground above their unchanged chart water', () => {
  for (const [name, , after, , summit] of studies) {
    const reading = readingAt(storms, `chapter-${after}`);
    const place = reading.locations!.find((p) => p.id === name)!;
    const { anchor, site } = reading.approaches!.find((p) => p.place === name)!;
    assert(anchor && site);
    const scale = Math.min(0.16, place.radius! * 0.027);
    const bank = (x: number, z: number) =>
      -water.shoreDistance(place.at[0] + (x - anchor[0]) * scale, place.at[1] + (z - anchor[1]) * scale) /
      scale;
    const land = siteRelief(site, bank, 1, review.palette!.sea);
    const points = [
      anchor,
      ...site.pieces.flatMap(([kind, x, z, w, d, , turn]) => footprint([kind, x, z, w, d, turn])),
      ...site.terraces!.flatMap(([ring]) => ring),
      ...(site.groups ?? []).flatMap(([, ring]) => ring),
    ];
    for (const point of points) assert(land.bank(...point) > 0, `${name} at ${point}`);
    for (const [kind, path, width] of site.paths) {
      for (let i = 1; i < path.length; i++) {
        const [x, z] = path[i - 1],
          [u, v] = path[i];
        const length = Math.hypot(u - x, v - z);
        for (let step = 0; step <= 32; step++)
          for (const side of [-0.55, 0.55]) {
            const t = step / 32,
              offset = (side * width) / length;
            assert(
              land.bank(x + t * (u - x) - offset * (v - z), z + t * (v - z) + offset * (u - x)) > 0,
              `${name} ${kind} at segment ${i}`,
            );
          }
      }
    }
    assert(land.level(summit[0], summit[1]) > 16, `${name} has a stepped high skyline`);
    assert(land.bank(10, 12) < 0, `${name} preserves open water toward the bay`);
    if (name === 'astapor') {
      assert(site.pieces.some(([kind]) => kind === 'pool'));
      assert(site.pieces.some(([kind]) => kind === 'tree'));
      assert(water.features.find((f) => f.id === 'worm')!.distance(736, 454.562) > 0);
    } else {
      assert(site.pieces.some(([kind]) => kind === 'field'));
      assert(site.hills?.length);
    }
  }
});
