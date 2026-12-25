import {fitFoundation,shade,type Masonry,type SiteArchitecture} from '../../assets/architecture/structure.ts';
import type {Point} from '../../engine/series/atlas-types.ts';
import type {SitePlan} from '../../engine/series/site-plan.ts';

const ivory='#f1e4bb',ashlar='#bfb89f',cedar='#764633',brass='#deb665',slate='#43676a';
const right=Math.PI/2;

// Broad, upswept gables. Set out each rafter in the end plane of the
// roof. The bargeboards project past both eaves and meet above the ridge.
function roof({add,stone}:Masonry,x:number,z:number,y:number,length:number,span:number,
    rise:number,yaw:number,colour:string){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const point=(u:number,v:number):Point=>[x+u*c+v*s,z-u*s+v*c];
  const half=length/2;
  const profile=[[0,rise],[.224*span,.326*rise],[.384*span,.08*rise],[.5*span,0]];
  add('joinery',x,y+rise+.02,z,length+.6,.16,.22,brass,yaw);
  for(const sign of [-1,1]){
    const [a,b]=point(half*sign,0);
    add('peak',a,y+rise+.37,b,.25,1.02,.25,brass);
    if(rise>3){
      // A sunburst at both ends, framed by the returning eave.
      const [east,south]=point((half-.54)*sign,0);
      add('round',east,y+rise*.32,south,1.84,.13,1.84,brass,yaw,right);
      add('round',east,y+rise*.32,south,1.64,.16,1.64,'#254849',yaw,right);
      for(let i=0;i<6;i++){
        add('joinery',east,y+rise*.32,south,1.58,.072,.24,brass,yaw-right,i*Math.PI/6);
      }
      add('joinery',east,y+.12,south,.27,.24,span*.85,cedar,yaw);
    }
    for(let i=1;i<profile.length;i++){
      const [v0,h0]=profile[i-1],[v1,h1]=profile[i];
      const v=sign*(v0+v1)/2,h=y+(h0+h1)/2;
      const run=v1-v0,drop=h0-h1,angle=-sign*Math.atan2(drop,run),width=Math.hypot(run,drop);
      const [u,w]=point(0,v);
      add('shingle',u,h,w,width+.09,.18,length,shade(colour,1.05-i*.043),yaw-right,angle);
      for(const end of [-1,1]){
        const [a,b]=point(end*half,v);
        add('joinery',a,h,b,width+.1,.26,.19,brass,yaw-right,angle);
        // A continuous tympanum set back into the shadow of each verge.
        const face=(v:number,h:number):[number,number,number]=>{
          const [east,south]=point(end*(half-.59),sign*v);
          return [east,y+h,south];
        };
        stone.panel(0xb87d51,face(v0,-.09),face(v1,-.09),face(v1,h1),face(v0,h0));
      }
    }
  }
}

// A gallery may stand on the ground, or span a drop down to the river.
// Take each foot down separately so there is daylight under the deck.
function arcade({add,height}:Masonry,x:number,z:number,y:number,n:number,bay:number,yaw:number){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const point=(u:number,v:number):Point=>[x+u*c+v*s,z-u*s+v*c];
  const length=bay*n;
  add('block',x,y-.17,z,length+.32,.34,2.57,ivory,yaw);
  for(const side of [-1,1]){
    for(let i=0;i<=n;i++){
      const a=i*bay-length/2;
      const [u,v]=point(a,side*1.03);
      const bottom=Math.min(y-1,height(u,v)-.67);
      add('round',u,(bottom+y)/2,v,.48,y-bottom,.48,ashlar);
      add('round',u,y+1.27,v,.19,2.68,.19,ivory);
      for(const h of [.14,2.49])add('round',u,y+h,v,.34,.31,.34,brass);
      if(i===n)continue;
      const [bx,bz]=point(a+bay/2,side*1.03);
      add('vault',bx,y+2.49,bz,bay,1.31,.26,cedar,yaw);
      add('joinery',bx,y+3.15,bz,bay,.13,.36,brass,yaw);
      if(y-height(bx,bz)>1.8)add('vault',bx,y-.85,bz,bay,1.44,.46,ashlar,yaw);
    }
  }
}

function lantern({add,height}:Masonry,x:number,z:number,y:number,r:number){
  const foot=height(x,z)-.98;
  add('round',x,(y+foot)/2,z,1.72*r,y-foot,1.72*r,ashlar);
  for(const h of [0,2.54]){
    add('round',x,y+h,z,2.27*r,.36,2.27*r,ivory);
    add('round',x,y+h+.13,z,2.35*r,.1,2.35*r,brass);
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    add('round',x+.9*r*Math.cos(a),y+1.26,z+.9*r*Math.sin(a),.21,2.5,.21,cedar);
  }
  add('peak',x,y+3.97,z,2.98*r,2.87,2.98*r,slate);
  add('peak',x,y+5.79,z,1.72*r,4.63,1.72*r,'#537d79');
  add('peak',x,y+8,z,.22,2.57,.22,brass);
}

function hall(kit:Masonry,x:number,z:number,length:number,span:number,h:number,yaw:number,colour:string){
  const {add,height,dry}=kit;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const point=(u:number,v:number):Point=>[x+u*c+v*s,z-u*s+v*c];
  const a=length/2,b=span/2;
  const bed=fitFoundation([point(-a,-b),point(a,-b),point(a,b),point(-a,b)],height,dry,'building');
  if(!bed)return;
  const y=bed.floor+.31,foot=Math.min(...bed.spans.map(p=>p.bottom))-.64;
  add('block',x,(foot+y)/2,z,length,y-foot,span,ashlar,yaw);
  add('block',x,y+h/2,z,length,h,span,ivory,yaw);
  for(const top of [y,y+h-.22])add('block',x,top,z,length+.44,.33,span+.44,'#d3bb87',yaw);
  for(const side of [-1,1]){
    for(const end of [false,true]){
      const half=end?b:a,n=end?3:Math.round(length/2);
      for(let i=0;i<n;i++){
        const t=half*((2*i+1)/n-1);
        const [u,v]=end?point(side*(a+.034),t):point(t,side*(b+.034));
        const turn=end?yaw+right:yaw;
        add('joinery',u,y+.5*h,v,.94,h*.63,.14,cedar,turn);
        add('joinery',u,y+.5*h,v,.69,h*.58,.165,'#304344',turn);
        add('joinery',u,y+.5*h,v,.075,h*.58,.19,brass,turn);
        add('vault',u,y+.76*h,v,1.09,.81,.27,ivory,turn);
      }
    }
  }
  roof(kit,x,z,y+h,length+1.18,span+1.87,.79*span,yaw,colour);
  return y;
}

function garden(kit:Masonry,pieces:SitePlan['pieces']){
  // The original crop planes occupied both the stair and the walk.
  // Border the walk with planted ribbons, leaving its centre open.
  const {add,height}=kit;
  for(const [x,z,w,h] of [[72,43.5,3,1.2],[77,45,6,1.15],[82,39,4,.86],[85,43,2,.8],[74,39,3,.8]]){
    for(let i=0;i<26;i++){
      const u=x+.5*w*Math.cos(i*2.4)*Math.sqrt(i/26),v=z+.82*Math.sin(i*2.4);
      const y=height(u,v);
      add('crown',u,y+h*.3,v,1.23,h,1.15,shade('#709041',.55+i/38),i);
      add('crown',u,y+h*.71,v,.45,.37,.54,i%3?'#e3bf69':'#f3d2be',i);
    }
  }
  for(const [x,z,h] of [[46,41,6],[50,46,4],[43,35,7],[68,31,7],[71,30,6],[79,34,4],
      [87,42,5],[89,40,7],[70,46,3],[80,45,3.6],[48,29,5],[53,28,5],[64,24,5]]){
    pieces.push(['tree',x,z,h*.6,h*.6,h]);
  }
}

export const rivendell:SiteArchitecture={
  build(plan,kit){
    // I.12 releases a ravine only. Every additional silhouette belongs
    // to the later house and garden, including their planting.
    const main=plan.pieces.find(([kind])=>kind==='hall');
    if(!main)return plan;
    const [,x,z]=main;
    const floor=hall(kit,x,z,11,5.7,5.08,right,'#427473');
    if(floor===undefined)return plan;
    const {add,height}=kit;
    const pieces=plan.pieces.filter(([k])=>!['hall','house','field'].includes(k));
    for(const [,u,v,,,,,tone] of plan.pieces.filter(([k])=>k==='house')){
      if(v<30){
        const high=hall(kit,u,v-1,8.8,5.5,3.89,0,tone??slate);
        if(high!==undefined)lantern(kit,u-2.5,v+1.45,high+5.3,1.29);
      }else if(v<42){
        hall(kit,u,v,6.4,5.4,4.05,0,tone??slate);
        arcade(kit,56,36,floor,2,1.88,0);
        roof(kit,56,36,floor+3.17,4.55,3.59,1.88,0,slate);
      }else{
        const y=height(u,v)+1.28;
        arcade(kit,u,v,y,3,2.21,0);
        roof(kit,u,v,y+3.16,8,3.77,2.45,0,tone??slate);
      }
    }
    // The east porch opens onto the stair at the head of the garden.
    arcade(kit,65,38,floor,5,2.1,right);
    roof(kit,65,38,floor+3.16,11.85,3.92,1.87,right,'#55847d');
    arcade(kit,61,44.69,floor,3,1.97,0);
    roof(kit,61,44.69,floor+3.16,7.42,3.57,2.04,0,slate);
    lantern(kit,60.65,33.13,floor+8.49,1.6);
    // A flight back to the road and a second flight from the porch.
    for(const [start,end,v] of [[58.15,54,42],[66.2,71,40]]){
      const low=height(end,v)+.12;
      const n=14,step=(end-start)/n;
      for(let i=0;i<n;i++){
        const u=start+(i+.5)*step,top=floor+(low-floor)*i/n;
        const bottom=Math.min(top-.4,height(u,v)-.39);
        add('block',u,(bottom+top)/2,v,Math.abs(step)+.02,top-bottom,1.58,ivory);
      }
    }
    // Deep risers on the old garden steps prevent daylight between
    // treads on the steep section. Keep the exact bends of the plan.
    for(const [kind,line,width,,tone] of plan.paths){
      if(kind!=='steps')continue;
      for(let i=1;i<line.length;i++){
        const [u,v]=line[i-1],[a,b]=line[i],dx=a-u,dz=b-v;
        const run=Math.hypot(dx,dz),n=Math.ceil(run/.36);
        for(let j=0;j<n;j++){
          const t=(j+.5)/n,x=u+t*dx,z=v+t*dz;
          add('block',x,height(x,z)-.92,z,run/n+.02,2.24,width,tone??ashlar,-Math.atan2(dz,dx));
        }
      }
    }
    garden(kit,pieces);
    return {...plan,pieces,paths:plan.paths.filter(([k])=>k!=='steps')};
  }
};
