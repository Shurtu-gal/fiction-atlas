import { portal, shade, type Masonry, type SiteArchitecture } from '../../assets/architecture/structure.ts';
import type { SitePlan } from '../../engine/series/site-plan.ts';
import type { Vertex } from '../../assets/architecture/facades.ts';
import { turret } from '../../assets/architecture/turret.ts';

const tau = 2 * Math.PI;
const bronze = 0x4a786b,
  verdigris = 0x668e77,
  dark = 0x2b4540,
  rim = 0x91a284,
  brass = 0xba9961;
type Level = [u: number, y: number, v: number, rx: number, rz: number];

// Local front faces the open sea. The two feet have independent sills on
// the charted islands. Nothing joins their plinths across the passage.
function titan({ ground, add, height }: Masonry, [, x, z, w, d, h, turn = 0]: SitePlan['pieces'][number]) {
  const yaw = (-turn * Math.PI) / 180,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const at = (u: number, v: number): [number, number] => [
    x + c * w * u + s * d * v,
    z - s * w * u + c * d * v,
  ];
  const base = Math.max(height(...at(-0.36, 0)), height(...at(0.36, 0)));
  const p = (u: number, y: number, v: number): Vertex => {
    const [a, b] = at(u, v);
    return [a, base + h * y, b];
  };
  function loft(levels: Level[], ink: number, n = 16) {
    const ring = ([u, y, v, rx, rz]: Level, i: number) =>
      p(u + rx * Math.sin((i * tau) / n), y, v + rz * Math.cos((i * tau) / n));
    for (let j = 1; j < levels.length; j++) {
      const a = levels[j - 1],
        b = levels[j];
      for (let i = 0; i < n; i++) {
        const first = shade('#' + ink.toString(16), 0.73 + 0.13 * Math.sin(i * 5.62)).getHex();
        ground.shadedPanel(first, ink, ring(a, i), ring(a, i + 1), ring(b, i + 1), ring(b, i));
      }
    }
    for (const edge of [levels[0], levels.at(-1)!]) {
      const center = p(edge[0], edge[1], edge[2]);
      for (let i = 0; i < n; i++) ground.panel(ink, center, ring(edge, i), ring(edge, i + 1));
    }
  }
  for (const sign of [-1, 1]) {
    const u = 0.36 * sign,
      v = sign * 0.031;
    const lo = (height(...at(u, 0)) - base - 0.56) / h;
    loft(
      [
        [u, lo, v, 0.104, 0.309],
        [u, 0.022, v, 0.107, 0.31],
        [u, 0.039, v, 0.098, 0.28],
      ],
      0x505752,
      8,
    );
    loft(
      [
        [u, 0.039, v + 0.051, 0.07, 0.218],
        [u, 0.066, v + 0.046, 0.062, 0.19],
        [u, 0.099, v, 0.043, 0.12],
        [0.304 * sign, 0.182, v - 0.022, 0.074, 0.138],
        [0.247 * sign, 0.269, v, 0.063, 0.124],
        [0.22 * sign, 0.292, v + 0.026, 0.071, 0.136],
        [0.146 * sign, 0.397, 0, 0.099, 0.166],
        [0.112 * sign, 0.479, 0, 0.094, 0.162],
      ],
      bronze,
    );
    loft(
      [
        [0.258 * sign, 0.236, v, 0.078, 0.16],
        [0.246 * sign, 0.252, v, 0.078, 0.158],
      ],
      rim,
    );
    loft(
      [
        [0.224 * sign, 0.272, v + 0.11, 0.071, 0.068],
        [0.219 * sign, 0.311, v + 0.084, 0.059, 0.06],
      ],
      verdigris,
    );
    for (let j = 0; j < 3; j++) {
      const a = 0.339 - 0.056 * j;
      loft(
        [
          [sign * a, 0.101 + 0.073 * j, v, 0.065, 0.138],
          [sign * (a - 0.005), 0.116 + 0.073 * j, v, 0.066, 0.14],
        ],
        dark,
      );
    }
  }
  loft(
    [
      [0, 0.424, 0, 0.218, 0.278],
      [0, 0.51, 0, 0.137, 0.223],
      [0, 0.607, 0, 0.163, 0.229],
      [0, 0.707, 0, 0.235, 0.286],
      [0, 0.765, 0, 0.201, 0.239],
      [0, 0.781, 0, 0.086, 0.157],
      [0, 0.862, 0, 0.073, 0.132],
    ],
    bronze,
    24,
  );
  for (let j = 0; j < 26; j++) {
    const pleat = (i: number, r: number, y: number) =>
      p(r * Math.sin((i * tau) / 26), y, r * 1.54 * Math.cos((i * tau) / 26));
    const y = 0.377 + 0.036 * Math.cos((j * tau) / 13) ** 2;
    ground.shadedPanel(
      j % 2 ? dark : bronze,
      verdigris,
      pleat(j, 0.264, y),
      pleat(j + 0.92, 0.264, y),
      pleat(j + 0.92, 0.159, 0.502),
      pleat(j, 0.159, 0.502),
    );
  }
  for (const y of [0.497, 0.536])
    loft(
      [
        [0, y, 0, 0.167, 0.255],
        [0, y + 0.017, 0, 0.161, 0.244],
      ],
      rim,
      24,
    );
  // Layered pauldrons, shield arm and upraised sword arm.
  for (const sign of [-1, 1]) {
    loft(
      [
        [sign * 0.215, 0.686, 0, 0.09, 0.183],
        [sign * 0.215, 0.747, 0, 0.104, 0.21],
        [sign * 0.215, 0.793, 0, 0.08, 0.175],
        [sign * 0.202, 0.807, 0, 0.037, 0.115],
      ],
      verdigris,
    );
    loft(
      [
        [sign * 0.215, 0.691, 0, 0.096, 0.211],
        [sign * 0.215, 0.711, 0, 0.107, 0.222],
      ],
      rim,
    );
  }
  loft(
    [
      [0.215, 0.744, 0, 0.064, 0.147],
      [0.296, 0.609, 0.138, 0.062, 0.129],
      [0.316, 0.596, 0.25, 0.052, 0.092],
      [0.322, 0.636, 0.382, 0.051, 0.093],
    ],
    bronze,
  );
  loft(
    [
      [-0.21, 0.694, 0, 0.078, 0.172],
      [-0.34, 0.803, 0.025, 0.073, 0.162],
      [-0.399, 0.849, 0.084, 0.056, 0.129],
      [-0.473, 0.926, 0.159, 0.068, 0.136],
      [-0.536, 0.996, 0.21, 0.043, 0.095],
    ],
    bronze,
  );
  loft(
    [
      [-0.446, 0.889, 0.141, 0.081, 0.16],
      [-0.462, 0.907, 0.153, 0.081, 0.16],
    ],
    rim,
  );
  loft(
    [
      [-0.557, 0.973, 0.215, 0.066, 0.132],
      [-0.565, 1.035, 0.244, 0.054, 0.124],
    ],
    verdigris,
    9,
  );
  loft(
    [
      [-0.506, 0.941, 0.18, 0.021, 0.051],
      [-0.621, 1.07, 0.279, 0.021, 0.05],
    ],
    brass,
    8,
  );
  loft(
    [
      [-0.615, 1.065, 0.27, 0.045, 0.078],
      [-0.677, 1.126, 0.31, 0.036, 0.057],
      [-0.718, 1.168, 0.36, 0.015, 0.043],
    ],
    rim,
    6,
  );
  add('joinery', ...p(-0.61, 1.064, 0.285), 0.203 * w, 0.028 * h, 0.098 * d, '#a48959', yaw, 0.52);
  const shield = (a: number, r: number, lift: number) =>
    p(0.327 + r * Math.cos(a), 0.588 + ((r * w) / h) * Math.sin(a), 0.473 + 0.5 * r * Math.cos(a) + lift);
  for (let j = 0; j < 32; j++) {
    const a = (j * tau) / 32,
      b = ((j + 1) * tau) / 32;
    ground.panel(
      dark,
      shield(a, 0.205, 0),
      shield(b, 0.205, 0),
      shield(b, 0.205, -0.067),
      shield(a, 0.205, -0.067),
    );
    for (const [r, q, u, v, ink] of [
      [0.205, 0.184, 0, 0.006, rim],
      [0.184, 0.068, 0.006, 0.07, bronze],
      [0.068, 0.022, 0.07, 0.147, brass],
    ]) {
      ground.shadedPanel(dark, ink, shield(a, r, u), shield(b, r, u), shield(b, q, v), shield(a, q, v));
    }
    ground.panel(brass, shield(a, 0.022, 0.147), shield(b, 0.022, 0.147), shield(0, 0, 0.156));
  }
  loft(
    [
      [0, 0.804, 0.04, 0.045, 0.115],
      [0, 0.86, 0.045, 0.088, 0.193],
      [0, 0.931, 0.016, 0.099, 0.207],
    ],
    dark,
  );
  loft(
    [
      [0, 0.884, 0, 0.115, 0.251],
      [0, 0.905, 0, 0.121, 0.259],
      [0, 0.963, 0, 0.093, 0.208],
      [0, 0.994, 0, 0.041, 0.106],
    ],
    verdigris,
  );
  for (const sign of [-1, 1]) {
    loft(
      [
        [sign * 0.073, 0.808, 0.149, 0.028, 0.041],
        [sign * 0.083, 0.898, 0.141, 0.037, 0.102],
      ],
      bronze,
      8,
    );
    loft(
      [
        [sign * 0.072, 0.935, 0, 0.042, 0.121],
        [sign * 0.125, 0.99, -0.06, 0.026, 0.081],
        [sign * 0.129, 1.022, -0.096, 0.006, 0.021],
      ],
      rim,
      7,
    );
    add('joinery', ...p(sign * 0.042, 0.876, 0.224), w * 0.04, 0.34, 0.21, '#fac475', yaw);
  }
  loft(
    [
      [0, 0.842, 0.241, 0.018, 0.044],
      [0, 0.911, 0.221, 0.013, 0.031],
    ],
    rim,
    6,
  );
}

export const braavos: SiteArchitecture = {
  build(plan, kit) {
    const pieces = plan.pieces.filter((piece) => {
      const [kind, x, z, w, d, h] = piece;
      if (kind === 'statue') titan(kit, piece);
      else if (kind === 'tower') turret(kit, x, z, w, h, '#a1ac99', undefined);
      else if (kind === 'dome') {
        const y = kit.height(x, z);
        for (let i = 0; i < 10; i++) {
          const a = (i * tau) / 10,
            u = x + Math.sin(a) * w * 0.48,
            v = z + Math.cos(a) * w * 0.48;
          portal({ ...kit, height: () => y - 0.24 }, u, v, a, w * 0.32, 0.63, h * 0.32, h * 0.26, '#d6cdad');
        }
        kit.add('round', x, y + h * 0.582, z, w * 1.08, 0.25, w * 1.08, '#ccc19c');
        // The two taller domes take ribs and a lantern, while the
        // lower drums across the bridges keep a continuous copper skin.
        if (h > w) {
          const rib = (angle: number, t: number): Vertex => [
            x + w * 0.541 * Math.sin(angle) * Math.cos(t),
            y + 0.03 + h * (0.59 + 0.397 * Math.sin(t)),
            z + d * 0.541 * Math.cos(angle) * Math.cos(t),
          ];
          for (let j = 0; j < 12; j++) {
            const a = (tau * j) / 12;
            for (let k = 0; k < 8; k++) {
              const t = k * 0.18,
                b = t + 0.18;
              kit.ground.panel(brass, rib(a, t), rib(a + 0.049, t), rib(a + 0.049, b), rib(a, b));
            }
          }
          kit.add('round', x, y + h, z, w * 0.18, h * 0.18, w * 0.18, '#eee1b9');
          kit.add('peak', x, y + h * 1.15, z, w * 0.24, h * 0.16, w * 0.24, '#387269');
        }
        return true;
      } else return true;
      return false;
    });
    const groups: SitePlan['groups'] = plan.groups?.map(([kind, outline, count, size, tint], i) =>
      kind === 'house'
        ? [
            i % 2 ? 'rowhouse' : 'house',
            outline,
            count + 3,
            size * 0.68,
            ['#66483d', '#587068', '#73584a', '#446460'][i % 4],
          ]
        : [kind, outline, count, size, tint],
    );
    return { ...plan, pieces, groups, colors: { ...plan.colors, roof: '#428182' } };
  },
};
