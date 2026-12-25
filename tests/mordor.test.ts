import test from 'node:test';
import assert from 'node:assert/strict';
import {mordorRelief,mordorStone} from '../series/middle-earth/mordor.ts';
import {sampleSurface} from '../engine/terrain/surface-field.ts';
import {read} from '../importer/files.ts';
import type {Review} from '../importer/model.ts';
import {chartRelief} from '../engine/terrain/chart-relief.ts';

const review=read<Review>('series/middle-earth/review.json');
const [x,z]=review.places.find(place=>place.id==='orodruin')!.at;
const original=chartRelief(review.ridges);
const terrain=mordorRelief(original);

test('Orodruin has a recessed crater at the mapped summit and independent flanks',()=>{
  const floor=terrain(x,z);
  for(let i=0;i<12;i++){
    const dx=Math.cos(i*Math.PI/6),dz=Math.sin(i*Math.PI/6);
    const rim=terrain(x+2*dx,z+2*dz);
    assert.ok(rim>floor+1.6 && rim>terrain(x+9*dx,z+9*dz)+4);
  }
  for(const [u,v] of [[642,402],[811,462],[744,505],[695,351]]){
    assert.equal(terrain(u,v),original(u,v));
    assert.equal(mordorStone(u,v),undefined);
  }
});

test('the summit resolves as bare volcanic rock without snow or pasture at close range',()=>{
  const east=x+2, south=z, bedrock=mordorStone(east,south)?.weight;
  assert.equal(bedrock,1);
  const surface=sampleSurface({east,south,elevation:terrain(east,south),bedrock,
    slope:0,exposure:0,canopy:0,bank:14,moisture:0,weight:1,kind:'steppe',pathClearance:Infinity});
  assert.equal(surface.stone,1);
  assert.equal(surface.grass+surface.snow+surface.plantDensity,0);
});
