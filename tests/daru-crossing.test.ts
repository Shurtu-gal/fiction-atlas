import assert from 'node:assert/strict';
import test from 'node:test';
import { Raycaster, Texture, Vector3 } from 'three';
import { data } from '../series/malazan/facts.ts';
import type { Point } from '../engine/series/atlas-types.ts';
import { daruRoadHeight, daruScale, daruWharf } from '../series/malazan/scene/daru-art.ts';
import { buildSnapshot } from '../engine/reading/snapshots.ts';
import { buildRegionalTerrain } from '../series/malazan/scene/terrain-scene.ts';

const city = buildSnapshot(data, 'chapter-5').panels.find((p) => p.id === 'darujhistan')!;
const [x, z] = city.anchor!.at;
const origin: Point = [x - daruWharf[0] * daruScale, z - daruWharf[1] * daruScale];
const grid = { columns: 321, rows: 193, heights: new Array(321 * 193).fill(0) };
const { details, surface, height } = buildRegionalTerrain(
  city,
  origin,
  daruScale,
  grid,
  new Texture(),
  false,
);
surface.morphTargetInfluences![0] = 1;
const paving = details.getObjectByName('Paving')!;
function down(x: number, z: number) {
  return new Raycaster(new Vector3(x, 20, z), new Vector3(0, -1, 0));
}

test('the Maiten deck meets both banks, spans open water and carries the road to the gate', () => {
  const along = new Vector3(3, 0, 2).normalize();
  const across = new Vector3(-along.z, 0, along.x);
  for (let i = -12; i <= 12; i++) {
    const x = 22 + (i * along.x) / 3,
      z = 45 + (i * along.z) / 3;
    const ray = down(x, z);
    const bed = ray.intersectObject(surface)[0].point.y;
    const road = ray.intersectObject(paving)[0].point.y;
    assert.ok(Math.abs(road - daruRoadHeight(height, x, z)) < 0.025);
    assert.ok(road > Math.max(0, bed));
    if (Math.abs(i) === 12) assert.ok(bed > 0 && road - bed < 0.15);
    if (i === 0) assert.ok(bed < 0 && road > 1);
  }
  const waterway = new Raycaster(new Vector3(22, 0.4, 45).addScaledVector(across, -1.3), across, 0, 2.6);
  assert.equal(waterway.intersectObject(details).length, 0);
  for (const [x, z] of [
    [25.29, 47.65],
    [25.7, 48.27],
    [27, 48.5],
    [28.5, 48.1],
  ]) {
    assert.ok(down(x, z).intersectObject(paving)[0].point.y > height(x, z));
  }
});

test('the Maiten channel continues southwest beyond the bridge at street and basin scale', () => {
  for (const [x, z] of [
    [20, 59],
    [18.8, 62],
    [17.5, 65],
    [15, 68],
    [7, 72],
    [-20, 78],
    [-45, 81],
  ]) {
    assert.ok(height(x, z) < 0, 'dry river at ' + x + ',' + z);
  }
});

test('Two Ox Gate has headroom through the arch and tall piers at both sides', () => {
  const centre = new Vector3(27, height(27, 48.5) + 1.23, 48.5);
  const forward = new Vector3(1, 0, 0);
  const side = new Vector3(-forward.z, 0, forward.x);
  for (const offset of [-1.5, -0.6, 0, 0.6, 1.5]) {
    const from = centre.clone().addScaledVector(forward, -1.7).addScaledVector(side, offset);
    const hits = new Raycaster(from, forward, 0, 3.4).intersectObject(details);
    assert.equal(hits.length === 0, Math.abs(offset) < 1);
  }
  const arch = new Raycaster(centre, new Vector3(0, 1, 0)).intersectObject(details)[0];
  assert.ok(arch && arch.distance > 0.6 && arch.distance < 1.3);
});

test('trees and tier walls leave the full width of the uphill lane open', () => {
  const lane: Point[] = [
    [73.5, 27.2],
    [75, 31],
    [79, 38],
    [82, 42.5],
    [86, 47.5],
    [92.5, 49.55],
    [97.5, 49.25],
    [101, 48],
  ];
  for (let i = 1; i < lane.length; i++) {
    const [a, b] = lane[i - 1],
      [c, d] = lane[i],
      len = Math.hypot(c - a, d - b);
    const u = (c - a) / len,
      v = (d - b) / len;
    for (let s = 0; s < len; s += 1)
      for (const offset of [-0.5, 0, 0.5]) {
        const x = a + s * u - offset * v,
          z = b + s * v + offset * u;
        const hit = down(x, z).intersectObject(details)[0];
        assert.ok(!hit || hit.object === paving, `obstruction at ${x}, ${z}`);
      }
  }
});

test('both banks remain continuous between the bridge and the regional river', () => {
  let previous: number[] | undefined;
  for (let z = 43; z < 64; z += 0.2) {
    const wet = Array.from({ length: 201 }, (_, i) => 14 + i * 0.06).filter((x) => height(x, z) < 0);
    assert.ok(wet.length > 30, 'narrow or missing channel at ' + z);
    const banks = [wet[0], wet.at(-1)!];
    if (previous)
      for (const [i, x] of banks.entries())
        assert.ok(
          Math.abs(x - previous[i]) <= 0.35,
          'abrupt bank at ' + z + ' ' + banks + ' from ' + previous,
        );
    previous = banks;
  }
});

test('the rendered Maiten banks have no mesh step at the bend south of the bridge', () => {
  let previous: number[] | undefined;
  for (let z = 51; z <= 53.25; z += 0.125) {
    const banks = [-1, 1].map((side) => {
      const ray = new Raycaster(new Vector3(19.9, 0, z), new Vector3(side, 0, 0), 0, 5);
      const bank = ray.intersectObject(surface)[0];
      assert.ok(bank, 'missing rendered bank at ' + z);
      return bank.point.x;
    });
    if (previous)
      for (const [i, x] of banks.entries()) {
        assert.ok(
          Math.abs(x - previous[i]) < 0.18,
          'stepped rendered bank at ' + z + ' ' + banks + ' from ' + previous,
        );
      }
    previous = banks;
  }
});
