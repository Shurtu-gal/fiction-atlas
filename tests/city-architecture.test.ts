import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three';
import { architectureSurface as surface } from '../assets/architecture/micro-surfaces.ts';
import { signedDistance } from '../engine/terrain/geometry.ts';
import { gates, roads } from '../series/malazan/capustan-plan.ts';
import { data } from '../series/malazan/facts.ts';
import { physicalSheets } from '../series/malazan/physical-sheets.ts';
import { buildCityArt } from '../series/malazan/scene/city-art.ts';

function cityPart(city: ReturnType<typeof buildCityArt>, name: string) {
  const mesh = city.getObjectByName(name);
  assert.ok(mesh instanceof Mesh && mesh.material instanceof MeshStandardMaterial);
  return mesh as Mesh<Mesh['geometry'], MeshStandardMaterial>;
}

function finishes(mesh: Mesh) {
  const samples = mesh.geometry.getAttribute('architecture');
  assert.equal(samples.count, mesh.geometry.getAttribute('position').count);
  assert.ok(samples.array.every(Number.isFinite));
  return new Set(Array.from({ length: samples.count }, (_, index) => samples.getZ(index)));
}

function capustan() {
  return buildCityArt('capustan', (x, z) => (z < 43 + 0.28 * (x - 60) ? 1 : -1), [], true);
}

test('Genabaris assigns roof, wall and timber detail to the existing scene batches', () => {
  const terrain = physicalSheets(data).genabaris.terrain;
  const land = terrain.find(({ tone }) => tone === 'land');
  assert.ok(land);
  const city = buildCityArt(
    'genabaris',
    (x, z) => Math.max(-2.5, Math.min(1.7, signedDistance(land.shape, x, z) * 0.25)),
    terrain,
  );
  const houses = cityPart(city, 'Walls and rooflines');
  const quays = cityPart(city, 'Harbour quays');
  const craft = cityPart(city, 'Moored craft');
  for (const finish of [surface.tile, surface.plaster, surface.masonry])
    assert.ok(finishes(houses).has(finish));
  assert.ok(finishes(quays).has(surface.masonry));
  assert.ok(finishes(quays).has(surface.timber));
  assert.ok(finishes(craft).has(surface.timber));
  assert.ok(
    [houses, quays, craft].every(
      (part) => part.castShadow && part.receiveShadow && part.material.map === null,
    ),
  );
});

test('Capustan preserves physical openings and softens the ends of dry approach roads', () => {
  const city = capustan();
  const walls = cityPart(city, 'Walls and rooflines');
  const lanes = cityPart(city, 'Lanes and courts');
  assert.ok(finishes(walls).has(surface.masonry));
  assert.ok(finishes(lanes).has(surface.paving));
  assert.ok(lanes.material.transparent);
  assert.equal(lanes.material.depthWrite, false);
  for (const [index, [x, z]] of gates.entries()) {
    const direction = index % 2 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1);
    const origin = new Vector3(x, 1.86, z).addScaledVector(direction, -2);
    const ray = new Raycaster(origin, direction, 0.01, 4);
    assert.equal(ray.intersectObject(walls, false).length, 0);
  }
  const [x, z] = roads[1].at(-1)!;
  const samples = lanes.geometry.getAttribute('architecture');
  const positions = lanes.geometry.getAttribute('position');
  const coverage: number[] = [];
  for (let i = 0; i < positions.count; i++) {
    const distance = Math.hypot(positions.getX(i) - x, positions.getZ(i) - z);
    if (distance < 1.4) coverage.push(samples.getW(i));
  }
  assert.ok(coverage.some((alpha) => alpha === 0));
  assert.ok(coverage.some((alpha) => alpha > 0 && alpha < 1));
});
