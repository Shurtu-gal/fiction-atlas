import {portal,shade,type Masonry,type SiteArchitecture} from '../../assets/architecture/structure.ts';
import {turret} from '../../assets/architecture/turret.ts';
import type {SitePlan} from '../../engine/series/site-plan.ts';
import type {Point} from '../../engine/series/atlas-types.ts';
import type {Vertex} from '../../assets/architecture/facades.ts';
import {waterLineDistance} from '../../engine/terrain/water.ts';
import {signedDistance} from '../../engine/terrain/geometry.ts';

const ivory='#f5f0df',alabaster='#e4ded1',shadow='#46454b',lead='#59697a';
const pi=Math.PI;

// The skyline, retaining walls and occupied land follow the released V.1
// sheet. Window spacing, buttresses and the smaller roofs are illustrative.
function crown(kit:Masonry,x:number,z:number,h:number){
  const {add,height}=kit;
  const y=height(x,z),body=h*1.08;
  const band=(base:number,w:number,rise:number,tint=ivory)=>
    add('block',x,y+base+rise/2,z,w,rise,w,tint);
  band(-.95,4.5,3.1,alabaster);
  band(1.5,3.58,body-1.5);
  for(const k of [2.1,body*.55,body-.9,body])band(k,k===body?4.3:3.97,.28,alabaster);
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const u=x+side*1.68,v=z+end*1.68;
      add('block',u,y+body*.48,v,.64,body+.7,.64,alabaster);
      add('round',u,y+body+.57,v,.72,1.62,.72,ivory);
      add('peak',u,y+body+2.19,v,.91,1.97,.91,ivory);
    }
    for(const off of [-.67,0,.67]){
      for(const top of [body*.42,body*.81]){
        add('block',x+off,y+top,z+side*1.79,.31,2.28,.09,shadow);
        add('block',x+side*1.79,y+top,z+off,.09,2.28,.31,shadow);
      }
    }
  }
  for(let i=0;i<8;i++){
    const a=i*pi/4;
    add('round',x+1.25*Math.sin(a),y+body+1.53,z+1.25*Math.cos(a),.32,2.94,.32,ivory);
  }
  add('round',x,y+body+3.04,z,3.5,.4,3.5,ivory);
  add('dome',x,y+body+3.19,z,3.26,2.85,3.26,ivory);
  add('peak',x,y+body+5.17,z,.82,2.66,.82,'#d9bc7b');
  add('round',x,y+body+6.51,z,.094,1.45,.094,ivory);
}

// A continuous tapering lookout sits above four cross passages. Carve
// their voids out of the masonry rather than burying paths in a heightfield.
function spur(kit:Masonry){
  const {add,height,stone}=kit;
  const top=height(52,45)+.7;
  const slots=[[56.45,59.08],[59.08,62.1],[62.1,66.3],[66.3,71.6],[71.6,76.2]];
  for(const [i,[west,east]] of slots.entries()){
    const x=(west+east)/2,w=east-west,d=4.18-.68*i;
    const arch=i===0 ? top-.65 : portal(kit,x,45,0,w,d+.72,1.68,1.46,'#cfc3ad');
    if(top>arch)add('block',x,(top+arch)/2,45,w+.012,top-arch,d,'#a59c8d');
    for(const side of [-1,1]){
      // Slanted strata break across the beds above each arch. Project the
      // base further out than the parapet and keep the mouths unobstructed.
      if(i>0){
        const face=(j:number,k:number):Vertex=>{
          const t=k/4,u=j/7;
          const noise=Math.sin(2.37*j+5.3*i+side*.63+k*.94);
          const dx=Math.sin(u*pi)*(.23*noise+.92*(1-t));
          const dy=Math.sin(t*pi)*(.52*noise+.18*Math.sin(j));
          const lip=(.14+.83*(.5+.5*noise)+1.22*(1-t))*Math.sin(u*pi);
          return [west+w*u+dx,arch-.08+t*(top-arch+.08)+dy,45+side*(d*.5+.018+lip)];
        };
        for(let j=0;j<7;j++)for(let k=0;k<4;k++){
          const a=face(j,k),b=face(j+1,k),c=face(j+1,k+1),e=face(j,k+1);
          const pigment=[0xb0a491,0xa59c91,0xb6af9d,0xa99f93][(3*i+j*7+Math.floor(k/3))%4];
          stone.panel(pigment,a,b,e);stone.panel(k<2?0xa49687:pigment,b,c,e);
          if(k===3)stone.panel(0xada591,e,c,[c[0],top,45],[e[0],top,45]);
          if(k===0)stone.panel(0x776e64,a,b,[b[0],arch,45],[a[0],arch,45]);
        }
      }
      const low=height(east,45+d*.48*side)-1;
      add('block',east-.12,(top+low)/2,45+side*(d*.5-.05),.54,top-low,.7,'#b4aa93',0,.016);
      add('block',x,top+.53,45+side*(d*.5-.11),w+.14,.98,.32,alabaster);
      add('block',x,top+1.07,45+side*(d*.5-.11),w+.18,.15,.42,ivory);
    }
    add('block',x,top+.03,45,w+.035,.36,d+.57,ivory);
  }
  const y=height(76.4,45);
  for(const side of [-1,1]){
    const toe:Vertex=[78.1,y-.65,45],nose:Vertex=[77.47,top,45];
    const left:Vertex=[75.92,y-.65,45+side*2.12],right:Vertex=[76.05,top,45+side*.95];
    const seam:Vertex=[77.24,y+(top-y)*.46,45+side*1.29];
    stone.panel(0x948977,left,toe,seam);stone.panel(0xb2a795,toe,nose,seam);
    stone.panel(0xc8bda6,seam,nose,right);stone.panel(0xaa9d86,left,seam,right);
    stone.panel(0x968d80,left,right,[75.92,y-.65,45]);
    stone.panel(0xe1d8c3,nose,right,[76.05,top,45]);
    add('block',76.7,top+.58,45+side*.43,1.92,1.16,.37,ivory,side*.58);
  }
  // The short paved cut between the two road endpoints in each tunnel.
  return [[74.3,42.5,74.5,47.5],[69,42.3,69,47.5],[64,42.7,64.3,47.1],[60.3,43,60.7,47.6]]
    .map(([x,z,u,v]):SitePlan['paths'][number]=>['road',[[x,z],[u,v]],1.45,0,'#cfc6b1']);
}

// Orient each roof to its curtain. Reject the narrow parts of the ring,
// the road to each gate, the tomb shoulder and the rock dividing the wards.
function wards(kit:Masonry,plan:SitePlan){
  const {add,height}=kit;
  const roads=plan.paths.filter(([k])=>k==='road'||k==='steps');
  const streets=plan.paths.filter(([k])=>k==='wall').slice(0,6);
  let seed=917;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const lots:Point[]=[];
  for(const [i,[,path,breadth]] of streets.entries()){
    const ring=plan.terraces![i][0];
    for(let edge=1;edge<path.length;edge++){
      const [ax,az]=path[edge-1],[bx,bz]=path[edge];
      const angle=Math.atan2(bz-az,bx-ax),c=Math.cos(angle),s=Math.sin(angle);
      const length=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.floor(length/2.3));
      const sign=Math.sign((45-az)*c-(51-ax)*s);
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,offset=sign*(breadth/2+1.35);
        const x=ax+t*(bx-ax)-s*offset,z=az+t*(bz-az)+c*offset;
        if(x<37||Math.abs(z-45)<3.65||signedDistance(ring,x,z)>-.77||
          lots.some(([u,v])=>(u-x)**2+(v-z)**2<3.85)||
          roads.some(([,line,w])=>waterLineDistance(line,x,z)<.88+w*.5))continue;
        const w=Math.min(3.15,length/n*.89),d=1.38+.53*roll();
        const y=height(x,z),h=1.84+roll()*1.79,roof=.55+roll()*.84;
        const tint=shade(lead,.78+roll()*.69);
        const low=Math.min(y,height(x+s*d*.5,z-c*d*.5),height(x-s*d*.5,z+c*d*.5))-.3;
        add('block',x,(y+h+low)/2,z,w,y+h-low,d,shade(alabaster,.79+roll()*.38),-angle);
        if(roll()<.18)add('dome',x,y+h,z,w*.97,roof*1.92,d*1.04,shade('#8f8374',.88+roll()*.64));
        else add('hip',x,y+h+roof/2,z,w+.22,roof,d+.22,tint,-angle);
        if(w>2.4)add('block',x+w*c*.31,y+h+roof*.45,z+w*s*.31,.35,roof*1.64,.38,ivory,-angle);
        for(const u of [-.26,.26]){
          const v=-sign*d*.504;
          add('block',x+c*w*u-s*v,y+h*.67,z+s*w*u+c*v,.31,.62,.085,shadow,-angle);
        }
        lots.push([x,z]);
      }
    }
  }
}

export const minasTirith:SiteArchitecture={
  grade(plan){
    // Leave the six rims, field grades and river surveyed. Recede the
    // two foothills along the burial road so the rear walls have a saddle
    // to meet, then replace the three proxy mounds with a pierced spur.
    const hills=plan.hills?.filter(([x,z])=>!(z===45&&x>=59&&x<=72))
      .map((hill):NonNullable<SitePlan['hills']>[number]=>{
        if(hill[0]===11)return [9,44,30,29,29,9];
        if(hill[0]===18)return [15,33,20,16,12,-19];
        return hill;
      });
    return {...plan,hills};
  },
  build(plan,kit){
    const {height,add}=kit;
    const pieces:SitePlan['pieces']=[];
    for(const p of plan.pieces){
      const [kind,x,z,w,,h]=p;
      if(kind==='spire')crown(kit,x,z,h);
      else if(kind==='tower')turret(kit,x,z,w,h+.86,x>80?'#737375':ivory,undefined);
      else if(kind!=='rowhouse'&&kind!=='rock')pieces.push(p);
    }
    const tunnels=spur(kit);
    wards(kit,plan);
    // A slender colonnade borders the court. The arches open onto the
    // walk and throw real shadows across the upper level.
    for(const side of [-1,1]){
      const z=45+side*1.65;
      const f=height(51.5,z);
      for(let j=0;j<5;j++){
        const x=49.37+j*.99;
        add('vault',x,f+1.44,z,1,.65,.43,ivory);
        add('round',x-.48,f+.27,z,.22,1.87,.24,alabaster);
      }
      add('round',53.82,f+.27,z,.22,1.87,.24,alabaster);
      add('block',51.33,f+1.82,z,5.19,.16,.68,ivory);
    }
    const walls=plan.paths.filter(([k])=>k==='wall');
    for(const [i,[,line,,h]] of walls.slice(0,7).entries()){
      const a=line[0],b=line.at(-1)!;
      const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
      const yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]);
      const tint=i===0?'#777471':ivory;
      const f=portal(kit,x,z,yaw,Math.hypot(a[0]-b[0],a[1]-b[1])+.32,i?1.18:2.5,i?1.83:2.48,i?1.15:1.73,tint);
      add('block',x,f+.17,z,i?3.8:5.1,.38,i?1.44:2.8,tint,yaw);
      for(const [j,[u,v]] of line.entries()){
        if(i>0&&Math.abs(v-45)<2.2)continue;
        if(u<35||i===0&&(u>81||v===45))continue;
        const gate=j===0||j===line.length-1;
        if(i>0&&!gate&&(j+i)%3!==0)continue;
        turret(kit,u,v,i?(gate?1.62:1.28):2.05,h+(gate?1.38:.34),tint,gate?lead:undefined,.65);
      }
    }
    // Mark the fountain inside the seventh gate.
    const f=height(52,45);
    add('round',52,f+.59,45,.24,1.1,.24,ivory);
    add('dome',52,f+1.05,45,1.18,.42,1.18,ivory);
    // Return the sixth curtain into the west abutment. The original
    // corner occupied the opening at the centre of the upper cross street.
    const paths:SitePlan['paths']=[];
    for(const run of plan.paths){
      if(run===walls[7])continue;
      if(run===walls[5]){
        paths.push(['wall',run[1].map(([x,z])=>[z===45?59:x,z]),run[2],run[3]]);
        continue;
      }
      // Terminate the lower curtains at the flanks of the burial road.
      // Carrying them right over the saddle cuts through the two tombs.
      const ring=walls.indexOf(run);
      if(ring>=0&&ring<4){
        const [,line,w,h,dye]=run;
        const [x,z]=[[30.1,41.3],[31.9,41.4],[35.4,42.3],[37.2,42.6]][ring];
        const cut=line.findIndex(([u,v])=>u<40&&v>=41&&v<49);
        if(cut<1)throw new Error('Missing western wall return');
        const entry=line[cut-1][1]<45?z:90-z;
        paths.push(['wall',[...line.slice(0,cut),[x,entry]],w,h,dye],
          ['wall',[[x,90-entry],...line.slice(cut+1)],w,h,dye]);
        continue;
      }
      paths.push(run);
    }
    return {...plan,pieces,groups:plan.groups?.filter(([k])=>k==='tree'||k==='pine'),
      paths:[...paths,...tunnels]};
  },
};
