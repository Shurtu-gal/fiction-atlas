import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Vector3 } from 'three';
import { buildDaru, daruEastWall, daruScale, daruWharf } from '../series/malazan/scene/daru-art.ts';
import { geography } from '../series/malazan/geography.ts';
import { cityNames } from '../series/malazan/labels-city.ts';
import { along } from '../engine/reading/chart-names.ts';

test('the city has stable, grounded districts and finite texture coordinates', () => {
  const ground = (x: number, z: number) => Math.min(9, Math.max(-2, (z - 32) * 0.2 + Math.sin(0.2 * x)));
  const city = buildDaru(ground);
  const batches = city.children.filter((item) => item instanceof Mesh);
  assert.equal(batches.length, 6, 'one additional plaster batch for all houses');
  const faces = (mesh: Mesh) => mesh.geometry.index!.count / 3;
  assert.ok(
    batches.reduce((sum, mesh) => sum + faces(mesh), 0) < 84_000,
    'stay within 8% of the 77,921-triangle architecture baseline',
  );
  assert.ok(
    faces(batches.find((mesh) => mesh.name === 'Gardens')!) > 7 * 3 * 9 * 4 * 2,
    'courtyards add beds beyond the farm plots',
  );
  for (const name of ['Limestone', 'Plaster', 'Tile', 'Paving', 'Carpentry', 'Gardens']) {
    const mesh = batches.find((item) => item.name === name);
    assert.ok(mesh, name);
    const pos = mesh.geometry.getAttribute('position');
    assert.ok(pos.count > 500);
    assert.ok(pos.array.every(Number.isFinite));
    assert.equal(mesh.geometry.getAttribute('uv').count, pos.count);
    assert.ok(mesh.geometry.getAttribute('uv').array.every(Number.isFinite));
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox!;
    assert.ok(min.x > 0 && max.x < 120 && min.z > 0 && max.z < 90, name);
  }
  assert.ok(city.userData.houses > 230);
});

test('the barracks entrance is cut into the facade and its door sits behind the jambs', () => {
  const city = buildDaru(() => 0.65);
  const walls = city.children.filter((item) => item.name === 'Limestone' || item.name === 'Plaster');
  const wood = city.children.find((item) => item.name === 'Carpentry')!;
  const outward = new Vector3(-Math.sin(0.06), 0, Math.cos(0.06));
  const side = new Vector3(Math.cos(0.06), 0, Math.sin(0.06));
  const start = new Vector3(80, 0.95, 68).addScaledVector(outward, 1.8).addScaledVector(side, -3.65 / 12);
  const direction = outward.clone().negate();
  const opening = new Raycaster(start, direction, 0, 0.85);
  const jamb = new Raycaster(start.clone().addScaledVector(side, 0.24), direction, 0, 0.85);
  const [wall] = jamb.intersectObjects(walls, false);
  const [door] = opening.intersectObject(wood, false);
  assert.equal(opening.intersectObjects(walls, false).length, 0);
  assert.ok(wall && door && door.distance - wall.distance > 0.15);
});

test('the entire eastern curtain is west of Gadrobi Hills on the chart', () => {
  const place = (id: string) => geography.find((p) => p.id === id)!.at;
  assert.ok(place('darujhistan')[0] + (daruEastWall - daruWharf[0]) * daruScale < place('gadrobi-hills')[0]);
});
test('the city lettering keeps both tier walls, the harbour light and the approach in plate order', () => {
  const center = (id: string) => along(cityNames.find((entry) => entry.id === id)!.path, 0.5);
  assert.ok(center('daru-light')[0] < center('daru-mole')[0]);
  assert.ok(center('second-tier')[1] < center('daru-warden-barracks')[1]);
  assert.ok(center('third-tier')[0] < center('estate-district')[0]);
  assert.ok(center('cutter-lake-road')[0] < center('cuttertown')[0]);
});
