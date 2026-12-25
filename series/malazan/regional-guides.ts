import { along } from '../../engine/reading/chart-names.ts';
import { eastNames } from './labels-east.ts';
import { northNames } from './labels-north.ts';
import { westNames } from './labels-west.ts';

// These are camera targets for area-level evidence only. A lettering guide
// neither gives the position of a subject nor establishes an exact border.
export const regionalNames = [...eastNames, ...northNames, ...westNames]
  .filter((f) => !f.city)
  .map((f) => (f.id === 'maiten-river' ? { ...f, id: 'maiten-watershed' } : f));
export const guideAreas = new Map(
  regionalNames.map((f) => {
    const at = along(f.path, 0.5);
    const radius = Math.max(2, ...f.path.map(([x, z]) => Math.hypot(x - at[0], z - at[1])));
    return [
      f.id,
      { id: f.id, name: f.name, anchor: { at, certainty: 'approximate' as const, radius, evidence: f.note } },
    ];
  }),
);

// Fort names are withheld from the permanent basemap. Only confirmed
// scenes carry these regional targets. No ownership or garrison is implied.
guideAreas.set('second-maiden', {
  id: 'second-maiden',
  name: 'Second Maiden Fort',
  anchor: {
    at: [77.2, 324.3],
    certainty: 'approximate',
    radius: 3.5,
    evidence:
      'Northern Lether map · The island west of Trate and northwest of Dresh. The fort and its harbour cannot be separated at this scale.',
  },
});
guideAreas.set('high-fort', {
  id: 'high-fort',
  name: 'High Fort',
  anchor: {
    at: [114.6, 322.6],
    certainty: 'approximate',
    radius: 3.15,
    evidence:
      'Northern Lether map · Inland east of Trate by the upper Katter. The fort and the ground outside it share this area.',
  },
});
guideAreas.set('gress-river', {
  id: 'gress-river',
  name: 'Gress River',
  anchor: {
    at: [130.8, 379.7],
    certainty: 'approximate',
    radius: 10.4,
    evidence:
      'South of the Bluerose Range and flowing to Gress Bay. The course, cataracts and landing points are schematic.',
  },
});
