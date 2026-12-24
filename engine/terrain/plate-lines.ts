import * as THREE from 'three';
import type {Point} from '../series/atlas-types.ts';
import type {Elevation} from '../series/scene.ts';

export interface PlateLine {
  kind:'boundary'|'rampart';
  points:Point[];
  source:string;
}

// Neutral marks on an opening plate. Dashes have a dark core and a pale
// margin so they read on shaded hills without looking like a journey.
export function strokePlate(ctx:CanvasRenderingContext2D,lines:PlateLine[]){
  ctx.save();
  ctx.lineJoin='round';
  for(const {points,kind} of lines){
    const wall=kind==='rampart';
    ctx.setLineDash(wall?[]:[3.25,2.2]);
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(const p of points.slice(1))ctx.lineTo(...p);
    ctx.strokeStyle=wall?'#243640':'#f8e3abbb';
    ctx.lineWidth=wall?2.05:1.65;
    ctx.stroke();
    ctx.strokeStyle=wall?'#e4f1eb':'#654327';
    ctx.lineWidth=wall?1.1:.88;
    ctx.stroke();
  }
  ctx.restore();
}

// Sample in the same chart frame as the ink. March along the line in
// short spans so a crossing or cliff does not bury the whole parapet.
export function rampart(lines:PlateLine[],origin:Point,scale:number,dry:Elevation,height:Elevation){
  const pos:number[]=[],colors:number[]=[];
  const face=(a:number[],b:number[],c:number[],d:number[],color:string)=>{
    const ink=new THREE.Color(color);
    for(const point of [a,b,c,c,d,a]){
      pos.push(...point);
      colors.push(ink.r,ink.g,ink.b);
    }
  };
  const half=.17/scale,h=1.16/scale;
  for(const line of lines){
    if(line.kind!=='rampart')continue;
    for(let i=1;i<line.points.length;i++){
      const [x,z]=line.points[i-1],[u,v]=line.points[i];
      const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
      const n=Math.ceil(len/.16);
      const a=dz*half/len,b=-dx*half/len;
      let last:number[][]|undefined;
      for(let j=0;j<=n;j++){
        const east=(x-origin[0]+dx*j/n)/scale,south=(z-origin[1]+dz*j/n)/scale;
        if(dry(east,south)<half){last=undefined;continue}
        const apex=height(east,south)+h;
        const top=(s:number)=>[east+a*s,apex,south+b*s];
        const foot=(s:number)=>[east+a*s,height(east+a*s,south+b*s)-.4,south+b*s];
        const current=[foot(-1),top(-.64),top(.64),foot(1)];
        if(last){
          face(last[0],last[1],current[1],current[0],'#92afb9');
          face(last[1],last[2],current[2],current[1],'#e5f0ed');
          face(last[2],last[3],current[3],current[2],'#aac2c7');
        }
        last=current;
      }
    }
  }
  if(!pos.length)return;
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const barrier=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.82}));
  barrier.name='Printed barrier';
  barrier.castShadow=barrier.receiveShadow=true;
  return barrier;
}
