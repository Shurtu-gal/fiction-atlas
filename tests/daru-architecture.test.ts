import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, Raycaster, Texture, Vector3 } from 'three';
import { data } from '../series/malazan/facts.ts';
import { daruScale, daruWharf } from '../series/malazan/scene/daru-art.ts';
import { composeMap } from '../engine/reading/geographic-atlas.ts';
import { geography } from '../series/malazan/geography.ts';
import { physicalSheets, storyLayers } from '../series/malazan/physical-sheets.ts';
import { buildSnapshot } from '../engine/reading/snapshots.ts';
import { buildRegionalTerrain } from '../series/malazan/scene/terrain-scene.ts';

function city(checkpoint: string) {
  const panel = composeMap(
    geography,
    physicalSheets(data),
    storyLayers(buildSnapshot(data, checkpoint)),
  ).panels.find((p) => p.id === 'darujhistan')!;
  const [x, z] = panel.anchor!.at;
  const ground = buildRegionalTerrain(
    panel,
    [x - daruWharf[0] * daruScale, z - daruWharf[1] * daruScale],
    daruScale,
    { columns: 321, rows: 193, heights: Array(321 * 193).fill(0) },
    new Texture(),
    false,
  );
  return { panel, ...ground };
}
const physical = city('start');
const batches = physical.details.children.filter((child): child is Mesh => child instanceof Mesh);
const down = (x: number, z: number) =>
  new Raycaster(new Vector3(x, 40, z), new Vector3(0, -1, 0)).intersectObjects(batches, false)[0];

test('a continuous working pier crosses the waterline and meets the uphill street', () => {
  assert.ok(physical.height(52, 24) < 0 && physical.height(52, 32) > 0);
  let last = 0;
  for (const [a, b, c, d] of [
    [52, 24, 52, 32],
    [52, 32, 55, 33],
    [55, 33, 58, 36],
    [58, 36, 67, 33],
    [67, 33, 75, 30],
    [75, 30, 75, 31],
    [75, 31, 79, 38],
    [79, 38, 82, 42.4],
    [82, 42.4, 86, 47.5],
    [86, 47.5, 92.5, 49.6],
  ]) {
    const n = Math.ceil(Math.hypot(c - a, d - b) * 3);
    for (let i = 0; i <= n; i++) {
      const x = a + ((c - a) * i) / n,
        z = b + ((d - b) * i) / n,
        hit = down(x, z);
      assert.ok(
        hit && hit.point.y > 0 && hit.point.y > physical.height(x, z) - 0.02,
        'missing dry surface at ' + [x, z],
      );
      assert.ok(!last || Math.abs(last - hit.point.y) < 0.3, 'step or obstruction at ' + [x, z]);
      last = hit.point.y;
    }
  }
  assert.ok(last > 6, 'the gates lead into a raised district');
});

test('the summit has a broad vaulted roof above the neighbouring turrets and an open lantern', () => {
  const floor = physical.height(90, 38);
  for (const x of [88, 92]) {
    const roof = down(x, 38);
    assert.equal(roof.object.name, 'Tile');
    assert.ok(roof.point.y > floor + 6, 'the main roof clears the side domes');
  }
  const ray = new Raycaster(new Vector3(90, floor + 9.2, 36), new Vector3(0, 0, 1), 0, 4);
  assert.equal(ray.intersectObjects(batches, false).length, 0, 'through opening in the lantern');
  assert.ok(down(90, 38).point.y > floor + 10, 'the lantern cap rises above the opening');
});

test('the public roofline stays fixed when Chapter 5 releases the wharf sightline', () => {
  const chapter = city('chapter-5');
  assert.equal(physical.panel.sightline, undefined);
  assert.deepEqual(chapter.panel.sightline?.from, daruWharf);
  for (const batch of batches) {
    const other = chapter.details.getObjectByName(batch.name) as Mesh;
    assert.deepEqual(
      other.geometry.getAttribute('position').array,
      batch.geometry.getAttribute('position').array,
      batch.name,
    );
  }
});

test('a roofed arcade at the quay leaves an open loading walk between the piers', () => {
  const y = physical.height(63, 30.5) + 0.62;
  const openings = (x: number) =>
    new Raycaster(new Vector3(x, y, 29.7), new Vector3(0, 0, 1), 0, 0.95).intersectObjects(batches, false);
  assert.ok(openings(60.6).length > 0 && openings(65.2).length > 0, 'the gallery is supported at both ends');
  assert.equal(openings(62.9).length, 0, 'the centre is open below the arch');
  assert.equal(down(62.9, 30.45).object.name, 'Tile');
});

test('streets pass through the tier walls with carriage clearance and a stone lintel', () => {
  for (const [x, z, a, b] of [
    [51, 56, -0.08, -1],
    [64, 53, -0.2, -1],
    [91, 62, -1, -0.5],
    [111, 45, -1, 0.165],
    [40, 52, 1, -0.7],
    [67, 71, -0.15, -1],
    [26, 68, 1, -0.8],
  ]) {
    const v = new Vector3(a, 0, b).normalize();
    const center = new Vector3(x, physical.height(x, z) + 1.05, z);
    const road = new Raycaster(center.clone().addScaledVector(v, -1.1), v, 0, 2.2);
    assert.equal(road.intersectObjects(batches, false).length, 0, 'blocked road at ' + [x, z]);
    const lintel = new Raycaster(center, new Vector3(0, 1, 0), 0, 1.7).intersectObjects(batches, false)[0];
    assert.equal(lintel?.object.name, 'Limestone', 'missing gate at ' + [x, z]);
  }
});

test('the upper market roof spans an open court with a pier on either side', () => {
  const floor = physical.height(71, 62);
  const across = (x: number) =>
    new Raycaster(new Vector3(x, floor + 0.95, 59), new Vector3(0, 0, 1), 0, 6).intersectObjects(
      batches,
      false,
    );
  assert.equal(across(71).length, 0, 'an open passage links both sides of the court');
  assert.ok(across(69.35).length > 1 && across(72.65).length > 1, 'both flanks support the roof');
  assert.equal(down(71, 62).object.name, 'Tile');
});

test('the street bridges on the Foss carry their paving on stone arches over open water', () => {
  for (const [z, slope] of [
    [43 + 20 / 11, -5 / 11],
    [48, -2 / 3],
    [57 + 3 / 8, 1 / 8],
    [62.8, -0.2],
  ]) {
    const ray = (x: number) =>
      new Raycaster(
        new Vector3(x, 0.03, z + slope * (x - 46)),
        new Vector3(0, 1, 0),
        0,
        2.2,
      ).intersectObjects(batches, false)[0];
    const soffit = ray(46);
    assert.equal(soffit.object.name, 'Limestone');
    assert.ok(soffit.point.y > 0.5, 'open channel below the vault');
    assert.ok(soffit.point.y > ray(46.8).point.y + 0.11, 'vault descends toward the bank');
  }
});

test('the outer piers of the market stand fully on its raised floor', () => {
  const floor = physical.height(71, 62);
  const ground = (x: number, z: number) =>
    new Raycaster(new Vector3(x, floor + 0.9, z), new Vector3(0, -1, 0), 0, 1.6).intersectObjects(
      batches,
      false,
    )[0].point.y;
  const sill = ground(71, 62);
  for (const x of [69.26, 72.74])
    for (const z of [60.93, 63.07])
      assert.ok(Math.abs(ground(x, z) - sill) < 0.01, 'unsupported edge at ' + [x, z]);
});
