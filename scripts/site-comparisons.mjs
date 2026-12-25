// Private and offline. Never copy these comparisons, or any review data, into dist.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const final = process.argv.includes('--final');
const joint = final || process.argv.includes('--joint');
const survey = joint || process.argv.includes('--towns');
const editions = joint ? ['joint-original', final ? 'joint-final' : 'joint-fitted'] : ['before', 'after'];
const folder = resolve(survey ? '.review' : '.review/site-pairs');
const prefix = survey && !joint ? 'towns-' : '';
const suffix = survey ? '' : "'-'+get('scale').value+";
const series = {
  inheritance: 'Inheritance',
  'middle-earth': 'Middle-earth',
  asoiaf: 'A Song of Ice and Fire',
};
const rows = [];
let matched = 0;
for (const [id, world] of Object.entries(series)) {
  const review = JSON.parse(await readFile('series/' + id + '/review.json', 'utf8'));
  const latest = new Map(review.approaches.filter((a) => a.site).map((a) => [a.place, a]));
  if (survey) {
    latest.clear();
    const volume = review.volumes.at(-1);
    for (const p of [...review.places.filter((p) => p.kind === 'city'), { id: 'world' }])
      latest.set(p.id, { volume: volume.id, section: volume.sections.at(-1).id });
  }
  for (const [place, a] of latest) {
    const name = place === 'world' ? 'Overview' : review.places.find((p) => p.id === place).name;
    const book = review.volumes.find((b) => b.id === a.volume);
    const chapter = book.sections.find((s) => s.id === a.section).name;
    if (!/^[a-z0-9-]+$/.test(place)) throw Error('Unexpected filename');
    const row = { world, place, id, name, release: book.title + ' · ' + chapter };
    for (const scale of survey ? ['town'] : ['overview', 'region', 'approach'])
      for (const width of [1280, 680]) {
        const relative = id + '/' + width + '-' + place + (survey ? '' : '-' + scale) + '.png';
        const [previous, current] = await Promise.all(
          editions.map(async (dir) => {
            const bytes = await readFile(resolve(folder, prefix + dir, relative));
            if (
              bytes.toString('ascii', 1, 4) !== 'PNG' ||
              bytes.readUInt32BE(16) !== width ||
              bytes.readUInt32BE(20) !== 850
            )
              throw Error('Wrong image dimensions for ' + relative);
            return bytes;
          }),
        );
        if (scale === 'approach' && previous.equals(current)) throw Error('Unchanged descent ' + relative);
        if (final && place !== 'world') {
          const region = await readFile(
            resolve(folder, editions[1], relative.replace('.png', '-region.png')),
          );
          if (region.readUInt32BE(16) !== width || region.readUInt32BE(20) !== 850)
            throw Error('Wrong region dimensions for ' + relative);
        }
        matched++;
      }
    rows.push(row);
  }
}
const data = JSON.stringify(rows).replaceAll('<', '\\u003c');
await writeFile(
  resolve(folder, final ? 'latest.html' : joint ? 'joint.html' : survey ? 'towns.html' : 'index.html'),
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fiction Atlas · Map studies</title>
<style>
:root{color-scheme:dark;background:#0a1d24;color:#ffefd7;font:16px/1.45 system-ui}
body{margin:0 auto;max-width:1680px;padding:3vw}h1{font:normal clamp(26px,3vw,45px) Georgia;margin:.35em 0}
small,figcaption{color:#d7b678;text-transform:uppercase;font-weight:600;font-size:.74rem;letter-spacing:.12em}
form,section{display:flex;flex-wrap:wrap;gap:1em;align-items:center}figure{margin:0;flex:1 1 370px}
img{width:100%;max-height:73vh;object-fit:contain;object-position:top center;margin:.5em 0}
figcaption{text-align:center}select,button{border:1px solid #537079;border-radius:6px;font:inherit;background:#133441;color:inherit;padding:.55em}
p{color:#c5d9d4}button{cursor:pointer}dialog{border:1px solid #b4965a;border-radius:12px;max-width:min(80vw,480px);padding:26px;background:#133441}
dialog::backdrop{background:#07191eef}#content[hidden]{display:none}
</style>
<dialog id="warning" aria-labelledby="warn"><small>Private visual review</small><h1 id="warn">Spoilers across three series</h1>
<p>These local comparisons show settings from later chapters. They open separately from the atlas and leave your saved reading positions untouched.</p>
<form method="dialog"><button value="ready">View comparisons</button></form></dialog>
<main hidden id="content"><small>Fiction Atlas · ${matched} matched views</small><h1 id="name"></h1>
<form><select aria-label="Place" id="place"></select>
<select ${survey ? 'hidden' : ''} id="scale" aria-label="Map distance"><option value="approach">Approach</option><option value="region">Region</option><option value="overview">Overview</option></select>
<select id="width" aria-label="Window width"><option value="1280">Desktop</option><option value="680">Split window</option></select>
<button id="next" type="button">Next place →</button>
${final ? '<a style="color:#e6c287" id="context" target="_blank" rel="noopener">Surrounding region ↗</a>' : ''}</form><p id="book"></p>
<section><figure><figcaption>Before · Saved atlas</figcaption><a target="_blank" rel="noopener"><img alt="Previous map"></a></figure>
<figure><figcaption>After · Current atlas</figcaption><a target="_blank" rel="noopener"><img alt="Updated map"></a></figure></section></main>
<script>
const rows=${data},get=id=>document.getElementById(id);
function show(){
  const row=rows[get('place').selectedIndex];
  get('name').textContent=row.name;
  get('book').textContent=row.release+' · Open either image at its original size.';
  if(get('context')){
    get('context').hidden=row.place==='world';
    get('context').href='joint-final/'+row.id+'/'+get('width').value+'-'+row.place+'-region.png';
  }
  document.querySelectorAll('img').forEach((img,i)=>{
    const path='${prefix}'+(i?'${editions[1]}':'${editions[0]}')+'/'+row.id+'/'+get('width').value+'-'+row.place+${suffix}'.png';
    img.src=img.parentElement.href=path;
  });
}
get('warning').addEventListener('close',()=>{
  if(get('warning').returnValue!=='ready')return;
  for(const row of rows)get('place').add(new Option(row.world+' · '+row.name));
  get('content').hidden=false;
  get('content').addEventListener('change',show);
  get('next').onclick=()=>{get('place').selectedIndex=(get('place').selectedIndex+1)%rows.length;show()};
  show();
});
get('warning').showModal();
</script></html>`,
);
console.log('Checked', matched, 'pairs for', rows.length, 'places');
