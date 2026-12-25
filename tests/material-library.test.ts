import test from 'node:test';
import assert from 'node:assert/strict';
import { Texture, SRGBColorSpace, NoColorSpace } from 'three';
import { SurfaceCache } from '../engine/materials/catalog.ts';
import { facadeMaterial } from '../assets/architecture/facades.ts';

test('close wood and plaster share packed masks and release all three channels', () => {
  for (const surface of ['Carpentry', 'Plaster'] as const) {
    let released = 0;
    const files: string[] = [];
    const cache = new SurfaceCache((url, ok) => {
      files.push(url);
      const texture = new Texture();
      texture.addEventListener('dispose', () => released++);
      ok(texture);
    }, 0);
    const a = facadeMaterial(surface, undefined, { cache }),
      b = facadeMaterial(surface, undefined, { cache });
    assert.equal(files.length, 3);
    assert.equal(a.map!.colorSpace, SRGBColorSpace);
    assert.equal(a.normalMap!.colorSpace, NoColorSpace);
    assert.equal(a.roughnessMap!.colorSpace, NoColorSpace);
    assert.equal(a.roughnessMap, b.aoMap);
    assert.ok(files.some((name) => name.includes('_arm')));
    a.dispose();
    assert.equal(released, 0);
    b.dispose();
    assert.equal(released, 3);
  }
});
