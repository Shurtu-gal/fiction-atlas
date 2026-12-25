import test from 'node:test';
import assert from 'node:assert/strict';
import { sketchSettlement } from '../engine/terrain/settlement.ts';
import { type District, districts } from '../assets/architecture/vernacular.ts';
import { compileReview } from '../importer/compile.ts';
import type { Review } from '../importer/model.ts';
import { read } from '../importer/files.ts';

function sketch(style: District, mark: 'town' | 'castle' | 'city' = 'city') {
  return sketchSettlement(
    'demo',
    [60, 45],
    '#ff0099',
    () => 60,
    () => 2,
    mark,
    undefined,
    [],
    style,
  );
}
test('building profiles change the skyline independent of timber, stone and roof colours', () => {
  const plateau = sketch('brick'),
    port = sketch('quay'),
    village = sketch('pasture');
  const flat = (p: typeof plateau) => p.pieces.filter(([kind]) => kind === 'rowhouse').length;
  assert(flat(plateau) > flat(port) * 2 && flat(port) > flat(village));
  const crest = (p: typeof plateau) => p.pieces.filter(([kind]) => kind === 'hall').map((a) => a[5]);
  assert(Math.max(...crest(port)) > Math.max(...crest(village)));
  assert.equal(sketch('woodland', 'castle').paths[0][0], 'palisade');
  assert.equal(sketch('slate', 'castle').paths[0][0], 'wall');
  for (const style of Object.keys(districts) as District[]) {
    assert.deepEqual(sketch(style), sketch(style));
    assert(
      sketch(style)
        .pieces.filter((p) => p[7])
        .some((p) => p[7] !== undefined),
    );
  }
});
test('a style travels with a released place and cannot inject a different asset name', () => {
  const data = read<Review>('series/asoiaf/review.json');
  const town = data.places.find((p) => p.id === 'yunkai')!;
  town.vernacular = 'brick';
  const frames = compileReview(data);
  const world = JSON.stringify(frames.get('worlds/asoiaf.json'));
  assert(!world.includes('"id":"yunkai"'));
  assert(
    JSON.stringify(frames.get('checkpoints/asoiaf/a-storm-of-swords/start.json')).includes(
      '"vernacular":"brick"',
    ),
  );
  town.vernacular = 'unknown' as District;
  assert.throws(() => compileReview(data), /Invalid regional style/);
});
