import {shade,type Masonry,type SiteArchitecture} from '../../assets/architecture/structure.ts';
import {wallAccess} from './wall-access.ts';
import {watchWoods} from './watch-woods.ts';
import {watchTower} from './watch-towers.ts';
import {village} from './watch-village.ts';
import type {SitePlan} from '../../engine/series/site-plan.ts';

const pine='#75503a',stone='#747077',char='#322627',snow='#dbe8f3',iron='#2a303c';

function timberKeep({add,height}:Masonry,[,x,z,w,d,h,angle=0]:SitePlan['pieces'][number]){
  const yaw=-angle*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  const y=height(x,z),sides=[-1,1];
  function put(shape:Parameters<Masonry['add']>[0],u:number,k:number,v:number,
      a:number,b:number,f:number,ink:Parameters<Masonry['add']>[7],turn=0,tilt=0){
    add(shape,x+c*u+s*v,y+k,z-s*u+c*v,a,b,f,ink,yaw+turn,tilt);
  }
  // A stone cellar carries two storeys, the upper room cantilevered
  // over a porch screened by the projected ends of the floor joists.
  put('block',0,.05,0,w-.21,2.38,d-.21,stone);
  const eastern=x>60;
  const beam=eastern?'#5d4841':'#634431';
  for(let j=0;j<2;j++){
    const base=1+j*h*.355,span=w*(.93+j*.07),depth=d*(.93+j*.07);
    put(j===0?'block':'joinery',0,base+h*.178,0,span,h*.36,depth,j?shade(beam,1.4):stone);
    put('joinery',0,base,0,span+.47,.29,depth+.49,char);
    for(const side of sides){
      for(let i=-2;i<=2;i++){
        const u=span*i*.19;
        put('joinery',u,base+h*.17,side*depth*.5,.22,h*.36,.23,char);
        put('joinery',u,base-.18,side*depth*.51,.27,.21,.71,pine);
        if(i!==2){
          const a=u+.095*span;
          put('joinery',a,base+h*.21,side*depth*.5,.81,1.11,.14,char);
          const lit=(i===-1||eastern&&i===1)&&j===1;
          put(lit?'pane':'joinery',a,base+h*.21,side*(depth*.5+.085),.58,.85,.12,lit?'#ef994a':'#201d1f');
          put('joinery',a,base+h*.21,side*(depth*.5+.159),.085,.89,.08,pine);
          put('joinery',a,base+h*.217,side*(depth*.5+.154),.69,.08,.074,char);
          put('joinery',a,base+h*.21-.55,side*(depth*.5+.13),1.06,.16,.38,beam);
          if(j && (i===-2||i===1)){
            const hand=Math.sign(a);
            put('joinery',a+hand*.54,base+h*.178,side*(depth*.5+.025),
              Math.hypot(.85,h*.36),.17,.19,char,0,hand*Math.atan2(h*.36,.85));
          }
        }
      }
      for(let i=-1;i<=1;i++){
        put('joinery',side*span*.5,base+h*.17,i*depth*.44,.22,h*.36,.22,char);
        put('joinery',side*span*.5,base+h*.21,i*depth*.24,.17,.99,.78,iron);
      }
    }
  }
  const eave=1+h*.71,rise=d*(eastern?.56:.425);
  put('pediment',0,eave+rise*.35,0,w,rise*.91,d,beam);
  put('gable',0,eave+rise*.42,0,w+1.12,rise,d+1.26,iron);
  put('joinery',0,eave+rise*.91,0,w+1.22,.19,.25,snow);
  for(const side of sides){
    put('joinery',.5*w*side,eave+.17*rise,0,.23,rise*.97,.23,char);
    put('joinery',.5*w*side,eave,0,.26,.26,d+.53,char);
    put('block',w*.31*side,eave+.46*rise,-1,.81,rise+.82,.89,stone);
    put('block',w*.31*side,eave+rise,-1,.98,.25,1.02,snow);
    put('joinery',0,eave-.12,side*d*.5,w+.86,.36,.49,char);
    for(const sign of sides){
      put('joinery',.5*w*side,eave+rise*.29,sign*d*.165,
        Math.hypot(d*.34,rise*.63),.17,.19,char,Math.PI/2,sign*Math.atan2(rise*.63,d*.34));
    }
    put('joinery',side*1.47,1.21,d*.5+1.13,.26,3.1,.26,char);
    put('block',side*1.47,.26,d*.5+1.13,.51,.94,.51,stone);
    put('joinery',side*1.02,2.23,d*.5+1.13,1.28,.15,.23,beam,0,-side*.73);
  }
  put('joinery',0,1.22,d*.5,1.83,2.6,.3,'#211b1a');
  put('joinery',0,1.23,d*.5+.17,1.41,2.38,.11,beam);
  for(const k of [.76,1.88])put('joinery',0,k,d*.5+.24,1.44,.15,.11,iron);
  put('pediment',0,3.02,d*.5+.56,2.13,1.53,3.55,beam,Math.PI*.5);
  put('gable',0,3.03,d*.5+.47,2.82,1.53,4.25,iron,Math.PI*.5);
  if(eastern){
    // A high cross-gable and hoist over the doors break the long roof.
    put('joinery',0,eave-.71,d*.5,3.58,2.76,1.37,beam);
    put('joinery',0,eave+.15,d*.5+.57,2.31,1.68,.3,char);
    for(const side of sides){
      put('pane',side*.54,eave+.14,d*.5+.76,.84,1.29,.064,'#e79b54');
      put('joinery',side*.54,eave+.14,d*.5+.81,.075,1.36,.085,char);
      put('joinery',side*1.76,eave-.68,d*.5+.73,.19,2.88,.21,char);
    }
    put('joinery',0,eave+.14,d*.5+.81,2.15,.1,.1,char);
    put('joinery',0,eave+1.03,d*.5+.72,3.82,.27,.31,char);
    put('pediment',0,eave+2.03,d*.31,4.6,2.28,3.64,beam,Math.PI/2);
    put('gable',0,eave+2.03,d*.31,5.14,2.32,4.56,iron,Math.PI/2);
    put('joinery',0,eave+1.68,d*.5+.91,.21,.26,2.2,char);
  }else{
    // Hooded side entrance on the quieter western keep.
    put('block',-w*.48,1.61,-1.1,2.29,3.62,3.45,stone);
    put('hip',-w*.48,4.18,-1.1,3.16,2.19,4.14,iron);
    put('joinery',-w*.48-1.17,1.11,-1.1,.23,2.32,1.46,iron);
  }
  for(let i=0;i<3;i++)put('block',0,.38-.145*i,d*.49+.48*i,2.7,.55,.52,stone);
}

type Piece=SitePlan['pieces'][number];

// The yard has no enclosing circuit. A working lane runs from the Gift
// to the hoist, opening between two close clusters of halls and stores.
const wings:Piece[]=[
  ['hall',44,30,12.2,5.1,5.1,5],['house',34.8,32,5.2,3.7,3.3,-13],
  ['house',32.5,39.5,6.7,3.9,3.4,76],['house',28,45,6,4,3,-19],
  ['house',48.3,36.8,5.1,4.3,2.6,-9],['hall',53.5,37.2,8.1,4.12,5,89],
  ['house',41.3,50,8.5,4.5,3.6,-6],['house',46.7,60.9,7,4,3.3,13],
  ['house',29.8,57,4.5,3.2,2.9,17],['house',50,65,5.2,3.3,2.3,-8],
  ['house',66,38,6.2,4.1,4.2,5],['house',71.6,35,5.3,4.5,2.9,79],
  ['house',80.5,29.2,7.9,4.2,4.45,-8],['house',86.8,33.4,5.8,3.5,3,57],
  ['hall',81,49.5,9.5,5,4.1,-6],['house',88.7,52.1,5.8,3.8,3.6,77],
  ['house',68.6,61.5,8.8,4.4,3.3,-3],['house',76.1,62.5,5.3,4,3.2,61],
  ['house',63.1,67.5,5.7,3.9,2.75,22],['house',93.4,38.8,5.2,3.3,2.75,30],
];

function winterYard(plan:SitePlan):SitePlan{
  return {...plan,
    colors:{...plan.colors,stone:'#a5b4c7',soil:'#c9d5e2',green:'#b1c4d3'},
    pieces:[...plan.pieces,...wings],
    paths:[
      ['road',[[60,90],[59.6,86],[58,82],[55.7,77],[55.2,74],[55.6,71],[57,67],[59,60],
        [60.4,54],[60.9,48],[59,41],[59.5,34],[60,24]],2.44,0,'#86786f'],
      ['road',[[26,51],[33,46],[44,44],[59,41],[71,42],[80,43],[86,46]],1.59,0,'#91867e'],
      ['road',[[34,56],[43,55],[52,55.7],[59,60],[68,57.3],[77,57]],1.44,0,'#928886'],
      ['road',[[51,43],[49,47],[49,53],[51.7,57]],1.02,0,'#928986'],
      ['road',[[60,27],[68,25.7],[70,23]],1.32,0,'#9d9792'],
      ['road',[[59.5,34],[62,29.2],[64.15,25.7],[64.15,23]],1.41,0,'#887e77'],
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
  const y=height(x,z),hall=kind==='hall',peak=d*(hall?.61:.49+.105*Math.sin(7.3*x));
  const plank=shade(pine,.73+.25*Math.sin(x*7));
  const roof=shade(iron,1+.31*Math.sin(z*5));
  const hip=!hall && w<5.8 && Math.sin(x*.7)>.18;
  const porch=!hall && w>6.6;
  function place(shape:Parameters<Masonry['add']>[0],u:number,k:number,v:number,
    a:number,b:number,f:number,dye:Parameters<Masonry['add']>[7],rotation=0,tilt=0){
    add(shape,x+c*u+s*v,y+k,z-s*u+c*v,a,b,f,dye,yaw+rotation,tilt);
  }
  const base=hall?h*.57:.61;
  const common=hall&&x===52;
  place('block',0,base/2-.35,0,w,base+.71,d,shade(stone,1.08));
  place(common?'block':'joinery',0,(base+h)/2,0,w+.11,h-base,d+.12,common?'#6a6260':plank);
  place('joinery',0,base+.06,0,w+.26,.2,d+.27,char);
  place('joinery',0,h-.16,0,w+.7,.34,d+.72,shade(char,.68));
  if(hip){
    place('hip',0,h+peak*.32,0,w+1.03,peak*.72,d+1.02,roof);
    place('joinery',0,h+peak*.673,0,w*.26,.16,d*.26,char);
  }else{
    place('pediment',0,h+peak*.365,0,w,peak*.91,d,plank);
    place('gable',0,h+peak*.43,0,w+.97,peak,d+.98,roof);
    place('joinery',0,h+peak*.93,0,w+1,.16,.23,snow);
  }
  const bays=Math.max(3,Math.round(w/1.9));
  const door=Math.floor(bays*.42);
  for(const side of [-1,1]){
    const back=side*(d*.5+.07);
    for(let j=0;j<=bays;j++){
      const a=w*(j/bays-.5);
      if(common){
        place('block',a,h*.41,back,.39,h*.97,.59,'#635a57');
        place('block',a,h*.29,back,.51,h*.69,.91,'#514b4c');
        place('block',a,h*.645,back,.56,.15,.99,'#abaeb6');
      }else place('joinery',a,h*.49,back,.18,h,.22,char);
      if(j===bays)continue;
      const u=a+w*.5/bays;
      if(side===1 && j===door){
        place('joinery',u,1.05,back+.07,1.24,2.1,.22,char);
        place('joinery',u,1.01,back+.19,.92,1.89,.08,shade(plank,.72));
        for(const height of [.52,1.54])place('joinery',u,height,back+.23,.93,.1,.07,iron);
        place('joinery',u,1.05,back+.248,1.85,.12,.07,char,0,1.114);
        place('block',u,.07,back+.3,1.4,.23,.86,stone);
        place('joinery',u,2.18,back+.15,1.54,.19,.41,plank);
      }else{
        const high=hall?h*.755:h*.61,lit=(j+Math.round(x*2))%3===1;
        place('joinery',u,high,back,.84,.97,.32,char);
        place(lit?'pane':'joinery',u,high,back+side*.16,.62,.81,.075,lit?'#ee9b4f':iron);
        place('joinery',u,high,back+side*.22,.072,.92,.09,char);
        place('joinery',u,high+.11,back+side*.222,.69,.075,.084,char);
        place('joinery',u,high-.52,back+side*.19,.94,.1,.24,snow);
      }
    }
    const end=w*.5*side;
    if(!hip){
      place('joinery',end,h+.29*peak,0,.2,peak*1.17,.19,char);
      place('joinery',end,h+.12*peak,0,.2,.16,d*.87,char);
    }
    place('joinery',end,h-.22,0,.21,.23,d+.7,char);
    for(const sign of [-1,1]){
      if(!hip)place('joinery',end,h+.32*peak,d*.13*sign,Math.hypot(peak*.7,d*.25),.14,.14,char,
        Math.PI/2,sign*Math.atan2(peak*.7,d*.25));
      place('joinery',end,h*.53,sign*d*.25,.18,.9,.46,iron);
    }
    if(common && side===1){
      // Round corner stair and a corbelled bell stage over the hall.
      const u=w*.47,v=d*.44;
      place('round',u,3.1,v,2.55,7.98,2.55,'#585054');
      place('round',u,6.84,v,2.77,.33,2.77,'#72655a');
      place('round',u,7.53,v,2.96,1.17,2.96,'#605858');
      place('peak',u,9.27,v,3.34,2.55,3.34,iron);
      place('round',u,10.42,v,.14,1.22,.14,iron);
      for(let j=0;j<12;j++){
        const a=(j+.5)*Math.PI/6;
        place('joinery',u+1.44*Math.sin(a),7.53,v+1.44*Math.cos(a),.44,.74,.16,'#141721',a);
        if(j%3===0)place('joinery',u+1.25*Math.sin(a),4.9,v+1.25*Math.cos(a),.24,.88,.16,iron,a);
      }
    }
    if(hall && !common && x!==53.5 && (x!==66 || side===1)){
      const u=x===66?0:w*(x===44?.32:.25)*side;
      place('plaster',u,h+.36*peak,1.64,1.79,1.23,1.51,plank,Math.PI/2);
      place('gable',u,h+.7*peak,1.7,2.02,1.15,2.22,iron,Math.PI/2);
      place('joinery',u,h+.35*peak,2.56,.64,.89,.14,'#2b1c17');
      if(side<0)place('pane',u,h+.35*peak,2.64,.46,.63,.032,'#ec9342');
      place('joinery',u,h+.35*peak,2.68,.087,.72,.085,char);
      place('joinery',u,h+.35*peak-.44,2.66,.94,.12,.19,plank);
    }
    if(hall){
      for(let i=-1;i<=1;i++){
        const u=w*.413*i;
        if(!i)continue;
        place('block',u,h*.29,side*(d*.5+.09),.63,h*.61,.68,stone);
        place('block',u,h*.56,side*(d*.5+.13),.82,.21,.74,shade(stone,1.24));
      }
    }
  }
  if(porch){
    const span=w*.83;
    for(const a of [-.47,0,.47]){
      place('joinery',a*span,1.18,d*.5+1.28,.21,2.67,.21,char);
      place('joinery',a*span+.37,2.17,d*.5+1.28,1.1,.134,.14,char,0,.78);
    }
    place('joinery',0,2.57,d*.5+1.28,span+.54,.23,.3,char);
    place('shingle',0,2.82,d*.5+.77,1.93,.23,span+.58,roof,-Math.PI/2,-.37);
  }
  if(hall||w>5.8){
    const a=w*.32*(Math.sin(x)<0?1:-1);
    place('block',a,h+.64*peak,-.62,.74,peak+.69,.81,stone);
    place('block',a,h+1.14*peak+.27,-.62,.91,.26,1.03,shade(stone,.78));
    place('block',a,h+1.14*peak+.44,-.62,.88,.14,1,snow);
    place('joinery',a,h+1.14*peak+.52,-.62,.49,.04,.59,iron);
  }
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
      else if(kind==='tower')watchTower(kit,x,z,w,h);
      else return true;
      return false;
    });
    for(const [x,z] of [[29,35],[80,55],[73,29],[50,59],[37,36],[77,58]]){
      const y=kit.height(x,z);
      for(let i=0;i<7;i++)kit.add('joinery',x,y+.15+Math.floor(i/3)*.25,z+i%3*.29,2.55-i*.07,.26,.27,
        shade(pine,.67+i*.09));
    }
    // The Kingsroad and the outlying hamlet continue onto the parent
    // landscape. Join them into the yard's road bed and instance batches.
    return {...plan,pieces,paths:[...plan.paths,...village(kit)]};
  }
};
