import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import { buildSite } from '../engine/terrain/built-site.ts';
import { siteRelief } from '../engine/terrain/site-relief.ts';
import { edoras } from '../series/middle-earth/edoras.ts';

test('Edoras retains the released hill and paths beneath a tiered hall and open gallery', () => {
  const site = read<Review>('series/middle-earth/review.json').approaches!.find(
    (a) => a.place === 'edoras',
  )!.site!;
  const before = structuredClone(site);
  const { level, bank } = siteRelief(site, () => 10, 7, '#123456');
  const model = buildSite(site, bank, level, edoras);
  assert.deepEqual(site, before);
  model.updateMatrixWorld(true);
  const floor = level(69, 53) + 0.9;
  const ray = (x: number, z: number, y = 32, dy = -1) =>
    new THREE.Raycaster(new THREE.Vector3(x, floor + y, z), new THREE.Vector3(0, dy, 0)).intersectObject(
      model,
      true,
    )[0];
  assert(ray(69, 53).point.y > floor + 10.5);
  assert(ray(74, 52.56).point.y > floor + 9);
  const roof = ray(70, 58, 0.2, 1);
  assert(roof.distance > 2.6 && roof.distance < 3.8);
  assert(ray(68, 46).point.y > level(68, 46));
});
