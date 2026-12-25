import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Mesh } from 'three';
import { architectureSurface as surface } from '../assets/architecture/micro-surfaces.ts';
import { buildCoral, coralHeight } from '../series/malazan/scene/coral-art.ts';
import { chartWater } from '../series/malazan/water-world.ts';
import { worldWaterNoise } from '../series/malazan/water-world-controls.ts';

let seed = 460917;
const water = chartWater(
  () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296,
  worldWaterNoise,
);
// Match the vector coastline behind the local raster and its near-shore grade.
function baseline(x: number, z: number) {
  const scale = 0.085;
  const d = -water.shoreDistance(744 + (x - 76) * scale, 250 + (z - 53) * scale) / scale;
  return d < 0 ? Math.max(-2.8, d * 0.38) : Math.min(2.8, 1.18 * (1 - Math.exp(-d / 3.5)) + d * 0.042);
}

function plan(later: boolean) {
  const height = (x: number, z: number) => coralHeight(x, z, baseline(x, z), later);
  const houses: Parameters<Parameters<typeof buildCoral>[1]>[] = [];
  const group = buildCoral(height, (...house) => houses.push(house), later);
  return { group, houses, height };
}
const early = plan(false);
const late = plan(true);

function batch(city: Group, name: string) {
  const mesh = city.getObjectByName(name);
  assert.ok(mesh instanceof Mesh, name);
  const position = mesh.geometry.getAttribute('position');
  const normal = mesh.geometry.getAttribute('normal');
  const architecture = mesh.geometry.getAttribute('architecture');
  return { position, normal, architecture };
}

test('the sheltered cut joins the bay and the earlier high court has a sea-facing cliff', () => {
  assert.ok(baseline(61, 50) > 0);
  for (const { height } of [early, late]) {
    for (let z = 50; z <= 63; z += 0.25) assert.ok(height(61 + 0.25 * (z - 50), z) < 0);
    assert.equal(height(80, 65), baseline(80, 65));
    assert.equal(height(130, 16), baseline(130, 16));
    assert.ok(height(53, 49) > 0.24 && height(71, 54) > 0.24);
  }
  assert.ok(early.height(89.5, 50.6) - baseline(89.5, 50.6) > 4);
  assert.ok(early.height(89.5, 52.0) - early.height(89.5, 56.8) > 4);
  assert.ok(early.height(89.5, 50.6) > late.height(89.5, 50.6) + 1);
});

test('Coral keeps waterfront buildings and western woods in both plans and gates the eastern works', () => {
  for (const { group, houses, height } of [early, late]) {
    assert.ok(group.getObjectByName('Western forest'));
    assert.ok(houses.length > 60);
    assert.ok(houses.every(([lot]) => height(lot.x, lot.z) > 0.24));
    const { position } = batch(group, 'Harbour masonry');
    for (let i = 0; i < position.count; i++) {
      assert.ok(position.getX(i) >= 44 && position.getX(i) < 76);
      assert.ok(position.getZ(i) > 45 && position.getZ(i) < 61);
    }
  }
  assert.ok(early.group.getObjectByName('Northern curtain'));
  assert.ok(early.group.getObjectByName('High court'));
  assert.equal(early.group.getObjectByName('Eastern curtain'), undefined);
  assert.equal(early.group.getObjectByName('Lower quarter masonry'), undefined);
  assert.equal(late.group.getObjectByName('Northern curtain'), undefined);
  assert.ok(late.group.getObjectByName('Eastern curtain'));
  assert.ok(late.group.getObjectByName('Lower quarter masonry'));
  assert.ok(early.houses.some(([lot, roof]) => roof === 'tower' && lot.z >= 49));
  assert.ok(late.houses.every(([lot]) => Math.hypot((lot.x - 88.8) / 5.55, (lot.z - 49.4) / 3.75) > 1));
});

test('the later east road passes between wall ends and continues along dry ground', () => {
  const road = batch(late.group, 'Coral lanes').position;
  const wall = batch(late.group, 'Eastern curtain').position;
  let departure = false,
    northEdge = false,
    southEdge = false;
  for (let i = 0; i < road.count; i++) {
    const x = road.getX(i),
      z = road.getZ(i);
    assert.ok(late.height(x, z) >= 0.129);
    departure ||= x > 124 && z > 39;
    northEdge ||= Math.abs(x - 114) < 0.36 && z > 39 && z < 39.5;
    southEdge ||= Math.abs(x - 114) < 0.36 && z > 40.5 && z < 41;
  }
  assert.ok(departure && northEdge && southEdge);
  let coastReturn = false;
  for (let i = 0; i < wall.count; i++) {
    const x = wall.getX(i),
      z = wall.getZ(i);
    coastReturn ||= z > 49 && wall.getY(i) - late.height(x, z) > 2;
    assert.ok(Math.abs(x - 114) > 1 || Math.abs(z - 40) > 0.52);
  }
  assert.ok(coastReturn);
});

test('the city supplies textured civic surfaces and timber decks above the bay', () => {
  for (const { group, height } of [early, late]) {
    const names = ['Coral lanes', 'Harbour masonry', 'Harbour timber'];
    const finishes = [[surface.paving], [surface.masonry, surface.paving], [surface.timber]];
    for (const [j, name] of names.entries()) {
      const { position, architecture } = batch(group, name);
      assert.equal(position.count, architecture.count);
      const collected = new Set<number>();
      for (let i = 0; i < architecture.count; i += 3) {
        const finish = architecture.getZ(i);
        assert.equal(architecture.getZ(i + 1), finish);
        assert.equal(architecture.getZ(i + 2), finish);
        const u = architecture.getX(i),
          v = architecture.getY(i);
        const area =
          (architecture.getX(i + 1) - u) * (architecture.getY(i + 2) - v) -
          (architecture.getX(i + 2) - u) * (architecture.getY(i + 1) - v);
        assert.ok(Math.abs(area) > 1e-8);
        collected.add(finish);
      }
      assert.deepEqual(collected, new Set(finishes[j]));
    }
    const timber = batch(group, 'Harbour timber');
    let decking = 0;
    for (let i = 0; i < timber.position.count; i++) {
      const x = timber.position.getX(i),
        y = timber.position.getY(i),
        z = timber.position.getZ(i);
      if (timber.normal.getY(i) > 0.99 && height(x, z) < -0.28 && y > 0.31) decking++;
    }
    assert.ok(decking > 20);
  }
});
