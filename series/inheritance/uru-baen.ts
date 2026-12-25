import { portal, shade, type Masonry, type SiteArchitecture } from '../../assets/architecture/structure.ts';
import { turret } from '../../assets/architecture/turret.ts';
import type { Vertex } from '../../assets/architecture/facades.ts';
import type { Point } from '../../engine/series/atlas-types.ts';

const chalk = '#c5b9a5',
  iron = '#4a5056',
  jade = '#528975',
  brass = '#d2ab66';

// Follow the surveyed lip at the top. Flutes carry through successive beds,
// breaking into two thin, darker seams and a deep undercut towards the soffit.
function ledge({ ground }: Masonry, ring: Point[], under: number, depth: number) {
  const stations: Point[] = [];
  for (const [i, [x, z]] of ring.entries()) {
    const [u, v] = ring[(i + 1) % ring.length];
    const n = Math.ceil(Math.hypot(u - x, v - z) / 0.58);
    for (let j = 0; j < n; j++) stations.push([x + ((u - x) * j) / n, z + ((v - z) * j) / n]);
  }
  const beds = [
    [0, -2.3, 0x5d5755],
    [0.09, -0.6, 0x82746b],
    [0.15, -0.3, 0x95887b],
    [0.18, -0.86, 0x716357],
    [0.23, 0.28, 0xa09282],
    [0.34, 0.64, 0xaa9988],
    [0.57, 0.84, 0xb8a896],
    [0.74, 0.43, 0xb7a993],
    [0.94, 0.17, 0xc8bda8],
    [1, 0, 0xb9ac95],
  ];
  const rows = beds.map(([t, reach], j) =>
    stations.map(([x, z], i): Vertex => {
      const r = Math.hypot(x - 82, z - 36);
      const a = i * 0.56 + t * 0.93;
      const flute = 0.54 * Math.sin(a) + 0.33 * Math.sin(i * 1.7 + t) + 0.24 * Math.sin(i * 3.7 + j * 0.62);
      const seam = 0.21 * Math.sin(i * 0.32) + 0.17 * Math.cos(i * 0.87 + j * 0.6);
      const dr = reach + (t === 1 ? 0 : flute);
      return [
        x + ((x - 82) * dr) / r,
        under + t * depth + (t === 1 || !t ? 0 : seam),
        z + ((z - 36) * dr) / r,
      ];
    }),
  );
  for (let i = 0; i < stations.length; i++) {
    const k = (i + 1) % stations.length;
    for (let j = 1; j < rows.length; j++) {
      const a = rows[j - 1],
        b = rows[j];
      ground.shadedPanel(beds[j - 1][2], beds[j][2], a[k], a[i], b[i], b[k]);
    }
    const foot = rows[0],
      rim = rows.at(-1)!;
    ground.panel(0x564c44, foot[i], foot[k], [82, under, 36]);
    ground.panel(0xb9ac95, rim[k], rim[i], [82, under + depth, 36]);
  }
}

// Broken ribs rising out of the rear terrace. Successive ridges step
// backwards so the wall on the crest still reads against the mountainside.
function crag({ ground }: Masonry, x: number, z: number, w: number, d: number, base: number, rise: number) {
  const row = (t: number) =>
    Array.from({ length: 21 }, (_, i): Vertex => {
      const a = (i * Math.PI) / 10;
      const r =
        Math.pow(1 - t, 0.52) *
        (0.92 +
          0.18 * Math.sin(a * 7 + x) +
          0.14 * Math.cos(a * 4 + t * 7) +
          0.09 * Math.sin(3 * a + z + t * 19));
      const tilt = 0.13 * Math.sin(x * 0.74);
      return [
        x + w * (r * Math.cos(a) + tilt * t),
        base + rise * (t + 0.094 * r * Math.sin(4 * a + z + 3 * t)),
        z + d * (r * Math.sin(a) - 0.09 * t),
      ];
    });
  let lower = row(0),
    tint = 0x776e60;
  for (const [t, c] of [
    [0.19, 0x8f826e],
    [0.32, 0xa2917b],
    [0.44, 0x948472],
    [0.49, 0x897865],
    [0.57, 0x988775],
    [0.78, 0xb2a18b],
    [0.91, 0xb3aa96],
    [1, 0xc8bda7],
  ]) {
    const upper = row(t);
    for (let i = 0; i < 20; i++) {
      if (t === 1) ground.panel(c, lower[i + 1], lower[i], upper[i]);
      else ground.shadedPanel(tint, c, lower[i + 1], lower[i], upper[i], upper[i + 1]);
    }
    lower = upper;
    tint = c;
  }
}

export const uruBaen: SiteArchitecture = {
  finishes: { ground: 'rock-face', wall: 'castle-stone', roof: 'roof-slate' },
  build(plan, kit) {
    const shelf = plan.shelves?.[0];
    if (!shelf?.[3]) return plan;
    const [outline, under, depth, deck] = shelf;
    const { add, height } = kit,
      top = under + depth;
    ledge(kit, outline, under, depth);
    for (const [x, z, w, d, h] of [
      [71, 30, 10, 9, 7],
      [77, 28, 9, 12, 10],
      [86, 28, 12, 14, 15],
      [93, 24, 11, 12, 17],
      [101, 27, 8, 10, 13],
      [96, 32, 7, 8, 10],
      [84, 36, 7, 7, 6],
      [75, 38, 6, 5, 4],
    ])
      crag(kit, x, z, w, d, top - 1.5, h + 1.5);
    const upper = { ...kit, height: () => top };
    for (const [, x, z, w, , h] of deck.pieces) turret(upper, x, z, w * 0.68, h * 0.89, chalk, iron, 0.81);
    for (const [, line, w, h] of deck.paths) {
      for (let i = 1; i < line.length; i++) {
        const [x, z] = line[i - 1],
          [u, v] = line[i],
          yaw = -Math.atan2(v - z, u - x);
        const length = Math.hypot(u - x, v - z);
        add('block', (x + u) / 2, top + h / 2, (z + v) / 2, length + 0.6, h, w, '#b6a991', yaw);
        add('block', (x + u) / 2, top + h, (z + v) / 2, length + 0.74, 0.28, w + 0.25, chalk, yaw);
      }
    }

    // The lower wall ends at two gate towers. The arch spans the road
    // between them and carries a walk continuous with the curtain.
    const crown = portal(kit, 54.5, 72.5, -0.11, 6, 3.5, 4.2, 3.15, chalk);
    add('block', 54.5, crown + 0.65, 72.5, 8.2, 1.35, 3.35, chalk, -0.11);
    add('block', 54.5, crown + 1.44, 72.5, 8.45, 0.3, 3.74, '#d6c8ac', -0.11);
    for (const x of [50, 59])
      for (const side of [-1, 1]) {
        const z = (x === 50 ? 72 : 73) + 1.6;
        add('block', x + side * 1.33, crown - 2.39, z, 0.68, 10.1, 1.3, chalk);
      }

    // The inner road ends in the forecourt, between two domed wings.
    portal(kit, 81, 46, 0, 8.9, 3.15, 4.9, 3.75, chalk);
    const pieces = plan.pieces.filter(([kind, x, z, w, d, h, , color]) => {
      if (kind === 'keep') {
        const y = height(x, z),
          roof = Math.min(y + h, under - 1.9);
        add('block', x, (roof + y - 1) / 2, z, w, roof - y + 1, d, '#aca292');
        add('block', x, roof, z, w + 0.4, 0.55, d + 0.46, chalk);
        if (z > 40) {
          add('dome', x, roof + 0.2, z, w, 3.1, w, '#789282');
          for (const i of [-1, 0, 1]) {
            const u = x + 1.91 * i;
            const sill = portal(kit, u, z + d / 2 + 0.46, 0, 1.92, 1.22, 3.5, 1.44, chalk);
            add('block', u, sill + 0.16, z + d / 2 + 0.46, 1.92, 0.32, 1.4, chalk);
            add('block', u, roof - 2, z + d / 2, 0.57, 2.08, 0.15, iron);
          }
        }
        return false;
      }
      if (kind !== 'tower' && kind !== 'spire') return true;
      if (x === 70 || (x === 92 && z === 43))
        turret(kit, x, z, w, Math.min(h, under - height(x, z) - 2), chalk, undefined);
      else if (color) {
        const y = turret(kit, x, z, w * 0.62, h * 0.93, color, jade, 1.32);
        add('round', x, y - 0.64, z, w * 0.7, 0.23, w * 0.7, brass);
      } else turret(kit, x, z, w, h, '#b5aa97', undefined);
      return false;
    });

    // Keep a clear lane around the tower arc. Anchor the houses by hand
    // because the shared scatterer cannot see the bespoke tower footprints.
    for (const [x, z, n, dx, dz] of [
      [30, 36, 4, 4.2, -1],
      [30, 40, 4, 4.3, 0],
      [50, 32, 2, 4.3, 0.6],
      [52, 37, 2, 4, 0.6],
      [53, 42, 2, 4, 0.6],
      [31, 54, 1, 0, 0],
      [40, 53, 2, 4, 0.5],
      [31, 58, 3, 4.2, 0.7],
      [38, 63, 2, 4, 0.65],
      [49, 63, 1, 0, 0],
      [60, 40, 2, 4, 0.6],
      [60, 44, 2, 4, 0.6],
      [59, 56, 3, 4.1, 1],
      [62, 61, 2, 4, 0.6],
      [75, 58, 1, 0, 0],
      [85, 57, 3, 4, -1],
      [62, 69, 6, 4, -0.35],
      [97, 46, 1, 0, 0],
      [97, 50, 1, 0, 0],
    ])
      for (let i = 0; i < n; i++) {
        const a = Math.sin(x + i * z);
        pieces.push([
          z > 55 ? 'house' : 'rowhouse',
          x + i * dx,
          z + i * dz,
          3.42,
          0.42 * a + 2.85,
          3.54 + 0.58 * a,
          (Math.atan2(dz, dx) * 180) / Math.PI,
          a > 0.25 ? '#925941' : '#b48161',
        ]);
      }
    return { ...plan, pieces, shelves: [], groups: [] };
  },
};
