import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Mesh } from 'three';
import { architectureSurface as surface } from '../assets/architecture/micro-surfaces.ts';
import { wardHeight } from '../series/malazan/letheras-plan.ts';
import { buildCentralLetheras, buildLetheras } from '../series/malazan/scene/letheras-art.ts';

const river = (x: number) => 60.48 - 0.154 * x + 0.56 * Math.cos(x * 0.085);
const regionalHeight = (x: number, z: number) => Math.min(1.4, (Math.abs(z - river(x)) - 2.4) * 0.38);
const regional = buildLetheras(regionalHeight, () => {});
assert.ok(regional);
const central = buildCentralLetheras(wardHeight, () => {});

function batch(city: Group, name: string) {
  const mesh = city.getObjectByName(name);
  assert.ok(mesh instanceof Mesh, name);
  const position = mesh.geometry.getAttribute('position');
  const normal = mesh.geometry.getAttribute('normal');
  const texture = mesh.geometry.getAttribute('architecture');
  return { mesh, position, normal, texture };
}

test('Letheras civic surfaces have consistent finishes and planar coordinates on each triangle', () => {
  const regionalFinishes = {
    'Letheras streets': [surface.paving],
    'Letheras quays': [surface.masonry, surface.paving],
    'River crossings': [surface.masonry, surface.paving],
  };
  const centralFinishes = {
    'Letheras streets': [surface.masonry, surface.paving],
    'Stone embankments': [surface.masonry, surface.paving],
    'Canal bridges': [surface.masonry, surface.paving],
    'Timber piers': [surface.timber],
    'Market awnings': [surface.plain, surface.timber],
  };
  for (const [city, materials] of [
    [regional, regionalFinishes],
    [central, centralFinishes],
  ] as const) {
    for (const [name, expected] of Object.entries(materials)) {
      const { mesh, position, texture } = batch(city, name);
      assert.match(mesh.material.customProgramCacheKey(), /architecture/);
      assert.equal(texture.count, position.count, name);
      assert.equal(texture.itemSize, 4, name);
      const finishes = new Set<number>();
      for (let i = 0; i < texture.count; i += 3) {
        const finish = texture.getZ(i);
        assert.equal(texture.getZ(i + 1), finish, name);
        assert.equal(texture.getZ(i + 2), finish, name);
        assert.equal(texture.getW(i), 1, name);
        const s = texture.getX(i),
          t = texture.getY(i);
        const area =
          (texture.getX(i + 1) - s) * (texture.getY(i + 2) - t) -
          (texture.getX(i + 2) - s) * (texture.getY(i + 1) - t);
        assert.ok(Math.abs(area) > 1e-8, `${name} triangle ${i / 3} has usable coordinates`);
        finishes.add(finish);
      }
      assert.deepEqual(finishes, new Set(expected), name);
    }
  }
});

test('the lake walk has multiple rooted tree forms', () => {
  const trees = central.getObjectByName('Lake walk and groves')?.getObjectByName('Rooted trees');
  assert.ok(trees?.visible);
  assert.ok(trees.children.length >= 3);
});

test('a river bridge has a raised stone soffit over water and spring points below it', () => {
  const { position, normal, texture } = batch(regional, 'River crossings');
  const underside: [z: number, y: number][] = [];
  for (let i = 0; i < position.count; i++) {
    if (
      Math.abs(position.getX(i) - 80) > 1.16 ||
      normal.getY(i) > -0.4 ||
      texture.getZ(i) !== surface.masonry
    )
      continue;
    underside.push([position.getZ(i), position.getY(i)]);
  }
  const middle = river(80);
  assert.ok(underside.some(([z, y]) => Math.abs(z - middle) < 0.45 && y > 0.7));
  assert.ok(underside.some(([z, y]) => z < middle - 2 && y < -0.15));
  assert.ok(underside.some(([z, y]) => z > middle + 2 && y < -0.15));
});

test('the western shipyard has sloped timber ways and the eastern dock groups have level decks', () => {
  const { position, normal } = batch(central, 'Timber piers');
  for (const [west, east, flat] of [
    [20, 34, false],
    [49, 60, true],
    [64, 73, true],
  ] as const) {
    let faces = 0;
    for (let i = 0; i < position.count; i += 3) {
      const x = position.getX(i),
        y = normal.getY(i);
      if (x >= west && x <= east && (flat ? y > 0.999 : y > 0.8 && y < 0.995)) faces++;
    }
    assert.ok(faces > 20, `deck faces between ${west} and ${east}`);
  }
});
