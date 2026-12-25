import {portal,type Masonry,type SiteArchitecture} from '../../assets/architecture/structure.ts';
import {turret} from '../../assets/architecture/turret.ts';
import {boardwalks} from '../../engine/terrain/boardwalk.ts';
import type {SitePlan} from '../../engine/series/site-plan.ts';

const limestone='#d4d1bc',eave='#33464c',copper='#437575',wood='#593e2e';
const coping='#dcd0af',door='#32352e';

function merchantBlock(kit:Masonry,piece:SitePlan['pieces'][number],index:number){
  const [,x,z,w,d,h,,slate='#667783']=piece;
  const frontage = x>68 && z>35 && z<46 ? -Math.PI/2 : 0;
  const c=Math.cos(frontage),s=Math.sin(frontage);
  const across=frontage ? d : w,deep=frontage ? w : d;
  const base=kit.height(x,z),front=deep/2;
  const put=(shape:Parameters<Masonry['add']>[0],u:number,y:number,v:number,width:number,rise:number,length:number,tint:string)=>
    kit.add(shape,x+c*u+s*v,base+y,z-s*u+c*v,width,rise,length,tint,frontage);
  const divided=across>=5.5;
  const paint=['#b4aa91','#d0bea1','#c8c5b2','#abae9e','#c4ad92'];
  const shutter=['#425b64','#596959','#596873','#755046'];
  const storeys=h>5.05?3:h>3.1?2:1;
  const width=across/(divided?2:1);
  for(let i=0;i<(divided?2:1);i++){
    const u=divided?(i-.5)*width:0;
    const tone=paint[(index+i*2)%paint.length],trim=shutter[(index+i)%shutter.length];
    const top=h+(divided ? ((i+index)%2===0?.52:-.28) : .1);
    put('block',u,(top-.68)/2,0,width-.045,top+.68,deep,tone);
    put('block',u,.2,0,width+.025,.47,deep+.11,'#9c967f');
    put('shingle',u,top+.04,0,width-.24,.17,deep-.24,slate);
    // Slate terraces have raised coping, with separate heights at party walls.
    for(const side of [-1,1]){
      put('block',u+side*(width*.5-.105),top+.25,0,.21,.49,deep+.1,coping);
      put('block',u,top+.25,side*(front-.1),width-.26,.49,.2,coping);
    }
    const chimneyEnd=(i+index)%2===0 ? .31 : -.26;
    put('block',u+width*chimneyEnd,top+.41,-front*.56,.41,.77,.44,tone);
    put('shingle',u+width*chimneyEnd,top+.83,-front*.56,.53,.14,.56,slate);
    for(const side of [-1,1]){
      for(let floor=1;floor<storeys;floor++){
        for(const window of [-.23,.23]){
          const bay=u+window*width,y=(floor+.64)*top/storeys,v=side*(front+.04);
          put('joinery',bay,y,v,.31,.56,.09,eave);
          put('joinery',bay-.24,y,v,.135,.57,.1,trim);
          put('joinery',bay+.24,y,v,.135,.57,.1,trim);
          put('block',bay,y-.31,v,.63,.125,.23,coping);
        }
      }
    }
    const shop=divided && (z>=42 || frontage!==0);
    put('joinery',u,shop?.73:.62,front+.045,shop?width*.63:.66,shop?1.29:1.11,.12,door);
    put('block',u,shop?1.44:1.23,front+.075,shop?width*.75:.91,.14,.22,coping);
    put('block',u,.08,front+.18,shop?width*.69:1,.15,.44,coping);
    if(shop && (index+i)%3===0){
      const projecting=.59;
      put('joinery',u,1.54,front+projecting*.55,width*.83,.08,projecting,trim);
      put('joinery',u,1.43,front+projecting*.99,width*.83,.2,.08,trim);
    }
  }
  for(const side of [-1,1]){
    const u=side*(across/2+.055);
    for(const v of [-deep*.22,deep*.22]){
      const y=h>3.1 ? h*.64 : h*.48;
      put('joinery',u,y,v,.135,.61,.42,eave);
      put('block',u,y-.34,v,.24,.13,.65,coping);
    }
  }
}

// A low, moored coastal trader, with the sail furled across its yard.
function coaster({add,stone,dry}:Masonry,x:number,z:number,half:number){
  const breadth=half*.27;
  if([-1,0,1].some(end=>[-1,1].some(side=>dry(x+half*end,z+breadth*side)>-.25)))return;
  const rim=[[x-half,z],[x-half*.52,z-breadth],[x+half*.43,z-breadth*.93],
    [x+half,z],[x+half*.52,z+breadth*.88],[x-half*.49,z+breadth]];
  for(const [i,[a,b]] of rim.entries()){
    const [u,v]=rim[(i+1)%rim.length],upper=i%3===1?.59:.76;
    stone.panel(0x5c3e31,[a,-.45,z+(b-z)*.67],[u,-.45,z+(v-z)*.67],[u,upper,v],[a,upper,b]);
    stone.panel(0x846447,[x,.49,z],[a,.49,b],[u,.49,v]);
    const yaw=-Math.atan2(v-b,u-a);
    add('joinery',(a+u)*.5,upper,(b+v)*.5,Math.hypot(u-a,v-b)+.045,.13,.11,'#422c22',yaw);
  }
  const mast=half+1.37;
  add('joinery',x,mast*.5,z,.16,mast,.16,wood);
  add('joinery',x,mast-.57,z,.11,.12,breadth*3.17,wood);
  add('round',x,mast-.61,z,.23,breadth*2.72,.24,'#bea97c',Math.PI/2,Math.PI/2);
  add('joinery',x-half*.48,.6,z,half*.42,.24,breadth*.9,'#725a43');
  for(const end of [-1,1]){
    const rise=mast-1.06,run=half*.89;
    add('round',x+end*run*.5,.59+rise*.5,z,.056,Math.hypot(rise,run),.056,'#856c50',0,-end*Math.atan2(run,rise));
  }
}

function waterfront(kit:Masonry,plan:SitePlan){
  const {add,height}=kit;
  const decks=boardwalks(plan.paths,height);
  for(const [run,deck] of decks){
    const [,[[x,z],[endX,endZ]],width]=run;
    const yaw=Math.atan2(z-endZ,endX-x);
    const length=Math.hypot(endX-x,endZ-z),dx=(endX-x)/length,dz=(endZ-z)/length;
    // Stone landings receive the first pair of timber stringers. They leave
    // the arms of the inlet open and stay below the existing walking grade.
    add('block',x+dx*.9,(deck-.39-.59)/2,z+dz*.9,2.5,deck+.2,width+.46,'#a9a08b',yaw);
    add('block',x+dx*.88,deck-.38,z+dz*.88,2.58,.21,width+.58,coping,yaw);
    for(const sign of [-1,1]){
      const cross=width*.31*sign,u=x+dx*3.25-dz*cross,v=z+dz*3.25+dx*cross;
      if(width>2.5)continue; // clear the landing from the sea gate
      add('round',u,deck+.26,v,.56,.53,.56,'#816443');
      add('joinery',u,deck+.53,v,.53,.08,.52,'#684b35');
    }
  }
  if(!decks.size)return;
  // Salt-worn buttresses tie the outer curtain into the headland, clear of
  // the quay opening. End the lighter cap just below the wall walk.
  for(const z of [33,39.3,44.4]){
    const x=41+(48-z)*2/19-1.15;
    const footing=height(x-.72,z)-.46,crown=height(x+1.15,z)+3.74;
    add('block',x,(footing+crown)/2,z,1.55,crown-footing,1.13,'#a89f8b');
    add('block',x-.27,(footing+crown-.92)/2,z,1.65,crown-.92-footing,1.48,'#a49a86');
    add('block',x,crown,z,1.7,.21,1.26,coping);
  }
  coaster(kit,17.4,48.05,3.75);
  coaster(kit,18.3,56.6,2.85);
}

// Keep the surveyed walls and the two gate lanes. The beacon occupies the
// paired tower and light anchors on the north side of the harbour castle.
export const teirm:SiteArchitecture={
  finishes:{roof:'roof-slate'},
  build(plan,kit){
    const {height,add}=kit;
    for(const [x,z,yaw,width] of [[41,52.5,Math.PI/2,6.11],[62.5,68,0,6.34]]){
      const y=portal(kit,x,z,yaw,width,2.41,2.83,2.34,limestone);
      add('block',x,y+.58,z,width,1.16,2.43,limestone,yaw);
      add('hip',x,y+1.81,z,width+.39,1.67,2.81,copper,yaw);
    }
    waterfront(kit,plan);
    let index=0;
    const pieces=plan.pieces.filter(piece=>{
      const [kind,x,z,w,d,h]=piece;
      const base=height(x,z);
      if(kind==='rowhouse'){
        merchantBlock(kit,piece,index++);
      }else if(kind==='keep'){
        const top=base+h*.87;
        add('block',x,(base+top-1.24)*.5,z,w,top-base+1.24,d,limestone);
        add('block',x,top,z,w+.58,.44,d+.55,'#dfd8c9');
        add('hip',x,top+1.47,z,w+.5,2.7,d+.62,eave);
        for(let i=-3;i<=3;i++){
          const u=x+i*1.76;
          add('joinery',u,top-1.74,z+d*.5,.73,1.76,.19,eave);
          add('block',u,top-2.74,z+d*.5,.95,.21,.54,'#e5dac5');
          const arch=portal(kit,u,z+d*.5+.51,0,1.77,1.48,2.26,1.51,'#c2bca6');
          add('block',u,arch+.22,z+d*.5+.51,1.79,.46,1.77,limestone);
        }
      }else if(kind==='tower'){
        if(x===81&&z===22){
          if(w<4)return false;
          const top=turret(kit,x,z,w*.82,h-1,limestone,undefined);
          add('round',x,top+1.29,z,2.75,2.53,2.75,'#ffd893');
          for(let i=0;i<8;i++){
            const a=i*Math.PI/4;
            add('joinery',x+1.52*Math.sin(a),top+1.39,z+1.52*Math.cos(a),.19,2.81,.19,wood,a);
          }
          add('peak',x,top+3.58,z,4.51,2.22,4.51,copper);
          add('joinery',x,top+4.78,z,.12,1.92,.12,'#d39a42');
        }else turret(kit,x,z,w,h,limestone,h>9?copper:undefined,.77);
      }else return true;
      return false;
    });
    return {...plan,pieces};
  }
};
