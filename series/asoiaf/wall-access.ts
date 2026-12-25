import type { Dye, Masonry } from '../../assets/architecture/structure.ts';

type XYZ = [number, number, number];
const oak = '#51382b',
  edge = '#815a40',
  iron = '#26232a',
  snow = '#dce6ef',
  shade = '#302526';

// Work from the centreline of the finished ice, not a fixed altitude in
// the Castle Black sheet. All timberwork shares the yard's instance batches.
export function wallAccess({ crest, add, height }: Masonry) {
  if (!crest) return;
  const lift = crest(60),
    stairs = crest(72);
  if (!lift || !stairs) return;
  function beam(a: XYZ, b: XYZ, size: number, dye: Dye = oak, depth = size) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    add(
      'joinery',
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      Math.hypot(dx, dy, dz) + 0.035,
      size,
      depth,
      dye,
      -Math.atan2(dz, dx),
      Math.atan2(dy, Math.hypot(dx, dz)),
    );
  }
  function post(x: number, y: number, z: number, h: number, d = 0.135) {
    add('joinery', x, y + h / 2, z, d, h, d, shade);
  }

  // Each flight has a timber stringer on either side, an outside handrail,
  // tie beams buried in the ice and a braced landing for reversing direction.
  const flights = 11,
    run = 4.74,
    half = run / 2;
  const foot = height(72 - half, stairs.z + 6.65) + 0.12;
  const rise = (stairs.y + 0.11 - foot) / flights;
  function landing(i: number): XYZ {
    const side = i % 2 === 0 ? -1 : 1;
    const z = stairs!.z + 4.15 + 2.5 * (1 - i / flights) ** 6;
    return [72 + side * half, foot + rise * i, z];
  }
  for (let i = 0; i <= flights; i++) {
    const [x, y, z] = landing(i),
      sign = i % 2 === 0 ? -1 : 1;
    const outside = x + sign * 1.43;
    add('joinery', x + sign * 0.69, y - 0.13, z, 1.61, 0.26, 1.69, oak);
    add('joinery', x + sign * 0.69, y + 0.018, z, 1.57, 0.05, 1.62, '#adaba6');
    for (const u of [x, outside]) {
      beam([u, y - 0.29, z + 0.84], [u, y - 0.29, stairs.z + 0.72], 0.27, shade);
      if (i > 0) {
        beam([u, y - 0.38, z + 0.59], [u, y - 2.23, stairs.z + 0.82], 0.24, oak);
        beam([u, y - 0.32, z - 0.86], [u, y - 1.86, z - 0.86], 0.18, shade);
        beam([u, y - 1.67, z - 0.86], [u, y - 1.67, stairs.z + 0.74], 0.19, iron);
      }
      for (const offset of [-0.68, 0.68]) {
        post(u, y - 0.24, z + offset, 1.22, 0.16);
        add('joinery', u, y + 0.94, z + offset, 0.22, 0.19, 0.23, iron);
      }
    }
    for (const k of [0.4, 0.87]) {
      beam([outside, y + k, z - 0.68], [outside, y + k, z + 0.68], 0.14);
      beam([outside, y + k, z + 0.68], [x, y + k, z + 0.68], 0.14);
      if (i < flights) beam([outside, y + k, z - 0.68], [x, y + k, z - 0.68], 0.13);
    }
    if (i === 0) {
      add('block', x + sign * 0.64, y - 0.43, z + 0.23, 2.4, 0.71, 2.01, '#847f7c');
      for (let j = 0; j < 3; j++)
        add('block', x + sign * 0.59, y - 0.25 - j * 0.13, z + 1.23 + j * 0.38, 2, 0.42, 0.45, '#756d67');
    }
    if (i === flights) {
      for (let j = 0; j < 9; j++)
        add(
          'joinery',
          x + sign * 0.7,
          y - 0.12,
          stairs.z + 0.24 + j * 0.38,
          1.62,
          0.25,
          0.36,
          j % 2 ? edge : oak,
        );
      for (const u of [x, outside]) {
        for (const v of [1.05, 2.31]) post(u, y - 0.21, stairs.z + v, 1.23, 0.17);
        beam([u, y - 0.31, z - 0.66], [u, y - 0.31, stairs.z + 0.24], 0.26);
        beam([u, y + 0.87, z - 0.68], [u, y + 0.87, stairs.z + 1.04], 0.14);
        beam([u, y + 0.42, z - 0.68], [u, y + 0.42, stairs.z + 1.04], 0.11);
      }
      break;
    }
    const [u, v, w] = landing(i + 1);
    for (const offset of [-0.68, 0.68]) {
      beam([x, y - 0.14, z + offset], [u, v - 0.14, w + offset], 0.36, shade, 0.21);
      beam([x, y + 0.87, z + offset], [u, v + 0.87, w + offset], 0.145, edge);
      beam([x, y + 0.39, z + offset], [u, v + 0.39, w + offset], 0.095, oak);
      for (let j = 1; j < 5; j++)
        post(x + ((u - x) * j) / 5, y + (rise * j) / 5 - 0.24, z + ((w - z) * j) / 5 + offset, 1.14, 0.11);
    }
    beam([x, y - 0.19, z], [u, v - 0.19, w], 0.21, iron, 1.23);
    for (let step = 0; step < 15; step++) {
      const t = (step + 0.5) / 15;
      add(
        'joinery',
        x + (u - x) * t,
        y + rise * t,
        z + (w - z) * t,
        run / 15 + 0.08,
        0.18,
        1.48,
        step % 3 === 0 ? edge : oak,
      );
    }
  }

  // The projecting frame keeps the ropes outside even the widest ice
  // buttress. The upper sheave and diagonal stays carry the suspended car.
  const x = 60,
    y = lift.y + 0.17,
    z = lift.z;
  const outreach = z + 6.94;
  add('joinery', x, y - 0.17, z + 2.35, 3.6, 0.34, 6.55, oak);
  for (let j = 0; j < 18; j++)
    add('joinery', x, y + 0.025, z - 0.75 + j * 0.355, 3.71, 0.084, 0.332, j % 4 ? edge : oak);
  for (const side of [-1, 1]) {
    const a = x + side * 1.33;
    beam([a, y - 0.38, z - 0.94], [a, y - 0.38, outreach + 0.34], 0.32, shade);
    beam([a, y - 0.48, z + 5.49], [a, y - 3.83, z + 0.94], 0.31);
    beam([a, y - 0.35, z + 3.1], [a, y - 4.18, z + 3.1], 0.28);
    beam([a, y - 3.92, z + 3.1], [a, y - 3.92, z + 0.71], 0.34, shade);
    beam([a, y + 0.07, z + 0.84], [a, y + 2.96, outreach], 0.28, oak);
    beam([a, y - 0.49, outreach - 0.11], [a, y + 2.92, outreach], 0.28, shade);
    beam([a, y + 2.86, outreach - 0.18], [a, y + 0.14, z + 4.84], 0.22, edge);
    beam([a, y - 0.22, z + 5.7], [a, y + 2.31, z + 5.7], 0.21, shade);
    post(a, y - 0.1, z + 1.54, 1.31, 0.34);
    beam([a, y + 0.02, z + 0.64], [a, y + 1.05, z + 1.54], 0.19, oak);
    beam([a, y + 0.02, z + 2.54], [a, y + 1.05, z + 1.54], 0.19, oak);
    for (let j = 0; j < 4; j++) post(x + side * 1.75, y, z + 0.1 + j * 1.73, 1.02);
    beam([x + side * 1.75, y + 0.97, z], [x + side * 1.75, y + 0.97, z + 5.4], 0.15, oak);
  }
  beam([x - 1.76, y + 2.97, outreach], [x + 1.76, y + 2.97, outreach], 0.36, shade);
  beam([x - 1.5, y - 0.33, z + 5.45], [x + 1.5, y - 0.33, z + 5.45], 0.38);
  beam([x - 1.54, y - 2.96, z + 3.09], [x + 1.54, y - 2.96, z + 3.09], 0.24, shade);
  beam([x - 1.85, y + 0.92, z + 1.54], [x + 1.85, y + 0.92, z + 1.54], 0.23, iron);
  add('round', x, y + 0.92, z + 1.54, 0.91, 2.66, 0.91, edge, 0, Math.PI / 2);
  for (let j = -5; j <= 5; j++)
    add('round', x + j * 0.162, y + 0.92, z + 1.54, 0.99, 0.116, 0.99, '#836345', 0, Math.PI / 2);
  const floor = y - (y - height(x, outreach)) * 0.42;
  for (const side of [-1, 1]) {
    const a = x + side * 0.81;
    add('round', a, y + 2.91, outreach, 0.77, 0.28, 0.77, iron, 0, Math.PI / 2);
    add('round', x + side * 1.22, y + 0.92, z + 1.54, 1.58, 0.18, 1.58, iron, 0, Math.PI / 2);
    for (let k = 0; k < 8; k++) {
      const angle = (k * Math.PI) / 4,
        u = x + 1.53 * side;
      beam(
        [u, y + 0.92, z + 1.54],
        [u, y + 0.92 + 1.01 * Math.sin(angle), z + 1.54 + 1.01 * Math.cos(angle)],
        0.11,
        edge,
      );
    }
    beam([a, y + 1.22, z + 1.54], [a, y + 3.23, outreach], 0.074, iron);
    beam([a, y + 3.18, outreach + 0.29], [a, floor + 3.52, outreach + 0.29], 0.094, iron);
    for (const s of [-1, 1]) {
      beam([a, floor + 3.62, outreach + 0.29], [a, floor + 2.45, outreach + s * 0.93], 0.103, iron);
      post(a, floor, outreach + s * 0.93, 2.52, 0.16);
    }
    for (let j = -2; j <= 2; j++) {
      post(x + j * 0.29, floor, outreach + side * 0.93, 2.37, 0.068);
      post(a, floor, outreach + j * 0.31, 2.37, 0.068);
    }
    beam([a, floor + 0.12, outreach - 0.86], [a, floor + 2.3, outreach + 0.86], 0.103, edge);
  }
  for (const k of [0, 0.36, 2.4])
    add('joinery', x, floor + k, outreach, 2.01, 0.22, 2.2, k === 0.36 ? edge : shade);
  for (const side of [-1, 1]) {
    beam(
      [x - 0.88, floor + 1.21, outreach + side * 0.97],
      [x + 0.88, floor + 1.21, outreach + side * 0.97],
      0.096,
      iron,
    );
    add('block', x + side * 0.81, floor - 0.16, outreach, 0.28, 0.31, 2.22, '#3e3532');
  }
  add('joinery', x, floor + 2.56, outreach, 2.06, 0.1, 2.24, snow);

  // The tunnel mouth is set back between stone cheeks, at the head of
  // the road. Keep the foot of the stair and the cage landing clear.
  const gate = 64.15,
    footing = height(gate, z + 5.7);
  add('block', gate, footing + 1.72, z + 4.19, 4.05, 4.88, 3.7, '#42444b');
  add('vault', gate, footing + 3.3, z + 5.61, 3.85, 1.74, 1.86, '#73727a');
  add('joinery', gate, footing + 1.47, z + 6.08, 2.98, 3.23, 0.23, '#201c1d');
  for (let j = -4; j <= 4; j++) {
    const rise = 2.5 + 1.12 * Math.sqrt(1 - (j / 4.37) ** 2);
    add('joinery', gate + j * 0.299, footing + rise * 0.5, z + 6.17, 0.27, rise, 0.18, j % 3 ? shade : oak);
  }
  for (const hand of [-1, 1]) {
    const u = gate + 1.76 * hand;
    add('block', u, footing + 1.05, z + 5.7, 0.71, 2.94, 1.86, '#59575c');
    add('block', u, footing + 2.4, z + 5.7, 0.85, 0.25, 2.07, '#787170');
    for (let j = 0; j < 2; j++) {
      add('joinery', gate + hand * 0.73, footing + 0.77 + j * 1.42, z + 6.29, 1.31, 0.16, 0.11, iron);
    }
    add('joinery', u, footing + 2.85, z + 6.74, 0.37, 0.67, 0.43, shade);
    add('pane', u, footing + 2.85, z + 6.97, 0.25, 0.47, 0.08, '#f8a14e');
    add('hip', u, footing + 3.32, z + 6.8, 0.63, 0.33, 0.68, iron);
  }
  add('block', gate, footing + 4.22, z + 5.16, 4.31, 0.31, 3.18, snow);

  // Snow-covered sentry shelters along the top read as small accents
  // against the unbroken ice. The wall itself remains open for patrols.
  for (const u of [8, 39, 54, 88, 109]) {
    const at = crest(u);
    if (!at) continue;
    const { y, z } = at;
    add('joinery', u, y + 0.04, z, 3.29, 0.38, 2.78, shade);
    add('joinery', u, y + 0.86, z, 2.54, 1.74, 1.95, oak);
    add('joinery', u, y + 0.85, z + 0.985, 0.79, 1.48, 0.08, iron);
    add('pediment', u, y + 2.09, z, 2.55, 1.02, 1.98, oak);
    add('gable', u, y + 2.13, z, 3.17, 1.1, 2.67, '#524846');
    add('joinery', u, y + 2.67, z, 3.22, 0.13, 0.22, snow);
    add('pane', u + 0.76, y + 1.07, z + 0.987, 0.34, 0.51, 0.063, '#df9351');
    add('joinery', u + 0.76, y + 1.05, z + 1.05, 0.43, 0.065, 0.06, shade);
    add('block', u + 0.81, y + 2.28, z - 0.3, 0.33, 1.39, 0.42, shade);
    for (const s of [-1, 1]) post(u + s * 1.18, y, z + 0.97, 1.82);
  }
  for (let u = -23; u < 145; u += 2.7) {
    const a = crest(u),
      b = crest(u + 2.7);
    if (!a || !b) continue;
    post(u, a.y - 0.06, a.z - 1.04, 0.84, 0.098);
    beam([u, a.y + 0.69, a.z - 1.04], [u + 2.7, b.y + 0.69, b.z - 1.04], 0.096, shade);
  }
}
