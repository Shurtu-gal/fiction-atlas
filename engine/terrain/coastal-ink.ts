import * as THREE from 'three';
import { seaContours } from '../../assets/shaders/sea-contours.ts';

// Only the ocean and its inlets enter this mask. The sheet's lakes and
// channels have their own scale rules. The coastal strip spans 12 chart units.
export function shelfField(mask:Uint8ClampedArray,w:number,h:number,ratio:number) {
  if(mask.length!==w*h*4 || ratio<=0)throw Error('Invalid shelf mask');
  const field=new Uint16Array(w*h);
  const limit=Math.ceil(12*ratio*10)+24;
  for(let k=0;k<field.length;k++)field[k]=mask[k*4+3]>127?0:limit;
  // Two chamfer sweeps. Do not let a row's last column bleed onto the
  // opposite rim or assume the edge of the paper is a coastline.
  for(const sign of [1,-1]) {
    for(let j=0;j<h;j++){
      let i=sign===1?j*w:(h-j)*w-1;
      for(let x=0;x<w;x++,i+=sign){
        if(!field[i])continue;
        let v=field[i];
        if(x)v=Math.min(v,field[i-sign]+10);
        if(j){
          const prev=i-sign*w;
          v=Math.min(v,field[prev]+10);
          if(x)v=Math.min(v,field[prev-sign]+14);
          if(x+1<w)v=Math.min(v,field[prev+sign]+14);
          if(x>1)v=Math.min(v,field[prev-2*sign]+22);
          if(x+2<w)v=Math.min(v,field[prev+2*sign]+22);
          if(j>1){
            if(x)v=Math.min(v,field[prev-sign*w-sign]+22);
            if(x+1<w)v=Math.min(v,field[prev-sign*w+sign]+22);
          }
        }
        field[i]=v;
      }
    }
  }
  const distance=new Uint8Array(w*h);
  const scale=255/(120*ratio);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
    if(!field[i]) continue;
    if(field[i]===limit){distance[i]=255;continue;}
    // Smooth distance, never pre-rasterise the lines. The GPU picks their
    // width from screen derivatives after zoom, pitch and rotation.
    const a=x?i-1:i, b=x<w-1?i+1:i, l=y?-w:0, r=y<h-1?w:0;
    const blur=(field[a+l]+2*field[i+l]+field[b+l]+2*field[a]+4*field[i]+2*field[b]
      +field[a+r]+2*field[i+r]+field[b+r])/16;
    distance[i]=Math.min(255,Math.round((blur-5)*scale));
  }
  return distance;
}

const fields=new WeakMap<HTMLCanvasElement,Uint8Array>();
const leases=new WeakMap<THREE.Texture,THREE.DataTexture>();

export function registerShelf(canvas:HTMLCanvasElement,field:Uint8Array,unknown?:Uint8Array){
  if(!unknown){fields.set(canvas,field);return;}
  if(unknown.length!==field.length)throw Error('Incompatible survey mask');
  const channels=new Uint8Array(2*field.length);
  for(let i=0;i<field.length;i++){
    channels[2*i]=field[i];
    channels[2*i+1]=unknown[i];
  }
  fields.set(canvas,channels);
}

// The full sheet and nearby apron use one distance texture per world. An
// evicted detail tile cannot dispose the sheet that the overview still uses.
export function withSeaContours(material:THREE.MeshStandardMaterial,chart:THREE.Texture) {
  const image=chart.image as HTMLCanvasElement;
  const field=fields.get(image);
  if(!field)return material;
  let map=leases.get(chart);
  if(!map){
    const surveyed=field.length===image.width*image.height*2;
    map=new THREE.DataTexture(field,image.width,image.height,surveyed?THREE.RGFormat:THREE.RedFormat);
    map.flipY=true;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.magFilter=THREE.LinearFilter;
    map.generateMipmaps=true;
    map.needsUpdate=true;
    leases.set(chart,map);
    const dispose=()=>{
      map!.dispose();
      leases.delete(chart);
      chart.removeEventListener('dispose',dispose);
    };
    chart.addEventListener('dispose',dispose);
  }
  const compile=material.onBeforeCompile, key=material.customProgramCacheKey();
  const ratio={value:1};
  material.onBeforeRender=renderer=>{ratio.value=renderer.getPixelRatio();};
  material.customProgramCacheKey=()=>key+'/shelf';
  material.onBeforeCompile=(shader,renderer)=>{
    compile.call(material,shader,renderer);
    shader.uniforms.coastField={value:map};
    shader.uniforms.coastPixelRatio=ratio;
    shader.fragmentShader=seaContours+shader.fragmentShader.replace('#include <color_fragment>',
      'diffuseColor.rgb = engraveCoast(diffuseColor.rgb, vMapUv);\n#include <color_fragment>');
  };
  return material;
}
