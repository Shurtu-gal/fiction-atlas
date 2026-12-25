import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {read} from '../importer/files.ts';
import type {Review} from '../importer/model.ts';
import type {SiteArchitecture} from '../assets/architecture/structure.ts';
import type {SitePlan} from '../engine/series/site-plan.ts';
import {buildSite} from '../engine/terrain/built-site.ts';
import {siteRelief} from '../engine/terrain/site-relief.ts';
import {rivendell} from '../series/middle-earth/rivendell.ts';
import {carvahall} from '../series/inheritance/carvahall.ts';

function plans(series:string,place:string){
  return read<Review>('series/'+series+'/review.json').approaches!
    .filter(a=>a.place===place).map(a=>a.site!);
}
const [ravine,house]=plans('middle-earth','rivendell');
const [village]=plans('inheritance','carvahall');

function survey(site:SitePlan,architecture:SiteArchitecture){
  const before=structuredClone(site);
  const {bank,level}=siteRelief(site,()=>10,7,'#123456');
  const mesh=buildSite(site,bank,level,architecture);
  assert.deepEqual(site,before);
  mesh.updateMatrixWorld(true);
  const ray=(x:number,z:number,y:number,dy:number)=>
    new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(0,dy,0)).intersectObject(mesh,true);
  const top=(x:number,z:number)=>ray(x,z,64,-1)[0]?.point.y??-Infinity;
  return {ray,top,level,bank};
}

test('the Bruinen approach does not acquire the house, roof lanterns or garden before II.1',()=>{
  const {top}=survey(ravine,rivendell);
  for(const [x,z] of [[61,38],[55.5,27.45],[65,47],[72,43.5]])assert.equal(top(x,z),-Infinity);
});

test('the east gallery stands above the garden and has an open passage beneath the eaves',()=>{
  const {ray,top,level,bank}=survey(house,rivendell);
  assert(top(60.65,33.13)>level(61,38)+15);
  const floor=ray(65,38,level(61,38)+3,-1)[0].point.y;
  assert(floor>level(65,38));
  for(const z of [34,36,38,40,42]){
    const roof=ray(65,z,floor+.2,1)[0];
    assert(roof?.distance>2.5&&roof.distance<5.2,'obstructed gallery at '+z);
  }
  assert(top(65,47)>level(65,47)+5);
  assert(bank(65,55)<0);
  assert.equal(top(65,55),-Infinity);
});

test('Carvahall has two roofed porches, a clear descent and six dry inhabited pads',()=>{
  const {ray,top,level}=survey(village,carvahall);
  for(const [kind,x,z] of village.pieces){
    if(kind==='hall'||kind==='house')assert(top(x,z)>level(x,z)+2.5,'missing roof at '+[x,z]);
  }
  for(const [x,z] of [[59,42.36],[65,46.8]]){
    const roof=ray(x,z,level(x,z)+.75,1)[0];
    assert(roof?.distance>1.1&&roof.distance<2.7,'blocked porch at '+[x,z]);
  }
  for(const [kind,line] of village.paths){
    if(kind!=='road')continue;
    for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],[u,v]=line[i];
      for(let j=0;j<12;j++){
        const x=a+(u-a)*j/12,z=b+(v-b)*j/12;
        assert(top(x,z)<level(x,z)+.4,'obstructed lane at '+[x,z]);
      }
    }
  }
});
