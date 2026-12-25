import { strict as assert } from 'node:assert';
import test from 'node:test';
import { canopyAt } from '../series/malazan/scene/world-art.ts';
import { chartWater } from '../series/malazan/water-world.ts';
import { worldWaterNoise } from '../series/malazan/water-world-controls.ts';
import { campaignNames } from '../series/malazan/campaign-names.ts';
import { northNames } from '../series/malazan/labels-north.ts';
import { eastNames } from '../series/malazan/labels-east.ts';
import { westNames } from '../series/malazan/labels-west.ts';
import { along } from '../engine/reading/chart-names.ts';
import { localWaterNetwork, localWaterRegister } from '../series/malazan/water-local.ts';

let seed = 460917;
const water = chartWater(
  () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296,
  worldWaterNoise,
);
function shape(id: string) {
  const entry = water.features.find((f) => f.id === id);
  assert.ok(entry, id);
  return entry;
}

test('the five Seven Cities drainages cross the coast only at their outlets', () => {
  const mainland = shape('shore-2');
  for (const id of ['seven-cities-west-river', 'patha-river', 'tep-river', 'bakun-river', 'lower-merykh']) {
    const g = shape(id).geometry;
    assert.ok(g.type === 'line');
    assert.ok(
      g.points.slice(0, -1).every(([x, z]) => mainland.distance(x, z) > 0),
      id,
    );
    const [x, z] = g.points.at(-1)!;
    assert.ok(mainland.distance(x, z) < 0, id);
  }
});

test('all regional guides centre on their stated surface', () => {
  for (const name of [...eastNames, ...northNames, ...westNames]) {
    if (name.city) continue;
    const point = along(name.path, 0.5);
    if (name.kind === 'wood') assert.ok(canopyAt(...point) > 0.15, name.id + ' lacks woodland');
    assert.equal(water.shoreDistance(...point) > 0, ['river', 'water', 'canal'].includes(name.kind), name.id);
  }
});

test('lettering stays on its surface along the length of each regional guide', () => {
  for (const name of [...eastNames, ...northNames, ...westNames]) {
    if (name.city || !['river', 'water', 'canal', 'wood', 'island'].includes(name.kind)) continue;
    const wet = ['river', 'water', 'canal'].includes(name.kind);
    const samples = Array.from({ length: 9 }, (_, i) => along(name.path, (i + 1) / 10));
    const surfaces = samples.map((p) => water.shoreDistance(...p) > 0);
    if (name.id === 'pockface-islands') {
      // One title spans two islands, with a channel between the letters.
      assert.deepEqual(surfaces, [false, false, false, false, false, true, true, false, false]);
      continue;
    }
    assert.ok(
      surfaces.every((sample) => sample === wet),
      name.id,
    );
    if (name.kind === 'wood')
      assert.ok(
        samples.every((p) => canopyAt(...p) > 0.15),
        name.id,
      );
  }
});

test('the two eastern rivers meet while the Malybridge course runs separately to the basin', () => {
  const fork = water.junctions.get('culvern-fork')!;
  assert.deepEqual(fork, [741.6, 164.45]);
  for (const id of ['maly-river', 'culvern-river', 'fools-river', 'sekala-river']) {
    const entry = shape(id);
    const path = northNames.find((n) => n.id === id)!.path;
    assert.ok(path.every((p) => entry.distance(...p) > 0));
    if (id === 'sekala-river') {
      assert.ok(shape('karas-sea').distance(...path.at(-1)!) > 0);
      assert.ok(path.every((p) => water.features.some((f) => f.kind === 'coast' && f.distance(...p) > 0.34)));
    } else {
      assert.equal(entry.distance(fork[0], fork[1]) > 0, id !== 'fools-river');
      if (id !== 'culvern-river') assert.ok(shape('owndos-sea').distance(...path.at(-1)!) > 0);
    }
  }
});

test('the Eryn meets the western bay while Coral stays dry', () => {
  const bay = shape('coral-bay');
  assert.ok(shape('eryn-river').distance(738.6, 249.95) > 0 && bay.distance(738.6, 249.95) > 0);
  assert.ok(shape('maurik-river').distance(738.6, 249.95) < 0);
  assert.ok(water.shoreDistance(744, 250) < 0);
  for (let x = 738.5; x < 752; x += 0.05) assert.ok(water.shoreDistance(x, 251.15) > 0, x.toFixed(2));
});

test('Malaz Riverwalk stays on dry ground below the lesser channel', () => {
  const surface = localWaterNetwork(localWaterRegister.filter((f) => f.frame === 'malaz-city'));
  assert.ok(surface.shoreDistance(-19, 44) > 0, 'the river continues west past the city');
  const south = northNames.find((n) => n.id === 'malaz-south-walk')!.path;
  for (let i = 0; i <= 50; i++) assert.ok(surface.shoreDistance(...along(south, i / 50)) < 0);
  const walk = northNames.find((n) => n.id === 'malaz-north-walk')!.path;
  const channel = northNames.find((n) => n.id === 'malaz-lesser-channel')!.path;
  for (let i = 0; i <= 50; i++) {
    const bank = along(walk, i / 50),
      river = along(channel, i / 50);
    assert.ok(surface.shoreDistance(...bank) < 0 && surface.shoreDistance(...river) > 0, bank.join(','));
    assert.ok(bank[1] > river[1]);
  }
});

test('town attributions respect the different campaign printings', () => {
  for (const name of ['Oraz', 'Bettrys', 'Greydog', 'Blued', 'Owndos', 'Prospect']) {
    assert.ok(campaignNames.find((n) => n.name === name)!.sheets.includes('4.2'));
  }
  assert.deepEqual(campaignNames.find((n) => n.name === 'Tulip’s')!.sheets, ['1.1']);
});
