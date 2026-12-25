import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Mesh } from 'three';
import { citySites } from '../series/malazan/city-sites.ts';
import { geography } from '../series/malazan/geography.ts';
import { buildCityArt } from '../series/malazan/scene/city-art.ts';
import { sitePlan } from '../engine/terrain/site-plan.ts';

test('city plans run along the local bank and do not put a wharf in dry terrain', () => {
  const north = sitePlan('coast', (_, z) => (z < 40 ? -1 : 0.4), 0.1, 0.2);
  const west = sitePlan('lake', (x) => (x < 54 ? -1 : 0.4), 0.1, 0.2);
  assert.ok(north.shore && west.shore);
  assert.ok(Math.abs(Math.sin(north.angle)) < 0.26);
  assert.ok(Math.abs(Math.cos(west.angle)) < 0.26);
  assert.equal(sitePlan('coast', () => 0.4, 0.3, 0.4).shore, undefined);
  const model = buildCityArt('banith', (_, z) => (z < 40 ? -0.43 : 0.8), []);
  assert.ok(model.getObjectByName('Harbour quays') instanceof Mesh);
  assert.equal(buildCityArt('banith', () => 0.8, []).getObjectByName('Harbour quays'), undefined);
});

test('every settlement has a physical site and a distinct street plan', () => {
  const prints = new Set<string>();
  for (const { id } of geography.filter((p) => p.kind === 'city')) {
    assert.ok(citySites[id], id);
    const model = buildCityArt(id, () => 0.55, []);
    const lanes = model.getObjectByName('Lanes and courts');
    assert.ok(lanes instanceof Mesh, id);
    const coordinates = lanes.geometry.getAttribute('position').array;
    const mark = createHash('sha256').update(new Uint8Array(coordinates.buffer)).digest('hex');
    assert.ok(!prints.has(mark), id + ' has a repeated street plan');
    prints.add(mark);
  }
});
