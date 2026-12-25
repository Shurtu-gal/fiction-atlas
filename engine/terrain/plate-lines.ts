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
    if(kind==='rampart')continue;
    ctx.setLineDash([3.25,2.2]);
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(const p of points.slice(1))ctx.lineTo(...p);
    ctx.strokeStyle='#f8e3abbb';
    ctx.lineWidth=1.65;
    ctx.stroke();
    ctx.strokeStyle='#654327';
    ctx.lineWidth=.88;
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

// A screen-filtered crest preserves the bend even when the entire
// width of the crown is less than a pixel on the overview.
export function iceInk(material:THREE.MeshStandardMaterial,lines:PlateLine[],active:{value:number},origin:Point=[0,0],scale=1){
  const segments:THREE.Vector4[]=[];
  for(const line of lines)if(line.kind==='rampart')line.points.slice(1).forEach((p,i)=>{
    const [x,z]=line.points[i];
    segments.push(new THREE.Vector4(x,z,p[0]-x,p[1]-z));
  });
  if(!segments.length)return material;
  const key=material.customProgramCacheKey(),prior=material.onBeforeCompile;
  material.customProgramCacheKey=()=>key+'/ice-'+segments.length;
  material.onBeforeCompile=(s,r)=>{
    prior.call(material,s,r);
    s.uniforms.icePath={value:segments};
    s.uniforms.iceSheet={value:new THREE.Vector3(...origin,scale)};
    s.uniforms.iceBuilt=active;
    const flat=s.uniforms.cut?'(cut.z>cut.x ? 1.-iceBuilt : 1.)':'(1.-iceBuilt)';
    const varying='varying vec2 frostAt;\n';
    s.vertexShader=varying+'uniform vec3 iceSheet;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfrostAt=iceSheet.xy+position.xz*iceSheet.z;');
    s.fragmentShader=varying+`
      uniform float iceBuilt;
      uniform vec4 icePath[${segments.length}];
    `+s.fragmentShader.replace('#include <opaque_fragment>',`
      float px=max(.001,length(fwidth(frostAt))*.67);
      vec2 gap=vec2(1000.);
      for(int i=0;i<${segments.length};i++){
        vec4 line=icePath[i];
        vec2 v=frostAt-line.xy;
        vec2 off=v-line.zw*clamp(dot(v,line.zw)/max(.00001,dot(line.zw,line.zw)),0.,1.);
        if(dot(off,off)<dot(gap,gap)) gap=off;
      }
      float d=length(gap);
      float rime=sin(9.*frostAt.x+2.*sin(3.7*frostAt.x))*.5+.5*sin(22.*frostAt.x);
      float width=max(.216+.023*rime,.84*px);
      float visible=${flat}*(1.-smoothstep(.55,1.5,px));
      float band=1.-smoothstep(width-.52*px,width+.52*px,d);
      float lip=smoothstep(-.28,.48,-gap.y/width);
      vec3 ice=mix(vec3(.085,.265,.42),vec3(.86,.965,1.),lip)+.05*rime;
      outgoingLight*=1.-visible*.49*(1.-smoothstep(width,width*2.6+px,length(gap-vec2(.025,.068))));
      outgoingLight=mix(outgoingLight,ice,visible*band);
      #include <opaque_fragment>
    `);
  };
  return material;
}

// Shared vertices along the parapet prevent cracks at changes of bearing.
// Keep the crown narrow and let the foot spread into wind-scoured ice.
export function rampart(lines:PlateLine[],origin:Point,scale:number,dry:Elevation,height:Elevation){
  const pos:number[]=[],uv:number[]=[],indices:number[]=[];
  const profile=[[1.7,0],[1.06,.09],[.89,.28],[.76,.62],[.71,.92],[.61,.99],[.47,1]];
  for(const line of lines){
    if(line.kind!=='rampart')continue;
    const path:Point[]=[];
    for(let i=1;i<line.points.length;i++){
      const [x,z]=line.points[i-1],[u,v]=line.points[i];
      const n=Math.ceil(Math.hypot(u-x,v-z)/.045);
      for(let j=path.length?1:0;j<=n;j++)path.push([x+(u-x)*j/n,z+(v-z)*j/n]);
    }
    let last=-1;
    function cap(start:number,west:boolean){
      if(start<0)return;
      for(let j=0;j<profile.length-1;j++){
        const a=start+j,b=start+2*profile.length-1-j;
        if(west)indices.push(a,b,a+1,b,b-1,a+1);
        else indices.push(a,a+1,b,b,a+1,b-1);
      }
    }
    path.forEach(([t,v],i)=>{
      const x=(t-origin[0])/scale,z=(v-origin[1])/scale;
      const bank=dry(x,z);
      if(bank<.12/scale){cap(last,false);last=-1;return}
      const a=path[Math.max(0,i-5)],b=path[Math.min(path.length-1,i+5)];
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const base=height(x,z),start=pos.length/3;
      const drift=Math.sin(3*t+1.3*Math.cos(2.1*t));
      const fold=Math.sin(11*t+2*Math.sin(4*t));
      const crown=base+(2.48+.047*drift+.021*fold+.009*Math.cos(37*t))/scale;
      for(const sign of [-1,1])for(let j=0;j<profile.length;j++){
        const [radius,h]=profile[sign<0?j:profile.length-j-1];
        const rib=.48*Math.sin(24*t+2*Math.sin(8*t)+h)+.31*Math.sin(49*t-2*h)+.21*fold;
        const flare=(1-h)**4*(.14*drift+.1*fold);
        const r=sign*Math.min(bank*.95,.245*radius*(1+flare+rib*(.09+.16*Math.sin(Math.PI*h)))/scale);
        const u=x-Math.sin(angle)*r,w=z+Math.cos(angle)*r;
        const y=h===0?height(u,w)-.1/scale:base+(crown-base)*h+.057*rib*(1-h)/scale;
        const k=pos.length/3;
        pos.push(u,y,w);uv.push(t,h);
        if(last>=0&&k>start){
          const prev=last+k-start;
          indices.push(prev-1,k,k-1,prev-1,prev,k);
        }
      }
      if(last<0)cap(start,true);
      last=start;
    });
    cap(last,false);
  }
  if(!pos.length)return;
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const ice=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.63,emissive:0x182d42});
  ice.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 iceUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\niceUV=uv;');
    s.fragmentShader=`
      varying vec2 iceUV;
      float grainAt(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float frost(vec2 p){
        vec2 i=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(grainAt(i),grainAt(i+vec2(1,0)),u.x),
                   mix(grainAt(i+vec2(0,1)),grainAt(i+1.),u.x),u.y);
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      vec2 p=iceUV;
      float h=p.y;
      p.x+=.092*frost(p*vec2(3.,4.))+.024*frost(p*vec2(16.,10.));
      float f=frost(p*vec2(9.,3.));
      float fine=1.-smoothstep(.005,.04,fwidth(p.x));
      float crack=abs(frost(p*vec2(23.,5.))-.5)*2.;
      float striae=frost(p*vec2(88.,32.));
      float cut=1.-smoothstep(.015,.12+fwidth(crack),crack);
      float face=h*.68+.6*(f-.38)+fine*(.34*(striae-.48)-.24*cut);
      vec3 blue=mix(vec3(.042,.14,.22),vec3(.42,.71,.84),smoothstep(-.19,.74,face));
      float snow=smoothstep(.79,1.,h+.16*(f-.5))+.75*(1.-smoothstep(.0,.17,h+.16*(f-.5)));
      diffuseColor.rgb=mix(blue,vec3(.87,.97,1.),clamp(snow+.29*smoothstep(.61,.87,face),0.,1.));
    `);
  };
  const barrier=new THREE.Mesh(geo,ice);
  barrier.name='Printed barrier';
  barrier.castShadow=barrier.receiveShadow=true;
  return barrier;
}
