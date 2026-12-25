import type { ChartProfile } from '../chart-profile.ts';
import { iceAndFireTerrain } from './highlands.ts';
import { winterfell } from './winterfell.ts';
import { castleBlack } from './night-watch.ts';
import { braavos } from './braavos.ts';
import { highgarden } from './garden-courts.ts';
import { kingsLanding, sunspear } from './court-cities.ts';
import { stormsEnd, casterlyRock, dragonstone } from './sea-forts.ts';
import { eyrie, twins, riverrun, pyke } from './river-keeps.ts';
import type { SiteArchitecture } from '../../assets/architecture/structure.ts';

const north = (plan: SiteArchitecture): SiteArchitecture => ({
  ...plan,
  finishes: { wall: 'castle-stone', roof: 'roof-slate' },
});
export const iceAndFire: ChartProfile = {
  terrain: iceAndFireTerrain,
  standing: {
    highgarden,
    'kings-landing': kingsLanding,
    sunspear,
    'storms-end': stormsEnd,
    'casterly-rock': { ...casterlyRock, finishes: { ...casterlyRock.finishes, ground: 'rock-face' } },
    dragonstone: {
      ...dragonstone,
      finishes: { wall: 'castle-stone', roof: 'roof-slate', ground: 'rock-face' },
    },
  },
  architecture: {
    winterfell: north(winterfell),
    'the-eyrie': { ...eyrie, finishes: { roof: 'roof-slate' } },
    'the-twins': north(twins),
    riverrun: north(riverrun),
    pyke: north(pyke),
    'castle-black': castleBlack,
    braavos,
  },
};
