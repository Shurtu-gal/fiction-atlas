import {portal,shade,type Masonry,type SiteArchitecture} from '../../assets/architecture/structure.ts';
import type {Point} from '../../engine/series/atlas-types.ts';
import type {Vertex} from '../../assets/architecture/facades.ts';

// Garden courts are built on a succession of retaining walls. Give each
// terrace a level walk and turn the gates so there is no straight ascent.
const tau=Math.PI*2;
const marble='#ffebc8',brass='#db9f3a',shadeStone='#b9a382',glass='#2b3d3c';
export interface Enclosure {
  x:number;z:number;rx:number;rz:number;y:number;gate:number;wall:string;
}
export function point(r:Enclosure,a:number,inset=0):Point{
  return [r.x+(r.rx-inset)*Math.sin(a),r.z+(r.rz-inset)*Math.cos(a)];
}
export function along(kit:Masonry,a:Point,b:Point,y:number,h:number,d:number,ink:string,shape:'block'|'joinery'='block'){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  kit.add(shape,(a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(dx,dz)+.056,h,d,ink,Math.atan2(-dz,dx));
}

export function terrace(kit:Masonry,r:Enclosure,lower:number,wallH:number,lawn:number,planted=true){
  const {add,ground,stone}=kit,y=r.y,top=y+wallH,angle=tau/64;
  const apex:Vertex=[r.x,y,r.z];
  const door=2*r.rx*Math.sin(angle);
  for(let i=-32;i<32;i++){
    const a=i*angle+r.gate,p=point(r,a),q=point(r,a+angle);
    const low=Math.min(kit.height(...p),kit.height(...q));
    const base=Math.min(lower,low)-.25;
    const l:Vertex=[p[0],y,p[1]],m:Vertex=[q[0],y,q[1]];
    ground.panel(lawn,apex,l,m);
    const foundation=Math.max(base,y-1.2);
    stone.shadedPanel(0x927e60,0xe1caa2,[p[0],foundation,p[1]],[q[0],foundation,q[1]],m,l);
    if(base<foundation){
      // Grassy glacis extending down to the existing riverbank.
      const toe=(t:number):Vertex=>{
        const q=point(r,t),slope=Math.min(4.8,Math.max(.3,kit.dry(...q)*.76),Math.max(.1,y-kit.height(...q)));
        const [u,v]=point(r,t,-slope);
        return [u,Math.min(y-1.21,kit.height(u,v))-.26,v];
      };
      const a1:Vertex=[p[0],foundation,p[1]],a2:Vertex=[q[0],foundation,q[1]];
      if(!planted||kit.dry(...p)<4.8)
        stone.shadedPanel(0x806046,0xc79e6d,toe(a),toe(a+angle),a2,a1);
      else ground.shadedPanel(0x526230,0x8c9a49,toe(a),toe(a+angle),a2,a1);
      stone.shadedPanel(0x6e6049,0x907b54,[p[0],base,p[1]],[q[0],base,q[1]],a2,a1);
    }
    if(i===-1||i===0)continue;
    along(kit,p,q,y+wallH*.47,wallH+.13,.55,r.wall);
    along(kit,p,q,top-.25,.16,.65,shadeStone);
    along(kit,p,q,top,.18,.74,marble);
    const steps=Math.max(1,Math.round(Math.hypot(p[0]-q[0],p[1]-q[1])/.72));
    for(let j=0;j<steps;j++){
      along(kit,point(r,a+angle*j/steps),point(r,a+angle*(j+.44)/steps),top+.19,.32,.32,r.wall);
    }
  }
  const [x,z]=point(r,r.gate);
  const yaw=Math.atan2(r.rz*Math.sin(r.gate),r.rx*Math.cos(r.gate));
  const span=portal({...kit,height:()=>y},x,z,yaw,door,.95,wallH*.52,wallH*.78,r.wall);
  add('block',x,span+.07,z,door+.2,.16,1.14,marble,yaw);
  const run=Math.max(2.4,(y-lower)*1.85),steps=Math.ceil(run/.32);
  for(let i=0;i<steps;i++){
    const a=i/steps,h=Math.max(.04,(1-a)*(y-lower)),dx=Math.sin(yaw)*(run*a+.25),dz=Math.cos(yaw)*(run*a+.25);
    add('block',x+dx,lower+h*.5,z+dz,door*.77,h+.045,.42,marble,yaw);
    for(const side of [-1,1])add('block',x+dx+side*door*.39*Math.cos(yaw),lower+(h+.37)/2,
      z+dz-side*door*.39*Math.sin(yaw),.18,h+.37,.42,shadeStone,yaw);
  }
}

export const highgarden:SiteArchitecture={
  finishes:{ground:'lawn'},
  build(plan,kit){
    const {add,height}=kit;
    const x=62,z=52;
    const ground=height(x,z+16);
    const y=Math.max(ground,height(x,z))+.61;
    const rings:Enclosure[]=[
      {x,z,rx:23,rz:16,y,gate:0,wall:'#efdbb5'},
      {x,z:z-.75,rx:17,rz:10.8,y:y+1.66,gate:-.39,wall:'#f7e2bc'},
      {x:x+.9,z:z-1.3,rx:10.7,rz:6.25,y:y+3.35,gate:.18,wall:'#ffedcd'},
    ];
    let seed=6077;
    const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    function cypress([u,v]:Point,floor:number,h:number){
      add('joinery',u,floor+h*.23,v,.14,h*.48,.14,'#5c4223');
      add('foliage',u,floor+h*.52,v,h*.29,h*.84,h*.28,'#25452c');
      add('foliage',u+.035,floor+h*.72,v,h*.205,h*.65,h*.22,'#466334');
    }
    function turret([u,v]:Point,floor:number,d:number,h:number,cap:'cupola'|'spire'|'parapet'){
      const top=floor+h;
      const base=Math.min(floor-.27,height(u,v)-.2);
      add('round',u,(top+base)/2,v,d,top-base,d,'#f4dfb9');
      add('round',u,floor+.22,v,d*1.1,.49,d*1.1,shadeStone);
      for(const [f,w] of [[.12,1.08],[.61,1.06],[.88,1.09],[.96,1.14]])add('round',u,floor+h*f,v,d*w,.13,d*w,marble);
      for(let i=0;i<8;i++){
        const a=tau*i/8,b=u+d*.493*Math.sin(a),c=v+d*.493*Math.cos(a);
        add('joinery',b,top-h*.27,c,d*.115,h*.18,.05,glass,a);
        if(cap==='parapet')add('block',b,top+.14,c,d*.21,.35,d*.17,marble,a);
      }
      if(cap==='parapet')return;
      const rise=cap==='cupola'?d*.61:d*1.6;
      if(cap==='cupola'){
        add('dome',u,top,v,d*1.02,rise*1.86,d*1.02,brass);
      }else{
        add('peak',u,top+rise*.5,v,d*1.22,rise,d*1.22,'#437468');
        add('peak',u,top+.18,v,d*1.41,.48,d*1.41,'#579079');
      }
      add('round',u,top+rise,v,.074,.97,.074,brass);
      add('crown',u,top+rise+.43,v,.31,.42,.31,'#ffcf55');
    }
    for(const [j,r] of rings.entries()){
      const h=2.23-.23*j;
      terrace(kit,r,j?rings[j-1].y:ground,h,j===2?0xf2dca6:j===1?0x9fb651:0xb6ad5c);
      // Stone promenades are concentric, the flowerbeds alternate with
      // little reflecting pools, niches and clipped pyramids of yew.
      for(let i=0;i<72;i++){
        const t=tau*i/72;
        along(kit,point(r,t,1.38),point(r,t+tau/72,1.38),r.y+.034,.058,j===2?.48:.76,'#d8ba84');
      }
      for(const s of [-1,1])turret(point(r,r.gate+s*.107),r.y-.25,1.88-j*.14,h+1.67,j?'spire':'parapet');
      for(let i=1;i<8;i++){
        const t=r.gate+i*tau/8;
        turret(point(r,t),r.y-.29,1.67-j*.14,h+1.25+roll()*.67,j===1?'cupola':j?'spire':'parapet');
      }
      if(j===2)continue;
      // Rose walks on the inner circuit, a clipped labyrinth on the outer.
      for(let sector=0;sector<16;sector++){
        const a=sector*tau/16,b=(sector+1)*tau/16;
        for(let lane=0;lane<(j?2:4);lane++){
          const inset=1.95+lane*.76;
          for(let k=0;k<6;k++){
            const t=a+(k+.3)*(b-a)/6,t2=t+(b-a)*.165;
            const face=Math.atan2(Math.sin(t),Math.cos(t));
            if(Math.abs(face-rings[j+1].gate)<.105||Math.abs(face-r.gate)<.117)continue;
            if(k===(sector+lane*3)%6)continue;
            const p=point(r,t,inset),q=point(r,t2,inset);
            along(kit,p,q,r.y+.31,.63,.42,j?'#3e6429':lane%2?'#365126':'#536c2c','joinery');
            if(k===1&&lane>0&&!j)along(kit,p,point(r,t,inset-.89),r.y+.31,.63,.34,'#49632c','joinery');
            if(j||roll()<.19)add('crown',p[0],r.y+.68,p[1],.64,.38,.63,roll()<.45?'#b62e37':roll()<.6?'#f4c951':'#ffe0c5');
          }
        }
        if(sector>0&&sector<15){
          const p=point(r,a,2.63);
          if(j&&sector%3===0)turret(p,r.y,1.85,2.6,'cupola');
          else cypress(p,r.y,2.8+roll()*2.42);
        }
      }
      for(let i=0;i<48;i++){
        const a=tau*(i+.5)/48;
        if(Math.abs(Math.atan2(Math.sin(a),Math.cos(a))-rings[j+1].gate)<.14)continue;
        const [u,v]=point(r,a,j?3.66:4.46);
        if(j===1&&[-1.83,-1.18,.89,2.76].some(v=>Math.abs(v-Math.atan2(Math.sin(a),Math.cos(a)))<.21))continue;
        const high=r.y+1.31+roll();
        add('joinery',u,(r.y+high)/2,v,.145,high-r.y,.145,'#654627');
        for(let k=0;k<4;k++)add('foliage',u+roll()-.5,high+roll()*.7,v+roll()-.5,
          1.24,1.08,1.32,shade(i%7===3?'#d78872':i%4===2?'#66822f':'#445c23',.83+roll()*.61));
      }
      for(const s of [-1,1]){
        for(let i=0;i<11;i++){
          const t=s*(.28+i*.183);
          const p=point(r,t,.61);
          if(Math.abs(t-r.gate)<.2||j===1&&[-1.83,-1.18,.89,2.76].some(v=>Math.abs(v-t)<.19))continue;
          cypress(p,r.y,1.87+roll()*2.8);
        }
      }
      if(j===1){
        for(const a of [-1.83,-1.18,.89,2.76]){
          const [u,v]=point(r,a,2.83);
          const yaw=Math.atan2(r.rz*Math.sin(a),r.rx*Math.cos(a));
          add('block',u,r.y+1.32,v,4.18,2.64,2.51,'#f1d49b',yaw);
          add('hip',u,r.y+3.33,v,4.71,1.58,2.79,'#a64727',yaw);
          for(let k=-1;k<=1;k++){
            const x=u+1.13*k*Math.cos(yaw)+1.25*Math.sin(yaw),z=v-1.13*k*Math.sin(yaw)+1.25*Math.cos(yaw);
            add('joinery',x,r.y+1.41,z,.66,1.31,.11,glass,yaw);
          }
        }
      }
    }
    // A long open loggia looks over the stair, with a taller crossing hall behind it.
    const court=rings[2],floor=court.y,axis=court.x;
    function hall(u:number,v:number,w:number,d:number,h:number){
      const eave=floor+h;
      add('block',u,floor+h*.5,v,w,h,d,'#efdaa9');
      add('block',u,eave-.15,v,w+.42,.3,d+.4,marble);
      add('hip',u,eave+.88,v,w+.62,1.8,d+.73,'#488070');
      add('joinery',u,eave+1.81,v,w*.32,.15,d*.32,brass);
      for(const s of [-1,1]){
        for(let i=0;i<Math.floor(w);i++){
          const cx=u-w*.5+w*(i+.5)/Math.floor(w);
          add('joinery',cx,eave-1.18,v+s*d*.5,.54,1.39,.068,glass);
          add('joinery',cx,eave-1.16,v+s*(d*.5+.036),.063,1.43,.087,brass);
          add('vault',cx,eave-.69,v+s*(d*.5+.048),.84,.63,.19,marble);
          add('block',cx,eave-1.92,v+s*(d*.5+.05),.61,.14,.23,marble);
        }
      }
    }
    hall(axis,court.z-1,9.5,4.94,5.7);
    for(let i=-3;i<=3;i++){
      const u=axis+i*1.25;
      add('block',u,floor+5.98,court.z+1.03,.84,1.14,.93,marble);
      add('peak',u,floor+7,court.z+1.03,1.37,1.29,1.3,'#589585');
      add('joinery',u,floor+6.03,court.z+1.51,.31,.57,.05,glass);
    }
    hall(axis-5.6,court.z,3.5,5.3,3.49);
    hall(axis+5.6,court.z,3.5,5.3,3.49);
    for(let i=-4;i<=4;i++){
      const u=axis+i*1.09,v=court.z+2.71;
      portal({...kit,height:()=>floor},u,v,0,1.09,1.19,1.35,.89,marble);
      add('block',u,floor+2.31,v,1.1,.19,1.47,'#fbe3b9');
      add('crown',u,floor+2.64,v+.43,.95,.54,.58,i%2?'#b73042':'#d46a60');
    }
    for(const s of [-1,1]){
      turret([axis+s*4.18,court.z+1.68],floor,1.9,6.9,'spire');
      turret([axis+s*6.6,court.z-2.04],floor,1.66,6.14,'cupola');
      cypress([axis+s*2.76,court.z+4.16],floor,3.48);
    }
    turret([axis-.92,court.z-2.12],floor,3.18,9.47,'cupola');
    for(const side of [-1,1]){
      const u=axis+side*4.18;
      add('joinery',u,floor+10.9,court.z+1.68,.071,2.21,.071,brass);
      for(let j=0;j<5;j++)add('joinery',u+.18+j*.29,floor+11.51-.22*Math.sin(j),court.z+1.68+.19*Math.sin(j),
        .33,.88-j*.054,.081,j===2?'#edb934':'#3a794d',Math.sin(j-1.35)*.58);
    }
    turret([axis+2.07,court.z-2.16],floor,1.75,8.66,'spire');
    // Groves follow the dry approach outside the curtain.
    for(let i=0;i<114;i++){
      const a=(i+roll())*tau/114,p=point(rings[0],a,-2.2-roll()*4.6);
      if(kit.dry(...p)<1.32||Math.abs(p[0]-x)<3.7)continue;
      const h=1.2+roll()*2.6;
      if(i%4===0)cypress(p,height(...p),h*1.2);
      else{
        const y=height(...p);
        add('joinery',p[0],y+h*.27,p[1],.2,h*.7,.2,'#64452b');
        for(let k=0;k<3;k++)add('foliage',p[0]+roll()-.5,y+h*(.54+k*.16),p[1]+roll()-.5,
          1.75,h*.52,1.74,shade(roll()<.18?'#d98f7e':'#647f37',.64+roll()*.64));
      }
    }
    return {...plan,paths:[['road',[[x,z+16],[x,72],[64,76],[70,80],[79,83],[95,86],[115,90]],1.61,0,'#9f885e']]};
  },
};
