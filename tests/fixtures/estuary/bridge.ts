import { resolveStyle } from '../../../engine/series/style.ts';
const quay = resolveStyle({ id: 'reed-and-chalk', base: { roofPitch: 49, stoneTint: '#c3d2c2' } }, {});
import type { SurfaceCache } from '../../../engine/materials/catalog.ts';
import { buildStoneArch } from '../../../assets/architecture/stone-arch.ts';

export function buildFord(redraw?: () => void, textures = true, cache?: SurfaceCache) {
  return buildStoneArch({
    position: [60, 0.24, 45],
    scale: [1.9, 1.26, 1.35],
    surfaceId: quay.roles['wall.stone'],
    tint: quay.stoneTint,
    textures,
    cache,
    redraw,
  });
}
