import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../importer/files.ts';
import { compileReview } from '../importer/compile.ts';
import { defineSeries } from '../engine/series/pack.ts';
import { clearPlaces, validateReading, type Reading } from '../engine/reading/reading.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const review = read<Review>('series/asoiaf/review.json');
const files = compileReview(review);
const world = files.get('worlds/asoiaf.json') as ChartData;
const pack = defineSeries(world.source);
function at(index: number, section = 'start') {
  return (files.get(pack.checkpointUrl(pack.volumes[index].id, section)) as { reading: Reading }).reading;
}
test('later geography is absent from permanent labels and every early checkpoint', () => {
  const hidden = review.places.filter(
    (p) => review.plates.find((a) => a.id === p.plate)?.volume !== review.volumes[0].id,
  );
  assert.ok(hidden.length > 20);
  for (const p of hidden) {
    assert(!world.source.geography.some((g) => g.id === p.id), p.name);
    assert(!world.overview?.includes(p.id), p.name);
    assert(!at(0).locations?.some((l) => l.id === p.id), p.name);
    assert(
      at(4).locations?.some((l) => l.id === p.id),
      p.name,
    );
  }
  assert.equal(at(0).heard, undefined);
  assert.doesNotMatch(JSON.stringify([world, at(0)]), /Braavos|Pentos|Meereen/);
});
test('hearing a name never reveals a position and survives book changes until independently located', () => {
  for (const r of [at(0, 'chapter-3'), at(1), at(3, 'chapter-5')]) {
    const lead = r.heard?.find((p) => p.name === 'Braavos');
    assert(lead && !('at' in lead) && !('note' in lead));
    assert.equal(lead.section, 'chapter-3');
    assert(!r.locations?.some((p) => p.id === 'braavos'));
    assert(!clearPlaces(r).has('braavos'));
  }
  assert(clearPlaces(at(0, 'chapter-3')).has('pentos'));
  const located = at(3, 'chapter-6');
  assert.match(
    located.locations?.find((p) => p.id === 'braavos')?.source ?? '',
    /A Feast for Crows.*Scene 1.*21/,
  );
  assert(!located.heard?.some((p) => p.name === 'Braavos'));
  assert(clearPlaces(located).has('braavos'));
  assert.match(at(4).locations?.find((p) => p.id === 'braavos')?.source ?? '', /A Dance with Dragons/);
  assert(!validateReading(pack, { ...at(0), locations: located.locations }, pack.volumes[0], 'start'));
  assert(!validateReading(pack, { ...at(0), heard: at(0, 'chapter-3').heard }, pack.volumes[0], 'start'));
});
