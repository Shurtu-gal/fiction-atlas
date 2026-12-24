import { waterfront } from '../style.ts';
import { gableRise } from '../../../engine/series/style.ts';
import { cityScale, cityWharf } from '../daru-water.ts';
import { Group } from 'three';
import type { Point } from '../../../engine/series/atlas-types.ts';
import { Facades } from '../../../assets/architecture/facades.ts';
import { drawCrossing, gateTowers } from './daru-crossing.ts';
import { drawOuterRoads, nearOuterRoad } from './daru-roads.ts';
import { daruRoads } from '../daru-roads.ts';
import { pathMargins } from '../../../engine/terrain/ground.ts';
import { buildVegetation, plantSample, scatterVegetation } from '../../../engine/renderer/vegetation.ts';
import type { PlantInstance, VegetationDetail } from '../../../engine/renderer/vegetation.ts';
export { daruRoadHeight } from './daru-roads.ts';

// Anchors in the registered local plate, not world coordinates. See
// series/malazan/research/darujhistan-art.md for the limits of this reconstruction.
// With the wharf at chart X=708, even the easternmost wall at X=114
// must lie west of the Gadrobi anchor at chart X=715.
export const daruScale = cityScale;
export const daruWharf = cityWharf;
export const daruEastWall = 114;
export const gadrobiRelief: Point = [143,45];

type XYZ = [number,number,number];
type Path = readonly Point[];
const limestone = 0xe7cba1, ivory = 0xffedc4, bronze = 0xc19657;
const beam = 0x674136, shade = 0x333332, jade = 0x257778, verdigris = 0x399294;
const clayRoofs = [0xc0714e,0xa44e3b,0xd38a60,0xa95238,0x596873,0x96523c,0xcd8153,jade];
const hillRoofs = [jade,verdigris,0xa25642,0x587076,0x4e8579];
const plaster = [0xf0d49c,0xecc099,0xd2b08b,0xd6bc9d,0xffe5bf,0xe9cfad];
const pigments = (colour:number,target:number,t:number) => {
  const channel = (shift:number) => Math.round(((colour>>>shift)&255)*(1-t)+((target>>>shift)&255)*t);
  return (channel(16)<<16)|(channel(8)<<8)|channel(0);
};
const curtain: Path = [[31,43],[27,48],[26,57],[26,68],[40,68],[55,69],[67,71],[82,72],[99,72],
  [109,67],[daruEastWall,62],[daruEastWall,53],[111,45],[106,37],[101,29],[94,23],[90,19]];
const second: Path = [[28.5,50.45],[40,52],[51,56],[64,53],[76,49],[82,42.4],[85,33],[86,26],[90,19]];
// The short third-tier curtain runs alongside the lane between the two
// openings. The northern stretch follows the second-tier wall.
const third: Path = [[82.65,40.36],[86.75,45.64],[86,47.5],[85.6,49.36],[89,53],[91,62],[96,71]];
const strand: Path = [[31,43],[38,42],[47,32],[55,29],[65,29],[76,23],[89,19.5]];
const streets: Path[] = [
  [[26,68],[35,61],[40,52],[49,46],[58,41],[68,38],[78,36],[84,35]],
  [[29,48],[39,48],[50,43],[58,36],[67,33],[75,30],[85,29]],
  [[35,65],[50,62],[58,62],[72,57],[81,57],[91,62]],
  [[48.2,68.5],[48,63],[51,56],[50,43],[49.6,33]],
  [[67,71],[66,64],[64,53],[60,46],[60,35],[57,30]],
  [[43,57],[51,58],[64,55],[76,51],[84,44],[87,33],[88,25]],
  [[72,70],[81,63],[84,58],[82,55],[81,51],[86,47.5],[88,44],[92,42]],
  [[73,26],[75,31],[79,38],[82,42.4],[86,47.5],[92.5,49.6],[97.6,49.2],[101,48],[105,46],[111,45]],
  [[99,32],[103,40],[101,48],[99.7,50.3],[100.4,53.2],[102.6,56.8],[103.9,62],[103,69]],
  [[92.5,49.6],[93.1,53],[97,56],[102.6,56.8],[108,59],[114,59]],
  [[92,66],[97.2,64],[103.9,62],[109,60]],
  [[82,42.4],[78,46],[71,47],[62,45],[53,45],[48,46]],
];
const streetHalf = (i:number)=>i<2 || i===7 ? .525 : .385;
const bridgeApproach: Path = [[16,41],[19.07,43.05],[24.93,46.95],[27,48.5],[29,48]];
export const daruRoadMargin = pathMargins([
  ...streets.map((points,i)=>({points,halfWidth:streetHalf(i)})),
  ...Object.values(daruRoads).map(points=>({points,halfWidth:.71})),
  {points:bridgeApproach,halfWidth:1.03},
], 2);
const architectureMargin = pathMargins([curtain,second,third,strand].map(points=>({points,halfWidth:.62})), 2);
const gardens = new WeakMap<Group, VegetationDetail>();
export const daruVegetation = (details:Group)=>gardens.get(details);
const interpolate = (a:Point,b:Point,t:number):Point => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const up = ([x,z]:Point,y:number):XYZ => [x,y,z];
const windowCount = (width:number)=>Math.max(1,Math.round(width/.65));
function rect(x:number,z:number,w:number,d:number,angle=0): Point[] {
  const c = Math.cos(angle)*.5, s = Math.sin(angle)*.5;
  return [[x-w*c+d*s,z-w*s-d*c],[x+w*c+d*s,z+w*s-d*c],
    [x+w*c-d*s,z+w*s+d*c],[x-w*c-d*s,z-w*s+d*c]];
}
function ring(x:number,z:number,r:number,count=10): Point[] {
  return Array.from({length:count},(_,i) => {
    const a = Math.PI*(2*i+1)/count;
    return [x+r*Math.cos(a),z+r*Math.sin(a)];
  });
}
function solid(batch:Facades, foot:Path, bottom:number, top:number, colour:number) {
  foot.forEach((a,i) => {
    const b=foot[(i+1)%foot.length];
    batch.panel(colour,up(b,bottom),up(a,bottom),up(a,top),up(b,top));
  });
  batch.panel(colour,...foot.map(p=>up(p,top)).reverse());
}
function eachSpan(path:Path, length:number, visit:(a:Point,b:Point,angle:number,span:number,index:number)=>void) {
  for (let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i], dx=b[0]-a[0], dz=b[1]-a[1];
    const d = Math.hypot(dx,dz), n=Math.ceil(d/length);
    for(let j=0;j<n;j++) visit(interpolate(a,b,j/n),interpolate(a,b,(j+1)/n),Math.atan2(dz,dx),d/n,j);
  }
}
function inside(x:number,z:number) {
  const boundary = [...curtain,...strand.slice().reverse()];
  let ok=false;
  for (let i=1;i<boundary.length;i++) {
    const [a,b]=boundary[i-1], [c,d]=boundary[i];
    if((b>z)!==(d>z) && (c-a)*(z-b)/(d-b)+a > x) ok=!ok;
  }
  return ok;
}

export function buildDaru(elevation:(x:number,z:number)=>number, redraw?:()=>void) {
  const group=new Group();
  const stone=new Facades('Limestone',waterfront.roles['wall.stone']), tile=new Facades('Tile',waterfront.roles['roof.tile']), wood=new Facades('Carpentry',waterfront.roles['beams.wood']);
  const limewash=new Facades('Plaster',waterfront.roles['wall.finish']);
  const paving=new Facades('Paving',waterfront.roles['road.paving']), leaves=new Facades('Gardens');
  const planted: PlantInstance[] = [];
  const foundations: [number,number,number][] = [];
  let seed=1105;
  const random = () => ((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const pick = (choices:number[])=>choices[Math.floor(random()*choices.length)];
  const grade = (p:Point)=>elevation(...p);
  const box = (m:Facades,x:number,z:number,w:number,d:number,y:number,h:number,c:number,a=0)=>
    solid(m,rect(x,z,w,d,a),y,y+h,c);
  function spire(m:Facades,x:number,z:number,r:number,y:number,h:number,c:number,n=8) {
    const line=ring(x,z,r,n);
    line.forEach((p,i)=>m.panel(c,up(line[(i+1)%n],y),up(p,y),[x,y+h,z]));
  }
  function tree(x:number,z:number,h:number) {
    const y=elevation(x,z);
    if (y<.04) return;
    // Keep the architectural generator on its existing seeded sequence.
    const narrow=random()<.34, shade=random();
    const form = narrow ? 1 : y < .48 ? 2 : 0;
    const bearing = plantSample(Math.round(x*8),Math.round(z*8),1105,0)*Math.PI*2;
    planted.push({x,y,z,height:h,form,bearing,shade});
  }
  function court(x:number,z:number,size:number,angle:number) {
    const rim=rect(x,z,size,size*.84,angle), bed=rect(x,z,size*.6,size*.47,angle);
    const levels=rim.map(grade);
    if(Math.min(...levels)<.16 || Math.max(...levels)-Math.min(...levels)>.52) return;
    const pavingAt=(p:Point)=>up(p,grade(p)+.072);
    const soilAt=(p:Point)=>up(p,grade(p)+.094);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      paving.shadedPanel(0xb9a181,0x9d8561,pavingAt(rim[j]),pavingAt(rim[i]),pavingAt(bed[i]),pavingAt(bed[j]));
      leaves.shadedPanel(0x62553b,0x988162,pavingAt(bed[j]),pavingAt(bed[i]),soilAt(bed[i]),soilAt(bed[j]));
    }
    leaves.panel(x>94?0x758249:0x898045,...bed.map(soilAt).reverse());
  }
  function apertures(foot:Path,top:number,floors:number,step:number,entrance?:number) {
    foot.forEach(([x,z],i)=>{
      const [u,v]=foot[(i+1)%foot.length];
      const dx=u-x,dz=v-z,d=Math.hypot(dx,dz);
      const n=windowCount(d);
      const point=(t:number,y:number,offset:number):XYZ=>[x+t*dx+offset*dz/d,y,z+t*dz-offset*dx/d];
      for(let k=0;k<floors;k++) for(let j=0;j<n;j++) {
        if (i===entrance && k===floors-1 && j===Math.floor(n/2)) continue;
        const mid=(j+.5)/n,w=(i%2 && d<1.4?.085:.112)/d;
        const y=top-k*step-.12, bottom=y-(i%2?.33:.28);
        const color=(j+i)%3===1?0x325e60:shade;
        wood.shadedPanel(0xa99072,ivory,point(mid+w*1.34,bottom-.034,.014),point(mid-w*1.34,bottom-.034,.014),
          point(mid-w*1.34,y+.039,.014),point(mid+w*1.34,y+.039,.014));
        wood.shadedPanel(color,0x292e31,point(mid+w,bottom,.023),point(mid-w,bottom,.023),
          point(mid-w,y,.023),point(mid+w,y,.023));
      }
    });
  }
  function house(x:number,z:number,w:number,d:number,angle:number,floors:number,flat=false,entrance=2) {
    foundations.push([x,z,Math.hypot(w+.17,d+.17)*.5]);
    const lot=rect(x,z,w,d,angle), levels=lot.map(grade);
    const floor=Math.max(...levels), bottom=Math.min(...levels)-.24, y=floor+floors*.64;
    const tint=pick(plaster);
    const plinth=pigments(tint,0x75604e,.50), upper=pigments(tint,ivory,.18);
    lot.forEach((a,i)=>{
      const b=lot[(i+1)%4];
      const wall=(left:Point,right:Point)=>{
        const step=(p:Point)=>Math.min(floor+.43,grade(p)+.26);
        const u=up(left,step(left)),v=up(right,step(right));
        stone.shadedPanel(plinth,tint,up(right,bottom),up(left,bottom),u,v);
        limewash.shadedPanel(tint,upper,v,u,up(left,y),up(right,y));
      };
      if(i!==entrance) { wall(a,b); return; }
      const width=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const n=windowCount(width), mid=(Math.floor(n/2)+.5)/n;
      const left=interpolate(a,b,mid-.145/width),right=interpolate(a,b,mid+.145/width);
      const sill=Math.max(grade(left),grade(right))+.045;
      const head=Math.min(floor+.54,sill+.53);
      wall(a,left); wall(right,b);
      stone.panel(plinth,up(right,bottom),up(left,bottom),up(left,sill),up(right,sill));
      limewash.shadedPanel(tint,upper,up(right,head),up(left,head),up(left,y),up(right,y));
      const innerLeft=interpolate(left,[x,z],.14),innerRight=interpolate(right,[x,z],.14);
      const a0=up(left,sill),a1=up(left,head),b0=up(right,sill),b1=up(right,head);
      const c0=up(innerLeft,sill),c1=up(innerLeft,head),d0=up(innerRight,sill),d1=up(innerRight,head);
      stone.panel(plinth,a0,c0,c1,a1); stone.panel(plinth,d0,b0,b1,d1);
      stone.panel(plinth,b1,a1,c1,d1); stone.panel(limestone,a0,b0,d0,c0);
      wood.shadedPanel(0x78513a,0x3d2b25,d0,c0,c1,d1);
    });
    const roof=rect(x,z,w+.17,d+.17,angle);
    roof.forEach((a,i)=>{
      const b=roof[(i+1)%4];
      wood.shadedPanel(0x46382e,beam,up(b,y-.075),up(a,y-.075),up(a,y),up(b,y));
    });
    wood.panel(beam,...roof.map(p=>up(p,y-.075)));
    apertures(lot,y-.09,floors,.64,entrance);
    if (flat) {
      stone.panel(0xc3a380,...roof.map(p=>up(p,y+.065)).reverse());
      for (let i=0;i<4;i++) {
        const [cx,cz]=interpolate(roof[i],roof[(i+1)%4],.5);
        box(stone,cx,cz,(i%2?d:w)+.17,.105,y+.018,.155,upper,angle+i*Math.PI/2);
      }
    } else {
      const style=plantSample(Math.round(x*16),Math.round(z*16),1105,2);
      const gabled=style<.34;
      const height=y+gableRise(d,waterfront)*(style>.78?.77:1.07)+.08;
      const halfRidge=gabled?(w+.17)*.5:w*(style>.78?.24:.38);
      const ridge=(sign:number,off=0,yOffset=0):XYZ=>[x+sign*halfRidge*Math.cos(angle)-off*Math.sin(angle),
        height+yOffset,z+sign*halfRidge*Math.sin(angle)+off*Math.cos(angle)];
      const a=ridge(-1),b=ridge(1);
      const [p,q,r,s]=roof.map(v=>up(v,y));
      const roofTint=pick(x>82?hillRoofs:clayRoofs);
      const eaves=pigments(roofTint,0x49352e,.33), ridgeTint=pigments(roofTint,0xf1cca1,.31);
      tile.shadedPanel(eaves,roofTint,q,p,a,b); tile.shadedPanel(eaves,roofTint,s,r,b,a);
      if(gabled) {
        const [l,m,n,o]=lot.map(p=>up(p,y-.075));
        stone.panel(tint,l,o,[a[0]+.085*Math.cos(angle),height,a[2]+.085*Math.sin(angle)]);
        stone.panel(tint,n,m,[b[0]-.085*Math.cos(angle),height,b[2]-.085*Math.sin(angle)]);
        for(const [first,last] of [[p,a],[a,s],[r,b],[b,q]]) {
          const below=([u,v,w]:XYZ):XYZ=>[u,v-.063,w];
          wood.shadedPanel(eaves,roofTint,below(first),below(last),last,first);
        }
      } else {
        tile.panel(roofTint,p,s,a); tile.panel(roofTint,r,q,b);
      }
      wood.shadedPanel(roofTint,ridgeTint,ridge(1,-.055,-.048),ridge(-1,-.055,-.048),ridge(-1,0,.031),ridge(1,0,.031));
      wood.shadedPanel(roofTint,ridgeTint,ridge(-1,.055,-.048),ridge(1,.055,-.048),ridge(1,0,.031),ridge(-1,0,.031));
    }
    if (random()<.48) {
      const [cx,cz]=interpolate([x,z],lot[0],.53);
      box(stone,cx,cz,.22,.24,y,.65,tint,angle);
      box(wood,cx,cz,.27,.28,y+.63,.09,beam,angle);
    }
  }
  function turret(x:number,z:number,r:number,h:number,roof=true) {
    foundations.push([x,z,r*(roof ? 1.26 : 1.12)]);
    const lot=ring(x,z,r,8);
    const y=Math.max(...lot.map(grade))+h;
    solid(stone,lot,Math.min(...lot.map(grade))-.38,y,limestone);
    solid(stone,ring(x,z,r*1.12,8),y-.2,y+.08,ivory);
    apertures(lot,y-.26,1,.62);
    if(roof) {
      spire(tile,x,z,r*1.26,y+.08,r*1.32,jade);
      spire(wood,x,z,.086,y+r*1.29,.47,bronze);
    } else {
      for(const [a,b] of lot) box(stone,a,b,.3,.3,y+.08,.3,limestone);
    }
  }
  // Leave both wall crossings open, and support the streets on the banks.
  const crossesFoss=(z:number)=>(z>67 && z<70) || (z>52 && z<56);
  function marshGrade([x,z]:Point) {
    if (Math.abs(x-46)>=2.1 || z<39 || z>70) return elevation(x,z);
    return elevation(43.9,z)+(elevation(48.1,z)-elevation(43.9,z))*(x-43.9)/4.2;
  }
  const west:Point=[80.68,43.85];
  const tierTowers:Path=[west,third[0],third[1],third[3]];
  const reservedTowers=[...gateTowers,...tierTowers];
  function wall(path:Path,h:number,gates:Path) {
    eachSpan(path,1.02,(a,b,angle,length)=>{
      const [x,z]=interpolate(a,b,.5);
      const high=Math.max(marshGrade(a),marshGrade(b))+h;
      const culvert=Math.abs(x-46)<1.45 && crossesFoss(z);
      const gate=gates.some(([u,v])=>Math.hypot(x-u,z-v)<1.42);
      const foot=rect(x,z,length+.055,.61,angle);
      solid(stone,foot,culvert ? high-h-.35 : gate?high-.19:Math.min(...foot.map(grade))-.27,high,0xd1b28b);
      box(stone,x,z,length+.055,.81,high-.14,.22,ivory,angle);
      for(const t of [.23,.73]) {
        const [u,v]=interpolate(a,b,t);
        box(stone,u,v,.28,.53,high+.07,.29,limestone,angle);
      }
    });
    eachSpan(path,8.5,([x,z],_b,_a,_l,i)=>{
      if (!(Math.abs(x-46)<2.1 && crossesFoss(z)) && reservedTowers.every(([u,v])=>Math.hypot(u-x,v-z)>2.1)
        && gates.every(([u,v])=>Math.hypot(u-x,v-z)>2.5))
        turret(x,z,h>1.1?.82:.61,h+.58,i%2===0);
    });
    for(const [x,z] of gates) {
      const next=path[path.findIndex(p=>p[0]===x&&p[1]===z)+1];
      if(!next) continue;
      const angle=Math.atan2(next[1]-z,next[0]-x);
      for(const dir of [-1,1]) turret(x+dir*1.5*Math.cos(angle),z+dir*1.5*Math.sin(angle),.85,h+1.1);
    }
  }
  wall([curtain[0],gateTowers[0]],1.68,[]);
  wall([gateTowers[1],curtain[2],[25,67],[26,68],[27,69],...curtain.slice(4)],1.68,[[26,68],[67,71],[111,45]]);
  // Let the road pass through the two tier walls between flanking towers.
  wall([...second.slice(0,5),west],1.12,[[40,52],[64,53]]);
  wall([third[0],...second.slice(6)],1.12,[]);
  wall(third.slice(0,2),1.04,[]);
  wall(third.slice(3),1.04,[[91,62]]);
  for(const point of tierTowers) turret(...point,.79,2.1);
  for(const point of gateTowers) turret(...point,1.04,3.36);
  drawCrossing(stone,paving,elevation,box);
  drawOuterRoads(stone,paving,elevation,box);
  const segments: {a:Point,b:Point,angle:number,r:number}[]=[];
  function street(path:Path,width:number) {
    eachSpan(path,100,(a,b,angle)=>segments.push({a,b,angle,r:width*.5}));
    eachSpan(path,.52,(a,b,angle,len)=>{
      const [x,z]=interpolate(a,b,.5);
      const slab=rect(x,z,len+.055,width,angle);
      paving.panel(0xe8cca1,...slab.map(p=>up(p,marshGrade(p)+.082)));
      if (Math.abs(x-46)<1.94 && z>=41 && z<66) {
        for (const [u,v] of [[0,1],[2,3]]) {
          const p=slab[u],q=slab[v];
          stone.panel(limestone,up(p,marshGrade(p)-.17),up(q,marshGrade(q)-.17),up(q,marshGrade(q)+.08),up(p,marshGrade(p)+.08));
        }
      }
    });
  }
  streets.forEach((path,i)=>street(path,streetHalf(i)*2));
  for(const path of [curtain,second,third,strand])
    eachSpan(path,100,(a,b,angle)=>segments.push({a,b,angle,r:.59}));
  // Follow the nearest street when turning the roof ridge and leave the
  // printed approach, hilltops and park clear of anonymous lots.
  const reserves = [[90,38,5.2],[108,58,2.45],[100,64,2.42],[80,68,2.28],[76,32,2.51],[26,68,2.6],[27,48.5,3.5]];
  let houses=0;
  for(let row=0;row<24;row++) for(let col=0;col<45;col++) {
    const x=26+col*1.97+.39*Math.sin(row*.92)+random()*.17;
    const z=23+row*2.03+.38*Math.sin(col*.61)+random()*.17;
    if ((z>31 && Math.abs(x-46)<2.25) || !inside(x,z) || elevation(x,z)<.19 || reserves.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)) continue;
    let margin=Infinity, facing=0, entrance=2;
    for(const {a,b,angle,r} of segments) {
      const dx=b[0]-a[0], dz=b[1]-a[1];
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
      const d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)-r;
      if(d<margin) {
        margin=d; facing=angle;
        entrance=dx*(z-a[1])-dz*(x-a[0])>0?0:2;
      }
    }
    if (margin<.80) {
      if(margin>.36 && random()<.44) tree(x,z,.9+random()*.85);
      continue;
    }
    const size=Math.min(margin*1.5,1.5);
    if (random()<(x>86?.22:.07)) {
      tree(x,z,1.3+random()*1.55);
      if (margin>1.05 && (x>86 || houses%3===0)) court(x,z,Math.min(margin*1.23,1.68),facing);
      continue;
    }
    const floors = random()<.25?1:random()<.76?2:3;
    if(random()<.036) turret(x,z,.65,2.35);
    else house(x,z,size*(.88+.17*random()),size*(.69+.19*random()),facing+random()*.1-.05,
      floors,(x>95 && z>49) || random()<.14,entrance);
    houses++;
  }
  for (let i=0;i<42;i++) {
    const x=73+random()*5.5,z=30+random()*3.3,h=1.27+random()*1.9;
    const road=75+(z-31)*(z<31?.4:4/7);
    const gap=(.59+.34*h)*1.16;
    if (Math.abs(x-road)>=gap) tree(x,z,h);
  }
  // Settlement symbols on the outskirts denote groups of dwellings.
  // Layouts here are illustrative, with no story identities or ownership.
  const hamlets: readonly [number,number,number,number,number][] = [
    [9.7,38.2,7,2,.04], [11.7,42.7,5,2,.11], [32.4,75.3,7,2,.085],
    [50,70.9,3,1,0], [50,75.6,4,2,-.08], [69.8,73.6,2,1,0], [70.5,77.5,3,2,.1],
    [109.9,29,6,3,-.33], [113.3,36.2,5,3,-.15], [112.6,64.5,2,2,-.25], [111,71.5,3,2,-.2],
  ];
  for (const [cx,cz,n,m,angle] of hamlets) {
    for (let j=0;j<m;j++) for (let i=0;i<n;i++) {
      const x=cx+(i-(n-1)/2)*1.6+.2*random(), z=cz+(j-(m-1)/2)*1.67+angle*(x-cx)+.22*random();
      if (elevation(x,z)>.28 && !inside(x,z) && !nearOuterRoad(x,z,.54)) {
        house(x,z,1.05+random()*.23,.82+random()*.24,angle,random()>.67?2:1);
        houses++;
      }
    }
  }
  group.userData.houses=houses;
  // Low enclosure and stones between the river and Gadrobi Road.
  const burial=rect(20.36,66.5,2.25,4.1,.43);
  eachSpan([...burial,burial[0]],.5,(p,q,a,d)=>{
    const [x,z]=interpolate(p,q,.5);
    box(stone,x,z,d+.02,.14,elevation(x,z)-.19,.49,limestone,a);
  });
  for(let row=0;row<6;row++) for(let col=-1;col<=1;col++) {
    const x=20.36+col*.54-(row-2.5)*.235, z=66.5+(row-2.5)*.53+col*.27;
    box(stone,x,z,.24,.1,elevation(x,z)-.13,.43,ivory,.43);
  }
  // Small stepped plots follow the slope just south of the Raven Hills.
  const crop=[0x9a9a4a,0xc6a355,0x899b52,0xcfb467,0x768d47];
  for (let i=0;i<7;i++) for (let j=0;j<3;j++) {
    const x=76+i*4.65, z=82.5+j*2+.45*Math.sin(i);
    for(let u=0;u<9;u++) for(let v=0;v<4;v++) {
      const patch=rect(x+u*.48,z+v*.41,.484,.42);
      leaves.panel(crop[(i*3+j)%5],...patch.map(p=>up(p,grade(p)+.075)));
    }
    if(i%3===0 && !j) house(x+.4,z-.9,1.12,.81,0,1);
  }
  for (const [x,z,h] of [[99,7.1,1],[100.4,6.4,.89],[102,5.7,1.22],[103.3,6.3,.79],[104.6,5.3,1.19],[105.5,4.2,.9],[106.9,4.2,.7]]) tree(x,z,h);

  // Woodland and orchards break up the meeting of the model and its apron.
  for(let i=0;i<270;i++) {
    const x=9+random()*105,z=30+random()*52;
    if ((z>69 && x<49 && x>36) || (x>74 && x<111 && z>80) || hamlets.some(([cx,cz,n,m])=>Math.abs(cx-x)<n+1.4 && Math.abs(cz-z)<m+1.6)) continue;
    if(!inside(x,z) && (x<13||z>76|| (x>104&&z<34) || (x>88&&z<25)) && !nearOuterRoad(x,z,2)) {
      tree(x,z,.85+random()*2);
    }
  }
  // A colonnaded drum on the uppermost terrace. No named owners, banners or
  // other story state in these permanent architectural silhouettes.
  const crown=elevation(90,38)+.38;
  foundations.push([90,38,4.96],[108,58,2.08],[20.36,66.5,2.49]);
  for(let i=0;i<3;i++) {
    const radius=4.83-.61*i;
    solid(stone,ring(90,38,radius,12),crown+(i===0?-5:.52*i-.53),crown+.52*i,limestone);
    solid(stone,ring(90,38,radius+.11,12),crown+.52*i-.13,crown+.52*i+.1,ivory);
  }
  solid(stone,ring(90,38,2.65,16),crown+1.1,crown+3.05,0xd4af7e);
  for (const [x,z] of ring(90,38,3.16,20)) {
    solid(stone,ring(x,z,.155,6),crown+1.05,crown+3.03,ivory);
    solid(wood,ring(x,z,.22,6),crown+2.89,crown+3.08,bronze);
  }
  solid(stone,ring(90,38,3.57,20),crown+3,crown+3.35,ivory);
  spire(tile,90,38,3.77,crown+3.35,1.23,jade,20);
  solid(stone,ring(90,38,1.7,12),crown+3.8,crown+4.89,limestone);
  apertures(ring(90,38,1.7,12),crown+4.78,1,.55);
  for(let i=0;i<5;i++) {
    const a=i*Math.PI/10,b=a+Math.PI/10;
    const low=ring(90,38,1.93*Math.cos(a),16),high=ring(90,38,1.93*Math.cos(b),16);
    low.forEach((p,j)=>{
      const k=(j+1)%low.length;
      tile.panel(j%2?jade:verdigris,up(low[k],crown+4.89+1.72*Math.sin(a)),up(p,crown+4.89+1.72*Math.sin(a)),
        up(high[j],crown+4.89+1.72*Math.sin(b)),up(high[k],crown+4.89+1.72*Math.sin(b)));
    });
  }
  spire(wood,90,38,.19,crown+6.58,1.21,bronze);
  for (const [x,z] of [[86,35],[94,35],[86,41],[94,41]]) turret(x,z,.78,2.65);
  house(100,64,3.2,2.45,-.25,3,true);
  house(80,68,3.65,2.6,.06,3);
  const bell=elevation(108,58)+4.2;
  const tower=rect(108,58,2.3,2.3);
  solid(stone,tower,bell-6,bell,0xdcc199);
  apertures(tower,bell-.4,3,.92);
  box(stone,108,58,2.65,2.65,bell-.22,.34,ivory);
  for (const [x,z] of tower) box(stone,x,z,.32,.32,bell,1.69,ivory);
  spire(wood,108,58,.55,bell+.46,.78,bronze);
  box(wood,108,58,2.94,2.94,bell+1.67,.21,beam);
  spire(tile,108,58,2.09,bell+1.88,1.94,jade,4);

  // Retaining wall, timber landing stages, piles and small moored craft.
  eachSpan(strand,1.2,(a,b,angle,length)=>{
    const [x,z]=interpolate(a,b,.5);
    if (Math.abs(x-46.7)<1.55) return; // Open the quay at the Foss.
    const top=Math.max(.42,grade(a),grade(b))+.12;
    box(stone,x,z,length+.08,1.06,-1,top+1,0xbda67c,angle);
    box(stone,x,z,length+.08,1.18,top,.14,limestone,angle);
    box(wood,x-.48*Math.sin(-angle),z-.48*Math.cos(angle),.13,.14,top,.37,beam,angle);
  });
  for (const [x,z,l] of [[36,42.2,4],[40.4,39.5,5],[43.6,36,6.7],[49,31.4,5],[52,30.2,8],
    [57,29,5.5],[61,29,7.4],[64,29,5],[69,26.8,6.4],[74,24,4.8],[80,22,6.2]]) {
    const angle=.22;
    const along=(t:number,off:number):Point=>[x-t*Math.sin(angle)+off*Math.cos(angle),z-t*Math.cos(angle)-off*Math.sin(angle)];
    for(let t=0;t<l;t+=.36) box(wood,...along(t,0),1.22,.35,.36,.16,pick([0x9b6743,0x885637,0xb88052]),-angle);
    for(let t=0;t<l;t+=1.39) for(const sign of [-1,1]) {
      const [u,v]=along(t,.55*sign);
      solid(wood,ring(u,v,.091,6),-1,.77,beam);
    }
    const [u,v]=along(l*.78,1.45);
    const hull:Point[]=[[u-.51,v+.98],[u-.43,v-.69],[u,v-1.63],[u+.43,v-.69],[u+.51,v+.98],[u,v+1.41]];
    solid(wood,hull,-.3,.32,beam);
    box(wood,u,v,.69,1.57,.31,.09,0xbe8750);
    box(wood,u,v,.061,.08,.32,1.96,beam);
    wood.panel(0xffebbb,[u,.71,v],[u,2.22,v],[u+.41,.75,v-1.24]);
  }
  // On the plan the mole angles out from the northeastern shore,
  // with the harbour light at the turn on its lakeward end.
  eachSpan([[89,19.5],[79,14.6],[75,15.8]],1.1,(a,b,angle,len)=>{
    const [x,z]=interpolate(a,b,.5);
    box(stone,x,z,len+.05,1.07,-2,2.46,0xab997b,angle);
    box(stone,x,z,len+.06,.83,.42,.19,limestone,angle);
  });
  const light=ring(75,15.8,1.43,10);
  solid(stone,light,-2,.86,limestone);
  solid(stone,ring(75,15.8,.8,10),.83,4.28,ivory);
  solid(wood,ring(75,15.8,1.05,10),4.25,4.44,beam);
  solid(wood,ring(75,15.8,.68,8),4.44,5.19,0xffcc71);
  spire(tile,75,15.8,.96,5.19,.82,jade);
  for(const batch of [stone,limewash,tile,paving,wood,leaves]) group.add(batch.draw(redraw));
  const excludes = (x:number,z:number,radius:number) => {
    if (elevation(x,z)<.12 || daruRoadMargin(x,z)<radius+.15 || architectureMargin(x,z)<radius+.08
      || (z>81 && x>75 && x<110)
      || foundations.some(([u,v,r])=>Math.abs(u-x)<r+radius && Math.hypot(u-x,v-z)<r+radius)) return true;
    return Math.min(elevation(x-radius,z),elevation(x+radius,z),
      elevation(x,z-radius),elevation(x,z+radius)) < .055;
  };
  // Groups along the two approaches, separated by breaks in the valley.
  // Keep the path, bridge, burial ground and each foundation clear. Use
  // a separate seed so planting never changes street or building choices.
  const orchard = scatterVegetation({left:1,top:22,right:126,bottom:95},3409,{
    spacing:1.19,
    density(x,z) {
      const drifts=.53+.24*Math.sin(x*.46-z*.26)+.24*Math.cos(z*.57+x*.21);
      const fringe=Math.max(
        1-Math.hypot((x-8)/14,(z-53)/13),
        1-Math.hypot((x-16)/12,(z-69)/11),
        1-Math.hypot((x-35)/15,(z-81.6)/6.9),
        1-Math.hypot((x-57)/19,(z-83)/9.2),
        1-Math.hypot((x-116)/10,(z-42)/24),
        1-Math.hypot((x-110)/12,(z-81)/10),
      );
      const verge=1-Math.min(1,daruRoadMargin(x,z)/3.2);
      return Math.min(.94,Math.max(0,1.75*fringe+.59*verge)*drifts);
    },
    elevation,
    excludes:(x,z,r)=>excludes(x,z,r) || inside(x,z)
      || Math.hypot(x-20.36,z-66.5)<3.2 || Math.hypot(x-22,z-45)<5.3
      || nearOuterRoad(x,z,r+.25)
      || hamlets.some(([u,v,n,m])=>Math.abs(x-u)<n+.9 && Math.abs(z-v)<m+1.2),
    height:(_x,_z,roll)=>1.25+roll*1.75,
    form:(x,z,roll)=>elevation(x,z)<.35 ? 2 : roll<.14 ? 1:0,
  });
  planted.push(...orchard);
  const grass = scatterVegetation({left:1,top:28,right:121,bottom:89},1937,{
    spacing:.81,
    density(x,z) {
      const waves = .32*Math.sin(x*.47+z*.29) + .23*Math.cos(z*.64-x*.12);
      return (inside(x,z) ? .15 : .53) * Math.max(0,.50+waves);
    },
    elevation, excludes,
    height: (_x,_z,roll)=>.13+roll*.27,
    form: ()=>0,
  });
  const vegetation = buildVegetation(planted.filter(({x,z,height})=>!excludes(x,z,height*.38)),grass,elevation);
  gardens.set(group,vegetation);
  group.add(vegetation.object);
  return group;
}
