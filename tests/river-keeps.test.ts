import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import { eyrie, pyke, riverrun, twins } from '../series/asoiaf/river-keeps.ts';
import { braavos } from '../series/asoiaf/braavos.ts';
import { siteRelief } from '../engine/terrain/site-relief.ts';
import { buildSite } from '../engine/terrain/built-site.ts';
import type { SiteArchitecture } from '../assets/architecture/structure.ts';

const plans = read<Review>('series/asoiaf/review.json').approaches!;
function scene(place: string, architecture: SiteArchitecture, chapter: number) {
  const plan = plans.find(
    (a) => a.place === place && 'section' in a && a.section === 'chapter-' + chapter,
  )!.site!;
  const before = structuredClone(plan);
  const { bank, level } = siteRelief(plan, () => 15, 4, '#323739');
  const mesh = buildSite(plan, bank, level, architecture);
  mesh.updateMatrixWorld(true);
  assert.deepEqual(plan, before);
  function top(x: number, z: number) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, 100, z), new THREE.Vector3(0, -1, 0));
    return ray.intersectObject(mesh, true)[0]?.point.y ?? -Infinity;
  }
  function passage(x: number, z: number, y: number, dx: number, dz: number) {
    const ray = new THREE.Raycaster(
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(dx, 0, dz).normalize(),
      0,
      Math.hypot(dx, dz),
    );
    assert.equal(ray.intersectObject(mesh, true).length, 0, 'blocked passage from ' + [x, z]);
  }
  return { mesh, level, top, plan, passage };
}

test('the Titan spans two islets and a mast can pass through the centre of the strait', () => {
  const { top, level, passage } = scene('braavos', braavos, 6);
  for (const x of [40.66, 54.34]) assert(top(x, 19) > level(x, 19) + 2);
  assert(top(47.5, 19) > level(40.66, 19) + 22);
  for (const x of [46, 47.5, 49]) for (const y of [0.5, 6, 12]) passage(x, 12, y, 0, 14);
});

test('seven separate lanterns stand above the connecting galleries', () => {
  const { top, plan, level } = scene('the-eyrie', eyrie, 34);
  const towers = plan.pieces.filter((p) => p[0] === 'tower');
  assert.equal(towers.length, 7);
  for (const [, x, z, , , h] of towers) assert(top(x, z) > level(x, z) + h + 3);
  assert(top(59.25, 37.25) < Math.min(top(56.5, 37.5), top(62, 37)) - 6);
});

test('a mounted rider clears both castles and the Water Tower over an unsupported span', () => {
  const { passage, top, level } = scene('the-twins', twins, 59);
  for (const [x, z] of [
    [51.07, 59.91],
    [76.93, 28.09],
    [40.42, 73.03],
    [87.58, 14.97],
  ]) {
    passage(x - 1.58, z + 1.94, level(x, z) + 2, 3.16, -3.88);
    assert(top(x, z) > level(x, z) + 7);
  }
  const deck = (level(51.07, 59.91) + level(76.93, 28.09)) / 2 + 4.92;
  passage(60.84, 47.88, deck + 1.65, 6.32, -7.76);
  passage(56, 44, 1, 16, 0);
  assert(top(64, 44) > deck + 8);
});

for (const chapter of [69, 71])
  test('Riverrun keeps its land gate and releases the wheel and inlet together at ' + chapter, () => {
    const { mesh, top, level, passage } = scene('riverrun', riverrun, chapter);
    passage(23, 66.45, level(25.9, 66.45) + 1.2, 6, 0);
    assert.equal(top(38, 50.4) > level(38, 50.4) + 10, chapter === 71);
    assert.equal(!!mesh.getObjectByName('joinery'), chapter === 71);
    if (chapter === 71) {
      assert(top(39.65, 62.8) > level(39.65, 62.8) + 11);
      passage(49.8, 44, 1, 0, 7);
    }
  });

test('Pyke retains each deck between the separate keeps and Sea Tower', () => {
  const { plan, top, level, passage } = scene('pyke', pyke, 11);
  passage(62, 46, level(64, 46) + 1.2, 4, 0);
  for (const [kind, [a, b]] of plan.paths) {
    if (kind !== 'bridge' && kind !== 'rope') continue;
    assert(top((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) > (level(...a) + level(...b)) / 2 - 0.62);
  }
  assert(top(110.2, 70.5) > level(110.2, 70.5) + 14);
});
