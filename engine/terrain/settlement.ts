import type { Point, SettlementMark } from '../series/atlas-types.ts';
import type { Elevation } from '../series/scene.ts';
import type { SitePlan } from '../series/site-plan.ts';
import type { CoverField } from './cover.ts';
import { buildSite } from './built-site.ts';
import { waterLineDistance } from './water.ts';

type Setting=ReturnType<CoverField>;
type Piece=SitePlan['pieces'][number][0];
const tau=Math.PI*2;

// The printed symbol and physical terrain are the entire input. No lookup by
// story, book or city name. A revealed plan takes precedence over this sketch.
export function sketchSettlement(id:string,center:Point,roof:string,dry:Elevation,height:Elevation,
    mark:SettlementMark='town',cover?:Setting){
  let seed=17;
  for(const char of id)seed=Math.imul(seed,31)+char.charCodeAt(0)|0;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const wood=cover?.kind==='forest' && cover.weight>.3;
  const wet=cover?.kind==='marsh' && cover.weight>.3;
  const exposed=cover?.kind==='steppe'||cover?.kind==='desert';
  const urban=mark==='city'||mark==='capital',fort=mark==='castle';
  const small=mark==='village'||wood&&!urban&&!fort;
  const plan:SitePlan={
    colors:{stone:fort?'#b3a38a':wood?'#ba996f':'#cab48c',wood:'#5c412b',green:'#587340',
      light:'#ddcc99',soil:'#a8885d',roof},pieces:[],paths:[]
  };
  const [cx,cz]=center;
  // Face dry land. A gradient at the marker can be flat on a headland or
  // discontinuous at a fork, so measure several transects on the same bank.
  const bearing=roll()*tau;
  let angle=bearing,best=-Infinity;
  const coast=dry(cx,cz)<39;
  for(let j=0;j<32;j++){
    const a=bearing+tau*j/32,dx=Math.cos(a),dz=Math.sin(a);
    let score=0;
    for(const r of [5,10,18]){
      const x=cx+dx*r,z=cz+dz*r;
      score+=Math.min(25,dry(x,z))-.4*Math.abs(height(x,z)-height(cx,cz));
      if(dry(x,z)<0)break;
    }
    if(score>best){best=score;angle=a}
  }
  if(!coast)angle=bearing;
  const nx=Math.cos(angle),nz=Math.sin(angle);
  const off=Math.max(0,(fort?15:10)-dry(cx,cz));
  const phase=roll()*tau;
  const local=(u:number,v:number):Point=>[cx+u*nz+(v+off)*nx,cz-u*nx+(v+off)*nz];
  const degree=(angle-Math.PI*.5)*180/Math.PI;
  const wrap=(a:number)=>((a%360)+540)%360-180;
  const connected=([x,z]:Point)=>{
    const n=Math.ceil(Math.hypot(cx-x,cz-z));
    for(let i=1;i<n;i++)if(dry(cx+(x-cx)*i/n,cz+(z-cz)*i/n)<0)return false;
    return true;
  };
  const clear=([x,z]:Point,r:number)=>x>r && x<120-r && z>r && z<90-r && dry(x,z)>r+.2 && height(x,z)>.05;
  const lots:{x:number;z:number;r:number}[]=[];
  const lane=(points:Point[],width:number,kind:'wall'|'road'='road')=>{
    let run:Point[]=[];
    const finish=()=>{
      if(run.length>1)plan.paths.push([kind,run,width,kind==='wall'?4.1:0,kind==='wall'?'#ab997b':'#b89a6b']);
      run=[];
    };
    for(const p of points){
      if(clear(p,width*.65) && connected(p))run.push(p);
      else finish();
    }
    finish();
  };
  const place=(type:Piece,p:Point,w:number,d:number,h:number,turn:number,primary=false)=>{
    const [x,z]=p,tree=type==='tree'||type==='pine';
    const r=tree?h*.245:Math.hypot(w,d)*.56;
    if(!clear(p,tree?h*.72:r)||(!tree && !connected(p)))return false;
    if(!primary && (lots.some(a=>(a.x-x)**2+(a.z-z)**2<(a.r+r)**2) ||
         plan.paths.some(([,line,breadth])=>waterLineDistance(line,x,z)<breadth*.55+r)))return false;
    if(!tree){
      const corners=[height(x-r,z),height(x+r,z),height(x,z-r),height(x,z+r)];
      if(Math.min(...corners)<.02 || (!primary && Math.max(...corners)-Math.min(...corners)>3.3))return false;
    }
    plan.pieces.push([type,x,z,w,d,h,wrap(turn)]);
    lots.push({x,z,r});
    return true;
  };
  if(fort){
    // Vary the enclosing curtain with the available dry footprint. The
    // approach crosses a real gap between two flanking towers.
    const half=8.8+roll()*3.2;
    const court=[[-2.4,-8],[-half,-7],[-half-1,4],[-half*.43,10],[half*.87,8],[half,-5],[2.4,-8]];
    const walls:Point[]=[];
    for(let j=0;j<court.length;j++){
      const [u,v]=court[j];
      const p=local(u,v);
      if(j){
        const [sx,sz]=court[j-1];
        const n=Math.ceil(Math.hypot(u-sx,v-sz));
        for(let k=1;k<n;k++)walls.push(local(sx+(u-sx)*k/n,sz+(v-sz)*k/n));
      }
      walls.push(p);
      if(j===1||j===3||j===4||j===5)place('tower',p,4,4,7+roll()*4,degree,true);
    }
    lane(walls,1.05,'wall');
    place('keep',local(0,2.6),9,6,9+roll()*4,degree,true);
    lane(Array.from({length:34},(_,i)=>local(Math.max(i-12,0)*.26,-2-i)),2.2);
  }else if(mark!=='site'){
    // A shoreline frontage follows the local bank tangent. On open land,
    // vary the arc and spacing, with a second street in denser centres.
    const length=small?29:urban?43:36;
    const bend=coast?2:small?6:4;
    const arc=(u:number)=>bend*(Math.sin(u*.072+phase)-Math.sin(phase));
    const road=(offset:number)=>Array.from({length:2*length+1},(_,k)=>local(k-length,arc(k-length)+offset));
    lane(road(0),urban?3.2:2);
    if(urban)lane(road(14),2.4);
    const cross=(roll()-.5)*15;
    if(!small)lane(Array.from({length:42},(_,i)=>local(cross+i*.1,arc(cross)+i-17)),1.95);
    const rows=urban?[6.6,-5.4,20.4,-12.8]:small?[-7,7]:[6,-6,14];
    for(const row of rows){
      const spacing=small?10:urban?5.7:7.8;
      const span=length-(Math.abs(row)>10?9:4);
      for(let u=-span+roll()*spacing;u<span;u+=spacing){
        if(roll()<(small?.2:urban?.04:.15))continue;
        const v=arc(u)+row+(roll()-.5)*(small?4.8:1.7);
        const hall=Math.abs(u)<12 && row>0 && roll()>.48;
        const kind=hall?'hall':urban&&roll()>.66?'rowhouse':'house';
        const width=(hall?6.7:3.2)+roll()*1.6;
        const size=(small?3.1:urban?4.3:3.6)+roll()*(urban?3.3:1.45);
        const yaw=degree+Math.atan(arc(u+.5)-arc(u-.5))*180/Math.PI+(row>0?180:0);
        place(kind,local(u,v),width,3.25+roll(),hall?size+1.4:size,yaw+(roll()-.5)*(small?50:13));
      }
    }
  }
  // Some printed anchors have no evidence of a surface settlement. Keep
  // those as natural sites. Never place a hypothetical village on a ruin.
  if(mark==='site' && !wood){
    for(let i=0;i<18;i++){
      const u=(roll()-.5)*42;
      place('rock',local(u,Math.sin(.15*u+phase)*7+roll()*7),4+roll()*6,3+roll()*4,
        1.4+roll()*4,roll()*180);
    }
  }
  const groves=wood?29:wet?12:exposed?4:9;
  for(let g=0;g<groves;g++){
    const x=8+roll()*104,z=7+roll()*76;
    for(let i=0;i<(wood?24:9);i++){
      const a=roll()*tau,r=roll()*15;
      const size=wood?5+roll()*6:wet?1.7+roll()*2.7:3+roll()*3;
      const pt:Point=[x+r*Math.cos(a),z+r*Math.sin(a)];
      if(wood && Math.hypot(pt[0]-cx,pt[1]-cz)<13)continue;
      place(roll()<(wood?.48:.19)?'pine':'tree',pt,size*.6,size*.6,size,roll()*360);
    }
  }
  return plan;
}

export function buildSettlement(...args:Parameters<typeof sketchSettlement>){
  const plan=sketchSettlement(...args);
  const group=buildSite(plan,args[3],args[4]);
  group.name='Illustrated settlement';
  return group;
}
