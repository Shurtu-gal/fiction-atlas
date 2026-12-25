import type { Certainty, Point, SourceRef, Terrain } from './atlas-types.ts';
import type { SeriesSource } from './manifest.ts';

type Bounds = readonly [west: number, north: number, east: number, south: number];

export interface ReadingPosition {
  volume: string;
  checkpoint: string;
}

interface Released {
  after: ReadingPosition;
  source: SourceRef | string;
}

interface DrawnFeature {
  id: string;
  name: string;
  at: Point;
  terrain?: Pick<Terrain, 'shape' | 'tone' | 'height'>;
  access?: 'open' | 'closed';
}

interface Depiction extends Released {
  id: string;
  label: string;
  /** Reviewed relative order within this space. Gaps convey no dates or durations. */
  order: number;
  surface: string;
  features: readonly DrawnFeature[];
}

interface Survey extends Released {
  period: string;
  surface: string;
}

interface MapSpace extends Released {
  id: string;
  name: string;
  bounds: Bounds;
  periods: readonly Depiction[];
  surveys?: readonly Survey[];
}

interface LocalLeg {
  space: string;
  period: string;
  points: readonly [Point, Point, ...Point[]];
}

interface Passage extends Released {
  id: string;
  name: string;
  certainty: Certainty;
  legs: readonly [LocalLeg, LocalLeg];
}

/** Internal, reviewed input for checkpoint compilation. */
export interface MapSpaceReview {
  defaultSpace: string;
  spaces: readonly MapSpace[];
  passages: readonly Passage[];
}

type KnownPeriod = Omit<Depiction, 'order'> & { survey?: Released };
type KnownSpace = Omit<MapSpace, 'periods' | 'surveys'> & { periods: readonly KnownPeriod[] };

interface MapSpaceSnapshot {
  series: string;
  position: ReadingPosition;
  defaultSpace?: string;
  spaces: readonly KnownSpace[];
  passages: readonly Passage[];
}

interface MapSpaceSelection {
  series: string;
  space: string;
  period?: string;
}

function readingOrder(series: Pick<SeriesSource, 'volumes'>) {
  const positions = new Map<string, Map<string, number>>();
  let rank = 0;
  for (const book of series.volumes) {
    positions.set(
      book.id,
      new Map(['start', ...book.sections.map((section) => section.id)].map((id) => [id, rank++])),
    );
  }
  return ({ volume, checkpoint }: ReadingPosition) => positions.get(volume)?.get(checkpoint) ?? Infinity;
}

function contains([west, north, east, south]: Bounds, [x, z]: Point) {
  return x >= west && x <= east && z >= north && z <= south;
}

export function compileMapSpaces(
  series: Pick<SeriesSource, 'id' | 'volumes'>,
  review: MapSpaceReview,
  position: ReadingPosition,
): MapSpaceSnapshot {
  const rank = readingOrder(series);
  const reader = rank(position);
  if (!Number.isFinite(reader)) throw new Error('Unknown reading position');
  const known = (record: Released) => rank(record.after) <= reader;

  const spaces: KnownSpace[] = [];
  for (const space of review.spaces.filter(known)) {
    const surveys = (space.surveys ?? []).filter(known).sort((a, b) => rank(a.after) - rank(b.after));
    const periods = space.periods
      .filter(known)
      .sort((a, b) => a.order - b.order)
      .map((period): KnownPeriod => {
        const survey = surveys.findLast((candidate) => candidate.period === period.id);
        const { id, label, source, after, features, surface } = period;
        return {
          id,
          label,
          source,
          after,
          features,
          surface: survey?.surface ?? surface,
          ...(survey ? { survey: { source: survey.source, after: survey.after } } : {}),
        };
      });
    if (periods.length) {
      const { id, name, bounds, source, after } = space;
      spaces.push({ id, name, bounds, source, after, periods });
    }
  }

  const passages = review.passages.filter(
    (passage) =>
      known(passage) &&
      passage.certainty === 'stated' &&
      passage.legs[0].space !== passage.legs[1].space &&
      passage.legs.every((leg) => {
        const space = spaces.find((candidate) => candidate.id === leg.space);
        return (
          space &&
          space.periods.some((period) => period.id === leg.period) &&
          leg.points.every((point) => contains(space.bounds, point))
        );
      }),
  );
  const defaultSpace = spaces.find((space) => space.id === review.defaultSpace) ?? spaces[0];
  return {
    series: series.id,
    position,
    spaces,
    passages,
    ...(defaultSpace ? { defaultSpace: defaultSpace.id } : {}),
  };
}

export function resolveMapSpace(snapshot: MapSpaceSnapshot, requested?: MapSpaceSelection) {
  const target =
    snapshot.series === requested?.series
      ? snapshot.spaces.find((space) => space.id === requested.space)
      : undefined;
  const space = target ?? snapshot.spaces.find((space) => space.id === snapshot.defaultSpace);
  if (!space) return undefined;
  // The snapshot includes only known periods. A stale or foreign period falls back
  // to the most recent depiction in this space, independent of disclosure order.
  const view =
    (target && space.periods.find((period) => period.id === requested?.period)) ?? space.periods.at(-1)!;
  const passages = snapshot.passages.filter((passage) =>
    passage.legs.some((leg) => leg.space === space.id && leg.period === view.id),
  );
  return { space, view, passages };
}
