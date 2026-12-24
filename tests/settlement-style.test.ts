import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh } from 'three';
import { buildCityArt } from '../series/malazan/scene/city-art.ts';

type Height = Parameters<typeof buildCityArt>[1];

function houseMesh(id: string, height: Height) {
  const city = buildCityArt(id, height, []);
  const mesh = city.getObjectByName('Walls and rooflines');
  assert.ok(mesh instanceof Mesh, id);
  return mesh.geometry;
}

function roofMetrics(id: string, height: Height) {
  const geometry = houseMesh(id, height);
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const color = geometry.getAttribute('color');
  let upward = 0;
  let pitched = 0;
  let slope = 0;
  let warmth = 0;
  assert.ok(position.count < 18_000, `${id} has fewer than 6,000 triangles in the house batch`);
  for (let i = 0; i < position.count; i++) {
    assert.ok(height(position.getX(i), position.getZ(i)) > 0, `${id} keeps its buildings on dry ground`);
    if (i % 3 !== 0) continue;
    const y = normal.getY(i);
    if (y <= .001) continue;
    upward++;
    if (y >= .999) continue;
    pitched++;
    slope += Math.acos(y);
    warmth += color.getX(i) - color.getZ(i);
  }
  assert.ok(pitched > 0);
  return { pitchedShare: pitched / upward, meanPitch: slope / pitched, meanWarmth: warmth / pitched };
}

test('schematic ridge, river and coast towns have distinct roof profiles and palettes', () => {
  const ridge = roofMetrics('one-eye-cat', (_, z) => .8 + Math.max(0, 1.3 - Math.abs(z - 44) * .09));
  const river = roofMetrics('li-heng', (_, z) => Math.abs(z - 44) < 2 ? -.43 : .8);
  const harbour = roofMetrics('banith', (_, z) => z < 40 ? -.43 : .8);

  assert.ok(ridge.meanPitch > harbour.meanPitch + .15);
  assert.ok(harbour.meanPitch > river.meanPitch + .15);
  assert.ok(harbour.meanWarmth < .03);
  assert.ok(river.meanWarmth > .15);
});

test('dry-country roof decks dominate while ordinary inland towns retain pitched roofs', () => {
  const plain = () => .8;
  const river = (x: number) => Math.abs(x - 53) < 2 ? -.4 : .8;
  assert.ok(roofMetrics('yghatan', plain).pitchedShare < .20);
  assert.ok(roofMetrics('ugarat', river).pitchedShare < .20);
  assert.ok(roofMetrics('mott', plain).pitchedShare > .30);

  const first = houseMesh('yghatan', plain);
  const second = houseMesh('yghatan', plain);
  for (const attribute of ['position', 'color']) {
    assert.deepEqual(first.getAttribute(attribute).array, second.getAttribute(attribute).array);
  }
});
