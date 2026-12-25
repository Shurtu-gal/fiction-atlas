import {portal,shade,type Dye,type Masonry,type SiteArchitecture} from '../../assets/architecture/structure.ts';
import {turret} from '../../assets/architecture/turret.ts';
import type {Point} from '../../engine/series/atlas-types.ts';
import type {SitePlan} from '../../engine/series/site-plan.ts';

type Piece=SitePlan['pieces'][number];
type Path=SitePlan['paths'][number];
const sides=[-1,1],iron='#252729',oak='#594333',turn=Math.PI/180;

// A local X axis along the ridge or span. Sills and galleries keep a single
// absolute elevation even on the very steep fall across the Eyrie.
function frame({add}:Masonry,x:number,z:number,yaw:number){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return (kind:Parameters<Masonry['add']>[0],u:number,y:number,v:number,
      w:number,h:number,d:number,tint:Dye,spin=0,tilt=0)=>
    add(kind,x+u*c+v*s,y,z-u*s+v*c,w,h,d,tint,yaw+spin,tilt);
}

function run(kit:Masonry,[x,z]:Point,[endX,endZ]:Point){
  const dx=endX-x,dz=endZ-z;
  return {put:frame(kit,x+dx/2,z+dz/2,-Math.atan2(dz,dx)),length:Math.hypot(dx,dz)};
}

// Bond adjoining runs into their corner towers. Keep the wall walk behind
// the parapet and return each buttress into the deeper earth below the walk.
function curtains(plan:SitePlan,kit:Masonry,arcade=false){
  const stone=plan.colors.stone,cap=shade(stone,1.24);
  return plan.paths.filter(([kind,points,w,h])=>{
    if(kind!=='wall')return true;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],{put,length}=run(kit,a,b);
      const levels=[kit.height(...a),kit.height(...b),kit.height((a[0]+b[0])/2,(a[1]+b[1])/2)];
      const y=Math.max(...levels)+h,foot=Math.min(...levels)-1;
      const n=Math.ceil(length/(arcade?1.6:1.28));
      put('block',0,(y+foot)/2,0,length+.34,y-foot,w,stone);
      put('block',0,y-.61,0,length+.32,.23,w+.32,shade(stone,.74));
      put('block',0,y-.28,0,length+.33,.35,w+.42,cap);
      put('block',0,y-.04,0,length+.28,.16,w+.23,shade(stone,.56));
      for(const sign of sides){
        const edge=sign*(w*.5-.06);
        put('block',0,y+.15,edge,length+.32,.51,.39,stone);
        for(let j=0;j<n;j++){
          const u=length*((j+.5)/n-.5);
          if(arcade){
            put('vault',u,y+1.84,edge,length/n+.012,.83,.31,stone);
            put('round',u-length/n*.5,y+.86,edge,.21,1.5,.21,cap);
          }else{
            put('block',u,y+.69,edge,length/n*.58,.61,.5,cap);
            put('block',u,y-.9,edge,.36,.64,.79,stone);
            if(j%3===1)put('block',u,(y+foot-1)/2,edge,.61,y-foot-1,.93,shade(stone,.91));
          }
        }
      }
      if(arcade){
        put('block',0,y+2.34,0,length+.22,.22,w+.68,cap);
        put('hip',0,y+2.81,0,length+.31,.81,w+.87,'#607689');
      }
    }
    return false;
  });
}

// The paired keeps and watches at the Twins have square wall walks.
// At Pyke deeper pilasters tie the same construction into the stacks.
function stronghold(kit:Masonry,[kind,x,z,w,d,h,angle=0,tint]:Piece,stone:Dye,roof:Dye,coastal=false){
  const yaw=-angle*turn,put=frame(kit,x,z,yaw),keep=kind==='keep';
  const wall=tint??stone,trim=shade(wall,1.32),floor=kit.height(x,z),top=floor+h;
  const foot=coastal?-.4:floor-1.5;
  put('block',0,(top+foot)/2,0,w,top-foot,d,wall);
  put('block',0,(foot+floor+1)/2,0,w+.42,floor+1-foot,d+.42,shade(wall,.75));
  put('block',0,top-.6,0,w+.61,.46,d+.61,wall);
  put('block',0,top-.28,0,w+.78,.21,d+.78,trim);
  put('block',0,top-.15,0,w+.32,.14,d+.32,shade(wall,.44));
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,span=i%2?d:w,reach=(i%2?w:d)/2;
    const face=frame(kit,x+Math.sin(a+yaw)*reach,z+Math.cos(a+yaw)*reach,a+yaw);
    const n=Math.round(span/1.15);
    face('block',0,top+.06,.11,span+.53,.48,.35,wall);
    for(let j=0;j<n;j++){
      const u=span*(j/n-.5);
      face('block',u,top+.57,.11,.66,.64,.52,trim);
      face('block',u,top-1,0,.3,.58,.67,shade(wall,.84));
    }
    for(const side of sides){
      face('block',side*(span/2-.41),(foot+top-1)/2,0,.53,top-foot-1,coastal?.99:.63,shade(wall,.9));
    }
    if(keep&&(coastal?i%2===1:i%2===0)){
      face('block',0,floor+1.07,.04,1.35,2.37,.2,oak);
      face('vault',0,floor+2.02,.09,1.87,.95,.42,trim);
      for(const side of sides){
        face('block',side*.78,floor+.69,.08,.22,1.84,.38,trim);
        face('block',0,floor+1+side*.46,.16,1.36,.1,.09,iron);
      }
    }
    const bays=span>8?5:span>4.7?3:1;
    for(let j=0;j<bays;j++){
      const u=(j-(bays-1)/2)*span*.71/bays;
      for(const y of keep?[top-2.35,top-4.82]:[top-2.2]){
        face('block',u,y,.01,keep?.59:.27,1.18,.13,iron);
        face('block',u,y-.61,.04,keep?.97:.55,.17,.4,trim);
        if(keep)face('block',u,y,.04,.11,1.23,.19,trim);
      }
    }
  }
  if(keep){
    const rise=coastal?2.83:1.72;
    put('hip',0,top+rise*.5-.12,0,w-.56,rise,d-.54,roof);
    put('block',0,top+rise-.1,0,w*.22,.2,d*.23,shade(roof,.74));
    for(const side of sides){
      put('block',side*w*.31,top+.85,-d*.25,.67,2.25,.82,wall);
      put('block',side*w*.31,top+1.97,-d*.25,.88,.26,1,trim);
    }
  }
}

function gate(kit:Masonry,x:number,z:number,yaw:number,w:number,d:number,stone:Dye,roof:Dye){
  const put=frame(kit,x,z,yaw);
  const sill=portal(kit,x,z,yaw,w,d,2.3,1.65,stone);
  put('block',0,sill+1.32,0,w,2.66,d,stone);
  put('block',0,sill+.12,0,w+.29,.29,d+.47,shade(stone,1.32));
  for(const sign of sides){
    const face=sign*d/2;
    put('vault',0,sill-.83,face,w+.12,1.7,.46,shade(stone,1.16));
    for(const j of [-1,0,1]){
      put('block',j*w*.24,sill+1.41,face,.38,1.12,.18,iron);
      put('block',j*w*.24,sill+2.29,face,.52,.6,.83,shade(stone,.85));
    }
  }
  put('block',0,sill+2.71,0,w+.67,.3,d+.74,shade(stone,1.26));
  put('hip',0,sill+3.67,0,w+.8,1.73,d+.95,roof);
}

// White lanterns with open, vaulted top floors. Each gallery column bears
// on the corbel table below it. The roof is narrower than the lower shaft.
function lantern(kit:Masonry,[,x,z,w,,h]:Piece,stone:Dye){
  const r=w*.36,y=kit.height(x,z),top=y+h-2.35,trim='#fff9e9',lead='#526b83';
  const put=frame(kit,x,z,0);
  const drum=(level:number,height:number,radius:number,color:Dye)=>
    put('round',0,level,0,2*radius,height,2*radius,color);
  drum((top+y-2)/2,top-y+2,r,stone);
  drum(y+2.17,8.34,r*1.2,shade(stone,.88));
  drum(y+6.33,.37,r*1.29,trim);
  drum(top-.72,.34,r*1.13,shade(stone,.79));
  drum(top-.24,.55,r*1.23,trim);
  drum(top+.04,.09,r*1.1,shade(stone,.44));
  for(let i=0;i<12;i++){
    const a=(i+.5)*Math.PI/6,s=Math.sin(a),c=Math.cos(a);
    const put=frame(kit,x+s*r*.96,z+c*r*.96,a);
    put('block',0,top-1.18,0,.29,.95,.64,trim);
    if(i%2===0){
      put('block',0,y+2.4,r*.2,.36,8.55,.5,trim);
      for(const v of [top-2.95,top-5.41]){
        put('block',0,v,0,.43,1.59,.13,'#37414f');
        put('vault',0,v+.64,0,.61,.48,.23,stone);
        put('block',0,v-.82,0,.63,.13,.31,trim);
      }
    }
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const put=frame(kit,x+r*Math.sin(a),z+r*Math.cos(a),a);
    put('vault',0,top+2,0,r*.844,.83,.32,stone);
    put('round',-r*.414,top+.85,0,.22,1.7,.22,trim);
    put('round',-r*.414,top+1.52,0,.32,.21,.32,trim);
  }
  drum(top+2.51,.32,r*1.26,trim);
  const rise=h*.254;
  put('peak',0,top+2.66+rise*.5,0,r*2.16,rise,r*2.16,lead);
  put('peak',0,top+2.66+rise*.19,0,r*2.65,rise*.4,r*2.65,'#718397');
  drum(top+rise+2.87,1.37,.067,'#b9914c');
  drum(top+rise+3.4,.24,.14,'#e6ca90');
}

// Fractured slabs, keyed into the relief along their entire bottom edge.
function crag({stone,height}:Masonry,[,x,z,w,d,h,angle=0,tint]:Piece){
  for(let i=0;i<7;i++){
    const a=angle*turn+i*2.4;
    const u=x+w*.27*Math.sin(a),v=z+d*.28*Math.cos(a),y=height(u,v);
    const rise=h*(.47-i*.051);
    const edge=(j:number,upper:boolean):[number,number,number]=>{
      const t=a+j*Math.PI/3,r=(upper?.11:.26)*(.88+.22*Math.sin(3*t+x));
      const s=u+w*(r*Math.sin(t)+(upper?.04:0)),q=v+d*r*Math.cos(t);
      return [s,upper?y+rise*(.84+.27*Math.cos(t)+.15*Math.sin(2*t)):Math.min(height(s,q),y)-1.2,q];
    };
    for(let j=0;j<6;j++){
      const dye=tint??'#898789',lo=edge(j,false),hi=edge(j,true),next=edge(j+1,true);
      stone.shadedPanel(shade(dye,.43).getHex(),shade(dye,.91).getHex(),lo,edge(j+1,false),next,hi);
      stone.panel(shade(dye,.84+.07*Math.sin(i+j)).getHex(),hi,next,[u,y+rise,v]);
    }
  }
}

export const eyrie:SiteArchitecture={
  build(plan,kit){
    for(const p of plan.pieces){
      if(p[0]==='tower')lantern(kit,p,plan.colors.stone);
      if(p[0]==='rock')crag(kit,p);
    }
    return {...plan,pieces:plan.pieces.filter(p=>p[0]!=='tower'&&p[0]!=='rock'),paths:curtains(plan,kit,true)};
  }
};

export const twins:SiteArchitecture={
  build(plan,kit){
    const {stone,roof}=plan.colors;
    for(const p of plan.pieces)stronghold(kit,p,stone,roof);
    // The inner gates face one another across the river. The outer gates
    // are set on the road centreline, clear of the two flanking watches.
    for(const [x,z] of [[51.07,59.91],[76.93,28.09]])gate(kit,x,z,-39.09*turn,5.47,3.24,stone,roof);
    for(const [x,z] of [[40.42,73.03],[87.58,14.97]])gate(kit,x,z,-39.09*turn,3.86,2.53,stone,roof);
    for(const [kind,[a,b],w,h,tint] of plan.paths){
      if(kind!=='tower-bridge')continue;
      // Retain the single unsupported span and its through passage. Add
      // the projecting arch rings and a recessed roof to the Water Tower.
      const {put}=run(kit,a,b),y=(kit.height(...a)+kit.height(...b))/2+.12+h;
      const width=1.54*w;
      for(const sign of sides){
        put('vault',sign*width/2,y+.63*w,0,w*.63,w*.31,.64,tint??stone,Math.PI/2);
        for(let j=-2;j<=2;j++){
          put('block',j*1.39,y+1.64*w,sign*width/2,.43,.76,.97,shade(stone,1.26));
        }
      }
      put('hip',0,y+2.09*w,0,width*.79,.44*w,width*.79,roof);
    }
    return {...plan,pieces:[],paths:curtains(plan,kit)};
  }
};

// A three-sided upper storey above the inner curtain, with the narrow
// end pointing downriver. Only the later release has the Water Gate.
function triangle(kit:Masonry,points:Point[],wall:Dye,roof:Dye){
  const corners=points.slice(0,3),eaves=Math.max(...corners.map(p=>kit.height(...p)))+9.84;
  const peak:[number,number,number]=[39.65,eaves+3.71,62.8];
  const floor=Math.min(...corners.map(p=>kit.height(...p)))-1;
  for(let i=0;i<3;i++){
    const a=corners[i],b=corners[(i+1)%3],{put,length}=run(kit,a,b);
    put('block',0,(floor+eaves)/2,0,length,eaves-floor,1.74,wall);
    put('block',0,eaves-.25,0,length,.48,2.12,shade(wall,1.28));
    for(let j=1;j<length/1.64-1;j++){
      const u=j*1.64-length*.5;
      put('block',u,eaves-1.65,-.89,.76,1.78,.13,iron);
      put('vault',u,eaves-1.01,-.95,1.04,.68,.26,wall);
      put('block',u,eaves-2.56,-.86,1.12,.21,.52,shade(wall,1.32));
      put('block',u,eaves-1.65,-.98,.1,1.72,.16,shade(wall,1.32));
    }
    // Project the three eaves by the same factor so all ridge seams close.
    const edge=([x,z]:Point):[number,number,number]=>
      [peak[0]+(x-peak[0])*1.36,eaves-.09,peak[2]+(z-peak[2])*1.36];
    kit.stone.panel(shade(roof,1+i*.08).getHex(),edge(b),edge(a),peak);
  }
  turret(kit,...corners[2],2.92,10.83,wall,roof,.86);
}

function wheel(kit:Masonry,x:number,z:number,w:number){
  // Horizontal axle normal to the upstream wall. Two iron rims straddle
  // radial oak paddles. The bottom blades dip below the edge of the bank.
  const put=frame(kit,x,z,.26),y=kit.height(x,z)+2.47,offset=-w*.5-.82;
  put('joinery',0,y,offset+1.15,.57,.57,4.08,oak);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,c=Math.cos(a),s=Math.sin(a);
    for(const sign of sides){
      put('joinery',2.91*c,y+2.91*s,offset+sign*.53,.79,.21,.18,iron,0,a+Math.PI/2);
    }
    put('joinery',2.9*c,y+2.9*s,offset,.5,.17,1.13,shade(oak,1.32),0,a);
    if(i%3===0)put('joinery',1.4*c,y+1.4*s,offset,2.91,.19,.64,oak,0,a);
  }
}

export const riverrun:SiteArchitecture={
  build(plan,kit){
    const {stone}=plan.colors,roof='#405463';
    const detailed=plan.paths.some(([kind])=>kind==='arch');
    const inner=plan.paths.find(([kind,,,h])=>kind==='wall'&&h===7.6);
    for(const p of plan.pieces){
      const [kind,x,z,w,,h,,tint]=p;
      if(kind==='tower'){
        const innerTower=x===35.1||x===48.5;
        const mill=x===38;
        turret(kit,x,z,w,innerTower&&detailed?h+3:h+1.25,tint??stone,
          innerTower||mill||x===26.5?roof:undefined,mill?.89:.77);
        if(mill)wheel(kit,x,z,w);
      }
      if(kind==='hall'){
        if(w>7){
          if(detailed&&inner)triangle(kit,inner[1],stone,roof);
          else stronghold(kit,['keep',x,z,w,p[4],h+2,p[6]],stone,roof);
        }else{
          // The lower hall sits over the southern wall walk.
          const put=frame(kit,x,z,-(p[6]??0)*turn),y=kit.height(x,z)+7.4;
          put('block',0,y-4.45,0,w,8.9,p[4],stone);
          put('hip',0,y+.89,0,w+.78,1.83,p[4]+.86,roof);
          for(const j of [-2,-1,0,1,2]){
            put('block',j,y-1.26,p[4]/2,.44,1.44,.19,iron);
            put('block',j,y-2.04,p[4]/2,.82,.23,.47,shade(stone,1.32));
          }
        }
      }
    }
    gate(kit,25.9,66.45,Math.PI/2,4.13,3.72,stone,roof);
    // The inlet must stay navigable under the upper walk. Keep the
    // released arch and water stair below the parapet of the gatehouse.
    for(const [kind,[a,b],w,h] of plan.paths){
      if(kind!=='arch')continue;
      const {put,length}=run(kit,a,b),top=Math.max(kit.height(...a),kit.height(...b))+h+2.61;
      put('vault',0,top-1,0,length*.78,2,w*.76,stone);
      put('block',0,top+.29,0,length,.68,w*.82,shade(stone,1.18));
      for(const j of [-3,-2,-1,0,1,2,3]){
        put('block',j*1.18,top+1,-w*.36,.72,.88,.71,stone);
      }
    }
    const paths=curtains(detailed?{...plan,paths:plan.paths.filter(p=>p!==inner)}:plan,kit);
    if(detailed)paths.push(['stream',[[33,42],[34,45.7],[35,47.6],[37.1,47.1],[42,45.85],[47.3,44]],2.12,0,'#487c92']);
    return {...plan,pieces:[],paths};
  }
};

function crossing(kit:Masonry,[kind,[a,b],width,h]:Path,stone:Dye){
  const {put,length}=run(kit,a,b),y0=kit.height(...a),y1=kit.height(...b);
  if(kind==='bridge'){
    // A compression arch beneath the sloping deck, with short abutments
    // on the stacks. The skew follows the chord, not sea level.
    const angle=Math.atan2(y1-y0,length),mid=(y0+y1)*.5;
    const rise=Math.min(y0,y1)*.42;
    put('vault',0,mid-rise/2-.37,0,length,rise,width*.96,shade(stone,.79),0,angle);
    const deck=(t:number)=>y0+(y1-y0)*t+.12+Math.sin(Math.PI*t)*h*.36;
    const n=Math.ceil(length/.65);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,u=length*(t-.5),y=deck(t);
      const dy=deck((i+1)/n)-deck(i/n),tilt=Math.atan2(dy,length/n);
      const span=Math.hypot(dy,length/n)+.036,depth=.56+Math.sin(Math.PI*t)*h*.36;
      put('block',u,y-depth/2,0,span,depth,width,stone,0,tilt);
      for(const sign of sides){
        put('block',u,y+.25,sign*width*.46,span,.65,.24,shade(stone,1.17),0,tilt);
        put('block',u,y+.63,sign*width*.46,span,.16,.33,shade(stone,1.41),0,tilt);
      }
    }
    for(const s of sides){
      const y=s<0?y0:y1;
      put('block',s*length*.455,(y-.52)/2,0,length*.15,y+.29,width,stone);
    }
  }else{
    const sag=Math.min(.6,length*.05);
    for(const sign of sides){
      const offset=sign*width*.46;
      for(const side of sides){
        const y=side<0?y0:y1;
        put('joinery',side*length/2,y+.79,offset,.21,2.8,.21,oak);
      }
      // Sagging rails high above the foot ropes, with paired hangers.
      const cable=(t:number)=>y0+(y1-y0)*t+2.13-Math.sin(t*Math.PI)*(sag+.51);
      for(let j=0;j<10;j++){
        const t=j*.1,u=length*(t-.5),y=cable(t),delta=cable(t+.1)-y;
        put('joinery',u+.05*length,y+delta*.5,offset,Math.hypot(.1*length,delta)+.02,.12,.12,oak,0,Math.atan2(delta,.1*length));
        const drop=2.08-.51*Math.sin(t*Math.PI);
        put('joinery',u,y-drop*.5,offset,.076,drop,.08,oak);
      }
    }
  }
}

export const pyke:SiteArchitecture={
  build(plan,kit){
    const {stone,roof}=plan.colors;
    const pieces=plan.pieces.filter(p=>{
      const [kind,x,z,w,,h,,tint]=p;
      if(kind==='tower'){
        if(x===64)stronghold(kit,['tower',x,z,4.31,3.84,h+1.5,6],stone,roof,true);
        else{
          const outer=x>105;
          turret(kit,x,z,w,outer?h:h+1.31,tint??stone,undefined);
          if(outer){
            const y=kit.height(x,z),put=frame(kit,x,z,0);
            put('round',0,y*.5+.7,0,w*1.14,y+2,w*1.14,shade(stone,.72));
            put('round',0,y+1.88,0,w*1.17,.37,w*1.17,shade(stone,1.31));
            for(let i=0;i<8;i++){
              const a=i*Math.PI/4,r=w*.51;
              put('block',Math.sin(a)*r,y*.5+2.16,Math.cos(a)*r,.47,y+5,.76,stone,a);
            }
          }
        }
      }else if(kind==='keep'||kind==='hall'){
        stronghold(kit,['keep',x,z,w,p[4],h,p[6],tint],stone,roof,true);
      }else return true;
      return false;
    });
    gate(kit,64.75,46,Math.PI/2,2.56,2.77,stone,roof);
    for(const path of plan.paths)if(path[0]==='bridge'||path[0]==='rope')crossing(kit,path,stone);
    // The built-in bridge carries timber piles straight down to the sea.
    // Only the ropes and landing need that deck generator here.
    return {...plan,pieces,paths:curtains(plan,kit).filter(p=>p[0]!=='bridge')};
  }
};
