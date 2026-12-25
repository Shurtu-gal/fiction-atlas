// Offline Phase 3 inventory. Run npm run atlas:build to refresh the reader snapshots first.
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { checkpointsFor } from '../../engine/reading/reading.ts';
import { composeMap } from '../../engine/reading/geographic-atlas.ts';
import { defineSeries } from '../../engine/series/pack.ts';
import { citySites } from '../../series/malazan/city-sites.ts';
import { daruRoads } from '../../series/malazan/daru-roads.ts';
import { preparePlans } from '../../series/malazan/scene/city-plans.ts';
import { profile as malazanScene } from '../../series/malazan/scene/profile.ts';
import { malazan } from '../../series/malazan/series.ts';

const root = new URL('../../', import.meta.url);
const readJson = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const unique = (values) => [...new Set(values.filter(Boolean))];
const nameKey = (name) =>
  name
    .normalize('NFKD')
    .replace(/[\p{M}\p{P}]/gu, '')
    .toLowerCase()
    .trim();

const pilots = {
  darujhistan: {
    setting: 'Terraced city between Lake Azur and Gadrobi hills',
    approach:
      'From Lake Azur and the wharf, climb past the walls toward the upper districts. Keep the separate Maiten crossing.',
    cue: 'Roof tiers and a high point above the working waterfront.',
    defect: 'Check pier contact, uninterrupted wharf-to-gate access and a dominant tower from both bearings.',
    evidence: 'series/malazan/art/README.md',
  },
  ellesmera: {
    setting: 'Woodland in Du Weldenvarden',
    cue: {
      wood: 'Unbroken forest canopy.',
      glade: 'Tree trunks rise above the glade and its dwellings.',
      loft: 'A vertical ascent with upper platforms held by the trees.',
    },
    defect: {
      wood: 'Check uninterrupted canopy at the pin.',
      glade: 'Check the light opening and support at the boughs.',
      loft: 'Check the stair and support at both ends of elevated paths.',
    },
    evidence: 'references/images/ellesmera.png',
  },
  'minas-tirith': {
    setting: 'Mountain foot above the Pelennor',
    cue: { site: 'Projecting rock and successive walled tiers below the citadel.' },
    defect: {
      site: 'Check a traversable path through the gates and visible support from the reverse bearing.',
    },
    evidence: 'series/middle-earth/SITE-PLANS.md#minas-tirith',
  },
  winterfell: {
    setting: 'Northern stronghold on its road axis',
    cue: { site: 'Nested walls and an uneven roofline enclosing a wooded court.' },
    defect: {
      site: 'Check the depth of the gate passage and the relationship between inner and outer courts.',
    },
    evidence: 'series/asoiaf/SITE-PLANS.md#winterfell',
  },
};

function partitionNote(note) {
  const statements = note?.match(/[^.!?]+(?:[.!?]+|$)/g)?.map((part) => part.trim()) ?? [];
  const inferred = statements.filter((part) => /illustrative|schematic|approximate|unresolved/i.test(part));
  return { documented: statements.filter((part) => !inferred.includes(part)), inferred };
}

function citation(source, book, pack) {
  if (!source) return;
  const title = pack.volumes.find((candidate) => candidate.id === source.volume)?.title ?? book.title;
  return [
    title,
    source.section,
    'Scene ' + source.scene,
    '¶ ' + source.paragraph + (source.end ? '–' + source.end : ''),
  ].join(' · ');
}

function localPaths(id, approach, printed, terrain) {
  if (printed) return printed.plan.roads.map(({ id, points }) => ({ id, geometry: 'centreline', points }));
  const traversable = new Set(['road', 'bridge', 'arch', 'tower-bridge', 'gallery', 'rope', 'pier', 'steps']);
  if (approach?.site)
    return approach.site.paths.flatMap(([kind, points, width, height], index) =>
      traversable.has(kind)
        ? [{ id: 'path-' + (index + 1), kind, geometry: 'centreline', points, width, height }]
        : [],
    );
  const paths = terrain
    .filter((shape) => shape.tone === 'road')
    .map(({ shape }, index) => ({ id: 'road-' + (index + 1), geometry: 'footprint', points: shape }));
  if (id === 'darujhistan')
    for (const [index, points] of Object.values(daruRoads).entries()) {
      paths.push({ id: 'street-' + (index + 1), geometry: 'centreline', points });
    }
  return paths;
}

function releaseRow({ pack, place, panel, layer, approach, printed, book, checkpoint, period, scene }) {
  const form = printed
    ? 'printed-town'
    : (approach?.form ??
      (panel.plan || panel.profile || panel.terrain.some((item) => item.tone === 'building')
        ? (panel.profile ?? 'city-plan')
        : panel.schematicTown
          ? 'schematic-town'
          : panel.terrain.length
            ? 'terrain-sheet'
            : 'regional-terrain'));
  const pilot = pilots[panel.id];
  const malazanFraming = pack.id === 'malazan' ? malazanScene.framing?.[panel.id] : undefined;
  const archNote = approach?.note ?? panel.plan?.note;
  const locationNote = panel.anchor?.evidence ?? place?.note;
  const { documented, inferred } = partitionNote(archNote ?? locationNote);
  const paths = localPaths(panel.id, approach, printed, panel.terrain);
  const geometrySources = unique([
    ...(layer?.terrain.map((shape) => citation(shape.source, book, pack)) ?? []),
    citation(layer?.relief?.source, book, pack),
    citation(layer?.sightline?.source, book, pack),
  ]);
  const source =
    printed?.source ??
    approach?.source ??
    panel.plan?.source ??
    geometrySources[0] ??
    (scene
      ? citation({ ...scene, section: book.sections.find((s) => s.id === scene.section)?.name }, book, pack)
      : undefined) ??
    panel.geography?.source ??
    citation(layer?.source, book, pack) ??
    'Local rendering only · source of the plan is unresolved';
  if (printed)
    documented.push('The city sheet records the wall, riverfront, streets and landmark positions.');
  if (source.includes('Illustrative plan')) inferred.unshift(...documented.splice(0));
  const isArchitecture = Boolean(
    place?.kind === 'city' ||
    approach ||
    printed ||
    panel.plan ||
    panel.terrain.some((item) => item.tone === 'building' || item.tone === 'road'),
  );
  const recognition = typeof pilot?.cue === 'string' ? pilot.cue : pilot?.cue[form];
  const defect = typeof pilot?.defect === 'string' ? pilot.defect : pilot?.defect[form];
  const pathDescription =
    pilot?.approach ??
    (printed
      ? 'Follow the streets on the printed sheet.'
      : paths.length
        ? 'Follow the rendered road or path geometry through the site.'
        : 'Approach from the map pin. The local route geometry is unresolved.');
  return {
    edition: book.id,
    checkpoint,
    form,
    isArchitecture,
    planEdition: panel.plan?.edition ?? (printed ? printed.volume : null),
    period:
      panel.id === 'li-heng'
        ? 'Prequel era · Dancer’s Lament'
        : panel.id === 'kharkanas'
          ? 'Historical inset · Forge of Darkness'
          : (layer?.period ?? period),
    source,
    evidence: {
      checkpoint: pack.checkpointUrl(book.id, checkpoint),
      catalogue: place
        ? pack.id === 'malazan'
          ? 'series/malazan/geography.ts'
          : 'series/' + pack.id + '/review.json'
        : null,
      geometry: geometrySources,
      privateStudy: pilot?.evidence ?? null,
      scene: scene ? { section: scene.section, scene: scene.scene, paragraph: scene.paragraph } : null,
    },
    terrainSetting:
      (pack.id === 'malazan' ? citySites[panel.id] : undefined) ??
      pilot?.setting ??
      panel.profile ??
      place?.kind ??
      'local story terrain',
    terrainDescription: pilot?.setting ?? locationNote ?? null,
    documentedRelationships: unique([
      ...documented,
      ...(archNote ? partitionNote(locationNote).documented : []),
    ]),
    inferredParts: unique([
      ...inferred,
      ...(!archNote && isArchitecture
        ? ['Ground plan, building footprints and roof massing are illustrative.']
        : []),
      ...(panel.anchor?.certainty === 'approximate' ? ['Map registration is approximate.'] : []),
      ...(!documented.length && !inferred.length ? ['No documented local layout is recorded.'] : []),
    ]),
    approachPath: { description: pathDescription, localPaths: paths },
    silhouette:
      recognition ?? (isArchitecture && documented[0] ? documented[0] : 'Site-specific silhouette pending.'),
    remainingDefects: [
      defect ??
        (isArchitecture
          ? 'Node positions, supports and visible form need a matched browser review.'
          : 'A local architecture study is pending evidence of a built site.'),
    ],
    camera: {
      sheetSize: [120, 90],
      mapBounds: pack.bounds,
      registeredAt: panel.anchor?.at ?? null,
      anchor: approach?.anchor ?? printed?.plan.anchor ?? malazanFraming?.anchor ?? null,
      focus: approach?.focus ?? malazanFraming?.focus ?? null,
      fit: approach?.fit ?? malazanFraming?.fit ?? null,
      scale: malazanFraming?.scale ?? null,
    },
  };
}

function stateKey(panel, layer, approach, printed, onSiteScene) {
  // A scene setting alone does not add architecture. Retain the explicit Darujhistan study pose as well.
  return createHash('sha256')
    .update(
      JSON.stringify([
        panel.geography?.source,
        panel.anchor,
        panel.plan,
        panel.profile,
        panel.schematicTown,
        layer?.terrain,
        layer?.relief,
        layer?.sightline,
        approach,
        printed,
        onSiteScene,
      ]),
    )
    .digest('hex');
}

async function worldInventory(pack, catalogue, period) {
  const sheets = await readJson('public/' + pack.landscapeUrl);
  const reviewed = new Map(catalogue.map((place) => [place.id, place]));
  const places = {};
  for (const book of pack.volumes) {
    const active = new Map();
    for (const { id: checkpoint } of checkpointsFor(book)) {
      const file = pack.checkpointUrl(book.id, checkpoint);
      const snapshot = await readJson('public/' + file);
      const { reading } = snapshot;
      if (reading.checkpoint !== checkpoint || reading.volume !== book.id) {
        throw new Error('Invalid published checkpoint: ' + file);
      }
      const layers = new Map(snapshot.panels.map((layer) => [layer.id, layer]));
      const additions = new Map((reading.approaches ?? []).map((approach) => [approach.place, approach]));
      const printedTowns = new Map((reading.towns ?? []).map((town) => [town.city, town]));
      const panels = composeMap([...pack.geography, ...(reading.locations ?? [])], sheets, snapshot).panels;
      const ready = pack.id === 'malazan' ? preparePlans(panels, book.id, checkpoint) : panels;
      const visible = new Set();
      for (const panel of ready) {
        const id = panel.id;
        const place = reviewed.get(id) ?? panel.geography;
        const layer = layers.get(id);
        const approach = additions.get(id);
        const printed = printedTowns.get(id);
        const scene =
          pack.id === 'malazan' && id === 'darujhistan' && book.id === 'gardens-of-the-moon'
            ? reading.scenes.find((s) => s.place === id && s.section === 'chapter-5')
            : undefined;
        visible.add(id);

        const signature = stateKey(panel, layer, approach, printed?.plan, scene);
        if (active.get(id) === signature) continue;
        active.set(id, signature);
        const site = (places[id] ??= {
          name: panel.name,
          kind: place?.kind ?? 'inset',
          inCatalogue: reviewed.has(id),
          editions: {},
          referenceIds: [],
        });
        const edition = (site.editions[book.id] ??= { title: book.title, releases: {}, unavailableFrom: [] });
        edition.releases[checkpoint] = releaseRow({
          pack,
          place,
          panel,
          layer,
          approach,
          printed,
          book,
          checkpoint,
          period,
          scene,
        });
      }
      for (const id of active.keys()) {
        if (visible.has(id)) continue;
        active.delete(id);
        places[id].editions[book.id].unavailableFrom.push(checkpoint);
      }
    }
  }
  for (const id of reviewed.keys()) {
    if (!places[id]) throw new Error('No published location for ' + pack.id + '/' + id);
  }
  return { places, referenceOnly: [] };
}

async function attachReferences(worlds) {
  const path = 'research/inventory.json';
  try {
    await access(new URL(path, root));
  } catch (error) {
    if (error.code === 'ENOENT') return 'unavailable';
    throw error;
  }
  const { records } = await readJson(path);
  const studies = new Set(['art', 'map', 'model', 'study']);
  const names = Object.fromEntries(
    Object.entries(worlds).map(([id, { places }]) => [
      id,
      new Map(Object.entries(places).map(([placeId, place]) => [nameKey(place.name), placeId])),
    ]),
  );
  for (const { series, id, place, title, kind, source, era, realm, status, rights } of records) {
    if (!worlds[series] || !place || !studies.has(kind)) continue;
    const match = names[series].get(nameKey(place));
    if (match) {
      worlds[series].places[match].referenceIds.push(id);
      continue;
    }
    worlds[series].referenceOnly.push({
      id,
      place,
      title,
      kind,
      source: source || 'Unresolved source',
      era,
      realm,
      status,
      rights,
      match: 'no exact atlas place name',
    });
  }
  return path;
}

export async function releases({ includeReferences = false } = {}) {
  const worlds = { malazan: await worldInventory(malazan, malazan.geography, 'Malazan world') };
  const library = await readJson('series/library.json');
  for (const { id } of library) {
    const review = await readJson('series/' + id + '/review.json');
    const { source } = await readJson('public/worlds/' + id + '.json');
    worlds[id] = await worldInventory(defineSeries(source), review.places, review.era);
  }

  const referenceInventory = includeReferences ? await attachReferences(worlds) : 'disabled';
  return { schemaVersion: 1, referenceInventory, worlds };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const output = process.argv[2];
  if (!output) throw new Error('Usage: node scripts/inventory/releases.mjs .review/<run>/sites.json');
  const target = resolve(output);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, JSON.stringify(await releases({ includeReferences: true }), null, 2) + '\n', {
    flag: 'wx',
  });
  console.log(target);
}
