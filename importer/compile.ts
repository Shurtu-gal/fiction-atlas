import { splitLocations } from './location-releases.ts';
import type { Approach } from '../engine/series/approach.ts';
import assert from 'node:assert/strict';
import { defineSeries } from '../engine/series/pack.ts';
import {
  compileSurvey,
  northernMargin,
  southernMargin,
  type SurveyBounds,
} from '../engine/terrain/survey.ts';
import { compileWater, waterPolygonSampler } from '../engine/terrain/water.ts';
import { checkpointsFor, makeReading, validateReading } from '../engine/reading/reading.ts';
import { validateSnapshot } from '../engine/reading/checkpoint.ts';
import type { AtlasEntry, Panel, Point, Reference, SourceRef } from '../engine/series/atlas-types.ts';
import type { Observation, Review, Volume } from './model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';
import { fairWater } from '../engine/terrain/water-controls.ts';
import { unique } from './evidence.ts';

function checkPoint(p: Point) {
  assert.ok(
    p.length === 2 && p.every(Number.isFinite) && p[0] >= 0 && p[0] <= 1000 && p[1] >= 0 && p[1] <= 600,
    'Off-sheet point ' + p,
  );
}

// Check the interpolated edges too. Two inland stations can straddle a
// narrow spit or cut across a neighbouring island in a concave basin.
function clearShoreline(island: Point[], prior: Point[][]) {
  const side = ([x, y]: Point, [u, v]: Point, [a, b]: Point) => (u - x) * (b - y) - (v - y) * (a - x);
  return island.every((a, i) => {
    const b = island[(i + 1) % island.length];
    if (a[0] === b[0] && a[1] === b[1]) return false;
    return [...prior, island].every((ring) =>
      ring.every((c, j) => {
        const d = ring[(j + 1) % ring.length];
        if (ring === island && (i === j || a === d || b === c)) return true;
        if (
          ([0, 1] as const).some(
            (k) => Math.max(a[k], b[k]) < Math.min(c[k], d[k]) || Math.max(c[k], d[k]) < Math.min(a[k], b[k]),
          )
        )
          return true;
        return side(a, b, c) * side(a, b, d) > 0 || side(c, d, a) * side(c, d, b) > 0;
      }),
    );
  });
}

const assets = [
  'shared:material/limestone',
  'shared:material/timber',
  'shared:material/plaster',
  'shared:material/clay-tile',
  'shared:material/cobbles',
  'shared:architecture/stone-arch',
  'shared:shader/water',
];

export function compileReview(review: Review) {
  unique([review], 'series');
  assert.ok(review.id !== 'malazan' && review.space && review.era && review.calendar);
  const surveys = [...review.plates, ...(review.physicalSources ?? [])];
  unique(surveys, 'plate');
  const physical = new Map(
    (review.physicalSources ?? []).map((p) => {
      assert.ok(p.title.trim(), 'Missing physical reference title');
      if (p.bounds) compileSurvey([p.bounds]);
      return [p.id, p.title];
    }),
  );
  unique(review.events, 'observation');
  unique(review.volumes, 'volume');
  unique(review.ridges, 'ridge');
  unique(review.water, 'water');
  for (const key of ['land', 'sea', 'mountain', 'roof'] as const)
    assert.match(review.palette[key], /^#[A-Fa-f0-9]{6}$/);
  const sources = new Map(
    review.plates.map((plate) => {
      const book = review.volumes.find((b) => b.id === (plate.volume ?? review.volumes[0].id));
      assert.ok(book && plate.title.trim(), 'Unknown plate volume');
      return [plate.id, book.title + ' · ' + plate.title];
    }),
  );
  function attribution(id: string) {
    const title = sources.get(id);
    assert.ok(title, 'Unregistered source plate · ' + id);
    return title;
  }
  const physicalAttribution = (id: string) => physical.get(id) ?? attribution(id);
  const roads = review.roads ?? [];
  unique([...review.water, ...roads], 'physical line');
  const roadSources = roads.map((road) => {
    assert.ok(
      road.name.trim() && road.note.trim() && ['trunk', 'road', 'lane'].includes(road.rank),
      'Missing road context',
    );
    const { plate, passage } = road;
    assert.ok((plate === undefined) !== (passage === undefined), 'Expected one road source · ' + road.id);
    if (passage) {
      const { volume, section, scene, paragraph, end } = passage;
      const order = review.volumes.findIndex((book) => book.id === volume);
      const book = review.volumes[order];
      const cited = book?.sections.find((chapter) => chapter.id === section);
      assert.ok(
        cited &&
          [scene, paragraph, end ?? paragraph].every((n) => Number.isSafeInteger(n) && n > 0) &&
          (end ?? paragraph) >= paragraph,
        'Invalid road passage · ' + road.id,
      );
      return { road, order, passage: { volume, section, scene, paragraph, ...(end ? { end } : {}) } };
    }
    assert.ok(plate, 'Missing road plate · ' + road.id);
    const source = attribution(plate);
    const owner = review.plates.find((p) => p.id === plate)?.volume ?? review.volumes[0].id;
    return { road, source, order: review.volumes.findIndex((book) => book.id === owner), plate };
  });
  for (const line of [...review.water, ...review.ridges, ...roads]) {
    if (!('rank' in line)) {
      physicalAttribution(line.plate);
      if ('label' in line && line.label) attribution(line.plate);
    }
    assert.ok(line.points.length >= 2, 'Missing path · ' + line.id);
    line.points.forEach(checkPoint);
    if ('height' in line)
      assert.ok(line.height > 0 && line.height <= 12 && line.width > 0 && Number.isFinite(line.width));
  }
  if (review.cover) {
    unique(review.cover, 'land cover');
    for (const area of review.cover) {
      physicalAttribution(area.plate);
      assert.ok(
        ['forest', 'desert', 'marsh', 'tundra', 'steppe'].includes(area.kind) && area.points.length >= 3,
        'Invalid cover · ' + area.id,
      );
      area.points.forEach(checkPoint);
      for (const ring of area.holes ?? []) {
        assert.ok(ring.length >= 3, 'Invalid opening · ' + area.id);
        ring.forEach(checkPoint);
      }
    }
  }
  if (review.overview) {
    const physical = new Set(review.places.filter((p) => !p.learned).map((p) => p.id));
    assert.ok(
      review.overview.every((id) => physical.has(id)),
      'Unreleased overview location',
    );
  }
  const survey = review.easternSurvey?.map(({ plate, extendNorth }): SurveyBounds => {
    const bounds = surveys.find((p) => p.id === plate)?.bounds;
    assert.ok(bounds, 'Unregistered survey limit · ' + plate);
    const [x, z, e, s] = bounds;
    return [x, extendNorth ? 0 : z, e, s];
  });
  if (survey) compileSurvey(survey);
  const edge = review.northernEdge;
  if (edge) {
    physicalAttribution(edge.plate);
    edge.points.forEach(checkPoint);
    northernMargin(edge);
  }
  const southernEdges = review.southernEdges?.map(({ plate, points, fade }) => {
    physicalAttribution(plate);
    points.forEach(checkPoint);
    southernMargin({ points, fade });
    return { points, fade };
  });
  const strokes = review.strokes?.map(({ kind, plate, points }) => {
    const sheet = review.plates.find((p) => p.id === plate);
    assert.ok(
      sheet && !sheet.after && (!sheet.volume || sheet.volume === review.volumes[0].id),
      'Permanent ink requires an opening plate',
    );
    assert.ok(
      ['boundary', 'rampart'].includes(kind) && points.length >= 2 && points.length <= 160,
      'Invalid plate line',
    );
    points.forEach(checkPoint);
    return { kind, points, source: attribution(plate) };
  });
  // Keep the existing fine registration on approaches to printed
  // settlements and river mouths, including the last bend before landfall.
  const shoreControls = [
    ...review.places.filter((place) => !place.learned).map((place) => place.at),
    ...review.water
      .filter((w) => w.kind === 'river' || w.kind === 'canal')
      .flatMap((w) => [w.points[0], w.points.at(-1)!]),
  ];
  const shores = review.water.filter((w) => w.kind === 'coast');
  const chart: ChartData = {
    ...(edge ? { northernEdge: { points: edge.points, fade: edge.fade } } : {}),
    ...(southernEdges?.length ? { southernEdges } : {}),
    ...(strokes ? { strokes } : {}),
    ...(survey ? { survey } : {}),
    ...(review.overview ? { overview: review.overview } : {}),
    ...(review.cover
      ? {
          cover: review.cover.map(({ kind, points, holes }) => ({
            kind,
            points,
            ...(holes ? { holes } : {}),
          })),
        }
      : {}),
    source: {
      schemaVersion: 1,
      assetCatalogVersion: 1,
      id: review.id,
      title: review.label ?? review.title,
      subtitle: 'Fiction Atlas',
      bounds: [0, 0, 1000, 600],
      landscapeUrl: 'landscapes/' + review.id + '.json',
      styleProfile: review.id,
      requires: assets,
      volumes: review.volumes.map(({ id, title, sections }) => ({
        id,
        title,
        sections: sections.map(({ id, name }) => ({ id, name })),
      })),
      geography: review.places
        .filter((p) => !p.learned)
        .map(({ id, name, kind, at, note, plate, approximate, radius, mark, vernacular }) => {
          assert.ok(
            ['city', 'region', 'continent', 'lake', 'sea', 'island', 'channel'].includes(kind) &&
              typeof approximate === 'boolean' &&
              note.trim(),
            'Bad location · ' + id,
          );
          checkPoint(at);
          return {
            id,
            name,
            kind,
            at,
            note,
            source: attribution(plate),
            approximate,
            ...(mark !== undefined ? { mark } : {}),
            ...(vernacular !== undefined ? { vernacular } : {}),
            ...(approximate ? { radius: radius ?? 10 } : {}),
          };
        }),
    },
    water: review.water.map(({ id, kind, plate, points, width, holes }) => {
      assert.ok(['lake', 'coast', 'river', 'canal'].includes(kind));
      const area = kind === 'coast' || kind === 'lake';
      assert.ok(
        area ? points.length >= 3 : width && width > 0 && Number.isFinite(width),
        'Invalid water course · ' + id,
      );
      const drawing =
        kind === 'canal'
          ? points
          : kind === 'coast'
            ? fairWater(
                points,
                true,
                shoreControls,
                shores.filter((w) => w.id !== id).flatMap((w) => w.points),
              )
            : fairWater(points, area);
      const rings = [drawing];
      for (const hole of holes ?? []) {
        assert.ok(kind === 'lake' && hole.length >= 3, 'Expected a lake island · ' + id);
        hole.forEach(checkPoint);
        const island = fairWater(hole, true);
        const inside = waterPolygonSampler(rings);
        const withinIsland = waterPolygonSampler([island]);
        assert.ok(
          island.every((p) => inside(...p) > 0) &&
            rings.every((ring) => ring.every((p) => withinIsland(...p) < 0)) &&
            clearShoreline(island, rings),
          'Invalid island shoreline · ' + id,
        );
        rings.push(island);
      }
      return {
        id,
        kind,
        source: physicalAttribution(plate),
        release: 'permanent',
        precision: 'schematic',
        importance: 'major',
        geometry: area ? { type: 'polygon', rings } : { type: 'line', points: drawing, width: width! },
      };
    }),
    palette: review.palette,
    ridges: review.ridges.map(({ points, width, height }) => ({ points, width, height })),
  };
  const pack = defineSeries(chart.source);
  unique(review.places, 'place');
  const mapped = new Map(review.places.map((p) => [p.id, { ...p, source: attribution(p.plate) }]));
  for (const place of review.places)
    if (place.learned) {
      checkPoint(place.at);
      assert.ok(
        review.volumes
          .find((v) => v.id === place.learned?.volume)
          ?.sections.some((s) => s.id === place.learned?.section),
        'Invalid place release',
      );
    }
  const water = compileWater(chart.water);
  for (const place of pack.geography) {
    if (place.kind === 'city')
      assert.ok(water.shoreDistance(...place.at) < 0, 'Wet city centre · ' + place.id);
  }
  const administrations = new Set<string>();
  for (const e of review.events) {
    if (e.control) {
      const key = [e.volume, e.at, e.control.order].join('/');
      assert.ok(
        e.at &&
          e.kind === 'place' &&
          !e.mention &&
          e.certainty === 'stated' &&
          typeof e.control.holder === 'string' &&
          e.control.holder.trim() &&
          Number.isSafeInteger(e.control.order) &&
          e.control.order > 0 &&
          !administrations.has(key),
        'Invalid change of control · ' + e.id,
      );
      administrations.add(key);
    }
    const book = review.volumes.find((v) => v.id === e.volume);
    const learned = book?.sections.findIndex((s) => s.id === (e.after ?? e.section)) ?? -1;
    const cited = book?.sections.findIndex((s) => s.id === e.section) ?? -1;
    assert.ok(cited >= 0 && learned >= cited, 'Invalid disclosure · ' + e.id);
    assert.ok(e.name.trim() && e.text.trim() && e.time.trim(), 'Missing context · ' + e.id);
    if (e.interval)
      assert.ok(
        e.interval.length === 2 && e.interval.every(Number.isFinite) && e.interval[1] >= e.interval[0],
      );
    if (e.kind === 'route')
      assert.ok(
        e.certainty === 'approximate' &&
          e.stops &&
          e.stops.length >= 2 &&
          e.stops.every((id) => mapped.has(id)) &&
          !e.at,
        'Unverified route · ' + e.id,
      );
    else assert.ok(e.at && mapped.has(e.at) && !e.stops && !e.via, 'Unknown location · ' + e.id);
    if (e.via) {
      assert.equal(e.via.length, e.stops!.length - 1, 'Expected one set of bends per leg · ' + e.id);
      for (const leg of e.via) leg.forEach(checkPoint);
    }
  }
  const eventById = new Map(review.events.map((e) => [e.id, e]));
  const chronologyOrigins = new Map<string, Observation>();
  for (const event of review.events) {
    const { comparisonOf, comparisonWith, calendarMonth, table, interval } = event;
    if ([comparisonOf, comparisonWith, calendarMonth, table].every((value) => value === undefined)) continue;
    const origin = eventById.get(comparisonOf ?? '');
    const other = eventById.get(comparisonWith ?? '');
    const bookIndex = review.volumes.findIndex((book) => book.id === event.volume);
    assert.ok(
      event.kind === 'route' &&
        origin?.kind === 'route' &&
        origin.comparisonOf === undefined &&
        review.volumes.slice(0, bookIndex).some((book) => book.id === origin.volume) &&
        !event.via,
      'Comparison must derive from an earlier volume route · ' + event.id,
    );
    assert.deepEqual(
      event.stops!.map((id) => mapped.get(id)!.at),
      origin.stops!.map((id) => mapped.get(id)!.at),
      'Comparison changed the original stops · ' + event.id,
    );
    assert.ok(
      calendarMonth?.trim() &&
        table?.trim() &&
        interval &&
        interval.every((day) => Number.isInteger(day) && day >= 1 && day <= 31),
      'Missing calendar table evidence · ' + event.id,
    );
    if (origin.interval)
      assert.deepEqual(interval, origin.interval, 'Comparison changed reviewed dates · ' + event.id);
    assert.ok(
      other &&
        other.id !== event.id &&
        other.comparisonWith === event.id &&
        other.comparisonOf !== comparisonOf &&
        other.volume === event.volume &&
        other.section === event.section &&
        other.paragraph === event.paragraph &&
        other.file === event.file &&
        other.table === table &&
        other.calendarMonth === calendarMonth &&
        other.time === event.time &&
        (other.after ?? other.section) === (event.after ?? event.section) &&
        other.interval &&
        interval[0] <= other.interval[1] &&
        other.interval[0] <= interval[1],
      'Comparison needs a reciprocal route dated in the same table · ' + event.id,
    );
    chronologyOrigins.set(event.id, origin);
  }
  // The neutral ground and each later architectural disclosure can come
  // from different volumes. Sort by reading order, never by file order.
  const approaches = (review.approaches ?? [])
    .map((a) => {
      const { place, form, note, anchor, fit, focus, crossing, site } = a;
      assert.ok(
        pack.geography.some((p) => p.id === place),
        'Unknown approach · ' + place,
      );
      const base = {
        place,
        form,
        note,
        ...(site !== undefined ? { site } : {}),
        ...(anchor !== undefined ? { anchor } : {}),
        ...(fit !== undefined ? { fit } : {}),
        ...(focus !== undefined ? { focus } : {}),
        ...(crossing ? { crossing } : {}),
      };
      if ('plate' in a) {
        assert.ok(!('volume' in a) && !('section' in a), 'Conflicting approach sources · ' + place);
        assert.ok(mapped.get(place)?.plate === a.plate, 'Unrelated terrain plate · ' + place);
        return { order: -1, chapter: -1, plate: a.plate, view: { ...base, source: attribution(a.plate) } };
      }
      const order = review.volumes.findIndex((b) => b.id === a.volume);
      const book = review.volumes[order];
      const chapter = book?.sections.findIndex((s) => s.id === a.section) ?? -1;
      assert.ok(
        chapter >= 0 &&
          Number.isSafeInteger(a.scene) &&
          a.scene > 0 &&
          Number.isSafeInteger(a.paragraph) &&
          a.paragraph > 0,
        'Missing approach passage · ' + place,
      );
      if (a.lastScene !== undefined)
        assert.ok(
          Number.isSafeInteger(a.lastScene) && a.lastScene > a.scene && a.end && a.end > a.paragraph,
          'Invalid scene range · ' + place,
        );
      const scenes = a.lastScene ? 'Scenes ' + a.scene + '–' + a.lastScene : 'Scene ' + a.scene;
      const source =
        book.title +
        ' · ' +
        book.sections[chapter].name +
        ' · ' +
        scenes +
        ' · ¶ ' +
        a.paragraph +
        (a.end ? '–' + a.end : '');
      return { order, chapter, view: { ...base, source, volume: a.volume, section: a.section } };
    })
    .sort((a, b) => a.order - b.order || a.chapter - b.chapter);
  assert.equal(
    new Set(approaches.map((a) => [a.order, a.chapter, a.view.place].join('/'))).size,
    approaches.length,
    'Conflicting approaches at one checkpoint',
  );
  const releases = splitLocations(review, pack.geography);
  chart.source = { ...chart.source, geography: releases.permanent };
  if (chart.overview) chart.overview = chart.overview.filter(releases.visible);
  const publicPack = defineSeries(chart.source);
  const output = new Map<string, unknown>();
  output.set('worlds/' + review.id + '.json', chart);
  output.set(pack.landscapeUrl, {});
  for (const plate of review.plates)
    for (const id of plate.repeats ?? []) {
      const original = review.plates.find((p) => p.id === id);
      assert.ok(
        original &&
          review.volumes.findIndex((b) => b.id === (original.volume ?? review.volumes[0].id)) <
            review.volumes.findIndex((b) => b.id === plate.volume),
        'A repeated plate must cite an earlier printing · ' + id,
      );
    }
  for (const [index, book] of review.volumes.entries()) {
    const printing = review.plates.filter((p) => (p.volume ?? review.volumes[0].id) === book.id);
    const registered = printing.map((p, i) => {
      assert.ok(!p.after || book.sections.some((s) => s.id === p.after), 'Unknown plate release · ' + p.id);
      for (const water of p.waters ?? [])
        assert.ok(
          review.water.some((w) => w.id === water && w.label),
          'Missing mapped river · ' + water,
        );
      for (const id of p.also ?? [])
        assert.ok(mapped.has(id) && !mapped.get(id)?.learned, 'Missing neutral landmark · ' + id);
      const places = review.places
        .filter(
          (s) => !s.learned && (s.plate === p.id || p.repeats?.includes(s.plate) || p.also?.includes(s.id)),
        )
        .map((s) => s.id);
      assert.ok(places.length, 'Map without destinations · ' + p.id);
      return {
        title: p.title,
        places,
        ...(p.bounds ? { bounds: p.bounds } : {}),
        reference: book.title + (p.reference ? ' · Reference map ' : ' · Opening map ') + (i + 1),
      };
    });
    const steps = checkpointsFor(book);
    const candidates = review.events.filter((e) => e.volume === book.id);
    const viewpoints = book.sections.flatMap(({ id, name, viewpoint }) => {
      if (viewpoint === undefined) return [];
      assert.ok(
        typeof viewpoint === 'string' &&
          viewpoint.trim() &&
          book.sections.filter((s) => s.name === name).length === 1,
        'Invalid viewpoint · ' + id,
      );
      return [[id, viewpoint] as const];
    });
    for (const [n, { id }] of steps.entries()) {
      const safe = new Set(steps.slice(1, n + 1).map((s) => s.id));
      // Keep neutral geography available. A reader sees a sheet and discovers
      // its places under clouds only once the edition reaches that sheet.
      const available = printing
        .map((p, i) => ({ plate: registered[i], source: p }))
        .filter(({ source: p }) => !p.after || safe.has(p.after));
      const plates = available.map((row) => row.plate);
      const visible = candidates.filter((e) => safe.has(e.after ?? e.section));
      const panels = new Map<string, Panel>();
      for (const place of review.places) {
        const when = place.learned;
        if (!when || when.volume !== book.id || !safe.has(when.section)) continue;
        const section = book.sections.find((s) => s.id === when.section)!.name;
        panels.set(place.id, {
          id: place.id,
          name: place.name,
          period: section,
          after: when.section,
          source: {
            volume: book.id,
            section,
            scene: when.scene,
            paragraph: when.paragraph,
            ...(when.end ? { end: when.end } : {}),
          },
          anchor: {
            at: place.at,
            certainty: 'approximate',
            radius: place.radius ?? 12,
            evidence: place.note,
          },
          terrain: [],
        });
      }
      for (const e of visible)
        for (const stop of e.stops ?? [e.at!]) {
          assert.ok(!mapped.get(stop)?.learned || panels.has(stop), 'Event precedes the location · ' + e.id);
        }
      const records = visible.map((e) => createEntry(e, book, mapped, chronologyOrigins.get(e.id)));
      for (const { panel } of records) if (panel && !panels.has(panel.id)) panels.set(panel.id, panel);
      const mentions = visible.flatMap((e) =>
        e.at ? [{ place: e.at, section: e.section, paragraph: e.paragraph, scene: e.scene }] : [],
      );
      const visits = visible.flatMap((e) =>
        e.at && !e.mention && e.certainty !== 'reported'
          ? [{ place: e.at, section: e.section, paragraph: e.paragraph, scene: e.scene }]
          : [],
      );
      const prior =
        index === 0
          ? []
          : review.plates
              .filter((p) =>
                review.volumes.slice(0, index).some((b) => b.id === (p.volume ?? review.volumes[0].id)),
              )
              .flatMap((p) =>
                review.places
                  .filter((s) => !s.learned && s.plate === p.id)
                  .map((s) => [s.at[0], s.at[1], s.radius ?? 10] as const),
              );
      const reading = makeReading(book, id, plates, mentions, visits, prior);
      releases.add(reading, index, n);
      const known = new Map<string, Approach>();
      for (const a of approaches) {
        if (a.order > index || (a.order === index && a.chapter >= n)) break;
        if (!releases.visible(a.view.place) && !reading.locations?.some((p) => p.id === a.view.place))
          continue;
        const plate = a.plate && review.plates.find((p) => p.id === a.plate);
        const released =
          !plate ||
          available.some((row) => row.source === plate) ||
          review.volumes.slice(0, index).some((v) => v.id === (plate.volume ?? review.volumes[0].id));
        // A geographic pin retains its bibliographic citation. Until the
        // sheet unlocks, keep its title out of the browsable approach list.
        known.set(a.view.place, released ? a.view : { ...a.view, source: 'Physical geography' });
      }
      if (known.size) reading.approaches = [...known.values()];
      for (const town of review.towns ?? []) {
        const plate = review.plates.find((p) => p.id === town.plate);
        const city = pack.geography.find((p) => p.id === town.city);
        assert.ok(plate && city?.kind === 'city', 'City plan needs a printed source and host settlement');
        const sourceVolume = plate.volume ?? review.volumes[0].id;
        const map = available.findIndex((row) => row.source === plate) + 1;
        if (!map && !review.volumes.slice(0, index).some((v) => v.id === sourceVolume)) continue;
        const source = map ? plates[map - 1].reference : attribution(plate.id);
        const plan = town.plan;
        (reading.towns ??= []).push({
          city: city.id,
          volume: sourceVolume,
          source,
          plan,
          ...(map ? { map } : {}),
        });
        const base = { maps: map ? [map] : [], city: city.id, region: city.name };
        unique([...plan.sites, ...plan.roads], 'city feature');
        for (const {
          id,
          name,
          note,
          at: [x, z],
        } of plan.sites) {
          const reach = 5;
          reading.names.push({
            ...base,
            id,
            name,
            kind: 'landmark',
            note,
            path: [
              [x - reach, z],
              [x + reach, z],
            ],
          });
        }
        for (const { id, name, points } of plan.roads) {
          if (!name) continue;
          reading.names.push({
            ...base,
            id,
            name,
            kind: 'road',
            note: 'Approximate course on the city map.',
            path: points,
          });
        }
      }
      const revealed = viewpoints.filter(([section]) => safe.has(section));
      if (revealed.length) reading.viewpoints = Object.fromEntries(revealed);
      for (const { road, source, order, passage, plate } of roadSources) {
        if (order > index || (passage && order === index && !safe.has(passage.section))) continue;
        const maps = plate
          ? available.flatMap(({ source: p }, i) =>
              p.id === plate || p.repeats?.includes(plate) ? [i + 1] : [],
            )
          : [];
        if (plate && order === index && !maps.length) continue;
        reading.names.push({
          id: road.id,
          name: road.name,
          kind: 'road',
          roadRank: road.rank,
          maps,
          path: road.points,
          note: source ? road.note + ' · ' + source : road.note,
          ...(passage ? { passage } : {}),
        });
      }
      for (const line of review.water)
        if (line.label) {
          assert.ok(
            (line.kind === 'river' || line.kind === 'canal') && line.label.trim(),
            'Invalid water label',
          );
          const maps = available.flatMap(({ source: p }, i) =>
            p.id === line.plate || p.repeats?.includes(line.plate) || p.waters?.includes(line.id)
              ? [i + 1]
              : [],
          );
          if (
            maps.length ||
            review.volumes
              .slice(0, index)
              .some(
                (v) =>
                  v.id === (review.plates.find((p) => p.id === line.plate)?.volume ?? review.volumes[0].id),
              )
          ) {
            reading.names.push({
              id: line.id,
              name: line.label,
              kind: line.kind,
              maps,
              path: line.points,
              note: 'Approximate course · ' + attribution(line.plate),
            });
          }
        }
      reading.coverage.partial = [...new Set(visible.map((e) => e.section))];
      const data = {
        checkpoint: id,
        entries: records.map((r) => r.entry),
        panels: [...panels.values()],
        reading,
      };
      assert.ok(validateSnapshot(undefined, data, id, steps, book.id), 'Invalid story · ' + id);
      assert.ok(validateReading(publicPack, reading, book, id, data.panels), 'Invalid reading · ' + id);
      output.set(pack.checkpointUrl(book.id, id), data);
    }
  }
  return output;
}

function createEntry(
  event: Observation,
  book: Volume,
  locations: Map<string, ChartData['source']['geography'][number]>,
  origin?: Observation,
) {
  const { kind, id, name, scene, paragraph, end, certainty, text, time } = event;
  const after = event.after ?? event.section;
  const section = book.sections.find((s) => s.id === event.section)!.name;
  const source: SourceRef = {
    volume: book.id,
    section,
    scene,
    paragraph,
    ...(end ? { end } : {}),
    ...(event.table ? { table: event.table } : {}),
  };
  const ref: Reference = { source, after, certainty, text, storyTime: time };
  const entry: AtlasEntry = { id, kind, name, aliases: [], references: [ref] };
  if (event.control) entry.control = event.control;
  let panel: Panel | undefined;
  if (kind === 'route') {
    const stops = event.stops!.map((key) => locations.get(key)!);
    const path: Point[] = [];
    const waypoints = stops.map(({ name, at }, i) => {
      if (i) path.push(...((origin ?? event).via?.[i - 1] ?? []));
      const index = path.length;
      path.push(at);
      return { name, index };
    });
    entry.route = {
      certainty,
      regional: {
        note: 'Approximate connection between the named stops. The exact track is unknown.',
        path,
        stops: waypoints,
      },
    };
    if (origin)
      entry.comparison = {
        with: event.comparisonWith!,
        interval: event.interval!,
        month: event.calendarMonth!,
      };
  } else {
    const place = locations.get(event.at!)!;
    if (event.mention) ref.mention = true;
    if (!event.mention && (kind === 'character' || kind === 'army') && certainty !== 'approximate') {
      ref.when = time;
      ref.place = place.name;
      ref.sighting = certainty === 'reported' ? 'reported' : 'last';
      if (certainty === 'stated') entry.lastSeen = { place: place.name, when: time };
    }
    if (!event.mention && certainty !== 'reported') {
      panel = { id: place.id, name: place.name, period: time, after, source, terrain: [] };
      entry.area = place.id;
    }
  }
  return { panel, entry };
}
