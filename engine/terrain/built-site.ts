import {snowOnStructure} from '../../assets/architecture/snow.ts';
import {appendCascade} from './cascade.ts';
import {vault,type SiteArchitecture,type Masonry} from '../../assets/architecture/structure.ts';
import {Facades} from '../../assets/architecture/facades.ts';
import {plantFootprint} from './ground-cover.ts';
import {boardwalks} from './boardwalk.ts';
import * as THREE from 'three';
import { buildLedge } from './ledge.ts';
import { buildVegetation,understory,type PlantInstance } from '../renderer/vegetation.ts';
import type { SitePlan } from '../series/site-plan.ts';
import type { Point } from '../series/atlas-types.ts';
import { signedDistance } from './geometry.ts';
import { waterLineDistance } from './water.ts';
import { appendRoads,finishRoads } from './road-surface.ts';

type Sample=(x:number,z:number)=>number;
type Design=SitePlan['pieces'][number];
type Dye=string|THREE.Color;
const tau=Math.PI*2;
const shade=(color:Dye,value:number)=>new THREE.Color(color).multiplyScalar(value);
const {lerp}=THREE.MathUtils;

function gable(filled=false){
  const face=new THREE.Shape();
  face.moveTo(-.5,-.5);face.lineTo(0,.5);face.lineTo(.5,-.5);
  if(!filled){
    face.lineTo(.435,-.5);face.lineTo(0,.37);face.lineTo(-.435,-.5);
  }
  face.closePath();
  const geometry=new THREE.ExtrudeGeometry(face,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(Math.PI/2);
  const normals=geometry.getAttribute('normal');
  const colors=new Float32Array(normals.count*3);
  for(let i=0;i<normals.count;i++){
    const tint=normals.getY(i)>.2?1:Math.abs(normals.getX(i))>.9?.66:.52;
    colors.fill(tint,i*3,i*3+3);
  }
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  return geometry;
}

function plaster(){
  const face=new THREE.Shape();
  face.moveTo(-.5,-.5);face.lineTo(.5,-.5);face.lineTo(.5,.5);
  face.lineTo(0,.91);face.lineTo(-.5,.5);face.closePath();
  return new THREE.ExtrudeGeometry(face,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(Math.PI/2);
}

// An uneven shell for fruit trees and small topiary. The lobes and the
// shadow at the foot of the crown are shared by all planting instances.
function foliage(){
  const mesh=new THREE.IcosahedronGeometry(.51,1),p=mesh.getAttribute('position');
  const colors=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const lobe=Math.sin(x*23+z*7)*Math.sin(z*17-y*12)*Math.cos(21*y+x*8);
    const r=1+.214*lobe;
    p.setXYZ(i,x*r,y*r,z*r);
    const light=(.53+.94*(y+.5))*(1+.27*lobe);
    colors.set([light*(1+.22*y),light,light*(.94-.21*y)],i*3);
  }
  mesh.setAttribute('color',new THREE.BufferAttribute(colors,3));
  return mesh;
}

// Keep roofs, timber, stone and foliage in a handful of shared draw calls.
// Unit meshes have their origin at the middle, with Y as the vertical axis.
const shapes={
  vault,foliage,hip:()=>new THREE.CylinderGeometry(.15,Math.SQRT1_2,1,4).rotateY(Math.PI/4),
  block:()=>new THREE.BoxGeometry(),round:()=>new THREE.CylinderGeometry(.5,.5,1,12),
  peak:()=>new THREE.ConeGeometry(.5,1,10),gable,pediment:()=>gable(true),pane:()=>new THREE.BoxGeometry(),
  crown:()=>new THREE.IcosahedronGeometry(.53,0),
  plaster,joinery:()=>new THREE.BoxGeometry(),shingle:()=>new THREE.BoxGeometry(),

  light:()=>new THREE.SphereGeometry(.5,8,6),
  dome:()=>new THREE.SphereGeometry(.5,14,8),
};
type Shape=keyof typeof shapes;

export function buildSite(plan:SitePlan,dry:Sample,height:Sample,architecture?:SiteArchitecture,
    {scans=architecture?.finishes,crest}:{scans?:SiteArchitecture['finishes'];crest?:Masonry['crest']}={}) {
  const shadow='#302c27';
  const group=new THREE.Group();
  group.name='Chapter approach';
  const forestPost=plan.pieces.some(([kind])=>kind==='watch-oak');
  const parts=new Map<Shape,{matrix:THREE.Matrix4;color:THREE.Color}[]>();
  const trees:PlantInstance[]=[];
  const pose=new THREE.Object3D();
  let seed=739391;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function add(shape:Shape,x:number,y:number,z:number,w:number,h:number,d:number,tint:Dye,yaw=0,pitch=0){
    pose.position.set(x,y,z);
    pose.rotation.set(0,yaw,pitch,'YXZ');
    pose.scale.set(w,h,d);
    pose.updateMatrix();
    if(!parts.has(shape))parts.set(shape,[]);
    parts.get(shape)!.push({matrix:pose.matrix.clone(),color:new THREE.Color(tint)});
  }

  // Planted fields and streams follow the actual ground along
  // both edges, even on a hillside where a level ribbon would cut through it.
  const positions:number[]=[],dyes:number[]=[],indices:number[]=[];
  function strip(a:Point,b:Point,width:number,color:Dye,lift:number,offset=0){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    const n=Math.ceil(length/.36),across=Math.max(1,Math.ceil(width/.42));
    if(!n)return;
    const ink=new THREE.Color(color);
    for(let i=0;i<=n;i++){
      for(let j=0;j<=across;j++){
        const t=i/n,v=(j/across-.5)*width+offset;
        const x=a[0]+dx*t-dz*v/length,z=a[1]+dz*t+dx*v/length;
        const index=positions.length/3;
        positions.push(x,height(x,z)+lift,z);
        dyes.push(ink.r,ink.g,ink.b);
        if(i && j){
          const k=index-across-2;
          indices.push(k,k+1,index,k,index,index-1);
        }
      }
    }
  }

  function structure([kind,x,z,w,d,h,turn=0,tone]:Design){
    const yaw=-turn*Math.PI/180,cos=Math.cos(yaw),sin=Math.sin(yaw);
    const point=(u:number,v:number):Point=>[x+cos*u+sin*v,z-sin*u+cos*v];
    let base=height(x,z);
    function part(shape:Shape,u:number,v:number,y:number,sx:number,sy:number,sz:number,ink:Dye,spin=0,pitch=0){
      const [east,south]=point(u,v);
      add(shape,east,base+y,south,sx,sy,sz,ink,yaw+spin,pitch);
    }
    function box(u:number,v:number,y:number,sx:number,sy:number,sz:number,ink:Dye){
      part('block',u,v,y,sx,sy,sz,ink);
    }
    if(kind==='field'||kind==='orchard'){
      const pigment=tone??c.soil;
      const rows=Math.min(18,Math.ceil(w/(kind==='orchard'?3:.95)));
      for(let i=0;i<rows;i++){
        const u=w*((i+.5)/rows-.5);
        strip(point(u,-d*.5),point(u,d*.5),w/rows*.97,shade(pigment,i%2?.88:1.06),.075);
        if(kind==='orchard')for(let v=-d/2+1;v<d/2;v+=3){
          structure(['tree',...point(u,v),2.1,2.1,2.8+random()*.8]);
        }
      }
      return;
    }
    if(kind==='glimmer'){
      part('light',0,0,h,w,(w+d)*.5,d,tone??'#effaff');
      return;
    }
    if(kind==='watch-oak'){
      const deck=h*.56,walk=w*.46,reach=d*.35;
      part('round',0,0,.31*h,w*.145,h*.66,d*.145,c.wood);
      // Fork outward into a wide, irregular canopy. Keep the viewing
      // aperture clear on the riverward side of the tree.
      for(let i=0;i<9;i++){
        const a=(i+1)*tau/10,run=.29*Math.min(w,d);
        const climb=h*(.23+.11*random());
        const dx=Math.sin(a),dz=Math.cos(a);
        const rise=h*.41+climb;
        part('round',dx*run*.5,dz*run*.5,h*.41+climb*.5,w*.05,
          Math.hypot(run,climb),d*.05,c.wood,a-Math.PI/2,-Math.atan2(run,climb));
        // Smaller clusters break the canopy into sunlit tips and shaded
        // undersides without adding extra draw calls.
        if(dz<.55)part('foliage',dx*w*.29,dz*d*.29,rise,w*.37,h*.28,d*.37,
          shade(tone??c.green,.59+random()*.41),a);
        const spread=dz>.52?.12:.29;
        for(let leaf=0;leaf<11;leaf++){
          const twig=a+leaf*2.39996;
          const r=.16*Math.sqrt(leaf/11);
          const u=w*(dx*spread+r*Math.sin(twig));
          const v=d*(dz*spread+r*Math.cos(twig)-.065);
          const y=h*(.91-r*.7+random()*.065);
          const size=.136+random()*.112;
          part('foliage',u,v,y,w*size,h*size,d*size,shade(tone??c.green,.82+random()*1.54),twig);
          if(leaf%2===0)part('foliage',u+.86*Math.sin(twig),v+.86*Math.cos(twig),y+.064*h,
            w*size*.54,h*size*.49,d*size*.6,shade('#698441',.48+.118*(leaf%5)),a);
        }
      }
      const forward=d*.34;
      box(0,forward*.67,deck,walk,.45,reach+forward*.67,c.wood);
      for(const sign of [-1,1]){
        part('block',sign*walk*.21,forward*.46,deck-h*.11,forward*1.27,.51,.48,c.wood,
          -Math.PI*.5,.48);
      }
      for(const sign of [-1,1]){
        for(const face of [-1,1])box(sign*walk*.45,forward+face*reach*.44,deck+h*.08,
          .31,h*.16,.31,c.wood);
        box(0,forward+sign*reach*.44,deck+.9,walk,.19,.19,c.wood);
        box(sign*walk*.45,forward,deck+.9,.19,.19,reach,c.wood);
      }
      part('gable',0,forward,deck+h*.19,walk*1.18,h*.105,reach*1.2,c.roof);
      // Frame the riverward lookout and brace it against the fork.
      for(const sign of [-1,1]){
        part('joinery',sign*walk*.34,forward,deck-.61,.31,.76,reach+.84,c.wood);
        for(let j=1;j<7;j++){
          const v=forward+reach*(j-4)*.124;
          part('joinery',sign*walk*.45,v,deck+.52,.105,.82,.106,c.wood);
        }
        for(const face of [-1,1]){
          const z=forward+face*.44*reach;
          part('joinery',0,z,deck+h*.136,walk*1.06,.26,.23,c.wood);
          part('joinery',sign*walk*.45,forward+face*reach*.24,deck+h*.174,
            reach*.52,.25,.23,c.wood,-Math.PI/2,-face*.48);
        }
        // A narrow ladder at the landward edge of the platform.
        part('joinery',-walk*.46,forward+sign*.63,deck*.51,.15,deck*1.08,.15,c.wood);
      }
      for(let j=0;j<24;j++)part('joinery',-walk*.46,forward,.35+j*deck/24,.15,.13,1.36,shade(c.wood,1.62));
      for(let i=0;i<9;i++){
        const a=i*tau/9;
        part('round',w*.081*Math.sin(a),w*.081*Math.cos(a),h*.08,w*.022,h*.235,w*.032,
          shade(c.wood,.91+i%3*.11),a-Math.PI/2,.42);
      }
      return;
    }
    if(kind==='tree'||kind==='pine'){
      plantFootprint(group,{x,z,w:h*.68,d:h*.57,yaw,shape:'tree'});
      if(!tone || kind==='pine'){
        trees.push({x,y:base,z,height:h,form:kind==='pine'?1:0,shade:random(),bearing:random()*tau});
      }else{
        // A tree with an explicitly specified crown colour is a landmark.
        part('round',0,0,.24*h,w*.12,h*.63,w*.12,c.wood);
        for(let k=0;k<9;k++){
          const angle=k*tau/8;
          part('foliage',k===8?0:Math.sin(angle)*w*.25,k===8?0:Math.cos(angle)*d*.25,
            (k===8?.81:.57+.15*random())*h,w*.56,h*.39,d*.59,shade(tone,.65+.085*k),angle);
        }
      }
      return;
    }
    if(kind==='rock'){
      part('crown',0,0,h*.3,w,h*1.35,d,tone??c.stone,0,.25);
      return;
    }
    if(kind==='pool'){
      part('round',0,0,0,w*1.15,.23,d*1.15,c.stone);
      part('round',0,0,.12,w,.15,d,tone??'#49777c');
      return;
    }
    if(kind==='statue'){
      const bronze=tone??c.stone;
      const feet=[-1,1].map(s=>height(...point(s*w*.36,0)));
      base=Math.max(...feet);
      for(const [i,s] of [-1,1].entries()){
        const gap=base-feet[i];
        box(s*w*.36,0,.033*h-gap/2,.18*w,.085*h+gap,.55*d,bronze);
        part('block',s*.25*w,0,.25*h,.135*w,.51*h,.42*d,bronze,0,s*.36);
      }
      part('round',0,0,.45*h,.58*w,.15*h,.8*d,shade(bronze,.69));
      part('crown',0,0,.64*h,.55*w,.43*h,.84*d,bronze);
      part('dome',0,0,.86*h,.24*w,.21*h,.58*d,bronze);
      part('round',0,0,.928*h,.3*w,.055*h,.68*d,shade(bronze,.82));
      part('peak',0,0,.97*h,.24*w,.1*h,.59*d,bronze);
      part('block',-.34*w,0,.82*h,.12*w,.4*h,.36*d,bronze,0,.62);
      box(-.45*w,0,1.11*h,.044*w,.29*h,.12*d,c.light);
      box(-.45*w,0,1.01*h,.15*w,.04*h,.14*d,bronze);
      part('dome',.31*w,.18*d,.59*h,.41*w,.42*h,.38*d,shade(bronze,.8));
      part('dome',.31*w,.33*d,.59*h,.11*w,.11*h,.18*d,c.light);
      return;
    }

    const corners=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([i,j])=>height(...point(w*i*.49,d*j*.49)));
    const bottom=Math.min(...corners,base)-.22;
    base=Math.max(base,...corners)+.03;
    const plinth=base-bottom;
    const circular=['tower','spire','mill','dome'].includes(kind);
    const fixed=circular || kind==='keep' || kind==='ruin';
    const stone=fixed ? tone??c.stone : shade(c.stone,.95+random()*.3);
    const roof=fixed ? c.roof : tone??shade(c.roof,.72+random()*.56);
    const shape=circular?'round':'block';
    plantFootprint(group,{x,z,w:w*1.035,d:d*1.035,yaw,shape});
    part(shape,0,0,-plinth*.5,w*1.035,plinth+.14,d*1.035,shade(stone,.72));
    if(kind==='ruin'){
      for(let k=0;k<10;k++){
        const a=k*tau/10,span=h*(.19+.76*random());
        part('block',Math.sin(a)*w*.38,Math.cos(a)*d*.38,span*.5,w*.28,span,d*.2,stone,a);
      }
      return;
    }
    if(forestPost && kind==='house'){
      // Low shelters have a single unbroken roof, woven side panels,
      // and a deep verge over the door. No urban dormers or chimney.
      const y=.63*h;
      part('plaster',0,0,y*.5,w*.91,y,d*.88,shade(c.wood,1.54));
      for(const sign of [-1,1]){
        for(let i=-3;i<=3;i++){
          if(sign===1 && i===0)continue;
          part('joinery',w*i*.145,sign*d*.444,y*.49,.13,y*1.04,.14,c.wood);
        }
        for(const v of [-.36,.36])part('joinery',sign*w*.46,v*d,y*.49,.17,y*.98,.14,c.wood);
        part('joinery',0,sign*d*.46,y,w*.98,.16,.19,c.wood);
        part('joinery',sign*.284*w,.46*d,.39*h,.16*w,.53,.11,shadow);
        part('joinery',sign*.284*w,.47*d,.29*h,.19*w,.09,.27,c.wood);
      }
      part('joinery',0,d*.46,h*.27,.212*w,.54*h,.18,shade(c.wood,.41));
      part('gable',0,.037*d,h*.79,w*1.18,.43*h,d*1.27,shade(roof,1.24));
      part('joinery',0,.037*d,h,w*1.21,.135,.18,c.wood);
      for(const sign of [-1,1])for(let k=1;k<6;k++){
        part('joinery',0,d*(.037+sign*k*.105),h*(1.01-k*.071),w*1.16,.068,.12,shade(roof,.76));
      }
      return;
    }
    if(!fixed){
      const pitched=kind!=='rowhouse';
      const publicRoom=kind==='hall'||kind==='inn';
      const eaves=h*(pitched?.684:.92),side=w*.473,front=d*.445;
      const beam=Math.min(.14+h*.012,w*.056,d*.071);
      const timber=shade(c.wood,.92),lintel=shade(c.wood,1.42);
      const wall=new THREE.Color(stone).lerp(new THREE.Color(c.light),pitched?.32:.16);
      const join=(u:number,v:number,y:number,sx:number,sy:number,sz:number,ink:Dye=timber,spin=0)=>
        part('joinery',u,v,y,sx,sy,sz,ink,spin);

      part(pitched?'plaster':'block',0,0,eaves*.5,2*side,eaves,2*front,wall);
      const footing=Math.min(.78,h*.17);
      box(0,0,footing*.23,2*side+beam,footing,2*front+beam,shade(stone,.76));
      box(0,0,footing*.74,2*side+beam*.58,beam*.66,2*front+beam*.58,shade(stone,.94));
      join(0,0,eaves-beam*.54,2*side+beam,beam,2*front+beam);
      for(const s of [-1,1])for(const t of [-1,1]){
        join(s*side,t*front,(eaves+footing)*.5,beam,eaves-footing,beam);
      }

      const doorH=Math.min(eaves*.72,2.4),doorW=Math.min(w*(publicRoom?.29:.25),1.75);
      join(0,front+beam*.15,doorH*.48,doorW+beam,doorH+beam,beam,lintel);
      join(0,front+beam*.54,doorH*.48,doorW,doorH,beam,shade(c.wood,.41));
      box(0,front+.019*d,.04*h,doorW+1.2*beam,Math.min(.16,h*.14),.098*d,shade(stone,.89));

      const window=(u:number,v:number,y:number,width:number,tall:number,spin=0)=>{
        join(u,v,y,width+beam*.74,tall+beam*.83,beam,lintel,spin);
        join(u+Math.sin(spin)*beam*.37,v+Math.cos(spin)*beam*.37,y,
          width,tall,beam,shadow,spin);
      };
      const width=Math.min(w*.182,.94),tall=Math.min(eaves*.25,.92);
      const low=Math.min(eaves*.685,Math.max(footing+tall*.85,1.56));
      const stories=Math.min(3,Math.max(1,Math.floor(eaves/2.35)));
      for(let floor=0;floor<stories;floor++){
        const y=lerp(low,eaves-tall*.82,floor/Math.max(1,stories-1));
        for(const s of [-1,1]){
          for(const u of publicRoom?[-.34,-.17,.17,.34]:[-.283,.283]){
            window(u*w,s*(front+beam*.13),y,width,tall,s===1?0:Math.PI);
          }
          for(const v of publicRoom?[-.223,.223]:[0]){
            window(s*(side+beam*.13),v*d,y,Math.min(d*.235,width),tall,s*Math.PI*.5);
          }
        }
      }

      if(pitched){
        // Select by plot so adding a lot won't reshuffle the whole street.
        const type=Math.floor(Math.abs(x*113+z*317))%7;
        const rise=h*.38;
        part('gable',0,0,h-rise*.5,w*1.13,rise,d*1.08,roof);
        join(0,0,h,w*1.13,Math.min(.145,h*.045),Math.min(.22,d*.12),shade(roof,1.29));
        for(const s of [-1,1]){
          // The kingpost and tie beam read across the end even in roof shadow.
          join(s*side,0,eaves+h*.09,beam,h*.19,beam);
          window(s*(side+beam*.12),-.19*d,eaves+h*.052,
            Math.min(.52,d*.11),h*.091,s*Math.PI*.5);
        }
        const porchEdge=d*(publicRoom?.68:.573),reach=porchEdge-front;
        const porchW=Math.max(doorW+2.4*beam,w*(publicRoom?.43:.38));
        const canopy=doorH+beam,run=reach*.9,climb=reach*.46;
        part('joinery',0,front+.43*reach,canopy+climb*.5,Math.hypot(run,climb),
          beam,porchW,roof,Math.PI*.5,Math.atan2(climb,run));
        for(const s of [-1,1]){
          join(s*porchW*.39,front+reach*.72,canopy*.48,beam,canopy*.96,beam);
        }
        const chimneyX=w*(Math.cos(x+z*.6)>0?.27:-.27);
        const chimneyW=Math.min(.59,w*.14),chimneyD=Math.min(.53,d*.17);
        box(chimneyX,-d*.21,h*.865,chimneyW,h*.31,chimneyD,shade(stone,.78));
        box(chimneyX,-d*.21,h*1.018,chimneyW*1.2,Math.min(.16,h*.08),chimneyD*1.2,stone);
        if(type<3 || publicRoom){
          // Gabled dormers grow out of the front pitch. Extend their
          // cheeks through the roof so there is no daylight at the sill.
          for(const u of (publicRoom?[-.27,0,.27]:type===0?[-.21,.21]:[.15])){
            const span=Math.min(.24*w,.97);
            part('plaster',u*w,d*.21,h*.776,d*.32,h*.184,span,wall,Math.PI/2);
            part('gable',u*w,d*.21,h*.886,d*.39,h*.13,span*1.32,shade(roof,.84),Math.PI/2);
            join(u*w,d*.378,h*.815,span*.5,.097*h,.078,shadow);
          }
        }else if(type===3||type===4){
          join(0,front+.038,eaves*.68,w*.97,beam*.94,beam*1.35);
          for(const s of [-1,1]){
            join(w*s*.376,front+.056,eaves*.815,beam*.8,eaves*.38,beam);
            join(w*s*.163,front+.056,eaves*.815,beam*.8,eaves*.38,beam);
          }
        }
      }else{
        box(0,0,eaves+beam*.57,2*side,eaves*.024,2*front,shade(roof,.74));
        for(const s of [-1,1]){
          join(0,s*front,eaves+beam,2*side,beam,beam);
          join(s*side,0,eaves+beam,beam,beam,2*front);
        }
        if(Math.sin(67*x+15*z)>.15){
          const rise=Math.min(h*.17,1.12);
          box(-.18*w,-.13*d,eaves+rise*.45,.438*w,rise,.42*d,wall);
          join(-.18*w,-.13*d,eaves+rise,.48*w,.12,.45*d,roof);
          join(-.18*w,.083*d,eaves+.52*rise,.19*w,rise*.58,.06,shadow);
        }
      }
      return;
    }
    const cap=kind==='dome'?.59:kind==='tower'?.86:kind==='spire'?.73:
      kind==='keep'?.93:.65;
    const eaves=h*cap;
    part(shape,0,0,eaves/2,w,eaves,d,stone);
    part(shape,0,0,eaves-.09,w*1.055,.21,d*1.055,shade(stone,1.17));
    const door=Math.min(eaves*.83,2.4);
    box(0,d*.5,.5*door,Math.min(w*.23,1.24),door,.13,shadow);
    if(circular){
      if(kind==='tower'){
        part('round',0,0,eaves*.96,w*1.14,.105*h,d*1.14,stone);
        part('round',0,0,eaves*1.025,w*.89,.034*h,d*.89,shade(stone,.55));
        for(let k=0;k<10;k++){
          const a=k*tau/10;
          part('block',Math.sin(a)*w*.48,Math.cos(a)*d*.48,.944*h,.17*w,.115*h,.145*d,stone,a);
        }
      }else if(kind==='dome'){
        part('dome',0,0,eaves,w*1.06,h*.78,d*1.06,roof);
        part('peak',0,0,h,w*.08,.16*h,d*.08,c.light);
      }else{
        part('peak',0,0,(eaves+h)/2,w*1.08,h-eaves,d*1.08,kind==='spire'?stone:roof);
      }
      for(let k=0;k<8;k++){
        const a=k*tau/8;
        part('block',Math.sin(a)*w*.49,Math.cos(a)*d*.49,.7*eaves,w*.09,eaves*.17,.12,shadow,a);
      }
      return;
    }
    box(0,0,eaves,w,.13,d,shade(stone,.74));
    for(const s of [-1,1]){
      box(0,s*d*.47,eaves+.2,w,.17,.14,stone);
      box(s*w*.47,0,eaves+.2,.14,.17,d,stone);
      const n=Math.min(14,Math.ceil(w/1.5));
      for(let i=0;i<=n;i++){
        const u=i/n-.5;
        box(w*u*.94,s*d*.47,eaves+.2,.7,.68,.46,stone);
        box(s*w*.47,d*u*.94,eaves+.2,.46,.68,.7,stone);
      }
    }
    const bays=Math.min(8,Math.max(2,Math.floor(w/1.8)));
    for(const s of [-1,1])for(let f=0;f<Math.max(1,Math.floor(eaves/2.3));f++){
      for(let i=0;i<bays;i++){
        const u=(i/(bays-1)-.5)*w*.75,y=eaves-.75-f*2.3;
        if(s===1 && Math.abs(u)<.8 && y<door+.35)continue;
        box(u,s*d*.502,Math.max(.35,y),.47,Math.min(.73,eaves*.29),.105,shadow);
      }
    }
  }

  if(architecture){
    const wall=scans?.wall && 'shared:material/'+scans.wall;
    const stone=new Facades('Limestone',wall);
    const floor=scans?.ground && 'shared:material/'+scans.ground;
    const ground=new Facades('Gardens',floor);
    const original=plan;
    plan=architecture.build(plan,{add,height,dry,stone,ground,crest});
    for(const piece of original.pieces){
      if(plan.pieces.includes(piece)||piece[0]==='rock')continue;
      const [kind,x,z,w,d,,turn=0]=piece;
      plantFootprint(group,{x,z,w,d,yaw:-turn*Math.PI/180,
        shape:kind==='tree'?'tree':kind==='tower'?'round':'block'});
    }
    for(const batch of [stone,ground]){
      const geometry=batch.geometry();
      if(!geometry.getAttribute('position').count){geometry.dispose();continue;}
      const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide}));
      mesh.name=batch===stone?'Cut stone':'Ground inlays';
      if(batch===stone && wall)mesh.userData.surfaceId=wall;
      if(batch===ground && floor)mesh.userData.surfaceId=floor;
      mesh.castShadow=mesh.receiveShadow=true;
      group.add(mesh);
    }
  }
  const c=plan.colors;
  const decks=boardwalks(plan.paths,height);
  for(const run of plan.paths)for(let k=1;k<run[1].length;k++){
    if(run[0]==='road')continue;
    const [kind,path,w,h,tone]=run;
    const a=path[k-1],b=path[k],dx=b[0]-a[0],dz=b[1]-a[1];
    const length=Math.hypot(dx,dz),yaw=-Math.atan2(dz,dx);
    const position=(t:number,side=0):Point=>[a[0]+dx*t-dz*side/length,a[1]+dz*t+dx*side/length];
    if(kind==='fall'){
      if(k!==1)continue;
      appendCascade(path,w,h,tone??'#b5dadd',height,{positions,dyes,indices});
      if(h>1){
        // Broken ledge supporting the crest, smaller rocks beside it.
        for(const sign of [-1,1]){
          for(const [fraction,offset,rise] of [[.22,.17,.95],[.46,.42,.78],[.57,.72,.4]]){
            const [x,z]=position(fraction,sign*offset*w);
            const level=Math.max(0,height(...b));
            add('crown',x,level+h*rise*.34,z,w*.93,h*rise*1.3,w*.99,
              shade(c.stone,.85+fraction*.41),yaw+sign*.23);
          }
        }
      }
      continue;
    }
    if(kind==='stream'||kind==='dyke'){
      const pigment=tone??(kind==='stream'?'#8ac6cb':'#655943');
      const seam=k*.0007;
      strip(a,b,w*1.08,shade(pigment,.65),.068+seam);
      strip(a,b,w*.89,pigment,.108+seam);
      if(kind==='dyke')strip(a,b,w*.24,shade(c.soil,1.25),.12,-.37*w);
      else strip(a,b,w*.22,shade(pigment,1.32),.119);
      continue;
    }

    if(kind==='gallery'){
      // A roofed passage between two occupied floors. Endpoints lie inside
      // their buildings so neither the sill nor the ridge ends in midair.
      const floor=Math.max(height(...a),height(...b))+h;
      const [x,z]=position(.5);
      add('block',x,floor,z,length,.32,w,c.wood,yaw);
      add('gable',x,floor+1.76,z,length,.89,w*1.34,tone??c.roof,yaw);
      for(const sign of [-1,1]){
        const [east,south]=position(.5,.45*w*sign);
        add('block',east,floor+.45,south,length,.68,.19,c.wood,yaw);
        const posts=Math.ceil(length/1.15);
        for(let j=0;j<=posts;j++){
          const [u,v]=position(j/posts,.45*w*sign);
          add('block',u,floor+.78,v,.14,1.52,.14,c.wood,yaw);
        }
      }
      continue;
    }
    const arch=kind==='tower-bridge'||kind==='arch';
    const span=arch||kind==='bridge'||kind==='pier'||kind==='rope';
    const start=Math.max(.1,height(...a)),end=kind==='pier'?start:Math.max(.1,height(...b));
    const n=arch?Math.max(24,Math.ceil(length/.85)):Math.ceil(length/(kind==='steps'||kind==='palisade'?.56:kind==='hedge'?1.02:1.45));
    const advance=length/n;
    const deck=(t:number)=>decks.get(run) ?? lerp(start,end,t)+.12+Math.sin(t*Math.PI)*
      (kind==='rope'?-Math.min(.6,length*.05):arch?h:kind==='bridge'?h*.36:0);
    if(kind==='tower-bridge'){
      const stone=tone??c.stone;
      const mid=deck(.5),tower=w*1.54;
      // Two shoulders frame an open passage in the direction of travel.
      // The arch springs from the banks, with no supports in the channel.
      const block=(along:number,side:number,up:number,sx:number,sy:number,sz:number,tint:Dye)=>{
        const [x,z]=position(.5+along/length,side);
        add('block',x,mid+up,z,sx,sy,sz,tint,yaw);
      };
      for(const sign of [-1,1]){
        block(0,sign*.48*w,.33*w,tower,.94*w,.46*w,stone);
        block(0,sign*.65*w,.27*w,tower*1.08,.83*w,.23*w,shade(stone,.81));
        for(const u of [-.46,0,.46]){
          block(sign*tower*.503,u*tower,w*1.35,.11,w*.32,.28,shadow);
          block(u*tower,sign*tower*.503,w*1.35,.28,w*.32,.11,shadow);
        }
        for(let j=0;j<5;j++){
          const u=(j-2)*tower*.23;
          block(sign*tower*.47,u,w*2,.19*tower,.31*w,.13*tower,stone);
          block(u,sign*tower*.47,w*2,.13*tower,.31*w,.19*tower,stone);
        }
      }
      block(0,0,w*1.28,tower,1.04*w,tower,stone);
      block(0,0,w*1.8,tower*1.1,w*.17,tower*1.1,shade(stone,1.09));
    }
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,[x,z]=position(t),level=height(x,z);
      if(span){
        const l=deck(i/n),r=deck((i+1)/n),y=(l+r)*.5;
        const tilt=Math.atan2(r-l,advance),size=Math.hypot(r-l,advance)+.045;
        const stone=arch||kind==='bridge',ink=tone??(stone?c.stone:c.wood);
        const thick=arch?.84+Math.pow(Math.abs(t*2-1),4)*h*.61:stone?.58:kind==='pier'?.28:.14;
        if(kind==='pier'){
          const boards=Math.ceil(advance/.55);
          for(let j=0;j<boards;j++){
            const [u,v]=position((i+(j+.5)/boards)/n);
            add('joinery',u,y-thick*.5,v,advance/boards+.004,thick,w,shade(ink,.87+.1*((i+2*j)%3)),yaw);
          }
          for(const side of [-1,1]){
            const [u,v]=position(t,w*.36*side);
            add('joinery',u,y-thick-.096,v,size,.23,.21,shade(ink,.57),yaw);
          }
        }else add('block',x,y-thick*.5,z,size,thick,w,ink,yaw,tilt);
        for(const sign of [-1,1]){
          const [u,v]=position(t,sign*w*.45);
          if(kind!=='pier')add('block',u,y+.46,v,size,stone?.37:.094,stone?.23:.1,ink,yaw,tilt);
          if(!arch && (i%3===0 || i===n-1)){
            const depth=kind==='rope'?.09:Math.max(.2,y+.25-(kind==='pier'?Math.min(y-.25,height(u,v)):0));
            add('round',u,y+(.68-depth)/2,v,stone?.36:kind==='pier'?.31:.17,depth+.68,stone?.36:kind==='pier'?.31:.17,ink);
          }
        }
        if(stone && !arch && length>12 && i%4===2)add('round',x,(y-.55)/2,z,1.15,y+.55,w*.96,ink,yaw);
      }else if(kind==='steps'){
        add('block',x,level-.11,z,advance+.12,.46,w,tone??c.stone,yaw);
      }else if(kind==='hedge'){
        add('crown',x,level+.39*h,z,advance*1.96,h*(1.1+.28*random()),w*1.12,
          shade(tone??c.green,.67+random()*.5),yaw);
      }else if(kind==='palisade'){
        add('round',x,level+h*.45,z,advance*1.08,h*1.13,w,tone??c.wood,yaw);
        add('peak',x,level+h,z,advance,.55,w,tone??c.wood,yaw);
      }else{
        const bottom=Math.min(level,height(...position(i/n)),height(...position((i+1)/n)))-.6;
        const top=level+h,stone=tone??c.stone;
        add('block',x,(bottom+top)/2,z,advance+.16,top-bottom,w,stone,yaw);
        add('block',x,top,z,advance+.13,.19,w*1.09,shade(stone,1.18),yaw);
        if(h>2){
          const [u,v]=position(t,.28*w);
          add('block',u,top+.31,v,advance*.63,.69,w*.4,stone,yaw);
        }
      }
    }
  }
  const reserved:[number,number,number][]=[];
  for(const piece of plan.pieces){
    structure(piece);
    reserved.push([piece[1],piece[2],Math.max(piece[3],piece[4])*.53]);
  }
  // Deterministic rejection sampling leaves sightlines, streets and banks clear.
  for(const [kind,polygon,count,size,tone] of plan.groups??[]){
    const xs=polygon.map(p=>p[0]),zs=polygon.map(p=>p[1]);
    const left=Math.min(...xs),right=Math.max(...xs),north=Math.min(...zs),south=Math.max(...zs);
    const wood=kind==='tree'||kind==='pine';
    let placed=0;
    for(let i=0;i<count*34 && placed<count;i++){
      const x=lerp(left,right,random()),z=lerp(north,south,random());
      const h=size*(.73+.51*random()),w=h*(wood?.42:.97),d=w*(.72+.23*random());
      const radius=w*(wood?.34:.625);
      if(signedDistance(polygon,x,z)<radius*.27 || dry(x,z)<radius || height(x,z)<.08 ||
         reserved.some(([u,v,r])=>(x-u)**2+(z-v)**2<(r+radius)**2) ||
         plan.paths.some(([,points,breadth])=>waterLineDistance(points,x,z)<breadth*.5+radius))continue;
      structure([kind,x,z,w,d,h,(random()-.5)*(wood?180:30),tone]);
      reserved.push([x,z,radius]);placed++;
    }
  }
  const roadProfile=appendRoads(plan,height,positions,dyes,indices);
  if(positions.length){
    const ground=new THREE.BufferGeometry();
    ground.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    ground.setAttribute('color',new THREE.Float32BufferAttribute(dyes,3));
    ground.setIndex(indices);
    ground.computeVertexNormals();
    const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:THREE.DoubleSide});
    if(roadProfile){
      ground.setAttribute('roadProfile',new THREE.Float32BufferAttribute(roadProfile,3));
      finishRoads(material,scans?.snow);
    }
    const strokes=new THREE.Mesh(ground,material);
    strokes.name='Ground paths';
    strokes.receiveShadow=true;
    group.add(strokes);
  }
  const finishes=new THREE.Group();
  finishes.name='Dwelling finishes';
  for(const [key,items] of parts){
    const geometry=shapes[key]();
    // For the modelled fortresses, grade each masonry course from a
    // sheltered footing to a lighter coping. Keep this in the same batch
    // with and without scans. The neutral pass removes the pigment.
    if(architecture&&['block','round','vault','peak','hip'].includes(key)){
      const p=geometry.getAttribute('position');
      const colour=new Float32Array(p.count*3);
      for(let i=0;i<p.count;i++){
        const light=lerp(.61,1.29,p.getY(i)+.5);
        colour.set([light,light,light*(1.06-.09*p.getY(i))],3*i);
      }
      geometry.setAttribute('color',new THREE.BufferAttribute(colour,3));
    }
    const lit=key==='light'||key==='pane';
    const surface=lit?new THREE.MeshBasicMaterial({toneMapped:false}):
      new THREE.MeshStandardMaterial({roughness:.89,vertexColors:geometry.hasAttribute('color')});
    const mesh=new THREE.InstancedMesh(geometry,surface,items.length);
    if(key==='foliage'){
      surface.onBeforeCompile=shader=>{
        const varying='varying vec3 leafAt;\n';
        shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          leafAt=(instanceMatrix*vec4(position,1.)).xyz;`);
        shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 p=leafAt.xz+leafAt.y*vec2(.52,.79);
          float filterWidth=length(fwidth(p));
          float clump=sin(11.*p.x+sin(p.y*8.4))*sin(p.y*14.+cos(10.*p.x));
          float tips=sin(p.x*44.+3.*clump)*sin(p.y*40.+p.x*8.);
          diffuseColor.rgb*=1.+.36*clump*(1.-smoothstep(.069,.23,filterWidth))
            +.53*tips*(1.-smoothstep(.018,.075,filterWidth));`);
      };
    }
    mesh.name=architecture&&key==='peak'?'pitched turret':key;
    const scan=key==='hip' ? scans?.hip??scans?.roof
      : ['gable','shingle','peak'].includes(key) ? scans?.roof
      : ['block','round','vault'].includes(key) ? scans?.wall : undefined;
    if(scans?.snow && surface instanceof THREE.MeshStandardMaterial && key!=='foliage'){
      mesh.userData.snow=scan===scans.roof?'roof':'ledge';
      snowOnStructure(surface,mesh.userData.snow==='roof');
    }
    if(scan)mesh.userData.surfaceId='shared:material/'+scan;
    for(const [index,item] of items.entries()){
      mesh.setMatrixAt(index,item.matrix);
      mesh.setColorAt(index,item.color);
    }
    mesh.castShadow=mesh.receiveShadow=!lit;
    mesh.computeBoundingSphere();
    (key==='plaster'||key==='joinery'?finishes:group).add(mesh);
  }
  if(finishes.children.length)group.add(finishes);
  for(const [polygon,bottom,thickness,deck] of plan.shelves??[]){
    group.add(buildLedge(polygon,bottom,thickness,c.stone));
    if(deck)group.add(buildSite({pieces:deck.pieces,paths:deck.paths,colors:c},()=>1,()=>bottom+thickness));
  }
  if(trees.length){
    const grass=understory(trees,height,(x,z,r)=>dry(x,z)<r || height(x,z)<.05 ||
      reserved.some(([u,v,radius])=>(x-u)**2+(z-v)**2<(r+radius)**2) ||
      plan.paths.some(([,points,width])=>waterLineDistance(points,x,z)<width*.5+r),6);
    const forest=buildVegetation(trees,grass,height);
    // The camera controller selects the visible instances in each batch.
    const [aerial,rooted,tufts]=forest.object.children;
    aerial.visible=false;
    rooted.visible=tufts.visible=true;
    rooted.traverse(o=>{if(o instanceof THREE.InstancedMesh)o.castShadow=true});
    group.add(forest.object);
  }
  return group;
}
