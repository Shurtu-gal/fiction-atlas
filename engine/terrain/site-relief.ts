import * as THREE from 'three';
import { signedDistance } from './geometry.ts';
import { paperNoise } from './chart-art.ts';
import type { SitePlan } from '../series/site-plan.ts';

type Sample=(x:number,z:number)=>number;
const {smoothstep,clamp}=THREE.MathUtils;

// Work in sheet units. A local arm of water cuts through the chart first,
// then a raised island may stand in it. Never let a valley flood dry land.
export function siteRelief(site:SitePlan,chartBank:Sample,base:number,sea:string|number) {
  const hills=(site.hills??[]).map(([x,z,w,d,h,turn=0])=>{
    const angle=turn*Math.PI/180;
    return {x,z,w,d,h,c:Math.cos(angle),s:Math.sin(angle)};
  });
  function bank(x:number,z:number){
    let distance=chartBank(x,z);
    for(const p of site.water??[])distance=Math.min(distance,-signedDistance(p,x,z));
    for(const [p] of site.islands??[])distance=Math.max(distance,signedDistance(p,x,z));
    return distance;
  }
  function groundLevel(x:number,z:number,dry:number){
    if(dry<=0)return Math.max(-2,dry*.85);
    let ground=clamp(base,1.1,13);
    for(const [p,rise] of site.islands??[]){
      if(signedDistance(p,x,z)>0){ground=rise;break}
    }
    for(const hill of hills){
      const dx=x-hill.x,dz=z-hill.z;
      const q=((dx*hill.c+dz*hill.s)/hill.w)**2+((dz*hill.c-dx*hill.s)/hill.d)**2;
      if(q<1)ground+=hill.h*(1-q)**2;
    }
    for(const [ring,rise] of site.terraces??[]){
      ground+=rise*smoothstep(signedDistance(ring,x,z),0,.85);
    }
    const grain=paperNoise(.18*x,.18*z)*.36+paperNoise(.57*x,.57*z)*.09;
    const width=site.islands?.length ? 1.25 : 4.2;
    return Math.max(.28,ground+grain)*smoothstep(dry,-.05,width);
  }
  // Cut shallow terraces underneath the larger authored buildings. Blend
  // overlapping pads and stop at the bank so a quay cannot dam its harbour.
  const pads=site.pieces.filter(([k,,,w,d])=>w*d>12 &&
    ['hall','keep','tower','rowhouse','inn','dome','house'].includes(k)).map(([,x,z,w,d,,turn=0])=>{
    const a=turn*Math.PI/180;
    return {x,z,rx:w*.51,rz:d*.51,base:groundLevel(x,z,bank(x,z)),cos:Math.cos(a),sin:Math.sin(a)};
  });
  function level(x:number,z:number){
    const dry=bank(x,z),natural=groundLevel(x,z,dry);
    if(dry<=0)return natural;
    let weighted=0,weight=0;
    for(const p of pads){
      const dx=x-p.x,dz=z-p.z;
      const edge=Math.max(Math.abs(dx*p.cos+dz*p.sin)-p.rx,Math.abs(dz*p.cos-dx*p.sin)-p.rz);
      if(edge>3.4)continue;
      const f=1-smoothstep(edge,-.2,3.4);
      weighted+=f*p.base;
      weight+=f;
    }
    if(!weight)return natural;
    return THREE.MathUtils.lerp(natural,weighted/weight,Math.min(1,weight)*smoothstep(dry,0,1.5)*.96);
  }
  const soil=new THREE.Color(site.colors.soil),meadow=new THREE.Color(site.colors.green);
  const seaColor=new THREE.Color(sea),rock=new THREE.Color(site.colors.stone);
  const sand=soil.clone().lerp(new THREE.Color('#ebd6ac'),.58);
  const paint=new THREE.Color();
  function ink(x:number,z:number,h:number){
    if(h<=0)return seaColor;
    const field=paperNoise(.077*x,.077*z),speck=paperNoise(.6*x,.6*z);
    return paint.copy(soil).lerp(meadow,clamp(.41+.43*field,0,.84))
      .lerp(rock,.8*smoothstep(h,8,17)).lerp(sand,.7*(1-smoothstep(h,0,1.25)))
      .multiplyScalar(1+.19*speck+.16*field);
  }
  return {bank,level,ink};
}

// A chart river may still run above the local water plane at the sheet edge.
// Continue its centreline on that slope and widen it into the modelled bed.
// Work from the compiled channels so this cannot invent a new connection.
export function siteChannels(water:import('./water.ts').WaterNetwork,origin:readonly number[],scale:number,
    bank:Sample,width:number,depth:number){
  const channels=water.features.flatMap(({geometry:g,bounds:b,distance})=>{
    if(g.type!=='line' || b.right+g.width<origin[0] || b.left-g.width>origin[0]+width*scale ||
        b.bottom+g.width<origin[1] || b.top-g.width>origin[1]+depth*scale)return [];
    return [{distance,radius:g.width/(2*scale)}];
  });
  return (x:number,z:number)=>{
    const edge=Math.min(x,width-x,z,depth-z);
    if(!channels.length || edge>23)return 0;
    // Increase gradually from the narrow chart line. A squared ramp
    // leaves a pinched neck just before the wide local bank.
    const grow=1-(1-Math.min(edge/20,1))**1.35;
    let ink=0;
    for(const {radius,distance} of channels){
      const fromCenter=radius-distance(origin[0]+x*scale,origin[1]+z*scale)/scale;
      const breadth=THREE.MathUtils.lerp(Math.min(.32,radius),radius,grow);
      ink=Math.max(ink,1-smoothstep(fromCenter,breadth-.28,breadth+.28));
    }
    return ink>0 && bank(x,z)<0 ? ink*(1-smoothstep(edge,18,23)):0;
  };
}
