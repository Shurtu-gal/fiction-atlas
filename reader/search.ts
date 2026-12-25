import type { AtlasEntry, MapSnapshot } from '../engine/series/atlas-types.ts';
import { nameKind } from '../engine/reading/chart-names.ts';
import type { Reading } from '../engine/reading/reading.ts';

export const kindLabels = { place: 'Place', character: 'Character', army: 'Army', route: 'Route' };

export function searchable(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[’']/g, '')
    .replace(/[-‐‑–.()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\bm(?:t|tn)s\b/g, 'mountains')
    .replace(/\brd\b/g, 'road')
    .replace(/^l blued$/, 'lake blued')
    .replace(
      /^([nsew]) (caravan road|inside tower|stick in hole)$/,
      (_, direction: string, site: string) =>
        (({ n: 'north', s: 'south', w: 'west', e: 'east' })[direction] ?? direction) + ' ' + site,
    );
}

export function sightingStatus(entry: AtlasEntry) {
  if (entry.kind === 'place' && entry.references.every((r) => r.mention)) return 'Mention only';
  if (entry.kind === 'place' && entry.references.every((r) => r.mention || r.certainty === 'reported'))
    return 'Report only';
  if (entry.kind !== 'character' && entry.kind !== 'army') return '';
  const latest = entry.references.find((r) => r.sighting === 'last');
  if (!latest)
    return entry.references.some((r) => r.sighting === 'reported') ? 'Report only' : 'Mention only';
  const scope =
    latest.scope === 'members'
      ? 'Members last seen'
      : latest.scope === 'remnants'
        ? 'Remnants last seen'
        : 'Last seen';
  return scope + ' · ' + (latest.place ?? 'Location unresolved');
}

export function drawnCourse(entry: AtlasEntry) {
  return Boolean(entry.route?.points?.length || entry.route?.regional);
}

// A name or affiliation can disappear on rewind. Index only the released
// snapshot, and never reuse a lookup table across checkpoints or worlds.
function buildIndex(current: MapSnapshot) {
  const titles = new Map(current.panels.map((panel) => [panel.id, panel.name]));
  const namedAreas = new Set(current.names?.map((feature) => feature.id));
  return {
    entries: current.entries.map((entry) => {
      const panel = entry.plot?.panel ?? entry.route?.panel ?? entry.area ?? '';
      const key = searchable(
        [
          entry.name,
          ...entry.aliases,
          entry.control?.holder,
          entry.affiliation,
          entry.lastSeen?.place,
          kindLabels[entry.kind],
          titles.get(panel),
        ].join(' '),
      );
      return { entry, key, name: searchable(entry.name), aliases: entry.aliases.map(searchable) };
    }),
    areas: current.panels.filter((panel) => !namedAreas.has(panel.id)),
    features: (current.names ?? []).map((feature) => ({
      feature,
      key: searchable(
        [feature.name, ...(feature.aliases ?? []), nameKind[feature.kind], feature.region].join(' '),
      ),
    })),
  };
}

export function createSearchIndex() {
  const indexes = new WeakMap<MapSnapshot, ReturnType<typeof buildIndex>>();
  return (
    snapshot: MapSnapshot,
    reading: Reading | undefined,
    input: string,
    checkpoint: string,
    region?: string,
  ) => {
    let index = indexes.get(snapshot);
    if (!index) {
      index = buildIndex(snapshot);
      indexes.set(snapshot, index);
    }
    const query = searchable(input).replace(/^r (.+)$/, '$1 river');
    // Preserve source order on ties. Rank each candidate once instead of
    // normalizing the same strings inside every sort comparison.
    const matches = index.entries.filter(({ entry, key }) =>
      query === 'mapped routes' ? drawnCourse(entry) : key.includes(query),
    );
    const entries = matches
      .map(({ entry, name, aliases }) => {
        const exact = query && (name === query || aliases.includes(query));
        const local =
          region && (entry.plot?.panel === region || entry.route?.panel === region || entry.area === region);
        const rank = exact
          ? 3
          : query && name.startsWith(query)
            ? 2
            : local
              ? 1.5
              : Number(entry.references.some((r) => r.after === checkpoint));
        return { entry, rank };
      })
      .sort((a, b) => b.rank - a.rank)
      .map(({ entry }) => entry);
    const areas = index.areas.filter((panel) => searchable(panel.name).includes(query));
    const names = index.features.filter(({ key }) => key.includes(query)).map(({ feature }) => feature);
    const print = reading?.index.filter((f) => searchable(f.name).includes(query)) ?? [];
    const heard = reading?.heard?.filter((h) => searchable(h.name).includes(query)) ?? [];
    return {
      query,
      entries,
      areas,
      names,
      print,
      heard,
      total: entries.length + areas.length + names.length + print.length + heard.length,
    };
  };
}
