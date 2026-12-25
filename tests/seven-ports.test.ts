import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, Raycaster, Vector3, type Group } from 'three';
import { architectureSurface as finish } from '../assets/architecture/micro-surfaces.ts';
import type { Point } from '../engine/series/atlas-types.ts';
import { geography } from '../series/malazan/geography.ts';
import { buildSevenPort, portRise } from '../series/malazan/scene/seven-ports.ts';
import { chartWater } from '../series/malazan/water-world.ts';
import { worldWaterNoise } from '../series/malazan/water-world-controls.ts';

let seed = 460917;
const water = chartWater(
  () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296,
  worldWaterNoise,
);

function plan(id: 'hissar' | 'ehrlitan', anchor: Point, scale: number) {
  const {
    at: [east, south],
  } = geography.find((city) => city.id === id)!;
  // The same signed shoreline and near-water grade used by the city coast height sampler.
  const height = (x: number, z: number) => {
    const distance =
      -water.shoreDistance(east + (x - anchor[0]) * scale, south + (z - anchor[1]) * scale) / scale;
    if (distance < 0) return Math.max(-2.8, distance * 0.38);
    const shelf = 1.18 * (1 - Math.exp(-distance / 3.5)) + distance * 0.042;
    return Math.min(3.2, shelf) + portRise(id, x, z);
  };
  const lots: Parameters<Parameters<typeof buildSevenPort>[2]>[] = [];
  const group = buildSevenPort(id, height, (...lot) => lots.push(lot));
  return { group, height, lots };
}
const hissar = plan('hissar', [73, 47], 0.1);
const ehrlitan = plan('ehrlitan', [76, 47], 0.125);

function piece(group: Group, name: string) {
  const mesh = group.getObjectByName(name);
  assert.ok(mesh instanceof Mesh, name);
  return mesh;
}
function hits(mesh: Mesh, x: number, z: number) {
  return new Raycaster(new Vector3(x, 32, z), new Vector3(0, -1, 0)).intersectObject(mesh);
}

test('Hissar has a straight avenue with trees, open gardens and sloping market lanes beneath the palace', () => {
  const { group, height, lots } = hissar;
  const streets = piece(group, 'Dryjhna Colonnade and streets');
  const palace = piece(group, 'Palace wall and court');
  for (const x of [33.83, 44.65, 55.58, 66.39, 76.86])
    assert.ok(hits(streets, x, 47).length, `avenue at ${x}`);
  assert.ok(hits(streets, 18.8, 48.34).length, 'dry approach track');
  assert.ok(!hits(streets, 18.8, 49.1).length, 'the approach narrows');
  assert.ok(group.getObjectByName('Colonnade and garden trees'));
  assert.ok(piece(group, 'Market awnings').castShadow);
  assert.ok(piece(group, 'Cobbled street gutters'));
  for (const [x, z] of [
    [37, 42],
    [44, 42.6],
    [37, 51.3],
    [44, 51.9],
    [51, 51.1],
  ]) {
    assert.ok(hits(piece(group, 'Estate gardens'), x + 0.58, z + 0.47).length, 'open plot beside the avenue');
    assert.ok(
      !lots.some(([lot]) => Math.abs(lot.x - x) < 2.5 && Math.abs(lot.z - z - 1.16) < 0.35),
      'garden remains open',
    );
  }
  const court = hits(palace, 54, 25.65)[0];
  assert.ok(court && court.point.y > height(64, 37) + 2.8);
  assert.ok(
    height(53, 35) - height(74, 39) > 1.25,
    'the covered shop lane slopes down from the palace quarter',
  );
});

test('Ehrlitan ramps reach the broad, raised precinct and the inland road passes through the eastern gate', () => {
  const { group, height } = ehrlitan;
  const streets = piece(group, 'Jen’rahb ramps and streets');
  const positions = [
    [29, 48],
    [44, 42],
    [56, 38],
    [63.1, 43.55],
  ] as const;
  const levels = positions.map(([x, z]) => hits(streets, x, z)[0].point.y);
  assert.ok(levels.every((y, i) => !i || y > levels[i - 1] + 0.6));
  const summit = [
    [61, 44],
    [65, 44],
    [69, 45],
    [65, 49],
  ].map(([x, z]) => portRise('ehrlitan', x, z));
  assert.ok(Math.max(...summit) - Math.min(...summit) < 1.15);
  assert.ok(Math.min(...summit) > 7);
  const precinct = piece(group, 'Jen’rahb precinct and eastern gate');
  const wall = precinct.geometry.getAttribute('position');
  const tops = new Set<number>();
  for (let i = 0; i < wall.count; i++) if (wall.getX(i) < 73 && wall.getY(i) > 11) tops.add(wall.getY(i));
  assert.ok(tops.size > 15, 'the summit retains an uneven skyline');
  const gate = hits(precinct, 91.8, 46)[0];
  assert.ok(gate && gate.point.y > height(91.8, 46) + 1.8);
  const lane = new Raycaster(new Vector3(90.35, height(91.8, 46) + 0.83, 46), new Vector3(1, 0, 0), 0, 3);
  assert.equal(lane.intersectObject(precinct).length, 0, 'gate passage is open');
  assert.ok(hits(streets, 112, 48).length, 'inland road beyond the gate');
});

test('both towns keep buildings and streets on dry ground beside timber landings', () => {
  for (const [settlement, roads, waterward] of [
    [hissar, 'Dryjhna Colonnade and streets', 1],
    [ehrlitan, 'Jen’rahb ramps and streets', -1],
  ] as const) {
    const { group, height, lots } = settlement;
    assert.ok(lots.length >= 110);
    const pad = 0.3;
    for (const [{ x, z, width, depth }, , project] of lots) {
      for (const a of [-1, 0, 1])
        for (const b of [-1, 0, 1]) {
          const p = project([x + a * (width / 2 + pad), z + b * (depth / 2 + pad)]);
          assert.ok(height(...p) > 0.14, `wet lot at ${p}`);
        }
    }
    for (const name of ['Stone quays', roads]) {
      const road = piece(group, name).geometry.getAttribute('position');
      for (let i = 0; i < road.count; i++) assert.ok(height(road.getX(i), road.getZ(i)) > 0.14);
    }
    const dock = piece(group, 'Timber landings').geometry;
    const deck = dock.getAttribute('position'),
      normals = dock.getAttribute('normal');
    let aboveWater = 0;
    for (let i = 0; i < deck.count; i++) {
      const x = deck.getX(i),
        z = deck.getZ(i);
      if (normals.getY(i) > 0.99 && deck.getY(i) > 0.42 && height(x, z) < -0.26) {
        assert.ok(waterward * (x - 53) > 0);
        aboveWater++;
      }
    }
    assert.ok(aboveWater > 25);
    for (const mesh of group.children.filter((child): child is Mesh => child instanceof Mesh)) {
      const samples = mesh.geometry.getAttribute('architecture');
      assert.equal(samples.count, mesh.geometry.getAttribute('position').count);
      assert.ok(samples.array.every(Number.isFinite));
      const tags = new Set<number>();
      for (let i = 0; i < samples.count; i += 3) {
        assert.equal(samples.getZ(i), samples.getZ(i + 1));
        assert.equal(samples.getZ(i), samples.getZ(i + 2));
        tags.add(samples.getZ(i));
      }
      if (mesh.name === 'Stone quays') assert.deepEqual(tags, new Set([finish.masonry, finish.paving]));
      if (mesh.name === 'Timber landings') assert.deepEqual(tags, new Set([finish.timber]));
    }
  }
});
