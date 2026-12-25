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

test('all named settlements are on land and all 25 channel tips meet their receiving waters',()=>{
  const network=compileWater(chart.water);
  for(const place of review.places){
    const distance=network.shoreDistance(...place.at);
    if(['city','island'].includes(place.kind))assert.ok(distance<0,place.name);
    if(['lake','sea'].includes(place.kind))assert.ok(distance>0,place.name);
  }
  const hosts:Record<string,string>={
    'the-green-fork':'trident','blue-fork':'trident','red-fork':'trident',tumblestone:'red-fork',
    'gods-eye-run':'blackwater',scourge:'greenblood','upper-rhoyne':'rhoyne',
    noyne:'rhoyne',qho:'rhoyne',selhoru:'rhoyne',
    'inner-east-west-fork':'inner-east-long-basin','inner-east-outlet':'eastern-shore','shadow-land-river':'eastern-shore',
  };
  const rivers=network.features.filter(f=>f.geometry.type==='line');
  assert.equal(rivers.length,25);
  for(const f of rivers){
    if(f.geometry.type!=='line')continue;
    const tip=f.geometry.points.at(-1)!;
    const host=hosts[f.id]??(tip[0]<365?'northern-mainland':'eastern-shore');
    const receiver=network.features.find(w=>w.id===host)!;
    const overlap=(receiver.kind==='coast'?-1:1)*receiver.distance(...tip);
    assert.ok(overlap>=0&&overlap<2,f.id+' → '+host+' · '+overlap);
  }
  const outlet=rivers.find(f=>f.id==='inner-east-outlet')!;
  const lake=network.features.find(f=>f.id==='inner-east-long-basin')!;
  assert.ok(outlet.geometry.type==='line' && lake.distance(...outlet.geometry.points[0])>0);
});

test('the wider survey keeps islands separate, straits open and the eastern lakes inland',()=>{
  const network=compileWater(chart.water);
  const dry = [[680,330],[820,465],[822,182],[846,530],[910,539],[722,570],[948,575]] as const;
  const sea = [[815,540],[854,557],[888,546],[934,570],[860,600]] as const;
  const basins = [[929,374],[840,402]] as const;
  for(const point of dry)assert.ok(network.shoreDistance(point[0],point[1])<-1,point.join(','));
  for(const point of [...sea,...basins])assert.ok(network.shoreDistance(point[0],point[1])>1,point.join(','));
  for(const point of basins)assert.ok(network.features.find(f=>f.id==='eastern-shore')!.distance(point[0],point[1])>10);

  for(const name of ['a-game-of-thrones/start','a-dance-with-dragons/epilogue']){
    const checkpoint=output.get('checkpoints/asoiaf/'+name+'.json');
    assert.ok(checkpoint,name);
    assert.doesNotMatch(JSON.stringify(checkpoint),/inner-east|southeast-outer|jade-mainland|known-world-study|The Known World/);
  }
});

test('the plan and its names start together, survive later books and never enter the public chart',()=>{
  const earlier=output.get('checkpoints/asoiaf/a-game-of-thrones/start.json');
  assert.doesNotMatch(JSON.stringify([chart,earlier]),/dragonpit|rosby-road|waterReturn/i);
  for (const book of review.volumes.slice(1)){
    const state=output.get('checkpoints/asoiaf/'+book.id+'/start.json') as {reading:import('../engine/reading/reading.ts').Reading};
    const town=state.reading.towns?.[0];
    assert.ok(town);
    assert.equal(town.volume,'a-clash-of-kings');
    assert.equal(town.plan.sites.filter(s=>s.kind==='gate').length,7);
    assert.equal(town.plan.sites.filter(s=>s.kind!=='gate').length,3);
    assert.equal(state.reading.names.filter(n=>n.city===town.city).length,16);
    assert.deepEqual(town.plan.roads.find(r=>r.id==='rosby-road')?.points[0],town.plan.sites.find(s=>s.id==='iron-gate')?.at);
  }
});

test('printed quays and landmarks stay dry while the bay and river meet outside the circuit',async()=>{
  const {signedDistance}=await import('../engine/terrain/geometry.ts');
  const plan=review.towns![0].plan;
  const water=[...plan.shore,...plan.waterReturn!];
  for(const item of plan.sites) assert.ok(signedDistance(water,...item.at)<0,item.name);
  for(const road of plan.roads)for(const p of road.points)assert.ok(signedDistance(water,...p)<0,road.name);
  for(const [x,z] of [[43,82],[68,80],[83,70],[92,48],[93,24]])assert.ok(signedDistance(water,x,z)>0);
  for(const [x,z] of plan.wall)assert.ok(signedDistance(water,x,z)<0,'submerged wall at '+x+','+z);
});

test('unmapped northern polygon closures lose their shorelines without obscuring known landmarks',async()=>{
  const {northernMargin}=await import('../engine/terrain/survey.ts');
  const mask=northernMargin(chart.northernEdge!);
  for(const [x,z] of [[141.62,.161],[216.875,.161],[234.275,6.181],[256.025,19.726],[274.73,20.93],[291.695,14.007],[310.835,6.181],[327.365,4.977]])
    assert(mask(x,z)>.98,x+' '+z);
  for(const p of review.places)assert.equal(mask(...p.at),0,p.name);
  assert.equal(mask(149,54),0);
  assert.equal(mask(303,52),0);
  assert.throws(()=>northernMargin({points:[[3,4],[2,5]],fade:2}),/Invalid/);
});

test('the printed northern barrier is continuous through the three town approaches',async()=>{
  const {nearbyRamparts,rampart}=await import('../engine/terrain/plate-lines.ts');
  const strokes=chart.strokes!;
  assert.equal(strokes.length,1);
  assert.match(strokes[0].source,/The North/);
  const water=compileWater(chart.water);
  assert.equal(nearbyRamparts(strokes,[0,0],.1,120,90).length,0);
  for(const name of ['shadow-tower','castle-black','eastwatch-by-the-sea']){
    const p=chart.source.geography.find(p=>p.id===name)!;
    const scale=p.radius!*.027;
    const origin:[number,number]=[p.at[0]-60*scale,p.at[1]-45*scale];
    const dry=(x:number,z:number)=>-water.shoreDistance(origin[0]+x*scale,origin[1]+z*scale)/scale;
    const spans=nearbyRamparts(strokes,origin,scale,120,90);
    const wall=rampart(spans,origin,scale,dry,()=>2)!;
    if(name==='castle-black'){
      wall.geometry.computeBoundingBox();
      const box=wall.geometry.boundingBox!;
      assert(box.min.x<0 && box.max.x>120,'A terrain tile must not cut off the ends of the barrier');
    }
    const v=wall.geometry.getAttribute('position');
    assert(v.count>40);
    for(let i=0;i<v.count;i++)assert(dry(v.getX(i),v.getZ(i))>=-.01,name);
  }
  const edited=structuredClone(review);
  edited.strokes![0].plate='north-2';
  assert.throws(()=>compileReview(edited),/opening plate/);
});

test('the northern chart uses simple symbols until the open yard is described',()=>{
  const positions=['shadow-tower','castle-black','eastwatch-by-the-sea'];
  for(const id of positions)assert.equal(chart.source.geography.find(p=>p.id===id)?.mark,'tower');
  const step=(n:number)=>{
    const file=output.get('checkpoints/asoiaf/a-game-of-thrones/chapter-'+n+'.json') as
      {reading:import('../engine/reading/reading.ts').Reading};
    return file.reading.approaches?.find(a=>a.place==='castle-black');
  };
  assert.equal(step(18),undefined);
  const approach=step(19)!;
  assert.match(approach.source,/¶ 70/);
  const plan=approach.site!;
  assert(plan.pieces.some(([k])=>k==='tower'));
  assert(plan.pieces.some(([k])=>k==='keep'));
  assert(!plan.paths.some(([k])=>k==='wall'));
  assert.doesNotMatch(JSON.stringify(chart),/unwalled yard/i);
});

test('the Frostfangs are charted on the first North sheet and again on the northern inset',()=>{
  const p=chart.source.geography.find(s=>s.id==='frostfangs-range')!;
  assert.match(p.source,/A Game of Thrones · The North/);
  const [x,z]=p.at;
  assert(x>212 && x<239 && z>62 && z<76);
  const book=(id:string)=>(output.get('checkpoints/asoiaf/'+id+'/start.json') as
    {reading:import('../engine/reading/reading.ts').Reading}).reading;
  for(const [id,title] of [['a-game-of-thrones','The North'],['a-storm-of-swords','Beyond the Wall']]){
    const plates=book(id).plates;
    assert(plates.find(s=>s.title===title)?.places.includes(p.id));
  }
  assert(!book('a-game-of-thrones').plates.some(s=>s.places.includes('thenn')));
});

test('a basin rejects misplaced, crossing and overlapping islands',()=>{
  const broken=structuredClone(review);
  const basin=broken.water.find(f=>f.id==='gods-eye-basin')!;
  for(const ring of [
    [[200,285],[250,295],[250,296]],
    [[251,293],[253,295],[253,293],[251,295]],
    [[251,293],[251,293],[252,295]],
  ] as NonNullable<typeof basin.holes>){
    basin.holes=[ring];
    assert.throws(()=>compileReview(broken),/Invalid island shoreline/);
  }
  basin.holes=[[[251,293],[252,295],[253,293]],[[251,294],[253,294],[252,292]]];
  assert.throws(()=>compileReview(broken),/Invalid island shoreline/);
  basin.holes=undefined;
  broken.water.find(f=>f.id==='gods-eye-run')!.holes=[[[251,293],[252,295],[253,293]]];
  assert.throws(()=>compileReview(broken),/Expected a lake island/);
});

test('the opening South plate places a dry island inside Gods Eye, clear of its outlet',()=>{
  const network=compileWater(chart.water);
  const island=chart.source.geography.find(p=>p.id==='isle-of-faces')!;
  assert.equal(island.kind,'island');
  const [x,y]=island.at;
  assert.ok(network.shoreDistance(x,y)<-.5);
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    assert.ok(network.shoreDistance(x+2.5*Math.cos(a),y+1.85*Math.sin(a))>0);
  }
  assert.ok(network.shoreDistance(251.24,300.86)>0);
  assert.ok(network.shoreDistance(...chart.source.geography.find(p=>p.id==='gods-eye')!.at)>0);
});
