import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const art = process.argv.includes('--art');
const base = art ? '.review/goal2b/' : '.review/goal2/';
const load = (dir) => JSON.parse(readFileSync(base + dir + '/metrics.json', 'utf8'));
const before = load('before'),
  after = load('final');
const pairs = ['desktop', 'split'].map((name) => {
  const first = before.viewports[name],
    last = after.viewports[name];
  const metrics = [first, last].map((v) => {
    const p = v.performance;
    const textures = p.trips.map((t) => t.textures);
    const close = v.captures['1x'].poses.find((row) => row.name === 'maiten-crossing');
    return [
      Math.round(p.cold.readerReadyMs) + ' ms',
      Math.round(p.cold.transferredBytes / 1024) + ' KiB',
      p.moving.medianMs.toFixed(1) + ' / ' + p.moving.p95Ms.toFixed(1) + ' ms',
      close.frame.draws.toLocaleString() + ' / ' + close.frame.triangles.toLocaleString(),
      Math.min(...textures) + '–' + Math.max(...textures),
    ];
  });
  return { name, metrics };
});
if (after.flags.length) console.warn(after.flags);
for (const { name } of pairs)
  for (const dir of ['before', 'final'])
    for (const file of [
      '1x-journey.mp4',
      '1x-world.png',
      '1x-greenwater-woodland.png',
      '1x-maiten-crossing.png',
    ]) {
      const path = base + dir + '/' + name + '-' + file;
      if (!existsSync(path)) throw new Error('Missing ' + path);
    }
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fiction Atlas · A closer look</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:clamp(14px,3vw,42px);max-width:1540px;background:#0c212b;color:#f6eed6;font:16px/1.55 system-ui}
h1,h2{font:normal clamp(28px,3.2vw,48px)/1.13 Georgia,serif;margin:6px 0 16px}h2{font-size:24px;margin-top:30px}
p{color:#c1d0cd;margin:7px 0 22px}small,label,th{font-size:12px;color:#dfc688;letter-spacing:.08em}small{text-transform:uppercase}
nav{display:flex;flex-wrap:wrap;align-items:flex-end;gap:16px}
label{display:grid;gap:6px}select{background:#112d37;padding:9px;color:#fff4d4;border:1px solid #998662;border-radius:6px;font:15px system-ui}
label:last-child{flex:1 0 130px}input{accent-color:#e0bb74;min-height:32px}
#pair{position:relative;--split:50%;overflow:hidden;border:1px solid #6a6854;margin:17px auto;border-radius:8px;max-width:1440px}
#pair img{width:100%;display:block}
#old{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--split)) 0 0)}
#pair::after{content:"";position:absolute;inset:0 auto 0 var(--split);width:2px;background:#ffe4ac;box-shadow:0 0 4px #000}
#pair b{position:absolute;bottom:12px;padding:4px 14px;background:#112730ef;border-radius:5px;font-weight:500}
#pair b:first-of-type{left:12px}#pair b:last-of-type{right:12px}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;text-align:left}td,th{padding:8px;border-bottom:1px solid #36525b}section{overflow-x:auto}
aside{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))}
video{width:100%;max-height:70vh;display:block}a{color:#e5be77}
</style>
<small>Fiction Atlas / Malazan / Goal 2${art ? 'B' : ''}</small><h1>A closer look at the map</h1>
<p>Gardens of the Moon · Chapter 5 completed.${art ? ' Capustan uses the opening map of Memories of Ice.' : ''} Move the divider to compare the same camera position in both builds.</p>
<nav><label>Scene<select id="pose">
<option value="maiten-crossing">Maiten River bridge</option><option value="maiten-oblique">Oblique crossing</option>
<option value="maiten-off-centre">Off-centre selection</option><option value="darujhistan">Darujhistan</option>
<option value="lake-azur">Lake Azur</option><option value="greenwater-woodland">Greenwater Lake</option>
${
  art
    ? `<option value="genabaris-coast">Genabaris coastline</option><option value="genabaris-harbour">Genabaris harbour</option>
<option value="capustan-gate">Capustan · south gate</option><option value="capustan-centre">Capustan · central square</option>`
    : ''
}
<option value="greenwater-reversal">Zoom reversal</option><option value="world">Overview</option><option value="world-return">Return</option>
</select></label>
<label>Window<select id="size"><option value="desktop">1440 × 900</option><option value="split">680 × 870</option></select></label>
<label>Display<select id="ratio"><option>1x</option><option>2x</option><option value="flatMaterials">No textures</option><option value="reducedMotion">Reduced motion</option></select></label>
<label>Before / after<input type="range" id="bar" min="0" max="100" value="50"></label></nav>
<div id="pair"><img id="newMap" alt="Updated map"><img id="old" alt="Original map"><b>Before</b><b>After</b></div>
<h2>Continuous descent and return</h2><aside><div>Before<video controls muted playsinline preload="metadata"></video></div><div>After<video controls muted playsinline preload="metadata"></video></div></aside>
<h2>Measured on the same Mac</h2>
<p>Ten journeys per size. Motion shows median and 95th percentile frame intervals. The crossing counts include shadow passes. Textures show the range after returning to overview.</p>
<section><table><thead><tr><th>Build</th><th>Ready</th><th>Cold transfer</th><th>Motion</th><th>Draws / triangles at bridge</th><th>Textures</th></tr></thead>
<tbody>${pairs.map((p) => p.metrics.map((row, i) => '<tr><td>' + p.name + ' · ' + (i ? 'after' : 'before') + '</td>' + row.map((value) => '<td>' + value + '</td>').join('') + '</tr>').join('')).join('')}</tbody></table></section>
<p><a href="before/metrics.json">Original readings</a> · <a href="final/metrics.json">Updated readings</a></p>
<script>
const get=id=>document.getElementById(id),pose=get('pose'),size=get('size'),ratio=get('ratio'),pair=get('pair');
function update(){
  const full=['1x','2x'].includes(ratio.value);
  for(const opt of pose.options)opt.disabled=!full&&!['greenwater-woodland','maiten-crossing','lake-azur'].includes(opt.value);
  if(pose.selectedOptions[0].disabled)pose.value='maiten-crossing';
  const key=size.value+'-'+ratio.value+'-'+pose.value+'.png';
  get('old').src='before/'+key;
  get('newMap').src='final/'+key;
  pair.style.maxWidth=size.value==='desktop'?'1440px':'680px';
  document.querySelectorAll('video').forEach((v,i)=>{
    const path=(i?'final/':'before/')+size.value+'-1x-journey.mp4';
    if(v.getAttribute('src')!==path)v.src=path;
  });
}
for(const s of document.querySelectorAll('select'))s.onchange=update;
get('bar').oninput=e=>pair.style.setProperty('--split',e.target.value+'%');update();
</script></html>`;
writeFileSync(base + 'compare.html', html);
