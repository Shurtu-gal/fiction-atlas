import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DataTexture,
  MeshStandardMaterial,
  ShaderLib,
  UniformsUtils,
  Vector2,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three';
import { bindGroundMaterial } from '../engine/terrain/ground.ts';

test('regional views blend in ground pigment before acquiring scans', () => {
  const material = new MeshStandardMaterial();
  const ground = bindGroundMaterial(
    material,
    {
      meadow: { color: 'meadow-color.jpg', normal: 'meadow-normal.jpg' },
      earth: { color: 'earth-color.jpg', normal: 'earth-normal.jpg' },
    },
    new Vector2(1000, 600),
    undefined,
    () => {
      assert.fail('regional pigment should work without scans');
    },
  );
  const shader = {
    ...ShaderLib.standard,
    uniforms: UniformsUtils.clone(ShaderLib.standard.uniforms),
  } as WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, {} as WebGLRenderer);
  const pigment = shader.uniforms.groundPatternWeight;

  ground.update(1.5, 2, true);
  assert.equal(pigment.value, 0);
  ground.update(3.5, 2, true);
  const regionalWeight = pigment.value;
  assert.ok(regionalWeight > 0);
  ground.update(7, 2, true);
  assert.ok(pigment.value > regionalWeight && pigment.value < 1);
  assert.equal(shader.uniforms.groundScanWeight.value, 0);
  material.dispose();
});

test('sand and snow can be painted without acquiring meadow or forest scans', () => {
  for (const control of [
    [255, 0, 0, 0],
    [0, 255, 0, 0],
  ]) {
    const texture = new DataTexture(Uint8Array.from(control), 1, 1);
    let disposed = false;
    texture.addEventListener('dispose', () => {
      disposed = true;
    });
    const material = new MeshStandardMaterial();
    const ground = bindGroundMaterial(
      material,
      {
        meadow: { color: 'meadow', normal: 'tufts' },
        earth: { color: 'leaves', normal: 'needles' },
      },
      new Vector2(1000, 600),
      undefined,
      () => assert.fail('no organic layer here'),
      1,
      texture,
    );
    const shader = {
      ...ShaderLib.standard,
      uniforms: UniformsUtils.clone(ShaderLib.standard.uniforms),
    } as WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(shader, {} as WebGLRenderer);
    ground.update(32, 1, true);
    assert.equal(shader.uniforms.groundPatternWeight.value, 1);
    assert.equal(shader.uniforms.groundControls.value, texture);
    assert.equal(shader.uniforms.groundScanWeight.value, 0);
    material.dispose();
    assert.ok(disposed);
  }
});

test('a late open-patch redraw belongs only to the current terrain', async () => {
  let redraw = 0,
    released = 0;
  const material = new MeshStandardMaterial();
  const ground = bindGroundMaterial(
    material,
    {
      meadow: { color: 'meadow', normal: 'tufts' },
      earth: { color: 'leaves', normal: 'needles' },
    },
    new Vector2(1000, 600),
    undefined,
    () => ({
      ready: Promise.resolve([
        new DataTexture(),
        new DataTexture(),
        new DataTexture(),
        new DataTexture(),
      ] as const),
      release() {
        released++;
      },
    }),
  );
  ground.update(32, 1, true);
  ground.onReady(() => redraw++);
  await Promise.resolve();
  assert.equal(redraw, 1);
  ground.update(32, 1, false);
  ground.update(32, 1, true);
  material.dispose();
  await Promise.resolve();
  assert.equal(released, 2);
  assert.equal(redraw, 1);
});
