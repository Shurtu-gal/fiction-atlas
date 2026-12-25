// Private file-based guide. Never execute catalogue HTML or load remote images.
const $ = (id) => document.getElementById(id);
const data = JSON.parse($('records').textContent);
const worlds = {
  malazan: 'Malazan',
  inheritance: 'Inheritance',
  'middle-earth': 'Middle-earth',
  asoiaf: 'Ice & Fire',
};
const entries = new Map();
const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}|['’]/gu, '')
    .toLowerCase();

function add(parent, tag, text) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  parent.append(element);
  return element;
}
function local(parent, path, label = path) {
  if (!path || path.split('/').some((part) => !part || part === '..')) return;
  const link = add(parent, 'a', label);
  link.href = '../../' + path.split('/').map(encodeURIComponent).join('/');
  return link;
}
function picture(parent, path, title) {
  const link = local(parent, path, title);
  if (!link) return;
  const image = add(link, 'img');
  image.alt = title;
  image.loading = 'lazy';
  image.src = link.href;
}
function register(world, id, item, lead = false) {
  const key = world + '/' + id;
  const name = lead ? item.title : item.name;
  const images = item.suppliedImages?.length || item.references?.some((r) => r.savedImage);
  entries.set(key, { key, world, item, name, lead, images, search: fold([name, id, item.place].join(' ')) });
}
for (const [id, pack] of Object.entries(data.worlds)) {
  $('world').add(new Option(worlds[id], id));
  for (const [key, item] of Object.entries({ ...pack.places, ...pack.mobile })) register(id, key, item);
  for (const ref of pack.researchOnly ?? []) register(id, 'lead/' + ref.id, ref, true);
}
const sorted = [...entries.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
$('notice').textContent =
  'Spoilers across editions · ' +
  (data.archiveAvailable
    ? 'Private research included'
    : 'Reader records only. Add the private archive and regenerate with --private for research.');

function reference(parent, ref) {
  const details = add(parent, 'details');
  add(details, 'summary', ref.title + ' · ' + ref.kind);
  add(details, 'small', [ref.match, ref.era, ref.realm].filter(Boolean).join(' · '));
  if (ref.imagePath && ref.savedImage !== false) picture(details, ref.imagePath, ref.id);
  add(details, 'p', ref.source);
  add(details, 'small', ref.rights);
  return details;
}
function show(entry) {
  const root = $('place');
  root.replaceChildren();
  if (!entry) return add(root, 'p', 'No matching records. Try another filter or a shorter name.');
  const { item, name, world, lead } = entry;
  add(root, 'small', worlds[world] + ' · ' + (item.kind ?? 'mobile landmark'));
  add(root, 'h2', name);
  if (lead) {
    add(
      root,
      'p',
      'No exact place-name match. Check spelling and plate coverage before treating this as a new location.',
    );
    reference(root, item).open = true;
    return;
  }
  if (item.sightings) {
    add(root, 'p', item.visibility);
    for (const file of item.implementation) local(root, file);
    for (const sight of item.sightings)
      local(
        root,
        sight.checkpointFile,
        sight.edition + ' · ' + sight.checkpoint + ' · ' + sight.at.join(', '),
      );
  }
  const releases = Object.values(item.editions ?? {}).flatMap((e) => Object.values(e.releases));
  const statuses = [...new Set(releases.map((r) => r.implementation.status))];
  if (statuses.length) add(root, 'p', statuses.join(' · '));
  if (item.suppliedImages?.length || item.references?.length) {
    add(root, 'h3', 'Studies and sources');
    for (const path of item.suppliedImages ?? []) picture(root, path, path.split('/').at(-1));
    for (const ref of item.references ?? []) reference(root, ref);
  }
  for (const capture of item.historicalCaptures ?? [])
    local(root, capture.example, capture.release + ' · example from ' + capture.frameCount + ' views');
  for (const edition of Object.values(item.editions ?? {})) {
    add(root, 'h3', edition.title);
    for (const r of Object.values(edition.releases)) {
      const pane = add(root, 'details');
      add(pane, 'summary', r.checkpoint + ' · ' + r.implementation.status);
      add(pane, 'small', r.source);
      add(pane, 'p', r.silhouette);
      add(pane, 'p', r.terrainDescription);
      add(pane, 'p', r.approachPath.description);
      for (const [heading, items] of [
        ['Evidence', r.documentedRelationships],
        ['Interpretation', r.inferredParts],
        ['Review next', r.remainingDefects],
      ]) {
        if (!items?.length) continue;
        add(pane, 'strong', heading);
        const list = add(pane, 'ul');
        for (const point of items) add(list, 'li', point);
      }
      for (const file of r.implementation.files) local(pane, file);
      local(pane, r.evidence.catalogue);
      local(pane, 'public/' + r.evidence.checkpoint, 'Compiled checkpoint');
      const finishes = Object.entries(r.implementation.finishes ?? {}).map(([k, v]) => k + ' = ' + v);
      if (finishes.length) add(pane, 'small', finishes.join(' · '));
    }
    if (edition.unavailableFrom.length)
      add(root, 'small', 'Unavailable from ' + edition.unavailableFrom.join(', '));
  }
}
function display() {
  const query = fold($('query').value.trim()),
    world = $('world').value,
    filter = $('filter').value;
  const rows = sorted.filter((e) => {
    if ((world && e.world !== world) || !e.search.includes(query)) return false;
    if (filter === 'research') return e.lead;
    if (filter === 'images') return e.images;
    if (filter === 'cities') return e.item.inCatalogue && e.item.kind === 'city';
    return !e.lead;
  });
  const active = rows.find((e) => e.key === location.hash.slice(1)) ?? rows[0];
  $('count').textContent = rows.length + ' records';
  $('links').replaceChildren();
  for (const e of rows) {
    const link = add($('links'), 'a', e.name);
    link.href = '#' + e.key;
    if (e === active) link.setAttribute('aria-current', 'page');
    add(link, 'small', worlds[e.world]);
  }
  show(active);
}
if (entries.get(location.hash.slice(1))?.lead) $('filter').value = 'research';
for (const id of ['query', 'world', 'filter']) $(id).addEventListener('input', display);
window.addEventListener('hashchange', () => {
  display();
  window.scrollTo(0, 0);
});
display();
