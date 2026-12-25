import {fleck,paperNoise,engraveRelief} from './engraving.ts';
export {paperNoise} from './engraving.ts';
import { waterSegmentDistanceSq,waterBounds,waterPolygonSampler,type WaterPoint,type WaterGeometry } from './water.ts';
import {inciseSlopes} from './drainage.ts';
import {registerRelief} from './coastal-ink.ts';
import {chartStand,riversideGrove} from './stand.ts';
import type { CoverField,WinterStand } from './cover.ts';
import * as THREE from 'three';
import { chartDepth, chartWidth } from '../camera/frame.ts';
import type { Elevation } from '../series/scene.ts';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// A tint at the banks gives small rivers a setting before the detailed bed
// is visible. Take the strongest wash at a confluence, never stack strokes.
export function valleyWash(lines:readonly WaterGeometry[],columns:number,rows:number){
  const field=new Float32Array(columns*rows);
  for(const g of lines){
    if(g.type!=='line')continue;
    const reach=6+Math.min(3,g.width*1.7);
    for(let i=1;i<g.points.length;i++){
      const a=g.points[i-1],b=g.points[i];
      const right=Math.min(columns-1,Math.max(a[0],b[0])+reach);
      const bottom=Math.min(rows-1,Math.max(a[1],b[1])+reach);
      for(let z=Math.max(0,Math.ceil(Math.min(a[1],b[1])-reach));z<=bottom;z++){
        for(let x=Math.max(0,Math.ceil(Math.min(a[0],b[0])-reach));x<=right;x++){
          const k=x+z*columns;
          const t=Math.sqrt(waterSegmentDistanceSq(x,z,a,b))/reach;
          if(t<1)field[k]=Math.max(field[k],(1-t)*(1-t));
        }
      }
    }
  }
  return field;
}

// These gradients distinguish broad landscapes independently of the vegetation
// type. The same woodland can grow on dark high ground and on a light delta.
export interface District {
  rim:WaterPoint[];
  fade:number;
  colour:[number,number,number];
}
function regionalColour(districts:readonly District[]){
  const layers=districts.map(({rim,fade,colour})=>({
    ...waterBounds(rim),fade,colour,distance:waterPolygonSampler([rim],fade+1),
  }));
  return (x:number,z:number,pigments:Float32Array[],k:number,strength:number)=>{
    for(const zone of layers){
      const {fade}=zone;
      if(x<zone.left-fade || x>zone.right+fade || z<zone.top-fade || z>zone.bottom+fade)continue;
      const value=strength*smoothstep(zone.distance(x,z),-fade,fade);
      for(let i=0;i<3;i++)pigments[i][k]+=zone.colour[i]*value;
    }
  };
}

// Local rock provinces may replace the default pasture, snow and scree
// pigments. Colours are expressed in the same sRGB bytes as the canvas.
export type Bedrock=(x:number,z:number)=>{weight:number;colour:[number,number,number]}|undefined;

export function paintChartPaper(ctx:CanvasRenderingContext2D,palette:{land:string; sea:string; mountain:string;districts?:readonly District[];bedrock?:Bedrock;winterStand?:WinterStand},relief:Elevation,cover?:CoverField,water:readonly WaterGeometry[]=[],shelf?:Uint8Array,pad=0) {
  const step = 1, columns = (chartWidth+2*pad)/step+1, rows = (chartDepth+2*pad)/step+1;
  const elevations = new Float32Array(columns*rows);
  const courses=pad ? water.map(g=>g.type==='polygon'?g:
    {...g,points:g.points.map(([x,z])=>[x+pad,z+pad] as const)}) : water;
  const floodplain=valleyWash(courses,columns,rows);
  for (let j=0; j<rows; j++) for (let i=0; i<columns; i++) {
    const x = i*step-pad, z = j*step-pad;
    const hill = relief(x,z);
    elevations[j*columns+i] = hill*(1-.68*floodplain[j*columns+i]);
  }
  inciseSlopes(elevations,columns,rows);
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
  const canopy=new Float32Array(wash.length);
  const sand=new Float32Array(wash.length);
  const tint=palette.districts && regionalColour(palette.districts);
  const pigments=cover||tint ? [0,1,2].map(()=>new Float32Array(wash.length)) : undefined;
  const inks = {forest:[-94,-72,-44],desert:[56,19,2],steppe:[25,14,4],tundra:[43,54,99],marsh:[-57,-27,-7]};
  for (let j=0; j<rows; j++) for (let i=0; i<columns; i++) {
    const k = j*columns+i, x = i*step-pad, z = j*step-pad, h = elevations[k];
    const dx = (elevations[k+Number(i<columns-1)]-elevations[k-Number(i>0)])/(2*step);
    const dz = (elevations[k+(j<rows-1?columns:0)]-elevations[k-(j>0?columns:0)])/(2*step);
    const slope = Math.hypot(dx,dz);
    const hill = smoothstep(h,.12,2.5);
    // Combine broad illumination with the local slope. Opposing slopes
    // read as a valley even in the downsampled overview.
    const west=elevations[j*columns+Math.max(0,i-4)], east=elevations[j*columns+Math.min(columns-1,i+4)];
    const north=elevations[Math.max(0,j-4)*columns+i], south=elevations[Math.min(rows-1,j+4)*columns+i];
    const diffuse=(dx*.78+dz*.62)/Math.sqrt(.56+slope*slope);
    const face=Math.tanh(((east-west)*1.12+(south-north)*.88)*.18);
    const recess=clamp((4*h-west-east-north-south)*.067,-.42,.32);
    lit[k]=(diffuse*.69+face*.34+recess*.48)*(.22+.78*hill);
    exposed[k] = hill*(.48+.48*smoothstep(h,1.7,7));
    if(pigments){
      const bend=paperNoise(x*.023,z*.021)*18;
      const turn=paperNoise(z*.026+7,x*.018)*15;
      const {kind,weight=0}=cover?.(x+bend+paperNoise(x*.071,z*.059)*14+paperNoise(x*.29,z*.24)*7,
        z+turn+paperNoise(x*.08,z*.08)*13+paperNoise(x*.22,z*.27)*7)??{};
      const winter=palette.winterStand?.(x,z);
      if(winter!==undefined){
        // The authored tree line already includes clumps and wind breaks.
        // A second distortion would move the trees onto the cleared strip.
        canopy[k]=winter*(1-.37*hill)*(1-.32*floodplain[k]);
        for(let c=0;c<3;c++)pigments[c][k]=inks.forest[c]*canopy[k];
      }else if(kind){
        if(kind==='forest'){
          // Stand-scale clearings and thinner trees around exposed summits.
          // They change the visual density without inventing named meadows.
          const grove=paperNoise(.032*x+.05*turn,.041*z+.04*bend);
          const actual=cover!(x,z);
          const stand=chartStand(x,z,actual.kind==='forest'?actual.weight:0);
          const margin=smoothstep(weight+.21*grove,.13,.83);
          const dense=(.26*margin+.84*stand)*(1-.81*hill)*(1-.55*floodplain[k]);
          canopy[k]=clamp(dense*(.97-.34*grove),0,1);
        }
        if(kind==='desert')sand[k]=smoothstep(weight,.06,.96)*(1-hill);
        const flecks=kind==='forest'?paperNoise(x*.24,z*.24)*.36+paperNoise(x*.065,z*.09)*.32:0;
        const coverLimit=kind==='forest'? .18+.82*canopy[k]:1.;
        const blend=smoothstep(weight,.035,.985)*(1+flecks-.46*hill)*coverLimit;
        for(let c=0;c<3;c++)pigments[c][k]=inks[kind][c]*blend;
      }
      if(winter===undefined && floodplain[k]>0 && !kind && !cover?.(x,z).kind){
        const flood=riversideGrove(x,z,7*(1-Math.sqrt(floodplain[k])));
        canopy[k]=chartStand(x,z,flood)*(1-hill);
        for(let c=0;c<3;c++)pigments[c][k]+=.73*inks.forest[c]*canopy[k];
      }
      tint?.(x+bend+paperNoise(z*.06,x*.051)*10,z+turn+paperNoise(x*.074,z*.043)*10,
        pigments,k,(1-.76*hill)*(1-.44*canopy[k])*(1-.37*floodplain[k]));
    }
    // Break the broad hillside into small planes. The shadow on the
    // lee face uses the same light direction as the surrounding wash.
    if(hill>.03){
      const lee=Math.max(0,elevations[Math.max(0,j-3)*columns+Math.max(0,i-4)]-h-1.6);
      lit[k]-=Math.min(.26,lee*.11)*hill;
    }
    const contour = (h+.1*paperNoise(x*.105,z*.105))/1.85;
    const stroke = 1-smoothstep(Math.abs(contour-Math.round(contour)),.008,.044+slope*.1);
    const t=paperNoise(x*.012,z*.014), d=paperNoise(z*.049+t*2,x*.028-t*1.2);
    const lowland=t*29+d*27+paperNoise(x*.15+d,z*.14+2*t)*15+paperNoise(x*.31,z*.38)*10;
    // Dunes occupy patches, and turn with the broad swales. Keep open flats
    // between them so the desert never reads as an evenly ruled polygon.
    const drift=sand[k]?paperNoise(x*.018,z*.024):0;
    const swale=sand[k]?sand[k]*smoothstep(drift,-.2,.27)*(
      6*Math.sin(.72*z+.38*x+26*drift+5*paperNoise(x*.084,z*.036))+
      13*paperNoise(x*.055+drift,z*.23+drift)):0;
    wash[k] = lowland + swale - 9*stroke*smoothstep(slope,.09,.4)*hill;
  }

  const { width, height } = ctx.canvas;
  const forest=new Uint8Array(width*height);
  const surface=new Float32Array(width*height);
  const engraving=engraveRelief(elevations,columns,rows,width,height,0,surface);
  registerRelief(ctx.canvas,surface,width,height);
  const picture = ctx.getImageData(0,0,width,height);
  const px = picture.data;
  for (let y=0; y<height; y++) {
    const z = (y+.5)*(rows-1)/height, j = Math.floor(z), v = z-j;
    for (let x=0; x<width; x++) {
      const u = (x+.5)*(columns-1)/width, i = Math.floor(u), s = u-i;
      const nw = j*columns+i, sw = nw+columns;
      const at = (field:Float32Array) => lerp(lerp(field[nw],field[nw+1],s),lerp(field[sw],field[sw+1],s),v);
      const p = 4*(y*width+x);
      // Fully deep ocean is shaded entirely on the GPU.
      if(shelf && shelf[p/4]===255)continue;
      const dry = contrastSq>0 ? clamp(((px[p]-sea[0])*contrast[0]+(px[p+1]-sea[1])*contrast[1]
        +(px[p+2]-sea[2])*contrast[2])/contrastSq,0,1) : 1;
      forest[y*width+x]=Math.round(255*dry*Math.min(1,at(canopy)));
      const grain = (fleck(x,y)+fleck(x>>1,y>>1)*.55-.775)*6;
      const stone = at(exposed), stain = at(wash);
      const chip=stone>.01?paperNoise((u+.43*z)*.61,(z-.43*u)*.48):0;
      const cut=engraving[p/4];
      const light=at(lit)*.69+chip*.28*stone;
      const crag=stone*fleck(y,x)*.75;
      // Snow persists in high catchments. Keep lower, exposed spurs in
      // rock so a chain does not turn into a row of equal white teeth.
      const snowline=stone>0 ? paperNoise(u*.036,z*.028)*5.8+paperNoise(z*.014,u*.012)*2.4 : 0;
      const summit = smoothstep(at(elevations)+chip*2.1-light*.58+cut*.014+snowline,8.3,12.7);
      const sunlit=clamp(.59+light*.48+cut*.009,.15,1);
      const pasture=(1-stone)*(1.-Math.min(1,at(canopy)+at(sand)));
      const bank=at(floodplain)*(1.-stone*.83);
      const scrub=at(sand);
      const thirst=dry>0 ? paperNoise(u*.012+7,z*.011-3) : 0;
      const soil=dry>0 ? paperNoise(u*.024+thirst*2,z*.018-3.8*thirst) : 0;
      const depth=shelf?shelf[p/4]/255:1;
      const shoal=(1-depth)**2, foam=1-smoothstep(depth,.01,.128);
      const seaTone=dry<1?.5*paperNoise(u*.015,z*.015)+paperNoise(u*.057,z*.054)*.26:0;
      const climate=thirst+soil*.59;
      const outcrop=dry>0 ? palette.bedrock?.(u-pad,z-pad) : undefined;
      for (let c=0; c<3; c++) {
        const cliff=rock[c]*.34+[121,111,106][c]*.66;
        const shadedStone=(cliff-land[c])*stone+light*(light>0?51-c*4:49-c*10)+summit*(48+c*11+29*sunlit)
          +cut*(cut>0?.96-c*.096:.82-c*.14)+crag*chip*31;
        const greens=c===0?-37+climate*67:c===1?-25+climate*38:-17+climate*10;
        const dryEarth=scrub*((c===0?56:c===1?36:31)*soil+(c===0?-9:c===1?-13:-4)*thirst);
        const river=c===0?-48:c===1?-21:-12;
        const lagoon=shoal*(c===0?2:c===1?43:44)+foam*(c===0?44:35)+seaTone*32-9;
        const paper=(shadedStone+dryEarth+stain*(1-.46*stone)+pasture*greens+bank*river)*dry+lagoon*(1-dry);
        const base=px[p+c]+paper+(pigments ? dry*at(pigments[c]) : 0);
        if(outcrop){
          const local=outcrop.colour[c]+light*(43-4*c)+cut*(cut>0?.71:.47)+chip*11;
          px[p+c]=grain+lerp(base,Math.max(12,local),dry*outcrop.weight);
        }else px[p+c]=grain+base;
      }
    }
  }
  ctx.putImageData(picture,0,0);
  return forest;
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
