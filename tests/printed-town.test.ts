import assert from 'node:assert/strict';
import test from 'node:test';
import { InstancedMesh, Matrix4, Mesh, Raycaster, Vector3 } from 'three';
import { buildPrintedTown, type PrintedTown } from '../engine/terrain/printed-town.ts';

const plan: PrintedTown = {
  wall: [
    [0, 0],
    [44, 0],
    [44, 38],
    [0, 38],
  ],
  roads: [
    {
      id: 'gate-road',
      name: 'Gate Road',
      points: [
        [21, -3],
        [21, 18],
        [32, 24],
        [44, 24],
      ],
    },
    {
      id: 'brook-road',
      name: 'Brook Road',
      points: [
        [4, 21],
        [12, 20],
        [21, 18],
      ],
    },
  ],
  sites: [
    { id: 'arch-gate', name: 'Arch Gate', at: [21, 0.31], kind: 'gate', note: '' },
    { id: 'great-chapel', name: 'Great Chapel', at: [12, 9], kind: 'dome', note: '' },
    { id: 'citadel', name: 'Citadel', at: [34, 10], kind: 'keep', note: '' },
    { id: 'ring', name: 'The Ring', at: [11, 30], kind: 'arena', note: '' },
  ],
  shore: [
    [47, 0],
    [47, 38],
  ],
};

function instanced(town: ReturnType<typeof buildPrintedTown>, name: string) {
  const batch = town.getObjectByName(name);
  assert.ok(batch instanceof InstancedMesh, name);
  return batch;
}

test('a projected gate makes a passable opening in the perimeter', () => {
  const town = buildPrintedTown(plan, '#a65f4d', () => 0);
  town.updateMatrixWorld(true);
  const walls = [instanced(town, 'Rampart stone'), instanced(town, 'Rampart towers')];
  const crossing = (x: number) =>
    new Raycaster(new Vector3(x, 1, -2), new Vector3(0, 0, 1), 0, 4).intersectObjects(walls, false);
  assert.equal(crossing(21).length, 0);
  assert.ok(crossing(25).length > 0);
  assert.equal(instanced(town, 'Gatehouse roofs').count, 2);
});

test('street ribbons conform to the provided terrain, including the approach outside the wall', () => {
  const slope = (x: number, z: number) => 0.11 * x + 0.07 * z + 0.004 * z * z;
  const mesh = buildPrintedTown(plan, '#a65f4d', slope).getObjectByName('Printed streets');
  assert.ok(mesh instanceof Mesh);
  const vertices = mesh.geometry.getAttribute('position');
  let outside = false;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    if (z < 0) outside = true;
    assert.ok(Math.abs(y - slope(x, z) - 0.07) < 1e-5);
  }
  assert.ok(outside);
});

test('the street plan creates repeatable close-packed housing and recognizable civic silhouettes in a handful of batches', () => {
  const make = () => buildPrintedTown(plan, '#a65f4d', () => 0);
  const first = make(),
    second = make();
  const roofs = instanced(first, 'Tiled roofs');
  const houses = instanced(first, 'House plaster');
  assert.ok(roofs.count > 90);
  assert.equal(instanced(first, 'Domed roof').count, 1);
  assert.ok(instanced(first, 'Courts and civic masonry').count > 10);
  assert.ok(instanced(first, 'Doors and shutters').count > 100);
  assert.ok(first.children.filter((child) => child instanceof Mesh).length < 20);
  assert.deepEqual(roofs.instanceMatrix.array, instanced(second, 'Tiled roofs').instanceMatrix.array);
  assert.deepEqual(roofs.instanceColor?.array, instanced(second, 'Tiled roofs').instanceColor?.array);
  const transform = new Matrix4();
  for (let i = 0; i < houses.count; i++) {
    houses.getMatrixAt(i, transform);
    const center = new Vector3().setFromMatrixPosition(transform);
    assert.ok(center.x > 0 && center.x < 44 && center.z > 0 && center.z < 38);
  }
});
