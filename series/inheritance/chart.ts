import type { ChartProfile } from '../chart-profile.ts';
import { alagaesiaTerrain } from './highlands.ts';
import { uruBaen } from './uru-baen.ts';
import { teirm } from './teirm.ts';
import { carvahall } from './carvahall.ts';

export const alagaesia: ChartProfile = {
  terrain: alagaesiaTerrain,
  architecture: {
    'uru-baen': uruBaen,
    teirm,
    carvahall: { ...carvahall, finishes: { roof: 'roof-slate', hip: 'thatch' } },
  },
};
