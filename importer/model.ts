import type { AtlasBook, SeriesSource } from '../engine/series/manifest.ts';
import type { Certainty, EntryKind, Geography, Point } from '../engine/series/atlas-types.ts';
import type { LandCover } from '../engine/terrain/cover.ts';
import type { WaterFeature } from '../engine/terrain/water.ts';

type Id = string;
export interface Volume extends AtlasBook {
  epub: string;
  sections: { id: Id; name: string; file: string; first?: number; viewpoint?: string }[];
}

export interface Observation {
  id: Id;
  kind: EntryKind;
  name: string;
  volume: Id;
  section: Id;
  scene: number;
  file?: string;
  paragraph: number;
  end?: number;
  text: string;
  time: string;
  certainty: Certainty;
  mention?: boolean;
  at?: Id;
  stops?: Id[];
  // Per-leg shaping points do not become named stops.
  via?: Point[][];
  // An order on a supported calendar, independent of release order.
  interval?: [number, number];
  comparisonOf?: Id;
  comparisonWith?: Id;
  calendarMonth?: string;
  table?: string;
  after?: Id;
  subject?: Id;
  control?: { holder: string; order: number };
}

export type Passage = Pick<Observation, 'volume' | 'section' | 'scene' | 'paragraph' | 'file' | 'end'>;

type Road = { id: Id; name: string; points: Point[]; rank: 'lane' | 'trunk' | 'road'; note: string } & (
  | { plate: Id; passage?: never }
  | { passage: Passage; plate?: never }
);

export interface Review {
  // The source survey remains in plate units. Fit all geographic controls
  // together at publication, before water interpolation and snapshot release.
  sheetFit?: { eastings: Point[]; southings: Point[] };
  gatePlatePlaces?: boolean;
  id: Id;
  title: string;
  label?: string;
  overview?: Id[];
  northernEdge?: import('../engine/terrain/survey.ts').SurveyEdge & { plate: Id };
  southernEdges?: (import('../engine/terrain/survey.ts').SurveyEdge & { plate: Id })[];
  // References for unlabeled physical geometry only. Never imply an edition's release.
  physicalSources?: { id: Id; title: string; bounds?: [number, number, number, number] }[];
  strokes?: { plate: Id; kind: 'boundary' | 'rampart'; points: Point[] }[];
  easternSurvey?: { plate: Id; extendNorth?: boolean }[];
  space: Id;
  era: string;
  calendar: string;
  palette: { land: string; sea: string; mountain: string; roof: string };
  plates: {
    id: Id;
    title: string;
    file: string;
    volume?: Id;
    repeats?: Id[];
    also?: Id[];
    waters?: Id[];
    reference?: boolean;
    after?: Id;
    bounds?: [number, number, number, number];
  }[];
  approaches?: (Pick<
    import('../engine/series/approach.ts').Approach,
    'place' | 'form' | 'note' | 'anchor' | 'focus' | 'fit' | 'crossing' | 'site'
  > &
    (
      | { plate: Id }
      | (Pick<Observation, 'volume' | 'section' | 'scene' | 'paragraph' | 'file' | 'end'> & {
          lastScene?: number;
        })
    ))[];
  towns?: { city: Id; plate: Id; plan: import('../engine/terrain/printed-town.ts').PrintedTown }[];
  places: (Omit<Geography, 'source'> & {
    plate: Id;
    learned?: Passage;
    mentioned?: Passage;
    located?: Passage;
  })[];
  roads?: Road[];
  water: {
    id: Id;
    kind: 'lake' | 'coast' | 'river' | 'canal';
    points: Point[];
    plate: Id;
    width?: number;
    label?: string;
    holes?: Point[][];
  }[];
  cover?: (LandCover & { id: Id; plate: Id })[];
  ridges: { id: Id; points: Point[]; width: number; height: number; plate: Id }[];
  volumes: Volume[];
  events: Observation[];
}

export interface ChartData {
  source: SeriesSource;
  northernEdge?: import('../engine/terrain/survey.ts').SurveyEdge;
  southernEdges?: import('../engine/terrain/survey.ts').SurveyEdge[];
  strokes?: import('../engine/terrain/plate-lines.ts').PlateLine[];
  survey?: import('../engine/terrain/survey.ts').SurveyBounds[];
  overview?: Id[];
  palette: Review['palette'];
  water: WaterFeature[];
  cover?: LandCover[];
  ridges: Pick<Review['ridges'][number], 'points' | 'width' | 'height'>[];
}

export interface Inventory {
  title: string;
  creator: string;
  digest: string;
  spine: { file: string; paragraphs: number; images: string[] }[];
  images: string[];
}

export interface Approval {
  version: 1;
  review: string;
  editions: { volume: string; title: string; digest: string }[];
}
