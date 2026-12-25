import * as THREE from 'three';
import {facadeMaterial,opaqueShadow,type Surface} from './facades.ts';
import {surfaceRepeat} from '../../engine/materials/catalog.ts';

const finishes=new Map<string,[Surface,string]>([
  ['gable',['Tile','shared:material/clay-tile']],
  ['block',['Limestone','shared:material/limestone']],
  ['round',['Limestone','shared:material/limestone']],
  ['vault',['Limestone','shared:material/limestone']],
  ['hip',['Tile','shared:material/clay-tile']],
  ['plaster',['Plaster','shared:material/plaster']],
  ['joinery',['Carpentry','shared:material/timber']],
]);

// Batch by silhouette. Reconstruct the face dimensions from each instance
// so the same stone course fits a round tower and a short section of wall.
export function dressInstances(object:THREE.Group,redraw?:()=>void){
  for(const mesh of object.children){
    if(mesh instanceof THREE.Group && (mesh.name==='Chapter approach'||mesh.name==='Dwelling finishes')){
      dressInstances(mesh,redraw);
    }
    if(!(mesh instanceof THREE.InstancedMesh))continue;
    const finish=finishes.get(mesh.name);
    if(!finish)continue;
    const [surface,id]=finish;
    const roof=mesh.name==='gable';
    const material=facadeMaterial(surface,redraw,{surfaceId:id});
    material.vertexColors=roof;
    const prepare=material.onBeforeCompile;
    material.customProgramCacheKey=()=>'instanced-'+id;
    material.onBeforeCompile=(shader,renderer)=>{
      prepare.call(material,shader,renderer);
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec3 extent = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec3 local = position * extent;
        vec2 faceUV = abs(normal.y) > .86 ? local.xz :
          (abs(normal.x) > .68 ? local.zy : local.xy);
        ${roof?'if (abs(normal.x)<.4) faceUV=vec2(local.x, length(vec2(local.z,local.y-extent.y*.5)));':''}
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
      `);
    };
    mesh.material.dispose();
    mesh.material=material;
    mesh.onBeforeShadow=opaqueShadow;
  }
}
