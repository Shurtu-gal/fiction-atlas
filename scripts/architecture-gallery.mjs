// node scripts/architecture-gallery.mjs p3-base p3-final .review/p3-work/index.html
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { compareFrames, pilots } from './architecture-study.mjs';

const places = [
  {
    id: 'ellesmera', title: 'Ellesméra', world: 'The Inheritance Cycle',
    notes: {
      loft: ['Eldest · through Chapter 27', 'Follow the walk to its supports and look for the loft seated in the fork. The shape of the supporting limbs, landings and walk is illustrative.'],
      glade: ['Eldest · through Chapter 26', 'The forest opens into a glade at this checkpoint. The size of the opening and the tree spacing are illustrative.'],
      wood: ['Eragon · before reading', 'The standing forest is the starting view. Look for a continuous canopy through the town marker.'],
    },
  },
  {
    id: 'darujhistan', title: 'Darujhistan', world: 'Malazan',
    notes: {
      city: ['Gardens of the Moon · through Chapter 5', 'Follow the waterfront into the streets and look for the belfry above the roofs. Pier dimensions, building footprints and roof profiles are illustrative.'],
      harbour: ['Gardens of the Moon · before reading', 'Lake Azur, the shore and the anonymous city blocks are visible at the opening. The block shapes are illustrative.'],
    },
  },
  {
    id: 'minas-tirith', title: 'Minas Tirith', world: 'Middle-earth',
    notes: {
      white: ['The Return of the King · through Book V, Chapter 1', 'Trace the climb from the Great Gate through the walled levels toward the Citadel. Terrace dimensions, grades and the detailed profile of the spur are illustrative.'],
      hill: ['The Fellowship of the Ring · before reading', 'The hill and regional mountain setting precede the released city plan. The local slope is illustrative.'],
    },
  },
  {
    id: 'winterfell', title: 'Winterfell', world: 'A Song of Ice and Fire',
    notes: {
      winter: ['A Game of Thrones · through Chapter 24', 'Compare how the outer gate connects to the roadside settlement. The settlement layout, individual footprints and roof heights are illustrative.'],
      walls: ['A Game of Thrones · through Chapter 8', 'Look for the nested defences, the enclosed grove and the uneven yards. Wall traces, court dimensions and roof profiles are illustrative.'],
      keep: ['A Game of Thrones · before reading', 'The opening view shows the stronghold on the standing road. Compare it with the later inner and roadside studies at the same pose for each release.'],
    },
  },
];

const views = {
  layer: { plain: 'Plain form', matte: 'Neutral clay', lit: 'Lit materials', reader: 'Reader interface' },
  angle: { approach: 'Approach', quarter: 'Three-quarter', reverse: 'Reverse', close: 'Close' },
};

const [before, after, target, extra] = process.argv.slice(2);
assert.ok(before && after && target && !extra,
  'Usage: node scripts/architecture-gallery.mjs <before run> <after run> <output HTML>');
for (const run of [before, after]) {
  assert.match(run, /^[a-z0-9-]+$/, 'Run names must refer to a folder under .review');
}
const output = resolve(target);
const runs = [before, after].map(run => resolve('.review', run));
const manifests = runs.map(run => JSON.parse(readFileSync(join(run, 'frames.json'), 'utf8')));
compareFrames(...manifests);

const frames = manifests[0].map(frame => {
  const { name, world, place, book, section, width, height, layer, angle } = frame;
  const pilot = pilots.find(row => name === [row[4], width, layer, angle].join('-'));
  assert.ok(pilot, 'Unknown capture ' + name);
  assert.deepEqual([world, place, book, section], pilot.slice(0, 4), name);
  assert.ok(Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0, name);
  assert.ok(Object.hasOwn(views.layer, layer) && Object.hasOwn(views.angle, angle), name);
  const images = runs.map(run => {
    const file = join(run, name + '.png');
    assert.ok(statSync(file).isFile(), file);
    return relative(dirname(output), file).split(sep).map(encodeURIComponent).join('/');
  });
  return { release: pilot[4], width, height, layer, angle, images };
});
const frameReleases = new Set(frames.map(frame => frame.release));
const sites = places.map(({ id, title, world, notes }) => {
  const releases = pilots.filter(([, place]) => place === id).map(([, , , , key]) => {
    assert.ok(frameReleases.has(key), 'Missing captures for ' + key);
    assert.ok(notes[key], 'Missing review notes for ' + key);
    const [label, note] = notes[key];
    return { key, label, note };
  });
  const series = pilots.find(([,place])=>place===id)[0];
  const flight = 'flights/' + series + '.mp4';
  return { id, title, world, releases, flight: existsSync(join(dirname(output),flight)) ? flight : null };
});

const data = JSON.stringify({ sites, frames, views }).replaceAll('<', '\\u003c');
const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Architecture review · Fiction Atlas</title>
<style>
  :root {
    color-scheme: dark;
    font: 100%/1.5 system-ui, sans-serif;
    background: #171916;
    color: #f2eee2;
    --muted: #c6c2b3;
    --accent: #eed5a0;
    --border: #57594b;
  }
  * { box-sizing: border-box; }
  body { margin: 0; }
  main { max-width: 1360px; margin: auto; padding: clamp(1rem, 3vw, 2rem); }
  h1 { font: 400 clamp(2.15rem, 5vw, 3.6rem)/1.05 Georgia, serif; margin: .18em 0 .45em; }
  p, figure { margin: 0; }
  .brand, .site-world, label, figcaption { color: var(--muted); font-size: .85rem; }
  .brand { letter-spacing: .05em; }
  .sites { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .4rem; }
  button, select {
    font: inherit;
    color: inherit;
    background: #232520;
    border: 1px solid var(--border);
    border-radius: .25rem;
    min-height: 2.55rem;
  }
  button { cursor: pointer; }
  button:hover, select:hover { background: #30332a; }
  button[aria-pressed="true"] { color: var(--accent); border-color: #b49c70; background: #323027; }
  .sites button { text-align: left; padding: .55rem .75rem; }
  .sites button span { display: block; }
  .site-name { font: 400 1.2rem/1.3 Georgia, serif; }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: .65rem;
    margin: .9rem 0 1rem;
  }
  label { display: grid; gap: .2rem; }
  select { max-width: 100%; padding: .45rem .65rem; }
  .release { flex: 1 1 19rem; min-width: 0; }
  .mode { display: flex; gap: .2rem; margin-left: auto; }
  .mode button { padding: .45rem .7rem; }
  .stage {
    --split: 50%;
    --ratio: 1.6;
    width: min(100%, var(--capture-width, 1280px), calc(72svh * var(--ratio)));
    aspect-ratio: var(--ratio);
    position: relative;
    margin: 0 auto;
    background: #10110f;
    outline: 1px solid var(--border);
  }
  .stage:focus-within { outline: 2px solid var(--accent); outline-offset: 3px; }
  .stage img { position: absolute; width: 100%; height: 100%; inset: 0; display: block; }
  #before-image { clip-path: inset(0 calc(100% - var(--split)) 0 0); }
  .stage[data-mode="before"] #before-image { clip-path: none; }
  .stage[data-mode="after"] #before-image, .stage[data-mode="before"] #after-image { visibility: hidden; }
  .stage[data-mode="after"] .before-tag, .stage[data-mode="before"] .after-tag,
  .stage:not([data-mode="split"]) .divider, .stage:not([data-mode="split"]) #split { display: none; }
  .tag {
    position: absolute;
    top: .65rem;
    background: #171916;
    border: 1px solid #6c695b;
    border-radius: .2rem;
    padding: .16rem .48rem;
    color: #fff8e9;
    font-size: .8rem;
    pointer-events: none;
  }
  .before-tag { left: .65rem; }
  .after-tag { right: .65rem; }
  .divider {
    position: absolute;
    left: var(--split);
    top: 0;
    bottom: 0;
    width: 2px;
    transform: translateX(-50%);
    background: #fff5dc;
    box-shadow: 0 0 0 1px #1b1b18;
    pointer-events: none;
  }
  .divider::after {
    content: '‹ ›';
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border: 1px solid #fff5dc;
    border-radius: 50%;
    background: #242620;
    color: #fff5dc;
    font-size: 1rem;
    white-space: nowrap;
  }
  #split {
    position: absolute;
    appearance: none;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: ew-resize;
    touch-action: pan-y;
  }
  #split::-webkit-slider-thumb { appearance: none; width: 1px; height: 1px; }
  #split::-moz-range-thumb { border: 0; width: 1px; height: 1px; }
  figcaption { display: flex; justify-content: space-between; flex-wrap: wrap; gap: .5rem 1.25rem; margin-top: .7rem; }
  .links { display: flex; flex-wrap: wrap; gap: .65rem 1rem; }
  a { color: var(--accent); text-underline-offset: .2em; }
  #note { margin-top: .65rem; max-width: 72ch; }
  @media (max-width: 640px) {
    .sites { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .release { flex-basis: 100%; }
    .mode { margin-left: 0; }
  }
</style>
</head>
<body>
<main>
  <p class="brand">Fiction Atlas</p>
  <h1>Architecture review</h1>
  <nav class="sites" aria-label="Settlement"></nav>
  <div class="controls">
    <label class="release">Reading position<select id="release"></select></label>
    <label>Capture width<select id="width"></select></label>
    <label>Layer<select id="layer"></select></label>
    <label>Angle<select id="angle"></select></label>
    <div class="mode" role="group" aria-label="Compare images">
      <button type="button" data-mode="split" aria-pressed="true">Compare</button>
      <button type="button" data-mode="before" aria-pressed="false">Before</button>
      <button type="button" data-mode="after" aria-pressed="false">After</button>
    </div>
  </div>
  <figure aria-describedby="note">
    <div class="stage" data-mode="split">
      <img id="after-image" alt="">
      <img id="before-image" alt="">
      <span class="tag before-tag" aria-hidden="true">Before</span>
      <span class="tag after-tag" aria-hidden="true">After</span>
      <span class="divider" aria-hidden="true"></span>
      <input type="range" id="split" min="0" max="100" value="50" aria-label="Amount of before image" aria-valuetext="50% before, 50% after">
    </div>
    <figcaption>
      <span id="caption" aria-live="polite"></span>
      <span class="links">
        <a id="flight" target="_blank" rel="noopener" hidden>Watch approach</a>
        <a id="before-link" target="_blank" rel="noopener">Before PNG</a>
        <a id="after-link" target="_blank" rel="noopener">After PNG</a>
      </span>
    </figcaption>
  </figure>
  <p id="note"></p>
  <noscript>Enable JavaScript to switch between the local captures.</noscript>
</main>
<script type="application/json" id="captures">${data}</script>
<script>
  const { sites, frames, views } = JSON.parse(document.getElementById('captures').textContent);
  const byId = id => document.getElementById(id);
  const nav = document.querySelector('.sites');
  const stage = document.querySelector('.stage');
  const release = byId('release');
  const width = byId('width');
  const layer = byId('layer');
  const angle = byId('angle');
  const divider = byId('split');
  const modeButtons = [...document.querySelectorAll('.mode button')];
  let site = sites.find(s=>s.id===location.hash.slice(1)) ?? sites[0];

  for (const entry of sites) {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = entry.id;
    for (const [name, value] of [['site-name', entry.title], ['site-world', entry.world]]) {
      const text = document.createElement('span');
      text.className = name;
      text.textContent = value;
      button.append(text);
    }
    button.addEventListener('click', () => {
      if (site !== entry) {
        site = entry;
        location.hash = site.id;
        selectSite();
      }
    });
    nav.append(button);
  }

  function fill(select, options, preferred = select.value) {
    select.replaceChildren(...options.map(([value, label]) => new Option(label, value)));
    if (options.some(([value]) => String(value) === preferred)) select.value = preferred;
  }

  function selectSite() {
    for (const button of nav.children) button.setAttribute('aria-pressed', button.value === site.id);
    fill(release, site.releases.map(({ key, label }) => [key, label]), site.releases[0].key);
    update();
  }

  function update() {
    let available = frames.filter(frame => frame.release === release.value);
    const widths = [...new Set(available.map(frame => frame.width))].sort((a, b) => b - a);
    fill(width, widths.map(value => [value, value + ' px']));
    available = available.filter(frame => String(frame.width) === width.value);
    fill(layer, Object.entries(views.layer).filter(([key]) => available.some(frame => frame.layer === key)));
    available = available.filter(frame => frame.layer === layer.value);
    fill(angle, Object.entries(views.angle).filter(([key]) => available.some(frame => frame.angle === key)));
    angle.disabled = angle.options.length === 1;
    const frame = available.find(frame => frame.angle === angle.value);
    const state = site.releases.find(({ key }) => key === release.value);
    const video = byId('flight');
    video.hidden = !site.flight || state !== site.releases[0];
    if (video.hidden) video.removeAttribute('href');
    else video.href = site.flight;
    const shot = views.angle[frame.angle] + ' · ' + views.layer[frame.layer];
    stage.style.setProperty('--ratio', frame.width / frame.height);
    stage.style.setProperty('--capture-width', frame.width + 'px');
    frame.images.forEach((path, index) => {
      const side = index === 0 ? 'before' : 'after';
      const image = byId(side + '-image');
      image.src = path;
      image.width = frame.width;
      image.height = frame.height;
      image.alt = site.title + ', ' + side + ' architecture changes · ' + shot;
      byId(side + '-link').href = path;
    });
    byId('caption').textContent = shot + ' · ' + frame.width + ' × ' + frame.height + ' px · matched camera';
    byId('note').textContent = state.note;
  }

  for (const select of [release, width, layer, angle]) select.addEventListener('change', update);
  for (const button of modeButtons) {
    button.addEventListener('click', () => {
      stage.dataset.mode = button.dataset.mode;
      for (const choice of modeButtons) choice.setAttribute('aria-pressed', choice === button);
    });
  }
  divider.addEventListener('input', () => {
    stage.style.setProperty('--split', divider.value + '%');
    divider.setAttribute('aria-valuetext', divider.value + '% before, ' + (100 - divider.value) + '% after');
  });
  window.addEventListener('hashchange',()=>{
    const next=sites.find(s=>s.id===location.hash.slice(1)) ?? sites[0];
    if (next!==site) { site=next; selectSite(); }
  });
  selectSite();
</script>
</body>
</html>
`;

mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, page);
console.log('Wrote ' + relative(process.cwd(), output) + ' with ' + frames.length + ' matched image pairs.');
