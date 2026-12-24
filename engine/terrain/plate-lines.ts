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

// Only build a physical barrier where the close view intersects it.
// Once in view it must continue across the edge of the local mesh.
export function nearbyRamparts(strokes:PlateLine[],origin:Point,scale:number,width:number,depth:number){
  const [left,top]=origin;
  return strokes.filter(line=>line.kind==='rampart' && line.points.some(([x,z],i,points)=>{
    if(i===0)return false;
    const [u,v]=points[i-1];
    return Math.max(x,u)>=left && Math.min(x,u)<=left+width*scale &&
      Math.max(z,v)>=top && Math.min(z,v)<=top+depth*scale;
  }));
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
  const half=.225/scale,h=1.94/scale;
  for(const line of lines){
    if(line.kind!=='rampart')continue;
    for(let i=1;i<line.points.length;i++){
      const [x,z]=line.points[i-1],[u,v]=line.points[i];
      const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
      if(!len)continue;
      const n=Math.ceil(len/.16);
      const a=dz*half/len,b=-dx*half/len;
      let last:number[][]|undefined;
      for(let j=0;j<=n;j++){
        const east=(x-origin[0]+dx*j/n)/scale,south=(z-origin[1]+dz*j/n)/scale;
        if(dry(east,south)<half){last=undefined;continue}
        // Vary the face in chart space so adjoining sheets agree. The
        // top remains level enough to read as a built barrier at a distance.
        const t=x+dx*j/n;
        const grain=.5+.5*Math.sin(t*21+Math.sin(t*3.3));
        const apex=height(east,south)+h*(.997+.006*grain);
        const top=(s:number)=>[east+a*s,apex,south+b*s];
        const foot=(s:number)=>[east+a*s,height(east+a*s,south+b*s)-.4,south+b*s];
        const shoulder=(s:number)=>[east+a*s,apex-h*(.69+.07*grain),south+b*s];
        const current=[foot(-1),shoulder(-.96),top(-.66),top(.66),shoulder(.96),foot(1)];
        if(last){
          const clear=grain>.9?'#cce7f0':grain>.13?'#c5e3f1':'#bcd9e9';
          const facets=['#93bdd1',clear,'#f1fbfb',clear,'#99c4da'];
          for(let k=0;k<5;k++)face(last[k],last[k+1],current[k+1],current[k],facets[k]);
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
  const barrier=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.82,emissive:0x33485e}));
  barrier.name='Printed barrier';
  barrier.castShadow=barrier.receiveShadow=true;
  return barrier;
}
