import {shade,type Masonry,type SiteArchitecture} from '../../assets/architecture/structure.ts';
import {wallAccess} from './wall-access.ts';
import {watchWoods} from './watch-woods.ts';
import {turret} from '../../assets/architecture/turret.ts';
import type {SitePlan} from '../../engine/series/site-plan.ts';

const pine='#75503a',stone='#747077',char='#322627',snow='#dbe8f3',iron='#2a303c';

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

type Piece=SitePlan['pieces'][number];

// The yard has no enclosing circuit. A working lane runs from the Gift
// to the hoist, opening between two close clusters of halls and stores.
const wings:Piece[]=[
  ['hall',44,30,12.2,5.1,4.7,5],['house',34.8,32,5.2,3.7,3.3,-13],
  ['house',32.5,39.5,6.7,3.9,3.4,76],['house',28,45,6,4,3,-19],
  ['house',48.3,36.8,5.4,4.3,3.6,-5],['house',54,37.1,4.8,4.35,4,4],
  ['house',42,49.7,8.7,4.5,3.6,-6],['house',46.7,60.9,7,4,3.3,13],
  ['house',29.8,57,4.5,3.2,2.9,17],['house',50,65,5.2,3.3,2.5,-8],
  ['house',66,38,6.2,4.1,4.2,5],['house',72,35,5.3,4.5,3.2,-8],
  ['house',80.5,29.2,7.9,4.2,3.9,-8],['house',86.5,34.5,5.8,3.5,3,57],
  ['hall',81,49.5,9.5,5,4.1,-6],['house',88.7,52.1,5.8,3.8,3.6,77],
  ['house',68,61.5,9.1,4.4,3.3,-3],['house',76.1,62.5,5.3,4,3.2,11],
  ['house',63.4,67,6,3.9,2.75,16],['house',92,38.8,5.2,3.3,2.75,30],
];

function winterYard(plan:SitePlan):SitePlan{
  return {...plan,
    colors:{...plan.colors,stone:'#a5b4c7',soil:'#c9d5e2',green:'#b1c4d3'},
    pieces:[...plan.pieces,...wings],
    paths:[
      ['road',[[60,90],[58,82],[56,75],[57,68],[59,60],[60.4,54],[60.9,48],[59,41],[59.5,34],[60,24]],2.43,0,'#948579'],
      ['road',[[26,51],[33,46],[44,44],[59,41],[71,42],[80,43],[86,46]],1.59,0,'#91867e'],
      ['road',[[34,56],[43,55],[52,55.7],[59,60],[68,57.3],[77,57]],1.44,0,'#928886'],
      ['road',[[51,43],[49,47],[49,53],[51.7,57]],1.02,0,'#928986'],
      ['road',[[60,27],[68,25.7],[70,23]],1.32,0,'#9d9792'],
      ['road',[[59.6,32],[54.4,28],[41,26],[37,28]],1.23,0,'#958784'],
      ['road',[[80,43],[82,39],[83,33]],1.12,0,'#958784'],
    ],
    hills:[[43,31,21,14,1.2,-9],[72,36,16,12,.62],[22,63,27,15,2,-12],
      [102,39,19,30,2.4,-18],[78,74,23,10,1.6,12],[42,74,10,19,.95,-44]],
  };
}

// Long slate roofs with overhanging eaves, cross-braced end gables and
// stone chimney stacks. Small sheds are lower and have no roof windows.
function lodge({height,add}:Masonry,[kind,x,z,w,d,h,turn=0]:Piece){
  const yaw=-turn*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  const y=height(x,z),hall=kind==='hall',peak=d*(hall?.59:.48);
  const plank=shade(pine,.76+.16*Math.sin(x*7));
  function place(shape:Parameters<Masonry['add']>[0],u:number,k:number,v:number,
    a:number,b:number,f:number,dye:Parameters<Masonry['add']>[7],rotation=0,tilt=0){
    add(shape,x+c*u+s*v,y+k,z-s*u+c*v,a,b,f,dye,yaw+rotation,tilt);
  }
  const base=hall?h*.57:.61;
  place('block',0,base/2-.35,0,w,base+.71,d,shade(stone,1.08));
  place('joinery',0,(base+h)/2,0,w+.11,h-base,d+.12,plank);
  place('plaster',0,h-d*.31,0,w-.05,.62*d,d-.05,plank);
  place('joinery',0,base+.06,0,w+.26,.2,d+.27,char);
  place('joinery',0,h-.16,0,w+.7,.34,d+.72,shade(char,.68));
  place('gable',0,h+peak*.43,0,w+.97,peak,d+.98,iron);
  place('joinery',0,h+peak*.93,0,w+1,.16,.23,snow);
  const bays=Math.max(3,Math.round(w/1.9));
  const door=Math.floor(bays*.42);
  for(const side of [-1,1]){
    const back=side*d*.506;
    for(let j=0;j<=bays;j++){
      const a=w*(j/bays-.5);
      place('joinery',a,h*.49,back,.18,h,.22,char);
      if(j===bays)continue;
      const u=a+w*.5/bays;
      if(side===1 && j===door){
        place('joinery',u,1.05,back+.07,1.24,2.1,.22,char);
        place('joinery',u,1.01,back+.17,.92,1.89,.08,shade(iron,.55));
        place('block',u,.07,back+.3,1.4,.23,.86,stone);
        place('joinery',u,2.18,back+.15,1.54,.19,.41,plank);
      }else{
        const high=hall?h*.755:h*.61;
        place('joinery',u,high,back,.84,.97,.32,char);
        place('joinery',u,high,back+side*.16,.62,.81,.075,(j+Math.round(x))%4===1?'#ffb358':iron);
        place('joinery',u,high,back+side*.22,.072,.92,.09,char);
        place('joinery',u,high-.52,back+side*.19,.94,.1,.24,snow);
      }
    }
    const end=w*.5*side;
    place('joinery',end,h+.29*peak,0,.2,peak*1.18,.19,char);
    place('joinery',end,h-.22,0,.21,.23,d+.7,char);
    for(const sign of [-1,1]){
      place('joinery',end,h+.32*peak,d*.13*sign,Math.hypot(peak*.7,d*.25),.14,.14,char,
        Math.PI/2,sign*Math.atan2(peak*.7,d*.25));
      place('joinery',end,h*.53,sign*d*.25,.18,.9,.46,iron);
    }
    if(hall){
      place('plaster',w*.25*side,h+.38*peak,1.73,1.71,1.2,1.45,plank,Math.PI/2);
      place('gable',w*.25*side,h+.7*peak,1.7,2.02,1.15,2.22,iron,Math.PI/2);
      place('joinery',w*.25*side,h+.37*peak,2.51,.53,.74,.16,'#302329');
    }
  }
  if(hall||w>5.8){
    const a=w*.32*(Math.sin(x)<0?1:-1);
    place('block',a,h+.64*peak,-.62,.74,peak+.69,.81,stone);
    place('block',a,h+1.14*peak+.27,-.62,.91,.26,1.03,shade(stone,.78));
    place('block',a,h+1.14*peak+.44,-.62,.88,.14,1,snow);
    place('block',a,h+1.14*peak+.52,-.62,.49,.04,.59,iron);
  }
}

function squareTower({height,add}:Masonry,x:number,z:number,w:number,h:number){
  const y=height(x,z),top=y+h;
  add('block',x,y+h*.5-.32,z,w,h+.64,w,stone);
  add('block',x,y+.8,z,w+.47,2.38,w+.47,shade(stone,.73));
  add('block',x,top-.39,z,w+.88,.98,w+.88,shade(stone,1.08));
  add('block',x,top+.13,z,w+.94,.13,w+.94,snow);
  for(let k=0;k<4;k++){
    const a=k*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
    function course(u:number,v:number,level:number,width:number,rise:number,depth:number,tint:string){
      add('block',x+c*u+s*v,level,z-s*u+c*v,width,rise,depth,tint,a);
    }
    for(let j=-2;j<=2;j++){
      course(j*w*.21,w*.5+.15,top-1.06,.39,.67,.48,'#695f5f');
      course(j*(w+.24)*.2,w*.5+.22,top+.53,w*.135,.93,.48,'#918785');
      course(j*(w+.24)*.2,w*.5+.22,top+1.04,w*.149,.17,.54,snow);
    }
    for(const side of [-1,1]){
      course(w*.43*side,w*.5,y+h*.43,.62,h*.97,.45,'#8d8380');
      for(const q of [.34,.61,.79])course(w*.2*side,w*.5,y+h*q,.31,h*.114,.13,'#222535');
    }
  }
  add('vault',x,y+1.66,z+w*.5+.11,2.21,1.12,.41,'#9a9189');
  add('joinery',x,y+.94,z+w*.5,1.94,2.16,.2,iron);
}

export const castleBlack:SiteArchitecture={
  crestRise:3.6,
  finishes:{snow:true,roof:'roof-slate',wall:'castle-stone'},
  grade:winterYard,
  surroundings:watchWoods,
  build(plan,kit){
    wallAccess(kit);
    const pieces=plan.pieces.filter(piece=>{
      const [kind,x,z,w,,h]=piece;
      if(kind==='keep')timberKeep(kit,piece);
      else if(kind==='hall'||kind==='house')lodge(kit,piece);
      else if(kind==='tower'){
        if(x===77 || x===34)squareTower(kit,x,z,w,h+(x===77?2.35:1.26));
        else {
          const y=turret(kit,x,z,w,h+1.6,stone,iron,.85);
          kit.add('round',x,y-3.31,z,w*1.09,.44,w*1.09,'#a1978f');
          for(let i=0;i<12;i++){
            const a=i*Math.PI/6;
            kit.add('joinery',x+Math.sin(a)*w*.497,y-2,z+Math.cos(a)*w*.497,
              .51,1.48,.18,i%5===0?'#ffb36e':iron,a);
          }
        }
      }else return true;
      return false;
    });
    for(const [x,z] of [[29,35],[80,55],[73,29],[50,59],[37,36],[77,58]]){
      const y=kit.height(x,z);
      for(let i=0;i<7;i++)kit.add('joinery',x,y+.15+Math.floor(i/3)*.25,z+i%3*.29,2.55-i*.07,.26,.27,
        shade(pine,.67+i*.09));
    }
    return {...plan,pieces};
  }
};
