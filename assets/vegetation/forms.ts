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
    bark: [0x4b3829, 0x927959],
    foliage: [0x314832, 0x62804a, 0xa9b573],
    trunk: [.046, .37, .87, .058, -.035],
    crown: [
      [.034, .834, -.021, .167, .149, .154, .4],
      [.134, .724, .053, .162, .139, .153, .17],
      [-.132, .648, .089, .169, .138, .143, -.52],
      [-.104, .762, -.107, .154, .145, .155, .84],
      [.089, .670, -.137, .156, .132, .151, -1.2],
      [.040, .554, .117, .149, .128, .145, .91],
      [-.038, .653, -.032, .183, .170, .190, -.2],
    ],
  },
  {
    id: 'conifer',
    seed: 71,
    bark: [0x463629, 0x8b6c4f],
    foliage: [0x294437, 0x497255, 0x87a36c],
    trunk: [.033, .24, .974, -.034, .019],
    tiers: [
      [.326, .246, .270, .17],
      [.452, .219, .254, .89],
      [.580, .179, .248, .45],
      [.704, .132, .210, 1.11],
      [.818, .090, .173, .26],
    ],
  },
  {
    id: 'riparian',
    seed: 26,
    bark: [0x4e4431, 0xa19471],
    foliage: [0x3e5633, 0x7a9054, 0xbac683],
    trunk: [.049, .30, .86, -.073, .043],
    crown: [
      [-.045, .826, .018, .167, .151, .151, .81],
      [.138, .700, .028, .161, .137, .147, .25],
      [-.147, .666, .075, .161, .136, .155, -.38],
      [-.095, .699, -.124, .155, .145, .158, 1.12],
      [.104, .548, -.120, .148, .122, .153, -.88],
      [-.013, .546, .141, .143, .133, .166, 1.07],
      [-.032, .635, -.040, .179, .163, .177, -.32],
    ],
  },
];
