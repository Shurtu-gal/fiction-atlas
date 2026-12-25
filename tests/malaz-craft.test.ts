import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, Raycaster, Vector3 } from 'three';
import { architectureSurface as surface } from '../assets/architecture/micro-surfaces.ts';
import { sheetWaterDistance } from '../engine/terrain/water-sheet.ts';
import { spans, walks } from '../series/malazan/malaz-streets.ts';
import { panels } from '../series/malazan/maps.ts';
import { buildCityArt } from '../series/malazan/scene/city-art.ts';

const panel = panels.find(({ id }) => id === 'malaz-city')!;
const coast = sheetWaterDistance(panel);
const height = (x: number, z: number) => Math.min(z < 25 ? 2.1 : 0.42, coast(x, z) * 0.42);

function part(name: string) {
  const mesh = buildCityArt(panel.id, height, panel.terrain, true).getObjectByName(name);
  assert.ok(mesh instanceof Mesh);
  return mesh;
}

test('Malaz bridge approaches reach both dry banks and the walks have continuous paving', () => {
  const surface = part('Lanes and courts');
  for (const [x, start, end] of spans) {
    for (const z of [start - 1.18, end + 1.18]) {
      for (const dx of [-0.7, 0, 0.7]) assert.ok(coast(x + dx, z) > 0);
    }
  }
  for (const walk of walks)
    for (let i = 1; i < walk.length; i++) {
      const [x, z] = walk[i - 1],
        [u, v] = walk[i];
      for (const t of [0.12, 0.4, 0.7, 0.9]) {
        const a = x + (u - x) * t,
          b = z + (v - z) * t;
        assert.ok(coast(a, b) > 0);
        const ray = new Raycaster(new Vector3(a, 4, b), new Vector3(0, -1, 0), 0, 4);
        assert.ok(ray.intersectObject(surface, false).length, [a, b].join(','));
      }
    }
});

test('Malaz bridge decks cross both channels and leave openings between the piers', () => {
  const works = part('River crossings, central quays and southern wall');
  for (const [x, start, end] of [
    [60, 50.75, 57.45],
    [75.9, 35.65, 42.6],
    [77.1, 50.3, 57.8],
  ]) {
    const firstArch = start + (end - start) / 4;
    const pier = (start + end) / 2;
    const across = (z: number) => new Raycaster(new Vector3(x - 2, 0.31, z), new Vector3(1, 0, 0), 0.01, 4);
    const down = new Raycaster(new Vector3(x, 3, firstArch), new Vector3(0, -1, 0), 0.01, 3);
    assert.equal(across(firstArch).intersectObject(works, false).length, 0);
    assert.ok(across(pier).intersectObject(works, false).length > 0);
    assert.ok(down.intersectObject(works, false)[0].point.y > 0.9);
  }
});

test('the eastern wharf gives its plank decks and bridge paving world-scale coordinates', () => {
  const { geometry } = part('River crossings, central quays and southern wall');
  const samples = geometry.getAttribute('architecture');
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  assert.equal(samples.count, positions.count);
  assert.ok(samples.array.every(Number.isFinite));
  const finishOnDeck = new Set<number>();
  const plankGrain: number[] = [];
  const plankAcross: number[] = [];
  for (let index = 0; index < samples.count; index++) {
    if (normals.getY(index) < 0.9) continue;
    const finish = samples.getZ(index);
    finishOnDeck.add(finish);
    if (
      finish === surface.timber &&
      positions.getX(index) > 84 &&
      Math.abs(positions.getZ(index) - 46.4) < 1
    ) {
      plankGrain.push(samples.getX(index));
      plankAcross.push(samples.getY(index));
    }
  }
  assert.ok(finishOnDeck.has(surface.paving));
  assert.ok(plankGrain.length > 40);
  assert.ok(Math.max(...plankGrain) - Math.min(...plankGrain) > 1);
  assert.ok(Math.max(...plankAcross) - Math.min(...plankAcross) > 0.25);
});

test('the southern curtain is open on the bridge axis with a stone lintel overhead', () => {
  const works = part('River crossings, central quays and southern wall');
  for (const x of [59.55, 60, 60.45]) {
    const from = new Vector3(x, 1.4, 75);
    assert.equal(new Raycaster(from, new Vector3(0, 0, -1), 0, 4).intersectObject(works, false).length, 0);
    from.z = 72.82;
    assert.ok(new Raycaster(from, new Vector3(0, 1, 0), 0, 2).intersectObject(works, false).length);
  }
});

test('the hold has a walk-through southern gate with masonry over its opening', () => {
  const walls = part('Walls and rooflines');
  const approach = new Vector3(1, 0, 7).normalize();
  const trace = (y: number) => {
    const origin = new Vector3(84.925, y, 24.725).addScaledVector(approach, 1);
    return new Raycaster(origin, approach.clone().negate(), 0.01, 1.8).intersectObject(walls, false);
  };
  assert.equal(trace(2.7).length, 0);
  const [arch] = trace(3.72);
  assert.ok(arch?.face);
  assert.equal(walls.geometry.getAttribute('architecture').getZ(arch.face.a), surface.masonry);
});
