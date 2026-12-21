import type { AtlasBook } from '../malazan/library.ts';
import type { BookPlate } from '../malazan/plate-index.ts';
import { library } from '../malazan/library.ts';
import { geography } from '../malazan/geography.ts';
import { nameKind, type MapName, type PrintedName } from './chart-names.ts';

export interface Mention { place: string; section: string; paragraph: number }
export interface SceneSetting extends Mention { scene: number }
export interface Coverage { reviewed: string[]; partial: string[] }
export interface Reading {
  volume: string;
  checkpoint: string;
  plates: readonly BookPlate[];
  mentions: Mention[];
  scenes: SceneSetting[];
  coverage: Coverage;
  names: MapName[];
  index: PrintedName[];
}

export function checkpointsFor(volume: AtlasBook) {
  return [{ id: 'start', name: 'Nothing yet' }, ...volume.sections].map(({ id, name }, i) => {
    const next = volume.sections[i]?.name;
    return { id, completed: name, before: !next ? 'Book finished'
      : 'Before ' + (next === 'Prologue' || next === 'Epilogue' ? 'the ' : '') + next };
  });
}

export function fileFor(volume: AtlasBook, id: string) {
  // The original URLs and the reader's first bookmark are stable.
  const folder = volume.id === library[0].id ? '' : volume.id + '/';
  return 'checkpoints/malazan/' + folder + id + '.json';
}

function finished(volume: AtlasBook, id: string) {
  const index = checkpointsFor(volume).findIndex(c => c.id === id);
  if (index < 0) throw new Error('Unknown reading position');
  return new Set(volume.sections.slice(0, index).map(s => s.id));
}

export function makeReading(volume: AtlasBook, id: string, plates: readonly BookPlate[], mentions: Mention[],
  scenes: readonly SceneSetting[] = []): Reading {
  const allowed = finished(volume, id);
  return { volume: volume.id, checkpoint: id, plates, names: [], index: [], coverage: {reviewed:[],partial:[]}, mentions: mentions.filter(m => allowed.has(m.section)),
    scenes: scenes.filter(s => allowed.has(s.section)) };
}

export function clearPlaces(reading: Reading) {
  // Neither a name in the index nor the existence of a story card is a visit.
  return new Set([...reading.plates.flatMap(p => p.places), ...reading.scenes.map(s => s.place)]);
}

const places = new Set(geography.map(p => p.id));
export function isReading(value: unknown, volume: AtlasBook, id: string,
  panels:readonly import('./atlas-types.ts').Panel[]=[]): value is Reading {
  const r = value as Partial<Reading> | null;
  if (!r || r.volume !== volume.id || r.checkpoint !== id || !Array.isArray(r.plates) || !Array.isArray(r.mentions)
    || !Array.isArray(r.scenes) || !checkpointsFor(volume).some(c => c.id === id)) return false;
  const visible = finished(volume, id);
  if (!r.coverage || !Array.isArray(r.coverage.reviewed) || !Array.isArray(r.coverage.partial)) return false;
  const sections = [...r.coverage.reviewed,...r.coverage.partial];
  if (sections.length !== new Set(sections).size || sections.some(s => !volume.sections.some(c => c.id === s))) return false;
  const hasMap = (n: number) => Number.isInteger(n) && n >= 1 && n <= r.plates!.length;
  if (!Array.isArray(r.index) || !r.index.every((i:PrintedName) => i && typeof i.name === 'string' && hasMap(i.map)
      && (i.place === undefined || r.plates?.[i.map-1]?.places?.includes(i.place)))
    || !Array.isArray(r.names) || !r.names.every((label:MapName) => label && typeof label.id === 'string'
      && typeof label.name === 'string' && label.kind in nameKind && typeof label.note === 'string'
      && (label.region === undefined || typeof label.region === 'string')
      && Array.isArray(label.maps) && label.maps.every(hasMap) && (!label.city || places.has(label.city))
      && Array.isArray(label.path) && label.path.length >= 2 && label.path.every(p => Array.isArray(p)
        && p.length === 2 && p.every(Number.isFinite)))) return false;
  const guides = new Set(r.names.filter(n=>!n.city).map(n=>n.id));
  for(const p of panels) if((p.anchor || p.terrain.length) && p.source.volume===volume.id && visible.has(p.after)) guides.add(p.id);
  const located = (m: Mention) => m && (places.has(m.place) || guides.has(m.place)) && visible.has(m.section)
    && Number.isSafeInteger(m.paragraph) && m.paragraph > 0;
  return r.plates.every((p: BookPlate) => p && typeof p.title === 'string'
    && typeof p.reference === 'string' && p.reference.startsWith(volume.title + ' · Opening map ')
    && Array.isArray(p.places) && p.places.length && p.places.every((place: string) => places.has(place)))
    && r.mentions.every(located)
    && r.scenes.every((s: SceneSetting) => located(s) && Number.isSafeInteger(s.scene) && s.scene > 0);
}
