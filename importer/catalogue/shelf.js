'use strict';
const { records, worlds } = window.ARCHIVE;
const byId = new Map(records.map((r) => [r.id, r]));
const $ = (id) => document.getElementById(id);
const main = document.querySelector('main');
const modal = $('viewer');
const node = (tag, text, cn) => {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cn) n.className = cn;
  return n;
};
const btn = (text, click) => {
  const n = node('button', text);
  n.onclick = click;
  return n;
};
const norm = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/['’‘]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const kinds = {
  baseline: 'Earlier atlas',
  art: 'Artwork',
  map: 'Map',
  place: 'Place',
  terrain: 'Terrain',
  model: 'Model',
  source: 'Source',
  context: 'Context',
  study: 'Study',
  lead: 'Lead',
};
const keys = [
  'series',
  'kind',
  'status',
  'region',
  'realm',
  'era',
  'creator',
  'category',
  'placeType',
  'pictureType',
];
const hints = {
  latest:
    'The four-world follow-up. Open a study to inspect the source, compare images and check what the reference can support.',
  models:
    'Saved views of 3D models, physical relief and fan builds. These are reference stills. The source links lead to the original projects.',
  places:
    'Start with the city register or change Place type to see other entries. Depictions include individual buildings and fan interpretations. An analogue shows another site with useful similarities.',
};
const modes = {
  art: (r) => r.status === 'Saved artwork',
  latest: (r) => r.tags?.includes('Goal 1B'),
  models: (r) => r.image && (r.category === 'Reconstruction' || r.kind === 'model'),
  places: (r) => Boolean(r.placeType),
  designs: (r) => Number.isInteger(r.designOrder) && r.pair?.length === 2,
  pins: (r) => r.status === 'Board or album',
  maps: (r) => r.kind === 'map' && r.image,
  context: (r) => r.image && (r.kind === 'context' || r.tags?.includes('Artist preview')) && !modes.pins(r),
  all: () => true,
  online: (r) =>
    !r.image && (r.url || ['Sheet only', 'Access gap', 'Partial view', 'Lead only'].includes(r.status)),
};
let mode = 'art';
function switchMode(id) {
  mode = id;
  for (const k of Object.keys(modes)) $(k).setAttribute('aria-pressed', String(k === id));
  $('cards').className = 'mode-' + id;
  $('collections').hidden = id !== 'pins';
  $('hint').textContent = hints[id] || '';
  $('hint').hidden = !hints[id];
  reset();
}
for (const id of Object.keys(modes)) $(id).onclick = () => switchMode(id);
const words = new Map();
const picks = new Set();
let limit = 30;
const highlights = [
  'inheritance/supplied-0',
  'asoiaf/companion-6',
  'middle-earth/companion-24',
  'malazan/supplied-3',
  'inheritance/supplied-1',
  'asoiaf/plate-capital',
  'middle-earth/plate-west',
  'malazan/supplied-2',
];
const score = (r) =>
  r.kind === 'baseline'
    ? 16
    : highlights.includes(r.id)
      ? highlights.indexOf(r.id)
      : r.image
        ? r.kind === 'art'
          ? 10
          : 11
        : r.kind === 'study'
          ? 12
          : r.url
            ? 13
            : r.kind === 'place'
              ? 14
              : 15;
let trail = [];
for (const r of records) {
  if (r.coverage) r.pictureType = r.coverage;
  words.set(
    r,
    norm(
      [
        worlds[r.series],
        r.title,
        r.place,
        r.region,
        r.realm,
        r.era,
        r.aliases,
        r.tags,
        r.category,
        r.creator,
        r.uploader,
        r.note,
        r.context,
        r.design,
        r.source,
        r.locator,
        r.id,
        r.witnesses,
        r.further,
        r.inspection,
        r.precision,
      ]
        .filter(Boolean)
        .join(' '),
    ),
  );
}
// Deal cards in turns across the four worlds, including the first screen.
const order = new Map();
const series = Object.keys(worlds);
for (const id of series) {
  records
    .filter((r) => r.series === id && modes.art(r))
    .forEach((r, i) => order.set(r, i * series.length + series.indexOf(id)));
}
records.sort((a, b) => (order.get(a) ?? 1000 + score(a)) - (order.get(b) ?? 1000 + score(b)));
function options() {
  for (const k of keys) {
    if (['placeType', 'pictureType'].includes(k) && mode !== 'places') {
      $(k).parentElement.hidden = true;
      $(k).value = '';
      continue;
    }
    const old = $(k).value;
    const rows = records.filter(
      (r) => modes[mode](r) && (k === 'series' || !$('series').value || r.series === $('series').value),
    );
    const values = [...new Set(rows.map((r) => r[k]).filter(Boolean))].sort();
    $(k).replaceChildren(
      new Option('All', ''),
      ...values.map(
        (v) =>
          new Option(
            k === 'series'
              ? worlds[v]
              : k === 'kind'
                ? kinds[v] || v
                : k === 'placeType'
                  ? v[0].toUpperCase() + v.slice(1)
                  : v,
            v,
          ),
      ),
    );
    if (values.includes(old)) $(k).value = old;
    $(k).parentElement.hidden = values.length < 2;
  }
}
function openCollection(subject) {
  switchMode('pins');
  $('category').value = subject;
  render();
}
const collections = [...document.querySelectorAll('#collections button')];
for (const button of collections) button.onclick = () => openCollection(button.dataset.set);
function toggle(r) {
  if (picks.has(r)) picks.delete(r);
  else if (picks.size < 2) picks.add(r);
  if (modal.open) modal.close();
  render();
}
function pick(r) {
  const n = btn(picks.has(r) ? 'Remove' : '+ Compare', () => toggle(r));
  n.disabled = picks.size === 2 && !picks.has(r);
  n.setAttribute('aria-pressed', String(picks.has(r)));
  n.setAttribute('aria-label', n.textContent + ' ' + r.title);
  return n;
}
function image(r) {
  const n = node('img');
  n.alt = r.title;
  n.loading = 'lazy';
  n.src = r.image;
  return n;
}
function link(url, text) {
  const a = node('a', text);
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
function card(r) {
  const n = node('article', null, 'card');
  if (mode === 'designs') {
    const pair = r.pair.map((id) => byId.get(id));
    const open = btn('', () => show(pair));
    for (const p of pair) {
      const img = image(p);
      img.className = 'art';
      open.append(img);
    }
    const info = node('span', null, 'info');
    info.append(
      node('span', worlds[r.series] + ' · Open comparison ↗', 'tag'),
      node('strong', r.title),
      node('span', pair[1].title),
    );
    open.append(info);
    n.append(open);
    return n;
  }
  const open = btn('', () => show([r]));
  const cover = byId.get(Object.values(r.pictures || {}).flat()[0]);
  const plate =
    mode === 'places'
      ? cover
      : mode === 'online'
        ? null
        : r.links?.map((k) => byId.get(k)).find((p) => p.image);
  const preview = r.image ? image(r) : plate ? image(plate) : node('span', kinds[r.kind] || r.kind);
  if (!r.image && plate) {
    const cap = node(
      'span',
      (mode === 'places'
        ? r.coverage + ' · '
        : plate.kind === 'map'
          ? 'Related sheet · '
          : 'Related image · ') + plate.title,
      'credit',
    );
    open.append(preview, cap);
  } else open.append(preview);
  preview.className = 'art';
  const info = node('span', null, 'info');
  info.append(
    node('span', worlds[r.series] + ' · ' + (r.placeType || r.category || kinds[r.kind] || r.kind), 'tag'),
    node('strong', r.title),
  );
  info.append(
    node(
      'span',
      (r.note || r.source || r.region || '').slice(0, 135) + ((r.note || '').length > 135 ? '…' : ''),
    ),
  );
  open.append(info);
  const footer = node('footer');
  footer.append(node('span', mode === 'places' ? r.coverage : r.dimensions || r.status), pick(r));
  n.append(open, footer);
  return n;
}
function detail(r) {
  const n = node('article');
  n.append(
    node('span', worlds[r.series] + ' · ' + (kinds[r.kind] || r.kind), 'tag'),
    node('h3', r.title),
    node('small', [r.realm, r.region, r.era].filter((x) => x && x !== r.title).join(' · ')),
  );
  if (r.image) {
    const frame = node('div', null, 'inspect');
    const im = image(r);
    im.loading = 'eager';
    frame.append(im);
    n.append(frame);
    const tools = node('div', null, 'image-tools');
    const zoom = node('input');
    zoom.type = 'range';
    zoom.min = 1;
    zoom.max = 5;
    zoom.step = 0.25;
    zoom.value = 1;
    zoom.setAttribute('aria-label', 'Magnify ' + r.title);
    let angle = 0;
    const size = () => {
      const sideways = angle % 2 !== 0;
      const w = sideways ? im.naturalHeight : im.naturalWidth;
      const h = sideways ? im.naturalWidth : im.naturalHeight;
      if (!w || !h) return;
      const k = Math.min(frame.clientWidth / w, frame.clientHeight / h) * zoom.value;
      im.style.width = im.naturalWidth * k + 'px';
      im.style.height = im.naturalHeight * k + 'px';
      im.style.left = Math.max(frame.clientWidth, w * k) / 2 + 'px';
      im.style.top = Math.max(frame.clientHeight, h * k) / 2 + 'px';
      im.style.transform = 'translate(-50%,-50%) rotate(' + angle * 90 + 'deg)';
      frame.style.setProperty('--w', w * k + 'px');
      frame.style.setProperty('--h', h * k + 'px');
    };
    const update = () => {
      size();
      frame.scrollTo(
        (frame.scrollWidth - frame.clientWidth) / 2,
        (frame.scrollHeight - frame.clientHeight) / 2,
      );
    };
    im.onload = update;
    zoom.oninput = update;
    const rotate = btn('Rotate ↻', () => {
      angle = (angle + 1) % 4;
      update();
    });
    tools.append(
      node('small', 'Zoom'),
      zoom,
      rotate,
      btn('Fit', () => {
        zoom.value = 1;
        update();
      }),
    );
    n.append(tools);
    requestAnimationFrame(update);
  }
  const actions = node('div', null, 'row');
  if (r.url && /^https?:\/\//i.test(r.url)) actions.append(link(r.url, 'Source online ↗'));
  if (/^https:\/\//i.test(r.preview || '') && r.preview !== r.url)
    actions.append(link(r.preview, 'Creator preview ↗'));
  if (r.download && !r.temporaryLink) actions.append(link(r.download, 'Image online ↗'));
  if (r.image) actions.append(link(r.image, 'Original size ↗'));
  for (const [title, url] of r.further || [])
    if (/^https?:/.test(url)) actions.append(link(url, title + ' online ↗'));
  if (r.pair && trail.at(-1).length === 1)
    actions.append(
      btn('Compare these images', () =>
        show(
          r.pair.map((id) => byId.get(id)),
          true,
        ),
      ),
    );
  actions.append(pick(r));
  n.append(actions);
  const linked = new Set();
  for (const [type, ids] of Object.entries(r.pictures || {})) {
    n.append(node('h4', type + ' · ' + ids.length, 'tag'));
    const strip = node('div', null, 'pictures');
    for (const id of ids) {
      const ref = byId.get(id);
      linked.add(id);
      const b = btn('', () => show([ref], true));
      b.append(image(ref), node('span', ref.title));
      strip.append(b);
    }
    n.append(strip);
  }
  if (r.coverage === 'No dedicated image')
    n.append(node('p', 'No dedicated image is indexed. Check the regional notes and related records below.'));
  for (const [heading, value] of [
    ['File', [r.dimensions, r.accessed].filter(Boolean).join(' · ')],
    ['Orientation', r.orientation],
    ['Observation', r.note],
    ['Regional evidence', r.context],
    ['Drawing guidance', r.design],
    [
      'Evidence',
      [r.source === r.url ? '' : r.source, r.locator, !r.download && r.creator, r.inspection, r.precision]
        .filter(Boolean)
        .join(' · '),
    ],
    ['Other names and subjects', r.aliases?.join(' · ')],
    [
      'Use',
      r.download
        ? 'Private reference only. See the offline inventory for provenance and restrictions.'
        : r.rights,
    ],
    ['Record', r.id],
  ]) {
    if (value) n.append(node('h4', heading, 'tag'), node('p', value));
  }
  if (r.witnesses?.length) {
    const d = node('details');
    d.append(node('summary', 'Text matches to check (' + r.witnesses.length + ')'));
    d.append(
      node(
        'small',
        'Spelling matches in longer paragraphs, including possible homonyms. These do not establish a location, date or first appearance.',
      ),
    );
    for (const s of r.witnesses) d.append(node('p', s));
    n.append(d);
  }
  for (const [name, keys] of [
    ['Saved visual references', r.visuals],
    ['Research notes', r.studies],
    ['Related records', r.links],
    ['Regional comparisons', r.regional],
    ['Identical image files', r.duplicates],
  ]) {
    const remaining = keys?.filter((id) => !linked.has(id));
    if (!remaining?.length) continue;
    n.append(node('h4', name, 'tag'));
    for (const id of remaining) {
      const related = byId.get(id);
      n.append(btn(related.title + (related.image ? ' · ' + related.era : ''), () => show([related], true)));
    }
  }
  return n;
}
function display(title, children, duo = false) {
  $('caption').textContent = title;
  $('content').className = duo ? 'duo' : '';
  $('content').replaceChildren(...children);
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function show(list, nested = false) {
  if (!nested) trail = [];
  trail.push(list);
  $('previous').hidden = trail.length < 2;
  display(list.length === 2 ? 'Compare references' : 'Reference', list.map(detail), list.length === 2);
}
$('previous').onclick = () => {
  trail.pop();
  show(trail.pop(), true);
};
window.addEventListener('resize', () => {
  if (modal.open) for (const z of modal.querySelectorAll('input[type=range]')) z.oninput();
});
function baselines() {
  $('previous').hidden = true;
  const items = [
    node(
      'p',
      'Each pair opens an earlier atlas capture on the left. The other side shows the cited plate, a design reference or a second saved view. Different camera fits can obscure differences in scale.',
    ),
  ];
  for (const [id, title] of Object.entries(worlds)) {
    const rows = records.filter((r) => r.series === id && r.kind === 'baseline' && r.pair);
    if (!rows.length) continue;
    const group = node('article');
    group.append(node('h3', title));
    for (const r of rows) {
      const b = btn(r.title + '  ↔  ' + byId.get(r.pair[1]).title, () =>
        show(r.pair.map((k) => byId.get(k))),
      );
      b.className = 'study';
      group.append(b);
    }
    items.push(group);
  }
  display('Atlas comparisons', items);
}
function report() {
  $('previous').hidden = true;
  const items = [
    node(
      'p',
      'Counts include repeat printings, alternate names and partial evidence. A catalogue entry does not certify a complete geography.',
    ),
  ];
  for (const [id, title] of Object.entries(worlds)) {
    const rows = records.filter((r) => r.series === id);
    const n = node('article');
    n.append(
      node('h3', title),
      node('p', rows.length + ' entries · ' + rows.filter((r) => r.image).length + ' local images'),
    );
    const tally = {};
    for (const r of rows) tally[r.status] = (tally[r.status] || 0) + 1;
    for (const [status, count] of Object.entries(tally)) {
      n.append(
        btn(status + ' · ' + count, () => {
          modal.close();
          switchMode('all');
          $('series').value = id;
          options();
          $('status').value = status;
          render();
        }),
      );
    }
    n.append(node('h4', 'Comparisons to review', 'tag'));
    const sections = rows.filter((r) => r.kind === 'study' && r.pair);
    for (const s of sections) {
      const b = btn(s.title, () => show([s]));
      b.className = 'study';
      n.append(b);
    }
    items.push(n);
  }
  display('Coverage & gaps', items);
}
function render() {
  for (const button of collections)
    button.setAttribute('aria-pressed', String($('category').value === button.dataset.set));
  const terms = norm($('q').value).split(' ').filter(Boolean);
  const filters = keys.filter((k) => $(k).value);
  const matches = records.filter(
    (r) =>
      modes[mode](r) &&
      (!$('images').checked || r.image || (mode === 'places' && Object.keys(r.pictures).length)) &&
      filters.every((k) => r[k] === $(k).value) &&
      terms.every(
        (t) => words.get(r).includes(t) || (mode === 'designs' && words.get(byId.get(r.pair[1])).includes(t)),
      ),
  );
  if (mode === 'designs')
    matches.sort(
      (a, b) => a.designOrder - b.designOrder || series.indexOf(a.series) - series.indexOf(b.series),
    );
  if (mode === 'places')
    matches.sort(
      (a, b) =>
        Number(b.coverage === 'Depiction') - Number(a.coverage === 'Depiction') ||
        a.title.localeCompare(b.title),
    );
  if (mode === 'latest' || mode === 'models')
    matches.sort(
      (a, b) => (a.designOrder ?? 99) - (b.designOrder ?? 99) || Number(!a.image) - Number(!b.image),
    );
  if (terms[0]) {
    const rank = (r) => {
      const title = norm(r.title),
        place = norm(r.place),
        query = terms.join(' ');
      if (place === query && r.kind === 'study') return 0;
      if (title === query || place === query || r.aliases?.some((a) => norm(a) === query)) return 1;
      if (terms.every((t) => title.includes(t) || place.includes(t))) return 2;
      return 3;
    };
    matches.sort((a, b) => rank(a) - rank(b));
  }
  if (!matches.length && mode !== 'all' && terms[0]) {
    const q = $('q').value;
    $('count').replaceChildren(
      btn('Search all references for “' + q + '”', () => {
        switchMode('all');
        $('q').value = q;
        render();
      }),
    );
  } else
    $('count').textContent =
      matches.length.toLocaleString('en-US') +
      (mode === 'designs' ? ' pairs' : mode === 'places' ? ' places' : ' references');
  $('compare').disabled = picks.size !== 2;
  $('compare').textContent = 'Compare (' + picks.size + '/2)';
  $('tray').replaceChildren(...[...picks].map((r) => btn('× ' + r.title, () => toggle(r))));
  const cards = matches.slice(0, limit).map(card);
  $('cards').replaceChildren(
    ...(cards.length ? cards : [node('p', 'No matches. Try a shorter name or reset the filters.')]),
  );
  $('more').hidden = matches.length <= limit;
}
function reset() {
  $('q').value = '';
  for (const k of keys) $(k).value = '';
  $('images').checked = false;
  limit = 30;
  options();
  if (mode === 'places') $('placeType').value = 'city';
  render();
}
$('ready').textContent = records.length.toLocaleString('en-US') + ' entries · 4 worlds · Offline collection';
$('enter').onclick = () => {
  $('welcome').hidden = true;
  main.hidden = false;
  const subject = {
    '#aerial': 'Aerial series',
    '#winterfell': 'Winterfell layouts',
    '#montages': 'Place montages',
    '#boards': '',
  }[location.hash];
  if (subject !== undefined) openCollection(subject);
  else switchMode(Object.hasOwn(modes, location.hash.slice(1)) ? location.hash.slice(1) : 'art');
  $('q').focus({ preventScroll: true });
};
$('lock').onclick = () => {
  main.hidden = true;
  $('welcome').hidden = false;
  picks.clear();
  $('q').value = '';
  $('enter').focus();
};
$('compare').onclick = () => show([...picks]);
$('reset').onclick = reset;
$('coverage').onclick = report;
$('baselines').onclick = baselines;
$('more').onclick = () => {
  limit += 30;
  render();
};
for (const k of [...keys, 'q', 'images'])
  $(k).oninput = () => {
    limit = 30;
    if (k === 'series') options();
    render();
  };
