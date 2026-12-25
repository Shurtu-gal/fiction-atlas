import type { Point, MapLandmark, Snapshot } from '../../../engine/series/atlas-types.ts';
import { geography } from '../geography.ts';

interface Observation {
  volume: string;
  chapter: string;
  scene: number;
  paragraph: number;
  witness?: string;
  area: string;
  /** Approximate offset from the existing chart anchor, in chart units. */
  offset: Point;
}

const observations: readonly Observation[] = [
  // The observed departure passes Pale southbound. The rest of the course is unknown.
  {
    volume: 'gardens-of-the-moon',
    chapter: 'chapter-2',
    scene: 3,
    paragraph: 236,
    witness: 'moons-spawn-departure',
    area: 'pale',
    offset: [2.3, 2.7],
  },
  // The city is the extent of the first placement, even though the witness names a street.
  {
    volume: 'gardens-of-the-moon',
    chapter: 'chapter-23',
    scene: 2,
    paragraph: 59,
    witness: 'crokus',
    area: 'darujhistan',
    offset: [1.2, 2],
  },
  {
    volume: 'gardens-of-the-moon',
    chapter: 'chapter-24',
    scene: 6,
    paragraph: 160,
    witness: 'crokus',
    area: 'darujhistan',
    offset: [-4.7, 2],
  },
  // The harbour outlook is a moment in the chapter, not the subsequent drift.
  {
    volume: 'memories-of-ice',
    chapter: 'chapter-25',
    scene: 25,
    paragraph: 542,
    area: 'coral',
    offset: [-1.27, 0.15],
  },
];

export function landmarkObservations(volume: string, snapshot: Snapshot): MapLandmark[] {
  const observation = observations.find(
    ({ chapter, volume: book }) => book === volume && chapter === snapshot.checkpoint,
  );
  if (!observation || !snapshot.panels.some(({ id }) => id === observation.area)) return [];
  const witnesses = snapshot.entries.filter(({ id, area }) =>
    observation.witness ? id === observation.witness : area === observation.area,
  );
  const evidence = witnesses
    .flatMap(({ references }) => references)
    .find(
      (reference) =>
        reference.after === snapshot.checkpoint &&
        reference.certainty === 'stated' &&
        !reference.mention &&
        (!reference.source.volume || reference.source.volume === volume) &&
        reference.source.scene === observation.scene &&
        reference.source.paragraph === observation.paragraph,
    );
  if (!evidence) return [];
  const anchor = geography.find(({ id }) => id === observation.area)?.at;
  if (!anchor) return [];
  const at: Point = [anchor[0] + observation.offset[0], anchor[1] + observation.offset[1]];
  return [{ model: 'moons-spawn', at, source: evidence.source }];
}
