export type SurveyBounds = [number, number, number, number];

const eastInset = 22;
const eastFeather = 40;
const northFeather = 48;

function smoothFade(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

export function compileSurvey(bounds: readonly SurveyBounds[]): (x: number, z: number) => number {
  if (!bounds.length) throw new Error('Survey requires at least one sheet');
  const edges = bounds.map((sheet) => {
    const [west, north, east, south] = sheet;
    if (sheet.length !== 4 || !sheet.every(Number.isFinite) || west >= east || north >= south) {
      throw new Error('Invalid survey bounds: ' + sheet.join(', '));
    }
    return { east, north };
  });

  return (x, z) => {
    let unknown = 1;
    for (const { east, north } of edges) {
      const eastFade = smoothFade((x - east + eastInset) / eastFeather);
      const northFade = smoothFade((north - z) / northFeather);
      // The union of sheet coverages rounds the corner where two surveys meet.
      unknown *= 1 - (1 - eastFade) * (1 - northFade);
      if (unknown === 0) break;
    }
    return unknown;
  };
}

// A truncated landmass may meet a survey edge at a different latitude on
// each side. The enclosing polygon is needed for tessellation only.
export interface SurveyEdge {
  points: readonly (readonly [number, number])[];
  fade: number;
}
function horizontalMargin(edge: SurveyEdge, south: boolean) {
  const { points, fade } = edge;
  if (
    !Number.isFinite(fade) ||
    fade <= 0 ||
    points.length < 2 ||
    points.some(([x, y], i) => !Number.isFinite(x + y) || (i > 0 && x <= points[i - 1][0]))
  )
    throw Error('Invalid ' + (south ? 'southern' : 'northern') + ' survey margin');
  return (x: number, z: number) => {
    if (x < points[0][0] || x > points.at(-1)![0]) return 0;
    let i = 1;
    while (i < points.length - 1 && points[i][0] < x) i++;
    const [a, y] = points[i - 1],
      [b, h] = points[i];
    const difference = y + ((h - y) * (x - a)) / (b - a) - z;
    return smoothFade((south ? -difference : difference) / fade);
  };
}

export const northernMargin = (edge: SurveyEdge) => horizontalMargin(edge, false);
export const southernMargin = (edge: SurveyEdge) => horizontalMargin(edge, true);

// Several landmasses can end at a sheet edge with charted water between them.
export function surveyMargin(
  east?: readonly SurveyBounds[],
  north?: SurveyEdge,
  south?: readonly SurveyEdge[],
) {
  const masks = (south ?? []).map(southernMargin);
  if (east) masks.push(compileSurvey(east));
  if (north) masks.push(northernMargin(north));
  if (!masks.length) return undefined;
  if (masks.length === 1) return masks[0];
  return (x: number, z: number) => {
    let value = 0;
    for (const sample of masks) value = Math.max(value, sample(x, z));
    return value;
  };
}
