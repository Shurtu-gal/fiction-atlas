import { validSitePlan, type SitePlan } from './site-plan.ts';
import type { Point } from './atlas-types.ts';

// Structural forms belong to the shared renderer. A world chooses when and
// where the reader can see each form in the current checkpoint.
export const forms = [
  'wood',
  'glade',
  'loft',
  'meadow',
  'hill-village',
  'citadel',
  'terraces',
  'site',
] as const;
export type SiteForm = (typeof forms)[number];

export interface Approach {
  place: string;
  form: SiteForm;
  note: string;
  source: string;
  anchor?: Point;
  focus?: Point;
  site?: SitePlan;
  fit?: number;
  crossing?: { bridge: string; southRoad: string };
  volume?: string;
  section?: string;
}

function localPoint(p: unknown) {
  return (
    Array.isArray(p) &&
    p.length === 2 &&
    p.every(Number.isFinite) &&
    p[0] >= 0 &&
    p[0] <= 120 &&
    p[1] >= 0 &&
    p[1] <= 90
  );
}

export function validApproach(a: Approach) {
  return (
    a &&
    forms.includes(a.form) &&
    typeof a.place === 'string' &&
    typeof a.source === 'string' &&
    a.source.trim().length > 0 &&
    typeof a.note === 'string' &&
    a.note.trim().length > 0 &&
    (a.form === 'site' ? validSitePlan(a.site) : a.site === undefined) &&
    (a.anchor === undefined || localPoint(a.anchor)) &&
    (a.focus === undefined || localPoint(a.focus)) &&
    (a.fit === undefined || (Number.isFinite(a.fit) && a.fit >= 0.2 && a.fit <= 1.5)) &&
    (a.crossing === undefined ||
      (a.form === 'hill-village' &&
        typeof a.crossing?.bridge === 'string' &&
        typeof a.crossing.southRoad === 'string' &&
        a.crossing.bridge !== a.crossing.southRoad)) &&
    (a.volume === undefined && a.section === undefined
      ? ['wood', 'meadow'].includes(a.form)
      : typeof a.volume === 'string' && typeof a.section === 'string')
  );
}
