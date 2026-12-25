// Read the existing reader build. JSON goes to stdout; no captures or archives are changed.
import { existsSync, readFileSync } from 'node:fs';
import { writeGuide } from './write-guide.mjs';
import { releases as inventoryReleases } from './releases.mjs';
import { checkpointsFor } from '../../engine/reading/reading.ts';
import { chartRecipe } from '../../series/chart-recipe.ts';
import { profile as malazanScene } from '../../series/malazan/scene/profile.ts';
import { malazan } from '../../series/malazan/series.ts';

const root = new URL('../../', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const optional = (path) => (existsSync(new URL(path, root)) ? read(path) : undefined);
const count = (rows, key) => Object.groupBy(rows, key);
const normalize = (name) =>
  name
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase();

const sourceFiles = {
  inheritance: {
    carvahall: 'carvahall',
    teirm: 'teirm',
    'uru-baen': 'uru-baen',
  },
  'middle-earth': {
    bree: 'bree',
    edoras: 'edoras',
    'minas-tirith': 'minas-tirith',
    rivendell: 'rivendell',
  },
  asoiaf: {
    braavos: 'braavos',
    'castle-black': 'night-watch',
    winterfell: 'winterfell',
    'the-eyrie': 'river-keeps',
    'the-twins': 'river-keeps',
    riverrun: 'river-keeps',
    pyke: 'river-keeps',
    highgarden: 'garden-courts',
    'kings-landing': 'court-cities',
    sunspear: 'court-cities',
    'storms-end': 'sea-forts',
    'casterly-rock': 'sea-forts',
    dragonstone: 'sea-forts',
  },
};

const formBuilders = {
  'printed-town': 'printed-town',
  wood: 'woodland-site',
  glade: 'woodland-site',
  loft: 'woodland-site',
  'hill-village': 'hill-village',
  citadel: 'terraced-port',
  terraces: 'terraced-port',
  site: 'built-site',
};

const malazanDetail = {
  darujhistan: 'daru-art',
  letheras: 'letheras-art',
  'li-heng': 'li-heng-art',
  kharkanas: 'kharkanas-art',
  coral: 'coral-art',
  aren: 'gate-towns',
  saltoan: 'gate-towns',
  hissar: 'seven-ports',
  ehrlitan: 'seven-ports',
};
const planFile = (id) => 'series/malazan/scene/' + id + '.ts';
const renderer = (id) => 'engine/terrain/' + id + '.ts';

function implementation(world, id, release, recipe, permanentPlace) {
  const { form } = release;
  if (world === 'malazan') {
    if (malazanScene.cityPlans.has(id)) {
      return {
        status: 'site-specific interpretation',
        files: [
          ...new Set([
            planFile('city-plans'),
            planFile(malazanDetail[id] ?? 'city-art'),
            planFile('terrain-scene'),
          ]),
        ],
      };
    }
    return release.isArchitecture
      ? {
          status: 'shared settlement or authored terrain footprints',
          files: [planFile('city-art'), planFile('terrain-scene')],
        }
      : { status: 'terrain or relief inset', files: [planFile('terrain-scene')] };
  }
  const authored =
    form === 'site'
      ? recipe.architecture?.[id]
      : formBuilders[form] || form === 'meadow' || !permanentPlace
        ? undefined
        : recipe.standing?.[id];
  if (authored) {
    return {
      status: form === 'site' ? 'site-specific chapter model' : 'standing site-specific illustration',
      files: [renderer('built-site'), 'series/' + world + '/' + sourceFiles[world][id] + '.ts'],
      finishes: authored.finishes ?? {},
    };
  }
  if (id === 'the-wall' && recipe.strokes?.some((stroke) => stroke.kind === 'rampart')) {
    return { status: 'standing terrain structure', files: [renderer('chart'), 'assets/shaders/rampart.ts'] };
  }
  if (formBuilders[form]) {
    const status =
      {
        'printed-town': 'printed town plan with illustrative buildings',
        wood: 'standing landscape',
        site: 'authored chapter plan with shared geometry',
      }[form] ?? 'shared builder with site-specific chapter release';
    return { status, files: [renderer(formBuilders[form])] };
  }
  if (
    form === 'schematic-town' &&
    recipe.roof &&
    !(permanentPlace?.mark === 'site' && permanentPlace.approximate)
  ) {
    return { status: 'shared settlement or symbolic architecture', files: [renderer('settlement')] };
  }
  return { status: 'terrain or map marker', files: [renderer('chart')] };
}

function observations() {
  const observed = {};
  for (const book of malazan.volumes) {
    for (const { id } of checkpointsFor(book)) {
      const checkpointFile = 'public/' + malazan.checkpointUrl(book.id, id);
      for (const { model, at, source } of read(checkpointFile).landmarks ?? []) {
        (observed[model] ??= []).push({ edition: book.id, checkpoint: id, at, source, checkpointFile });
      }
    }
  }
  return observed;
}

function referenceCatalogue() {
  const inventory = optional('research/inventory.json');
  const frames = optional('.review/p3-courts-after/frames.json');
  const records = inventory?.records ?? [];
  return {
    records,
    byId: new Map(records.map((record) => [record.id, record])),
    studies: count(frames ?? [], (frame) => frame.world + '/' + frame.place),
    inventoryAvailable: Boolean(inventory),
    framesAvailable: Boolean(frames),
  };
}

const evidenceKinds = new Set(['art', 'map', 'model', 'study', 'place']);
function placeReferences(archive, world, name, knownIds = []) {
  const key = normalize(name);
  const direct = archive.records.filter(
    (record) =>
      record.series === world &&
      evidenceKinds.has(record.kind) &&
      ((Boolean(record.place) && normalize(record.place) === key) || knownIds.includes(record.id)),
  );
  const context = new Set(
    direct.flatMap((record) => [
      ...(record.links ?? []),
      ...(record.studies ?? []),
      ...(record.regional ?? []),
      ...(record.visuals ?? []),
    ]),
  );
  return [
    ...direct.map((record) => [record, 'place name']),
    ...[...context]
      .map((id) => archive.byId.get(id))
      .filter((record) => record && record.series === world && !direct.includes(record))
      .map((record) => [record, 'linked context']),
  ].map(([{ id, title, kind, source, status, rights, image, era, realm }, match]) => ({
    id,
    title,
    kind,
    source,
    status,
    rights,
    era,
    realm,
    match,
    imagePath: image ? 'research/' + image : undefined,
    savedImage: image ? existsSync(new URL('research/' + image, root)) : false,
  }));
}

function captureReferences(archive, world, place, mobile = false) {
  const captures = (archive.studies[world + '/' + place] ?? []).filter(
    (frame) => frame.name.startsWith('moon-') === mobile,
  );
  const groups = count(captures, (frame) => frame.book + '/' + frame.section);
  return Object.entries(groups).map(([release, frames]) => ({
    release,
    manifest: '.review/p3-courts-after/frames.json',
    frameCount: frames.length,
    example:
      '.review/p3-courts-after/' +
      (
        frames.find((frame) => frame.layer === 'lit' && frame.angle === 'approach' && frame.width === 1280) ??
        frames[0]
      ).name +
      '.png',
  }));
}

// These supplied studies arrived separately from the research catalogue.
// Link only local evidence and keep it outside the reader's source records.
const studies = {
  'asoiaf/castle-black': [
    'wall/wall.png',
    'wall/portrait.png',
    'wall/tower.png',
    'wall/north.png',
    'wall-castle-black-comparison.jpg',
  ],
  'asoiaf/the-wall': ['wall/wall.png', 'wall/north.png'],
  'inheritance/ellesmera': ['ellesmera.png'],
  'inheritance/uru-baen': ['urubaen.png'],
  'inheritance/kirtan': ['kirtan-forest.png'],
  'malazan/darujhistan': ['darujhistan.webp', 'darujhistan-styles.png'],
  'malazan/moons-spawn': ['moons-spawn.png'],
};

function suppliedImages(world, id) {
  return (studies[world + '/' + id] ?? [])
    .map((name) => {
      const path = 'references/images/' + name;
      if (existsSync(new URL(path, root))) return path;
      if (name.startsWith('wall/')) return '.review/black/art/' + name.slice(5);
      return path;
    })
    .filter((path) => existsSync(new URL(path, root)));
}

const flags = process.argv.slice(2);
const guide = flags[0] === '--guide' ? (flags.splice(0, 2)[1] ?? '') : undefined;
if (guide !== undefined && !/^[a-z0-9-]+$/.test(guide)) throw Error('Provide a fresh guide name');
const privateEvidence = flags.includes('--private');
const selectors = flags.filter((flag) => flag !== '--private');
if (selectors.length > 1 || selectors.some((selector) => !/^[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(selector))) {
  throw new Error('Usage: node scripts/inventory/landmarks.mjs [--private] [world[/place]]');
}
const [worldFilter, placeFilter] = selectors[0]?.split('/') ?? [];

const inventory = await inventoryReleases({ includeReferences: privateEvidence });
const archive = privateEvidence ? referenceCatalogue() : undefined;
const worlds = {};
for (const [world, data] of Object.entries(inventory.worlds)) {
  if (worldFilter && worldFilter !== world) continue;
  const chart = world === 'malazan' ? undefined : read('public/worlds/' + world + '.json');
  const recipe = chart && chartRecipe(chart);
  const geography = new Map((chart?.source.geography ?? malazan.geography).map((place) => [place.id, place]));
  const printed = world === 'asoiaf' ? read('series/asoiaf/review.json').towns : [];
  const places = {};
  const mobile = {};

  for (const [id, { referenceIds, ...place }] of Object.entries(data.places)) {
    if (placeFilter && id !== placeFilter) continue;
    const permanentPlace = geography.get(id);
    for (const edition of Object.values(place.editions)) {
      for (const release of Object.values(edition.releases)) {
        release.implementation = implementation(world, id, release, recipe, permanentPlace);
      }
    }
    const subSites = printed.find((town) => town.city === id)?.plan.sites;
    places[id] = {
      ...place,
      geography: permanentPlace ?? null,
      ...(subSites && { printedSubSites: subSites }),
      ...(archive && {
        suppliedImages: suppliedImages(world, id),
        references: placeReferences(archive, world, place.name, referenceIds),
        historicalCaptures: captureReferences(archive, world, id),
      }),
    };
  }

  if (world === 'malazan' && (!placeFilter || placeFilter === 'moons-spawn')) {
    for (const [id, sightings] of Object.entries(observations())) {
      const name = id === 'moons-spawn' ? 'Moon’s Spawn' : id;
      mobile[id] = {
        name,
        status: 'site-specific mobile mesh',
        implementation: [planFile('profile'), planFile('landmark-observations'), planFile(id)],
        visibility: 'At witnessed checkpoints only; positions are approximate. Never interpolate a route.',
        sightings,
        ...(archive && {
          suppliedImages: suppliedImages(world, id),
          references: placeReferences(archive, world, name),
          historicalCaptures: ['pale', 'darujhistan', 'coral'].flatMap((place) =>
            captureReferences(archive, world, place, true),
          ),
        }),
      };
    }
  }

  if (placeFilter && !places[placeFilter] && !mobile[placeFilter]) {
    throw new Error('Unknown landmark: ' + world + '/' + placeFilter);
  }

  worlds[world] = {
    placeCount: Object.keys(places).length,
    catalogueCityCount: Object.values(places).filter((place) => place.kind === 'city' && place.inCatalogue)
      .length,
    places,
    mobile,
    ...(archive &&
      !placeFilter && {
        researchOnly: data.referenceOnly.map((record) => ({
          ...record,
          imagePath: archive.byId.get(record.id)?.image
            ? 'research/' + archive.byId.get(record.id).image
            : undefined,
        })),
      }),
  };
}

if (!Object.keys(worlds).length) throw new Error('Unknown world: ' + worldFilter);
const result = {
  schemaVersion: 1,
  privateEvidenceRequested: privateEvidence,
  ...(archive && {
    archiveAvailable: archive.inventoryAvailable,
    courtCaptureManifestAvailable: archive.framesAvailable,
  }),
  worlds,
};

if (guide) writeGuide(guide, result);
else console.log(JSON.stringify(result, null, 2));
