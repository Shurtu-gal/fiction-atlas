import { settlementMarks, type Geography } from '../series/atlas-types.ts';
import { validApproach, type Approach } from '../series/approach.ts';
import type { AtlasBook, BookPlate } from '../series/manifest.ts';
import type { SeriesPack } from '../series/pack.ts';
import { nameKind, type MapName, type PrintedName } from './chart-names.ts';
import { isDiscoveryArea, type DiscoveryArea } from './map-discovery.ts';

export interface Mention {
  place: string;
  section: string;
  paragraph: number;
}
export interface SceneSetting extends Mention {
  scene: number;
}
export interface Coverage {
  reviewed: string[];
  partial: string[];
}
interface Release {
  volume: string;
  section: string;
}
export interface Reading {
  locations?: (Geography & Release & { witnessed?: true })[];
  heard?: (Release & { name: string; scene: number; paragraph: number; end?: number })[];
  volume: string;
  checkpoint: string;
  plates: readonly BookPlate[];
  mentions: Mention[];
  scenes: SceneSetting[];
  priorDiscovery: readonly DiscoveryArea[];
  coverage: Coverage;
  approaches?: Approach[];
  towns?: {
    city: string;
    volume: string;
    source: string;
    map?: number;
    plan: import('../terrain/printed-town.ts').PrintedTown;
  }[];
  viewpoints?: Readonly<Record<string, string>>;
  names: MapName[];
  index: PrintedName[];
}

export function checkpointsFor(volume: AtlasBook) {
  return [
    { id: 'start', completed: 'Not started' },
    ...volume.sections.map(({ id, name }) => ({ id, completed: name })),
  ];
}

function finished(volume: AtlasBook, id: string) {
  const index = checkpointsFor(volume).findIndex((c) => c.id === id);
  if (index < 0) throw new Error('Unknown reading position');
  return new Set(volume.sections.slice(0, index).map((s) => s.id));
}

export function makeReading(
  volume: AtlasBook,
  id: string,
  plates: readonly BookPlate[],
  mentions: Mention[],
  scenes: readonly SceneSetting[] = [],
  priorDiscovery: readonly DiscoveryArea[] = [],
): Reading {
  const allowed = finished(volume, id);
  return {
    volume: volume.id,
    checkpoint: id,
    plates,
    names: [],
    index: [],
    coverage: { reviewed: [], partial: [] },
    mentions: mentions.filter((m) => allowed.has(m.section)),
    scenes: scenes.filter((s) => allowed.has(s.section)),
    priorDiscovery,
  };
}

export function clearPlaces(reading: Reading) {
  // Neither a name in the index nor the existence of a story card is a visit.
  return new Set([
    ...reading.plates.flatMap((p) => p.places),
    ...reading.scenes.map((s) => s.place),
    ...(reading.locations ?? []).filter((l) => l.witnessed).map((l) => l.id),
    // A surveyed approach has its own on-site passage, sometimes earlier
    // than the first printed city plate. Reveal only this visited place.
    ...(reading.approaches ?? []).filter((a) => a.form === 'site' && a.section).map((a) => a.place),
  ]);
}

export function validateReading(
  pack: SeriesPack,
  value: unknown,
  volume: AtlasBook,
  id: string,
  panels: readonly import('../series/atlas-types.ts').Panel[] = [],
): value is Reading {
  const places = new Set(pack.geography.map((p) => p.id));
  const r = value as Partial<Reading> | null;
  if (
    !r ||
    r.volume !== volume.id ||
    r.checkpoint !== id ||
    !Array.isArray(r.plates) ||
    !Array.isArray(r.mentions) ||
    !Array.isArray(r.scenes) ||
    !checkpointsFor(volume).some((c) => c.id === id)
  )
    return false;
  if (
    !Array.isArray(r.priorDiscovery) ||
    !r.priorDiscovery.every(isDiscoveryArea) ||
    (volume.id === pack.volumes[0].id && r.priorDiscovery.length > 0)
  )
    return false;
  const visible = finished(volume, id);
  // Never merge a later map or a name-only account into an earlier snapshot.
  const safe = (ref: Release) => {
    const book = pack.volumes.find((b) => b.id === ref?.volume);
    return (
      !!book &&
      (ref.section === 'start' || book.sections.some((s) => s.id === ref.section)) &&
      (book.id === volume.id
        ? ref.section === 'start' || visible.has(ref.section)
        : pack.volumes.indexOf(book) < pack.volumes.findIndex((v) => v.id === volume.id))
    );
  };
  if (r.locations !== undefined) {
    if (pack.legacy || !Array.isArray(r.locations)) return false;
    const [x, y, e, s] = pack.bounds;
    for (const p of r.locations) {
      if (
        !safe(p) ||
        (p.witnessed !== undefined && (p.witnessed !== true || p.section === 'start')) ||
        typeof p.id !== 'string' ||
        !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id) ||
        places.has(p.id) ||
        ![p.name, p.source, p.note].every((t) => typeof t === 'string' && t.trim()) ||
        !['city', 'continent', 'region', 'island', 'lake', 'sea', 'channel'].includes(p.kind) ||
        typeof p.approximate !== 'boolean' ||
        (p.prominent !== undefined && typeof p.prominent !== 'boolean') ||
        !Array.isArray(p.at) ||
        p.at.length !== 2 ||
        !p.at.every(Number.isFinite) ||
        p.at[0] < x ||
        p.at[0] > e ||
        p.at[1] < y ||
        p.at[1] > s ||
        (p.mark !== undefined && (p.kind !== 'city' || !settlementMarks.includes(p.mark))) ||
        (p.radius !== undefined && (!Number.isFinite(p.radius) || p.radius <= 0))
      )
        return false;
      places.add(p.id);
    }
  }
  if (
    r.heard !== undefined &&
    (pack.legacy ||
      !Array.isArray(r.heard) ||
      !r.heard.every(
        (h) =>
          safe(h) &&
          h.section !== 'start' &&
          typeof h.name === 'string' &&
          h.name.trim() &&
          Number.isSafeInteger(h.scene) &&
          h.scene > 0 &&
          Number.isSafeInteger(h.paragraph) &&
          h.paragraph > 0 &&
          (h.end === undefined || (Number.isSafeInteger(h.end) && h.end >= h.paragraph)) &&
          Object.keys(h).every((k) => ['volume', 'section', 'name', 'scene', 'paragraph', 'end'].includes(k)),
      ))
  )
    return false;
  if (
    r.viewpoints !== undefined &&
    (!r.viewpoints ||
      typeof r.viewpoints !== 'object' ||
      Array.isArray(r.viewpoints) ||
      Object.entries(r.viewpoints).some(
        ([section, label]) => !visible.has(section) || typeof label !== 'string' || !label.trim(),
      ))
  )
    return false;
  if (!r.coverage || !Array.isArray(r.coverage.reviewed) || !Array.isArray(r.coverage.partial)) return false;
  const sections = [...r.coverage.reviewed, ...r.coverage.partial];
  if (
    sections.length !== new Set(sections).size ||
    sections.some((s) => !volume.sections.some((c) => c.id === s))
  )
    return false;
  const hasMap = (n: number) => Number.isInteger(n) && n >= 1 && n <= r.plates!.length;
  if (r.approaches !== undefined) {
    if (
      pack.legacy ||
      !Array.isArray(r.approaches) ||
      new Set(r.approaches.map((a) => a?.place)).size !== r.approaches.length
    )
      return false;
    const earlier = pack.volumes.slice(
      0,
      pack.volumes.findIndex((b) => b.id === volume.id),
    );
    for (const a of r.approaches) {
      if (!validApproach(a) || !places.has(a.place)) return false;
      if (
        a.volume !== undefined &&
        !(a.volume === volume.id
          ? visible.has(a.section!)
          : earlier.some((b) => b.id === a.volume && b.sections.some((s) => s.id === a.section)))
      )
        return false;
    }
  }
  if (r.towns !== undefined) {
    if (
      pack.legacy ||
      !Array.isArray(r.towns) ||
      new Set(r.towns.map((t) => t?.city)).size !== r.towns.length
    )
      return false;
    const local = (p: unknown) =>
      Array.isArray(p) &&
      p.length === 2 &&
      p.every(Number.isFinite) &&
      p[0] >= 0 &&
      p[0] <= 120 &&
      p[1] >= 0 &&
      p[1] <= 90;
    const path = (p: unknown, n: number) => Array.isArray(p) && p.length >= n && p.every(local);
    for (const sheet of r.towns) {
      if (!sheet || !places.has(sheet.city) || typeof sheet.source !== 'string' || !sheet.source.trim())
        return false;
      const earlier = pack.volumes.slice(
        0,
        pack.volumes.findIndex((b) => b.id === volume.id),
      );
      if (
        sheet.map === undefined
          ? !earlier.some((b) => b.id === sheet.volume)
          : sheet.volume !== volume.id ||
            !hasMap(sheet.map) ||
            !r.plates[sheet.map - 1]?.places?.includes(sheet.city)
      )
        return false;
      const t = sheet.plan;
      if (
        !t ||
        (t.anchor !== undefined && !local(t.anchor)) ||
        !path(t.wall, 3) ||
        !path(t.shore, 2) ||
        (t.waterReturn !== undefined && !path(t.waterReturn, 2)) ||
        !Array.isArray(t.sites) ||
        !Array.isArray(t.roads) ||
        !t.sites.every((s) => s && local(s.at) && ['gate', 'dome', 'keep', 'arena'].includes(s.kind)) ||
        !t.roads.every((line) => line && path(line.points, 2))
      )
        return false;
    }
  }
  if (
    !Array.isArray(r.index) ||
    !r.index.every(
      (i: PrintedName) =>
        i &&
        typeof i.name === 'string' &&
        hasMap(i.map) &&
        (i.place === undefined || r.plates?.[i.map - 1]?.places?.includes(i.place)),
    ) ||
    !Array.isArray(r.names) ||
    !r.names.every(
      (label: MapName) =>
        label &&
        typeof label.id === 'string' &&
        typeof label.name === 'string' &&
        label.kind in nameKind &&
        typeof label.note === 'string' &&
        (label.aliases === undefined ||
          (Array.isArray(label.aliases) && label.aliases.every((a) => typeof a === 'string'))) &&
        (label.roadRank === undefined ||
          (label.kind === 'road' && !label.city && ['lane', 'road', 'trunk'].includes(label.roadRank))) &&
        (label.region === undefined || typeof label.region === 'string') &&
        Array.isArray(label.maps) &&
        label.maps.every(hasMap) &&
        (!label.city || places.has(label.city)) &&
        (label.passage === undefined ||
          (!pack.legacy &&
            label.roadRank &&
            !label.maps.length &&
            safe(label.passage) &&
            label.passage.section !== 'start' &&
            [
              label.passage.scene,
              label.passage.paragraph,
              label.passage.end ?? label.passage.paragraph,
            ].every((n) => Number.isSafeInteger(n) && n > 0) &&
            (label.passage.end ?? label.passage.paragraph) >= label.passage.paragraph)) &&
        Array.isArray(label.path) &&
        label.path.length >= 2 &&
        label.path.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)),
    )
  )
    return false;
  for (const a of r.approaches ?? [])
    if (a.crossing) {
      const { bridge, southRoad } = a.crossing;
      const joint = r.names.find((n) => n.id === bridge && n.roadRank)?.path;
      const bank = r.names.find((n) => n.id === southRoad && n.roadRank)?.path;
      if (!joint || joint.length < 3 || !bank?.some(([x, z]) => x === joint[0][0] && z === joint[0][1]))
        return false;
    }
  const guides = new Set(r.names.filter((n) => !n.city).map((n) => n.id));
  for (const p of panels)
    if ((p.anchor || p.terrain.length) && p.source.volume === volume.id && visible.has(p.after))
      guides.add(p.id);
  const located = (m: Mention) =>
    m &&
    (places.has(m.place) || guides.has(m.place)) &&
    visible.has(m.section) &&
    Number.isSafeInteger(m.paragraph) &&
    m.paragraph > 0;
  return (
    r.plates.every(
      (p: BookPlate) =>
        p &&
        typeof p.title === 'string' &&
        typeof p.reference === 'string' &&
        (p.reference.startsWith(volume.title + ' · Opening map ') ||
          (!pack.legacy && p.reference.startsWith(volume.title + ' · Reference map '))) &&
        (p.bounds === undefined ||
          (Array.isArray(p.bounds) &&
            p.bounds.length === 4 &&
            p.bounds.every(Number.isFinite) &&
            p.bounds[0] >= 0 &&
            p.bounds[1] >= 0 &&
            p.bounds[2] <= 1000 &&
            p.bounds[3] <= 600 &&
            p.bounds[0] < p.bounds[2] &&
            p.bounds[1] < p.bounds[3])) &&
        Array.isArray(p.places) &&
        p.places.length &&
        p.places.every((place: string) => places.has(place)),
    ) &&
    r.mentions.every(located) &&
    r.scenes.every((s: SceneSetting) => located(s) && Number.isSafeInteger(s.scene) && s.scene > 0)
  );
}
