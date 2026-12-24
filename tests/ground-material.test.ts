import assert from 'node:assert/strict';
import test from 'node:test';
import { MeshStandardMaterial, ShaderLib, UniformsUtils, Vector2,
  type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three';
import { bindGroundMaterial } from '../engine/terrain/ground.ts';

test('regional views blend in ground pigment before acquiring scans', () => {
  const material = new MeshStandardMaterial();
  const ground = bindGroundMaterial(material, {
    meadow: { color: 'meadow-color.jpg', normal: 'meadow-normal.jpg' },
    earth: { color: 'earth-color.jpg', normal: 'earth-normal.jpg' },
  }, new Vector2(1000, 600), undefined, () => {
    assert.fail('regional pigment should work without scans');
  });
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
