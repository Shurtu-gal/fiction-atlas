import * as THREE from 'three';
import type { Point } from '../../engine/series/atlas-types.ts';
import type { SitePlan } from '../../engine/series/site-plan.ts';
import type { Facades } from './facades.ts';

type Sample = (x: number, z: number) => number;
export type Dye = string | THREE.Color;
export interface Masonry {
  stone: Facades;
  ground: Facades;
  height: Sample;
  dry: Sample;
  /** Centre of a surveyed crest in the same local coordinates as the site. */
  crest?: (x: number) => { y: number; z: number } | undefined;
  add: (
    shape:
      | 'block'
      | 'round'
      | 'peak'
      | 'dome'
      | 'gable'
      | 'pediment'
      | 'pane'
      | 'plaster'
      | 'joinery'
      | 'crown'
      | 'vault'
      | 'hip'
      | 'shingle'
      | 'foliage',
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: Dye,
    yaw?: number,
    tilt?: number,
  ) => void;
}
export interface SiteArchitecture {
  /** Additional height above the surveyed crest, in local units. */
  crestRise?: number;
  finishes?: {
    snow?: boolean;
    wall?: 'castle-stone';
    roof?: 'roof-slate' | 'thatch';
    hip?: 'thatch';
    ground?: 'rock-face' | 'lawn';
  };
  // Only a released site plan can supply the terrain and the building anchors.
  grade?: (plan: SitePlan) => SitePlan;
  /** Surrounding relief continues past the building sheet into the atlas. */
  surroundings?: (land: Pick<Masonry, 'height' | 'dry' | 'crest'>) => THREE.Group;
  build: (plan: SitePlan, kit: Masonry) => SitePlan;
}
export const shade = (dye: Dye, amount: number) => new THREE.Color(dye).multiplyScalar(amount);

// For a pier or bridge, supply the two banks as the first and third edges.
// A wall over a hollow needs the lowest sample as well as a level sill.
export function fitFoundation(
  outline: readonly Point[],
  height: Sample,
  dry: Sample,
  use: 'building' | 'pier' | 'bridge',
) {
  const spans: { a: Point; b: Point; bottom: number }[] = [];
  let floor = -Infinity;
  for (let j = 0; j < outline.length; j++) {
    const a = outline[j],
      b = outline[(j + 1) % outline.length];
    const count = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5));
    let p = a,
      level = height(...a);
    const abutment = use === 'building' || j === 0 || (j === 2 && use === 'bridge');
    if (abutment && dry(...a) <= 0) return;
    for (let i = 1; i <= count; i++) {
      const q: Point = [a[0] + ((b[0] - a[0]) * i) / count, a[1] + ((b[1] - a[1]) * i) / count];
      if (abutment && dry(...q) <= 0) return;
      const next = height(...q);
      floor = Math.max(floor, level, next);
      spans.push({ a: p, b: q, bottom: Math.min(level, next) });
      level = next;
      p = q;
    }
  }
  if (spans.length) return { floor, spans };
}

// A real opening from one face to the other. Unit datum is centred on
// the spandrel, with the spring line at -.5 and the apex at +.32.
export function vault() {
  const arch = new THREE.Shape();
  arch.moveTo(-0.5, -0.5);
  arch.lineTo(-0.4, -0.5);
  for (let i = 1; i <= 14; i++) {
    const t = (Math.PI * i) / 14;
    arch.lineTo(-0.4 * Math.cos(t), -0.5 + 0.82 * Math.sin(t));
  }
  arch.lineTo(0.5, -0.5);
  arch.lineTo(0.5, 0.5);
  arch.lineTo(-0.5, 0.5);
  arch.closePath();
  return new THREE.ExtrudeGeometry(arch, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
}

export function portal(
  { add, height }: Masonry,
  x: number,
  z: number,
  yaw: number,
  width: number,
  depth: number,
  clearance: number,
  rise: number,
  stone: Dye,
) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const level = (u: number, v: number) => height(x + c * u + s * v, z - s * u + c * v);
  let floor = level(0, 0);
  for (const v of [-0.5, 0, 0.5]) floor = Math.max(floor, level(0, depth * v));
  const spring = floor + clearance;
  add('vault', x, spring + rise / 2, z, width, rise, depth, stone, yaw);
  for (const side of [-1, 1]) {
    const u = 0.45 * width * side;
    const y = Math.min(level(u, -depth / 2), level(u, 0), level(u, depth / 2)) - 0.38;
    add('block', x + c * u, (spring + y) / 2, z - s * u, 0.1 * width, spring - y, depth, stone, yaw);
    add(
      'block',
      x + c * u,
      spring - 0.1,
      z - s * u,
      0.123 * width,
      0.2,
      depth + 0.2,
      shade(stone, 1.22),
      yaw,
    );
  }
  return spring + rise;
}
