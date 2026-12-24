import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Mesh } from 'three';
import { citySites } from '../series/malazan/city-sites.ts';
import { geography } from '../series/malazan/geography.ts';
import { buildCityArt } from '../src/city-art.ts';
import { sitePlan } from '../src/site-plan.ts';

test('city plans run along the local bank and do not put a wharf in dry terrain', () => {
  const north = sitePlan('coast', (_,z) => z < 40 ? -1 : .4, .1, .2);
  const west = sitePlan('lake', (x) => x < 54 ? -1 : .4, .1, .2);
  assert.ok(north.shore && west.shore);
  assert.ok(Math.abs(Math.sin(north.angle)) < .26);
  assert.ok(Math.abs(Math.cos(west.angle)) < .26);
  assert.equal(sitePlan('coast', () => .4, .3,.4).shore, undefined);
  const model = buildCityArt('banith', (_,z) => z < 40 ? -.43 : .8, []);
  assert.ok(model.getObjectByName('Harbour quays') instanceof Mesh);
  assert.equal(buildCityArt('banith', () => .8, []).getObjectByName('Harbour quays'), undefined);
});

test('every settlement has a physical site and a distinct street plan', () => {
  const prints = new Set<string>();
  for (const { id } of geography.filter(p => p.kind === 'city')) {
    assert.ok(citySites[id],id);
    const model = buildCityArt(id, () => .55, []);
    const lanes = model.getObjectByName('Lanes and courts');
    assert.ok(lanes instanceof Mesh,id);
    const coordinates = lanes.geometry.getAttribute('position').array;
    const mark = createHash('sha256').update(new Uint8Array(coordinates.buffer)).digest('hex');
    assert.ok(!prints.has(mark),id + ' has a repeated street plan');
    prints.add(mark);
  }
});
