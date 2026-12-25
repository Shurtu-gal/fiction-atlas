import * as THREE from 'three';
import { facadeMaterial, opaqueShadow, type Surface } from './facades.ts';
import { architectureSurface as finish, shadeArchitecture } from './micro-surfaces.ts';
import { surfaceRepeat, type SurfaceCache } from '../../engine/materials/catalog.ts';

const catalogue = new Map<number, [Surface, string]>([
  [finish.masonry, ['Limestone', 'shared:material/limestone']],
  [finish.plaster, ['Plaster', 'shared:material/plaster']],
  [finish.tile, ['Tile', 'shared:material/clay-tile']],
  [finish.timber, ['Carpentry', 'shared:material/timber']],
  [finish.paving, ['Paving', 'shared:material/cobbles']],
]);

// Batch by finish within each city part, never by building. Keep the authored
// tint, UV axes and wear on each face. The chart and distant silhouette have
// no dependency on these scans. The original shader works while loading.
export function dressCity(group: THREE.Group, redraw?: () => void, cache?: SurfaceCache) {
  const finishes = new Map<string, THREE.MeshStandardMaterial>();
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.MeshStandardMaterial)) return;
    const geometry: THREE.BufferGeometry = object.geometry;
    const samples = geometry.getAttribute('architecture');
    if (!samples || geometry.index || geometry.userData.leased) return;
    const original = object.material;
    const bins = new Map<number, number[]>();
    const uv = new THREE.BufferAttribute(new Float32Array(samples.count * 2), 2);
    for (let i = 0; i < samples.count; i += 3) {
      const tag = samples.getZ(i);
      const spec = catalogue.get(tag);
      const size = spec ? surfaceRepeat(spec[1]) : 1;
      let bin = bins.get(tag);
      if (!bin) bins.set(tag, (bin = []));
      for (let j = i; j < i + 3; j++) {
        uv.setXY(j, samples.getX(j) / size, samples.getY(j) / size);
        bin.push(j);
      }
    }
    const materials: THREE.MeshStandardMaterial[] = [];
    let offset = 0;
    for (const [tag, indices] of bins) {
      let material = original;
      const spec = catalogue.get(tag);
      if (spec) {
        const key = [tag, original.transparent, original.depthWrite, original.side].join('/');
        let scan = finishes.get(key);
        if (!scan) {
          scan = facadeMaterial(spec[0], redraw, { surfaceId: spec[1], cache });
          const pigment = scan.onBeforeCompile;
          shadeArchitecture(scan);
          const courses = scan.onBeforeCompile;
          scan.onBeforeCompile = (shader, renderer) => {
            pigment.call(scan, shader, renderer);
            courses.call(scan, shader, renderer);
          };
          scan.customProgramCacheKey = () => 'illustrated-city-scan-v1';
          scan.side = original.side;
          scan.transparent = original.transparent;
          scan.depthWrite = original.depthWrite;
          scan.userData.surface = spec[1];
          finishes.set(key, scan);
        }
        material = scan;
      }
      geometry.addGroup(offset, indices.length, materials.length);
      materials.push(material);
      offset += indices.length;
    }
    if (!materials.includes(original)) original.dispose();
    geometry.setAttribute('uv', uv);
    geometry.setIndex([...bins.values()].flat());
    object.material = materials;
    object.onBeforeShadow = opaqueShadow;
  });
  return group;
}
