import { snowOnStructure } from './snow.ts';
import * as THREE from 'three';
import { facadeMaterial, opaqueShadow, type Surface } from './facades.ts';
import { surfaceRepeat } from '../../engine/materials/catalog.ts';

const finishes = new Map<string, [Surface, string]>([
  ['gable', ['Tile', 'shared:material/clay-tile']],
  ['block', ['Limestone', 'shared:material/limestone']],
  ['round', ['Limestone', 'shared:material/limestone']],
  ['vault', ['Limestone', 'shared:material/limestone']],
  ['hip', ['Tile', 'shared:material/clay-tile']],
  ['shingle', ['Tile', 'shared:material/roof-slate']],
  ['pitched turret', ['Tile', 'shared:material/clay-tile']],
  ['plaster', ['Plaster', 'shared:material/plaster']],
  ['joinery', ['Carpentry', 'shared:material/timber']],
  ['pediment', ['Carpentry', 'shared:material/timber']],
]);

// Batch by silhouette. Reconstruct the face dimensions from each instance
// so the same stone course fits a round tower and a short section of wall.
export function dressInstances(object: THREE.Group, redraw?: () => void) {
  for (const mesh of object.children) {
    if (
      mesh instanceof THREE.Group &&
      (mesh.name === 'Chapter approach' || mesh.name === 'Dwelling finishes')
    ) {
      dressInstances(mesh, redraw);
    }
    if (
      mesh instanceof THREE.Mesh &&
      (mesh.name === 'Cut stone' || (mesh.name === 'Ground inlays' && mesh.userData.surfaceId))
    ) {
      mesh.material.dispose();
      mesh.material = facadeMaterial('Limestone', redraw, { surfaceId: mesh.userData.surfaceId });
      mesh.onBeforeShadow = opaqueShadow;
    }
    if (!(mesh instanceof THREE.InstancedMesh)) continue;
    const finish = finishes.get(mesh.name);
    if (!finish) continue;
    const [surface, base] = finish;
    const id = mesh.userData.surfaceId ?? base;
    const drum = mesh.name === 'round';
    const roof = mesh.name === 'gable';
    const turret = mesh.name === 'pitched turret';
    const material = facadeMaterial(surface, redraw, { surfaceId: id });
    material.vertexColors = mesh.geometry.hasAttribute('color');
    const prepare = material.onBeforeCompile;
    material.customProgramCacheKey = () =>
      'instanced-' + id + (roof ? '-gable' : turret ? '-spire' : drum ? '-drum' : '');
    material.onBeforeCompile = (shader, renderer) => {
      prepare.call(material, shader, renderer);
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
        #include <uv_vertex>
        vec3 extent = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec3 local = position * extent;
        vec2 faceUV = abs(normal.y) > .86 ? local.xz :
          (abs(normal.x) > .68 ? local.zy : local.xy);
        ${drum ? 'if (abs(normal.y)<.5) faceUV=vec2(uv.x*3.14159*extent.x,local.y);' : ''}
        ${roof ? 'if (abs(normal.x)<.4) faceUV=vec2(local.x, length(vec2(local.z,local.y-extent.y*.5)));' : ''}
        ${turret ? 'if (normal.y>0.) faceUV=vec2(uv.x*3.14159*extent.x,uv.y*length(vec2(extent.x*.5,extent.y)));' : ''}
        faceUV /= ${surfaceRepeat(id).toFixed(3)};
        #ifdef USE_MAP
          vMapUv=faceUV;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv=faceUV;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv=faceUV;
        #endif
        #ifdef USE_AOMAP
          vAoMapUv=faceUV;
        #endif
      `,
      );
    };
    if (mesh.userData.snow) snowOnStructure(material, mesh.userData.snow === 'roof');
    mesh.material.dispose();
    mesh.material = material;
    mesh.onBeforeShadow = opaqueShadow;
  }
}
