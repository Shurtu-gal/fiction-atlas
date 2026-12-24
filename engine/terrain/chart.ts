import { registerShelf,shelfField,withSeaContours } from './coastal-ink.ts';
import * as THREE from 'three';
import { chartWidth,chartDepth,frameFor } from '../camera/frame.ts';
import { compileWater,type WaterFeature } from './water.ts';
import { sheetWaterDistance } from './water-sheet.ts';
import { sampleElevation } from './relief-grid.ts';
import { drawWater } from '../renderer/water-surface.ts';
import type { MapPanel, Point, ReliefGrid } from '../series/atlas-types.ts';
import type { SceneProfile, RegionalTerrain } from '../series/scene.ts';
import type { SeriesPack } from '../series/pack.ts';

// This is the data-driven scene adapter for packs without bespoke terrain.
// Geography uses the edition frame. Local diagrams use their own sheet units.
export interface ChartRecipe {
  // Ring vertices and centreline points are in source coordinates. Line widths
  // are drawing units, independent of distortion in a source plate.
  water: readonly WaterFeature[];
  land: string;
  sea: string;
  highlights: readonly string[];
  framing?: SceneProfile['framing'];
  relief?: (x:number,z:number)=>number;
  builders?: Record<string,(panel:MapPanel,redraw?:()=>void)=>THREE.Object3D>;
}

function worldMaterial(texture:THREE.Texture,cut:THREE.Vector4) {
  const m=new THREE.MeshStandardMaterial({map:texture,roughness:.98});
  m.onBeforeCompile=s=>{
    s.uniforms.cut={value:cut};
    s.vertexShader='varying vec2 xy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nxy=position.xz;');
    s.fragmentShader='uniform vec4 cut; varying vec2 xy;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',
      'if (xy.x>cut.x && xy.y>cut.y && xy.x<cut.z && xy.y<cut.w) discard;');
  };
  return withSeaContours(m,texture);
}

export function chartScene(pack:SeriesPack,recipe:ChartRecipe):SceneProfile {
  const {toChart}=frameFor(pack.bounds);
  const water=compileWater(recipe.water.map(f=>({...f, anchor:f.anchor && toChart(f.anchor),
    geometry:f.geometry.type==='polygon' ? {type:'polygon',rings:f.geometry.rings.map(r=>r.map(toChart))} :
      {...f.geometry,points:f.geometry.points.map(toChart)}})));
  const [w,d]=[120,90];
  const heightAt=(x:number,z:number)=>{
    const dry=-water.shoreDistance(x,z);
    return dry<0 ? Math.max(-1.5,.35*dry) : Math.min(1,dry*.24)+(recipe.relief?.(x,z)??0)*THREE.MathUtils.smoothstep(dry,0,9);
  };
  function build(panel:MapPanel|undefined,origin:Point,scale:number,grid:ReliefGrid,redraw?:()=>void):RegionalTerrain {
    const mesh=new THREE.PlaneGeometry(w,d,180,135).rotateX(-Math.PI/2).translate(w/2,0,d/2);
    const p=mesh.getAttribute('position'), target=p.clone();
    const attributes=new Float32Array(p.count*4);
    const bank=panel?.terrain.some(shape=>shape.tone==='river'||shape.tone==='water') && sheetWaterDistance(panel);
    const height=(x:number,z:number)=>{
      const parent=heightAt(origin[0]+x*scale,origin[1]+z*scale)/scale;
      if(!bank)return parent;
      const edge=Math.min(x,w-x,z,d-z);
      return THREE.MathUtils.lerp(parent,Math.max(-1.5,Math.min(1,bank(x,z)*.45)),THREE.MathUtils.smoothstep(edge,0,12));
    };
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      const base=sampleElevation(grid,(origin[0]+x*scale)/chartWidth,(origin[1]+z*scale)/chartDepth);
      p.setY(i,base/scale);
      target.setY(i,height(x,z));
      attributes[i*4+3]=1;
    }
    mesh.morphAttributes.position=[target];
    mesh.setAttribute('terrainPigment',new THREE.BufferAttribute(attributes,4));
    mesh.computeVertexNormals();
    const material=new THREE.MeshStandardMaterial({color:recipe.land,roughness:1});
    const surface=new THREE.Mesh(mesh,material);
    surface.receiveShadow=true;
    const details=new THREE.Group(), pigment={value:0};
    if(panel) {
      const landmark=recipe.builders?.[panel.id]?.(panel,redraw);
      if(landmark) details.add(landmark);
    }
    const cut=new THREE.Vector4(...origin,origin[0]+w*scale,origin[1]+d*scale);
    return {surface,water:drawWater(mesh,pigment,false),details,cut,pigment,height};
  }
  return {
    id:pack.id,bounds:pack.bounds,assets:pack.requires,sheetSize:[w,d],framing:recipe.framing??{},
    principal:new Set(recipe.highlights),worldMaterial,
    createWorldArt(adaptive=true){
      const canvas=document.createElement('canvas');
      canvas.width=chartWidth*2;canvas.height=chartDepth*2;
      const ctx=canvas.getContext('2d')!;
      ctx.scale(2,2);
      const coasts=water.features.filter(f=>f.kind==='coast');
      ctx.fillStyle=coasts.length?recipe.sea:recipe.land;
      ctx.fillRect(0,0,chartWidth,chartDepth);
      for(const f of water.features){
        if(f.geometry.type!=='polygon'){
          if(!adaptive) {
            ctx.beginPath();
            ctx.moveTo(...f.geometry.points[0]);
            for(const point of f.geometry.points.slice(1))ctx.lineTo(...point);
            ctx.strokeStyle=recipe.sea;
            ctx.lineWidth=f.geometry.width;
            ctx.stroke();
          }
          continue;
        }
        if(adaptive && f.kind==='lake') continue;
        ctx.fillStyle=f.kind==='coast'||f.kind==='island'?recipe.land:recipe.sea;
        ctx.beginPath();
        for(const ring of f.geometry.rings){
          ctx.moveTo(...ring[0]);
          for(const p of ring.slice(1))ctx.lineTo(...p);
          ctx.closePath();
        }
        ctx.fill('evenodd');
      }
      if(coasts.length){
        const mask=document.createElement('canvas');
        mask.width=canvas.width; mask.height=canvas.height;
        const ink=mask.getContext('2d')!;
        ink.scale(2,2);
        for(const f of water.features) {
          if(f.geometry.type!=='polygon' || f.kind==='lake')continue;
          ink.globalCompositeOperation=f.kind==='inlet'?'destination-out':'source-over';
          ink.beginPath();
          for(const ring of f.geometry.rings) {
            ink.moveTo(...ring[0]);
            for(const pt of ring.slice(1))ink.lineTo(...pt);
            ink.closePath();
          }
          ink.fill('evenodd');
        }
        const raster=ink.getImageData(0,0,mask.width,mask.height);
        registerShelf(canvas,shelfField(raster.data,mask.width,mask.height,2));
      }
      const grid={columns:321,rows:193,heights:Array.from({length:321*193},(_,i)=>heightAt((i%321)*chartWidth/320,Math.floor(i/321)*chartDepth/192))};
      return {canvas,grid,water,cityCoast:()=>undefined,hillside:(left,top,step)=>(i,j)=>heightAt(left+i*step,top+j*step)};
    },
    buildRegionalTerrain:(panel,origin,scale,grid,_texture,_inset,_coast,_roads,redraw)=>build(panel,origin,scale,grid,redraw),
    buildOpenTerrain:(x,z,grid)=>build(undefined,[x-w/2,z-d/2],1,grid),
    populateLandscape(terrain){
      for(const obj of [terrain.surface,terrain.water,terrain.details]) obj.position.set(terrain.cut.x,0,terrain.cut.y);
      const height=terrain.height;
      terrain.height=(x,z)=>height(x-terrain.cut.x,z-terrain.cut.y);
    },
  };
}
