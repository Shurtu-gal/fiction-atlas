import type { CoverField } from './cover.ts';
import * as THREE from 'three';
import { chartDepth, chartWidth } from '../camera/frame.ts';
import type { Elevation } from '../series/scene.ts';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

function fleck(x:number,z:number) {
  let hash = Math.imul(x,0x1f123bb5) ^ Math.imul(z,0x5f356495);
  hash = Math.imul(hash ^ (hash >>> 15),0x2c1b3c6d);
  return ((hash ^ (hash >>> 12)) >>> 0) / 0x100000000;
}

export function paperNoise(x:number,z:number) {
  const i = Math.floor(x), j = Math.floor(z);
  const u = smoothstep(x-i,0,1), v = smoothstep(z-j,0,1);
  return lerp(lerp(fleck(i,j),fleck(i+1,j),u),lerp(fleck(i,j+1),fleck(i+1,j+1),u),v)-.5;
}

export function paintChartPaper(ctx:CanvasRenderingContext2D,palette:{land:string; sea:string; mountain:string},relief:Elevation,cover?:CoverField) {
  const step = 1, columns = chartWidth/step+1, rows = chartDepth/step+1;
  const elevations = new Float32Array(columns*rows);
  for (let j=0; j<rows; j++) for (let i=0; i<columns; i++) {
    const x = i*step, z = j*step;
    const hill = relief(x,z);
    elevations[j*columns+i] = Math.max(0,hill + smoothstep(hill,.5,5)*(
      paperNoise(x*.056,z*.056)*1.7 + paperNoise(x*.29,z*.29)*.92));
  }
  // Canvas image data is sRGB. Use the same colors that drew the outline
  // to recover fractional land coverage from its antialiased edge pixels.
  const rgb = (css:string) => {
    const {r,g,b} = new THREE.Color(css).getRGB({r:0,g:0,b:0},THREE.SRGBColorSpace);
    return [r*255,g*255,b*255];
  };
  const land = rgb(palette.land), sea = rgb(palette.sea), rock = rgb(palette.mountain);
  const contrast = land.map((c,k)=>c-sea[k]);
  const contrastSq = contrast.reduce((sum,c)=>sum+c*c,0);
  const lit = new Float32Array(elevations.length), exposed = new Float32Array(elevations.length);
  const wash = new Float32Array(elevations.length);
  const pigments=cover ? [0,1,2].map(()=>new Float32Array(wash.length)) : undefined;
  const inks = {forest:[-95,-60,-39],desert:[47,1,-24],steppe:[10,-8,-21],tundra:[34,33,56],marsh:[-46,-24,-4]};
  for (let j=0; j<rows; j++) for (let i=0; i<columns; i++) {
    const k = j*columns+i, x = i*step, z = j*step, h = elevations[k];
    const dx = (elevations[k+Number(i<columns-1)]-elevations[k-Number(i>0)])/(2*step);
    const dz = (elevations[k+(j<rows-1?columns:0)]-elevations[k-(j>0?columns:0)])/(2*step);
    const slope = Math.hypot(dx,dz);
    const hill = smoothstep(h,.4,3.7);
    lit[k] = Math.tanh((dx*.72 + dz*.69)*1.65)*hill;
    exposed[k] = hill*(.3+.52*smoothstep(h,2.2,11));
    if(cover && pigments){
      const {kind,weight}=cover(x+paperNoise(x*.055,z*.055)*15,z+paperNoise(x*.08,z*.08)*11);
      if(kind){
        const flecks=kind==='forest'?paperNoise(x*.24,z*.24)*.52:kind==='desert'?Math.sin(.89*z+.32*x+14*paperNoise(x*.037,z*.037))*.072:0;
        const blend=smoothstep(weight,.05,.95)*(1+flecks-.4*hill);
        for(let c=0;c<3;c++)pigments[c][k]=inks[kind][c]*blend;
      }
    }
    const contour = (h+.1*paperNoise(x*.105,z*.105))/1.85;
    const stroke = 1-smoothstep(Math.abs(contour-Math.round(contour)),.008,.044+slope*.1);
    wash[k] = paperNoise(x*.013,z*.013)*17 + paperNoise(x*.048,z*.048)*9
      + paperNoise(x*.19,z*.19)*5 - 14*stroke*smoothstep(slope,.09,.4)*hill;
  }

  const { width, height } = ctx.canvas;
  const picture = ctx.getImageData(0,0,width,height);
  const px = picture.data;
  for (let y=0; y<height; y++) {
    const z = (y+.5)*(rows-1)/height, j = Math.floor(z), v = z-j;
    for (let x=0; x<width; x++) {
      const u = (x+.5)*(columns-1)/width, i = Math.floor(u), s = u-i;
      const nw = j*columns+i, sw = nw+columns;
      const at = (field:Float32Array) => lerp(lerp(field[nw],field[nw+1],s),lerp(field[sw],field[sw+1],s),v);
      const p = 4*(y*width+x);
      const dry = contrastSq>0 ? clamp(((px[p]-sea[0])*contrast[0]+(px[p+1]-sea[1])*contrast[1]
        +(px[p+2]-sea[2])*contrast[2])/contrastSq,0,1) : 1;
      const grain = (fleck(x,y)+fleck(x>>1,y>>1)*.55-.775)*5.4;
      const light = at(lit), stone = at(exposed), stain = at(wash);
      const summit = smoothstep(at(elevations),5.4,13);
      for (let c=0; c<3; c++) {
        const shadedStone = (rock[c]-land[c])*stone + light*(light>0 ? 68-c*4 : 47+c*4)+summit*(61+17*c);
        const paper = (shadedStone+stain)*dry + stain*(1-dry)*.31;
        px[p+c] += paper + grain + (pigments ? dry*at(pigments[c]) : 0);
      }
    }
  }
  ctx.putImageData(picture,0,0);
}

export function bindPaperDetail(material:THREE.MeshStandardMaterial,blend:{value:number}) {
  material.onBeforeCompile = shader => {
    shader.uniforms.detailBlend = blend;
    shader.vertexShader = 'varying vec3 reliefPoint; attribute vec4 terrainPigment; varying float paperCoverage; varying vec3 localInk;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\npaperCoverage=terrainPigment.a; localInk=terrainPigment.rgb;')
      .replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\nreliefPoint=transformed;');
    shader.fragmentShader = /* glsl */`
      uniform float detailBlend;
      varying vec3 reliefPoint;
      varying float paperCoverage;
      varying vec3 localInk;
      float paperHash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1031,.1079,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float paperWash(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(paperHash(i),paperHash(i+vec2(1.,0.)),f.x),
          mix(paperHash(i+vec2(0.,1.)),paperHash(i+1.),f.x),f.y)-.5;
      }
    `+shader.fragmentShader.replace('#include <map_fragment>',/* glsl */`
      #include <map_fragment>
      vec2 paperPoint=vMapUv*vec2(${chartWidth}.,${chartDepth}.);
      float footprint=length(fwidth(paperPoint));
      float grain=paperWash(paperPoint*8.)*(1.-smoothstep(.035,.12,footprint))*.13;
      float stain=paperWash(paperPoint*2.)*(1.-smoothstep(.16,.53,footprint))*.11;
      if (localInk.r>0.) diffuseColor.rgb=mix(diffuseColor.rgb,localInk,detailBlend*paperCoverage);
      diffuseColor.rgb*=1.+(grain+stain)*paperCoverage*detailBlend;
    `);
  };
}

// A crop has no physical shoreline. Vary the paper at the margin, with a
// restrained diagonal engraving to distinguish it from open water or cloud.
export function paintSurveyMargin(ctx:CanvasRenderingContext2D,unknown:Elevation){
  const {width,height}=ctx.canvas;
  const picture=ctx.getImageData(0,0,width,height);
  const px=picture.data, mask=new Uint8Array(width*height);
  const graphite=[40,61,76];
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=(i+.5)*chartWidth/width, z=(j+.5)*chartDepth/height;
    const value=unknown(x,z);
    if(!value)continue;
    const k=j*width+i;
    mask[k]=Math.round(255*value);
    const broad=paperNoise(x*.024,z*.024);
    const grain=paperNoise(x*.12,z*.12);
    const fade=smoothstep(value,.002,.8+.32*broad+.06*grain);
    const hatch=Math.max(0,Math.cos((x+z*.68)*.76))**10;
    const stain=7*broad+4*grain+5*(fleck(i,j)-.5)+7*hatch;
    for(let c=0;c<3;c++)px[4*k+c]=lerp(px[4*k+c],graphite[c]+stain,fade);
  }
  ctx.putImageData(picture,0,0);
  return mask;
}
