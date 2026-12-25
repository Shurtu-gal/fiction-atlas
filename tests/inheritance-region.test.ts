import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import type { Reading } from '../engine/reading/reading.ts';
import type { Point } from '../engine/series/atlas-types.ts';
import { buildSite } from '../engine/terrain/built-site.ts';
import { chartRelief } from '../engine/terrain/chart-relief.ts';
import { compileCover } from '../engine/terrain/cover.ts';
import { siteRelief } from '../engine/terrain/site-relief.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { compileReview } from '../importer/compile.ts';
import { read } from '../importer/files.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';

const files = compileReview(read<Review>('series/inheritance/review.json'));
const chart = files.get('worlds/inheritance.json') as ChartData;
const water = compileWater(chart.water);
const readingAt = (section: string) =>
  (files.get('checkpoints/inheritance/eldest/' + section + '.json') as { reading: Reading }).reading;

test('the western Ardwen clearing has wooded edges and the nearby peaks stay local', () => {
  const cover = compileCover(chart.cover!);
  assert.ok(cover(755, 96).weight < 0.2);
  const surroundingWoods: Point[] = [
    [732, 98],
    [757, 80],
    [779, 98],
    [755, 116],
  ];
  for (const at of surroundingWoods) {
    assert.equal(cover(...at).kind, 'forest');
    assert.ok(cover(...at).weight > 0.8);
  }

  const relief = chartRelief(chart.ridges);
  assert.ok(relief(572, 99) > relief(620, 100) + 2);
  assert.ok(relief(756, 35) > relief(778, 39) + 2);
});

test('Sharktooth keeps its southeast shoulder and the channel facing Teirm', () => {
  const island = water.features.find((feature) => feature.id === 'sharktooth-coast')!;
  const marker = chart.source.geography.find((place) => place.id === 'sharktooth')!;
  assert.ok(island.distance(...marker.at) > 0);
  assert.ok(island.distance(125, 248) > 0);
  assert.ok(water.shoreDistance(134, 246) > 4);
});

test('Ceris reveals three huts and an elevated roof with the supporting trunk in view', () => {
  assert.equal(
    readingAt('chapter-19').approaches?.some((a) => a.place === 'ceris'),
    false,
  );
  const approach = readingAt('chapter-20').approaches?.find((a) => a.place === 'ceris')!;
  const { anchor, focus, site } = approach;
  assert.ok(anchor && focus && site);

  const [east, south] = chart.source.geography.find((p) => p.id === 'ceris')!.at;
  const scale = 0.16;
  const dry = (x: number, z: number) =>
    -water.shoreDistance(east + (x - anchor[0]) * scale, south + (z - anchor[1]) * scale) / scale;
  const relief = siteRelief(site, dry, 5.5, chart.palette.sea);
  const scene = buildSite(site, relief.bank, relief.level);
  scene.updateMatrixWorld(true);

  const roof = scene.getObjectByName('gable');
  const trunk = scene.getObjectByName('round');
  const deck = scene.getObjectByName('block');
  assert.ok(roof instanceof THREE.InstancedMesh && roof.count === 4);
  assert.ok(trunk instanceof THREE.InstancedMesh && deck instanceof THREE.InstancedMesh);

  const matrix = new THREE.Matrix4();
  const pitch = 0.66,
    distance = 90;
  const [x, z] = focus;
  const camera = new THREE.Vector3(
    x,
    relief.level(x, z) + 4 + distance * Math.cos(pitch),
    z + distance * Math.sin(pitch),
  );
  const firstHit = (mesh: THREE.InstancedMesh, point: THREE.Vector3) => {
    mesh.getMatrixAt(0, matrix);
    const direction = point.applyMatrix4(matrix).sub(camera).normalize();
    return new THREE.Raycaster(camera, direction).intersectObject(scene, true)[0];
  };
  for (const [mesh, point] of [
    [roof, new THREE.Vector3()],
    [deck, new THREE.Vector3(0, 0.1, 0.45)],
    [trunk, new THREE.Vector3(0, -0.15, 0.2)],
  ] as const) {
    const hit = firstHit(mesh, point);
    assert.equal(hit?.object, mesh);
    assert.equal(hit.instanceId, 0);
  }
});
