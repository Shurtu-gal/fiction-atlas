// Local QA only. Some of the scenes show later geography and book names.
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = '.review/goal3';
const captures = (group) =>
  readdirSync(join(folder, group))
    .filter((f) => f.endsWith('.png'))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
const items = [];
for (const [series, label] of [
  ['water', 'Terrain'],
  ['cities', 'Town detail'],
]) {
  for (const file of captures(series + '-before')) {
    const after = series + '-final/' + file;
    if (!existsSync(join(folder, after))) throw Error(after);
    const name = file.slice(0, -4).replace(/^(\d+)-/, (_, w) => (series === 'cities' ? '1240' : w) + ' · ');
    items.push([label + ' · ' + name, series + '-before/' + file, after]);
  }
}
for (const width of [1280, 680]) {
  for (const [name, stages] of [
    ['Coral', ['coral-early', 'coral-later']],
    ['Unta', ['unta-estates', 'unta-skyline']],
  ]) {
    const files = stages.map((id) => 'plans/' + width + '-' + id + '.png');
    for (const f of files) if (!existsSync(join(folder, f))) throw Error(f);
    items.push(['Reading progress · ' + width + ' · ' + name, ...files]);
  }
}
for (const [group, title] of [
  ['catalogue', 'City'],
  ['plans', 'Era'],
  ['tour', 'Plate'],
]) {
  for (const file of captures(group))
    items.push([title + ' · ' + file.slice(0, -4), null, group + '/' + file]);
}
writeFileSync(
  join(folder, 'compare.html'),
  `<!doctype html><html lang="en"><meta charset="utf-8">
<title>Malazan · Geographic review</title><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{background:#132327;color:#feedd0;font:16px system-ui;margin:0;text-align:center}
header{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:.6em;padding:.65em}
button,select{background:#234344;color:inherit;font:inherit;border:1px solid #657770;padding:.35em;border-radius:.4em;max-width:92vw}
input{width:min(33vw,390px);accent-color:#e6b776}
aside{font-size:.88rem;color:#cfdbd1;margin:.4em 0 .8em}
figure{display:inline-block;margin:0;position:relative;max-width:100%}
img{display:block;max-height:calc(100dvh - 148px);max-width:100%;object-fit:contain}
#past{position:absolute;top:0;left:0;width:100%;height:100%}
i{position:absolute;top:0;bottom:0;width:2px;background:white;box-shadow:0 0 5px black}
[hidden]{display:none}
</style><header><button id="prev" aria-label="Previous view">←</button><select aria-label="Map view"></select><button id="next" aria-label="Next view">→</button>
<label>Earlier <input type="range" aria-label="Position of earlier view" value="46"> Later</label></header>
<aside>Private review · Contains later geography. Slide to compare the same view where two captures are available.</aside>
<figure><img id="now" alt="Current view"><img id="past" alt="Earlier view"><i></i></figure>
<script>
const rows=${JSON.stringify(items)}, get=s=>document.querySelector(s), select=get('select'), range=get('input');
for(const [name] of rows)select.add(new Option(name));
function slide(){get('#past').style.clipPath='inset(0 '+(100-range.value)+'% 0 0)';get('i').style.left=range.value+'%'}
function show(){
  const [name,a,b]=rows[select.selectedIndex];
  get('#now').src=b;
  get('#now').alt=name;
  get('#past').hidden=get('i').hidden=get('label').hidden=!a;
  if(a)get('#past').src=a;
  slide();
}
get('#prev').onclick=()=>{select.selectedIndex=(select.selectedIndex+rows.length-1)%rows.length;show()};
get('#next').onclick=()=>{select.selectedIndex=(select.selectedIndex+1)%rows.length;show()};
select.onchange=show;range.oninput=slide;show();
</script></html>`,
);
console.log(items.length, 'views including', items.filter((row) => row[1]).length, 'paired captures');
