// Original woodland forms. Heights, branch positions and canopy radii are
// relative to a tree one unit tall.
type Brush = readonly [x: number, y: number, z: number, width: number, depth: number, thickness: number, bearing: number];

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
    bark: [0x453629, 0x857258],
    foliage: [0x344a2e, 0x607946, 0x98a963],
    trunk: [.039, .39, .89, .051, -.035],
    crown: [
      [.032, .865, -.019, .145, .144, .116, .4],
      [.158, .725, .039, .172, .125, .101, .17],
      [-.146, .713, .091, .172, .117, .093, -.52],
      [-.111, .751, -.129, .172, .132, .108, .84],
      [.086, .672, -.155, .154, .102, .096, -1.2],
      [.043, .610, .152, .154, .112, .085, .91],
    ],
  },
  {
    id: 'conifer',
    seed: 71,
    bark: [0x443326, 0x75624c],
    foliage: [0x263e34, 0x466b50, 0x7c9361],
    trunk: [.029, .26, .995, -.027, .017],
    tiers: [
      [.335, .215, .245, .22],
      [.474, .184, .235, .87],
      [.611, .152, .221, .48],
      [.731, .113, .174, 1.04],
      [.826, .078, .155, .20],
    ],
  },
  {
    id: 'riparian',
    seed: 26,
    bark: [0x4d4534, 0x9a8b69],
    foliage: [0x3a5230, 0x7a8d51, 0xb2b977],
    trunk: [.042, .31, .88, -.069, .043],
    crown: [
      [-.049, .850, .016, .172, .149, .106, .81],
      [.157, .713, .016, .169, .128, .106, .25],
      [-.171, .701, .080, .177, .111, .093, -.38],
      [-.105, .734, -.145, .163, .132, .107, 1.12],
      [.113, .588, -.130, .156, .117, .112, -.88],
      [-.007, .600, .154, .153, .133, .107, 1.07],
    ],
  },
];
