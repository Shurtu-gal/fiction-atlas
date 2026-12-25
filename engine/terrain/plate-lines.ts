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

// A barrier can reach beyond the local terrain. Its shadow must fade
// with the same apron as the receiving surface at the edge of the sheet.
export function fadeRampartShadow(material:THREE.MeshStandardMaterial){
  const key=material.customProgramCacheKey(),prior=material.onBeforeCompile;
  material.customProgramCacheKey=()=>key+'/rampart-shadow';
  material.onBeforeCompile=(shader,renderer)=>{
    prior.call(material,shader,renderer);
    const lights=THREE.ShaderChunk.lights_fragment_begin.replace(
      'directionalLightShadow.shadowIntensity,',
      'directionalLightShadow.shadowIntensity * smoothstep(0.,.72,paperCoverage),');
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',lights);
  };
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
        const flank=(s:number,r:number,depth:number)=>{
          const reach=s*(r+.044*Math.sin(65*t+3*depth)+.05*Math.cos(t*13+depth*9));
          return [east+a*reach,apex-h*(depth+.049*(grain-.5)+.028*Math.cos(19*t+depth)),south+b*reach];
        };
        const current=[foot(-1),flank(-1,.89,.86),flank(-1,.79,.59),flank(-1,.71,.14),flank(-1,.69,.039),
          top(-.66),top(.66),flank(1,.69,.039),flank(1,.71,.14),flank(1,.79,.59),flank(1,.89,.86),foot(1)];
        if(last){
          const clear=grain>.9?'#cce7f0':grain>.13?'#c5e3f1':'#bcd9e9';
          const facets=['#6b8ba5','#82abc5','#a1c8da',clear,'#d9f2f7','#f1fbfb','#d9f2f7',clear,'#9ac7e4','#7aa0bf','#587f9c'];
          for(let k=0;k<facets.length;k++)face(last[k],last[k+1],current[k+1],current[k],facets[k]);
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
  const ice=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.69,emissive:0x253d52});
  ice.onBeforeCompile=shader=>{
    // Keep crevices stationary in chart space on adjacent terrain sheets.
    shader.uniforms.iceFrame={value:new THREE.Vector3(origin[0],origin[1],scale)};
    const varying='varying vec3 vIce;\n';
    shader.vertexShader=varying+'uniform vec3 iceFrame;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vIce=position*iceFrame.z+vec3(iceFrame.x,0.,iceFrame.y);
    `);
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float x=vIce.x+.18*vIce.z+.022*sin(3.3*vIce.y+vIce.x*4.)+.007*sin(vIce.y*12.+vIce.x*22.);
      float strut=sin(x*34.)*.31+sin(x*87.)*.22+.22*cos(119.*x+3.8*vIce.y);
      float vein=abs(fract(x*4.2+.23*sin(21.*x))-0.5);
      float line=1.-smoothstep(.014,.04+fwidth(x)*4.2,vein);
      float strength=1.-smoothstep(.013,.061,fwidth(x));
      diffuseColor.rgb*=1.+strength*(.41*strut-.31*line);
      diffuseColor.rgb+=vec3(.08,.16,.22)*smoothstep(.14,.72,strut)*strength;
    `);
  };
  const barrier=new THREE.Mesh(geo,ice);
  barrier.name='Printed barrier';
  barrier.castShadow=barrier.receiveShadow=true;
  return barrier;
}
