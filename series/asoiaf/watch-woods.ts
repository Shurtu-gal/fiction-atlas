import * as THREE from 'three';
import type {Masonry} from '../../assets/architecture/structure.ts';
import {fleck,paperNoise} from '../../engine/terrain/engraving.ts';

const tau=Math.PI*2;
type Point3=[number,number,number];
const grey=new THREE.Color('#d5e4ee'),green=new THREE.Color('#214d35'),bark=new THREE.Color('#413437');

// Each whorl is made of drooping boughs. Snow sits on the ridge of each
// bough, breaking up towards the dark, low tips. Different levels overlap.
function spruce(detail:boolean){
  const p:number[]=[],color:number[]=[];
  function triangle(a:Point3,b:Point3,c:Point3,ca:THREE.Color,cb:THREE.Color,cc:THREE.Color){
    p.push(...a,...b,...c);
    color.push(...ca.toArray(),...cb.toArray(),...cc.toArray());
  }
  function at(a:number,y:number,r:number):Point3{return [Math.sin(a)*r,y,Math.cos(a)*r]}
  const root:Point3=[0,.73,0];
  for(let i=0;i<6;i++)triangle(root,at(i*tau/6,-.13,.028),at((i+1)*tau/6,-.13,.028),bark,bark,bark);
  const levels=detail?10:6;
  for(let j=0;j<levels;j++){
    const k=j/levels;
    const n=Math.round((detail?8:6)-3*k);
    const head:Point3=[0,Math.min(1,.405+.71*k),0];
    const y=.12+k*.82;
    for(let i=0;i<n;i++){
      const a=i*tau/n+2.34*j;
      const w=tau/n*(.52+.2*fleck(j,i+71));
      const r=(.227-.174*k)*(.79+.4*fleck(i,j));
      const low=y+(fleck(i+2,j)-.5)*.1;
      const tip=at(a,low,r);
      const left=at(a-w,low+.037,r*.6),right=at(a+w,low+.024,r*.64);
      const ridge=at(a,low+.099-.055*k,r*.77);
      const high=THREE.MathUtils.smoothstep(k,.62,.94);
      const half=green.clone().lerp(grey,.012+.76*high);
      const cap=green.clone().lerp(grey,.03+.31*fleck(i,j+11)**3+.46*high);
      const base=green.clone().multiplyScalar(.49+1.02*k);
      triangle(head,left,ridge,half,base,cap);
      triangle(head,ridge,right,half,cap,base);
      if(detail){
        triangle(left,tip,ridge,base,base,cap);
        triangle(tip,right,ridge,base,half,cap);
        const twig=at(a+.41*w,low-.017,r*.87);
        triangle(ridge,twig,right,cap,base,green);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geo.computeVertexNormals();
  return geo;
}

type Plant={matrix:THREE.Matrix4;tint:THREE.Color};
function scatter(name:string,geo:THREE.BufferGeometry,trees:Plant[],shadow=true){
  const mat=new THREE.MeshStandardMaterial({roughness:1,side:THREE.DoubleSide,vertexColors:geo.hasAttribute('color')});
  const mesh=new THREE.InstancedMesh(geo,mat,trees.length);
  mesh.name=name;
  for(const [i,t] of trees.entries()){
    mesh.setMatrixAt(i,t.matrix);
    mesh.setColorAt(i,t.tint);
  }
  mesh.receiveShadow=true;
  mesh.castShadow=shadow;
  mesh.computeBoundingSphere();
  return mesh;
}

export function watchWoods({height,dry,crest}:Pick<Masonry,'height'|'dry'|'crest'>){
  const group=new THREE.Group();
  group.name='Snowbound clearing';
  if(!crest)return group;
  const near:Plant[]=[],far:Plant[]=[],stones:Plant[]=[],drifts:Plant[]=[];
  const pose=new THREE.Object3D();
  let seed=813221;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function plant(list:Plant[],x:number,y:number,z:number,w:number,h:number,d:number,tint:THREE.Color){
    pose.position.set(x,y,z);
    pose.rotation.set(.047*(rand()-.5),rand()*tau,.115*(rand()-.5));
    pose.scale.set(w,h,d);
    pose.updateMatrix();
    list.push({matrix:pose.matrix.clone(),tint});
  }
  // Keep the northern clearing open. Densities fall away through a broken
  // woodland edge and small isolated trees on the two shoulders of the Gift.
  for(let i=0;i<11200;i++){
    const x=rand()*314-97,z=rand()*235-122;
    const treeLine=paperNoise(x*.029,z*.036);
    const north=z<7;
    const limit=north ? -z-1.2 : Math.hypot(x-60,(z-43)*1.26)-51;
    if(limit+treeLine*20<0 || !north && (z<25||Math.abs(x-59)<8))continue;
    const density=north?.87+.47*treeLine:.44+.98*treeLine;
    if(rand()>density || dry(x,z)<2)continue;
    const y=height(x,z);
    const h=(2.15+rand()**.7*4.87)*THREE.MathUtils.lerp(.49,1,THREE.MathUtils.smoothstep(limit,0,19));
    const w=h*((north?1.49:1.17)+rand()*.68);
    const detailed=z>-12&&Math.abs(x-60)<78;
    plant(detailed?near:far,x,y-.12,z,w,h,w,new THREE.Color(0xcededc).multiplyScalar(.56+rand()*.63));
  }
  group.add(scatter('Winter firs',spruce(true),near),scatter('Forest beyond the ice',spruce(false),far,false));
  // Glacial debris forms fans around the foot, with wind-packed drifts
  // between the stones. Clear the stair and winch landings.
  for(let i=0;i<154;i++){
    const x=rand()*145-14,edge=crest(x);
    if(!edge||x>55&&x<77)continue;
    const sign=rand()<.83?1:-1,z=edge.z+sign*(4+rand()*3.8);
    const breadth=rand()**2*2.15+.43;
    for(let j=0;j<7;j++){
      const u=x+(rand()-.5)*breadth*3.7,v=z+(rand()-.5)*breadth*1.92;
      const y=height(u,v);
      const r=breadth*(.13+rand()*.64);
      plant(stones,u,y-.17*r,v,r,rand()*r+.36*r,r*.87,
        new THREE.Color(rand()<.6?'#516073':'#889aaf').multiplyScalar(.48+.67*rand()));
      if(j<3)plant(drifts,u,y+.045*r,v,r*1.47,r*.53,r*1.02,grey);
    }
  }
  group.add(scatter('Talus',new THREE.DodecahedronGeometry(.64),stones),
    scatter('Windblown snow',new THREE.IcosahedronGeometry(.74,1),drifts));
  return group;
}
