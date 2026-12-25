// Original woodland forms. Heights, branch positions and canopy radii are
// relative to a tree one unit tall.
type Brush = readonly [
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
  thickness: number,
  bearing: number,
];

type TreeForm = {
  readonly id: string;
  readonly seed: number;
  readonly bark: readonly [shade: number, light: number];
  readonly foliage: readonly [shade: number, body: number, light: number];
  readonly trunk: readonly [radius: number, fork: number, tip: number, leanX: number, leanZ: number];
};

export type BroadleafForm = TreeForm & { readonly crown: readonly Brush[] };
export type ConiferForm = TreeForm & {
  readonly tiers: readonly (readonly [height: number, width: number, rise: number, bearing: number])[];
};

export const treeForms: readonly [BroadleafForm, ConiferForm, BroadleafForm] = [
  {
    id: 'broadleaf',
    seed: 38,
    bark: [0x4b3829, 0x927959],
    foliage: [0x314832, 0x62804a, 0xa9b573],
    trunk: [0.046, 0.37, 0.87, 0.058, -0.035],
    crown: [
      [0.034, 0.834, -0.021, 0.167, 0.149, 0.154, 0.4],
      [0.134, 0.724, 0.053, 0.162, 0.139, 0.153, 0.17],
      [-0.132, 0.648, 0.089, 0.169, 0.138, 0.143, -0.52],
      [-0.104, 0.762, -0.107, 0.154, 0.145, 0.155, 0.84],
      [0.089, 0.67, -0.137, 0.156, 0.132, 0.151, -1.2],
      [0.04, 0.554, 0.117, 0.149, 0.128, 0.145, 0.91],
      [-0.038, 0.653, -0.032, 0.183, 0.17, 0.19, -0.2],
    ],
  },
  {
    id: 'conifer',
    seed: 71,
    bark: [0x463629, 0x8b6c4f],
    foliage: [0x294437, 0x497255, 0x87a36c],
    trunk: [0.033, 0.24, 0.974, -0.034, 0.019],
    tiers: [
      [0.326, 0.246, 0.27, 0.17],
      [0.452, 0.219, 0.254, 0.89],
      [0.58, 0.179, 0.248, 0.45],
      [0.704, 0.132, 0.21, 1.11],
      [0.818, 0.09, 0.173, 0.26],
    ],
  },
  {
    id: 'riparian',
    seed: 26,
    bark: [0x4e4431, 0xa19471],
    foliage: [0x3e5633, 0x7a9054, 0xbac683],
    trunk: [0.049, 0.3, 0.86, -0.073, 0.043],
    crown: [
      [-0.045, 0.826, 0.018, 0.167, 0.151, 0.151, 0.81],
      [0.138, 0.7, 0.028, 0.161, 0.137, 0.147, 0.25],
      [-0.147, 0.666, 0.075, 0.161, 0.136, 0.155, -0.38],
      [-0.095, 0.699, -0.124, 0.155, 0.145, 0.158, 1.12],
      [0.104, 0.548, -0.12, 0.148, 0.122, 0.153, -0.88],
      [-0.013, 0.546, 0.141, 0.143, 0.133, 0.166, 1.07],
      [-0.032, 0.635, -0.04, 0.179, 0.163, 0.177, -0.32],
    ],
  },
];
