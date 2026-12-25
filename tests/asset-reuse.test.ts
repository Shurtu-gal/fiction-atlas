import assert from 'node:assert/strict';
import test from 'node:test';
import {
  Camera,
  Mesh,
  MeshDepthMaterial,
  Scene,
  WebGLRenderer,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  Vector3,
} from 'three';
import { Facades } from '../assets/architecture/facades.ts';
import { buildStoneArch, stoneArchId } from '../assets/architecture/stone-arch.ts';
import { limestoneId, SurfaceCache, type LoadSurfaceTexture } from '../engine/materials/catalog.ts';
import { drawCrossing } from '../series/malazan/scene/daru-crossing.ts';
import { buildFord } from './fixtures/estuary/bridge.ts';

test('opaque architectural shadows cannot retain a released colour map', () => {
  const camera = new Camera();
  const scene = new Scene();
  const texture = new Texture();
  const depth = new MeshDepthMaterial();
  for (const mesh of [new Facades('Limestone').draw(), buildStoneArch({ textures: false })]) {
    for (const cutoff of [0, 0.5]) {
      depth.map = texture;
      depth.alphaTest = cutoff;
      mesh.onBeforeShadow({} as WebGLRenderer, scene, camera, camera, mesh.geometry, depth, null!);
      assert.equal(depth.map, cutoff ? texture : null);
    }
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  texture.dispose();
  depth.dispose();
});

function deferredScans() {
  const requests: { url: string; deliver: (texture: Texture) => void; fail: () => void }[] = [];
  const load: LoadSurfaceTexture = (url, deliver, fail) => requests.push({ url, deliver, fail });
  return { requests, cache: new SurfaceCache(load) };
}

function projectedSize(arch: ReturnType<typeof buildStoneArch>) {
  arch.geometry.computeBoundingBox();
  const { x, y } = arch.geometry.boundingBox!.getSize(new Vector3()).multiply(arch.scale);
  return [x, y];
}

function disposeChildren(mesh: ReturnType<Facades['draw']>) {
  mesh.geometry.dispose();
  mesh.material.dispose();
  for (const detail of mesh.children) {
    if (detail instanceof Mesh) detail.material.dispose();
  }
}

test('the actual Maiten and Estuary crossings use one arch with different untextured silhouettes', () => {
  const masonry = new Facades('Limestone');
  drawCrossing(
    masonry,
    new Facades('Paving'),
    () => 0.6,
    () => {},
  );
  const city = masonry.draw();
  const maiten = city.children.find(
    (mesh) => mesh.name === stoneArchId && mesh.position.x === 22,
  ) as ReturnType<typeof buildStoneArch>;
  const { requests, cache } = deferredScans();
  const estuary = buildFord(undefined, false, cache);
  assert.ok(maiten);
  assert.equal(maiten.geometry, estuary.geometry);
  assert.equal(estuary.material.map, null);
  assert.equal(requests.length, 0);
  assert.notDeepEqual(projectedSize(maiten), projectedSize(estuary));
  assert.notEqual(maiten.material.color.getHex(), estuary.material.color.getHex());
  estuary.position.x += 10;
  estuary.scale.setScalar(0.2);
  estuary.visible = false;
  assert.equal(maiten.position.x, 22);
  assert.equal(maiten.scale.x, 1);
  assert.equal(maiten.visible, true);
  disposeChildren(city);
  estuary.material.dispose();
});

test('arch instances share scans and release geometry and texture ownership independently', () => {
  const { requests, cache } = deferredScans();
  const first = buildStoneArch({ cache });
  const second = buildFord(undefined, true, cache);
  assert.equal(first.geometry, second.geometry);
  assert.notEqual(first.material, second.material);
  assert.equal(first.material.userData.leased, true);
  assert.equal(first.geometry.userData.leased, true);
  assert.deepEqual(
    requests.map(({ url }) => new URL(url).pathname.split('/').at(-1)),
    ['medieval_blocks_02_diff.jpg', 'medieval_blocks_02_nor_gl.jpg'],
  );
  const diffuse = new Texture(),
    normal = new Texture();
  requests[0].deliver(diffuse);
  requests[1].deliver(normal);
  assert.equal(first.material.map, diffuse);
  assert.equal(second.material.map, diffuse);
  assert.equal(first.material.normalMap, normal);
  assert.equal(second.material.normalMap, normal);
  assert.equal(diffuse.colorSpace, SRGBColorSpace);
  assert.equal(diffuse.wrapS, RepeatWrapping);
  assert.equal(normal.anisotropy, 4);

  let disposedGeometry = 0,
    disposedTextures = 0;
  first.geometry.addEventListener('dispose', () => disposedGeometry++);
  diffuse.addEventListener('dispose', () => disposedTextures++);
  normal.addEventListener('dispose', () => disposedTextures++);
  first.material.dispose();
  first.material.dispose();
  cache.evictUnused();
  assert.equal(disposedGeometry, 0);
  assert.equal(disposedTextures, 0);
  assert.equal(second.material.map, diffuse);
  second.material.dispose();
  assert.equal(disposedGeometry, 1);
  assert.equal(disposedTextures, 0);

  const returnVisit = cache.acquire(limestoneId, 'close');
  assert.equal(returnVisit.map, diffuse);
  assert.equal(requests.length, 2);
  returnVisit.release();
  cache.evictUnused();
  assert.equal(disposedTextures, 2);
});

test('overview and region tiers skip fine artwork, and released close leases ignore delayed scans', () => {
  const { requests, cache } = deferredScans();
  for (const tier of ['overview', 'region'] as const) {
    const lease = cache.acquire(limestoneId, tier);
    assert.equal(lease.map, null);
    lease.release();
  }
  assert.throws(() => cache.acquire('estuary:material/hidden-replacement', 'close'), /Unknown surface/);
  assert.equal(requests.length, 0);

  let redraws = 0;
  const arch = buildStoneArch({ cache, redraw: () => redraws++ });
  arch.material.dispose();
  const newer = cache.acquire(limestoneId, 'close');
  const stale = new Texture();
  let disposed = 0;
  stale.addEventListener('dispose', () => disposed++);
  requests[0].deliver(stale);
  assert.equal(disposed, 1);
  assert.equal(redraws, 0);
  assert.equal(arch.material.map, null);
  assert.equal(newer.map, null);
  requests[1].fail();
  requests[2].deliver(new Texture());
  assert.ok(newer.map);
  requests[3].fail();
  newer.release();
  const retry = cache.acquire(limestoneId, 'close');
  assert.equal(requests.length, 6);
  retry.release();
});
