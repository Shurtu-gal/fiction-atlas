export type Point = readonly [x: number, z: number];
export type EntryKind = 'place' | 'character' | 'army' | 'route';
export type Certainty = 'stated' | 'reported' | 'approximate';
export type SightingScope = 'members' | 'remnants';

export interface RegionalJourney {
  path: Point[];
  stops: { index: number; name: string }[];
  note: string;
}

export interface SourceRef {
  section: string;
  scene: number;
  paragraph: number;
  /** Present for citations counted in the ten-book omnibus. */
  volume?: string;
  end?: number;
  /** A table after the cited paragraph, within the same section. */
  table?: string;
}

export interface Terrain {
  permanent?: boolean;
  shape: readonly Point[];
  tone: 'water' | 'river' | 'land' | 'field' | 'ridge' | 'cliff' | 'building' | 'road';
  height?: number;
  after?: string;
  source?: SourceRef;
}

export interface WorldAnchor {
  at: Point;
  certainty: 'mapped' | 'approximate';
  radius?: number;
  evidence: string;
}

export interface ReliefGrid {
  columns: number;
  rows: number;
  heights: readonly number[];
  colors?: readonly string[];
}

export interface TerrainMesh {
  color: string;
  positions: readonly number[];
  indices: readonly number[];
}

export interface Panel {
  id: string;
  name: string;
  period: string;
  after: string;
  source: SourceRef;
  terrain: readonly Terrain[];
  anchor?: WorldAnchor;
  profile?: 'coast' | 'city' | 'headland' | 'approach' | 'avenue';
  sightline?: { from: Point; to: Point; after: string; source: SourceRef };
  relief?: { after: string; source: SourceRef; field: ReliefGrid; details?: readonly TerrainMesh[] };
}

interface Claim {
  subject: string;
  after: string;
  source: SourceRef;
  text?: string;
  area?: string;
  reported?: boolean;
}

export type Fact = Claim &
  (
    | { kind: 'name'; name: string; aliases?: readonly string[] }
    | { kind: 'mention' }
    | { kind: 'affiliation'; label: string }
    | { kind: 'placement'; panel: string; at: Point; radius?: number; evidence?: string }
    | {
        kind: 'sighting';
        event: number;
        when: string;
        place?: string;
        figures?: number;
        condition?: 'fallen';
        scope?: SightingScope;
        certainty: 'stated' | 'reported';
      }
    | {
        kind: 'route';
        panel?: string;
        points?: readonly Point[];
        regional?: RegionalJourney;
        certainty: Certainty;
      }
  );

export interface AtlasData {
  checkpointIds: readonly string[];
  /** Compiler-only replacements in disclosure order. Excluded from snapshots. */
  changes?: readonly Panel[];
  identities?: readonly { after: string; source: SourceRef; from: string; into: string }[];
  panels: readonly Panel[];
  subjects: readonly { id: string; kind: EntryKind }[];
  facts: readonly Fact[];
}

interface Plot {
  panel: string;
  at: Point;
  radius?: number;
  evidence?: string;
}

export interface Reference {
  source: SourceRef;
  after: string;
  mention?: true;
  storyTime?: string;
  text: string;
  certainty: Certainty;
  when?: string;
  sighting?: 'last' | 'earlier' | 'reported';
  /** Area of the earlier direct observation, never a reconstructed track. */
  area?: string;
  place?: string;
  scope?: SightingScope;
}

export interface JourneyComparison {
  with: string;
  interval: readonly [first: number, last: number];
  month: string;
}

export interface AtlasEntry {
  control?: { holder: string; order: number };
  id: string;
  kind: EntryKind;
  name: string;
  aliases: string[];
  affiliation?: string;
  figures?: number;
  condition?: 'fallen';
  area?: string;
  plot?: Plot;
  route?: { panel?: string; points?: readonly Point[]; regional?: RegionalJourney; certainty: Certainty };
  comparison?: JourneyComparison;
  lastSeen?: { place: string; when: string; scope?: SightingScope };
  references: Reference[];
}

export interface MapLandmark {
  model: string;
  at: Point;
  source: SourceRef;
}

export interface Snapshot {
  checkpoint: string;
  panels: readonly Panel[];
  entries: AtlasEntry[];
  landmarks?: readonly MapLandmark[];
}

// Only features visible on the source sheet belong here. Narrative changes
// and chapter-specific architecture live on a released Approach instead.
export const settlementMarks = ['town', 'castle', 'village', 'city', 'capital', 'site', 'tower'] as const;
export type SettlementMark = (typeof settlementMarks)[number];

export interface Geography {
  id: string;
  name: string;
  kind: 'continent' | 'sea' | 'region' | 'city' | 'island' | 'channel' | 'lake';
  at: Point;
  note: string;
  source: string;
  approximate: boolean;
  radius?: number;
  mark?: SettlementMark;
  // Palette and roof forms for the illustrative layer only.
  vernacular?: import('../../assets/architecture/vernacular.ts').District;
  prominent?: boolean;
}

// Story records always retain chapter citations. A physical sheet has a map
// source instead, so it never needs a fabricated chapter or scene number.
export interface PhysicalSheet {
  terrain: readonly Terrain[];
  relief?: Pick<NonNullable<Panel['relief']>, 'field' | 'details'> & { source?: SourceRef };
  profile?: Panel['profile'];
  radius?: number;
}
export interface MapPanel extends PhysicalSheet {
  id: string;
  name: string;
  anchor?: WorldAnchor;
  geography?: Geography;
  sightline?: Panel['sightline'];
  hasStory?: boolean;
  charted?: boolean;
  schematicTown?: boolean;
  junction?: { bridge: readonly Point[]; southRoad: readonly Point[] };
  approach?: import('./approach.ts').Approach;
  town?: import('../terrain/printed-town.ts').PrintedTown;
  plan?: { note: string; source: string; edition?: string };
}
export interface MapSnapshot extends Omit<Snapshot, 'panels'> {
  panels: readonly MapPanel[];
  names?: readonly import('../reading/chart-names.ts').MapName[];
}
