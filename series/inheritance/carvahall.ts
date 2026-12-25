import {fitFoundation,shade,type Masonry,type SiteArchitecture,type Dye} from '../../assets/architecture/structure.ts';
import type {Point} from '../../engine/series/atlas-types.ts';
import type {SitePlan} from '../../engine/series/site-plan.ts';
import {waterLineDistance} from '../../engine/terrain/water.ts';

const log='#885634',oak='#5a3926',bark='#473024',chaff='#c19854',slate='#868073';
const right=Math.PI/2;

function frame(x:number,z:number,yaw:number){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return (u:number,v:number):Point=>[x+u*c+v*s,z-u*s+v*c];
}

// Hand-hewn walls meet in alternating long and short corners. The front
// plate carries a lean-to above an open timber deck facing the lane.
function cabin(kit:Masonry,x:number,z:number,w:number,d:number,h:number,yaw:number,
    tone:string,thatch:boolean,publicRoom=false){
  const {add,height,dry}=kit;
  const point=frame(x,z,yaw),a=w/2,b=d/2;
  const bed=fitFoundation([point(-a,-b),point(a,-b),point(a,b),point(-a,b)],height,dry,'building');
  if(!bed)return;
  const foot=Math.min(...bed.spans.map(p=>p.bottom))-.29;
  const floor=bed.floor+.27,wall=h*.59;
  function timber(u:number,v:number,y:number,w:number,h:number,d:number,col:Dye=oak,spin=0,tilt=0){
    const [east,south]=point(u,v);
    add('joinery',east,floor+y,south,w,h,d,col,yaw+spin,tilt);
  }
  add('block',x,(foot+floor)/2,z,w+.25,floor-foot,d+.25,slate,yaw);
  const rows=Math.ceil(wall/.244),thick=wall/rows;
  for(let i=0;i<rows;i++){
    const length=i%2?.43:.12,colour=shade(log,.79+.32*Math.sin(3*i+x)**2);
    for(const side of [-1,1]){
      timber(0,b*side,(i+.5)*thick,w+length,thick*.95,.21,colour);
      timber(a*side,0,(i+.5)*thick,.21,thick*.96,d+.55-length,colour);
    }
  }
  timber(0,0,wall/2,w-.05,wall,d-.05,bark);
  const door=Math.min(w*.28,1.35);
  timber(0,b+.12,wall*.39,door+.22,wall*.82,.15,'#b48352');
  timber(0,b+.18,wall*.37,door,wall*.74,.12,bark);
  for(const side of [-1,1]){
    for(const face of [-1,1]){
      timber(side*w*.32,face*(b+.14),wall*.57,w*.17,.81,.09,'#ae774a');
      timber(side*w*.32,face*(b+.17),wall*.57,w*.145,.68,.09,'#322a25');
    }
    timber(side*(a+.12),0,wall*.6,.12,.74,.72,'#332928');
    timber(side*(a+.12),0,wall,.22,.18,d+.45);
  }
  const eave=floor+wall-.08,rise=h-wall+.08;
  const pitch=Math.atan2(rise,b+.4);
  if(thatch){
    // Short-hipped ends, a dense skirt of cut straw and a bound ridge.
    add('hip',x,eave+rise*.5,z,w+.86,rise,d+.81,tone,yaw);
    timber(0,0,wall-.09,w+.88,.22,d+.83,shade(tone,.82));
    timber(0,0,h+.02,w*.34,.22,(d+.81)*.25,shade(tone,.69));
    for(const end of [-1,1]){
      timber(w*.13*end,0,h+.13,.12,.12,(d+.81)*.27);
    }
  }else{
    add('gable',x,eave+rise/2,z,w+.76,rise,d+.8,tone,yaw);
    timber(0,0,h,w+.97,.14,.26,shade(tone,1.49));
    for(const end of [-1,1]){
      // Close the loft with receding boards and expose the two rafters.
      for(let j=0;j<8;j++){
        timber(end*a,0,wall-.08+rise*(j+.5)/8,.14,rise/8+.02,(d+.7)*(1-(j+1)/8)+.03,log);
      }
      timber(end*(a+.095),0,wall+.24*rise,.16,.46*rise,.53,bark);
      for(const side of [-1,1]){
        timber(end*(a+.23),side*(b+.4)*.5,wall-.08+rise*.5,
          Math.hypot(rise,b+.4)+.35,.16,.16,oak,-right,-side*pitch);
      }
    }
  }
  const [cx,cz]=point(w*.27,-d*.17);
  add('block',cx,floor+h*.51,cz,.51,h*1.17,.55,slate,yaw);
  add('block',cx,floor+h*1.095,cz,.64,.17,.68,'#55504b',yaw);
  const apron=publicRoom?1.39:w<4?.72:1.02,outer=b+apron;
  timber(0,b+apron/2,.03,w+.07,.17,apron+.2,log);
  const high=wall*.96,low=wall*.8;
  for(const u of [-.46,-.18,.18,.46]){
    const bottom=Math.min(-.18,height(...point(u*w,outer))-floor-.24);
    timber(u*w,outer,(low+bottom)/2,.15,low-bottom,.15);
    if(Math.abs(u)<.3)continue;
    timber(u*w,b+apron/2,.63,.09,.1,apron);
    timber(Math.sign(u)*w*.32,outer,.63,.28*w,.1,.11);
  }
  timber(0,b+apron*.5,(high+low)/2,apron+.49,.17,w+.48,shade(tone,.75),
    -right,Math.atan2(low-high,apron));
  for(let i=0;i<2;i++){
    const v=outer+.22+.27*i;
    const bottom=Math.min(-.43,height(...point(0,v))-floor-.15);
    const top=.03-.115*i;
    timber(0,v,(bottom+top)/2,door+.35,top-bottom,.32,log);
  }
}

function croft(kit:Masonry,plan:SitePlan,[,x,z,w,d,,angle=0]:SitePlan['pieces'][number]){
  const {height,add,dry}=kit;
  const point=frame(x,z,-angle*Math.PI/180);
  const lane=plan.paths.filter(([kind])=>kind==='road');
  const clear=(u:number,v:number)=>dry(u,v)>.47 && !lane.some(([,line,width])=>
    waterLineDistance(line,u,v)<width*.5+.22);
  const a=w*.5+.21,b=d*.5+.21;
  // The gate faces up-valley. Fit each short pair of rails to the grade
  // so the enclosure can stop short of the bank or main track.
  for(const side of [-1,1])for(const end of [false,true]){
    const half=end?b:a;
    let last:Point|undefined;
    for(let i=0;i<=6;i++){
      const t=half*(i/3-1);
      const p=end?point(a*side,t):point(t,b*side);
      if(!clear(...p)||(!end&&i===3&&side===-1)){last=undefined;continue}
      const [u,v]=p,y=height(u,v);
      if(i<6)add('joinery',u,y+.34,v,.115,1.15,.115,oak,i*.25);
      if(last){
        const [sx,sz]=last,sy=height(sx,sz),length=Math.hypot(u-sx,v-sz);
        for(const h of [.32,.72])add('joinery',(u+sx)/2,(y+sy)/2+h,(v+sz)/2,
          Math.hypot(length,y-sy)+.03,.084,.092,log,-Math.atan2(v-sz,u-sx),Math.atan2(y-sy,length));
      }
      last=p;
    }
  }
  const sheaves=(x*3+z)%5;
  for(let i=0;i<sheaves;i++){
    const [u,v]=point((x%2?1:-1)*(a-.98-.16*(i%2)),b-.93-i*1.31);
    if(!clear(u,v))continue;
    const y=height(u,v),h=1.21+.15*i;
    add('round',u,y+.2,v,.98,.67,.98,'#b4813f');
    add('peak',u,y+.46+h*.5,v,1.17,h,1.17,chaff);
    add('round',u,y+h+.41,v,.062,.76,.062,oak);
  }
}

export const carvahall:SiteArchitecture={
  build(plan,kit){
    if(!plan.pieces.some(([k])=>k==='hall'))return plan;
    const pieces:SitePlan['pieces']=[];
    // Move the slate shoulder a little down-valley to clear the old road.
    for(const p of plan.pieces){
      if(p[0]==='rock'&&p[1]===33)pieces.push(['rock',33,15.6,6.3,4,2.74,-11]);
      else if(p[0]==='field'&&p[1]===38)pieces.push(['field',40,69,6,7,.16,15,p[7]]);
      else if(p[0]!=='hall'&&p[0]!=='house')pieces.push(p);
    }
    for(const p of pieces)if(p[0]==='field')croft(kit,plan,p);
    for(const p of plan.pieces){
      const [k,x,z,w,d,h,angle=0,tone]=p;
      if(k==='hall'){
        // Two long houses turn their porches toward the main road. The
        // western shingle roof faces the broad thatched one across it.
        const east=x>61;
        cabin(kit,x,z,d+.68,w*.61,h*1.42,east?-1.31:1.45,east?'#c49957':tone!,east,true);
      }
      if(k==='house'){
        // The two southern plots have barely two units of clearance
        // before the branch lane. Wrap their porches around the west.
        const turn=z>=54?-1.33:-angle*Math.PI/180;
        cabin(kit,x,z,z>=54?3.5:w*.92,d*.82,h*1.21,turn,
          x===55?'#ae8344':tone!,x===55);
      }
    }
    // Replace the seeded east-side cluster with four homes around a
    // common yard. Short paths leave the descent and the lane intact.
    for(const [x,z,yaw] of [[72,36.6,.17],[77,37.3,-.23],[82,39.65,-1.22],[74.4,43.5,1.51]]){
      cabin(kit,x,z,3.22,2.38,2.87,yaw,x>75?'#836347':'#c59b58',x<75);
    }
    const paths:SitePlan['paths']=[...plan.paths,
      ['road',[[61,40],[66,38],[72,40],[78,40.7],[81,43]],1.32,0,'#aa9068'],
      ['road',[[61,48],[56,49],[54,48],[51,47]],1,0,'#ae956b']];
    // Windbreaks between holdings and a few saplings close to the Anora.
    for(const [x,z,h] of [[53,36,4.5],[52,34,3.4],[50,48,4.6],[49,50,3],[56,61,3.6],
        [60,30,4.4],[70,31,5],[71.7,32,3],[80,34,3],[83,38,5.6],[83,44,4],
        [78,51,3.3],[76,58,4.2],[84,57,5.1],[87,62,4],[47,67,4],[47,69,3],[43,72,4]]){
      if(kit.dry(x,z)>.7)pieces.push([h>4?'pine':'tree',x,z,h*.57,h*.57,h]);
    }
    const groups=plan.groups?.filter(([kind])=>kind!=='house');
    return {...plan,pieces,groups,paths};
  }
};
