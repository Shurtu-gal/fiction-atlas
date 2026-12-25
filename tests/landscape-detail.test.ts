import assert from 'node:assert/strict';
import test from 'node:test';
import {
  Box3,
  MeshStandardMaterial,
  PerspectiveCamera,
  ShaderLib,
  Texture,
  UniformsUtils,
  Vector2,
  Vector3,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three';
import { bindGroundMaterial, createGroundTextureCache, pathMargins } from '../engine/terrain/ground.ts';
import { landscapeScreenScale } from '../engine/terrain/ground-view.ts';
import { buildVegetation, scatterVegetation } from '../engine/renderer/vegetation.ts';

const scans = {
  meadow: { color: 'meadow-color.jpg', normal: 'meadow-normal.jpg' },
  earth: { color: 'earth-color.jpg', normal: 'earth-normal.jpg' },
};
const box = { left: 0, top: 0, right: 8, bottom: 8 };

test('painted ground fades in before the fine scans and follows detail visibility', () => {
  const material = new MeshStandardMaterial();
  const ground = bindGroundMaterial(material, scans, new Vector2(100, 60), undefined, () => {
    assert.fail('regional view must not load scans');
  });
  const shader = {
    ...ShaderLib.standard,
    uniforms: UniformsUtils.clone(ShaderLib.standard.uniforms),
  } as WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, {} as WebGLRenderer);
  ground.update(0, 2, true);
  assert.equal(shader.uniforms.groundPatternWeight.value, 0);
  ground.update(7, 2, true);
  assert.ok(shader.uniforms.groundPatternWeight.value > 0 && shader.uniforms.groundPatternWeight.value < 1);
  assert.equal(shader.uniforms.groundScanWeight.value, 0);
  ground.update(20, 2, false);
  assert.equal(shader.uniforms.groundPatternWeight.value, 0);
  material.dispose();
});

test('fine scans stay deferred, share across simultaneous patches and release with the last owner', async () => {
  const requests: string[] = [],
    disposed: string[] = [];
  const callbacks: (() => void)[] = [];
  const acquire = createGroundTextureCache(async (url, color, anisotropy, signal) => {
    requests.push(url);
    assert.equal(color, url.endsWith('color.jpg'));
    assert.equal(anisotropy, 4);
    const texture = new Texture();
    texture.addEventListener('dispose', () => disposed.push(url));
    await new Promise<void>((resolve) => callbacks.push(resolve));
    assert.equal(signal.aborted, false);
    return texture;
  });
  let redraw = 0;
  const first = new MeshStandardMaterial(),
    second = new MeshStandardMaterial();
  const near = bindGroundMaterial(first, scans, new Vector2(100, 60), () => redraw++, acquire);
  const nested = bindGroundMaterial(second, scans, new Vector2(100, 60), () => redraw++, acquire);
  near.update(4, 12, true);
  near.update(20, 12, false);
  assert.deepEqual(requests, []);
  near.update(7.6, 12, true);
  nested.update(18, 12, true);
  nested.update(6.8, 12, true);
  assert.equal(requests.length, 4);
  first.dispose();
  callbacks.forEach((load) => load());
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(redraw, 1);
  assert.deepEqual(disposed, []);
  nested.update(5, 12, true);
  assert.deepEqual(disposed.sort(), requests.sort());
});

test('textures delivered after their last owner is gone are discarded', async () => {
  const events: string[] = [];
  const callbacks: (() => void)[] = [];
  const acquire = createGroundTextureCache(async (url, _color, _anisotropy, signal) => {
    const texture = new Texture();
    texture.addEventListener('dispose', () => events.push(url));
    await new Promise<void>((resolve) => callbacks.push(resolve));
    assert.equal(signal.aborted, true);
    return texture;
  });
  const lease = acquire(scans, 2);
  lease.release();
  lease.release();
  callbacks.forEach((load) => load());
  assert.equal(await lease.ready, undefined);
  assert.equal(events.length, 4);
});

test('scattering is unchanged when tiles move and excludes whole plant footprints', () => {
  const roads = pathMargins(
    [
      {
        points: [
          [0, 4],
          [8, 4],
        ],
        halfWidth: 0.42,
      },
    ],
    1.2,
  );
  const mask = {
    spacing: 0.36,
    density: () => 0.8,
    elevation: (x: number, z: number) => 0.28 + 0.02 * (x + z),
    excludes: (x: number, z: number, r: number) =>
      x < 1 + r || roads(x, z) < r || Math.hypot(x - 5, z - 6) < 1 + r,
    height: (_x: number, _z: number, sample: number) => 0.3 + 0.4 * sample,
    form: () => 0,
  };
  const all = scatterVegetation(box, 13, mask);
  const left = scatterVegetation({ ...box, right: 4.17 }, 13, mask);
  const right = scatterVegetation({ ...box, left: 4.17 }, 13, mask);
  const ordered = <T extends { x: number; z: number }>(plants: T[]) =>
    plants.sort((a, b) => a.z - b.z || a.x - b.x);
  assert.ok(all.length > 100);
  assert.deepEqual(ordered([...left, ...right]), ordered(all));
  for (const { x, y, z, height } of all) {
    const radius = height * 0.39;
    assert.equal(y, mask.elevation(x, z));
    assert.ok(x >= 1 + radius && roads(x, z) >= radius && Math.hypot(x - 5, z - 6) >= 1 + radius);
  }
  const layer = buildVegetation(all, all.slice(0, 7), mask.elevation);
  assert.deepEqual(
    layer.object.children.map((child) => child.visible),
    [true, false, false],
  );
  layer.update(9.01, 2.31);
  assert.deepEqual(
    layer.object.children.map((child) => child.visible),
    [false, true, true],
  );
  layer.update(7.01, 1.81);
  assert.deepEqual(
    layer.object.children.map((child) => child.visible),
    [false, true, true],
  );
  layer.update(6.99, 1.79);
  assert.deepEqual(
    layer.object.children.map((child) => child.visible),
    [true, false, false],
  );
});

test('screen-scale evaluation returns zero for a hidden or out-of-frame patch', () => {
  const camera = new PerspectiveCamera(42, 1.6, 0.05, 200);
  const bounds = new Box3(new Vector3(-3, 0, -3), new Vector3(3, 2, 3));
  camera.position.set(0, 35, 12);
  camera.lookAt(0, 0, 0);
  const far = landscapeScreenScale(camera, bounds, 800);
  camera.position.set(0, 12, 4);
  camera.lookAt(0, 0, 0);
  const near = landscapeScreenScale(camera, bounds, 800);
  assert.ok(near > far * 2);
  assert.equal(landscapeScreenScale(camera, bounds, 400), near / 2);
  assert.equal(landscapeScreenScale(camera, bounds, 0), 0);
  camera.lookAt(0, 26, 4);
  assert.equal(landscapeScreenScale(camera, bounds, 800), 0);
});

test('a failed scan can recover on the next close frame without a request loop', async () => {
  let requests = 0,
    released = 0,
    redraw = 0;
  const mat = new MeshStandardMaterial();
  const bind = bindGroundMaterial(
    mat,
    scans,
    new Vector2(1, 1),
    () => redraw++,
    () => ({
      ready: Promise.resolve(
        ++requests === 1 ? undefined : [new Texture(), new Texture(), new Texture(), new Texture()],
      ),
      release() {
        released++;
      },
    }),
  );
  bind.update(18, 2, true);
  await Promise.resolve();
  bind.update(18, 2, true);
  await Promise.resolve();
  bind.update(18, 2, true);
  assert.equal(requests, 2);
  assert.equal(released, 1);
  assert.equal(redraw, 1);
  mat.dispose();
  assert.equal(released, 2);
});
