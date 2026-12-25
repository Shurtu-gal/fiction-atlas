import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compileEdition,fitSheet} from '../importer/sheet-fit.ts';
import {read} from '../importer/files.ts';
import type {Review,ChartData} from '../importer/model.ts';
import {compileWater} from '../engine/terrain/water.ts';
import type {Reading} from '../engine/reading/reading.ts';
import type {Snapshot} from '../engine/series/atlas-types.ts';

const source=read<Review>('series/asoiaf/review.json');
test('the eastern sheet regains width while sites, road ends and chapter evidence move together',()=>{
  const untouched=structuredClone(source);
  const drawn=fitSheet(source);
  const files=compileEdition(source);
  const chart=files.get('worlds/asoiaf.json') as ChartData;
  const locations=new Map(drawn.places.map(p=>[p.id,p.at]));
  const water=compileWater(chart.water);
  assert.deepEqual(untouched,source);
  assert.deepEqual(drawn.towns,source.towns);
  assert.deepEqual(drawn.approaches,source.approaches);
  assert.ok(locations.get('meereen')![0]<610);
  const jade=chart.water.find(f=>f.id==='jade-west-main-island')!.geometry;
  assert.ok(jade.type==='polygon');
  const xs=jade.rings[0].map(p=>p[0]);
  assert.ok(Math.max(...xs)-Math.min(...xs)>39);
  for(const p of drawn.places){
    if(p.kind==='city'||p.kind==='island')assert.ok(water.shoreDistance(...p.at)<0,p.name);
    if(p.kind==='lake'||p.kind==='sea')assert.ok(water.shoreDistance(...p.at)>0,p.name);
  }
  for(const [key,data] of files){
    if(!key.startsWith('checkpoints/'))continue;
    const snap=data as Snapshot & {reading:Reading};
    for(const place of snap.reading.locations??[])assert.deepEqual(place.at,locations.get(place.id));
    for(const p of snap.panels)if(p.anchor)assert.deepEqual(p.anchor.at,locations.get(p.id));
    for(const entry of snap.entries){
      const r=entry.route?.regional;
      if(r)for(const s of r.stops??[]){
        assert.ok(drawn.places.some(p=>p.name===s.name && p.at.every((v,k)=>v===r.path[s.index][k])),entry.id);
      }
    }
  }
});
test('reject a folded sheet before generating any snapshot',()=>{
  const broken=structuredClone(source);
  broken.sheetFit!.eastings[1]=[90,0];
  assert.throws(()=>compileEdition(broken),/Fold/);
});
