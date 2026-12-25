// Exercise the real chart renderer without mounting a reading checkpoint.
// The injected entry exists only in this Playwright session on the local dev server.
import {chromium} from 'playwright';
import {areas,views} from './base-map-frames.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const [label,port='4257',...requested]=process.argv.slice(2);
assert(/^[a-z0-9-]+$/.test(label) && /^\d+$/.test(port));
const second=process.env.ATLAS_REVIEW_ROUND==='2';
const dir=(second?'.review/maps-2b/':'.review/maps-2/')+label;
mkdirSync(dir,{recursive:true});
const origin='http://127.0.0.1:'+port;
const browser=await chromium.launch({channel:process.env.FICTION_ATLAS_BROWSER_CHANNEL||'chrome',headless:true});
const errors=[],results=[];
try {
  for(const world of Object.keys(areas)){
    if(requested.length&&!requested.includes(world))continue;
    const start=Date.now();
    const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
    // Fixed comparisons must not reload on unrelated development edits.
    await page.routeWebSocket(/.*/,()=>{});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,360))});
    await page.route('**/src/main.ts*',route=>route.fulfill({contentType:'application/javascript',body:`
      import {startLibrary} from '/src/library.ts';
      import {WorldMap} from '/engine/renderer/world-map.ts';
      document.head.insertAdjacentHTML('beforeend','<style>body{margin:0}#atlas>*:not(#map),#map>*:not(canvas){display:none}#map,canvas{display:block;width:100vw;height:100vh}</style>');
      startLibrary((pack,scene)=>{
        const m=new WorldMap(scene,document.querySelector('#map'),document.querySelector('#labels'),()=>{},()=>{},()=>{});
        if(!m.available)throw Error('WebGL unavailable');
        window.showArea=([x,z,w,h])=>{
          m.pose={x,z,y:0,yaw:0,distance:Math.max(h,w/m.aspect())/(2*Math.tan(Math.PI/10))};
          m.hasSize=true;
          m.queue();
          return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({pose:m.pose,triangles:m.renderer.info.render.triangles}))));
        };
      },()=>{});
    `}));
    await page.goto(origin+'/?world='+world);
    await page.waitForFunction(()=>window.showArea!==undefined,null,{timeout:20000}).catch(e=>{throw Error(errors.join('\n')||e.message)});
    for(const width of [1280,680]){
      await page.setViewportSize({width,height:800});
      // A pending ResizeObserver can reset the first pose to the installed
      // default. Allow the observer to finish and verify each exact frame.
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      for(const [view,[,frame]] of views(world,second)){
        const response=await page.evaluate(rect=>window.showArea(rect),frame);
        const [x,z,w,h]=frame;
        const target=Math.max(h,w/(width/800))/(2*Math.tan(Math.PI/10));
        assert.deepEqual(response.pose,{x,z,y:0,yaw:0,distance:target},world+' '+view+' '+width);
        assert(response.triangles>0);
        const name=world+'-'+view+'-'+width;
        results.push({name,frame,...response});
        await page.screenshot({path:dir+'/'+name+'.png'});
      }
    }
    console.log(world,Date.now()-start,'ms');
    await page.close();
  }
  assert.deepEqual(errors,[]);
  writeFileSync(dir+'/frames.json',JSON.stringify(results,null,2));
} finally {await browser.close()}
