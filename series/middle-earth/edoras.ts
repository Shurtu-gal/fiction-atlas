import { fitFoundation, type Masonry, type SiteArchitecture } from '../../assets/architecture/structure.ts';
import type { Point } from '../../engine/series/atlas-types.ts';

const oak = '#60381f',
  heart = '#8b4c27',
  honey = '#c08239',
  gilt = '#ffdc77',
  dark = '#311f1b';
const straw = '#edae39',
  reed = '#cb882b',
  green = '#295247';

export const edoras: SiteArchitecture = {
  finishes: { roof: 'thatch' },
  build(plan, { add, height, dry }) {
    const hall = plan.pieces.find(([kind]) => kind === 'hall');
    if (!hall) return plan;
    const [, x, z, w, d, , turn = 0] = hall;
    const yaw = (-turn * Math.PI) / 180,
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const at = (u: number, v: number): Point => [x + c * u + s * v, z - s * u + c * v];
    const bed = fitFoundation(
      [at(-w / 2, -d / 2), at(w / 2, -d / 2), at(w / 2, d / 2), at(-w / 2, d / 2)],
      height,
      dry,
      'building',
    );
    if (!bed) return plan;
    const floor = bed.floor + 0.85,
      foot = Math.min(...bed.spans.map((p) => p.bottom)) - floor - 0.22;
    function part(
      shape: Parameters<Masonry['add']>[0],
      u: number,
      y: number,
      v: number,
      a: number,
      b: number,
      e: number,
      tone: string,
      angle = 0,
      pitch = 0,
    ) {
      const [X, Z] = at(u, v);
      add(shape, X, floor + y, Z, a, b, e, tone, yaw + angle, pitch);
    }
    const timber = part.bind(null, 'joinery');
    const cross = -Math.PI / 2;
    // A sloping member in the transverse section, from the nave to the eaves.
    function slope(
      u: number,
      v: number,
      y: number,
      end: number,
      top: number,
      width: number,
      h: number,
      tone: string,
      roof = false,
    ) {
      part(
        roof ? 'shingle' : 'joinery',
        u,
        (top + y) / 2,
        (v + end) / 2,
        Math.hypot(end - v, top - y),
        h,
        width,
        tone,
        cross,
        Math.atan2(top - y, end - v),
      );
    }
    // Faceted horse-head terminals. Turn the muzzle down and flare the mane
    // back towards the ridge so the pair reads in silhouette from either side.
    function horse(u: number, y: number, v: number, sign: number, angle = 0) {
      const head = (a: number, b: number, l: number, h: number, tone: string, pitch: number) =>
        timber(
          u + sign * a * Math.cos(angle),
          y + b,
          v - sign * a * Math.sin(angle),
          l,
          h,
          0.33,
          tone,
          angle,
          pitch * sign,
        );
      head(0.09, 0.36, 1.16, 0.5, oak, 1.02);
      head(0.28, 0.49, 1.15, 0.31, gilt, 1.15);
      head(0.25, 1.13, 0.49, 0.16, honey, 1.89);
      head(0.51, 0.93, 0.61, 0.44, gilt, -0.17);
      head(0.85, 0.69, 0.69, 0.29, gilt, -0.82);
      head(0.98, 0.52, 0.25, 0.31, oak, -0.82);
    }

    part('block', 0, foot / 2 - 0.09, 0, w - 0.3, -foot - 0.18, d - 0.4, plan.colors.stone);
    part('block', 0, -0.14, 0, w, 0.28, d, '#d1b689');
    timber(0, 2.84, 0, 17.7, 5.68, 5.86, heart);
    timber(0, 1.79, 0, 17.5, 3.58, 8.6, heart);
    part('plaster', 0, 2.92, 0, 18.1, 5.8, 6.14, oak);
    part('gable', 0, 7.36, 0, 20, 3.88, 7.55, straw);
    timber(0, 9.23, 0, 20.5, 0.39, 0.41, oak);
    timber(0, 9.46, 0, 20.6, 0.1, 0.36, gilt);
    for (const side of [-1, 1]) {
      const end = side * 9.87;
      horse(end, 9.42, 0, side);
      timber(side * 9.14, 5.41, 0, 0.29, 0.34, 6.45, honey);
      timber(side * 9.12, 6.82, 0, 0.25, 2.74, 0.27, honey);
      for (const face of [-1, 1]) {
        slope(end, 0, 9.34, face * 3.87, 5.35, 0.38, 0.38, oak);
        slope(end, 0, 9.56, face * 3.88, 5.57, 0.26, 0.14, gilt);
        slope(side * 9.17, 0, 5.51, face * 1.41, 7.02, 0.21, 0.2, honey);
      }
      // Open side aisles under a second, shallower sweep of thatch.
      slope(0, side * 2.87, 4.4, side * 6.43, 2.96, 19.2, 0.36, reed, true);
      timber(0, 2.84, side * 6.32, 19.4, 0.29, 0.31, oak);
      timber(0, 3.03, side * 6.45, 19.54, 0.09, 0.14, gilt);
      timber(0, 4.95, side * 3.09, 17.99, 0.86, 0.08, dark);
      for (let i = -4; i <= 4; i++) {
        const u = i * 2.16;
        timber(u, 1.58, side * 5.46, 0.27, 3.22, 0.31, oak);
        timber(u, 0.32, side * 5.46, 0.43, 0.64, 0.46, honey);
        timber(u, 2.59, side * 5.46, 0.39, 0.18, 0.4, gilt);
        timber(u, 4.91, side * 3.17, 0.17, 1.15, 0.21, honey);
        slope(u, side * 4.26, 3.96, side * 6.38, 2.76, 0.18, 0.21, oak);
        if (i === 4) continue;
        for (const offset of [0.74, 1.42])
          timber(u + offset, 4.96, side * 3.15, 0.47, 0.59, 0.06, plan.colors.light);
        timber(u + 1.08, 1.66, side * 4.31, 1.41, 2.98, 0.12, i === -1 || i === 0 ? dark : green);
        for (const sign of [-1, 1])
          timber(u + 1.08, 1.66, side * 4.42, 2.89, 0.14, 0.11, honey, 0, sign * 1.1);
      }
      // Cross gables over the stair and the rear porch.
      const entry = 0.52;
      part('gable', entry, 4.27, side * 4.68, 4.68, 2.68, 5.15, straw, cross);
      part('plaster', entry, 1.59, side * 5, 3.67, 3.19, 4.12, oak, cross);
      timber(entry, 1.31, side * 6.86, 2.53, 2.62, 0.18, dark);
      timber(entry, 3.07, side * 6.93, 4.7, 0.33, 0.32, honey);
      timber(entry, 5.61, side * 4.89, 4.4, 0.25, 0.32, oak, cross);
      horse(entry, 5.71, side * 6.87, side, cross);
      for (const sign of [-1, 1]) {
        timber(entry + sign * 1.8, 1.48, side * 6.76, 0.38, 3, 0.36, heart);
        timber(entry + sign * 1.8, 2.72, side * 6.76, 0.55, 0.31, 0.52, gilt);
        timber(entry + sign * 1.26, 4.27, side * 6.94, 3.84, 0.29, 0.29, gilt, 0, -sign * 0.806);
      }
      part('block', entry, foot / 2, side * 6.5, 4.21, -foot, 1.2, '#d9c099');
    }
    // Short smoke roof on a slatted curb above the main ridge.
    timber(0, 9.37, 0, 6.52, 1.38, 1.85, dark);
    for (let i = -4; i <= 4; i++) timber(0.79 * i, 9.39, 0, 0.18, 1.36, 2.03, honey);
    part('gable', 0, 10.34, 0, 7.49, 1.3, 3.17, straw);
    timber(0, 10.97, 0, 7.68, 0.21, 0.27, gilt);

    for (let i = 0; i < 5; i++) {
      const y = -i * 0.21,
        v = 7.26 + i * 0.35;
      const bottom = height(...at(0.52, v)) - floor - 0.78;
      part('block', 0.52, (y + bottom) / 2, v, 3.62, y - bottom, 0.38, '#ccad79');
      timber(0.52, y - 0.06, v + 0.18, 3.72, 0.11, 0.075, gilt);
    }
    return { ...plan, pieces: plan.pieces.filter((piece) => piece !== hall) };
  },
};
