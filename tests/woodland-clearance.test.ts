import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { frameFor } from '../engine/camera/frame.ts';
import type { MapPanel, Point, ReliefGrid } from '../engine/series/atlas-types.ts';
import { chartScene } from '../engine/terrain/chart.ts';
import { sampleElevation } from '../engine/terrain/relief-grid.ts';
import { estuary } from './fixtures/estuary/series.ts';

test('open woodland respects the active plate roads and settlement and sits on the rendered relief',()=>{
  const {fromChart}=frameFor(estuary.bounds);
  const points: Point[]=[[400,210],[575,210],[575,375],[400,375]];
  const woods=chartScene(estuary,{
    land:'#89956c',sea:'#2e525e',mountain:'#867459',highlights:[],
    water:[{id:'land',kind:'coast',geometry:{type:'polygon',rings:[points.map(fromChart)]},
      release:'permanent',precision:'schematic',source:'Fixture',importance:'major'}],
    cover:[{kind:'forest',points:points.map(fromChart)}],
    relief:(x,z)=>2+.73*Math.sin(x*1.61+z*.57),
  });
  const grid: ReliefGrid={columns:2,rows:2,heights:[1,1,1,1]};
  const texture=new THREE.Texture();
  const panel: MapPanel={id:'clearing',name:'Clearing',terrain:[],geography:{
    id:'clearing',name:'Clearing',kind:'city',at:[505,321],radius:9,
    note:'Fixture',source:'Fixture',approximate:true,
  }};
  const plant=(roads: readonly (readonly Point[])[])=>{
    const patch=woods.buildOpenTerrain(500,300,grid,texture,()=>()=>0);
    woods.populateLandscape(patch,[panel],{grid,texture,roads,redraw:()=>{}});
    const woodland=patch.details.getObjectByName('Chart woodland');
    assert.ok(woodland);
    const geometry=patch.surface.geometry;
    const target=geometry.morphAttributes.position?.[0];
    assert.ok(target);
    const model={columns:geometry.parameters.widthSegments+1,rows:geometry.parameters.heightSegments+1,
      heights:Array.from({length:target.count},(_,i)=>target.getY(i))};
    const matrix=new THREE.Matrix4(), position=new THREE.Vector3();
    const result: {x:number;z:number;height:number}[]=[];
    const tufts:typeof result=[];
    woodland.traverse(batch=>{
      if (!(batch instanceof THREE.InstancedMesh)) return;
      for(let i=0;i<batch.count;i++){
        batch.getMatrixAt(i,matrix);
        const height=matrix.elements[5];
        const {x,y,z}=position.setFromMatrixPosition(matrix);
        assert.ok(Math.abs(y-sampleElevation(model,x/120,z/90))<.00002);
        const plants=batch.parent?.name==='Grass tufts'?tufts:result;
        plants.push({x:x+440,z:z+255,height});
      }
    });
    assert.ok(tufts.length>result.length);
    for(const {x,z,height} of tufts) {
      assert.ok(Math.hypot(x-505,z-321)>3.6+height*.58-.00001);
      if(roads.length)assert.ok(Math.abs(z-290)>.82+height*.58-.00001);
    }
    return result;
  };
  const open=plant([]);
  const reserved=plant([[[439,290],[561,290]]]);
  assert.ok(reserved.length>200);
  assert.ok(open.some(({z})=>Math.abs(z-290)<.82));
  assert.ok(reserved.every(({x,z,height})=>Math.hypot(x-505,z-321)>3.6+height*.58));
  assert.ok(reserved.every(({z,height})=>Math.abs(z-290)>.82+height*.58));
  assert.deepEqual(reserved.filter(({z})=>Math.abs(z-290)>5),open.filter(({z})=>Math.abs(z-290)>5));
});

test('an approximate forest site uses the same glade and roots for search and free zoom',()=>{
  const {fromChart}=frameFor(estuary.bounds);
  const ring: Point[]=[[400,210],[575,210],[575,375],[400,375]];
  const profile=chartScene(estuary,{
    land:'#89956c',sea:'#2e525e',roof:'#79583b',mountain:'#867459',highlights:[],
    water:[{id:'land',kind:'coast',geometry:{type:'polygon',rings:[ring.map(fromChart)]},
      release:'permanent',precision:'schematic',source:'Fixture',importance:'major'}],
    cover:[{kind:'forest',points:ring.map(fromChart)}],
  });
  const grid: ReliefGrid={columns:2,rows:2,heights:[1,1,1,1]};
  const texture=new THREE.Texture();
  const site: MapPanel={id:'glade',name:'Glade',terrain:[],geography:{
    id:'glade',name:'Glade',kind:'city',at:[500,300],radius:9,mark:'site',
    note:'Fixture',source:'Fixture',approximate:true,
  }};
  const searched=profile.buildRegionalTerrain(site,[470,277.5],.5,grid,texture,false);
  const open=profile.buildOpenTerrain(500,300,grid,texture,()=>()=>0);
  profile.populateLandscape(open,[site],{grid,texture,roads:[],redraw:()=>{}});
  function sample(patch:typeof open,scale:number){
    const crowns=patch.details.getObjectByName('Aerial crowns');
    assert.ok(crowns);
    const matrix=new THREE.Matrix4();
    const positions:string[]=[];
    for(const batch of crowns.children){
      assert.ok(batch instanceof THREE.InstancedMesh);
      for(let i=0;i<batch.count;i++){
        batch.getMatrixAt(i,matrix);
        const x=patch.cut.x+matrix.elements[12]*scale;
        const z=patch.cut.y+matrix.elements[14]*scale;
        if(Math.abs(x-500)<26 && Math.abs(z-300)<18)
          positions.push([x.toFixed(3),z.toFixed(3),matrix.elements[5]*scale].join(','));
      }
    }
    return positions.sort();
  }
  const searchedTrees=sample(searched,.5);
  assert.ok(searchedTrees.length>80);
  assert.deepEqual(searchedTrees,sample(open,1));
});
