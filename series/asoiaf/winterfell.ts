import { fitFoundation,portal,shade,type Masonry,type SiteArchitecture } from '../../assets/architecture/structure.ts';
import { turret } from '../../assets/architecture/turret.ts';
import type { SitePlan } from '../../engine/series/site-plan.ts';
import type { Point } from '../../engine/series/atlas-types.ts';

type Piece=SitePlan['pieces'][number];
const stone='#a19e90',slate='#536270',oak='#634b3d',iron='#26262a';

// The gate axes, gallery, broken tower and pool follow SITE-PLANS.md.
// Spire profiles, projecting wings and the service courts are illustrative.
function greatKeep(kit:Masonry,[,x,z,w,d,h,turn=0]:Piece){
  const {height,dry,add}=kit;
  const yaw=-turn*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  const at=(u:number,v:number):Point=>[x+u*c+v*s,z-u*s+v*c];
  const base=fitFoundation([at(-w/2,-d/2),at(w/2,-d/2),at(w/2,d/2),at(-w/2,d/2)],height,dry,'building');
  if(!base)return;
  const f=base.floor,low=Math.min(...base.spans.map(span=>span.bottom))-.4;
  add('block',x,(low+f+h)*.5,z,w,h+f-low,d,stone,yaw);
  add('block',x,f+1,z,w+.48,2.2,d+.48,shade(stone,.73),yaw);
  for(const y of [.46,.85,1]){
    add('block',x,f+y*h,z,w+.54,.36,d+.54,shade(stone,1.23),yaw);
  }
  add('hip',x,f+h+2.6,z,w+1,5,d+1.2,slate,yaw);
  add('block',x,f+h+5.1,z,w*.25,.24,d*.25,shade(slate,.72),yaw);
  for(const a of [-1,1]){
    const [east,south]=at(3.7*a,-1.2);
    add('block',east,f+h+3,south,.92,6,1.1,stone,yaw);
    add('block',east,f+h+6,south,1.12,.46,1.25,shade(stone,.78),yaw);
    for(const b of [-1,1]){
      const [tx,tz]=at(a*w*.45,b*d*.45);
      turret(kit,tx,tz,b<0?4.1:3.15,h+(a===-1&&b===-1?6:b===-1?2.5:1),stone,slate,b<0?1.27:.91);
    }
    for(let i=-2;i<=2;i++){
      const [u,v]=at(i*1.92,d*.501*a);
      for(const y of [3.6,7.25,10.4]){
        add('block',u,f+y,v,.58,1.42,.14,iron,yaw);
        add('block',u,f+y-.76,v,.84,.18,.35,shade(stone,1.32),yaw);
      }
    }
  }
  const [u,v]=at(0,d/2+1.1);
  const spring=portal(kit,u,v,yaw,3.8,2.5,2.62,1.45,stone);
  add('block',u,spring+.24,v,4.3,.5,3.2,stone,yaw);
  add('hip',u,spring+1.39,v,4.6,1.81,3.5,slate,yaw);
  const [gx,gz]=at(0,d*.51);
  add('joinery',gx,f+1.6,gz,2.24,3.4,.24,oak,yaw);
}

function heartTree({add,height}:Masonry,[,x,z,w,,h]:Piece){
  const y=height(x,z),bone='#d3c7b6';
  add('round',x,y+h*.205,z,1.16,h*.49,1.24,bone);
  for(let j=0;j<9;j++){
    const a=j*2.4,r=w*(.24+.15*Math.sin(j*3.8)**2),k=h*(.54+.28*(j%4)/3);
    const dx=Math.cos(a),dz=Math.sin(a),rise=k-h*.29;
    add('round',x+dx*r/2,y+k-rise*.5,z+dz*r/2,.46,Math.hypot(r,rise)+.2,.42,bone,-a,-Math.atan2(r,rise));
    for(let i=0;i<22;i++){
      const b=i*2.4+j,arm=Math.sqrt(i)*.51,scale=1.18+.49*Math.sin(b);
      add('crown',x+r*dx+arm*Math.cos(b),y+k+1.25-arm*.56,z+r*dz+arm*Math.sin(b),
        scale*1.45,scale,scale*1.35,shade(i%3?'#992b32':'#c74a31',.62+(i%5)*.21),b);
    }
  }
}

export const winterfell:SiteArchitecture={
  build(plan,kit){
    const {add,height}=kit;
    const pieces:Piece[]=[];
    for(const piece of plan.pieces){
      const [kind,x,z,w,,h]=piece;
      if(kind==='keep')greatKeep(kit,piece);
      else if(kind==='tree'&&piece[7])heartTree(kit,piece);
      else if(kind==='tower'){
        const gate=z>=60&&x>=70&&x<90, bell=x===72&&z===26;
        const cone=gate&&z>65||bell||[19,89,36].includes(x);
        turret(kit,x,z,w*.91,h+(bell?4:gate?1.1:.4),shade(stone,.91+(x%4)*.041),
          cone?shade(slate,.88+(z%3)*.12):undefined,bell?1.42:gate?.84:.73+(x%5)*.12);
      }else if(kind==='ruin'){
        const y=height(x,z);
        add('round',x,y+h*.21,z,w,h*.5,w,shade(stone,.72));
        for(let i=0;i<18;i++){
          const a=i*Math.PI/9,r=w*.418,t=h*(.63+.22*Math.sin(a)+.115*Math.cos(5*a));
          add('block',x+r*Math.sin(a),y+t*.5,z+r*Math.cos(a),1.32,t,1.29,shade(stone,.68+.06*(i%4)),a);
        }
      }else if(kind==='hall'){
        const [,u,v,width,depth,rise,angle=0]=piece;
        const yaw=-angle*Math.PI/180,cos=Math.cos(yaw),sin=Math.sin(yaw);
        const f=height(u,v);
        pieces.push([kind,u,v,width,depth,rise,angle,width>10?'#754935':'#79634e']);
        if(width>10){
          // A high smoke louvre, twin hearths and carved end posts mark
          // the great hall across the lower yard.
          add('block',u,f+rise+.42,v,width*.42,1.36,1.48,oak,yaw);
          add('gable',u,f+rise+1.44,v,width*.48,1.16,2.47,slate,yaw);
          for(const side of [-1,1]){
            const a=u+side*cos*width*.38,b=v-side*sin*width*.38;
            add('block',a,f+rise,b,1.05,4.7,1.33,stone,yaw);
            add('block',a,f+rise+2.33,b,1.34,.39,1.62,stone,yaw);
          }
        }
      }else pieces.push(piece);
    }
    // Two recessed guard chambers over a real passage. The later inn,
    // cottages and fields stay exclusively in the Chapter 24 recipe.
    for(const [x,z,yaw,width,depth] of [[76.5,69.6,.08,8,4.8],[75,61.5,.1,6.3,4]]){
      const f=portal(kit,x,z,yaw,width,depth,3.3,2.4,stone);
      add('block',x,f+1.1,z,width,2.22,depth,shade(stone,.85),yaw);
      add('block',x,f-.1,z,width,.25,depth+.46,shade(stone,1.22),yaw);
      add('gable',x,f+3.2,z,width+.6,2.12,depth+.9,slate,yaw);
      for(const side of [-1,1]){
        add('joinery',x+side*depth*.51*Math.sin(yaw),f+2.16,z+side*depth*.51*Math.cos(yaw),width,.34,.36,oak,yaw);
      }
      for(const k of [-1,0,1])for(const s of [-1,1]){
        const v=s*depth*.51,u=k*1.54;
        add('block',x+u*Math.cos(yaw)+v*Math.sin(yaw),f+1.08,z+v*Math.cos(yaw)-u*Math.sin(yaw),.48,1.18,.2,iron,yaw);
      }
    }
    // Service ranges follow the inner curtain, leaving both gate axes clear.
    pieces.push(['hall',46,28,6.3,4.1,4.1,-15],['house',55,46,4,3,3.6,-2],
      ['hall',82,51,6.9,3.4,4.4,-67],['house',50,54,3.4,3.3,3.8],
      ['hall',35.4,29.5,7,3.6,4.7,-42],['house',64,59,4,3.1,3.6,-4]);
    for(const [x,z] of [[31.8,42],[32.7,49],[46,38],[41,48],[49,46],[36,39],[50,39],[37,47],
        [36,44],[39,46],[43,46],[47,49],[33,38],[47,36],[50,43],[40,36],[43,37]]){
      pieces.push(['pine',x,z,3.4,3.4,6.8+2*Math.cos(x)]);
    }
    const groups=plan.groups?.map((g):NonNullable<SitePlan['groups']>[number]=>
      g[0]==='tree'?[g[0],g[1],g[2],g[3]]:g);
    return {...plan,pieces,groups};
  },
};
