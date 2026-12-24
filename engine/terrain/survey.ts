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
  const edges = bounds.map(sheet => {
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
