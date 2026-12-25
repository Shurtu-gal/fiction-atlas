// Pair the chart captures offline. Keep both the art and the reader outside the page bundle.
import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';

const root='.review/maps-2/';
const worlds={
  malazan:['Malazan','Seven Cities','Follow the north coast between the two seas and look for the low country between the mountain belts.'],
  inheritance:['Inheritance','Beor Mountains','Trace the Spine along the west coast. In the south, follow the valleys between the Beor ridges.'],
  'middle-earth':['Middle-earth','Misty Mountains and Anduin','Follow the river valleys between the range and the forest, then look down the coast to the southern estuaries.'],
  asoiaf:['A Song of Ice and Fire','Eastern Essos and Jade Sea','Compare the eastward reach of the mainland and the channels between the southern landmasses.'],
};
const frames=run=>JSON.parse(readFileSync(root+run+'/frames.json','utf8'));
const before=frames('before'),after=frames('after');
const expected=Object.keys(worlds).flatMap(id=>['world','region'].flatMap(view=>[1280,680].map(width=>[id,view,width].join('-'))));
for(const list of [before,after])assert.deepEqual(list.map(f=>f.name).sort(),[...expected].sort());
for(const name of expected){
  const [a,b]=[before,after].map(list=>list.find(f=>f.name===name));
  assert.deepEqual(a.frame,b.frame,name);
  assert.deepEqual(a.pose,b.pose,name);
  assert(a.triangles>0 && b.triangles>0,name);
  const images=['before','after'].map(run=>readFileSync(root+run+'/'+name+'.png'));
  for(const image of images){
    assert.equal(image.readUInt32BE(0),0x89504e47);
    assert.equal(image.readUInt32BE(16),Number(name.split('-').at(-1)),name);
    assert.equal(image.readUInt32BE(20),800,name);
  }
  assert(!images[0].equals(images[1]),'Identical capture '+name);
}
const reading=[1280,680].filter(w=>existsSync(root+'pale-'+w+'.png')).map(w=>
  '<a href="pale-'+w+'.png">Chapter 2 · '+w+' px</a>').join(' &nbsp; ');
writeFileSync(root+'index.html',`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Four worlds · Physical map review</title>
<style>
*{box-sizing:border-box}body{background:#09191e;color:#f3ecdc;margin:0;font:15px/1.5 system-ui,sans-serif}
main{max-width:1344px;margin:auto;padding:clamp(14px,2.4vw,32px)}
header,.line,.tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
header,.line{justify-content:space-between}small{font:600 11px system-ui;letter-spacing:.16em;text-transform:uppercase;color:#e1bf84}
h1{font:400 clamp(27px,3vw,42px)/1.14 Georgia,serif;margin:.16em 0}
button,select{background:#102c33;border:1px solid #335158;border-radius:6px;font:inherit;color:inherit;padding:7px 11px;cursor:pointer}
select:hover,button:hover{background:#24434a}button[aria-pressed=true]{background:#e7c897;color:#15232a}
a{color:#efd2a3;text-underline-offset:4px}p{color:#b7c8c9;margin:10px 0 15px}
#pair{isolation:isolate;position:relative;max-width:100%;margin:0 auto;border-radius:4px;overflow:hidden;background:#0a202d;--split:50%}
img{display:block;width:100%;height:100%;object-fit:contain}
#new{position:absolute;inset:0;clip-path:inset(0 0 0 var(--split))}
.tag{position:absolute;top:12px;background:#08181fdd;padding:4px 9px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;border-radius:4px;color:#ffefca}
#original{left:12px}#revised{right:12px}
input{position:absolute;opacity:0;inset:0;cursor:ew-resize;width:100%;height:100%;margin:0;touch-action:pan-y}
input::-webkit-slider-thumb{appearance:none;width:1px}input{-webkit-appearance:none}
#pair:focus-within{outline:2px solid #fff;outline-offset:4px}
i{position:absolute;top:0;bottom:0;left:var(--split);width:2px;background:#ffe8bf;transform:translateX(-50%);box-shadow:0 0 6px #132120}
i:after{content:'‹  ›';font:20px/34px Georgia;text-align:center;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);border:1px solid #efd2a3;color:#efd2a3;background:#0c222a;width:34px;height:34px;border-radius:100%}
.line{margin-top:15px}footer{margin-top:18px;border-top:1px solid #304b50;font-size:14px;color:#b7c8c9;padding-top:13px}summary{cursor:pointer}
@media(max-width:650px){body{font-size:13px}button,select{padding:7px 9px}.tools{gap:5px}}
</style>
<main>
<header><div><small>Fiction Atlas &nbsp; / &nbsp; Base maps &nbsp; / &nbsp; 01</small><h1>Four worlds in relief</h1></div>
<div class="tools"><select id="world" aria-label="World">${Object.entries(worlds).map(([id,[name]])=>'<option value="'+id+'">'+name+'</option>').join('')}</select>
<select id="scale" aria-label="Map scale"><option value="world">Whole map</option><option value="region">Region</option></select>
<select id="width" aria-label="Window size"><option value="1280">Desktop · 1280</option><option value="680">Split · 680</option></select></div></header>
<p id="guide"></p>
<div id="pair"><img id="old" alt=""><img id="new" alt="">
<span class="tag" id="original">Before</span><span class="tag" id="revised">After</span><i aria-hidden="true"></i>
<input type="range" min="0" max="100" value="50" aria-label="Proportion showing the original map"></div>
<div class="line"><a id="left">Original PNG</a><div class="tools"><button data-value="100">Before</button><button data-value="50">Compare</button><button data-value="0">After</button></div><a id="right">Revised PNG</a></div>
<footer>Drag the divider or focus it and use the arrow keys. Both sides share the same camera and window. Physical geography is visible across the series. Story layers are off.
${reading?'<details><summary>Optional reading view · Gardens of the Moon through Chapter 2</summary>'+reading+'</details>':''}</footer></main>
<script>
const worlds=${JSON.stringify(worlds)},get=id=>document.getElementById(id);
const pair=get('pair'),slider=pair.querySelector('input'),buttons=document.querySelectorAll('button');
function slide(){
  pair.style.setProperty('--split',slider.value+'%');
  get('original').hidden=slider.value<20;
  get('revised').hidden=slider.value>80;
  pair.querySelector('i').hidden=slider.value==='0'||slider.value==='100';
  slider.setAttribute('aria-valuetext',slider.value+'% original, '+(100-slider.value)+'% revised');
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.value===slider.value));
}
for(const b of buttons)b.onclick=()=>{slider.value=b.dataset.value;slide()};
slider.oninput=slide;
function show(){
  const id=get('world').value,scale=get('scale').value,w=get('width').value;
  const [name,region,guide]=worlds[id],path=[id,scale,w].join('-')+'.png';
  get('scale').options[1].textContent=region;
  get('guide').textContent=guide;
  pair.style.width=w+'px'; pair.style.aspectRatio=w+' / 800';
  const area=scale==='region'?region:name;
  get('old').alt=area+' before';get('new').alt=area+' after';
  get('old').src=get('left').href='before/'+path;get('new').src=get('right').href='after/'+path;
}
for(const s of document.querySelectorAll('select'))s.onchange=show;
show();slide();
</script></html>`);
console.log('Verified '+expected.length+' matched camera pairs. Open '+root+'index.html');
