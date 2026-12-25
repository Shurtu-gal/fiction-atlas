import { spans } from '../malaz-streets.ts';
import type { SceneProfile } from '../../../engine/series/scene.ts';
import { preparePlans } from './city-plans.ts';
import { buildMoonsSpawn } from './moons-spawn.ts';
import { malazan } from '../series.ts';
import { createWorldArt } from './world-art.ts';
import { daruScale, daruWharf, gadrobiRelief, daruRoadHeight } from './daru-art.ts';
import {
  updateLandscapeDetail,
  worldMaterial,
  buildOpenTerrain,
  buildRegionalTerrain,
  populateLandscape,
  sceneWidth,
  sceneDepth,
} from './terrain-scene.ts';

export const profile: SceneProfile = {
  id: malazan.id,
  bounds: malazan.bounds,
  assets: malazan.requires,
  sheetSize: [sceneWidth, sceneDepth],
  principal: new Set([
    'malaz-city',
    'itko-kan',
    'unta',
    'darujhistan',
    'genabaris',
    'pale',
    'letheras',
    'aren',
    'capustan',
    'kolanse-city',
    'ehrlitan',
    'yghatan',
  ]),
  cityPlans: new Set([
    'darujhistan',
    'genabaris',
    'capustan',
    'letheras',
    'malaz-city',
    'pale',
    'unta',
    'li-heng',
    'coral',
    'aren',
    'saltoan',
    'ehrlitan',
    'hissar',
    'kharkanas',
  ]),
  preparePlans,
  buildLandmark: (model) => (model === 'moons-spawn' ? buildMoonsSpawn() : undefined),
  waterfront: {
    city: 'darujhistan',
    anchor: daruWharf,
    scale: daruScale,
    hill: 'gadrobi-hills',
    relief: gadrobiRelief,
  },
  alternateLabels: { 'owndos-sea': 'lake-blued' },
  framing: {
    'lake-azur': { region: [44, 29] },
    'gadrobi-hills': { region: 46 },
    'malaz-city': { streets: true, anchor: [28, 45], scale: 0.079 },
    'itko-kan': { pin: true, reach: 8 },
    unta: { focus: [77, 43], fit: 1.04 },
    genabaris: { focus: [72, 46], fit: 0.82 },
    pale: { focus: [83, 41], anchor: [95, 38], fit: 0.76, scale: 0.108 },
    capustan: { streets: true, scale: 0.098, focus: [60, 24], fit: 0.62, pointFit: 0.47 },
    aren: { streets: true, focus: [61, 44], fit: 0.96 },
    saltoan: { streets: true, focus: [73, 36], fit: 0.83 },
    hissar: { streets: true, anchor: [73, 47], scale: 0.1, focus: [60, 47], fit: 0.83 },
    ehrlitan: { streets: true, anchor: [76, 47], scale: 0.125, focus: [57, 47], fit: 0.87 },
    'li-heng': { streets: true, focus: [60, 51], fit: 0.93 },
    coral: { streets: true, anchor: [76, 53], scale: 0.085, focus: [76, 43], fit: 0.78 },
    kharkanas: { streets: true, scale: 1, fit: 0.98 },
    letheras: { streets: true, fit: 0.97, pointFit: 0.64 },
    darujhistan: {
      streets: true,
      scale: daruScale,
      anchor: daruWharf,
      localBounds: [20, 16, 115, 74],
      crossings: { 'two-ox-gate': [25.5, 48], 'maiten-bridge': [22.7, 45.7] },
    },
  },
  updateDetail: updateLandscapeDetail,
  createWorldArt,
  worldMaterial,
  buildOpenTerrain,
  buildRegionalTerrain,
  populateLandscape,
  routeHeight(panel, height) {
    return (x, z) => {
      if (panel.id === 'darujhistan') return daruRoadHeight(height, x, z);
      if (panel.profile === 'approach' && z > 61.5 && z < 74.2 && Math.abs(x - 60) < 1.6)
        return 3.42 + (z - 62) * 0.07;
      if (
        panel.id === 'malaz-city' &&
        spans.some(([cx, start, end]) => Math.abs(x - cx) < 0.75 && z >= start && z <= end)
      )
        return Math.max(height(x, z), 1.25);
      return height(x, z);
    };
  },
  markerHeight: (panel, at, height) =>
    panel.id === 'malaz-city' && at[0] === 60 && at[1] === 54.1 ? () => 1.18 : height,
};
