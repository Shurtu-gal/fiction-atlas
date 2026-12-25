// Exercise the real chart renderer without mounting a reading checkpoint.
// The injected entry exists only in this Playwright session on the local dev server.
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const [label,port='4257',...requested]=process.argv.slice(2);
assert(/^[a-z0-9-]+$/.test(label) && /^\d+$/.test(port));
const dir='.review/maps-2/'+label;
mkdirSync(dir,{recursive:true});
const regions={
  malazan:[470,125,215,125],
  inheritance:[768,460,344,200],
  'middle-earth':[527,179,306,211],
  asoiaf:[740,395,453,318],
};
const origin='http://127.0.0.1:'+port;
const browser=await chromium.launch({channel:process.env.FICTION_ATLAS_BROWSER_CHANNEL||'chrome',headless:true});
const errors=[],results=[];
try {
  for(const [world,region] of Object.entries(regions)){
    if(requested.length&&!requested.includes(world))continue;
    const start=Date.now();
    const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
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
      for(const [view,frame] of [['world',[500,300,1030,630]],['region',region]]){
        const response=await page.evaluate(rect=>window.showArea(rect),frame);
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
