// Reading order from the omnibus tables of contents and spine.
// See research/edition-order.md for split chapters and edition details.
import type { AtlasBook } from '../../engine/series/manifest.ts';
export type { AtlasBook } from '../../engine/series/manifest.ts';

const prologue = { id: 'prologue', name: 'Prologue' };
const epilogue = { id: 'epilogue', name: 'Epilogue' };

function chapters(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `chapter-${i + 1}`,
    name: `Chapter ${i + 1}`,
  }));
}

export const library: readonly AtlasBook[] = [
  {
    id: 'gardens-of-the-moon',
    title: 'Gardens of the Moon',
    sections: [prologue, ...chapters(24), epilogue],
  },
  { id: 'deadhouse-gates', title: 'Deadhouse Gates', sections: [prologue, ...chapters(24), epilogue] },
  { id: 'memories-of-ice', title: 'Memories of Ice', sections: [prologue, ...chapters(25), epilogue] },
  { id: 'house-of-chains', title: 'House of Chains', sections: [prologue, ...chapters(26), epilogue] },
  { id: 'midnight-tides', title: 'Midnight Tides', sections: [prologue, ...chapters(25), epilogue] },
  { id: 'the-bonehunters', title: 'The Bonehunters', sections: [prologue, ...chapters(24), epilogue] },
  { id: 'reapers-gale', title: 'Reaper’s Gale', sections: [prologue, ...chapters(24), epilogue] },
  { id: 'toll-the-hounds', title: 'Toll the Hounds', sections: [prologue, ...chapters(24), epilogue] },
  { id: 'dust-of-dreams', title: 'Dust of Dreams', sections: [prologue, ...chapters(24)] },
  {
    id: 'the-crippled-god',
    title: 'The Crippled God',
    sections: [
      ...chapters(24),
      { id: 'epilogue-1', name: 'Epilogue I' },
      { id: 'epilogue-2', name: 'Epilogue II' },
    ],
  },
];
