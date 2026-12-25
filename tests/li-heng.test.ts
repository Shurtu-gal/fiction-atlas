import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, Raycaster, Texture, Vector3 } from 'three';
import { architectureSurface as surface } from '../assets/architecture/micro-surfaces.ts';
import type { Point } from '../engine/series/atlas-types.ts';
import { waterLineDistance } from '../engine/terrain/water.ts';
import { geography } from '../series/malazan/geography.ts';
import { buildLiHeng } from '../series/malazan/scene/li-heng-art.ts';
import { buildRegionalTerrain } from '../series/malazan/scene/terrain-scene.ts';
import { channelGuide } from '../series/malazan/water-world.ts';

const city = geography.find(({ id }) => id === 'li-heng')!;
const scale = 0.125;
const origin: Point = [city.at[0] - 60 * scale, city.at[1] - 45 * scale];
const river = channelGuide('idryn-river');
const columnCount = 560;
const coast = {
  columns: columnCount,
  rows: columnCount,
  heights: Array.from({ length: columnCount ** 2 }, (_, i) => {
    const x = origin[0] + (((i % columnCount) - 159.5) / 2) * scale;
    const z = origin[1] + ((Math.floor(i / columnCount) - 189.5) / 2) * scale;
    return (waterLineDistance(river, x, z) - 0.34) / scale;
  }),
};
const parent = { columns: 321, rows: 193, heights: Array(321 * 193).fill(0.21) };
const { height } = buildRegionalTerrain(
  { id: city.id, name: city.name, geography: city, schematicTown: true, terrain: [] },
  origin,
  scale,
  parent,
  new Texture(),
  false,
  coast,
);
const lots: Point[][] = [];
const plan = buildLiHeng(height, ({ x, z, width, depth }, _roof, project) => {
  lots.push(
    [-1, 0, 1].flatMap((a) =>
      [-1, 0, 1].map((b) => project([x + a * (width / 2 + 0.37), z + b * (depth / 2 + 0.37)])),
    ),
  );
});

function part(name: string) {
  const mesh = plan.getObjectByName(name);
  assert.ok(mesh instanceof Mesh, name);
  return mesh;
}
function down(x: number, z: number) {
  return new Raycaster(new Vector3(x, 20, z), new Vector3(0, -1, 0));
}
function riverAt(x: number) {
  let deepest = 28;
  for (let z = 28.1; z < 65; z += 0.1) {
    if (height(x, z) < height(x, deepest)) deepest = z;
  }
  assert.ok(height(x, deepest) < -0.3, 'No Idryn water at ' + x);
  return deepest;
}

test('the three rounds remain readable around the dry city, with an entrance through the northern curtain', () => {
  const walls = part('Three rounds of Li Heng');
  for (const r of [9.3, 22, 36]) {
    const angle = -1.15;
    const x = 60 + r * Math.cos(angle),
      z = 51 + r * 0.91 * Math.sin(angle);
    const [hit] = down(x, z).intersectObject(walls);
    assert.ok(hit && hit.point.y > height(x, z) + 2, 'missing round of radius ' + r);
  }
  const north = -Math.PI / 2 + 0.067;
  const x = 60 + 36 * Math.cos(north),
    z = 51 + 36 * 0.91 * Math.sin(north);
  const path = new Raycaster(new Vector3(x, height(x, z) + 0.76, z - 2), new Vector3(0, 0, 1), 0, 4);
  assert.equal(path.intersectObject(walls).length, 0);
  assert.equal(path.intersectObject(part('Landward gates')).length, 0);
  assert.ok(down(x, z).intersectObject(part('Landward gates')).length);
  assert.ok(down(x, z).intersectObject(part('Grand Trader Road and round streets')).length);
});

test('crossings span the chart Idryn and preserve openings above the water', () => {
  const works = part('Idryn crossings and river gates');
  for (const x of [33, 45, 55, 65, 75, 88]) {
    const z = riverAt(x);
    assert.ok(height(x, z) < 0);
    const [bridge] = down(x, z).intersectObject(works);
    assert.ok(bridge && bridge.point.y > 0.75, 'missing bridge at ' + x);
    const upstream = new Raycaster(new Vector3(x - 1.4, 0.26, z), new Vector3(1, 0, 0), 0.01, 2.8);
    assert.equal(upstream.intersectObject(works).length, 0, 'blocked channel at ' + x);
  }
});

test('lots and civic buildings sit on dry ground while raised wharf decks reach the river', () => {
  assert.ok(lots.length >= 50);
  assert.ok(lots.some((points) => points[4][1] < riverAt(points[4][0])));
  assert.ok(lots.some((points) => points[4][1] > riverAt(points[4][0])));
  for (const outline of lots) {
    assert.ok(
      outline.every(([x, z]) => height(x, z) > 0.12),
      'wet house footprint',
    );
  }
  for (const name of ['Inner Palace', 'City Temple']) {
    const position = part(name).geometry.getAttribute('position');
    for (let index = 0; index < position.count; index++) {
      assert.ok(height(position.getX(index), position.getZ(index)) > 0.1);
    }
  }
  const wharf = part('Timber wharves').geometry;
  const positions = wharf.getAttribute('position');
  const normals = wharf.getAttribute('normal');
  assert.ok(
    Array.from({ length: positions.count }, (_, i) => i).some(
      (i) =>
        normals.getY(i) > 0.99 && positions.getY(i) > 0.4 && height(positions.getX(i), positions.getZ(i)) < 0,
    ),
  );
});

test('Li Heng adds tagged stone, roof tile, paving and timber for the city materials', () => {
  const finishes = new Set<number>();
  for (const object of plan.children) {
    assert.ok(object instanceof Mesh);
    const samples = object.geometry.getAttribute('architecture');
    const points = object.geometry.getAttribute('position');
    assert.equal(samples.count, points.count);
    assert.equal(samples.itemSize, 4);
    assert.ok(samples.array.every(Number.isFinite));
    for (let i = 0; i < samples.count; i += 3) {
      assert.equal(samples.getZ(i), samples.getZ(i + 1));
      assert.equal(samples.getZ(i), samples.getZ(i + 2));
      finishes.add(samples.getZ(i));
    }
  }
  for (const finish of [surface.masonry, surface.paving, surface.tile, surface.timber])
    assert.ok(finishes.has(finish));
});
