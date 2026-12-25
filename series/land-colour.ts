import type { District } from '../engine/terrain/chart-art.ts';
import { MathUtils } from 'three';

// Latitude is local to each plate. Tree mix and foliage temperature vary
// together across the mapped forest, while its glades stay in place.
const { smoothstep } = MathUtils;
export const forestClimates: Record<string, (east: number, south: number) => number> = {
  inheritance: (x, z) => 0.22 + 0.23 * (1 - smoothstep(z, 25, 115)) + 0.16 * (1 - smoothstep(x, 190, 390)),
  'middle-earth': (x, z) => 0.16 + 0.43 * (1 - smoothstep(z, 108, 310)) + 0.16 * smoothstep(x, 505, 610),
  asoiaf: (x, z) => 0.12 + 0.82 * (1 - smoothstep(z, 138, 250)) * (1 - smoothstep(x, 225, 340)),
};

// Broad, illustrative land colours in registered coordinates. A wash can
// cross the sheet and can overlap the forest, marsh and desert masks. No
// named feature, political border or chapter state is inferred from it.
export const districts: Record<string, District[]> = {
  inheritance: [
    // The high western shore and the cooler northern woodland.
    {
      colour: [-18, -2, 15],
      fade: 35,
      rim: [
        [52, 8],
        [323, -60],
        [260, 110],
        [228, 228],
        [189, 349],
        [135, 411],
        [63, 231],
      ],
    },
    {
      colour: [-23, -14, -7],
      fade: 33,
      rim: [
        [330, -210],
        [1220, -210],
        [1130, 244],
        [924, 216],
        [824, 144],
        [697, 109],
        [549, 126],
        [421, 146],
        [305, 98],
      ],
    },
    // Ramr grasslands. Keep the western valley green up to the dunes.
    {
      colour: [-19, 7, 4],
      fade: 43,
      rim: [
        [254, 93],
        [405, 136],
        [465, 216],
        [401, 352],
        [343, 421],
        [233, 449],
        [166, 379],
        [224, 263],
      ],
    },
    // Hadarac's pale interior and the ochre apron below the Beors.
    {
      colour: [11, 17, 29],
      fade: 52,
      rim: [
        [453, 246],
        [562, 177],
        [752, 162],
        [863, 272],
        [820, 367],
        [713, 355],
        [609, 407],
        [468, 362],
      ],
    },
    {
      colour: [18, 2, -11],
      fade: 31,
      rim: [
        [147, 477],
        [289, 480],
        [471, 405],
        [535, 427],
        [443, 576],
        [291, 606],
        [157, 544],
      ],
    },
    {
      colour: [-23, -19, 0],
      fade: 24,
      rim: [
        [489, 490],
        [641, 390],
        [754, 411],
        [899, 362],
        [1171, 393],
        [1149, 712],
        [547, 720],
      ],
    },
  ],
  'middle-earth': [
    // Cool headwaters and the wet, west-facing shores of Eriador.
    {
      colour: [-13, 0, 21],
      fade: 30,
      rim: [
        [128, -90],
        [950, -100],
        [891, 121],
        [533, 102],
        [444, 154],
        [257, 104],
        [218, 165],
        [112, 140],
      ],
    },
    {
      colour: [-14, 3, -7],
      fade: 47,
      rim: [
        [26, 51],
        [230, 110],
        [334, 129],
        [380, 195],
        [241, 302],
        [145, 311],
        [54, 216],
      ],
    },
    {
      colour: [-22, -6, 1],
      fade: 22,
      rim: [
        [452, 67],
        [652, 77],
        [677, 171],
        [614, 277],
        [497, 304],
        [403, 322],
        [441, 205],
      ],
    },
    // Rohan's grassland, green lower Anduin and Gondorian coastal valleys.
    {
      colour: [11, 3, -9],
      fade: 20,
      rim: [
        [373, 326],
        [520, 309],
        [608, 353],
        [602, 400],
        [460, 382],
        [333, 379],
      ],
    },
    {
      colour: [-27, 4, 10],
      fade: 28,
      rim: [
        [285, 420],
        [419, 388],
        [558, 430],
        [619, 397],
        [667, 410],
        [604, 503],
        [457, 520],
        [286, 492],
      ],
    },
    // The arid plateau inside the mountain walls. Leave fertile ground
    // around Núrnen and carry the dry southern plains into the distance.
    {
      colour: [-72, -94, -50],
      fade: 16,
      rim: [
        [654, 382],
        [699, 367],
        [850, 379],
        [883, 402],
        [813, 425],
        [762, 439],
        [708, 462],
        [678, 453],
      ],
    },
    {
      colour: [-21, -9, 8],
      fade: 16,
      rim: [
        [735, 459],
        [846, 435],
        [894, 454],
        [840, 494],
        [761, 502],
        [713, 479],
      ],
    },
    {
      colour: [20, -8, -15],
      fade: 43,
      rim: [
        [462, 627],
        [581, 571],
        [720, 534],
        [855, 521],
        [1073, 483],
        [1250, 791],
        [384, 752],
      ],
    },
    {
      colour: [12, 2, -11],
      fade: 55,
      rim: [
        [690, 98],
        [1024, 65],
        [1180, 202],
        [1122, 346],
        [937, 380],
        [780, 304],
        [689, 251],
      ],
    },
  ],
  asoiaf: [
    // Northern Westeros, the Riverlands and the Reach, then Dorne.
    {
      colour: [-13, 1, 10],
      fade: 27,
      rim: [
        [9, -38],
        [221, -62],
        [262, 140],
        [201, 227],
        [113, 209],
        [51, 177],
      ],
    },
    {
      colour: [-26, 4, 4],
      fade: 26,
      rim: [
        [84, 214],
        [148, 179],
        [216, 247],
        [176, 309],
        [184, 350],
        [101, 376],
        [62, 323],
      ],
    },
    {
      colour: [14, -8, -8],
      fade: 18,
      rim: [
        [59, 388],
        [152, 371],
        [265, 392],
        [254, 440],
        [86, 433],
      ],
    },
    // Narrow Sea littoral and Rhoyne, the open sea of grass and red hills.
    {
      colour: [-15, -1, 11],
      fade: 26,
      rim: [
        [249, 196],
        [424, 225],
        [450, 302],
        [423, 385],
        [393, 420],
        [293, 339],
      ],
    },
    {
      colour: [-20, 5, 11],
      fade: 31,
      rim: [
        [438, 235],
        [530, 250],
        [594, 234],
        [672, 315],
        [631, 366],
        [512, 345],
        [485, 376],
        [422, 320],
      ],
    },
    {
      colour: [9, -33, -23],
      fade: 24,
      rim: [
        [573, 396],
        [645, 354],
        [710, 370],
        [726, 456],
        [683, 491],
        [581, 452],
      ],
    },
    {
      colour: [-12, -13, 5],
      fade: 21,
      rim: [
        [668, 215],
        [727, 244],
        [749, 342],
        [731, 463],
        [684, 464],
        [652, 328],
      ],
    },
    // Golden plains of Yi Ti, shadowed eastern headlands and equatorial forest.
    {
      colour: [-2, 6, -4],
      fade: 25,
      rim: [
        [757, 345],
        [923, 329],
        [937, 459],
        [870, 504],
        [751, 464],
      ],
    },
    {
      colour: [-34, -41, -13],
      fade: 26,
      rim: [
        [886, 482],
        [988, 422],
        [1128, 377],
        [1121, 486],
        [1027, 533],
        [909, 537],
      ],
    },
    {
      colour: [-22, -6, 4],
      fade: 24,
      rim: [
        [386, 523],
        [1102, 538],
        [1194, 815],
        [324, 832],
      ],
    },
  ],
};
