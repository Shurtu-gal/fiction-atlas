import type { ChartProfile } from '../chart-profile.ts';
import { westlandsTerrain } from './highlands.ts';
import { rivendell } from './rivendell.ts';
import { edoras } from './edoras.ts';
import { bree } from './bree.ts';
import { minasTirith } from './minas-tirith.ts';

export const westlands: ChartProfile = {
  terrain: westlandsTerrain,
  architecture: {
    'minas-tirith': minasTirith,
    edoras,
    bree,
    rivendell: { ...rivendell, finishes: { roof: 'roof-slate' } },
  },
};
