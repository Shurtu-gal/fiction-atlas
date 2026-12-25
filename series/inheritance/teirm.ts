import { portal, type Masonry, type SiteArchitecture } from '../../assets/architecture/structure.ts';
import { turret } from '../../assets/architecture/turret.ts';
import { boardwalks } from '../../engine/terrain/boardwalk.ts';
import type { SitePlan } from '../../engine/series/site-plan.ts';

const limestone = '#d4d1bc',
  eave = '#33464c',
  copper = '#437575',
  wood = '#593e2e';
const coping = '#dcd0af',
  door = '#32352e';

function merchantBlock(kit: Masonry, piece: SitePlan['pieces'][number], index: number) {
  const [, x, z, w, d, h, , slate = '#667783'] = piece;
  const frontage = x > 68 && z > 35 && z < 46 ? -Math.PI / 2 : 0;
  const c = Math.cos(frontage),
    s = Math.sin(frontage);
  const across = frontage ? d : w,
    deep = frontage ? w : d;
  const base = kit.height(x, z),
    front = deep / 2;
  const put = (
    shape: Parameters<Masonry['add']>[0],
    u: number,
    y: number,
    v: number,
    width: number,
    rise: number,
    length: number,
    tint: string,
  ) => kit.add(shape, x + c * u + s * v, base + y, z - s * u + c * v, width, rise, length, tint, frontage);
  const divided = across >= 5.5;
  const paint = ['#b4aa91', '#d0bea1', '#c8c5b2', '#abae9e', '#c4ad92'];
  const shutter = ['#425b64', '#596959', '#596873', '#755046'];
  const storeys = h > 5.05 ? 3 : h > 3.1 ? 2 : 1;
  const width = across / (divided ? 2 : 1);
  for (let i = 0; i < (divided ? 2 : 1); i++) {
    const u = divided ? (i - 0.5) * width : 0;
    const tone = paint[(index + i * 2) % paint.length],
      trim = shutter[(index + i) % shutter.length];
    const top = h + (divided ? ((i + index) % 2 === 0 ? 0.52 : -0.28) : 0.1);
    put('block', u, (top - 0.68) / 2, 0, width - 0.045, top + 0.68, deep, tone);
    put('block', u, 0.2, 0, width + 0.025, 0.47, deep + 0.11, '#9c967f');
    put('shingle', u, top + 0.04, 0, width - 0.24, 0.17, deep - 0.24, slate);
    // Slate terraces have raised coping, with separate heights at party walls.
    for (const side of [-1, 1]) {
      put('block', u + side * (width * 0.5 - 0.105), top + 0.25, 0, 0.21, 0.49, deep + 0.1, coping);
      put('block', u, top + 0.25, side * (front - 0.1), width - 0.26, 0.49, 0.2, coping);
    }
    const chimneyEnd = (i + index) % 2 === 0 ? 0.31 : -0.26;
    put('block', u + width * chimneyEnd, top + 0.41, -front * 0.56, 0.41, 0.77, 0.44, tone);
    put('shingle', u + width * chimneyEnd, top + 0.83, -front * 0.56, 0.53, 0.14, 0.56, slate);
    for (const side of [-1, 1]) {
      for (let floor = 1; floor < storeys; floor++) {
        for (const window of [-0.23, 0.23]) {
          const bay = u + window * width,
            y = ((floor + 0.64) * top) / storeys,
            v = side * (front + 0.04);
          put('joinery', bay, y, v, 0.31, 0.56, 0.09, eave);
          put('joinery', bay - 0.24, y, v, 0.135, 0.57, 0.1, trim);
          put('joinery', bay + 0.24, y, v, 0.135, 0.57, 0.1, trim);
          put('block', bay, y - 0.31, v, 0.63, 0.125, 0.23, coping);
        }
      }
    }
    const shop = divided && (z >= 42 || frontage !== 0);
    put(
      'joinery',
      u,
      shop ? 0.73 : 0.62,
      front + 0.045,
      shop ? width * 0.63 : 0.66,
      shop ? 1.29 : 1.11,
      0.12,
      door,
    );
    put('block', u, shop ? 1.44 : 1.23, front + 0.075, shop ? width * 0.75 : 0.91, 0.14, 0.22, coping);
    put('block', u, 0.08, front + 0.18, shop ? width * 0.69 : 1, 0.15, 0.44, coping);
    if (shop && (index + i) % 3 === 0) {
      const projecting = 0.59;
      put('joinery', u, 1.54, front + projecting * 0.55, width * 0.83, 0.08, projecting, trim);
      put('joinery', u, 1.43, front + projecting * 0.99, width * 0.83, 0.2, 0.08, trim);
    }
  }
  for (const side of [-1, 1]) {
    const u = side * (across / 2 + 0.055);
    for (const v of [-deep * 0.22, deep * 0.22]) {
      const y = h > 3.1 ? h * 0.64 : h * 0.48;
      put('joinery', u, y, v, 0.135, 0.61, 0.42, eave);
      put('block', u, y - 0.34, v, 0.24, 0.13, 0.65, coping);
    }
  }
}

// A low, moored coastal trader, with the sail furled across its yard.
function coaster({ add, stone, dry }: Masonry, x: number, z: number, half: number) {
  const breadth = half * 0.27;
  if ([-1, 0, 1].some((end) => [-1, 1].some((side) => dry(x + half * end, z + breadth * side) > -0.25)))
    return;
  const rim = [
    [x - half, z],
    [x - half * 0.52, z - breadth],
    [x + half * 0.43, z - breadth * 0.93],
    [x + half, z],
    [x + half * 0.52, z + breadth * 0.88],
    [x - half * 0.49, z + breadth],
  ];
  for (const [i, [a, b]] of rim.entries()) {
    const [u, v] = rim[(i + 1) % rim.length],
      upper = i % 3 === 1 ? 0.59 : 0.76;
    stone.panel(
      0x5c3e31,
      [a, -0.45, z + (b - z) * 0.67],
      [u, -0.45, z + (v - z) * 0.67],
      [u, upper, v],
      [a, upper, b],
    );
    stone.panel(0x846447, [x, 0.49, z], [a, 0.49, b], [u, 0.49, v]);
    const yaw = -Math.atan2(v - b, u - a);
    add(
      'joinery',
      (a + u) * 0.5,
      upper,
      (b + v) * 0.5,
      Math.hypot(u - a, v - b) + 0.045,
      0.13,
      0.11,
      '#422c22',
      yaw,
    );
  }
  const mast = half + 1.37;
  add('joinery', x, mast * 0.5, z, 0.16, mast, 0.16, wood);
  add('joinery', x, mast - 0.57, z, 0.11, 0.12, breadth * 3.17, wood);
  add('round', x, mast - 0.61, z, 0.23, breadth * 2.72, 0.24, '#bea97c', Math.PI / 2, Math.PI / 2);
  add('joinery', x - half * 0.48, 0.6, z, half * 0.42, 0.24, breadth * 0.9, '#725a43');
  for (const end of [-1, 1]) {
    const rise = mast - 1.06,
      run = half * 0.89;
    add(
      'round',
      x + end * run * 0.5,
      0.59 + rise * 0.5,
      z,
      0.056,
      Math.hypot(rise, run),
      0.056,
      '#856c50',
      0,
      -end * Math.atan2(run, rise),
    );
  }
}

function waterfront(kit: Masonry, plan: SitePlan) {
  const { add, height } = kit;
  const decks = boardwalks(plan.paths, height);
  for (const [run, deck] of decks) {
    const [, [[x, z], [endX, endZ]], width] = run;
    const yaw = Math.atan2(z - endZ, endX - x);
    const length = Math.hypot(endX - x, endZ - z),
      dx = (endX - x) / length,
      dz = (endZ - z) / length;
    // Stone landings receive the first pair of timber stringers. They leave
    // the arms of the inlet open and stay below the existing walking grade.
    add(
      'block',
      x + dx * 0.9,
      (deck - 0.39 - 0.59) / 2,
      z + dz * 0.9,
      2.5,
      deck + 0.2,
      width + 0.46,
      '#a9a08b',
      yaw,
    );
    add('block', x + dx * 0.88, deck - 0.38, z + dz * 0.88, 2.58, 0.21, width + 0.58, coping, yaw);
    for (const sign of [-1, 1]) {
      const cross = width * 0.31 * sign,
        u = x + dx * 3.25 - dz * cross,
        v = z + dz * 3.25 + dx * cross;
      if (width > 2.5) continue; // clear the landing from the sea gate
      add('round', u, deck + 0.26, v, 0.56, 0.53, 0.56, '#816443');
      add('joinery', u, deck + 0.53, v, 0.53, 0.08, 0.52, '#684b35');
    }
  }
  if (!decks.size) return;
  // Salt-worn buttresses tie the outer curtain into the headland, clear of
  // the quay opening. End the lighter cap just below the wall walk.
  for (const z of [33, 39.3, 44.4]) {
    const x = 41 + ((48 - z) * 2) / 19 - 1.15;
    const footing = height(x - 0.72, z) - 0.46,
      crown = height(x + 1.15, z) + 3.74;
    add('block', x, (footing + crown) / 2, z, 1.55, crown - footing, 1.13, '#a89f8b');
    add('block', x - 0.27, (footing + crown - 0.92) / 2, z, 1.65, crown - 0.92 - footing, 1.48, '#a49a86');
    add('block', x, crown, z, 1.7, 0.21, 1.26, coping);
  }
  coaster(kit, 17.4, 48.05, 3.75);
  coaster(kit, 18.3, 56.6, 2.85);
}

// Keep the surveyed walls and the two gate lanes. The beacon occupies the
// paired tower and light anchors on the north side of the harbour castle.
export const teirm: SiteArchitecture = {
  finishes: { roof: 'roof-slate' },
  build(plan, kit) {
    const { height, add } = kit;
    for (const [x, z, yaw, width] of [
      [41, 52.5, Math.PI / 2, 6.11],
      [62.5, 68, 0, 6.34],
    ]) {
      const y = portal(kit, x, z, yaw, width, 2.41, 2.83, 2.34, limestone);
      add('block', x, y + 0.58, z, width, 1.16, 2.43, limestone, yaw);
      add('hip', x, y + 1.81, z, width + 0.39, 1.67, 2.81, copper, yaw);
    }
    waterfront(kit, plan);
    let index = 0;
    const pieces = plan.pieces.filter((piece) => {
      const [kind, x, z, w, d, h] = piece;
      const base = height(x, z);
      if (kind === 'rowhouse') {
        merchantBlock(kit, piece, index++);
      } else if (kind === 'keep') {
        const top = base + h * 0.87;
        add('block', x, (base + top - 1.24) * 0.5, z, w, top - base + 1.24, d, limestone);
        add('block', x, top, z, w + 0.58, 0.44, d + 0.55, '#dfd8c9');
        add('hip', x, top + 1.47, z, w + 0.5, 2.7, d + 0.62, eave);
        for (let i = -3; i <= 3; i++) {
          const u = x + i * 1.76;
          add('joinery', u, top - 1.74, z + d * 0.5, 0.73, 1.76, 0.19, eave);
          add('block', u, top - 2.74, z + d * 0.5, 0.95, 0.21, 0.54, '#e5dac5');
          const arch = portal(kit, u, z + d * 0.5 + 0.51, 0, 1.77, 1.48, 2.26, 1.51, '#c2bca6');
          add('block', u, arch + 0.22, z + d * 0.5 + 0.51, 1.79, 0.46, 1.77, limestone);
        }
      } else if (kind === 'tower') {
        if (x === 81 && z === 22) {
          if (w < 4) return false;
          const top = turret(kit, x, z, w * 0.82, h - 1, limestone, undefined);
          add('round', x, top + 1.29, z, 2.75, 2.53, 2.75, '#ffd893');
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            add(
              'joinery',
              x + 1.52 * Math.sin(a),
              top + 1.39,
              z + 1.52 * Math.cos(a),
              0.19,
              2.81,
              0.19,
              wood,
              a,
            );
          }
          add('peak', x, top + 3.58, z, 4.51, 2.22, 4.51, copper);
          add('joinery', x, top + 4.78, z, 0.12, 1.92, 0.12, '#d39a42');
        } else turret(kit, x, z, w, h, limestone, h > 9 ? copper : undefined, 0.77);
      } else return true;
      return false;
    });
    return { ...plan, pieces };
  },
};
