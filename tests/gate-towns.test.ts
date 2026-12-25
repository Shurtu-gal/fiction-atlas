import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Mesh, Raycaster, Vector3 } from 'three';
import { architectureSurface as finish } from '../assets/architecture/micro-surfaces.ts';
import type { Point } from '../engine/series/atlas-types.ts';
import { geography } from '../series/malazan/geography.ts';
import { buildGateTown, gateTownHeight } from '../series/malazan/scene/gate-towns.ts';
import { chartWater } from '../series/malazan/water-world.ts';
import { worldWaterNoise } from '../series/malazan/water-world-controls.ts';

let seed = 460917;
const chart = chartWater(
  () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296,
  worldWaterNoise,
);
const scale = 0.125;

function city(id: 'aren' | 'saltoan') {
  const { at } = geography.find((place) => place.id === id)!;
  const origin: Point = [at[0] - 60 * scale, at[1] - 45 * scale];
  const nearby = chart.features.filter(
    ({ bounds }) =>
      bounds.right > origin[0] - 2 &&
      bounds.left < origin[0] + 132 * scale &&
      bounds.bottom > origin[1] - 2 &&
      bounds.top < origin[1] + 110 * scale,
  );
  const coast = nearby.filter((feature) => feature.kind === 'coast');
  const water = nearby.filter((feature) => ['river', 'inlet', 'lake'].includes(feature.kind));
  const shoreline = (x: number, z: number) => {
    const point: Point = [origin[0] + x * scale, origin[1] + z * scale];
    return (
      Math.min(
        Math.max(...coast.map((feature) => feature.distance(...point))),
        -Math.max(...water.map((feature) => feature.distance(...point))),
      ) / scale
    );
  };
  // Use the same chart shoreline controls and shelf as the close-up renderer.
  const height = (x: number, z: number) => {
    const d = shoreline(x, z);
    const grade = 1.85 + 0.43 * Math.sin(x * 0.11 + z * 0.03) * Math.sin(z * 0.14);
    const shelf = d < 0 ? d * 0.38 : 1.18 * (1 - Math.exp(-d / 3.5)) + d * 0.042;
    return gateTownHeight(id, x, z, Math.max(-2.8, Math.min(grade, shelf)));
  };
  const plots: { center: Point; points: Point[] }[] = [];
  const group = buildGateTown(id, height, ({ x, z, width, depth }, _roof, project) => {
    const points = [-1, 0, 1].flatMap((a) =>
      [-1, 0, 1].map((b) => project([x + a * (width / 2 + 0.37), z + b * (depth / 2 + 0.37)])),
    );
    plots.push({ center: [x, z], points });
  });
  function mesh(name: string) {
    const object = group.getObjectByName(name);
    assert.ok(object instanceof Mesh, name);
    return object;
  }
  return { height, group, plots, mesh };
}
const aren = city('aren');
const saltoan = city('saltoan');

const down = (x: number, z: number) => new Raycaster(new Vector3(x, 20, z), new Vector3(0, -1, 0));

test('Aren distinguishes the remote road arch, twin city towers and open caravan concourse', () => {
  const remote = aren.mesh('Balahn road arch');
  const cityGate = aren.mesh('Twin towers at the north gates');
  assert.ok(new Box3().setFromObject(remote).max.z < new Box3().setFromObject(cityGate).min.z - 20);
  const x = 55 + 0.145 * 31.5;
  const [passage] = down(x, 31.5).intersectObject(cityGate);
  assert.ok(passage && passage.point.y > aren.height(x, 31.5) + 2.5);
  const through = new Raycaster(new Vector3(x, aren.height(x, 31.5) + 0.76, 29), new Vector3(0, 0, 1), 0, 5);
  assert.equal(through.intersectObject(cityGate).length, 0);
  assert.equal(through.intersectObject(aren.mesh('Aren curtain wall')).length, 0);
  assert.ok(down(x, 39.2).intersectObject(aren.mesh('North gate caravan concourse')).length);
  assert.ok(aren.plots.length >= 100);
  assert.ok(aren.plots.every(({ center: [a, b] }) => Math.abs(a - x) > 7.85 || Math.abs(b - 39.2) > 4.65));
});

test('Aren Way has a first-third descent, paired ditches and cedar banks, with hills east of it', () => {
  const x = (z: number) => 55 + 0.145 * z;
  const level = (offset: number, z: number) => gateTownHeight('aren', x(z) + offset, z, 2);
  assert.ok(level(0, 4) - level(0, 14) > 1.7);
  for (const side of [-1, 1]) {
    assert.ok(level(0, 17) > level(side * 2.65, 17));
    assert.ok(level(side * 4.05, 17) > level(side * 2.65, 17));
  }
  assert.ok(aren.group.getObjectByName('Cedars on the Aren Way banks'));
  assert.ok(gateTownHeight('aren', 75, 25.3, 2) > 6);
  assert.equal(gateTownHeight('aren', 75, 25.3, -0.2), -0.2);
});

test('Aren harbour decks reach open water while urban plots stay dry', () => {
  const quay = aren.mesh('Aren harbour quay and landings');
  const { position, architecture, normal } = quay.geometry.attributes;
  const afloat = Array.from({ length: position.count }, (_, i) => i).some(
    (i) =>
      architecture.getZ(i) === finish.timber &&
      normal.getY(i) > 0.95 &&
      position.getY(i) > 0.3 &&
      aren.height(position.getX(i), position.getZ(i)) < -0.15,
  );
  assert.ok(afloat);
  for (const { points } of aren.plots) assert.ok(points.every((p) => aren.height(...p) > 0.12));
});

test('Saltoan has a traversable arched causeway into Sunset Gate and low, sloped walls', () => {
  const bridge = saltoan.mesh('Korselan Canal stone causeway');
  assert.ok(saltoan.height(46, 35) < -0.3);
  assert.ok(saltoan.height(54, 35) > 0.5);
  const [hit] = down(46, 35).intersectObject(bridge);
  assert.ok(hit && hit.point.y > 1);
  const channel = new Raycaster(new Vector3(46, 0.22, 31), new Vector3(0, 0, 1), 0, 8);
  assert.equal(channel.intersectObject(bridge).length, 0);
  assert.ok(down(55, 35).intersectObject(saltoan.mesh('Sunset and Sunrise gates')).length);
  assert.ok(down(87.5, 39).intersectObject(saltoan.mesh('Sunset and Sunrise gates')).length);
  const walls = saltoan.mesh('Low battered walls of Saltoan');
  assert.equal(down(55, 35).intersectObject(walls).length, 0);
  const { position, normal } = walls.geometry.attributes;
  assert.ok(
    Array.from({ length: position.count }, (_, i) => i).some(
      (i) => normal.getY(i) > 0.22 && normal.getY(i) < 0.4,
    ),
  );
});

test('Saltoan and Waytown sit north of Catlin, with river road, dyke and reeds in sequence', () => {
  assert.ok(saltoan.plots.length >= 55, `Expected a built-up town, got ${saltoan.plots.length} houses`);
  assert.ok(saltoan.plots.some(({ center: [x] }) => x > 90));
  for (const { points } of saltoan.plots) {
    for (const [x, z] of points) {
      assert.ok(saltoan.height(x, z) > 0.12);
      assert.ok(z < 51);
    }
  }
  const x = 109,
    river = 72;
  assert.ok(saltoan.height(x, river) < -0.24);
  const roads = saltoan.mesh('Saltoan streets and the river road');
  assert.ok(down(x, 50.73).intersectObject(roads).length);
  const dyke = new Box3().setFromObject(saltoan.mesh('Catlin floodplain dyke'));
  assert.ok(dyke.min.z > 59);
  assert.ok(new Box3().setFromObject(saltoan.mesh('Floodplain reeds')).min.z > dyke.min.z + 4);
});

test('gate town mesh batches carry whole-triangle shared architecture finish tags', () => {
  for (const { group } of [aren, saltoan]) {
    const finishes = new Set<number>();
    for (const object of group.children) {
      if (!(object instanceof Mesh)) continue;
      const { position, architecture } = object.geometry.attributes;
      assert.equal(architecture.count, position.count);
      assert.equal(architecture.itemSize, 4);
      assert.ok(architecture.array.every(Number.isFinite));
      for (let i = 0; i < architecture.count; i += 3) {
        assert.equal(architecture.getZ(i), architecture.getZ(i + 1));
        assert.equal(architecture.getZ(i), architecture.getZ(i + 2));
        finishes.add(architecture.getZ(i));
      }
    }
    for (const tag of [finish.paving, finish.masonry, finish.timber]) assert.ok(finishes.has(tag));
  }
});
