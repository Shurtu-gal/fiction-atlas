import { assetIds } from '../materials/catalog.ts';

const defaults = {
  'wall.finish': 'shared:material/plaster',
  'beams.wood': 'shared:material/timber',
  'wall.stone': 'shared:material/limestone',
  'roof.tile': 'shared:material/clay-tile',
  'road.paving': 'shared:material/cobbles',
  'bridge.span': 'shared:architecture/stone-arch',
  'water.surface': 'shared:shader/water',
};
type Role = keyof typeof defaults;
interface Rule {
  roles?: Partial<Record<Role, string>>;
  roofPitch?: number;
  stoneTint?: string;
}
export interface StyleProfile {
  id: string;
  base: Rule;
  regions?: Record<string, Rule>;
  cities?: Record<string, Rule>;
  landmarks?: Record<string, Rule>;
}
export interface ReleasedContext {
  region?: string;
  city?: string;
  landmark?: string;
  released?: ReadonlySet<string>;
}
export interface ResolvedStyle {
  roles: Record<Role, string>;
  roofPitch: number;
  stoneTint: string;
}
export function resolveStyle(profile: StyleProfile, context: ReleasedContext): ResolvedStyle {
  const result = { roles: { ...defaults }, roofPitch: 34, stoneTint: '#ffffff' };
  const { region, city, landmark, released } = context;
  for (const rule of [
    profile.base,
    region && profile.regions?.[region],
    city && profile.cities?.[city],
    landmark && released?.has(landmark) && profile.landmarks?.[landmark],
  ]) {
    if (!rule) continue;
    for (const [role, id] of Object.entries(rule.roles ?? {})) {
      if (
        !Object.hasOwn(defaults, role) ||
        !assetIds.has(id) ||
        id.split('/')[0] !== defaults[role as Role].split('/')[0]
      )
        throw new Error('Invalid role ' + role);
      result.roles[role as Role] = id;
    }
    result.roofPitch = rule.roofPitch ?? result.roofPitch;
    result.stoneTint = rule.stoneTint ?? result.stoneTint;
    if (!(result.roofPitch >= 8 && result.roofPitch <= 70) || !/^#[0-9a-f]{6}$/i.test(result.stoneTint))
      throw new Error('Invalid construction style');
  }
  return result;
}

export function gableRise(depth: number, style: ResolvedStyle) {
  return Math.tan((style.roofPitch * Math.PI) / 180) * depth * 0.5;
}
