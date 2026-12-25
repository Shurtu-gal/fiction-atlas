import { checkpointsFor, clearPlaces, makeReading, type Mention } from '../engine/reading/reading.ts';
import { fileFor, isReading, isSnapshot } from '../series/malazan/checkpoints.ts';
import { published, write } from '../importer/files.ts';
import { capustanNames } from '../series/malazan/capustan-plan.ts';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { library } from '../series/malazan/library.ts';
import { platesByBook } from '../series/malazan/plate-index.ts';
import { sceneSettings } from '../series/malazan/scene-settings.ts';
import { cityNames, cityIndex } from '../series/malazan/labels-city.ts';
import { letherasNames } from '../series/malazan/labels-letheras.ts';
import { eastNames, eastIndex } from '../series/malazan/labels-east.ts';
import { northNames, northIndex } from '../series/malazan/labels-north.ts';
import { westNames, westIndex } from '../series/malazan/labels-west.ts';
import { geography } from '../series/malazan/geography.ts';
import { chartKey } from '../engine/reading/chart-names.ts';
import { composeMap } from '../engine/reading/geographic-atlas.ts';
import { discoveryAreas, mergeDiscovery, type DiscoveryArea } from '../engine/reading/map-discovery.ts';
import { book } from '../series/malazan/book.ts';
import { data } from '../series/malazan/facts.ts';
import { compileStory, type StoryRows } from '../series/malazan/compile-story.ts';
import { landmarkObservations } from '../series/malazan/scene/landmark-observations.ts';
import { physicalSheets, storyLayers } from '../series/malazan/physical-sheets.ts';
import { buildSnapshot } from '../engine/reading/snapshots.ts';
import { isReliefGrid, isTerrainMesh } from '../engine/terrain/relief-grid.ts';

const checkpoints: readonly string[] = book.checkpoints.map((chapter) => chapter.id);
const bySection: readonly string[] = book.checkpoints.map((chapter) => chapter.completed);
const terrainClaims = data.panels.flatMap((panel) =>
  panel.terrain.map((terrain) => ({
    after: terrain.after ?? panel.after,
    source: terrain.source ?? panel.source,
  })),
);
const sightlines = data.panels.flatMap((panel) => (panel.sightline ? [panel.sightline] : []));
const reliefClaims = data.panels.flatMap((panel) => (panel.relief ? [panel.relief] : []));
if (
  reliefClaims.some(
    ({ field, details }) => !isReliefGrid(field) || (details && !details.every(isTerrainMesh)),
  )
) {
  throw new Error('Invalid authored terrain or detail mesh');
}
for (const item of [...data.facts, ...data.panels, ...terrainClaims, ...sightlines, ...reliefClaims]) {
  const earliest = bySection.indexOf(item.source.section);
  if (
    earliest < 1 ||
    checkpoints.indexOf(item.after) < earliest ||
    item.source.scene < 1 ||
    item.source.paragraph < 1
  ) {
    throw new Error(
      'Invalid source or reveal checkpoint in the Malazan data at ' +
        item.after +
        ', paragraph ' +
        item.source.paragraph,
    );
  }
}

const publicRoot = new URL('../public/', import.meta.url);
const allNames = [
  ...cityNames,
  ...capustanNames,
  ...letherasNames,
  ...eastNames,
  ...northNames,
  ...westNames,
].map((f) => (f.id === 'maiten-river' && !f.city ? { ...f, id: 'maiten-watershed' } : f));
const transcribed = { ...cityIndex, ...eastIndex, ...northIndex, ...westIndex };
const plateAliases: Record<string, string> = {
  'Meningalle Ocean': 'seekers-deep',
  'Cawn Sea': 'bay-of-nap',
  'Estobanse Province': 'estobanse',
};
const used = new Set(geography.map((p) => p.id));
for (const f of allNames) {
  if (
    used.has(f.id) ||
    !f.sheets.length ||
    f.sheets.some((ref) => {
      const [v, n] = ref.split('.').map(Number);
      return !platesByBook[v - 1]?.[n - 1];
    })
  )
    throw new Error('Invalid or repeated sheet label ' + f.id);
  used.add(f.id);
}
const byBook: Record<string, Mention[]> = JSON.parse(
  await readFile(new URL('../series/malazan/research/mentions.json', import.meta.url), 'utf8'),
);
await writeFile(new URL('../public/landscapes.json', import.meta.url), JSON.stringify(physicalSheets(data)));
let priorDiscovery: DiscoveryArea[] = [];
for (const [index, volume] of library.entries()) {
  const storyPath = '../series/malazan/story/' + String(index + 1).padStart(2, '0') + '.json';
  const storyRows: StoryRows = JSON.parse(await readFile(new URL(storyPath, import.meta.url), 'utf8'));
  const story = compileStory(volume, storyRows, index === 0 ? data : undefined);
  const scenes = [...(sceneSettings[volume.id] ?? []), ...story.scenes];
  // Keep the research inventory and links to other novels outside the client.
  // Political regions belong to the editions that print them. Their labels
  // do not imply that a dynasty, army, camp or traveller occupies the area.
  const territorial = new Set(['kryn', 'd-rhasilhani', 'akryn', 'bolkando']);
  const names = allNames
    .filter((f) => !territorial.has(f.id) || f.sheets.some((s) => s.startsWith(index + 1 + '.')))
    .map(({ sheets, ...label }) => ({
      ...label,
      maps: sheets
        .map((ref) => ref.split('.').map(Number))
        .filter(([v]) => v === index + 1)
        .map(([, n]) => n),
    }));
  const printed = platesByBook[index].flatMap((plate, n) => {
    const sheet = index + 1 + '.' + (n + 1);
    if (!transcribed[sheet]) throw new Error('Missing printed inventory ' + sheet);
    // Identical names on two sheets can refer to entirely different terrain.
    const local = new Set(
      [
        ...geography.filter((g) => plate.places.includes(g.id)),
        ...allNames.filter((f) => f.sheets.includes(sheet)),
      ].map((f) => chartKey(f.name)),
    );
    return [...new Set(transcribed[sheet])]
      .filter((name) => !local.has(chartKey(name)))
      .map((name) => {
        const place = plateAliases[name];
        if (place && !plate.places.includes(place)) throw new Error('Alias outside sheet ' + sheet);
        return { name, map: n + 1, ...(place ? { place } : {}) };
      });
  });
  const records = byBook[volume.id];
  if (!records || records.some((row) => !volume.sections.some((section) => section.id === row.section))) {
    throw new Error('Check edition index for ' + volume.id);
  }
  await mkdir(new URL('.', new URL(fileFor(volume, 'start'), publicRoot)), { recursive: true });
  const positions = checkpointsFor(volume);
  const discoveries = await Promise.all(
    positions.map(async ({ id }) => {
      const reading = makeReading(volume, id, platesByBook[index], records, scenes, priorDiscovery);
      reading.coverage = story.coverage;
      reading.names = names;
      reading.index = printed;
      const snapshot = buildSnapshot(story.data, id);
      const landmarks = landmarkObservations(volume.id, snapshot);
      const layer = storyLayers(landmarks.length ? { ...snapshot, landmarks } : snapshot);
      if (!isSnapshot(layer, id, positions, volume.id))
        throw new Error('Unreadable story for ' + volume.id + '/' + id);
      if (!isReading(reading, volume, id, layer.panels))
        throw new Error('Invalid reading data for ' + volume.id + '/' + id);
      if (!reading.scenes.every((scene) => layer.panels.some((p) => p.id === scene.place)))
        throw new Error('Scene has no matching map');
      await writeFile(
        new URL(fileFor(volume, id), publicRoot),
        JSON.stringify({ ...layer, checkpoint: id, reading }),
      );
      if (id === volume.sections.at(-1)?.id)
        return discoveryAreas(composeMap(geography, {}, layer).panels, clearPlaces(reading), reading.names);
    }),
  );
  priorDiscovery = mergeDiscovery([...priorDiscovery, ...(discoveries.at(-1) ?? [])]);
}

for (const [name, data] of published()) write('public/' + name, data);
