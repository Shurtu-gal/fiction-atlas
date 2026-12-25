import * as THREE from 'three';
import { signedDistance } from './geometry.ts';
import { paperNoise } from './chart-art.ts';
import { apronWeight } from './relief-grid.ts';
import type { WaterNetwork } from './water.ts';
import type { SitePlan } from '../series/site-plan.ts';

type Sample = (x: number, z: number) => number;
const { smoothstep, clamp } = THREE.MathUtils;

// Work in sheet units. A local arm of water cuts through the chart first,
// then a raised island may stand in it. Never let a valley flood dry land.
export function siteRelief(site: SitePlan, chartBank: Sample, base: number, sea: string | number) {
  const hills = (site.hills ?? []).map(([x, z, w, d, h, turn = 0]) => {
    const angle = (turn * Math.PI) / 180;
    return { x, z, w, d, h, c: Math.cos(angle), s: Math.sin(angle) };
  });
  function bank(x: number, z: number) {
    let distance = chartBank(x, z);
    for (const p of site.water ?? []) distance = Math.min(distance, -signedDistance(p, x, z));
    for (const [p] of site.islands ?? []) distance = Math.max(distance, signedDistance(p, x, z));
    return distance;
  }
  function groundLevel(x: number, z: number, dry: number) {
    if (dry <= 0) return Math.max(-2, dry * 0.85);
    let ground = clamp(base, 1.1, 13);
    for (const [p, rise] of site.islands ?? []) {
      if (signedDistance(p, x, z) > 0) {
        ground = rise;
        break;
      }
    }
    for (const hill of hills) {
      const dx = x - hill.x,
        dz = z - hill.z;
      const q = ((dx * hill.c + dz * hill.s) / hill.w) ** 2 + ((dz * hill.c - dx * hill.s) / hill.d) ** 2;
      if (q < 1) ground += hill.h * (1 - q) ** 2;
    }
    for (const [ring, rise] of site.terraces ?? []) {
      ground += rise * smoothstep(signedDistance(ring, x, z), 0, 0.85);
    }
    const grain = paperNoise(0.18 * x, 0.18 * z) * 0.36 + paperNoise(0.57 * x, 0.57 * z) * 0.09;
    const width = site.islands?.length ? 1.25 : 4.2;
    return Math.max(0.28, ground + grain) * smoothstep(dry, -0.05, width);
  }
  // Cut shallow terraces underneath the larger authored buildings. Blend
  // overlapping pads and stop at the bank so a quay cannot dam its harbour.
  const pads = site.pieces
    .filter(
      ([k, , , w, d]) =>
        w * d > 12 && ['hall', 'keep', 'tower', 'rowhouse', 'inn', 'dome', 'house'].includes(k),
    )
    .map(([, x, z, w, d, , turn = 0]) => {
      const a = (turn * Math.PI) / 180;
      return {
        x,
        z,
        rx: w * 0.51,
        rz: d * 0.51,
        base: groundLevel(x, z, bank(x, z)),
        cos: Math.cos(a),
        sin: Math.sin(a),
      };
    });
  function level(x: number, z: number) {
    const dry = bank(x, z),
      natural = groundLevel(x, z, dry);
    if (dry <= 0) return natural;
    let weighted = 0,
      weight = 0;
    for (const p of pads) {
      const dx = x - p.x,
        dz = z - p.z;
      const edge = Math.max(
        Math.abs(dx * p.cos + dz * p.sin) - p.rx,
        Math.abs(dz * p.cos - dx * p.sin) - p.rz,
      );
      if (edge > 3.4) continue;
      const f = 1 - smoothstep(edge, -0.2, 3.4);
      weighted += f * p.base;
      weight += f;
    }
    if (!weight) return natural;
    return THREE.MathUtils.lerp(
      natural,
      weighted / weight,
      Math.min(1, weight) * smoothstep(dry, 0, 1.5) * 0.96,
    );
  }
  const soil = new THREE.Color(site.colors.soil),
    meadow = new THREE.Color(site.colors.green);
  const seaColor = new THREE.Color(sea),
    rock = new THREE.Color(site.colors.stone);
  const sand = soil.clone().lerp(new THREE.Color('#ebd6ac'), 0.58);
  const paint = new THREE.Color();
  function ink(x: number, z: number, h: number) {
    if (h <= 0) return seaColor;
    const field = paperNoise(0.077 * x, 0.077 * z),
      speck = paperNoise(0.6 * x, 0.6 * z);
    return paint
      .copy(soil)
      .lerp(meadow, clamp(0.41 + 0.43 * field, 0, 0.84))
      .lerp(rock, 0.8 * smoothstep(h, 8, 17))
      .lerp(sand, 0.7 * (1 - smoothstep(h, 0, 1.25)))
      .multiplyScalar(1 + 0.19 * speck + 0.16 * field);
  }
  return { bank, level, ink };
}

function sheetChannels(
  water: WaterNetwork,
  origin: readonly number[],
  scale: number,
  width: number,
  depth: number,
) {
  return water.features.flatMap(({ geometry: g, bounds: b, distance }) => {
    if (
      g.type !== 'line' ||
      b.right + g.width < origin[0] ||
      b.left - g.width > origin[0] + width * scale ||
      b.bottom + g.width < origin[1] ||
      b.top - g.width > origin[1] + depth * scale
    )
      return [];
    return [{ distance, bounds: b, radius: g.width / (2 * scale) }];
  });
}

// At a surveyed site the banks themselves can narrow through the apron.
// Keep registered basins when the centreline's modelled width recedes.
export function siteChannelBank(
  water: WaterNetwork,
  origin: readonly number[],
  scale: number,
  chartBank: Sample,
  basinBank: Sample,
  width: number,
  depth: number,
): Sample {
  const channels = sheetChannels(water, origin, scale, width, depth);
  if (!channels.length) return chartBank;
  return (x, z) => {
    const dry = chartBank(x, z),
      apron = apronWeight(x, z, width, depth);
    if (apron === 1 || dry >= 4.2) return dry;
    const east = origin[0] + x * scale,
      south = origin[1] + z * scale;
    let channel = Infinity;
    for (const { radius, distance } of channels) {
      const narrow = (radius - Math.min(radius, 0.65)) * (1 - apron);
      channel = Math.min(channel, narrow - distance(east, south) / scale);
    }
    return Math.max(dry, Math.min(channel, basinBank(x, z)));
  };
}

// Open the registered course through the rising terrain. The same footprint
// keeps the incoming channel clear of cross-bank foam.
export function siteChannels(
  water: WaterNetwork,
  origin: readonly number[],
  scale: number,
  bank: Sample,
  width: number,
  depth: number,
) {
  const channels = sheetChannels(water, origin, scale, width, depth);
  if (!channels.length) return undefined;
  return (x: number, z: number) => {
    const coverage = apronWeight(x, z, width, depth);
    if (coverage >= 1) return 0;
    const east = origin[0] + x * scale,
      south = origin[1] + z * scale;
    let ink = 0;
    for (const { radius, bounds: b, distance } of channels) {
      const reach = (radius + 0.35) * scale;
      if (
        east < b.left - reach ||
        east > b.right + reach ||
        south < b.top - reach ||
        south > b.bottom + reach
      )
        continue;
      const fromCenter = radius - distance(east, south) / scale;
      const breadth = THREE.MathUtils.lerp(Math.min(0.65, radius), radius, 1 - (1 - coverage) ** 2);
      const feather = Math.min(0.35, breadth);
      ink = Math.max(ink, 1 - smoothstep(fromCenter, breadth - feather, breadth + feather));
    }
    if (ink <= 0) return 0;
    return ink * (1 - smoothstep(bank(x, z), -0.12, 0)) * (1 - smoothstep(coverage, 0.72, 1));
  };
}
