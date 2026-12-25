// node scripts/architecture-gallery.mjs p3-base p3-final .review/p3-work/index.html
import assert from 'node:assert/strict';
import { wallViews } from './review-presets.mjs';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { cities, compareFrames, pilots } from './architecture-study.mjs';

const worlds = {
  inheritance: 'The Inheritance Cycle',
  malazan: 'Malazan',
  'middle-earth': 'Middle-earth',
  asoiaf: 'A Song of Ice and Fire',
};

const titles = {
  ellesmera: 'Ellesméra',
  carvahall: 'Carvahall',
  ceris: 'Ceris',
  teirm: 'Teirm',
  'uru-baen': 'Urû’baen',
  darujhistan: 'Darujhistan',
  letheras: 'Letheras',
  'malaz-city': 'Malaz City',
  'minas-tirith': 'Minas Tirith',
  rivendell: 'Rivendell',
  edoras: 'Edoras',
  bree: 'Bree',
  winterfell: 'Winterfell',
  highgarden: 'Highgarden',
  'storms-end': 'Storm’s End',
  'casterly-rock': 'Casterly Rock',
  dragonstone: 'Dragonstone',
  sunspear: 'Sunspear',
  'kings-landing': 'King’s Landing',
  lannisport: 'Lannisport',
  'the-eyrie': 'The Eyrie',
  'the-twins': 'The Twins',
  riverrun: 'Riverrun',
  pyke: 'Pyke',
  'castle-black': 'Castle Black',
  braavos: 'Braavos',
  'moon-pale': 'Moon’s Spawn at Pale',
  'moon-east': 'Moon’s Spawn · first Darujhistan observation',
  'moon-west': 'Moon’s Spawn · second Darujhistan observation',
  'moon-coral': 'Moon’s Spawn at Coral',
};

const books = {
  eragon: 'Eragon',
  eldest: 'Eldest',
  inheritance: 'Inheritance',
  'gardens-of-the-moon': 'Gardens of the Moon',
  'memories-of-ice': 'Memories of Ice',
  fellowship: 'The Fellowship of the Ring',
  'two-towers': 'The Two Towers',
  'return-of-the-king': 'The Return of the King',
  'a-game-of-thrones': 'A Game of Thrones',
  'a-clash-of-kings': 'A Clash of Kings',
  'a-feast-for-crows': 'A Feast for Crows',
};

const sighting =
  'The study camera follows the released observation above the map. Compare the undersides, stairs and hanging galleries. The crag is an interpretation. The reader makes no journey between sightings.';
const notes = {
  loft: 'Follow the walk to its supports and look for the loft seated in the fork. The shape of the supporting limbs, landings and walk is illustrative.',
  glade:
    'The forest opens into a glade at this checkpoint. The size of the opening and the tree spacing are illustrative.',
  wood: 'The standing forest is the starting view. Look for a continuous canopy through the town marker.',
  city: 'Follow the waterfront into the streets and look for the belfry above the roofs. Pier dimensions, building footprints and roof profiles are illustrative.',
  harbour:
    'Lake Azur, the shore and the anonymous city blocks are visible at the opening. The block shapes are illustrative.',
  white:
    'Trace the climb from the Great Gate through the walled levels toward the Citadel. Terrace dimensions, grades and the detailed profile of the spur are illustrative.',
  hill: 'The hill and regional mountain setting precede the released city plan. The local slope is illustrative.',
  winter:
    'Compare how the outer gate connects to the roadside settlement. The settlement layout, individual footprints and roof heights are illustrative.',
  walls:
    'Look for the nested defences, the enclosed grove and the uneven yards. Wall traces, court dimensions and roof profiles are illustrative.',
  keep: 'The opening view shows the stronghold on the standing road. Compare it with the later inner and roadside studies at the same pose for each release.',
  ceris:
    'Check the platform against the oak, the opening to the river and the three low shelters below. The outpost appears at chapter completion.',
  carvahall: 'Follow the path down from the mill, between the porches and into the fields.',
  teirm:
    'The merchant terraces step up from the sea gate to the keep. Check the two working berths and the lantern above the roofs.',
  'uru-baen':
    'Look beneath the rock shelf for the covered citadel and follow the outer gate into the sheltered courts.',
  rivendell:
    'The river terrace links to the lower pavilion. Look through the arches below the gold-trimmed eaves.',
  edoras:
    'Follow the rise to the Golden Hall. The layered thatch, horse heads and timber galleries are an interpretation.',
  bree: 'Look for the inn on the bend. A three-storey front spans the passage to the yard between its rear wings.',
  'malaz-city':
    'Follow Rampart Way up the headland to Mock’s Hold. The new gate in the southern curtain lines up with the crossing.',
  letheras:
    'Follow the parallel canals and compare the narrow lots, raised galleries and varied roof pitches.',
  highgarden:
    'Three planted courts climb from the Mander to a domed palace. The exact garden layout and buildings are illustrative.',
  'kings-landing':
    'Look for the keep, the domed sanctuary and the way down to the waterfront. This is an illustrative opening view.',
  sunspear:
    'Trace the shaded approach through the successive walls to the paired towers and the waterfront landing.',
  'storms-end': 'Compare the mass of the single great drum with the lower curtain and the inner yard.',
  'casterly-rock': 'Look for the halls set into the ledges above the great arched entrance.',
  dragonstone:
    'The dark fortress sits on the existing island. Use Close to inspect the dragon silhouettes at the original island scale.',
  'castle-black':
    'Look across the open yard to the ice. The shadow fades where the local surface meets the wider map.',
  eyrie: 'Count the seven towers above the galleries and compare the approach against the surrounding rock.',
  twins: 'Two keeps face one another across the river. A clear route runs through the tower on the span.',
  riverrun: 'Trace the red curtain between two waterways and the mill at the river gate.',
  pyke: 'Follow the separate rock stacks from the shoreward fortifications to the Sea Tower.',
  braavos:
    'From Reverse, look back at the Titan’s shield. The canal ends, roof ornaments and islet foundations are illustrative.',
  lannisport: 'A comparison for the shared town buildings. The harbour still needs an individual design.',
  'moon-pale': sighting,
  'moon-east': sighting,
  'moon-west': sighting,
  'moon-coral': sighting,
};

function checkpointLabel(section) {
  if (section === 'start') return 'before reading';
  if (section === 'palancar-valley') return 'through Palancar Valley';
  const bookChapter = /^book-(\d)-chapter-(\d+)$/.exec(section);
  if (bookChapter) {
    const number = ['I', 'II', 'III', 'IV', 'V'][Number(bookChapter[1]) - 1];
    return 'through Book ' + number + ', Chapter ' + bookChapter[2];
  }
  const chapter = /^chapter-(\d+)$/.exec(section);
  assert.ok(chapter, 'Unknown reading checkpoint ' + section);
  return 'through Chapter ' + chapter[1];
}

const views = {
  layer: { plain: 'Plain form', matte: 'Neutral clay', lit: 'Lit materials', reader: 'Reader interface' },
  angle: {
    ...Object.fromEntries(Object.entries(wallViews).map(([key, view]) => [key, view.label])),
    approach: 'Approach',
    quarter: 'Three-quarter',
    reverse: 'Reverse',
    close: 'Close',
  },
};

const [before, after, target, extra] = process.argv.slice(2);
assert.ok(
  before && after && target && !extra,
  'Usage: node scripts/architecture-gallery.mjs <before run> <after run> <output HTML>',
);
for (const run of [before, after]) {
  assert.match(run, /^[a-z0-9-]+$/, 'Run names must refer to a folder under .review');
}
const output = resolve(target);
const runs = [before, after].map((run) => resolve('.review', run));
const manifests = runs.map((run) => JSON.parse(readFileSync(join(run, 'frames.json'), 'utf8')));
compareFrames(...manifests);

const rows = new Map([...pilots, ...cities].map((row) => [row[4], row]));
const relativeUrl = (file) => relative(dirname(output), file).split(sep).map(encodeURIComponent).join('/');
const frames = manifests[0].map((frame) => {
  const { name, world, place, book, section, width, height, layer, angle } = frame;
  const suffix = '-' + [width, layer, angle].join('-');
  const key = name.slice(0, -suffix.length);
  const row = rows.get(key);
  assert.ok(name.endsWith(suffix) && row, 'Unknown capture ' + name);
  assert.deepEqual([world, place, book, section], row.slice(0, 4), name);
  assert.ok(Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0, name);
  assert.ok(Object.hasOwn(views.layer, layer) && Object.hasOwn(views.angle, angle), name);
  const images = runs.map((run) => {
    const file = join(run, name + '.png');
    assert.ok(statSync(file).isFile(), file);
    return relativeUrl(file);
  });
  return { release: key, width, height, layer, angle, images };
});

const frameReleases = new Set(frames.map((frame) => frame.release));
const expanded = cities.some(
  ([, , , , key]) => frameReleases.has(key) && !pilots.some((row) => row[4] === key),
);
const sites = new Map();
for (const [world, place, book, section, key] of rows.values()) {
  if (!frameReleases.has(key)) continue;
  const observation = key.startsWith('moon-');
  const id = observation ? key : place;
  assert.ok(titles[id] && books[book] && worlds[world], 'Missing display name for ' + key);
  if (!sites.has(id)) sites.set(id, { id, title: titles[id], world, observation, releases: [] });
  const { releases } = sites.get(id);
  const candidates = [];
  candidates.push(join('flights', key + '.mp4'), key + '.mp4');
  if (!expanded && !releases.length && pilots.some((row) => row[4] === key))
    candidates.push(join('flights', world + '.mp4'));
  const film = candidates
    .map((path) => join(dirname(output), path))
    .find((path) => existsSync(path) && statSync(path).isFile());
  releases.push({
    key,
    reading: books[book] + ' · ' + checkpointLabel(section),
    note: notes[key] ?? '',
    film: film ? relativeUrl(film) : null,
  });
}

const data = JSON.stringify({ sites: [...sites.values()], frames, views, worlds, expanded }).replaceAll(
  '<',
  '\\u003c',
);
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
  main { max-width: 1360px; margin: auto; padding: clamp(1rem, 2.5vw, 1.75rem); }
  h1, h2 { font-family: Georgia, serif; font-weight: 400; line-height: 1.12; }
  h1 { font-size: clamp(2rem, 4vw, 3rem); margin: .06em 0 0; }
  h2 { font-size: clamp(1.4rem, 3vw, 2rem); margin: 0 0 .11em; }
  p, figure { margin: 0; }
  label, figcaption, .reading { color: var(--muted); font-size: .85rem; }
  .brand { color: var(--accent); font-size: .72rem; letter-spacing: .1em; text-transform: uppercase; }
  .masthead, .subject {
    display: flex;
    justify-content: space-between;
    align-items: end;
    flex-wrap: wrap;
    gap: .65rem 1.5rem;
  }
  .masthead { padding-bottom: .8rem; border-bottom: 1px solid var(--border); }
  .subject { margin-top: .85rem; }
  .worlds { display: flex; flex-wrap: wrap; gap: .35rem; }
  .worlds button { padding: .32rem .65rem; font-size: .85rem; }
  .browse { display: flex; flex-wrap: wrap; gap: .55rem; align-items: end; max-width: 100%; }
  .step { display: flex; align-items: center; gap: .5rem; }
  .step button { min-width: 2.55rem; }
  .step output { color: var(--accent); font: .88rem system-ui, sans-serif; font-variant-numeric: tabular-nums; }
  .disclosure { color: var(--muted); font-size: .76rem; margin-top: .35rem; }
  .place { min-width: 11rem; }
  [hidden] { display: none !important; }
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
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: .65rem;
    margin: .7rem 0 .85rem;
  }
  label { display: grid; gap: .2rem; }
  select { max-width: 100%; padding: .45rem .65rem; }
  .browse label { max-width: min(100%, 24rem); }
  button:disabled, select:disabled { opacity: .65; cursor: default; }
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
  dialog {
    width: min(66rem, 95vw);
    padding: 1rem;
    background: #232520;
    color: inherit;
    border: 1px solid var(--border);
    border-radius: .35rem;
  }
  dialog::backdrop { background: rgb(10 11 9 / .85); }
  dialog form { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: .75rem; }
  dialog button { padding: .3rem .7rem; }
  video { display: block; width: 100%; max-height: 76svh; background: #10110f; }
  @media (max-width: 740px) {
    .mode { margin-left: 0; }
    .browse { width: 100%; }
    .browse label { min-width: 0; max-width: 100%; grid-template-columns: minmax(0,1fr); }
    .browse select { min-width: 0; }
  }
</style>
</head>
<body>
<main>
  <header class="masthead">
    <div>
      <p class="brand">Fiction Atlas</p>
      <h1>Architecture review</h1>
    </div>
    <nav class="worlds" aria-label="World"></nav>
  </header>
  <div class="subject">
    <div aria-live="polite">
      <h2 id="subject"></h2>
      <p class="reading" id="reading"></p>
    </div>
    <div class="browse">
      <label class="place">Site or observation<select id="place"></select></label>
      <label class="release" hidden>Reading position<select id="release"></select></label>
      <div class="step">
        <button type="button" id="previous" aria-label="Previous study">←</button>
        <output id="ordinal" aria-label="Study number"></output>
        <button type="button" id="next" aria-label="Next study">→</button>
      </div>
    </div>
  </div>
  <div class="controls">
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
        <a id="flight" hidden>Watch approach</a>
        <a id="before-link" target="_blank" rel="noopener">Before PNG</a>
        <a id="after-link" target="_blank" rel="noopener">After PNG</a>
      </span>
    </figcaption>
  </figure>
  <p id="note"></p>
  <p class="disclosure">Private review · Includes later reading positions. The live reader keeps your chapter limits.</p>
  <dialog id="film" aria-labelledby="film-title">
    <form method="dialog"><h2 id="film-title"></h2><button type="submit">Close</button></form>
    <video controls playsinline preload="metadata"></video>
  </dialog>
  <noscript>Enable JavaScript to switch between the local captures.</noscript>
</main>
<script type="application/json" id="captures">${data}</script>
<script>
  const { sites, frames, views, worlds, expanded } = JSON.parse(document.getElementById('captures').textContent);
  const byId = id => document.getElementById(id);
  const nav = document.querySelector('.worlds');
  const stage = document.querySelector('.stage');
  const place = byId('place');
  const release = byId('release');
  const width = byId('width');
  const layer = byId('layer');
  const angle = byId('angle');
  const divider = byId('split');
  const modeButtons = [...document.querySelectorAll('.mode button')];
  const film = byId('film');
  const video = film.querySelector('video');
  const flight = byId('flight');
  let site;

  function choose(id) {
    if (location.hash.slice(1) !== id) location.hash = id;
  }
  for (const [key, offset] of [['previous', -1], ['next', 1]]) {
    byId(key).addEventListener('click', () => choose(sites[(sites.indexOf(site)+offset+sites.length)%sites.length].id));
  }

  for (const [world, title] of Object.entries(worlds)) {
    const first = sites.find(entry => entry.world === world);
    if (!first) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.value = world;
    button.textContent = title;
    button.addEventListener('click', () => {
      if (site.world !== world) choose(first.id);
    });
    nav.append(button);
  }

  function fill(select, options, preferred = select.value) {
    select.replaceChildren(...options.map(([value, label]) => new Option(label, value)));
    if (options.some(([value]) => String(value) === preferred)) select.value = preferred;
  }

  function selectFromHash() {
    const id = location.hash.slice(1);
    site = sites.find(entry => entry.id === id || entry.releases.some(state => state.key === id)) ?? sites[0];
    byId('ordinal').value = (sites.indexOf(site)+1) + ' / ' + sites.length;
    for (const button of nav.children) button.setAttribute('aria-pressed', button.value === site.world);
    const entries = sites.filter(entry => entry.world === site.world);
    place.replaceChildren();
    for (const [observation, label] of [[false, 'Sites'], [true, 'Observations']]) {
      const options = entries.filter(entry => entry.observation === observation);
      if (!options.length) continue;
      const group = document.createElement('optgroup');
      group.label = label;
      group.append(...options.map(entry => new Option(entry.title, entry.id)));
      place.append(group);
    }
    place.value = site.id;
    const preferred = site.releases.find(state => state.key === id) ?? site.releases[0];
    fill(release, site.releases.map(({ key, reading }) => [key, reading]), preferred.key);
    release.parentElement.hidden = site.releases.length === 1;
    update();
  }

  function update() {
    let available = frames.filter(frame => frame.release === release.value);
    const widths = [...new Set(available.map(frame => frame.width))].sort((a, b) => b - a);
    fill(width, widths.map(value => [value, value + ' px']));
    available = available.filter(frame => String(frame.width) === width.value);
    fill(layer, Object.entries(views.layer).filter(([key]) => available.some(frame => frame.layer === key)),
      layer.value || (expanded ? 'lit' : 'plain'));
    available = available.filter(frame => frame.layer === layer.value);
    fill(angle, Object.entries(views.angle).filter(([key]) => available.some(frame => frame.angle === key)));
    angle.disabled = angle.options.length === 1;
    const frame = available.find(frame => frame.angle === angle.value);
    const state = site.releases.find(({ key }) => key === release.value);
    flight.hidden = !state.film;
    if (state.film) flight.href = state.film;
    else flight.removeAttribute('href');
    byId('subject').textContent = site.title;
    byId('reading').textContent = state.reading;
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
    byId('note').hidden = !state.note;
  }

  place.addEventListener('change', () => choose(place.value));
  release.addEventListener('change', () => choose(release.value));
  for (const select of [width, layer, angle]) select.addEventListener('change', update);
  flight.addEventListener('click', event => {
    event.preventDefault();
    byId('film-title').textContent = site.title + ' · Approach';
    video.src = flight.href;
    film.showModal();
  });
  film.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
  });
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
  window.addEventListener('hashchange', selectFromHash);
  selectFromHash();
</script>
</body>
</html>
`;

mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, page, { flag: 'wx' });
console.log('Wrote ' + relative(process.cwd(), output) + ' with ' + frames.length + ' matched image pairs.');
