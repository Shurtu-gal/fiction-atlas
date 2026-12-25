import type { Point, SourceRef } from '../series/atlas-types.ts';

export interface ChartName {
  id: string;
  name: string;
  aliases?: readonly string[];
  roadRank?: 'lane' | 'trunk' | 'road';
  kind:
    | 'range'
    | 'river'
    | 'canal'
    | 'wood'
    | 'plain'
    | 'water'
    | 'island'
    | 'hill'
    | 'district'
    | 'road'
    | 'landmark'
    | 'town';
  path: readonly Point[];
  sheets: readonly string[];
  note: string;
  city?: string;
  region?: string;
}

export type MapName = Omit<ChartName, 'sheets'> & {
  maps: number[];
  passage?: Pick<SourceRef, 'section' | 'scene' | 'paragraph' | 'end'> & { volume: string };
};
export interface PrintedName {
  name: string;
  map: number;
  place?: string;
}

export function chartKey(text: string) {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function along(path: readonly Point[], fraction: number): Point {
  const lengths = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]));
  let left = lengths.reduce((a, b) => a + b, 0) * fraction;
  for (const [i, len] of lengths.entries()) {
    if (left <= len && len > 0) {
      const t = left / len,
        [x, y] = path[i];
      return [x + (path[i + 1][0] - x) * t, y + (path[i + 1][1] - y) * t];
    }
    left -= len;
  }
  return path[path.length - 1];
}

export const nameKind: Record<ChartName['kind'], string> = {
  range: 'Highlands',
  river: 'River',
  canal: 'Canal',
  wood: 'Woodland',
  plain: 'Region',
  water: 'Water',
  island: 'Island',
  hill: 'Hill',
  district: 'District',
  road: 'Road',
  landmark: 'Landmark',
  town: 'Settlement',
};
