import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {cutBlock} from '../assets/shaders/chart-grain.ts';
import {registerShelf,withSeaContours} from '../engine/terrain/coastal-ink.ts';

test('the engraved surface is deterministic and keeps paper, trees, waves and tooth independent',()=>{
  const a=cutBlock(128);
  assert.equal(a.length,128*128*4);
  assert.deepEqual(a,cutBlock(128));
  for(let k=0;k<4;k++){
    const samples=a.filter((_,i)=>i%4===k);
    assert(new Set(samples).size>80);
    assert(Math.max(...samples)-Math.min(...samples)>95);
  }
});
test('a single woodcut texture serves both levels, released only with the world',()=>{
  const canvas={width:2,height:2} as HTMLCanvasElement;
  const values=new Uint8Array([0,80,130,255]);
  registerShelf(canvas,values,values,undefined,values);
  const texture=new THREE.CanvasTexture(canvas);
  function read(local:boolean){
    const material=withSeaContours(new THREE.MeshStandardMaterial(),texture,local);
    const s={...THREE.ShaderLib.standard,uniforms:{}} as THREE.WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(s,{} as THREE.WebGLRenderer);
    assert(s.fragmentShader.includes('inkWash(diffuseColor.rgb'));
    assert.deepEqual(Array.from(s.uniforms.coastField.value.image.data as Uint8Array).filter((_,i)=>i%4===3),Array.from(values));
    return s.uniforms.blockPrint.value as THREE.Texture;
  }
  const sheet=read(false);assert.equal(sheet,read(true));
  let releases=0;
  sheet.addEventListener('dispose',()=>{releases++});
  texture.dispose();
  assert.equal(releases,1);
});

import {valleyWash} from '../engine/terrain/chart-art.ts';

test('connected reaches have one continuous bank wash with no seam, and no false extension',()=>{
  const trace=(x:number,u:number)=>({type:'line' as const,points:[[x,20],[u,20]] as const,width:1});
  const joined=valleyWash([trace(3,18),trace(18,35)],50,40);
  const single=valleyWash([trace(3,35)],50,40);
  assert.deepEqual(joined,single);
  assert(joined[50*21+20]>joined[50*23+20]);
  assert.equal(joined[50*20+49],0);
  assert.equal(joined[12],0);
});
