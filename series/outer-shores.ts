import type { LandCover } from '../engine/terrain/cover.ts';
import { paperNoise } from '../engine/terrain/engraving.ts';
import type { Crest } from '../engine/terrain/chart-relief.ts';
import type { WaterFeature, WaterPoint } from '../engine/terrain/water.ts';

// Illustrative continuations in registered chart units. Each path replaces
// one run of frame vertices, in coast winding order. Keep the two surveyed
// end points. Close the fill beyond the horizon, never across visible land.
type Run = readonly WaterPoint[];
const extensions: Record<string, readonly Run[]> = {
  'western-coast': [
    // Northern arm of the Spine and the opening beyond the skerries.
    [
      [281, -9],
      [301, -24],
      [307, -37],
      [304, -44],
      [316, -57],
      [323, -88],
      [311, -121],
      [279, -154],
      [242, -125],
      [223, -93],
      [214, -71],
      [219, -49],
      [234, -41],
      [228, -30],
      [246, -16],
    ],
    // Beor high country, eastern plains and northern forest.
    [
      [546, 611],
      [545, 621],
      [554, 629],
      [555, 647],
      [568, 661],
      [589, 668],
      [587, 682],
      [605, 703],
      [621, 754],
      [608, 825],
      [634, 1060],
      [1460, 1060],
      [1460, -460],
      [318, -460],
      [351, -201],
      [365, -131],
      [340, -74],
      [337, -46],
      [352, -34],
      [355, -17],
      [367, -11],
    ],
  ],
  westlands: [
    [
      [489, 615],
      [484, 627],
      [472, 636],
      [475, 645],
      [493, 648],
      [519, 640],
      [532, 644],
      [529, 656],
      [513, 671],
      [506, 686],
      [514, 696],
      [506, 717],
      [474, 731],
      [459, 763],
      [466, 808],
      [424, 1060],
      [1460, 1060],
      [1460, -460],
      [88, -460],
      [142, -168],
      [152, -127],
      [175, -109],
      [212, -96],
      [211, -85],
      [241, -83],
      [265, -61],
      [275, -43],
      [269, -27],
      [287, -16],
    ],
  ],
  'northern-mainland': [
    [
      [62, -12],
      [65, -19],
      [49, -28],
      [39, -43],
      [11, -51],
      [-8, -89],
      [-40, -132],
      [-74, -460],
      [317, -460],
      [261, -134],
      [272, -89],
      [249, -58],
      [231, -47],
      [239, -36],
      [227, -23],
      [231, -12],
    ],
  ],
  'eastern-shore': [
    [
      [1010, 246],
      [1026, 244],
      [1037, 232],
      [1058, 226],
      [1065, 230],
      [1086, 224],
      [1103, 227],
      [1120, 215],
      [1150, 219],
      [1183, 195],
      [1460, 186],
      [1460, 458],
      [1191, 474],
      [1146, 481],
      [1123, 476],
      [1101, 491],
      [1090, 489],
      [1075, 503],
      [1059, 499],
      [1041, 514],
      [1022, 509],
      [1013, 517],
    ],
  ],
  'sothoryos-shore': [
    [
      [648, 615],
      [663, 629],
      [656, 654],
      [665, 665],
      [677, 669],
      [693, 692],
      [701, 729],
      [739, 775],
      [755, 1060],
      [480, 1060],
      [460, 765],
      [475, 707],
      [460, 671],
      [473, 648],
      [470, 630],
      [483, 619],
      [494, 616],
    ],
  ],
  'southeast-outer-shore': [
    [
      [1012, 544],
      [1028, 540],
      [1044, 543],
      [1053, 535],
      [1071, 537],
      [1080, 530],
      [1109, 535],
      [1124, 522],
      [1165, 533],
      [1193, 518],
      [1460, 512],
      [1460, 1060],
      [777, 1060],
      [789, 743],
      [817, 698],
      [825, 671],
      [820, 662],
      [829, 637],
      [842, 631],
      [847, 617],
    ],
  ],
};

// Quadratic arcs with finer inlets on the visible stretches. Pin both
// ends so the last surveyed segment keeps its exact position and direction.
function continuation(start: WaterPoint, controls: Run, end: WaterPoint) {
  const path = [start, ...controls, end];
  const points: WaterPoint[] = [];
  for (let i = 1; i < path.length - 1; i++) {
    const [x, z] = path[i],
      prev = path[i - 1],
      next = path[i + 1];
    const ax = i === 1 ? prev[0] : (prev[0] + x) / 2,
      az = i === 1 ? prev[1] : (prev[1] + z) / 2;
    const bx = i === path.length - 2 ? next[0] : (next[0] + x) / 2,
      bz = i === path.length - 2 ? next[1] : (next[1] + z) / 2;
    const span = Math.hypot(bx - ax, bz - az),
      count = Math.max(4, Math.min(60, Math.ceil(span)));
    for (let j = i === 1 ? 1 : 0; j < count; j++) {
      const t = j / count,
        u = 1 - t;
      const a = u * u * ax + 2 * t * u * x + t * t * bx,
        b = u * u * az + 2 * t * u * z + t * t * bz;
      const gap = Math.max(-a, -b, a - 1000, b - 600);
      const grain =
        paperNoise(a * 0.12, b * 0.14) +
        0.46 * paperNoise(a * 0.37, b * 0.43) +
        0.22 * paperNoise(a * 0.78, b * 0.82);
      const offset = (Math.min(3.6, span * 0.2, gap * 0.73) * grain) / Math.max(1, span);
      points.push([a + (bz - az) * offset, b - (bx - ax) * offset]);
    }
  }
  return points;
}

function onFrame([x, z]: WaterPoint) {
  return x === 0 || x === 1000 || z === 0 || z === 600;
}

export function openCoast(feature: WaterFeature): WaterFeature {
  const runs = extensions[feature.id],
    g = feature.geometry;
  if (!runs || feature.kind !== 'coast' || g.type !== 'polygon') return feature;
  const [rim, ...holes] = g.rings;
  // Rotate the cyclic polygon to a surveyed point. Some closures go
  // through the first vertex, and a single point may just touch the edge.
  const first = rim.findIndex((p) => !onFrame(p));
  const path = rim.slice(first).concat(rim.slice(0, first));
  const result: WaterPoint[] = [];
  let run = 0;
  for (let i = 0; i < path.length; i++) {
    result.push(path[i]);
    if (!onFrame(path[i]) || !path[i + 1] || !onFrame(path[i + 1])) continue;
    const next = runs[run++];
    if (!next) throw Error('Unexpected sheet edge on ' + feature.id);
    const start = path[i];
    while (path[i + 2] && onFrame(path[i + 2])) i++;
    result.push(...continuation(start, next, path[i + 1]));
  }
  if (run !== runs.length) throw Error('Missing sheet edge on ' + feature.id);
  return { ...feature, geometry: { type: 'polygon', rings: [result, ...holes] } };
}

// Continue broad climate zones, allowing the same treeline and snow
// shading on both sides instead of pulling the last pixel out to the edge.
export const outerCover: Record<string, LandCover[]> = {
  inheritance: [
    {
      kind: 'forest',
      points: [
        [325, -190],
        [1210, -190],
        [1180, 155],
        [1054, 134],
        [986, 86],
        [969, 22],
        [716, 16],
        [394, 28],
        [373, -27],
      ],
    },
    {
      kind: 'steppe',
      points: [
        [948, 276],
        [1108, 183],
        [1210, 251],
        [1138, 389],
        [1000, 364],
      ],
    },
  ],
  'middle-earth': [
    {
      kind: 'tundra',
      points: [
        [91, -190],
        [1200, -180],
        [1200, 126],
        [990, 59],
        [841, 34],
        [583, 36],
        [294, 30],
        [215, -30],
      ],
    },
    {
      kind: 'steppe',
      points: [
        [954, 357],
        [1104, 264],
        [1195, 374],
        [1189, 741],
        [737, 739],
        [583, 683],
        [520, 581],
        [751, 577],
      ],
    },
  ],
  asoiaf: [
    {
      kind: 'tundra',
      points: [
        [-90, -205],
        [362, -205],
        [302, 10],
        [217, 24],
        [110, 26],
        [37, 16],
      ],
    },
    {
      kind: 'forest',
      points: [
        [418, 647],
        [508, 577],
        [625, 574],
        [709, 623],
        [770, 777],
        [405, 772],
      ],
    },
    {
      kind: 'forest',
      points: [
        [789, 740],
        [859, 578],
        [1041, 568],
        [1150, 494],
        [1210, 777],
      ],
    },
    {
      kind: 'desert',
      points: [
        [969, 321],
        [1095, 290],
        [1168, 338],
        [1095, 399],
        [960, 416],
      ],
    },
    {
      kind: 'forest',
      points: [
        [964, 251],
        [1037, 216],
        [1128, 225],
        [1081, 268],
        [993, 309],
        [964, 285],
      ],
    },
  ],
};

// Short extensions of the last visible divides. They carry no names, sites
// or chronology. Beyond this band only the general land colour remains.
export const outerRanges: Record<string, Crest[]> = {
  inheritance: [
    {
      points: [
        [265, 8],
        [270, -16],
        [282, -37],
        [271, -58],
        [265, -90],
      ],
      width: 10,
      height: 8,
    },
    {
      points: [
        [569, 602],
        [611, 632],
        [648, 635],
        [684, 620],
        [709, 598],
      ],
      width: 18,
      height: 9,
    },
    {
      points: [
        [629, 654],
        [690, 667],
        [745, 641],
        [764, 606],
      ],
      width: 17,
      height: 7,
    },
    {
      points: [
        [703, 679],
        [759, 661],
        [789, 633],
        [822, 643],
        [898, 618],
        [933, 586],
      ],
      width: 22,
      height: 10,
    },
    {
      points: [
        [833, 624],
        [868, 608],
        [894, 600],
      ],
      width: 10,
      height: 9,
    },
    {
      points: [
        [979, 575],
        [1028, 592],
        [1053, 574],
        [1111, 588],
      ],
      width: 20,
      height: 11,
    },
    {
      points: [
        [926, 637],
        [970, 626],
        [1020, 644],
        [1074, 621],
      ],
      width: 17,
      height: 8,
    },
    {
      points: [
        [976, 514],
        [1026, 493],
        [1054, 459],
        [1115, 443],
      ],
      width: 16,
      height: 9,
    },
    {
      points: [
        [991, 430],
        [1016, 435],
        [1045, 408],
        [1082, 404],
      ],
      width: 12,
      height: 8,
    },
  ],
  'middle-earth': [
    {
      points: [
        [308, -35],
        [387, -18],
        [434, -33],
        [514, -47],
        [554, -39],
      ],
      width: 16,
      height: 4,
    },
    {
      points: [
        [972, 222],
        [1009, 198],
        [1060, 208],
        [1115, 190],
      ],
      width: 12,
      height: 3,
    },
    {
      points: [
        [620, 577],
        [663, 624],
        [679, 673],
        [726, 701],
      ],
      width: 17,
      height: 3,
    },
  ],
  asoiaf: [
    {
      points: [
        [143, 17],
        [127, -19],
        [120, -51],
        [85, -78],
      ],
      width: 13,
      height: 7,
    },
    {
      points: [
        [959, 460],
        [1018, 428],
        [1038, 405],
        [1078, 417],
        [1129, 397],
      ],
      width: 10,
      height: 7,
    },
    {
      points: [
        [989, 485],
        [1022, 463],
        [1068, 462],
      ],
      width: 14,
      height: 7,
    },
    {
      points: [
        [930, 561],
        [971, 556],
        [1013, 569],
        [1049, 566],
        [1093, 579],
      ],
      width: 8,
      height: 5,
    },
    {
      points: [
        [585, 585],
        [614, 627],
        [607, 662],
        [629, 707],
      ],
      width: 16,
      height: 4,
    },
  ],
};
