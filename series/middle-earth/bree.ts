import type {Masonry,SiteArchitecture} from '../../assets/architecture/structure.ts';
import type {SitePlan} from '../../engine/series/site-plan.ts';

const stone='#92816b',oak='#513122',lime='#e1cba5',russet='#9f4630',ink='#302829';
const sides=[-1,1];

// The Prancing Pony turns with the road. Keep a real arch into the
// yard between the two wings already laid out on the chapter plan.
function inn(kit:Masonry,[,x,z,w,d,h,turn=0]:SitePlan['pieces'][number]){
  const angle=-turn*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const at=(u:number,v:number):[number,number]=>[x+c*u+s*v,z-s*u+c*v];
  const grade=(u:number,v:number)=>kit.height(...at(u,v));
  const gate=2.42,span=3.46;
  const floor=Math.max(...[-.51,0,.51].map(t=>grade(gate,t*d)));
  function put(shape:Parameters<Masonry['add']>[0],u:number,y:number,v:number,
      a:number,b:number,f:number,tint:string,spin=0,rake=0){
    const [px,pz]=at(u,v);
    kit.add(shape,px,floor+y,pz,a,b,f,tint,angle+spin,rake);
  }
  const front=d*.5,first=3.39,second=first+2.33;
  put('vault',gate,2.63,0,span,1.57,d,stone);
  for(const side of sides){
    const a=gate+side*span/2,m=(a+side*w*.5)*.5,width=w*.5-side*a;
    const low=Math.min(...sides.flatMap(i=>sides.map(j=>grade(m+i*width/2,j*front))))-floor-1.35;
    put('block',m,(low+first)/2,0,width,first-low,d,stone);
    put('block',m,.31,0,width+.13,.5,d+.23,'#695949');
    put('joinery',a-side*.17,1.13,front+.03,.33,2.49,.29,'#b59f83');
    for(let i=0;i<4;i++){
      const t=.21+i*.424;
      put('block',gate+side*1.52*Math.sin(t),1.85+1.38*Math.cos(t),front+.12,
        .61,.37,.36,'#d9bd92',0,-side*t);
    }
  }
  for(const [level,top] of [[first,second],[second,h]]){
    const reach=level===first?front+.18:front+.39;
    put('joinery',0,(level+top)/2,0,w,top-level,reach*2,lime);
    put('joinery',0,level,0,w+.26,.3,reach*2+.31,oak);
    for(const side of sides){
      for(let j=0;j<=8;j++){
        const u=(j-4)*(w-.18)/8;
        put('joinery',u,(level+top)/2,side*reach,.17,top-level,.2,oak);
        if(j===8)continue;
        const px=u+w/16,py=(level+top)*.5;
        if(j===0||j===7||j===3&&level===second){
          for(const slope of sides)put('joinery',px,py,side*(reach+.035),.148,2.94,.13,oak,0,.74*slope);
        }else{
          put('joinery',px,py,side*reach,1.17,1.26,.24,oak);
          for(const sign of sides)put('joinery',px+.25*sign,py,side*(reach+.1),.39,.89,.13,
            j%3===1&&level===second?'#dda354':ink);
          put('joinery',px,py-.66,side*(reach+.07),1.42,.13,.45,'#915131');
        }
      }
    }
  }
  for(const side of sides){
    put('joinery',0,h,side*(front+.41),w+.66,.38,.42,oak);
    for(let j=-3;j<4;j++){
      const u=j*2.37-1.37;
      if(Math.abs(u-gate)<2.14)continue;
      put('joinery',u,1.93,side*front,1.23,1.33,.27,ink);
      put('joinery',u,1.93,side*(front+.15),.089,1.36,.08,oak);
      put('block',u,1.23,side*(front+.1),1.53,.19,.59,'#bfaa87');
    }
  }
  // Cross gables, deep bargeboards and tall paired flues.
  put('gable',0,h+1.68,0,w+1.19,3.74,d+2.09,russet);
  put('joinery',0,h+3.53,0,w+1.28,.23,.29,'#763622');
  for(const side of sides){
    const end=side*w/2;
    const gable=(v:number,y:number):[number,number,number]=>{
      const [a,b]=at(end,v);
      return [a,floor+h+y,b];
    };
    kit.stone.panel(0xe1cba5,gable(-front-.4,-.02),gable(0,3.29),gable(front+.4,-.02));
    for(const y of [first+1.14,second+1.24]){
      for(const z of [-2.69,-1.49,0,1.49,2.69]){
        put('joinery',end+side*.06,y,z,.19,2.42,.17,oak);
        if(Math.abs(z)<2)continue;
        const middle=z*.78;
        put('joinery',end+side*.09,y,middle,.21,1.31,.91,oak);
        put('joinery',end+side*.12,y,middle,.22,1.02,.72,ink);
        put('joinery',end+side*.17,y,middle,.23,.92,.069,'#be844e');
      }
    }
    put('joinery',end+side*.06,h,0,.26,.26,d+.61,oak);
    for(let i=-2;i<=2;i++){
      const length=3.19-.88*Math.abs(i);
      put('joinery',end+side*.08,h+length*.5,i*1.16,.25,length,.16,oak);
    }
    const u=side*5.68;
    put('plaster',u,h-.51,front,4.62,3.41,3.17,lime,Math.PI/2);
    put('gable',u,h+1.71,front-.44,5.74,1.93,3.82,'#884128',Math.PI/2);
    put('joinery',u,h+.52,front+2.34,3.35,.21,.17,oak);
    put('joinery',u,h+1.19,front+2.34,.21,2.27,.21,oak);
    for(const j of sides){
      put('joinery',u+j*1.57,h-.4,front+.75,.16,.23,3.51,oak);
      put('joinery',u+j*1.57,h-.23,front+1.99,.16,2.65,.18,oak);
    }
    for(const j of sides)put('joinery',u+j*.77,h-.29,front+2.35,.59,1.06,.21,ink);
    const y=h+2.63+side*.37;
    put('block',u,y,-1.36,1.05,3.93,1.23,stone);
    put('block',u,y+1.87,-1.36,1.34,.29,1.42,'#c4ae8e');
    for(const j of sides)put('round',u+j*.31,y+2.24,-1.36,.39,.52,.46,'#853f2d');
  }
  // An iron bracket and a small two-sided painted sign at the passage.
  const sign=gate-1.98;
  put('joinery',sign,3.63,front+1.12,.16,.16,2.64,ink);
  for(const k of [-.52,.52])put('joinery',sign,3.31,front+1.51+k,.06,.62,.07,ink);
  put('joinery',sign,2.66,front+1.51,.16,1.13,1.84,'#9c743c');
  put('joinery',sign,2.66,front+1.51,.18,.96,1.65,'#244536');
  put('dome',sign,2.65,front+1.49,.23,.38,.92,'#f4ecd1');
  put('dome',sign,2.91,front+1.09,.23,.39,.31,'#f4ecd1');
  for(const t of [-.34,.27])put('joinery',sign,2.46,front+1.49+t,.22,.43,.094,'#f4ecd1',Math.PI/2,-.46);
}

export const bree:SiteArchitecture={
  finishes:{wall:'castle-stone',hip:'thatch'},
  build(plan,kit){
    const pieces=plan.pieces.filter(p=>{
      if(p[0]!=='inn')return true;
      inn(kit,p);
      return false;
    });
    return {...plan,pieces,colors:{...plan.colors,stone:'#b3a184',roof:'#73503c'},
      groups:plan.groups?.map(([kind,outline,count,size,tint],i)=>
        [kind,outline,count,size,kind==='house'?['#72523b','#774438','#62554b'][i%3]:tint])};
  }
};
