import { strict as assert } from 'node:assert';
import test from 'node:test';
import { Mesh, MeshStandardMaterial, Texture } from 'three';
import { dressCity } from '../assets/architecture/city-surfaces.ts';
import { SurfaceCache } from '../engine/materials/catalog.ts';
import { buildCityArt } from '../series/malazan/scene/city-art.ts';
import { citySites } from '../series/malazan/city-sites.ts';
import { geography } from '../series/malazan/geography.ts';
import { wardHeight } from '../series/malazan/letheras-plan.ts';

test('each settlement outside the Darujhistan renderer has textured close geometry and reuses the scans', () => {
  const loads = new Set<string>();
  const cache = new SurfaceCache((url, done) => {
    assert.ok(!loads.has(url), url);
    loads.add(url);
    done(new Texture());
  }, 10);
  for (const { id } of geography.filter((g) => g.kind === 'city' && g.id !== 'darujhistan')) {
    assert.ok(citySites[id], id);
    const building = buildCityArt(id, id === 'letheras' ? wardHeight : () => 1, [], true);
    const city = dressCity(building, undefined, cache);
    const surfaces = new Set<string>();
    const materials = new Set<MeshStandardMaterial>();
    city.traverse((mesh) => {
      if (!(mesh instanceof Mesh) || !mesh.geometry.getAttribute('architecture')) return;
      const g = mesh.geometry;
      assert.ok(g.getAttribute('uv').array.every(Number.isFinite));
      const n = g.getAttribute('position').count;
      assert.equal(g.getAttribute('uv').count, n);
      assert.equal(g.index.count, n, id);
      let cursor = 0;
      for (const group of g.groups) {
        assert.equal(group.start, cursor);
        cursor += group.count;
        const material = mesh.material[group.materialIndex];
        materials.add(material);
        if (!material.userData.surface) continue;
        assert.ok(material.map && material.normalMap && material.vertexColors, id);
        surfaces.add(material.userData.surface);
      }
      assert.equal(cursor, n);
      g.dispose();
    });
    for (const type of ['plaster', 'limestone'])
      assert.ok(surfaces.has('shared:material/' + type), id + ' ' + type);
    for (const m of materials) m.dispose();
  }
  assert.ok(loads.size >= 10);
});
