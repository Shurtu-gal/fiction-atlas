import { shade, type Masonry, type Dye } from '../../assets/architecture/structure.ts';

const slate = '#253040',
  oak = '#4c3429',
  iron = '#2b2425',
  frost = '#d0dce7';
const tau = Math.PI * 2;

// The square keep rises through the hall roofs. Deep splays, a projecting
// watch chamber and a steep folded cap make it legible against pale ice.
// The narrower projecting stair turret retains the circular silhouette.
function commandTower({ add, height }: Masonry, x: number, z: number, w: number, h: number) {
  const foot = height(x, z),
    eaves = foot + h + 2.19,
    half = w * 0.45;
  const stone = '#4c4848',
    ash = '#635b58',
    mortar = '#81756b',
    black = '#201d23';
  function course(y: number, width: number, rise: number, tone: Dye) {
    add('block', x, y, z, width, rise, width, tone);
  }
  course(foot + 1.03, w + 0.24, 4.21, stone);
  course(foot + 3.1, w + 0.29, 0.36, ash);
  course((foot + 2 + eaves) / 2, w * 0.9, eaves - foot - 2, stone);
  course(eaves - 2.51, w * 0.97, 0.29, ash);
  course(eaves - 2.26, w * 1.009, 0.19, mortar);
  course(eaves - 1.13, w, 2.19, shade(ash, 0.83));
  course(eaves - 0.07, w * 1.07, 0.31, ash);
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2,
      c = Math.cos(a),
      s = Math.sin(a);
    const face = (
      kind: Parameters<Masonry['add']>[0],
      u: number,
      y: number,
      v: number,
      width: number,
      rise: number,
      depth: number,
      dye: Dye,
      tilt = 0,
    ) => {
      add(kind, x + c * u + s * v, y, z - s * u + c * v, width, rise, depth, dye, a, tilt);
    };
    for (const hand of [-1, 1]) {
      // Large staggered quoins and small lancets under dressed lintels.
      for (let j = 0; j < 11; j++) {
        const wide = (side + j) % 2 === 0;
        face(
          'block',
          hand * (half - (wide ? 0.32 : 0.16)),
          foot + 3.52 + j * 0.559,
          half,
          wide ? 0.79 : 0.49,
          0.532,
          0.17,
          shade(ash, 0.85 + 0.36 * Math.cos(j * 1.74 + side)),
        );
      }
      for (const y of [foot + 4.52, foot + 7.61]) {
        const u = hand * 0.93;
        face('block', u, y, half, 0.37, 1.14, 0.11, black);
        face('block', u, y - 0.64, half, 0.62, 0.13, 0.27, mortar);
        if (hand === -1 && y > foot + 6) face('pane', u, y, half + 0.062, 0.12, 0.85, 0.04, '#b56636');
        face('block', u, y + 0.66, half, 0.66, 0.19, 0.19, ash);
      }
    }
    for (let j = -2; j <= 2; j++) {
      face('block', j * 0.935, eaves - 2.81, half + 0.08, 0.41, 0.54, 0.36, ash);
      face('block', j * 0.935, eaves - 2.61, half + 0.19, 0.54, 0.23, 0.39, mortar);
      face('joinery', j * 1.05, eaves - 0.21, half + 0.33, 0.17, 0.29, 0.98, oak);
    }
    for (let j = -1; j <= 1; j++) {
      const u = j * 1.16;
      face('block', u, eaves - 1.28, w * 0.5, 0.63, 1.43, 0.13, black);
      face('vault', u, eaves - 0.72, w * 0.506, 0.82, 0.51, 0.23, ash);
      if ((side + 2 * j) % 3 !== 0) face('pane', u, eaves - 1.36, w * 0.515, 0.38, 0.99, 0.03, '#d88746');
      face('joinery', u, eaves - 1.28, w * 0.521, 0.072, 1.39, 0.08, oak);
      face('joinery', u, eaves - 1.4, w * 0.522, 0.59, 0.079, 0.082, oak);
      face('block', u, eaves - 2, w * 0.51, 0.93, 0.16, 0.4, mortar);
      face('block', u, eaves - 1.89, w * 0.537, 0.86, 0.09, 0.25, frost);
    }
    face('joinery', 0, eaves + 0.08, half + 0.45, w * 1.14, 0.23, 0.38, black);
    face('joinery', 0, eaves + 0.226, half + 0.48, w * 1.18, 0.09, 0.25, frost);
  }
  // A bellcast skirt beneath the steeper upper pitch. The hip profile has
  // a short flat ridge, finished with a weather vane and iron finials.
  add('hip', x, eaves + 0.61, z, 6.23, 1.02, 6.23, '#28313a');
  add('hip', x, eaves + 2.35, z, 5.13, 3.75, 5.13, slate);
  course(eaves + 4.22, 1.18, 0.17, iron);
  add('hip', x, eaves + 4.56, z, 1.38, 0.61, 1.38, slate);
  add('round', x, eaves + 4.99, z, 0.087, 1.59, 0.087, iron);
  add('dome', x, eaves + 5.64, z, 0.26, 0.29, 0.26, '#b28c59');
  add('joinery', x + 0.25, eaves + 5.37, z, 1.28, 0.071, 0.084, iron);
  const east = x + 2.08,
    south = z + 1.51;
  add('round', east, foot + 4.48, south, 2.47, 9.92, 2.47, ash);
  for (const [d, y, h] of [
    [2.64, 8.55, 0.18],
    [2.77, 8.79, 0.25],
    [2.95, 9.31, 1.02],
    [3.05, 9.86, 0.18],
  ]) {
    add('round', east, foot + y, south, d, h, d, y > 9 ? ash : mortar);
  }
  add('peak', east, foot + 11.18, south, 3.31, 2.63, 3.31, slate);
  add('round', east, foot + 12.5, south, 0.092, 0.76, 0.092, iron);
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) * tau) / 9,
      s = Math.sin(a),
      c = Math.cos(a);
    add('joinery', east + 1.45 * s, foot + 9.34, south + 1.45 * c, 0.39, 0.59, 0.16, black, a);
    if (i > 6 || i < 3)
      add('block', east + 1.21 * s, foot + 4.47 + i * 0.41, south + 1.21 * c, 0.21, 0.71, 0.15, black, a);
  }
  // Covered walk from the solar to the great hall.
  add('block', x - 3.4, foot + 2.92, z - 1.12, 3.91, 6.27, 2.74, ash);
  add('pediment', x - 3.4, foot + 6.71, z - 1.12, 4.06, 1.83, 2.74, oak);
  add('gable', x - 3.4, foot + 6.71, z - 1.12, 4.49, 1.85, 3.43, slate);
  for (let j = 0; j < 3; j++)
    add('joinery', x - 2.7 - j * 0.72, foot + 4.89, z + 0.24, 0.44, 0.91, 0.12, iron);
}

function squareTower(
  { height, add, ground }: Masonry,
  x: number,
  z: number,
  w: number,
  h: number,
  east: boolean,
) {
  const y = height(x, z),
    top = y + h,
    r = w / 2;
  const stone = east ? '#73685f' : '#655f60';
  add('block', x, y + h * 0.5 - 0.36, z, w, h + 0.72, w, stone);
  add('block', x, y + 0.8, z, w + 0.56, 2.58, w + 0.56, shade(stone, 0.73));
  add('block', x, y + 2.05, z, w + 0.69, 0.24, w + 0.69, '#948674');
  add('block', x, top - 1.39, z, w + 0.31, 0.21, w + 0.31, '#584f50');
  add('block', x, top - 0.39, z, w + 0.88, 0.98, w + 0.88, shade(stone, 1.21));
  add('block', x, top + 0.13, z, w + 0.93, 0.13, w + 0.93, frost);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2,
      c = Math.cos(a),
      s = Math.sin(a);
    function course(
      u: number,
      v: number,
      level: number,
      width: number,
      rise: number,
      depth: number,
      tint: Dye,
    ) {
      add('block', x + c * u + s * v, level, z - s * u + c * v, width, rise, depth, tint, a);
    }
    for (let j = -2; j <= 2; j++) {
      course(j * w * 0.21, r + 0.15, top - 1.06, 0.39, 0.67, 0.48, '#695f5f');
      course(j * w * 0.21, r + 0.25, top - 0.92, 0.47, 0.21, 0.52, '#897968');
      if (!east && k === 0 && j === -1) continue;
      course(j * (w + 0.24) * 0.2, r + 0.22, top + 0.53, w * 0.135, 0.93, 0.48, '#918785');
      course(j * (w + 0.24) * 0.2, r + 0.22, top + 1.04, w * 0.149, 0.17, 0.54, frost);
    }
    for (const side of [-1, 1]) {
      const u = w * 0.436 * side;
      course(u, r, y + h * 0.43, 0.62, h * 0.97, 0.39, '#8d8380');
      for (let j = 0; j < h - 1.3; j += 0.93) {
        course(u, r + 0.17, y + j, 0.66, 0.42, 0.11, shade(stone, 1.1 + 0.35 * Math.sin(j + k)));
      }
      for (const q of [0.34, 0.62, 0.775]) {
        const b = w * 0.205 * side,
          level = y + h * q;
        course(b, r, level, 0.46, h * 0.12, 0.13, '#191922');
        course(b, r + 0.06, level - h * 0.063, 0.71, 0.145, 0.31, '#998975');
        course(b, r + 0.06, level + h * 0.066, 0.66, 0.18, 0.25, '#83765f');
        if (q > 0.7 && k % 2 === 0)
          add(
            'pane',
            x + c * b + s * (r + 0.07),
            level,
            z - s * b + c * (r + 0.07),
            0.22,
            h * 0.092,
            0.04,
            '#eea457',
            a,
          );
      }
    }
  }
  add('vault', x, y + 1.77, z + r + 0.13, 2.2, 1.36, 0.54, '#948879');
  add('joinery', x, y + 1.07, z + r, 1.81, 2.28, 0.17, iron);
  if (east) {
    // A covered hatch on the rear of the flat fighting platform.
    add('block', x + 0.51, top + 0.96, z - 0.85, 2.1, 1.68, 1.72, stone);
    add('hip', x + 0.51, top + 2.31, z - 0.85, 2.59, 1.26, 2.27, slate);
    add('joinery', x + 0.5, top + 0.79, z, 0.97, 1.28, 0.19, oak);
    add('round', x - 1.46, top + 2.07, z - 1.36, 0.15, 4.14, 0.15, iron);
    // Sew the folds together along shared edges. The fork opens out
    // towards the fly, with a continuous hoist tied to the mast.
    const point = (t: number, v: number): [number, number, number] => [
      x - 1.46 + 2.98 * t,
      top + 3.42 - 0.32 * t + 0.11 * Math.sin(t * 8) + v,
      z - 1.36 + 0.31 * Math.sin(6.72 * t),
    ];
    for (let j = 0; j < 13; j++) {
      const a = j / 13,
        b = (j + 1) / 13;
      for (const side of [-1, 1]) {
        const fork = (t: number) => side * 0.49 * Math.max(0, (t - 0.64) / 0.36);
        ground.panel(
          0x141922,
          point(a, fork(a)),
          point(b, fork(b)),
          point(b, 0.64 * side),
          point(a, 0.64 * side),
        );
      }
    }
  } else {
    // The low western tower has timber hoarding and a pitched cap.
    add('joinery', x, top + 0.91, z, w + 0.22, 1.41, w + 0.22, oak);
    add('hip', x, top + 2.66, z, w + 1.76, 2.86, w + 1.76, slate);
    add('joinery', x, top + 4, z, 1.7, 0.37, 1.7, iron);
    add('hip', x, top + 4.6, z, 2.14, 1.11, 2.14, slate);
    for (const side of [-1, 1]) {
      for (let j = -2; j <= 2; j++) {
        add('joinery', x + j, top + 1.16, z + side * (r + 0.13), 0.61, 0.46, 0.19, iron);
        add('joinery', x + side * (r + 0.13), top + 1.16, z + j, 0.19, 0.46, 0.61, iron);
      }
    }
  }
}

export function watchTower(kit: Masonry, x: number, z: number, w: number, h: number) {
  if (x === 54) commandTower(kit, x, z, w, h);
  else squareTower(kit, x, z, w, h + (x === 77 ? 2.6 : -1.03), x === 77);
}
