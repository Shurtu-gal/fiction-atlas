import assert from 'node:assert/strict';
import {test} from 'node:test';
import {read} from '../importer/files.ts';
import {compileReview} from '../importer/compile.ts';
import type {Review,ChartData} from '../importer/model.ts';
import {compileCover} from '../engine/terrain/cover.ts';
import {compileWater} from '../engine/terrain/water.ts';
import {chartRelief} from '../engine/terrain/chart-relief.ts';
import {sketchSettlement} from '../engine/terrain/settlement.ts';
import {siteRelief} from '../engine/terrain/site-relief.ts';

for(const id of ['inheritance','middle-earth','asoiaf']){
  const data=read<Review>('series/'+id+'/review.json');
  const chart=compileReview(data).get('worlds/'+id+'.json') as ChartData;
  const water=compileWater(chart.water);
  const cover=compileCover(chart.cover??[]);
  const relief=chartRelief(chart.ridges);
  const cities=data.places.filter(p=>p.kind==='city' && !p.learned);
  test(id+' · all '+cities.length+' printed settlements respect their banks and symbols',()=>{
    for(const place of cities){
      const {at:[x,z],mark,id:name}=place;
      const scale=Math.min(.16,(place.radius??10)*.027);
      const dry=(u:number,v:number)=>-water.shoreDistance(x+(u-60)*scale,z+(v-45)*scale)/scale;
      const altitude=(u:number,v:number)=>Math.min(1,Math.max(dry(u,v)*scale*.24,0))/scale+
        relief(x+(u-60)*scale,z+(v-45)*scale)/scale;
      assert(mark && dry(60,45)>0,name);
      const drawing=sketchSettlement(name,[60,45],chart.palette.roof,dry,altitude,mark,cover(x,z));
      const structures=drawing.pieces.filter(([kind])=>!['rock','tree','pine'].includes(kind));
      if(mark==='site')assert.equal(structures.length,0,name);
      else assert(structures.length>0,name);
      if(mark==='castle')assert(structures.some(([k])=>k==='keep'),name);
      for(const [,u,v,w,d] of structures)assert(dry(u,v)>Math.hypot(w,d)*.5,name);
      for(const [,points,width] of drawing.paths)for(const [u,v] of points)assert(dry(u,v)>width*.5,name);
      if(cover(x,z).kind==='forest' && cover(x,z).weight>.3)
        assert(drawing.pieces.filter(([k])=>k==='tree'||k==='pine').length>35,name);
    }
  });
  test(id+' · new landings, bridges and named buildings sit on the correct side of the water',()=>{
    const places=['ceris','silthrim','therinsford','mithlond','dol-amroth','pelargir','the-twins','riverrun'];
    for(const a of data.approaches??[]){
      if(!a.site||!places.includes(a.place))continue;
      const p=cities.find(p=>p.id===a.place)!;
      const scale=Math.min(.16,(p.radius??10)*.027);
      const [cx,cz]=a.anchor??[60,45];
      const {bank}=siteRelief(a.site,(x,z)=>-water.shoreDistance(p.at[0]+(x-cx)*scale,p.at[1]+(z-cz)*scale)/scale,1,'#000000');
      for(const [kind,x,z,w,d,,angle=0] of a.site.pieces){
        const yaw=angle*Math.PI/180;
        for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2]){
          assert(bank(x+dx*Math.cos(yaw)-dz*Math.sin(yaw),z+dx*Math.sin(yaw)+dz*Math.cos(yaw))>0,
            [a.place,kind,x,z].join(' '));
        }
      }
      for(const [kind,[a1,b]] of a.site.paths){
        if(!['bridge','tower-bridge','arch'].includes(kind))continue;
        assert(bank(...a1)>0 && bank(...b)>0 && bank((a1[0]+b[0])*.5,(a1[1]+b[1])*.5)<0,a.place+' '+kind);
      }
    }
  });
}
test('a chapter-only structure cannot be supplied as an opening-map symbol',()=>{
  const sample=read<Review>('series/asoiaf/review.json');
  const city=sample.places.find(p=>p.kind==='city')!;
  Object.assign(city,{mark:'tower-bridge'});
  assert.throws(()=>compileReview(sample),/Invalid settlement mark/);
});
