import {shade,type Masonry,type Dye} from '../../assets/architecture/structure.ts';
import type {SitePlan} from '../../engine/series/site-plan.ts';
import {paperNoise,fleck} from '../../engine/terrain/engraving.ts';

type Cottage=[number,number,number,number,number,number];
const oak='#503629',lintel='#362522',slate='#343743',snow='#d7e3ec';
// Mole's Town is on the continuation of the road south of the local sheet.
// These are the exposed portions of the buildings. The inn, stores and
// cluster of covered cellar entrances are an illustrative arrangement.
const cottages:Cottage[]=[
  [49,96.5,5.1,3.6,2.15,-11],[43.2,101.1,5.4,3.9,1.74,-42],
  [53.4,101.6,8.8,5.1,3.48,12],[47.2,109,6.2,4,1.79,-33],
  [52.9,113.2,4.5,3.2,1.98,-55],[41,111.8,4.3,3.4,1.63,2],
  [66.7,97.5,5.6,4.1,2.47,44],[71.8,103.1,5.1,3.6,1.72,16],
  [65.8,107.3,5.7,4.5,1.88,75],[70.2,113.8,5.5,3.5,2.22,118],
  [63.6,116.4,5.8,4.1,2.41,32],[52.7,121.8,4.4,3.7,1.6,-33],
];

export function villageClearing(x:number,z:number){
  if(z<89||z>128)return false;
  if(z>97 && z<120 && x>48 && x<69)return true;
  return cottages.some(([u,v,w,d])=>(x-u)**2+(z-v)**2<(.54*Math.hypot(w,d)+1.36)**2);
}

function home({height,add,ground}:Masonry,[x,z,w,d,h,turn]:Cottage){
  const a=-turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a),y=height(x,z);
  function put(part:Parameters<Masonry['add']>[0],u:number,k:number,v:number,
      width:number,rise:number,depth:number,tone:Dye,spin=0,tilt=0){
    add(part,x+c*u+s*v,y+k,z-s*u+c*v,width,rise,depth,tone,a+spin,tilt);
  }
  const inn=h>3, dug=h<2, edge=d/2;
  const wood=shade(oak,1.2+paperNoise(x,z)),stone=shade('#665d57',.9+.33*Math.sin(x));
  const rise=dug?1.03:d*(inn?.52:.41);
  // Wind-carved snow banks taper into the actual parent hillside. The
  // ridge curls down the back of a buried room, clear of the entrance.
  type Point=[number,number,number];
  function bank(hand:number){
    let last:Point[]=[];
    for(let j=0;j<=13;j++){
      const t=j/13,v=(1.44*t-.79)*d;
      const p=Math.sin(Math.PI*t)**.68, offset=fleck(j,Math.round(z))-.5;
      const ring:Point[]=[];
      for(const [across,crest] of [[-.6,.76],[.07,1],[.37,.76],[.77,.23],[1,0]]){
        const u=hand*(w*.46+across*(dug?3.11:1.55)*(.71+.52*p+offset*.44));
        const east=x+c*u+s*v,south=z-s*u+c*v;
        const base=height(east,south);
        ring.push([east,base-.18+p*crest*(dug?h*1.36:1.02)*(.94+offset*.32),south]);
      }
      if(j)for(let i=1;i<ring.length;i++){
        const tint=i===1?0x78889b:i===2?0xb6c6d6:i===3?0xc7d6e0:0xa4b6c9;
        ground.panel(tint,last[i-1],last[i],ring[i],ring[i-1]);
      }
      last=ring;
    }
  }
  bank(1);bank(-1);
  put('block',0,h*.5-.55,0,w,h+1.1,d,stone);
  put('joinery',0,h-.21,0,w+.32,.46,d+.33,lintel);
  if(dug){
    // Windpack follows the banks of the earth roof. Leave its sill and
    // chimney exposed, with a deep reveal in the snow on either side.
    put('hip',0,h+.49,0,w+.79,1.22,d+.68,'#524939');
    for(const hand of [-1,1]){
      put('block',hand*.92,.27,edge+.45,.53,1.56,1.72,stone);
      put('block',hand*.92,1.04,edge+.45,.62,.17,1.77,snow);
    }
  }else{
    put('pediment',0,h+rise*.37,0,w,rise*.89,d,wood);
    put('gable',0,h+rise*.44,0,w+.99,rise,d+.94,slate);
    put('joinery',0,h+rise*.937,0,w+1,.16,.25,snow);
  }
  const chimney=w*(Math.cos(z)<0?-.28:.28),flue=h+rise+.65+.37*Math.sin(x);
  put('block',chimney,(h+flue)/2-.32,-.56,.68,flue-h+.71,.78,stone);
  put('block',chimney,flue,-.56,.82,.23,.91,lintel);
  put('block',chimney,flue+.16,-.56,.81,.11,.88,snow);
  put('joinery',chimney,flue+.22,-.56,.41,.05,.51,'#201c1c');
  put('joinery',0,.8,edge,1.48,2.18,.41,lintel);
  put('joinery',0,.75,edge+.21,1.08,1.99,.12,wood);
  for(const j of [.33,1.32])put('joinery',0,j,edge+.31,1.04,.11,.11,lintel);
  put('pediment',0,2.13,edge+.19,2.21,.78,1.89,wood,Math.PI*.5);
  put('gable',0,2.18,edge+.29,2.39,.89,2.46,slate,Math.PI*.5);
  for(const hand of [-1,1]){
    put('joinery',hand*.77,.72,edge+.97,.19,2.21,.18,lintel);
    const u=w*hand*.33,k=inn?1.83:1.09;
    put('joinery',u,k,edge,.94,.86,.34,lintel);
    put('pane',u,k,edge+.18,.71,.57,.051,inn?'#ffad50':'#d58041');
    put('joinery',u,k,edge+.23,.069,.71,.082,oak);
    put('joinery',u,k+.01,edge+.23,.81,.076,.082,oak);
    put('joinery',u*.8,k,-edge,.76,.82,.22,lintel);
    put('joinery',u*.8,k-.38,-edge-.12,.91,.11,.31,snow);
    if(!dug){
      put('joinery',0,h*.55,-edge,.2,h,.17,wood);
      put('joinery',u*.65,h*.42,-edge,Math.hypot(w*.38,h*.81),.17,.22,wood,0,hand*.72);
      put('joinery',hand*w*.502,h+rise*.26,0,.17,rise*.92,.19,lintel);
      put('joinery',hand*w*.502,h-.15,0,.21,.25,d+.67,lintel);
      put('joinery',hand*w*.502,h*.6,0,.19,.73,.89,lintel);
      put('pane',hand*(w*.5+.115),h*.61,0,.048,.5,.5,'#da8544');
    }
    if(inn){
      put('joinery',u+hand*.68,h*.5,edge+.13,.19,h,.24,wood);
      put('joinery',u-hand*.99,h*.62,edge+.13,.2,h*.51,.18,wood,0,-hand*.71);
      put('pediment',u,h+.82,edge-.86,2.27,1.57,2.1,wood,Math.PI*.5);
      put('gable',u,h+.87,edge-.88,2.84,1.68,2.71,slate,Math.PI*.5);
      put('joinery',u,h+.51,edge+.23,.73,.81,.15,oak);
      put('pane',u,h+.53,edge+.32,.48,.62,.07,'#e98d41');
      put('joinery',u,h+.51,edge+.39,.068,.74,.05,lintel);
    }
  }
}

export function village(kit:Masonry):SitePlan['paths']{
  for(const house of cottages)home(kit,house);
  // Roadside hitching rails and marker posts. Vary each span with the
  // terrain, leaving the branches to the cellars open.
  for(const [x,z,count,bearing] of [[63,84,5,.1],[58,98,3,-.12],[64,101,3,-.24],
    [61.1,112,6,-.19],[50,114,3,.15],[56,129,4,.27]]){
    const dx=1.71*Math.sin(bearing),dz=1.71*Math.cos(bearing);
    for(let i=0;i<count;i++){
      const u=x+i*dx,v=z+i*dz,y=kit.height(u,v);
      kit.add('joinery',u,y+.55,v,.23,1.67,.22,lintel);
      kit.add('block',u,y+1.42,v,.29,.13,.29,snow);
      if(i){
        const prev=kit.height(u-dx,v-dz),slope=Math.atan2(y-prev,1.71);
        for(const k of [.42,1.04])kit.add('joinery',u-dx/2,(y+prev)/2+k,v-dz/2,
          1.8,.12,.12,oak,bearing-Math.PI/2,slope);
      }
    }
  }
  return [
    ['road',[[60,90],[60.4,94],[61.45,98],[61.84,101],[61.4,104],[59.9,108],[58.3,112.7],
      [57.9,118],[58.1,124],[59.7,133],[60.5,143],[59.1,157],[57,165],[56.3,175],[57,184],
      [60,201],[61.5,229],[60,260]],2.44,0,'#86786f'],
    ['road',[[61,104.7],[57,106.6],[51.5,106],[46.9,104],[44,104.2]],1.61,0,'#948478'],
    ['road',[[52.3,106],[50,110],[45,113.7],[41,114.1]],1.09,0,'#8a7d79'],
    ['road',[[58.6,112],[62,111.2],[65.5,111.1],[69,110],[71,106]],1.19,0,'#9c8d7c'],
  ];
}
