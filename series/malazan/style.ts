import { resolveStyle, type StyleProfile } from '../../engine/series/style.ts';
import manifest from './manifest.json' with { type: 'json' };

const style: StyleProfile = {
  id: manifest.styleProfile,
  base: {
    roofPitch: 29,
    roles: { 'wall.stone': 'shared:material/limestone', 'roof.tile': 'shared:material/clay-tile' },
  },
  regions: { genabackis: { roofPitch: 31 } },
  cities: { darujhistan: { roofPitch: 33.42, stoneTint: '#ffffff' } },
};
export const waterfront = resolveStyle(style, { region: 'genabackis', city: 'darujhistan' });
