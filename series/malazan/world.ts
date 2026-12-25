import type { Point } from '../../engine/series/atlas-types.ts';

type WorldAnchor = {
  at: Point;
  certainty: 'mapped' | 'approximate';
  radius?: number;
  evidence: string;
};

// Chapter data registers these anchors before release. The overview renderer has no access to this file.
export const worldAnchors = {
  malazCity: {
    at: [543, 321],
    certainty: 'approximate',
    radius: 13,
    evidence:
      'The early world sketch places the island south of the mainland. The prologue establishes the city and its harbour there. The position on the overview is schematic.',
  },
  itkoKan: {
    at: [530, 293],
    certainty: 'approximate',
    radius: 25,
    evidence:
      'The early world sketch places the province on the southern mainland. Chapter 1 supplies the coastal road relationships within that area.',
  },
  unta: {
    at: [562, 266],
    certainty: 'approximate',
    radius: 12,
    evidence:
      'The early world sketch places the capital on the eastern mainland shore. Chapter 1 establishes the order of the local settings.',
  },
  campaign: {
    at: [700, 211],
    certainty: 'mapped',
    evidence:
      'The campaign plate locates the inland site north of the lake. Its position on the world drawing is schematic.',
  },
  city: {
    at: [708, 232],
    certainty: 'mapped',
    evidence:
      'The campaign plate places the city at the lake’s southeast shore. Its position on the world drawing is schematic.',
  },
  genabaris: {
    at: [694, 174],
    certainty: 'mapped',
    evidence:
      'The campaign plate places the harbour on the western coast, north of the inland campaign site. The world drawing uses the same coastal relationship at schematic scale.',
  },
} as const satisfies Record<string, WorldAnchor>;
