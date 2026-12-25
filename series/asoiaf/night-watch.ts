import {shade,type Masonry,type SiteArchitecture} from '../../assets/architecture/structure.ts';
import {turret} from '../../assets/architecture/turret.ts';
import type {SitePlan} from '../../engine/series/site-plan.ts';

const pine='#75503a',stone='#8c8980',char='#352521',snow='#c9d6d2',iron='#252831';

function timberKeep({add,height}:Masonry,[,x,z,w,d,h,angle=0]:SitePlan['pieces'][number]){
  const yaw=-angle*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  const y=height(x,z),sides=[-1,1];
  function put(shape:Parameters<Masonry['add']>[0],u:number,k:number,v:number,
      a:number,b:number,f:number,ink:Parameters<Masonry['add']>[7],turn=0){
    add(shape,x+c*u+s*v,y+k,z-s*u+c*v,a,b,f,ink,yaw+turn);
  }
  // A stone cellar carries two storeys, the upper room cantilevered
  // over a porch screened by the projected ends of the floor joists.
  put('block',0,.05,0,w-.21,2.38,d-.21,stone);
  for(let j=0;j<2;j++){
    const base=1+j*h*.355,span=w*(.93+j*.07),depth=d*(.93+j*.07);
    put('joinery',0,base+h*.178,0,span,h*.36,depth,shade(pine,j?1.21:.86));
    put('joinery',0,base,0,span+.47,.29,depth+.49,char);
    for(const side of sides){
      for(let i=-2;i<=2;i++){
        const u=span*i*.19;
        put('joinery',u,base+h*.17,side*depth*.5,.22,h*.36,.23,char);
        put('joinery',u,base-.18,side*depth*.51,.27,.21,.71,pine);
        if(i!==2){
          const a=u+.095*span;
          put('joinery',a,base+h*.21,side*depth*.5,.81,1.11,.14,char);
          put('joinery',a,base+h*.21,side*(depth*.5+.06),.58,.85,.12,i===-1&&j?'#e4a250':'#201d1f');
          put('joinery',a,base+h*.21,side*(depth*.5+.12),.085,.89,.08,pine);
        }
      }
      for(let i=-1;i<=1;i++){
        put('joinery',side*span*.5,base+h*.17,i*depth*.44,.22,h*.36,.22,char);
        put('joinery',side*span*.5,base+h*.21,i*depth*.24,.17,.99,.78,iron);
      }
    }
  }
  const eave=1+h*.71,rise=d*.42;
  put('plaster',0,eave-d*.364,0,w,.73*d,d,'#7c6b54');
  put('gable',0,eave+rise*.42,0,w+.96,rise,d+1.14,iron);
  put('joinery',0,eave+rise*.91,0,w+1.02,.19,.22,snow);
  for(const side of sides){
    put('joinery',.5*w*side,eave+.17*rise,0,.23,rise*.97,.23,char);
    put('joinery',.5*w*side,eave,0,.26,.26,d+.53,char);
    put('block',w*.31*side,eave+.46*rise,-1,.81,rise+.82,.89,stone);
    put('block',w*.31*side,eave+rise,-1,.98,.25,1.02,snow);
    put('joinery',side*1.47,1.21,d*.5+1.13,.26,3.1,.26,char);
  }
  put('joinery',0,1.22,d*.47,1.64,2.59,.34,'#211b1a');
  put('gable',0,3.03,d*.5+.47,2.82,1.53,4.25,iron,Math.PI*.5);
  for(let i=0;i<3;i++)put('block',0,.38-.145*i,d*.49+.48*i,2.7,.55,.52,stone);
}

export const castleBlack:SiteArchitecture={
  finishes:{roof:'roof-slate',wall:'castle-stone'},
  build(plan,kit){
    const pieces=plan.pieces.filter(piece=>{
      const [kind,x,z,w,,h]=piece;
      if(kind==='keep')timberKeep(kit,piece);
      else if(kind==='tower'){
        const y=turret(kit,x,z,w,h+1.7,stone,x===77?undefined:iron,.81);
        if(x===77)kit.add('round',x,y+.12,z,w*.86,.17,w*.86,snow);
        for(const sign of [-1,1]){
          kit.add('joinery',x+w*.47*sign,kit.height(x,z)+h*.62,z,1.15,1.71,1.76,char);
          kit.add('hip',x+w*.47*sign,kit.height(x,z)+h*.62+1.09,z,1.48,.73,2.1,iron);
        }
      }else return true;
      return false;
    });
    for(const [x,z] of [[31,37],[80,49],[72,32],[50,57],[46,32],[76,57]]){
      const y=kit.height(x,z);
      for(let i=0;i<7;i++)kit.add('joinery',x,y+.15+Math.floor(i/3)*.25,z+i%3*.29,2.55-i*.07,.26,.27,
        shade(pine,.67+i*.09));
    }
    return {...plan,pieces,colors:{...plan.colors,roof:'#3a3735',stone:'#9c9180'}};
  }
};
