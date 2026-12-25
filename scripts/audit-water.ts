import { campaignNames } from '../series/malazan/campaign-names.ts';
import { worldAnchors } from '../series/malazan/world.ts';
import { geography } from '../series/malazan/geography.ts';
import { letherasNames } from '../series/malazan/labels-letheras.ts';
import { bankDistance, local } from '../series/malazan/letheras-plan.ts';
import { chartWater, legacyRiverIds } from '../series/malazan/water-world.ts';
import {
  daruWaters,
  letherasWaters,
  localWaterNetwork,
  localWaterRegister,
} from '../series/malazan/water-local.ts';
import {
  additions,
  cuts,
  landforms,
  waterways,
  worldWaterNoise,
} from '../series/malazan/water-world-controls.ts';
import { basinControls, campaignChannels } from '../series/malazan/genabackis-water.ts';
import { compileWater, traceWaterPath, type WaterPoint } from '../engine/terrain/water.ts';

type WaterSample = { id: string; at: WaterPoint; wet: boolean };
export function auditSurfaceSamples(
  distance: (x: number, z: number) => number,
  samples: readonly WaterSample[],
) {
  return samples.filter((sample) => distance(...sample.at) > 0 !== sample.wet).map((sample) => sample.id);
}

export function auditWater() {
  // Use the same seed and nib as the chart so coastal tests include small
  // islands and retain the same shore even beside straight frame edges.
  let seed = 460917;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296;
  const network = chartWater(random, worldWaterNoise);
  const counts = new Map<string, number>();
  for (const { id } of [...network.features, ...localWaterRegister])
    counts.set(id, (counts.get(id) ?? 0) + 1);
  const duplicateOwners = [...counts].filter(([, count]) => count > 1).map(([id]) => id);
  const dedicated = ['lake-azur', 'maiten-river', 'catlin-river', 'catlin-head', 'coral-bay'];
  const expectedChartCount =
    landforms.length +
    cuts.length +
    waterways.length +
    Object.keys(basinControls).length +
    Object.keys(campaignChannels).length +
    dedicated.length +
    additions.reduce((sum, path) => sum + traceWaterPath(path).length, 0);
  const unassigned = [...legacyRiverIds, ...dedicated]
    .filter((id) => !network.features.some((feature) => feature.id === id))
    .map(String);
  if (network.features.length !== expectedChartCount) unassigned.push('chart feature count');

  const labels = geography
    .filter((place) => ['lake', 'channel', 'sea'].includes(place.kind))
    .map((place) => ({ id: place.id, at: place.at, wet: true }));
  const wetCampaign = campaignNames
    .filter((name) => name.kind === 'water')
    .map((name) => ({ id: name.id, at: name.path[Math.floor(name.path.length / 2)], wet: true }));
  const chartSamples = auditSurfaceSamples(network.shoreDistance, [
    ...labels,
    ...wetCampaign,
    ...[...network.junctions].map(([id, at]) => ({ id, at, wet: true })),
    { id: 'Eryn enters Coral Bay', at: [738.6, 249.95], wet: true },
    { id: 'Coral promontory', at: [744, 250], wet: false },
    { id: 'Sekala west bank above the sea', at: [535.5, 120], wet: false },
    { id: 'Pale dry control', at: worldAnchors.campaign.at, wet: false },
    { id: 'Quon Tali dry control', at: [514, 285], wet: false },
    { id: 'Daru lake approach dry control', at: [713.7, 233.3], wet: false },
  ]);
  const letheras = localWaterNetwork(letherasWaters);
  const citySamples = letherasNames
    .filter((name) => name.kind === 'river' || name.kind === 'canal')
    .flatMap((name) => name.path.map((at, i) => ({ id: name.id + ':' + i, at, wet: true })));
  citySamples.push(...[...letheras.junctions].map(([id, at]) => ({ id, at, wet: true })), {
    id: 'Great Drain dry outlet control',
    at: local([997, 536]),
    wet: false,
  });
  const city = [
    ...auditSurfaceSamples(letheras.shoreDistance, citySamples),
    ...auditSurfaceSamples((x, z) => -bankDistance(x, z), citySamples),
  ];
  const mait = daruWaters[0],
    foss = daruWaters[1];
  const daru = localWaterNetwork([mait, foss]);
  const crossings: WaterSample[] = [
    { id: 'Maiten bridge north opening', at: [22.3, 42.3], wet: true },
    { id: 'Maiten bridge centre', at: [22, 45], wet: true },
    { id: 'Maiten bridge south opening', at: [21.2, 47.7], wet: true },
    { id: 'Foss inner wall upstream', at: [46, 53.4], wet: true },
    { id: 'Foss inner wall downstream', at: [46, 55.3], wet: true },
    { id: 'Foss south wall upstream', at: [46, 67.5], wet: true },
    { id: 'Foss south wall downstream', at: [46, 69.4], wet: true },
    { id: 'Two-Ox gate dry approach', at: [27, 48.5], wet: false },
  ];
  const localSamples = [
    ...auditSurfaceSamples(daru.shoreDistance, crossings),
    ...auditSurfaceSamples(
      localWaterNetwork(localWaterRegister.filter((feature) => feature.frame === 'malaz-city')).shoreDistance,
      [
        { id: 'Malaz western channel', at: [14, 45], wet: true },
        { id: 'Malaz northern mouth', at: [84, 38], wet: true },
        { id: 'Malaz southern mouth', at: [89, 53], wet: true },
        { id: 'Malaz Hold dry control', at: [83, 20], wet: false },
      ],
    ),
    ...auditSurfaceSamples(
      localWaterNetwork(localWaterRegister.filter((feature) => feature.frame === 'itko-kan')).shoreDistance,
      [
        { id: 'Itko Kan sea', at: [78, 73], wet: true },
        { id: 'Itko Kan road', at: [80, 47], wet: false },
      ],
    ),
    ...auditSurfaceSamples(
      localWaterNetwork(localWaterRegister.filter((feature) => feature.frame === 'genabaris')).shoreDistance,
      [
        { id: 'Genabaris outer harbour', at: [37, 45], wet: true },
        { id: 'Genabaris inland grade', at: [65, 45], wet: false },
      ],
    ),
    ...auditSurfaceSamples(
      localWaterNetwork(
        localWaterRegister.filter(
          (feature) => feature.frame === 'darujhistan' && feature.id.startsWith('darujhistan:'),
        ),
      ).shoreDistance,
      [
        { id: 'Darujhistan local Maiten bridge', at: [22, 45], wet: true },
        { id: 'Darujhistan local harbour', at: [53, 25], wet: true },
        { id: 'Darujhistan local gate road', at: [27, 48.5], wet: false },
      ],
    ),
  ];
  const flood = localWaterRegister.filter((feature) => feature.frame === 'oasis-basin');
  const release = auditSurfaceSamples(compileWater(flood).shoreDistance, [
    { id: 'Pan’arak before release', at: [60, 47], wet: false },
  ]).concat(
    auditSurfaceSamples(compileWater(flood, (rule) => rule === 'house-of-chains:chapter-26').shoreDistance, [
      { id: 'Pan’arak after release', at: [60, 47], wet: true },
    ]),
  );
  return {
    chartFeatures: network.features.length,
    localFeatures: localWaterRegister.length,
    connections: network.junctions.size + letheras.junctions.size,
    unassigned,
    duplicateOwners,
    dryWaterOrWetLand: [...chartSamples, ...city, ...localSamples],
    release,
  };
}

if (import.meta.main) {
  const result = auditWater();
  console.log(JSON.stringify(result, null, 2));
  if (
    result.unassigned.length ||
    result.duplicateOwners.length ||
    result.dryWaterOrWetLand.length ||
    result.release.length
  ) {
    process.exitCode = 1;
  }
}
