import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { chartScene } from '../engine/terrain/chart.ts';
import {
  joinSurfaceRim,
  sampleSurface,
  surfaceControls,
  type SurfaceInput,
} from '../engine/terrain/surface-field.ts';
import { estuary } from './fixtures/estuary/series.ts';

test('unmarked terrain gets the same ground layer and faded apron as a named sheet', () => {
  const scene = chartScene(estuary, {
    land: '#a4ad81',
    sea: '#365967',
    mountain: '#797565',
    highlights: [],
    water: [],
    relief: () => 2,
  });
  const patch = scene.buildOpenTerrain(
    520,
    300,
    { columns: 2, rows: 2, heights: [3, 3, 3, 3] },
    new THREE.Texture(),
    () => () => 3,
  );
  const mask = patch.surface.geometry.getAttribute('terrainGround');
  assert.ok(mask);
  assert.equal(mask.getX(0), 0);
  const { widthSegments: nx, heightSegments: nz } = patch.surface.geometry.parameters;
  assert.equal(mask.getX((nx + 1) * Math.floor(nz / 2) + Math.floor(nx / 2)), 1);
  patch.surface.material.dispose();
});

const meadow: SurfaceInput = {
  east: 34.6,
  south: 41,
  elevation: 2,
  slope: 0.064,
  exposure: 0.1,
  bank: 6,
  weight: 0,
  canopy: 0,
  moisture: 0.09,
  pathClearance: Infinity,
};

test('terrain weights stay normalized from a meadow to wet ground, rock, sand and snow', () => {
  const hill = sampleSurface(meadow);
  const wet = sampleSurface({ ...meadow, bank: 0.5, kind: 'marsh', weight: 0.96 });
  const track = sampleSurface({ ...meadow, pathClearance: -0.1 });
  const cliff = sampleSurface({ ...meadow, slope: 0.6 });
  const desert = sampleSurface({ ...meadow, kind: 'desert', weight: 1 });
  const peak = sampleSurface({ ...meadow, elevation: 16 });
  const water = sampleSurface({ ...meadow, bank: -0.1 });
  const woods = sampleSurface({ ...meadow, canopy: 0.8 });
  assert.ok(hill.grass > 0.5 && hill.plantDensity > 0.3);
  assert.ok(wet.wetness > hill.wetness + 0.45);
  assert.ok(track.soil > 0.9 && track.plantDensity === 0);
  assert.ok(cliff.stone > 0.9 && desert.sand > 0.75 && peak.snow > 0.85 && woods.litter > 0.7);
  assert.equal(water.plantDensity, 0);
  for (const sample of [hill, wet, track, cliff, desert, peak, water, woods]) {
    for (const v of Object.values(sample)) assert.ok(v >= 0 && v <= 1);
    const { soil, grass, snow, sand, stone, litter } = sample;
    assert.ok(Math.abs(soil + grass + snow + sand + stone + litter - 1) < 1e-8);
  }
});

test('overlapping terrain sheets register shaded glades to the same chart texels', () => {
  function read(x: number, z: number) {
    const mesh = new THREE.PlaneGeometry(16, 16, 24, 24).rotateX(-Math.PI / 2).translate(8, 2, 8);
    const p = mesh.getAttribute('position'),
      uv = mesh.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, (x + p.getX(i)) / 1000, 1 - (z + p.getZ(i)) / 600);
    const texture = surfaceControls(
      mesh,
      new Float32Array(p.count * 4),
      new THREE.Vector2(1000, 600),
      1,
      (east, south) => ({ weight: 1, canopy: 0.5 + 0.23 * Math.sin(east * 0.7 + south * 0.5) }),
    );
    assert.equal(texture.colorSpace, THREE.NoColorSpace);
    assert.equal(texture.magFilter, THREE.LinearFilter);
    const { width, data } = texture.image;
    const at = (east: number, south: number) => {
      const a = (east * texture.repeat.x + texture.offset.x) * width;
      const b = (south * texture.repeat.y + texture.offset.y) * texture.image.height;
      const k = 4 * (Math.floor(b) * width + Math.floor(a));
      return Array.from(data!.slice(k, k + 4));
    };
    const samples = [at(36, 44), at(38, 46), at(40, 48)];
    mesh.dispose();
    texture.dispose();
    return samples;
  }
  const first = read(29.5, 38.8);
  assert.notDeepEqual(first[0], first[1]);
  assert.deepEqual(first, read(33.24, 42.1));
});

test('a nested sheet inherits the light and stone of the outer triangles at the cut', () => {
  function plane(n: number, border: number) {
    const mesh = new THREE.PlaneGeometry(1, 1, n, n);
    const uv = mesh.getAttribute('uv');
    const mask = new THREE.BufferAttribute(new Float32Array(4 * uv.count), 4);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, border + uv.getX(i) * (1 - 2 * border), border + uv.getY(i) * (1 - 2 * border));
      if (!border) mask.setY(i, uv.getX(i));
    }
    mesh.setAttribute('terrainGround', mask);
    mesh.morphAttributes.normal = [mesh.getAttribute('normal').clone()];
    return mesh;
  }
  const outer = plane(4, 0),
    inner = plane(8, 0.25);
  const normal = inner.morphAttributes.normal![0];
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0);
  joinSurfaceRim(outer, inner, 2);
  assert.equal(normal.getZ(1), 1);
  assert.equal(inner.getAttribute('terrainGround').getY(1), 0.3125);
  assert.equal(normal.getY(40), 1);
  assert.equal(inner.getAttribute('terrainGround').getY(40), 0);
  outer.dispose();
  inner.dispose();
});
