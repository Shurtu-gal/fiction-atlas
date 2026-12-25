// Run from the checkout with node scripts/base-map-motion.mjs motion-final 4263 [world ...]
import {reviewFolder} from './base-map-frames.mjs';
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const [folder='motion-final',port='4263',...requested]=process.argv.slice(2);
const worlds={
  malazan:['Malazan','Darujhistan','darujhistan'],
  inheritance:['Inheritance','Carvahall','carvahall'],
  'middle-earth':['Middle-earth','Rivendell','rivendell'],
  asoiaf:['Ice & Fire','Winterfell','winterfell'],
};
assert(/^[a-z0-9-]+$/.test(folder) && /^\d+$/.test(port) && requested.every(w=>Object.hasOwn(worlds,w)));
const reviewRound=process.env.ATLAS_REVIEW_ROUND??'3';
assert(reviewRound.startsWith('3'));
const root=reviewFolder(reviewRound),dir=resolve(root,folder);
mkdirSync(root,{recursive:true});
mkdirSync(dir); // Never replace an existing recording.
const viewport={width:1280,height:800}, fps=30;
const browser=await chromium.launch({channel:process.env.FICTION_ATLAS_BROWSER_CHANNEL||'chrome',headless:true,args:['--enable-precise-memory-info']});
const summary=[];
const round=n=>Number(n.toFixed(2));
function timings(intervals){
  const sorted=intervals.toSorted((a,b)=>a-b);
  if(!sorted.length)return {intervals:0};
  const total=intervals.reduce((a,b)=>a+b,0);
  const percentile=p=>round(sorted[Math.ceil(p*sorted.length)-1]);
  return {intervals:sorted.length,meanFps:round(1000*intervals.length/total),p50Ms:percentile(.50),p95Ms:percentile(.95),worstMs:percentile(1)};
}
async function record(page){
  const session=await page.context().newCDPSession(page),frames=[];
  session.on('Page.screencastFrame',({data,metadata,sessionId})=>{
    void session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
    frames.push({t:metadata.timestamp,bytes:Buffer.from(data,'base64')});
  });
  await session.send('Page.startScreencast',{format:'jpeg',quality:89,maxWidth:viewport.width,maxHeight:viewport.height,everyNthFrame:1});
  return async path=>{
    await session.send('Page.stopScreencast');
    await session.detach();
    assert(frames.length>10,'Screencast too short');
    // Preserve measured CDP presentation timestamps, including slow frames.
    const job=spawn('ffmpeg',['-loglevel','error','-n','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',path],{stdio:['pipe','ignore','inherit']});
    const done=once(job,'close');
    let n=0;
    for(const [i,f] of frames.entries()){
      const end=Math.round(((frames[i+1]?.t??f.t+.55)-frames[0].t)*fps);
      while(n<end){if(!job.stdin.write(f.bytes))await once(job.stdin,'drain');n++;}
    }
    job.stdin.end();
    assert.equal((await done)[0],0,'ffmpeg failed');
    return {frames:frames.length,seconds:round(n/fps),encodedFps:fps};
  };
}

async function run(world){
  const [expected,place,id]=worlds[world], base=dir+'/'+world;
  const page=await browser.newPage({viewport,reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
  await page.routeWebSocket(/.*/,()=>{});
  await page.goto('http://127.0.0.1:'+port+'/?world='+world);
  await page.locator('#search:enabled').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(330);
  // Observe calls to the existing renderer. Never set camera, navigation or checkpoint state.
  await page.evaluate(async()=>{
    const url=performance.getEntriesByType('resource').find(e=>e.name.includes('/engine/renderer/world-map.ts')).name;
    const {WorldMap}=await import(url),draw=WorldMap.prototype.draw;
    const p=window.capture={frames:[],phase:'idle'};
    WorldMap.prototype.draw=function(t){
      p.initial??={...this.pose};
      const start=performance.now();
      const result=draw.call(this,t);
      const info=this.renderer.info;
      p.pose={...this.pose};
      p.flying=!!this.flight;
      p.frames.push({phase:p.phase,at:t,submitMs:performance.now()-start,heap:performance.memory?.usedJSHeapSize,
        ...info.memory,triangles:info.render.triangles,programs:info.programs?.length,
        ...this.pose,tilt:this.renderedPitch,view:this.mode});
      return result;
    };
  });
  const snapshot=()=>page.evaluate(()=>{
    const {view,panel,distance,pitch,yaw}=document.querySelector('#map').dataset;
    return {library:document.querySelector('#library').value,title:document.querySelector('#title').textContent,
      documentTitle:document.title,checkpoint:document.querySelector('#checkpoint').value,
      view,panel,distance:+distance,pitch:+pitch,yaw:+yaw,pose:window.capture.pose};
  });
  const phase=name=>page.evaluate(s=>{window.capture.phase=s},name);
  const settle=async()=>{
    await page.waitForFunction(()=>window.capture.frames.at(-1)?.phase===window.capture.phase && !window.capture.flying,null,{timeout:8000});
    await phase('idle');await page.waitForTimeout(185);
    return snapshot();
  };
  const start=await snapshot();
  assert.equal(start.library,world);
  assert.equal(start.title,expected);
  assert(start.documentTitle.endsWith(expected+' Atlas'));
  assert.equal(start.view,'world');
  const finish=await record(page);
  await page.waitForTimeout(480);
  async function approach(name){
    const pin=page.locator('#map [data-map-panel="'+id+'"]');
    let target=pin;
    if(!await pin.isVisible()){
      await page.fill('#search',place);
      target=page.locator('#entries').getByText(place,{exact:true}).first();
    }
    await phase(name);await target.click({timeout:4500});return settle();
  }
  const region=await approach('region');
  assert.equal(region.panel,id);
  await page.waitForTimeout(280);
  const local=await approach('landmark');
  assert.equal(local.panel,id);
  await page.mouse.move(640,400);
  await phase('wheel');
  for(let i=0;i<14;i++)await page.mouse.wheel(0,-13);
  await page.waitForTimeout(120);await phase('idle');
  const close=await snapshot();
  const [x,y]=await page.evaluate(()=>{
    for(const x of [590,710,510,770])for(const y of [453,355,518]){
      if(document.elementFromPoint(x,y)?.tagName==='CANVAS')return [x,y];
    }
    throw Error('No clear map area for drag');
  });
  async function drag(name,button,dx,dy,steps){
    await page.mouse.move(x,y);await page.mouse.down({button});
    await phase(name);
    await page.mouse.move(x+dx,y+dy,{steps});await page.mouse.up({button});
    return settle();
  }
  const pan=await drag('pan','left',74,-24,20);
  const orbit=await drag('orbit','right',145,pan.pitch>25?49:-57,34);
  await page.waitForTimeout(460);
  await phase('overview');await page.locator('#overview').click();
  const back=await settle();
  const video=await finish(base+'.mp4');
  const {initial,frames}=await page.evaluate(()=>window.capture);
  await page.close();
  start.pose=initial;
  const motion=frames.filter(f=>f.phase!=='idle');
  const intervals=frames.flatMap((f,i)=>i && f.phase!=='idle' && f.phase===frames[i-1].phase && f.at>frames[i-1].at?[{phase:f.phase,ms:f.at-frames[i-1].at}]:[]);
  const stages={start,region,local,close,pan,orbit,back};
  const matches=Object.keys(start).filter(k=>k!=='pose').every(k=>start[k]===back[k]) &&
    ['x','y','z','yaw','distance'].every(k=>Math.abs(initial[k]-back.pose[k])<.00001);
  const peak=k=>Math.max(...motion.map(f=>f[k]??0));
  const result={world,place,video,returned:matches,stages,errors,
    performance:timings(intervals.map(i=>i.ms)),
    phases:Object.fromEntries([...new Set(motion.map(f=>f.phase))].map(p=>[p,timings(intervals.filter(i=>i.phase===p).map(i=>i.ms))])),
    peak:{jsHeapMiB:round(peak('heap')/1048576),geometries:peak('geometries'),textures:peak('textures'),programs:peak('programs'),triangles:peak('triangles')},
    note:'Headless Chrome with CDP recording. Frame times are successive map draw timestamps within each active input or flight. JS heap is page performance.memory. Three.js counts live GPU resources, not GPU bytes.'};
  writeFileSync(base+'.json',JSON.stringify({...result,frames},null,2));
  console.log(world,JSON.stringify({video,returned:matches,stages:[region.view,local.view,close.view],performance:result.performance,peak:result.peak,errors}));
  summary.push(result);
  writeFileSync(dir+'/summary.json',JSON.stringify({viewport,chrome:browser.version(),worlds:summary},null,2));
  assert.equal(matches,true,world+' return frame');
  assert.equal(region.view,'region');assert.equal(local.view,'terrain');
  assert(region.distance<start.distance && local.distance<region.distance && close.distance<=local.distance);
  assert(Math.hypot(pan.pose.x-close.pose.x,pan.pose.z-close.pose.z)>.0001,'Pan');
  assert(Math.abs(orbit.yaw)>10 && Math.abs(orbit.pitch-pan.pitch)>5,'Orbit');
  assert.deepEqual(errors,[]);
}
try{for(const world of requested.length?new Set(requested):Object.keys(worlds))await run(world)}
finally{await browser.close()}
