import test from 'node:test';
import assert from 'node:assert/strict';
import { Facades } from '../assets/architecture/facades.ts';
import { siteRelief } from '../engine/terrain/site-relief.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import { minasTirith } from '../series/middle-earth/minas-tirith.ts';

test('the White City outcrop closes around every tunnel without open seams', () => {
  const source = read<Review>('series/middle-earth/review.json').approaches!.find(
    (a) => a.place === 'minas-tirith',
  )!.site!;
  const plan = minasTirith.grade!(source);
  const { bank, level } = siteRelief(plan, () => 15, 3, '#21212a');
  const ground = new Facades('Gardens');
  minasTirith.build(plan, { add() {}, stone: new Facades('Limestone'), ground, height: level, dry: bank });
  const mesh = ground.geometry(),
    points = mesh.getAttribute('position'),
    index = mesh.getIndex()!;
  // Each flat face owns separate vertices. Match directed edges by their
  // actual positions to catch holes at clipped beds and inverted faces.
  const key = (i: number) => [points.getX(i), points.getY(i), points.getZ(i)].join(',');
  const edges = new Set<string>();
  for (let i = 0; i < index.count; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = key(index.getX(i + j)),
        b = key(index.getX(i + ((j + 1) % 3)));
      assert.notEqual(a, b);
      edges.add(a + '/' + b);
    }
  }
  assert(index.count > 0);
  assert.equal(edges.size, index.count);
  for (const edge of edges) assert(edges.has(edge.split('/').reverse().join('/')), edge);
});
