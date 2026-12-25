import { checkpointsFor, clearPlaces, type Mention, type Reading } from '../engine/reading/reading.ts';
import { isSnapshot, fileFor, isReading } from '../series/malazan/checkpoints.ts';
import { composeMap } from '../engine/reading/geographic-atlas.ts';
import { discoveryAreas, insideDiscovery, type DiscoveryArea } from '../engine/reading/map-discovery.ts';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { library } from '../series/malazan/library.ts';
import { platesByBook } from '../series/malazan/plate-index.ts';
import { sceneSettings } from '../series/malazan/scene-settings.ts';
import { geography } from '../series/malazan/geography.ts';
import { along } from '../engine/reading/chart-names.ts';
import type { StoryRows } from '../series/malazan/compile-story.ts';

test('a later book inherits mapped areas without importing earlier stories or revealing distant mentions', () => {
  const read = (index: number, section: string) =>
    JSON.parse(readFileSync('public/' + fileFor(library[index], section), 'utf8'));
  const first = read(0, 'chapter-5').reading as Reading;
  const second = read(1, 'start');
  const opening = read(0, 'start').reading as Reading;
  assert.deepEqual(first.priorDiscovery, []);
  assert.deepEqual(opening.priorDiscovery, []);
  assert.ok(clearPlaces(first).has('malaz-city'));
  assert.ok(!clearPlaces(opening).has('malaz-city'));
  assert.ok(!clearPlaces(first).has('korel') && !clearPlaces(first).has('seven-cities'));
  assert.deepEqual(
    [second.panels, second.entries, second.reading.scenes, second.reading.mentions],
    [[], [], [], []],
  );

  const hasPriorArea = (id: string) => {
    const [x, z] = geography.find((p) => p.id === id)!.at;
    return (second.reading as Reading).priorDiscovery.some(([u, v]) => u === x && v === z);
  };
  const printed = opening.names.find((n) => n.id === 'toblai-tundra')!;
  const printedAt = along(printed.path, 0.5);
  assert.ok(insideDiscovery(printedAt, discoveryAreas([], new Set(), opening.names)));
  assert.ok(insideDiscovery(printedAt, second.reading.priorDiscovery));
  assert.equal(
    discoveryAreas(
      [],
      new Set(),
      opening.names.filter((n) => n.city),
    ).length,
    0,
  );
  assert.ok(hasPriorArea('genabackis'), 'earlier opening maps');
  assert.ok(hasPriorArea('malaz-city'), 'earlier confirmed scenes');
  assert.ok(!hasPriorArea('korel'), 'mentions alone');
  assert.ok(!hasPriorArea('seven-cities'), 'own opening maps belong to the selected book');
  assert.deepEqual(read(1, 'chapter-1').reading.priorDiscovery, second.reading.priorDiscovery);
  assert.ok(
    !isReading({ ...second.reading, priorDiscovery: [[1, 2, 3, 'hidden-story']] }, library[1], 'start'),
  );
});

test('the duplicated western sheets show coast, corridor and inland territories as approximate regions', () => {
  for (const i of [6, 8]) {
    const r: Reading = JSON.parse(readFileSync('public/' + fileFor(library[i], 'start'), 'utf8')).reading;
    const point = (id: string) => {
      const entry = r.names.find((f) => f.id === id);
      assert.ok(entry && entry.kind === 'plain' && entry.maps.includes(1));
      return along(entry.path, 0.5);
    };
    assert.ok(point('d-rhasilhani')[0] < point('akryn')[0]);
    assert.ok(point('akryn')[1] < point('bolkando')[1]);
    assert.ok(point('kryn')[1] < point('d-rhasilhani')[1]);
  }
});

test('each exported chapter contains exactly its printed maps, released mentions and verified scene settings', () => {
  const byBook: Record<string, Mention[]> = JSON.parse(
    readFileSync('series/malazan/research/mentions.json', 'utf8'),
  );
  // Reconstruct the inheritance from completed books only. A new entry in
  // the universal guide or a mention must never clear a future map.
  const inherited = new Map<string, DiscoveryArea>();
  let seen = 0;
  for (const [index, volume] of library.entries()) {
    const completed = new Set<string>();
    const rows: StoryRows = JSON.parse(
      readFileSync('series/malazan/story/' + String(index + 1).padStart(2, '0') + '.json', 'utf8'),
    );
    const positions = checkpointsFor(volume);
    for (const { id } of positions) {
      const raw = JSON.parse(readFileSync('public/' + fileFor(volume, id), 'utf8'));
      completed.add(id);
      const r = raw.reading;
      assert.ok(isSnapshot(raw, id, positions, volume.id) && isReading(r, volume, id, raw.panels));
      assert.deepEqual(r.plates, platesByBook[index]);
      assert.deepEqual(
        r.mentions,
        byBook[volume.id].filter((m) => completed.has(m.section)),
      );
      const expected = (sceneSettings[volume.id] ?? []).filter((s) => completed.has(s.section));
      const citations = new Set(
        raw.entries.flatMap((e) =>
          e.references.map((ref) => ref.after + ' ' + ref.source.scene + ' ' + ref.source.paragraph),
        ),
      );
      for (const key of completed) {
        for (const row of rows[key] ?? []) {
          assert.ok(
            citations.has(key + ' ' + row.s + ' ' + row.p),
            volume.id + ' ' + key + ' missing ¶ ' + row.p,
          );
          if (row.at && !expected.some((s) => s.place === row.at && s.scene === row.s && s.section === key))
            expected.push({ place: row.at, scene: row.s, paragraph: row.p, section: key });
        }
      }
      assert.deepEqual(r.scenes, expected);
      assert.deepEqual(
        r.priorDiscovery,
        [...inherited.values()],
        volume.id + ' ' + id + ' inherited geography',
      );
      if (id === positions.at(-1)!.id) {
        const charted = new Set([
          ...platesByBook[index].flatMap((p) => p.places),
          ...expected.map((s) => s.place),
        ]);
        const guides = r.names.filter((n) => n.maps.length && !n.city);
        for (const area of discoveryAreas(composeMap(geography, {}, raw).panels, charted, guides)) {
          const key = area[0] + ',' + area[1];
          if (area[2] > (inherited.get(key)?.[2] ?? 0)) inherited.set(key, area);
        }
      }
      if (id === 'start') assert.deepEqual([raw.panels, raw.entries], [[], []]);
      else assert.ok(raw.entries.length, volume.id + ' has no opening story records');
      if (index === 0 && completed.size <= 7) {
        const exposed = clearPlaces(r);
        for (const hidden of ['korel', 'seven-cities', 'yghatan', 'aren', 'li-heng'])
          assert.ok(!exposed.has(hidden), hidden);
      }
      seen++;
    }
  }
  assert.equal(seen, 273);
});

test('northern hill names follow the regional plates and keep the valley between its two flanks', () => {
  const opening = (book: number): Reading =>
    JSON.parse(readFileSync('public/' + fileFor(library[book - 1], 'start'), 'utf8')).reading;
  const eastern = opening(2),
    north = opening(4);
  const midpoint = (name: string, reading: Reading, sheet: number) => {
    const guides = reading.names.filter((f) => f.name === name && f.kind === 'hill');
    assert.equal(guides.length, 1, name);
    assert.deepEqual(guides[0].maps, [sheet]);
    assert.ok(!reading.index.some((n) => n.name === name));
    return along(guides[0].path, 0.5);
  };
  const [kx, kz] = midpoint('Kundesh Hills', eastern, 2);
  const [lx, lz] = midpoint('Lador Hills', eastern, 2);
  assert.ok(kx > 538 && kz < 108 && lx < 556 && lz > 115);
  const [wx, wz] = midpoint('Saniphir Hills', eastern, 3);
  const [ex, ez] = midpoint('Bylan’sh Hills', eastern, 3);
  const [bx, bz] = midpoint('Benich Hill', eastern, 3);
  const [sx, sz] = midpoint('Kahr Hills', eastern, 3);
  assert.ok(wx > 468 && wx < bx && bx < ex && bz < ez);
  assert.ok(sx < 474 && sz < 157 && sz > wz);
  const [hx, hz] = midpoint('Hole Hills', north, 2);
  assert.ok(
    hx < midpoint('Grinning Face Hills', north, 2)[0] && hx > midpoint('Sidewind Hills', north, 2)[0],
  );
  assert.ok(hz > 172 && hz < 178);
  assert.doesNotMatch(JSON.stringify(eastern), /Bylaner|Sandpiper/);
});

test('sheet references and ordinary name guides are independent of story progress', () => {
  let sheets = 0;
  for (const volume of library) {
    const view = (id: string): Reading =>
      JSON.parse(readFileSync('public/' + fileFor(volume, id), 'utf8')).reading;
    const initial = view('start');
    const { names, index, plates } = initial;
    sheets += plates.length;
    assert.ok(isReading(initial, volume, 'start'));
    assert.equal(new Set(names.map((f) => f.id)).size, names.length);
    for (const n of names) {
      assert.ok(n.note.trim() && n.path.length >= 2);
      assert.ok(
        n.path.every(([x, y]) => x >= 0 && x <= (n.city ? 120 : 1000) && y >= 0 && y <= (n.city ? 90 : 600)),
      );
      assert.ok(n.maps.every((m) => !!plates[m - 1]));
    }
    assert.doesNotMatch(JSON.stringify([names, index]), /Majesty Hill|K.rul.s Hill|Phoenix Inn|Two.Ox Gate/i);
    for (const section of volume.sections) {
      const exported = view(section.id);
      assert.deepEqual(exported.index, index);
      assert.deepEqual(exported.names, names);
    }
  }
  assert.equal(sheets, 20);
});
