import { compileWater, type WaterFeature, type WaterPoint } from '../../engine/terrain/water.ts';
import { sheetWaterFeatures } from '../../engine/terrain/water-sheet.ts';
import { cityScale, cityWharf, fossLocal, maiten, tenderAxis } from './daru-water.ts';
import { corridors, lake } from './letheras-plan.ts';
import { panels } from './maps.ts';
import { laterPanels } from './through-five.ts';
import { changes, hiddenSites } from './story-sites.ts';
import { geography } from './geography.ts';
import { worldAnchors } from './world.ts';

const daruSource = 'registration/README.md, Darujhistan city and campaign sheets';
const letherasSource = 'registration/letheras/README.md, Midnight Tides opening map 2';
const [x, z] = worldAnchors.city.at;
const daruTransform = {
  origin: [x - cityWharf[0] * cityScale, z - cityWharf[1] * cityScale] as WaterPoint,
  scale: cityScale,
};
export const daruWaters: readonly WaterFeature[] = [
  {
    id: 'daru-maiten-sheet',
    kind: 'river',
    importance: 'major',
    precision: 'schematic',
    release: 'permanent',
    geometry: {
      type: 'line',
      points: maiten.map(([x, z]) => [
        (x - daruTransform.origin[0]) / cityScale,
        (z - daruTransform.origin[1]) / cityScale,
      ]),
      width: 2.76,
    },
    source: daruSource,
    frame: 'darujhistan',
    transform: daruTransform,
  },
  {
    id: 'daru-foss',
    kind: 'river',
    importance: 'major',
    precision: 'schematic',
    release: 'permanent',
    geometry: { type: 'line', points: fossLocal, width: 2.76 / 1.68 },
    source: daruSource,
    frame: 'darujhistan',
    transform: daruTransform,
  },
  {
    // The rocky island masks the shore near the Tender Axis. Its footprint
    // is the terrain profile's elliptical base, before the small rock facets.
    id: 'daru-tender-islet',
    kind: 'island',
    importance: 'major',
    precision: 'illustrative',
    release: 'permanent',
    geometry: {
      type: 'polygon',
      rings: [
        Array.from({ length: 48 }, (_, i): WaterPoint => {
          const angle = (i * Math.PI) / 24;
          const east = 6.1 * Math.cos(angle),
            south = 1.87 * Math.sin(angle);
          return [
            tenderAxis[1][0] + 0.93 * east + 0.37 * south,
            tenderAxis[1][1] - 0.37 * east + 0.93 * south,
          ];
        }),
      ],
    },
    source: daruSource,
    frame: 'darujhistan',
    transform: daruTransform,
  },
];

const canalIds = [
  'letheras-river',
  'letheras-creeper',
  'letheras-main',
  'letheras-quillas',
  'letheras-sludge',
  'letheras-drain',
  'letheras-west',
  'letheras-cross-cut',
  'letheras-branch',
];
const canalJoins = [
  [],
  [
    { id: 'creeper-west', vertex: 1 },
    { id: 'creeper-main', vertex: 3 },
    { id: 'creeper-quillas', vertex: 9 },
  ],
  [
    { id: 'creeper-main', vertex: 0 },
    { id: 'main-branch', vertex: 1 },
    { id: 'main-cross-cut', vertex: 2 },
  ],
  [
    { id: 'quillas-sludge', vertex: 1 },
    { id: 'creeper-quillas', vertex: 3 },
  ],
  [{ id: 'quillas-sludge', vertex: 0 }],
  [],
  [
    { id: 'creeper-west', vertex: 0 },
    { id: 'west-cross-cut', vertex: 1 },
  ],
  [
    { id: 'west-cross-cut', vertex: 0 },
    { id: 'main-cross-cut', vertex: 2 },
  ],
  [{ id: 'main-branch', vertex: 0 }],
];

const letherAnchor = geography.find((place) => place.id === 'letheras')!.at;
// The local drawing already contains the plate's small affine shear.
const letherasTransform = {
  origin: [letherAnchor[0] - 60 * 0.125, letherAnchor[1] - 45 * 0.125] as WaterPoint,
  scale: 0.125,
};
export const letherasWaters: readonly WaterFeature[] = [
  ...corridors.map(
    ({ points, radius }, i): WaterFeature => ({
      id: canalIds[i],
      kind: i === 0 ? 'river' : 'canal',
      importance: i < 4 ? 'major' : 'ordinary',
      precision: 'schematic',
      release: 'permanent',
      frame: 'letheras',
      source: letherasSource,
      transform: letherasTransform,
      connections: canalJoins[i],
      geometry: { type: 'line', points, width: radius * 2 },
    }),
  ),
  {
    id: 'letheras-ornamental-lake',
    kind: 'lake',
    importance: 'ordinary',
    precision: 'schematic',
    release: 'permanent',
    frame: 'letheras',
    source: letherasSource,
    transform: letherasTransform,
    geometry: {
      type: 'polygon',
      rings: [
        Array.from({ length: 48 }, (_, i): WaterPoint => {
          const angle = (i * Math.PI) / 24;
          return [lake[0] + (2.05 / Math.sqrt(0.73)) * Math.cos(angle), lake[1] + 2.05 * Math.sin(angle)];
        }),
      ],
    },
  },
];

const adoptedPlates = new Map<string, WaterFeature>();
function plateTransform(anchor: WaterPoint, localAnchor: WaterPoint, scale: number) {
  return {
    origin: [anchor[0] - localAnchor[0] * scale, anchor[1] - localAnchor[1] * scale] as WaterPoint,
    scale,
  };
}
const localFrames = new Map([
  ['malaz-city', plateTransform(worldAnchors.malazCity.at, [28, 45], 0.079)],
  ['itko-kan', plateTransform(worldAnchors.itkoKan.at, [81, 45], 0.44)],
  ['genabaris', plateTransform(worldAnchors.genabaris.at, [60, 45], 0.22)],
  ['darujhistan', daruTransform],
]);
for (const panel of [...panels, ...laterPanels, ...hiddenSites.values(), ...changes]) {
  const transform =
    localFrames.get(panel.id) ?? (panel.anchor && plateTransform(panel.anchor.at, [60, 45], 0.065));
  for (const local of sheetWaterFeatures(panel)) {
    const feature = { ...local, transform };
    const previous = adoptedPlates.get(feature.id);
    if (!previous) adoptedPlates.set(feature.id, feature);
    else if (JSON.stringify(previous.geometry) !== JSON.stringify(feature.geometry)) {
      const id = feature.id + ':' + panel.after;
      adoptedPlates.set(id, { ...feature, id });
    }
  }
}
export const localPlateWaters = [...adoptedPlates.values()];

export const localWaterRegister = [...daruWaters, ...letherasWaters, ...localPlateWaters];

// Local crossings and canal plans retain their plate coordinates. The
// chart transform is inventory metadata for these separate handoff checks.
export function localWaterNetwork(features: readonly WaterFeature[], released?: (rule: string) => boolean) {
  return compileWater(
    features.map((feature) => ({ ...feature, transform: undefined })),
    released,
  );
}
