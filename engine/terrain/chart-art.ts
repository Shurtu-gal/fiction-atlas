import type { CoverField } from './cover.ts';
import * as THREE from 'three';
import { chartDepth, chartWidth } from '../camera/frame.ts';
import type { Point } from '../series/atlas-types.ts';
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

type House = { x:number; z:number; y:number; width:number; depth:number; wall:number;
  pitch:number; yaw:number; hipped:boolean; dye:number };
type Piece = { x:number; z:number; y:number; width:number; depth:number; tall:number; yaw:number; ink:THREE.Color };

export function buildSettlement(id:string,center:Point,roofColor:string,dry:Elevation,height:Elevation) {
  const roof = new THREE.Color(roofColor);
  const saturation = roof.getHSL({h:0,s:0,l:0},THREE.SRGBColorSpace).s;
  let seed = 0;
  for (const char of id) seed = Math.imul(seed,31)+char.charCodeAt(0)|0;
  const random = () => {
    seed = Math.imul(seed,1664525)+1013904223|0;
    return (seed>>>0)/0x100000000;
  };
  const yaw = (random()-.5)*1.7, phase = random()*2.1;
  const along = (east:number) => Math.sin(east*.074+phase)*5.7 + Math.sin(east*.151)*1.1;
  const site = (east:number,south:number):Point => [
    center[0]+east*Math.cos(yaw)+south*Math.sin(yaw),
    center[1]-east*Math.sin(yaw)+south*Math.cos(yaw),
  ];
  const occupied: {at:Point; radius:number}[] = [];
  // A shore marker can be on a bank, so start the test a short way
  // toward the lot. Never imply a second town across a water channel.
  const connected=(x:number,z:number)=>{
    const dx=x-center[0],dz=z-center[1],steps=Math.ceil(Math.hypot(dx,dz)/.85);
    for(let i=2;i<steps;i++)if(dry(center[0]+dx*i/steps,center[1]+dz*i/steps)<0)return false;
    return true;
  };
  const clear = ([x,z]:Point,radius:number,parent?:Point) => dry(x,z)>radius+.23 && height(x,z)>.05 && connected(x,z)
    && occupied.every(({at:[a,b],radius:r})=>(a===parent?.[0] && b===parent?.[1]) || Math.hypot(x-a,z-b)>radius+r);
  const houses:House[] = [];
  // Offset the farmyards around two bends and leave a green at the fork.
  const lots:readonly (readonly [number,number,number?])[] = [
    [-37,-6],[-28,-6],[-19,-7,1],[-30,-15],[-20,-18],[-12,-15],
    [-32,7],[-22,8],[-12,9],[-25,17],[-14,19],
    [9,-8,1],[20,-7],[31,-6],[17,-16],[28,-16],[37,-12],
    [30,6],[40,6],[25,20,1],[34,17],[40,15],
  ];
  for (const [station,offset,hall] of lots) {
    const east = station+(random()-.5)*2.2;
    const at = site(east,along(east)+offset+(random()-.5)*1.9);
    const width = (hall ? 6.4 : 3.45)+random()*1.55;
    const depth = (hall ? 4.05 : 3)+random()*1.7;
    const radius = Math.hypot(width,depth)*.57;
    const tangent = Math.atan2(along(east+.5)-along(east-.5),1);
    const angle = yaw-tangent+(offset>0 ? Math.PI : 0)+(random()-.5)*.6;
    const hipped = random()<.69 - saturation*1.05;
    const wall = (hall ? 3.0 : 1.75)+random()*1.35;
    const pitch = (hipped ? .7 : 1.25)+saturation*1.6+random()*1.05;
    const dye = random();
    if (!clear(at,radius)) continue;
    const [x,z]=at;
    const corners=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([a,b])=>{
      const dx=a*width*.5, dz=b*depth*.5;
      return height(x+dx*Math.cos(angle)+dz*Math.sin(angle),z-dx*Math.sin(angle)+dz*Math.cos(angle));
    });
    const base=Math.min(...corners), rise=Math.max(...corners)-base;
    if (rise>2.15 || base<=.05) continue;
    occupied.push({at,radius:radius*.94});
    houses.push({x,z,y:base-.12,width,depth,wall:wall+rise,pitch,yaw:angle,hipped,dye});
  }

  const settlement=new THREE.Group();
  settlement.name='Illustrated settlement';
  if (!houses.length) return settlement;
  const boxes:Piece[]=[], gables:Piece[]=[], hips:Piece[]=[], bark:Piece[]=[], crowns:Piece[]=[], junipers:Piece[]=[];
  const geometry = new THREE.BufferGeometry();
  const soil:number[] = [], pigment:number[] = [];
  const tan = new THREE.Color('#b29263').lerp(roof,.10);
  const dust = new THREE.Color('#c7a576').lerp(roof,.09);
  const shadow = new THREE.Color('#40502f');
  const moss = new THREE.Color('#74804f');
  function paint([x,z]:Point,ink:THREE.Color,alpha:number) {
    soil.push(x,height(x,z)+.09,z);
    pigment.push(ink.r,ink.g,ink.b,alpha);
  }
  function dab(x:number,z:number,width:number,depth:number,angle:number,ink:THREE.Color,opacity:number) {
    const sides=10, a=Math.cos(angle), b=Math.sin(angle);
    const rim=Array.from({length:sides},(_,i):Point=>{
      const theta=i*Math.PI*2/sides;
      const u=Math.cos(theta)*width, v=Math.sin(theta)*depth;
      return [x+u*a+v*b,z-u*b+v*a];
    });
    if (dry(x,z)<Math.max(width,depth)) return;
    for (const [i,at] of rim.entries()) {
      paint([x,z],ink,opacity);
      paint(rim[(i+1)%sides],ink,0);
      paint(at,ink,0);
    }
  }
  function lane(point:(t:number)=>Point,start:number,end:number,width:number) {
    const shoulders=[-1,-.75,-.26,.17,.55,.79,1];
    const colors=[tan,tan,dust,tan,dust,tan,tan];
    const opacity=[0,.67,.86,.95,.87,.60,0];
    const stations=Array.from({length:end-start+1},(_,i)=>{
      const t=start+i, at=point(t), next=point(t+.1);
      const run=Math.hypot(next[0]-at[0],next[1]-at[1]);
      const span=width*(.87+paperNoise(at[0]*.25,at[1]*.25)*.26);
      return {dry:dry(...at)>span+.55 && height(...at)>.05 && connected(...at), points:shoulders.map((offset):Point=>[
        at[0]-(next[1]-at[1])*offset*span/run,at[1]+(next[0]-at[0])*offset*span/run,
      ])};
    });
    for (let i=1;i<stations.length;i++) {
      const a=stations[i-1], b=stations[i];
      if (!a.dry || !b.dry) continue;
      const fadeA=i===1 || !stations[i-2].dry ? 0 : 1;
      const fadeB=i===stations.length-1 || !stations[i+1].dry ? 0 : 1;
      for (let j=1;j<shoulders.length;j++) {
        paint(a.points[j-1],colors[j-1],opacity[j-1]*fadeA);
        paint(a.points[j],colors[j],opacity[j]*fadeA);
        paint(b.points[j-1],colors[j-1],opacity[j-1]*fadeB);
        paint(a.points[j],colors[j],opacity[j]*fadeA);
        paint(b.points[j],colors[j],opacity[j]*fadeB);
        paint(b.points[j-1],colors[j-1],opacity[j-1]*fadeB);
      }
    }
  }
  const branch=(t:number):Point=>site(8+t*.73+Math.sin(t*.12)*2,along(8)+t*.89);
  const branchPoints=Array.from({length:14},(_,i)=>branch(i*2));
  lane(t=>site(t,along(t)),-47,47,2.9);
  lane(branch,0,27,2.25);

  const stone=new THREE.Color('#c8b28e').lerp(roof,.12);
  const oak=new THREE.Color('#523b2a');
  const shade=new THREE.Color('#302d22');
  const lime=new THREE.Color('#dfc99e');
  for (const h of houses) {
    const {x,z,y,yaw:angle,width,depth,wall,pitch,dye,hipped}=h;
    const eaves=y+wall;
    const plaster=stone.clone().lerp(roof,dye*.27);
    const tiles=roof.clone().offsetHSL((dye-.5)*.055,(dye-.5)*.1,.05+(dye-.5)*.16);
    const a=Math.cos(angle), b=Math.sin(angle);
    function box(ink:THREE.Color,top:number,sx:number,sy:number,sz:number,dx=0,dz=0) {
      boxes.push({x:x+dx*a+dz*b,z:z-dx*b+dz*a,y:top,width:sx,depth:sz,tall:sy,yaw:angle,ink});
    }
    dab(x,z,width*.83,depth*.84,angle,shadow,.55);
    box(plaster,y+wall*.5,width,wall,depth);
    box(stone.clone().multiplyScalar(.6),y+.30,width+.19,.6,depth+.19);
    box(oak,eaves-.07,width+.14,.18,depth+.17);
    box(oak,y+1.0,.90,1.8,.19,-width*.18,depth*.5);
    for (const face of [-1,1]) {
      for (const step of (face===1 ? [.23] : [-.22,.22])) {
        box(lime,y+wall*.64,.84,.8,.13,width*step,face*depth*.5);
        box(shade,y+wall*.65,.58,.57,.19,width*step,face*depth*.5);
      }
      box(oak,y+wall*.38,.18,wall*.71,.21,face*width*.44,depth*.5);
      box(shade,y+wall*.58,.17,.66,.62,face*width*.5,0);
    }
    (hipped ? hips : gables).push({x,z,y:eaves,width:width*1.15,depth:depth*1.15,tall:pitch,yaw:angle,ink:tiles});
    box(tiles.clone().multiplyScalar(.77),eaves+pitch,.2,.16,depth*(hipped ? .56 : 1.12));
    if (dye>.32) {
      box(plaster,eaves+pitch*.83,.63,pitch*.79,.68,width*.19,-depth*.18);
      box(oak,eaves+pitch*1.2,.76,.16,.79,width*.19,-depth*.18);
    }
    // Small lean-tos gather against a few of the larger houses.
    const annex:Point=[x-depth*.61*b,z-depth*.61*a];
    if (width>5.7 && clear(annex,1.95,[x,z])) {
      const [ax,az]=annex, ay=height(ax,az);
      occupied.push({at:annex,radius:1.95});
      boxes.push({x:ax,z:az,y:ay+.81,width:2.35,depth:2.45,tall:1.8,yaw:angle,ink:plaster});
      gables.push({x:ax,z:az,y:ay+1.62,width:2.7,depth:2.75,tall:.85,yaw:angle+Math.PI*.5,ink:tiles});
    }
  }

  const treePockets:Point[]=[[-39,-16],[-29,24],[-9,17],[3,17],[15,26],[41,-19],[43,22],[-5,-21]];
  const leaf=new THREE.Color('#76834b'), needle=new THREE.Color('#485f3d'), wood=new THREE.Color('#624a32');
  for (const [east,south] of treePockets) for (let i=0;i<6;i++) {
    const u=east+(random()-.5)*11, v=south+(random()-.5)*9;
    const at=site(u,along(u)+v);
    const [x,z]=at;
    const size=.61+random()*.94, rotation=random()*Math.PI;
    const narrow=random()<.28+saturation*.70;
    if (Math.abs(v)<5.1 || !clear(at,size*1.25) || branchPoints.some(([a,b])=>Math.hypot(x-a,z-b)<3.6)) continue;
    occupied.push({at,radius:size*1.14});
    const y=height(x,z);
    const ink=(narrow ? needle : leaf).clone().offsetHSL((random()-.5)*.06,0,(random()-.5)*.10);
    dab(x,z,size*2.5,size*2.2,rotation,moss,.44);
    dab(x,z,size*1.4,size*1.1,rotation,shadow,.55);
    bark.push({x,z,y:y+size*.77,width:size*.24,depth:size*.24,tall:size*1.55,yaw:rotation,ink:wood});
    if (narrow) junipers.push({x,z,y:y+size*2,width:size,depth:size,tall:size*3.1,yaw:rotation,ink});
    else for (const offset of [-1,1]) crowns.push({x:x+offset*size*.40,z:z+size*.22*offset,y:y+size*(2+offset*.19),
      width:size*(.9+offset*.12),depth:size*.91,tall:size*1.25,yaw:rotation,ink});
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(soil,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(pigment,4));
  geometry.computeVertexNormals();
  const ground=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,
    side:THREE.DoubleSide,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  ground.name='Tracks and ground cover';
  ground.receiveShadow=true;
  settlement.add(ground);

  const paintwork=new THREE.MeshStandardMaterial({roughness:.94});
  const shape=new THREE.Shape().moveTo(-.5,0).lineTo(.5,0).lineTo(0,1).closePath();
  const gabled=new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
  const hipped=new THREE.BufferGeometry();
  hipped.setAttribute('position',new THREE.Float32BufferAttribute([
    -.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5,0,1,-.27,0,1,.27,
  ],3));
  hipped.setIndex([0,4,1,1,4,5,1,5,2,2,5,3,3,5,4,3,4,0]);
  const hipFaces=hipped.toNonIndexed();
  hipFaces.computeVertexNormals();
  const matrix=new THREE.Object3D();
  const batches:[Piece[],THREE.BufferGeometry][]=[
    [boxes,new THREE.BoxGeometry()],[gables,gabled],[hips,hipFaces],[bark,new THREE.CylinderGeometry(.49,.62,1,5)],
    [crowns,new THREE.IcosahedronGeometry(1,1)],[junipers,new THREE.ConeGeometry(.78,1,7)],
  ];
  for (const [pieces,geo] of batches) {
    const batch=new THREE.InstancedMesh(geo,paintwork,pieces.length);
    for (const [i,p] of pieces.entries()) {
      matrix.position.set(p.x,p.y,p.z);
      matrix.rotation.y=p.yaw;
      matrix.scale.set(p.width,p.tall,p.depth);
      matrix.updateMatrix();
      batch.setMatrixAt(i,matrix.matrix);
      batch.setColorAt(i,p.ink);
    }
    batch.castShadow=true;
    batch.receiveShadow=true;
    settlement.add(batch);
  }
  return settlement;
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
