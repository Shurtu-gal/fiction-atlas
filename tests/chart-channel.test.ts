import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MathUtils, OrthographicCamera, Vector4 } from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { WaterInk } from '../engine/renderer/water-ink.ts';
import { chartScene } from '../engine/terrain/chart.ts';
import { apronWeight } from '../engine/terrain/relief-grid.ts';
import { compileWater } from '../engine/terrain/water.ts';
import { estuary } from './fixtures/estuary/series.ts';

const profile = chartScene(estuary, { water: [], land: '#adbf90', sea: '#357785', highlights: [] });

test('imported river ink overlaps the regional water apron at city and open-ground scale', () => {
  assert.ok(profile.channelCoverage);
  for (const scale of [.16, 1]) {
    const width = 120 * scale, depth = 90 * scale;
    const cut = new Vector4(0, 0, width, depth);
    for (const blend of [.65, .82, 1]) {
      for (const z of [.10 * depth, depth / 2]) {
        assert.equal(profile.channelCoverage([-1, z], cut, blend), 1);
        for (let step = 0; step <= 50; step++) {
          const x = depth * .4 * step / 50;
          const ink = profile.channelCoverage([x, z], cut, blend);
          const bed = MathUtils.smoothstep(apronWeight(x, z, width, depth) * blend, .04, .94);
          assert.ok(ink + bed * (1 - ink) > .94);
        }
      }
    }
    assert.equal(profile.channelCoverage([width / 2, depth / 2], cut, 1), 0);
  }
});

test('the imported chart passes the seam opacity to both ends of each river reach', () => {
  const network = compileWater([{
    id: 'river', kind: 'river', source: 'Fixture', release: 'permanent', importance: 'major', precision: 'schematic',
    geometry: { type: 'line', width: 1, points: [[-5, 0], [25, 0]] },
  }]);
  const ink = new WaterInk(network, () => 0, profile.channelCoverage);
  const camera = new OrthographicCamera(-20, 20, 15, -15, 1, 100);
  camera.position.set(10, 20, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(10, 0, 0);
  camera.updateMatrixWorld();
  const cut = new Vector4(0, -7.2, 19.2, 7.2);
  ink.update(camera, 600, 450, cut, 1);
  const bank = ink.object.children.find(item => item instanceof LineSegments2 && !item.material.worldUnits);
  assert.ok(bank instanceof LineSegments2);
  assert.match(bank.material.vertexShader,/clamp\(projectedWidth, linewidth, 6\.0\)/);
  assert.equal(bank.material.alphaToCoverage, false);
  assert.equal(bank.material.defines.WATER_SOFT_EDGE, '');
  const parameters = bank.geometry.getAttribute('waterParameters');
  const starts = bank.geometry.getAttribute('instanceStart');
  const ends = bank.geometry.getAttribute('instanceEnd');
  let translucent = 0;
  for (let i = 0; i < bank.geometry.instanceCount; i++) {
    assert.equal(parameters.getZ(i),1);
    if (parameters.getX(i) > 0 && parameters.getX(i) < 1) translucent++;
    if (i > 0 && ends.getX(i - 1) === starts.getX(i)) {
      assert.equal(parameters.getY(i - 1), parameters.getX(i));
    }
  }
  assert.ok(translucent > 0, 'the reach opacity interpolates at the sheet boundary');
  assert.equal(bank.material.depthTest,false);
  ink.update(camera,600,450,cut,1,1,true);
  assert.equal(bank.material.depthTest,true,'a foreground shelf can hide distant chart ink');
  ink.update(camera,600,450,cut,0);
  assert.equal(bank.material.depthTest,false,'returning to the chart restores the full course');
});

test('narrow brooks stay inked until both banks are resolved by the local grid',()=>{
  assert.ok(profile.channelCoverage);
  assert.equal(profile.channelCoverage([60,45],new Vector4(0,0,120,90),1,.135),1);
  assert.equal(profile.channelCoverage([3,2],new Vector4(0,0,6,4.5),1,.135),0);
});

test('a local river widens from the chart stroke and leaves dry islands intact',async()=>{
  const {siteChannels}=await import('../engine/terrain/site-relief.ts');
  const network=compileWater([{
    id:'headwater',kind:'river',source:'Fixture',release:'permanent',importance:'major',precision:'schematic',
    geometry:{type:'line',points:[[5,10],[25,10]],width:1.2},
  }]);
  const trace=siteChannels(network,[6,6],.1,(x,z)=>x===10?1:Math.abs(z-40)-6,120,90);
  assert.equal(trace(0,40),1);
  assert.equal(trace(0,42),0);
  assert.equal(trace(10,40),0);
  assert.equal(trace(16,44),1);
  assert.equal(trace(30,40),0);
  for(let i=0;i<=23;i++)if(i!==10)assert(trace(i,40)+apronWeight(i,40,120,90)>.93);
});

test('inked water fades into relief without drawing a shoreline across the channel',async()=>{
  const {drawWater}=await import('../engine/renderer/water-surface.ts');
  const {PlaneGeometry,BufferAttribute}=await import('three');
  const base=new PlaneGeometry(1,1);
  base.morphAttributes.position=[base.getAttribute('position').clone()];
  base.setAttribute('terrainPigment',new BufferAttribute(new Float32Array(16).fill(1),4));
  const water=drawWater(base,{value:1},false,new Float32Array([0,.25,.5,1]));
  const bed=water.geometry.getAttribute('bed');
  assert.deepEqual([0,1,2,3].map(i=>bed.getW(i)),[1,.75,.5,0]);
  const lake=drawWater(base,{value:1},true);
  assert.equal(lake.geometry.getAttribute('bed').itemSize,3);
  for(const mesh of [water,lake]){mesh.material.dispose();mesh.geometry.dispose()}
  base.dispose();
});
