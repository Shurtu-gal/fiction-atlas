import {shade,type Masonry,type Dye} from '../../assets/architecture/structure.ts';

const slate='#253040',oak='#4c3429',iron='#2b2425',frost='#d0dce7';
const tau=Math.PI*2;

// The square keep rises through the hall roofs. Deep splays, a projecting
// watch chamber and a steep folded cap make it legible against pale ice.
// The narrower projecting stair turret retains the circular silhouette.
function commandTower({add,height}:Masonry,x:number,z:number,w:number,h:number){
  const foot=height(x,z),eaves=foot+h+2.19,half=w*.45;
  const stone='#4c4848',ash='#635b58',mortar='#81756b',black='#201d23';
  function course(y:number,width:number,rise:number,tone:Dye){
    add('block',x,y,z,width,rise,width,tone);
  }
  course(foot+1.03,w+.24,4.21,stone);
  course(foot+3.1,w+.29,.36,ash);
  course((foot+2+eaves)/2,w*.9,eaves-foot-2,stone);
  course(eaves-2.51,w*.97,.29,ash);
  course(eaves-2.26,w*1.009,.19,mortar);
  course(eaves-1.13,w,2.19,shade(ash,.83));
  course(eaves-.07,w*1.07,.31,ash);
  for(let side=0;side<4;side++){
    const a=side*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
    const face=(kind:Parameters<Masonry['add']>[0],u:number,y:number,v:number,
      width:number,rise:number,depth:number,dye:Dye,tilt=0)=>{
      add(kind,x+c*u+s*v,y,z-s*u+c*v,width,rise,depth,dye,a,tilt);
    };
    for(const hand of [-1,1]){
      // Large staggered quoins and small lancets under dressed lintels.
      for(let j=0;j<11;j++){
        const wide=(side+j)%2===0;
        face('block',hand*(half-(wide?.32:.16)),foot+3.52+j*.559,half,
          wide?.79:.49,.532,.17,shade(ash,.85+.36*Math.cos(j*1.74+side)));
      }
      for(const y of [foot+4.52,foot+7.61]){
        const u=hand*.93;
        face('block',u,y,half,.37,1.14,.11,black);
        face('block',u,y-.64,half,.62,.13,.27,mortar);
        if(hand===-1 && y>foot+6)face('pane',u,y,half+.062,.12,.85,.04,'#b56636');
        face('block',u,y+.66,half,.66,.19,.19,ash);
      }
    }
    for(let j=-2;j<=2;j++){
      face('block',j*.935,eaves-2.81,half+.08,.41,.54,.36,ash);
      face('block',j*.935,eaves-2.61,half+.19,.54,.23,.39,mortar);
      face('joinery',j*1.05,eaves-.21,half+.33,.17,.29,.98,oak);
    }
    for(let j=-1;j<=1;j++){
      const u=j*1.16;
      face('block',u,eaves-1.28,w*.5,.63,1.43,.13,black);
      face('vault',u,eaves-.72,w*.506,.82,.51,.23,ash);
      if((side+2*j)%3!==0)face('pane',u,eaves-1.36,w*.515,.38,.99,.03,'#d88746');
      face('joinery',u,eaves-1.28,w*.521,.072,1.39,.08,oak);
      face('joinery',u,eaves-1.4,w*.522,.59,.079,.082,oak);
      face('block',u,eaves-2,w*.51,.93,.16,.4,mortar);
      face('block',u,eaves-1.89,w*.537,.86,.09,.25,frost);
    }
    face('joinery',0,eaves+.08,half+.45,w*1.14,.23,.38,black);
    face('joinery',0,eaves+.226,half+.48,w*1.18,.09,.25,frost);
  }
  // A bellcast skirt beneath the steeper upper pitch. The hip profile has
  // a short flat ridge, finished with a weather vane and iron finials.
  add('hip',x,eaves+.61,z,6.23,1.02,6.23,'#28313a');
  add('hip',x,eaves+2.35,z,5.13,3.75,5.13,slate);
  course(eaves+4.22,1.18,.17,iron);
  add('hip',x,eaves+4.56,z,1.38,.61,1.38,slate);
  add('round',x,eaves+4.99,z,.087,1.59,.087,iron);
  add('dome',x,eaves+5.64,z,.26,.29,.26,'#b28c59');
  add('joinery',x+.25,eaves+5.37,z,1.28,.071,.084,iron);
  const east=x+2.08,south=z+1.51;
  add('round',east,foot+4.48,south,2.47,9.92,2.47,ash);
  for(const [d,y,h] of [[2.64,8.55,.18],[2.77,8.79,.25],[2.95,9.31,1.02],[3.05,9.86,.18]]){
    add('round',east,foot+y,south,d,h,d,y>9?ash:mortar);
  }
  add('peak',east,foot+11.18,south,3.31,2.63,3.31,slate);
  add('round',east,foot+12.5,south,.092,.76,.092,iron);
  for(let i=0;i<9;i++){
    const a=(i+.5)*tau/9,s=Math.sin(a),c=Math.cos(a);
    add('joinery',east+1.45*s,foot+9.34,south+1.45*c,.39,.59,.16,black,a);
    if(i>6 || i<3)add('block',east+1.21*s,foot+4.47+i*.41,south+1.21*c,.21,.71,.15,black,a);
  }
  // Covered walk from the solar to the great hall.
  add('block',x-3.4,foot+2.92,z-1.12,3.91,6.27,2.74,ash);
  add('pediment',x-3.4,foot+6.71,z-1.12,4.06,1.83,2.74,oak);
  add('gable',x-3.4,foot+6.71,z-1.12,4.49,1.85,3.43,slate);
  for(let j=0;j<3;j++)add('joinery',x-2.7-j*.72,foot+4.89,z+.24,.44,.91,.12,iron);
}

function squareTower({height,add,ground}:Masonry,x:number,z:number,w:number,h:number,east:boolean){
  const y=height(x,z),top=y+h,r=w/2;
  const stone=east?'#73685f':'#655f60';
  add('block',x,y+h*.5-.36,z,w,h+.72,w,stone);
  add('block',x,y+.8,z,w+.56,2.58,w+.56,shade(stone,.73));
  add('block',x,y+2.05,z,w+.69,.24,w+.69,'#948674');
  add('block',x,top-1.39,z,w+.31,.21,w+.31,'#584f50');
  add('block',x,top-.39,z,w+.88,.98,w+.88,shade(stone,1.21));
  add('block',x,top+.13,z,w+.93,.13,w+.93,frost);
  for(let k=0;k<4;k++){
    const a=k*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
    function course(u:number,v:number,level:number,width:number,rise:number,depth:number,tint:Dye){
      add('block',x+c*u+s*v,level,z-s*u+c*v,width,rise,depth,tint,a);
    }
    for(let j=-2;j<=2;j++){
      course(j*w*.21,r+.15,top-1.06,.39,.67,.48,'#695f5f');
      course(j*w*.21,r+.25,top-.92,.47,.21,.52,'#897968');
      if(!east && k===0 && j===-1)continue;
      course(j*(w+.24)*.2,r+.22,top+.53,w*.135,.93,.48,'#918785');
      course(j*(w+.24)*.2,r+.22,top+1.04,w*.149,.17,.54,frost);
    }
    for(const side of [-1,1]){
      const u=w*.436*side;
      course(u,r,y+h*.43,.62,h*.97,.39,'#8d8380');
      for(let j=0;j<h-1.3;j+=.93){
        course(u,r+.17,y+j,.66,.42,.11,shade(stone,1.1+.35*Math.sin(j+k)));
      }
      for(const q of [.34,.62,.775]){
        const b=w*.205*side,level=y+h*q;
        course(b,r,level,.46,h*.12,.13,'#191922');
        course(b,r+.06,level-h*.063,.71,.145,.31,'#998975');
        course(b,r+.06,level+h*.066,.66,.18,.25,'#83765f');
        if(q>.7 && k%2===0)add('pane',x+c*b+s*(r+.07),level,z-s*b+c*(r+.07),
          .22,h*.092,.04,'#eea457',a);
      }
    }
  }
  add('vault',x,y+1.77,z+r+.13,2.2,1.36,.54,'#948879');
  add('joinery',x,y+1.07,z+r,1.81,2.28,.17,iron);
  if(east){
    // A covered hatch on the rear of the flat fighting platform.
    add('block',x+.51,top+.96,z-.85,2.1,1.68,1.72,stone);
    add('hip',x+.51,top+2.31,z-.85,2.59,1.26,2.27,slate);
    add('joinery',x+.5,top+.79,z,.97,1.28,.19,oak);
    add('round',x-1.46,top+2.07,z-1.36,.15,4.14,.15,iron);
    // Sew the folds together along shared edges. The fork opens out
    // towards the fly, with a continuous hoist tied to the mast.
    const point=(t:number,v:number):[number,number,number]=>[
      x-1.46+2.98*t,top+3.42-.32*t+.11*Math.sin(t*8)+v,
      z-1.36+.31*Math.sin(6.72*t)];
    for(let j=0;j<13;j++){
      const a=j/13,b=(j+1)/13;
      for(const side of [-1,1]){
        const fork=(t:number)=>side*.49*Math.max(0,(t-.64)/.36);
        ground.panel(0x141922,point(a,fork(a)),point(b,fork(b)),point(b,.64*side),point(a,.64*side));
      }
    }
  }else{
    // The low western tower has timber hoarding and a pitched cap.
    add('joinery',x,top+.91,z,w+.22,1.41,w+.22,oak);
    add('hip',x,top+2.66,z,w+1.76,2.86,w+1.76,slate);
    add('joinery',x,top+4,z,1.7,.37,1.7,iron);
    add('hip',x,top+4.6,z,2.14,1.11,2.14,slate);
    for(const side of [-1,1]){
      for(let j=-2;j<=2;j++){
        add('joinery',x+j,top+1.16,z+side*(r+.13),.61,.46,.19,iron);
        add('joinery',x+side*(r+.13),top+1.16,z+j,.19,.46,.61,iron);
      }
    }
  }
}

export function watchTower(kit:Masonry,x:number,z:number,w:number,h:number){
  if(x===54)commandTower(kit,x,z,w,h);
  else squareTower(kit,x,z,w,h+(x===77?2.6:-1.03),x===77);
}
