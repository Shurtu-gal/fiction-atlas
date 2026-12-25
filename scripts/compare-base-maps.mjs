// Pair the chart captures offline. Keep both the art and the reader outside the page bundle.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

import { views, reviewFolder } from './base-map-frames.mjs';
import { matchFrames } from './scene-study.mjs';
const round = process.env.ATLAS_REVIEW_ROUND ?? '1';
const third = round.startsWith('3');
const second = third || process.env.ATLAS_REVIEW_ROUND === '2';
const root = reviewFolder(round);
const landscapes = round === '3c';
const flights = landscapes ? 'motion-return' : 'motion-final';
const baseline = second && !third ? 'previous' : 'before';
const worlds = {
  malazan: [
    'Malazan',
    'Seven Cities',
    'Follow the north coast between the two seas and look for the low country between the mountain belts.',
  ],
  inheritance: [
    'Inheritance',
    'Beor Mountains',
    'Trace the Spine along the west coast. In the south, follow the valleys between the Beor ridges.',
  ],
  'middle-earth': [
    'Middle-earth',
    'Misty Mountains and Anduin',
    'Follow the river valleys between the range and the forest, then look down the coast to the southern estuaries.',
  ],
  asoiaf: [
    'A Song of Ice and Fire',
    'Eastern Essos and Jade Sea',
    'Compare the eastward reach of the mainland and the channels between the southern landmasses.',
  ],
};
if (second) {
  worlds.malazan[2] =
    'Look for the bays around Lether, the channels through Falar and the change from Assail to Bael.';
  worlds.inheritance[2] =
    'Trace the woodland around Ardwen and the open ground from the desert into the Beor valleys.';
  worlds['middle-earth'][2] =
    'Compare Forochel, the clearings in Mirkwood and the river mouths below the White Mountains.';
  worlds.asoiaf[2] =
    'Compare the distance from Slaver’s Bay to the far east, then follow the islands into the Saffron Straits.';
}
const choices = Object.fromEntries(
  Object.keys(worlds).map((id) => [id, views(id, second).map(([key, [name]]) => [key, name])]),
);
const frames = (run) => JSON.parse(readFileSync(root + run + '/frames.json', 'utf8'));
const before = frames(baseline),
  after = frames('after');
const expected = Object.keys(worlds).flatMap((id) =>
  choices[id].flatMap(([view]) => [1280, 680].map((width) => [id, view, width].join('-'))),
);
for (const list of [before, after]) assert.deepEqual(list.map((f) => f.name).sort(), [...expected].sort());
function verifyImages(paths, width) {
  const images = paths.map((path) => readFileSync(root + path + '.png'));
  for (const image of images) {
    assert.equal(image.readUInt32BE(0), 0x89504e47);
    assert.equal(image.readUInt32BE(16), width, paths[0]);
    assert.equal(image.readUInt32BE(20), 800, paths[0]);
  }
  assert(!images[0].equals(images[1]), 'Identical capture ' + paths[0]);
}
for (const name of expected) {
  const [a, b] = [before, after].map((list) => list.find((f) => f.name === name));
  assert.deepEqual(a.frame, b.frame, name);
  assert.deepEqual(a.pose, b.pose, name);
  assert(a.triangles > 0 && b.triangles > 0, name);
  verifyImages(
    [baseline, 'after'].map((run) => run + '/' + name),
    Number(name.split('-').at(-1)),
  );
}
// The closer studies use the reader's normal camera, unlike the fixed
// top-down plates. Keep their capture manifests separate and share the viewer.
const studiesByView = {};
if (landscapes) {
  assert.deepEqual(frames('reader-before'), frames('reader'), 'Different opening titles, views or distances');
  const runs = ['p2-start', 'p2-polish'];
  const pairs = matchFrames(...runs.map((run) => frames('../' + run)));
  for (const id of Object.keys(worlds)) {
    const stages = { close: 'Close', region: 'Region', world: 'World' };
    if (id === 'inheritance') stages.search = 'Search';
    const extra = [];
    for (const [stage, label] of Object.entries(stages)) {
      const key = 'land-' + stage;
      for (const width of [680, 1280]) {
        const name = [id, stage, width].join('-');
        const frame = pairs.find(([f]) => f.name === name)?.[0];
        assert(frame && frame.world === id && frame.stage === stage && frame.width === width, name);
        const paths = runs.map((run) => '../' + run + '/' + name);
        verifyImages(paths, width);
        studiesByView[[id, key, width].join('-')] = paths;
        if (width === 1280) extra.push([key, label + ' · ' + frame.place]);
      }
    }
    choices[id].unshift(...extra, ['reader', 'Opening reader view']);
  }
}
const movies = {},
  references = {
    malazan: '../maps-2b/comparison/world-2025.png',
    inheritance: '../../references/images/alagaesia-relief.png',
    'middle-earth': '../../references/images/westlands-parchment.png',
    asoiaf: '../../references/images/map_natural.jpg',
  };
const studies = {
  malazan:
    'Follow the island chain from Seven Cities through Falar to Quon Tali. The reconstruction places the outlying islands farther apart. Several smaller groups still have simplified outlines.',
  inheritance:
    'Trace the Spine down the west coast, then follow Du Weldenvarden across the north. Look for the lakes between the eastern Beor ridges. The southern crests still repeat more regularly than in the relief drawing.',
  'middle-earth':
    'Follow the Anduin between the Misty Mountains and Mirkwood, then turn east at the White Mountains. Compare the breaks in the forest and the open ground towards Rhûn. The drawing covers the Westlands of the Third Age.',
  asoiaf:
    'Use the natural terrain drawing for Westeros, the Narrow Sea and western Essos. It ends well before the eastern edge of the atlas. The distance east from Volantis has increased, with more room for the coast around Slaver’s Bay.',
};
const previews = {};
if (third) {
  const { worlds: trips } = JSON.parse(readFileSync(root + flights + '/summary.json', 'utf8'));
  for (const id of Object.keys(worlds)) {
    for (const width of [1280, 680])
      verifyImages(
        ['reader-before', 'reader'].map((run) => run + '/' + id + '-' + width),
        width,
      );
    if (!landscapes) choices[id].splice(1, 0, ['reader', 'Opening reader view']);
    const trip = trips.find((t) => t.world === id);
    assert(trip?.returned && !trip.errors.length && existsSync(root + flights + '/' + id + '.mp4'), id);
    movies[id] = { place: trip.place, ...trip.performance, heap: trip.peak.jsHeapMiB };
    if (!existsSync(root + references[id])) delete references[id];
    const preview = 'studies/' + id + '.jpg';
    if (existsSync(root + preview)) previews[id] = preview;
  }
}
const reading = [1280, 680]
  .filter((w) => existsSync(root + 'pale-' + w + '.png'))
  .map((w) => '<a href="pale-' + w + '.png">Chapter 2 · ' + w + ' px</a>')
  .join(' &nbsp; ');
const other = landscapes
  ? '../maps-3b/index.html'
  : second && !third
    ? '../maps-2/index.html'
    : '../maps-2b/index.html';
const adjacent = existsSync(root + other)
  ? '<a href="' +
    other +
    '">' +
    (landscapes ? 'Phase 1 review' : second && !third ? 'First review' : 'Second review') +
    '</a>'
  : '';
const readers =
  second &&
  !third &&
  Object.keys(worlds).every((id) =>
    [680, 1280].every((w) => existsSync(root + 'reader/' + id + '-' + w + '.png')),
  );
writeFileSync(
  root + 'index.html',
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Four worlds · Physical map review</title>
<style>
*{box-sizing:border-box}body{background:#09191e;color:#f3ecdc;margin:0;font:15px/1.5 system-ui,sans-serif}
main{max-width:1344px;margin:auto;padding:clamp(14px,2.4vw,32px)}
header,.line,.tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
header,.line{justify-content:space-between}small{font:600 11px system-ui;letter-spacing:.16em;text-transform:uppercase;color:#e1bf84}
h1{font:400 clamp(27px,3vw,42px)/1.14 Georgia,serif;margin:.16em 0}
button,select{background:#102c33;border:1px solid #335158;border-radius:6px;font:inherit;color:inherit;padding:7px 11px;cursor:pointer}
select,.tools{max-width:100%}select:hover,button:hover{background:#24434a}button[aria-pressed=true]{background:#e7c897;color:#15232a}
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
.line{margin:12px 0 10px}.line p{margin:0}#position{color:#e1bf84;font-variant-numeric:tabular-nums}#reader{margin-right:16px}#pair{max-width:min(100%,var(--max))}#pair>input{touch-action:pan-y}button:focus-visible,select:focus-visible{outline:2px solid #e1bf84}footer{margin-top:18px;border-top:1px solid #304b50;font-size:14px;color:#b7c8c9;padding-top:13px}summary{cursor:pointer}
details{padding:7px 0}summary{color:#efd2a3}
.study-pair{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(315px,100%),1fr));margin-bottom:12px}
.study-pair img{aspect-ratio:1.6;height:auto;margin-top:10px;background:#081419}
@media(max-width:650px){body{font-size:13px}button,select{padding:7px 9px}.tools{gap:5px}}
</style>
<main>
<header><div><small>Fiction Atlas &nbsp; / &nbsp; ${landscapes ? 'Landscapes &nbsp; / &nbsp; Phase 2' : 'Base maps &nbsp; / &nbsp; ' + (third ? '0' + round : second ? '02' : '01')}</small><h1>Four worlds in relief</h1></div>
<div class="tools"><select id="world" aria-label="World">${Object.entries(worlds)
    .map(([id, [name]]) => '<option value="' + id + '">' + name + '</option>')
    .join('')}</select>
<select id="scale" aria-label="Map scale"></select>
<select id="width" aria-label="Window size"><option value="1280">Desktop · 1280</option><option value="680">Split · 680</option></select></div></header>
<div class="line"><p id="guide"></p>
<div class="tools"><button id="back" aria-label="Previous view">←</button><span id="position" aria-live="polite"></span><button id="next" aria-label="Next view">→</button></div></div>
<div id="pair"><img id="old" alt=""><img id="new" alt="">
<span class="tag" id="original">Before</span><span class="tag" id="revised">After</span><i aria-hidden="true"></i>
<input type="range" min="0" max="100" value="50" aria-label="Proportion showing the original map"></div>
<div class="line"><a id="left">Original PNG</a><div class="tools"><button data-value="100">Before</button><button data-value="50">Compare</button><button data-value="0">After</button></div><a id="right">Revised PNG</a></div>
<footer>Drag the divider or focus it and use the arrow keys. Both sides use the same camera and window. ${third ? 'Physical views hide labels and story layers. Opening views show the reader with a fresh profile.' : 'Story layers are off.'}
${third ? 'Land beyond the original sheets and smaller branching ridges are illustrative.' : second ? 'The outer wash illustrates where the surveyed land continues. Names and events still depend on reading progress.' : ''}
${
  third
    ? `<div class="line"><div class="tools"><a id="trip">Watch the flight</a><a id="trace">Frame data</a><a id="reference">Local reference</a></div>
<div class="tools">${['overview', 'region']
        .filter((k) => existsSync(root + 'after-' + k + '.jpg'))
        .map(
          (k) =>
            '<a href="after-' + k + '.jpg">' + (k === 'overview' ? 'Four worlds' : 'Four regions') + '</a>',
        )
        .join(' ')}</div></div>
<details id="study"><summary>Compare the saved reference with the revised world</summary>
<p id="notes"></p>
<div class="study-pair"><a id="plate">Saved reference<img alt="Saved geographical reference"></a><a id="chart">Revised atlas<img alt="Revised physical map"></a></div>
The two maps use different extents and scales. Open either image for the full version.</details>
<p id="stats"></p>
<details><summary>How to read the measurements</summary><p>Headless Chrome recorded a continuous approach, wheel zoom, pan, rotation, tilt and return at 1280 × 800. All four runs returned to their initial camera and checkpoint. Timings use successive map draws during active motion. Recordings play at 30 fps. Peak JavaScript heap excludes GPU memory.</p></details>`
    : ''
}
<p>${readers ? '<a id="reader">Opening reader view</a>' : ''}${adjacent}
${landscapes && existsSync(root + 'motion-measure/summary.json') ? ' · <a href="motion-measure/summary.json">Unrecorded trips</a>' : ''}</p>
${reading ? '<details><summary>Optional reading view · Gardens of the Moon through Chapter 2</summary>' + reading + '</details>' : ''}</footer></main>
<script>
const worlds=${JSON.stringify(worlds)},choices=${JSON.stringify(choices)},get=id=>document.getElementById(id);
const movies=${JSON.stringify(movies)},references=${JSON.stringify(references)};
const previews=${JSON.stringify(previews)},studies=${JSON.stringify(studies)};
const terrainPairs=${JSON.stringify(studiesByView)};
function study(){
  const id=get('world').value;
  if(!get('study')?.open || !references[id] || get('study').dataset.world===id)return;
  get('study').dataset.world=id;
  get('notes').textContent=studies[id];
  get('plate').href=references[id];
  get('plate').querySelector('img').src=previews[id]||references[id];
  get('chart').querySelector('img').src=get('chart').href='after/'+id+'-world-1280.png';
}
if(get('study'))get('study').ontoggle=study;
const pair=get('pair'),slider=pair.querySelector('input'),buttons=document.querySelectorAll('[data-value]');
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
function size(){
  pair.style.setProperty('--max',Math.max(380,(innerHeight-245))*get('width').value/800+'px');
}
function show(){
  const id=get('world').value,scale=get('scale').value,w=get('width').value;
  const [name,,guide]=worlds[id],path=[id,scale,w].join('-')+'.png';
  const order=get('scale').selectedIndex;
  const [key,caption]=choices[id][order];
  get('position').textContent=(order+1)+' / '+choices[id].length;
  const terrain=terrainPairs[[id,key,w].join('-')];
  get('guide').textContent=key==='reader'?'Compare the first view with the reader controls and labels visible.':
    key==='land-search'?'Compare the forest around the Kirtan marker after using Search.':
    terrain?'Follow the ground, water and treelines at the same camera position with buildings and lettering hidden.':guide;
  pair.style.width=w+'px'; pair.style.aspectRatio=w+' / 800';size();
  const area=name+' · '+caption;
  get('old').alt=area+' before';get('new').alt=area+' after';
  get('old').src=get('left').href=terrain?terrain[0]+'.png':key==='reader'?'reader-before/'+id+'-'+w+'.png':'${baseline}/'+path;
  get('new').src=get('right').href=terrain?terrain[1]+'.png':key==='reader'?'reader/'+id+'-'+w+'.png':'after/'+path;
  if(movies[id]){
    const m=movies[id];
    get('trip').textContent='Watch the flight to '+m.place;
    get('trip').href='${flights}/'+id+'.mp4';
    get('trace').href='${flights}/'+id+'.json';
    get('reference').hidden=!references[id];
    if(references[id])get('reference').href=references[id];
    get('study').hidden=!references[id];
    study();
    get('stats').textContent=m.meanFps.toFixed(1)+' fps average · '+m.p95Ms.toFixed(1)+' ms at the 95th percentile · '+m.worstMs+' ms longest frame · '+Math.round(m.heap)+' MiB peak JS heap';
  }
  if(get('reader'))get('reader').href='reader/'+id+'-'+w+'.png';
  const address='#'+[id,key,w].join('/');
  if(location.hash!==address)history.replaceState(null,'',address);
}
function selectViews(preferred){
  const list=get('scale');
  list.replaceChildren(...choices[get('world').value].map(([key,name])=>new Option(name,key)));
  if(preferred && Array.from(list.options).some(o=>o.value===preferred)) list.value=preferred;
  show();
}
function step(shift){
  const list=get('scale');
  list.selectedIndex=(list.selectedIndex+shift+list.length)%list.length;show();
}
get('world').onchange=()=>selectViews(get('scale').value);
get('scale').onchange=get('width').onchange=show;
get('next').onclick=()=>step(1);
get('back').onclick=()=>step(-1);
window.onresize=size;
function restore(){
  const [id,key,w]=location.hash.slice(1).split('/');
  if(Object.hasOwn(choices,id))get('world').value=id;
  if(['680','1280'].includes(w))get('width').value=w;
  selectViews(key);
}
window.onhashchange=restore;
restore();slide();
</script></html>`,
  { flag: 'wx' },
);
console.log(
  'Verified ' +
    (expected.length + Object.keys(studiesByView).length) +
    ' matched camera pairs' +
    (third ? ', eight opening pairs and four return trips' : '') +
    '. Open ' +
    root +
    'index.html',
);
