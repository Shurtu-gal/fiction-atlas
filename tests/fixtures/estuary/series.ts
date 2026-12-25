import { defineSeries } from '../../../engine/series/pack.ts';
import manifest from './manifest.json' with { type: 'json' };
const sections = [
  { id: 'chapter-1', name: 'Chapter 1' },
  { id: 'chapter-2', name: 'Chapter 2' },
];
const common = { approximate: false, note: 'Tidal flats', source: 'Estuary · Opening map 1' };
export const estuary = defineSeries({
  ...manifest,
  volumes: [
    { id: 'tides', title: 'Tides', sections },
    { id: 'storms', title: 'Storms', sections },
  ],
  geography: [
    { ...common, id: 'reed-lake', name: 'Reed Lake', kind: 'lake', at: [-15, 7] },
    { ...common, id: 'chalk-ford', name: 'Chalk Ford', kind: 'city', at: [0, 12] },
  ],
});
