import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, Raycaster, Vector3 } from 'three';
import { data } from '../series/malazan/facts.ts';
import { physicalSheets } from '../series/malazan/physical-sheets.ts';
import type { Point } from '../engine/series/atlas-types.ts';
import { buildCityArt } from '../series/malazan/scene/city-art.ts';
import { buildSnapshot } from '../engine/reading/snapshots.ts';
import { signedDistance } from '../series/malazan/scene/terrain-scene.ts';

const terrain = physicalSheets(data).genabaris.terrain;
const land = terrain.find(({ tone }) => tone === 'land');
assert.ok(land);
const shore = land.shape;
const height = (x: number, z: number) => Math.max(-2.5, Math.min(1.7, signedDistance(shore, x, z) * 0.25));

function geometry(city: ReturnType<typeof buildCityArt>, name: string) {
  const part = city.getObjectByName(name);
  assert.ok(part instanceof Mesh, name + ' is drawn');
  return part;
}

function samples(part: Mesh) {
  const position = part.geometry.getAttribute('position');
  return Array.from({ length: position.count }, (_, index) => ({
    x: position.getX(index),
    y: position.getY(index),
    z: position.getZ(index),
  }));
}

test('the port footprint spreads through dry inland districts and retains a connected street network', () => {
  const city = buildCityArt('genabaris', height, terrain);
  const buildings = samples(geometry(city, 'Walls and rooflines'));
  const streets = samples(geometry(city, 'Port streets'));
  assert.ok(buildings.length > 11000, 'the waterfront has an actual city behind it');
  assert.ok(Math.max(...buildings.map(({ x }) => x)) > 101, 'buildings continue east of the warehouses');
  assert.ok(
    buildings.every(({ x, z }) => height(x, z) > 0),
    'the city fabric stays on dry land',
  );
  assert.ok(streets.length > 1000);
  assert.ok(
    streets.every(({ x, z }) => height(x, z) > 0),
    'roads and yards stay on dry land',
  );
  assert.ok(
    streets.some(({ x, z }) => x < 64 && z > 37 && z < 46),
    'an inland street reaches the pier approach',
  );
  assert.ok(
    streets.some(({ x }) => x > 102),
    'streets connect to the inland wards',
  );
});

test('a continuous pier keeps the existing harbour sighting, and generic craft remain in the bay', () => {
  const city = buildCityArt('genabaris', height, terrain);
  const quays = geometry(city, 'Harbour quays');
  const watercraft = samples(geometry(city, 'Moored craft'));
  const plot = buildSnapshot(data, 'chapter-3').entries.find(({ id }) => id === 'genabaris-pier')?.plot;
  assert.ok(plot);
  assert.deepEqual(plot.at, [45, 40]);
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  const hits = ([x, z]: Point) => {
    ray.ray.origin.set(x, 25, z);
    return ray.intersectObject(quays, false).length > 0;
  };
  for (let x = 34; x < 54; x += 0.37) assert.ok(hits([x, plot.at[1]]), `The pier is open at ${x},40`);
  assert.ok(
    samples(quays).some(({ x, z }) => x > 52 && z > 38.5 && z < 41.5 && height(x, z) > 0.1),
    'the pier lands on the quay and bank',
  );
  assert.ok(watercraft.length > 150);
  assert.ok(
    watercraft.every(({ x, z }) => height(x, z) < 0),
    'the boats float entirely over water',
  );
});

test('Genabaris city artwork is unchanged when the Chapter 3 story road is added', () => {
  const extraTerrain = buildSnapshot(data, 'chapter-3')
    .panels.find(({ id }) => id === 'genabaris')
    ?.terrain.filter((feature) => feature.tone === 'road');
  assert.ok(extraTerrain?.length);
  const early = buildCityArt('genabaris', height, terrain);
  const late = buildCityArt('genabaris', height, [...terrain, ...extraTerrain]);
  for (const name of ['Walls and rooflines', 'Port streets', 'Harbour quays', 'Moored craft']) {
    assert.deepEqual(samples(geometry(early, name)), samples(geometry(late, name)));
  }
});
