import { checkpointsFor } from '../engine/reading/reading.ts';
import { fileFor } from '../series/malazan/checkpoints.ts';
// Inspect the files the reader will receive, without calling the story compiler.
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { relative, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { library } from '../series/malazan/library.ts';

const root = new URL('../', import.meta.url);
const get = (path) => readFileSync(new URL(path, root));
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const normalized = (name) => name.toLowerCase().replaceAll('’', "'");
const release = createHash('sha256');
const builds = new Set();
let reviewed = 0,
  mentions = 0,
  reports = 0,
  passageCount = 0,
  confirmed = 0;
let subjects = 0,
  affiliations = 0,
  movements = 0;
let timelines = 0,
  disclosureDifferences = 0;
const offsets = new Map();
const expectedFiles = new Set(['index.html', 'landscapes.json', 'atlas.svg']);
assert.equal(hash(get('dist/atlas.svg')), hash(get('public/atlas.svg')));
const terrain = get('dist/landscapes.json').toString();
const folder = fileURLToPath(new URL('dist/', root));
const files = readdirSync(folder, { recursive: true, withFileTypes: true })
  .filter((item) => item.isFile())
  .map((item) => relative(folder, join(item.parentPath, item.name)))
  .sort();
for (const file of files) if (/^assets\/index-[\w-]+\.(css|js)$/.test(file)) expectedFiles.add(file);
// Keep the source register offline. Only explicitly approved maps
// may pass into production, each with its exact reviewed content digest.
const catalog = JSON.parse(get('assets/catalog.json'));
assert.equal(catalog.version, 1);
const keys = new Set(catalog.assets.map((entry) => entry.id));
assert.equal(keys.size, catalog.assets.length);
const channels = new Set();
for (const entry of catalog.assets) {
  assert.ok(entry.author && entry.id.startsWith('shared:'));
  for (const dependency of entry.dependencies ?? [])
    assert.ok(keys.has(dependency), 'Unavailable dependency ' + dependency);
  if (!entry.files) {
    assert.equal(entry.licence, 'project-original');
    assert.match(entry.source, /^assets\/(architecture|vegetation|shaders)\/[a-z-]+\.ts$/);
    assert.ok(get(entry.source).length);
    continue;
  }
  assert.equal(entry.licence, 'CC0-1.0');
  const packed = ['plaster', 'timber', 'rock-face', 'castle-stone', 'roof-slate', 'thatch'].includes(
    entry.id.split('/').at(-1),
  );
  const roles = packed ? ['diff', 'nor_gl', 'arm'] : ['diff', 'nor_gl'];
  assert.equal(entry.files.length, roles.length);
  for (const role of roles)
    assert.equal(entry.files.filter((f) => f.path.endsWith('_' + role + '.jpg')).length, 1);
  assert.ok(entry.widthMeters > 0);
  if (entry.id === 'shared:material/lawn')
    assert.equal(entry.source, 'https://ambientcg.com/view?id=Grass001');
  else assert.ok(entry.source.startsWith('https://polyhaven.com/a/'));
  for (const file of entry.files) {
    assert.match(
      file.path,
      /^assets\/materials\/(nature\/)?(medieval_blocks_02|clay_roof_tiles_02|cobblestone_color|aerial_grass_rock|forest_ground_04|wood_planks_dirt|rough_plaster_broken|rock_face_03|castle_brick_07|roof_slates_02|thatch_roof_angled|grass001)_(diff|nor_gl|arm)\.jpg$/,
    );
    assert.equal(file.space, file.path.endsWith('_diff.jpg') ? 'sRGB' : 'linear');
    const name = file.path.split('/').at(-1).slice(0, -4);
    assert.ok(!channels.has(name));
    channels.add(name);
    const assets = files.filter((path) => path.startsWith('assets/' + name + '-') && path.endsWith('.jpg'));
    assert.equal(assets.length, 1, 'missing or duplicated scan ' + name);
    assert.equal(hash(get(file.path)), file.sha256);
    assert.equal(hash(get('dist/' + assets[0])), file.sha256);
    expectedFiles.add(assets[0]);
  }
}
assert.equal(channels.size, 30);
for (const [n, volume] of library.entries()) {
  const raw = JSON.parse(get('series/malazan/story/' + String(n + 1).padStart(2, '0') + '.json'));
  const eligible = new Set();
  const events = new Map();
  const eventKey = (chapter, scene, p, end, text) => JSON.stringify([chapter, scene, p, end ?? p, text]);
  for (const [idx, sec] of volume.sections.entries()) {
    const ordinal =
      sec.id === 'prologue' ? 0 : sec.id.startsWith('chapter-') ? Number(sec.id.slice(8)) : idx + 1;
    for (const row of raw[sec.id] ?? []) {
      if (!row.seen?.length && !row.units?.length) continue;
      const key = eventKey(sec.id, row.s, row.p, row.end, row.text);
      const value = row.order ?? ordinal * 100000 + row.p;
      if (events.has(key)) assert.equal(events.get(key), value);
      events.set(key, value);
    }
  }
  let rows = 0;
  for (const step of checkpointsFor(volume)) {
    const path = fileFor(volume, step.id);
    const bytes = get('dist/' + path);
    assert.equal(hash(bytes), hash(get('public/' + path)), path + ' is stale');
    expectedFiles.add(path);
    builds.add(path);
    eligible.add(step.id);
    const data = JSON.parse(bytes);
    assert.equal(data.checkpoint, step.id);
    assert.equal(data.reading.volume, volume.id);
    assert.equal(data.reading.viewpoints, undefined, path);
    if (step.id === 'start') assert.equal(data.entries.length, 0);
    if (data.reading.coverage.reviewed.includes(step.id)) reviewed++;
    for (const note of [...data.reading.scenes, ...data.reading.mentions])
      assert.ok(eligible.has(note.section), path);
    const seen = new Map();
    const cite = (r) => [r.section, r.scene, r.paragraph, r.end ?? r.paragraph].join('/');
    for (const entry of data.entries) {
      assert.ok(entry.references.length > 0);
      for (const ref of entry.references) {
        assert.ok(eligible.has(ref.after), path + ' future reference');
        if (ref.source.volume) {
          assert.equal(ref.source.volume, volume.id, path);
          assert.equal(ref.source.section, volume.sections.find((s) => s.id === ref.after).name, path);
        }
        if (ref.after === step.id) {
          const key = cite(ref.source);
          if (!seen.has(key)) seen.set(key, []);
          seen.get(key).push({ entry, ref });
          if (ref.mention) mentions++;
          if (ref.certainty === 'reported') reports++;
        }
      }
      if (entry.route?.certainty === 'reported')
        assert.ok(!entry.route?.regional && !entry.route?.points, path);
      if (entry.lastSeen) {
        const direct = entry.references.filter((r) => r.sighting === 'last');
        assert.equal(direct.length, 1, path);
        assert.equal(direct[0].place, entry.lastSeen.place);
        assert.equal(direct[0].certainty, 'stated');
        if (direct[0].after === step.id) confirmed++;
        // Select the highest supported story order again from the private
        // rows, independent of which observation the UI leads with. Pilot
        // ordinals belong to the standalone edition and are checked separately.
        const history = entry.references.filter((r) => r.sighting === 'earlier' || r.sighting === 'last');
        if (history.length > 1 && history.every((r) => r.source.volume)) {
          const rank = history.map((r) =>
            events.get(eventKey(r.after, r.source.scene, r.source.paragraph, r.source.end, r.text)),
          );
          assert.ok(rank.every(Number.isFinite), path + ' unresolved event rank');
          assert.equal(
            rank[history.indexOf(direct[0])],
            Math.max(...rank),
            path + ' wrong chronology for ' + entry.name,
          );
          timelines++;
          if (
            history.some(
              (r) =>
                volume.sections.findIndex((s) => s.id === r.after) >
                volume.sections.findIndex((s) => s.id === direct[0].after),
            )
          ) {
            disclosureDifferences++;
          }
        }
      }
    }
    for (const row of raw[step.id] ?? []) {
      const section = volume.sections.find((s) => s.id === step.id).name;
      const key = cite({ section, scene: row.s, paragraph: row.p, end: row.end });
      assert.ok(seen.has(key), path + ' missing evidence ' + key);
      const records = seen.get(key);
      // Several claims can use the same paragraph span. Compare the actual
      // card, actor and kind of observation before crediting each row.
      const match = (entry, name) =>
        [entry.name, ...entry.aliases].some((n) => normalized(n) === normalized(name));
      const own = (entry, name) =>
        match(entry, name) || (row.rename?.[name] && match(entry, row.rename[name]));
      assert.ok(
        records.some(
          ({ entry, ref }) => entry.kind === 'place' && match(entry, row.site) && ref.text === row.text,
        ),
        path + ' missing setting ' + key + ' ' + row.site,
      );
      for (const [group, kind, role] of [
        ['seen', 'character', 'direct'],
        ['units', 'army', 'direct'],
        ['reports', 'character', 'reported'],
        ['reportedUnits', 'army', 'reported'],
        ['mentions', 'character', 'mention'],
        ['mentionedUnits', 'army', 'mention'],
        ['mentionedPlaces', 'place', 'mention'],
      ])
        for (const name of row[group] ?? []) {
          const present = records.some(
            ({ entry, ref }) =>
              entry.kind === kind &&
              own(entry, name) &&
              ref.text === row.text &&
              (role === 'direct'
                ? (ref.sighting === 'last' || ref.sighting === 'earlier') &&
                  ref.place &&
                  normalized(ref.place) === normalized(row.site)
                : role === 'reported'
                  ? ref.sighting === 'reported'
                  : ref.mention),
          );
          assert.ok(present, path + ' ' + key + ' ' + group + ' ' + name);
          subjects++;
        }
      for (const [name, affiliation] of Object.entries(row.aff ?? {})) {
        assert.ok(
          records.some(({ entry, ref }) => own(entry, name) && ref.text === affiliation),
          path + ' ' + key + ' missing affiliation for ' + name,
        );
        affiliations++;
      }
      if (row.route || row.reportedRoute) {
        assert.ok(
          records.some(
            ({ entry, ref }) =>
              entry.kind === 'route' &&
              match(entry, row.route ?? row.reportedRoute) &&
              ref.text.startsWith(row.text) &&
              Boolean(row.reportedRoute) === (ref.certainty === 'reported'),
          ),
          path + ' ' + key + ' missing journey',
        );
        movements++;
      }
      rows++;
      passageCount++;
    }
    for (const panel of data.panels) {
      assert.ok(eligible.has(panel.after));
      for (const layer of [panel.relief, panel.sightline, ...panel.terrain]) {
        if (layer?.after) assert.ok(eligible.has(layer.after), path + ' future geometry');
      }
      if (panel.relief?.source?.volume) {
        const src = panel.relief.source;
        assert.equal(src.volume, volume.id);
        const version = hash(JSON.stringify(panel.relief));
        if (!offsets.has(version)) {
          assert.equal(panel.relief.after, step.id, path + ' late or early terrain');
          // Terrain can use just part of a sighting, or span neighbouring
          // observations in one scene. Check every paragraph in the range.
          for (let p = src.paragraph; p <= (src.end ?? src.paragraph); p++) {
            const covered = data.entries.some((e) =>
              e.references.some(
                (r) =>
                  r.after === step.id &&
                  r.source.section === src.section &&
                  r.source.scene === src.scene &&
                  r.source.paragraph <= p &&
                  (r.source.end ?? r.source.paragraph) >= p,
              ),
            );
            assert.ok(covered, path + ' no terrain evidence for paragraph ' + p);
          }
          assert.ok(
            !terrain.includes(JSON.stringify(panel.relief.field)),
            path + ' terrain in shared bundle',
          );
          offsets.set(version, path);
        }
      }
    }
  }
  console.log(volume.title, eligible.size, 'checkpoints,', rows, 'new observations');
}
// Check the independent edition gates and the exact allowlist of public files.
for (const { id } of JSON.parse(get('series/library.json'))) {
  assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  const data = JSON.parse(get('series/' + id + '/review.json'));
  const world = 'worlds/' + id + '.json',
    land = 'landscapes/' + id + '.json';
  const chart = JSON.parse(get('dist/' + world));
  assert.equal(chart.source.id, id);
  assert.deepEqual(
    chart.source.volumes,
    data.volumes.map(({ id, title, sections }) => ({
      id,
      title,
      sections: sections.map(({ id, name }) => ({ id, name })),
    })),
  );
  // The reviewed coordinates are in source space. Check every permanent
  // and deferred pin against the registered meridians without running the
  // compiler or using its published positions as the expected values.
  function registered(value, stations) {
    if (!stations) return value;
    for (let i = 1; i < stations.length; i++) {
      const [a, start] = stations[i - 1],
        [b, end] = stations[i];
      if (value >= a && value <= b) return start + (end - start) * ((value - a) / (b - a));
    }
    assert.fail('Outside registered sheet · ' + id + ' · ' + value);
  }
  const position = ([x, z]) => [
    registered(x, data.sheetFit?.eastings),
    registered(z, data.sheetFit?.southings),
  ];
  // Derive expected releases from the edition independently of the compiler.
  const plateFor = (p) => data.plates.find((sheet) => sheet.id === p.plate);
  const deferred = data.gatePlatePlaces
    ? data.places.filter(
        (p) =>
          !p.learned &&
          (plateFor(p).after || (plateFor(p).volume ?? data.volumes[0].id) !== data.volumes[0].id),
      )
    : [];
  const permanent = data.places.filter((p) => !p.learned && !deferred.includes(p));
  assert.deepEqual(
    chart.source.geography.map((p) => p.id),
    permanent.map((p) => p.id),
  );
  assert.deepEqual(
    chart.source.geography.map((p) => p.at),
    permanent.map((p) => position(p.at)),
    world,
  );
  assert.ok((chart.overview ?? []).every((id) => permanent.some((p) => p.id === id)));
  assert.ok(!JSON.stringify(chart).match(/\.epub|\.xhtml|\.html|"events":/));
  assert.deepEqual(JSON.parse(get('dist/' + land)), {});
  expectedFiles.add(world);
  expectedFiles.add(land);
  for (const book of data.volumes) {
    const finished = new Set();
    for (const step of checkpointsFor(book)) {
      const path = 'checkpoints/' + id + '/' + book.id + '/' + step.id + '.json';
      expectedFiles.add(path);
      if (step.id !== 'start') finished.add(step.id);
      const frame = JSON.parse(get('dist/' + path));
      assert.equal(frame.reading.volume, book.id);
      assert.equal(frame.checkpoint, step.id);
      const previous = new Set(data.volumes.slice(0, data.volumes.indexOf(book)).map((v) => v.id));
      const allowed = (ref, section) =>
        ref &&
        (previous.has(ref.volume) ||
          ((ref.volume ?? data.volumes[0].id) === book.id && (!section || finished.has(section))));
      const pins = deferred.filter(
        (p) => allowed(plateFor(p), plateFor(p).after) || allowed(p.located, p.located?.section),
      );
      const mentions = deferred.filter(
        (p) => !pins.includes(p) && allowed(p.mentioned, p.mentioned?.section),
      );
      assert.deepEqual(
        (frame.reading.locations ?? []).map((p) => p.id),
        pins.map((p) => p.id),
        path,
      );
      assert.deepEqual(
        frame.reading.heard ?? [],
        mentions.map((p) => ({ name: p.name, ...p.mentioned })),
        path,
      );
      for (const p of frame.reading.locations ?? []) {
        const original = pins.find((g) => g.id === p.id);
        assert.deepEqual(p.at, position(original.at), path);
        assert.equal(p.name, original.name, path);
        if (!allowed(plateFor(original), plateFor(original).after))
          assert.ok(p.witnessed && p.source.includes('Scene '), path);
      }
      const viewpoints = book.sections.flatMap(({ id, viewpoint }) =>
        finished.has(id) && viewpoint !== undefined ? [[id, viewpoint]] : [],
      );
      assert.deepEqual(
        frame.reading.viewpoints,
        viewpoints.length ? Object.fromEntries(viewpoints) : undefined,
        path,
      );
      const released = data.events.filter((e) => e.volume === book.id && finished.has(e.after ?? e.section));
      assert.deepEqual(
        frame.entries.map((e) => e.id),
        released.map((e) => e.id),
      );
      for (const p of data.places.filter((p) => p.learned)) {
        assert.equal(
          frame.panels.some((a) => a.id === p.id),
          p.learned.volume === book.id && finished.has(p.learned.section),
        );
      }
      for (const e of frame.entries) {
        const original = released.find((r) => r.id === e.id);
        assert.deepEqual(e.control, original.control);
        const source = e.references[0].source;
        assert.equal(source.section, book.sections.find((s) => s.id === original.section).name);
        assert.equal(source.paragraph, original.paragraph);
        assert.equal(source.scene, original.scene);
        if (original.mention || original.certainty === 'reported')
          assert.ok(!e.plot && !e.area && !e.lastSeen);
      }
    }
  }
}
assert.deepEqual(files, [...expectedFiles].sort());
for (const path of files) release.update(path + ' ' + hash(get('dist/' + path)) + '\n');
assert.equal(builds.size, 273);
assert.equal(reviewed, 263);
console.log({
  checkpoints: builds.size,
  reviewed,
  passageCount,
  protectedVersions: offsets.size,
  subjects,
  affiliations,
  movements,
  mentions,
  reports,
  confirmed,
  timelines,
  disclosureDifferences,
});
console.log('SHA-256 of the sorted production file manifest', release.digest('hex'));
