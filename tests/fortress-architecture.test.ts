import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { SiteArchitecture } from '../assets/architecture/structure.ts';
import { winterfell } from '../series/asoiaf/winterfell.ts';
import { minasTirith } from '../series/middle-earth/minas-tirith.ts';
import { buildSite } from '../engine/terrain/built-site.ts';
import { siteRelief } from '../engine/terrain/site-relief.ts';

function site(world: string, id: string, art: SiteArchitecture, index = 0) {
  const source = read<Review>('series/' + world + '/review.json').approaches!.filter((a) => a.place === id)[
    index
  ].site!;
  const original = structuredClone(source);
  const plan = art.grade?.(source) ?? source;
  const { bank, level } = siteRelief(plan, () => 15, 3, '#21212a');
  const mesh = buildSite(plan, bank, level, art);
  mesh.updateMatrixWorld(true);
  assert.deepEqual(source, original);
  const top = (x: number, z: number, y = 64) =>
    new THREE.Raycaster(new THREE.Vector3(x, y, z), new THREE.Vector3(0, -1, 0)).intersectObject(
      mesh,
      true,
    )[0]?.point.y;
  function passage(x: number, z: number, span: number) {
    for (const offset of [-0.37, 0, 0.37]) {
      const y = level(x + offset, z);
      const hit = new THREE.Raycaster(
        new THREE.Vector3(x + offset, y + 1, z - span),
        new THREE.Vector3(0, 0, 1),
        0,
        2 * span,
      ).intersectObject(mesh, true)[0];
      assert(!hit, 'blocked at ' + [x + offset, z] + ' by ' + hit?.object.name + ' ' + hit?.point.toArray());
      assert(top(x + offset, z) > y + 1.5, 'missing stone above passage');
    }
  }
  return { mesh, top, passage, level };
}
test('Winterfell keeps two open gatehouses and the high keep through both releases', () => {
  const early = site('asoiaf', 'winterfell', winterfell),
    later = site('asoiaf', 'winterfell', winterfell, 1);
  for (const city of [early, later]) {
    city.passage(76.5, 69.6, 2.63);
    city.passage(75, 61.5, 2.2);
    assert(city.top(66, 37) > city.level(66, 37) + 16);
  }
  assert.equal(early.top(66, 37), later.top(66, 37));
  assert(later.top(86, 79) > later.level(86, 79) + 2);
  assert(!(early.top(86, 79) > early.level(86, 79) + 1));
});
test('the White Tower clears the prow and the four cross streets pass beneath it', () => {
  const { top, passage, level, mesh } = site('middle-earth', 'minas-tirith', minasTirith);
  for (const x of [60.5, 64.2, 69, 74.3]) passage(x, 45, 2.23);
  assert(top(46.7, 45) > top(76, 45) + 14);
  assert(top(76, 45) > level(76, 45) + 14);
  const ray = new THREE.Raycaster(
    new THREE.Vector3(84, level(82, 45) + 1, 45),
    new THREE.Vector3(-1, 0, 0),
    0,
    5,
  );
  assert(!ray.intersectObject(mesh, true).length, 'the Great Gate opens onto the court');
});

test('Castle Black fits the measured ice while the Kingsroad continues through the village', async () => {
  const { castleBlack } = await import('../series/asoiaf/night-watch.ts');
  const source = read<Review>('series/asoiaf/review.json').approaches!.find(
    (a) => a.place === 'castle-black',
  )!.site!;
  const original = structuredClone(source);
  const plan = castleBlack.grade!(source);
  const ground = (_x: number, z: number) => 1 + z * 0.012;
  const level = (y: number) =>
    buildSite(plan, () => 40, ground, castleBlack, { crest: (x) => ({ z: 17 + (x - 60) * 0.017, y }) });
  const yard = level(46);
  assert.deepEqual(source, original);
  function top(model: THREE.Object3D, x: number, z: number) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, 80, z), new THREE.Vector3(0, -1, 0));
    return ray.intersectObject(model, true)[0]?.point.y ?? -1;
  }
  const command = top(yard, 54, 32);
  assert.ok(command > top(yard, 77, 36) + 2 && command < 22);
  const road = yard.getObjectByName('Ground paths')!;
  for (const [x, z] of [
    [60, 90],
    [61.84, 101],
    [57.9, 118],
    [60.5, 143],
  ]) {
    assert.ok(Math.abs(top(road, x, z) - ground(x, z) - 0.108) < 0.005, 'road misses terrain at ' + z);
  }
  assert.ok(top(yard, 53.4, 101.6) > ground(53.4, 101.6) + 4);
  const higher = level(51);
  for (const [x, z] of [
    [60, 23.94],
    [75, 19.8],
    [88, 17.476],
  ]) {
    assert.ok(
      top(yard, x, z) > 45 && Math.abs(top(higher, x, z) - top(yard, x, z) - 5) < 0.01,
      'crest fitting at ' + [x, z],
    );
  }
  assert.equal(top(higher, 54, 32), command);
});
