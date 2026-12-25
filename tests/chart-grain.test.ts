import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cutBlock } from '../assets/shaders/chart-grain.ts';
import { registerRelief, registerShelf, withSeaContours } from '../engine/terrain/coastal-ink.ts';

test('the engraved surface is deterministic and keeps paper, trees, waves and tooth independent', () => {
  const a = cutBlock(128);
  assert.equal(a.length, 128 * 128 * 4);
  assert.deepEqual(a, cutBlock(128));
  for (let k = 0; k < 4; k++) {
    const samples = a.filter((_, i) => i % 4 === k);
    assert(new Set(samples).size > 80);
    assert(Math.max(...samples) - Math.min(...samples) > 95);
  }
});
test('a single woodcut texture serves both levels, released only with the world', () => {
  const canvas = { width: 2, height: 2 } as HTMLCanvasElement;
  const values = new Uint8Array([0, 80, 130, 255]);
  registerShelf(canvas, values, values, undefined, values);
  const texture = new THREE.CanvasTexture(canvas);
  function read(local: boolean) {
    const material = withSeaContours(new THREE.MeshStandardMaterial(), texture, local);
    const s = { ...THREE.ShaderLib.standard, uniforms: {} } as THREE.WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(s, {} as THREE.WebGLRenderer);
    assert(s.fragmentShader.includes('inkWash(diffuseColor.rgb'));
    assert.deepEqual(
      Array.from(s.uniforms.coastField.value.image.data as Uint8Array).filter((_, i) => i % 4 === 3),
      Array.from(values),
    );
    return s.uniforms.blockPrint.value as THREE.Texture;
  }
  const sheet = read(false);
  assert.equal(sheet, read(true));
  let releases = 0;
  sheet.addEventListener('dispose', () => {
    releases++;
  });
  texture.dispose();
  assert.equal(releases, 1);
});

test('the chart and close material sample one north-up height field and release it on world switch', () => {
  const sheet = { width: 2, height: 2 } as HTMLCanvasElement;
  const dry = new Uint8Array(4).fill(255);
  const relief = new Float32Array([-1, 4, 12.5, 27]);
  assert.throws(() => registerRelief(sheet, relief, 3, 2));
  registerRelief(sheet, relief, 2, 2);
  registerShelf(sheet, dry, dry, undefined, dry);
  const texture = new THREE.CanvasTexture(sheet);
  const read = (local: boolean | 'regional') => {
    const material = withSeaContours(new THREE.MeshStandardMaterial(), texture, local);
    const shader = { ...THREE.ShaderLib.standard, uniforms: {} } as THREE.WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    assert.match(shader.fragmentShader, /#define RELIEF_LIGHT/);
    return shader.uniforms.reliefHeight.value as THREE.DataTexture;
  };
  const field = read(false);
  assert.equal(field, read(true));
  assert.equal(field, read('regional'));
  assert.equal(field.flipY, true);
  assert.deepEqual(field.image.data, new Uint8Array([0, 48, 150, 255]));
  let released = 0;
  field.addEventListener('dispose', () => released++);
  texture.dispose();
  assert.equal(released, 1);
});

import { valleyWash } from '../engine/terrain/chart-art.ts';

test('connected reaches have one continuous bank wash with no seam, and no false extension', () => {
  const trace = (x: number, u: number) => ({
    type: 'line' as const,
    points: [
      [x, 20],
      [u, 20],
    ] as const,
    width: 1,
  });
  const joined = valleyWash([trace(3, 18), trace(18, 35)], 50, 40);
  const single = valleyWash([trace(3, 35)], 50, 40);
  assert.deepEqual(joined, single);
  assert(joined[50 * 21 + 20] > joined[50 * 23 + 20]);
  assert.equal(joined[50 * 20 + 49], 0);
  assert.equal(joined[12], 0);
});

import { engraveRelief } from '../engine/terrain/engraving.ts';
test('there is no rock engraving on an open plain and etched mountain light is repeatable', () => {
  const hills = new Float32Array(128 * 65);
  for (let j = 0; j < 65; j++)
    for (let i = 0; i < 128; i++) hills[j * 128 + i] = Math.max(0, 9 - 0.38 * Math.abs(i - 52 - j * 0.3));
  const original = hills.slice();
  const light = engraveRelief(hills, 128, 65, 256, 130);
  assert.deepEqual(hills, original);
  assert.deepEqual(light, engraveRelief(hills, 128, 65, 256, 130));
  let facing = 0,
    lee = 0;
  for (const [i, value] of light.entries()) {
    if (i % 256 < 48 || i % 256 > 212) assert.equal(value, 0);
    const fromSpine = (i % 256) / 2 - 52 - Math.floor(i / 256) * 0.15;
    if (fromSpine > -15 && fromSpine < -3) facing += value;
    if (fromSpine > 3 && fromSpine < 15) lee += value;
  }
  assert.ok(facing > 0 && lee < 0, 'northwest light across the ridge');
});
