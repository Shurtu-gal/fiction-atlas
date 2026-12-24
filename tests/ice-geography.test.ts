import assert from 'node:assert/strict';
import { test } from 'node:test';
import {compileReview} from '../importer/compile.ts';
import {read} from '../importer/files.ts';
import type {ChartData,Review} from '../importer/model.ts';
import {compileWater} from '../engine/terrain/water.ts';

const review=read<Review>('series/asoiaf/review.json');
const output=compileReview(review);
const chart=output.get('worlds/asoiaf.json') as ChartData;

test('the five volumes preserve the trial IDs and withhold later control and chapter headings',()=>{
  assert.deepEqual(chart.source.volumes.map(v=>v.sections.length),[73,70,82,46,73]);
  assert.deepEqual(chart.source.volumes[0].sections.slice(0,3).map(s=>s.id),['prologue','bran-one','catelyn-one']);
  const prefix='checkpoints/asoiaf/a-clash-of-kings/chapter-';
  const prior=output.get(prefix+'45.json');
  assert.doesNotMatch(JSON.stringify([chart,prior]),/Theon Greyjoy|theon-takes-winterfell|Bran VI/);
  assert.match(JSON.stringify(prior),/House Stark/);
  assert.match(JSON.stringify(output.get(prefix+'46.json')),/theon-takes-winterfell/);
  const broken=structuredClone(review);
  broken.events.find(e=>e.control)!.certainty='reported';
  assert.throws(()=>compileReview(broken),/Invalid change of control/);
});

test('all named settlements are on land and all 22 channel tips meet their receiving waters',()=>{
  const network=compileWater(chart.water);
  for(const place of chart.source.geography){
    const distance=network.shoreDistance(...place.at);
    if(['city','island'].includes(place.kind))assert.ok(distance<0,place.name);
    if(['lake','sea'].includes(place.kind))assert.ok(distance>0,place.name);
  }
  const hosts:Record<string,string>={
    'the-green-fork':'trident','blue-fork':'trident','red-fork':'trident',tumblestone:'red-fork',
    'gods-eye-run':'blackwater',scourge:'greenblood','upper-rhoyne':'rhoyne',
    noyne:'rhoyne',qho:'rhoyne',selhoru:'rhoyne',
  };
  const rivers=network.features.filter(f=>f.geometry.type==='line');
  assert.equal(rivers.length,22);
  for(const f of rivers){
    if(f.geometry.type!=='line')continue;
    const tip=f.geometry.points.at(-1)!;
    const host=hosts[f.id]??(tip[0]<365?'northern-mainland':'eastern-shore');
    const receiver=network.features.find(w=>w.id===host)!;
    const overlap=(receiver.kind==='coast'?-1:1)*receiver.distance(...tip);
    assert.ok(overlap>=0&&overlap<2,f.id+' → '+host+' · '+overlap);
  }
});
