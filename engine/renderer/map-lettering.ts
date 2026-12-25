import { along, type MapName } from '../reading/chart-names.ts';
import type { Point } from '../series/atlas-types.ts';

type Box = { left: number; top: number; right: number; bottom: number };
const svg = <K extends keyof SVGElementTagNameMap>(tag: K) =>
  document.createElementNS('http://www.w3.org/2000/svg', tag);
type Line = {
  feature: MapName;
  group: SVGGElement;
  guide: SVGPathElement;
  caption: SVGTextElement;
  text: SVGTextPathElement;
  length: number;
  short?: string;
  shortLength?: number;
};
type Projection = (p: Point, local: boolean) => Point | undefined;
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function compactLabelBox(x: number, y: number, c: number, s: number, half: number, bend: number): Box {
  // The quadratic baseline runs between zero and bend. Reserve space
  // for the 14px lettering and its outline above and below that baseline.
  const top = Math.min(0, bend) - 15,
    bottom = Math.max(0, bend) + 6;
  const middle = (top + bottom) / 2,
    height = (bottom - top) / 2;
  const cx = x - s * middle,
    cy = y + c * middle;
  const ex = Math.abs(c * half) + Math.abs(s * height);
  const ey = Math.abs(s * half) + Math.abs(c * height);
  return { left: cx - ex, right: cx + ex, top: cy - ey, bottom: cy + ey };
}

// Only visible type is drawn. An invisible guide sets the curvature and never
// masquerades as a road, boundary or route. All dimensions here are CSS pixels.
export class MapLettering {
  private root = svg('svg');
  private lines: Line[] = [];
  private roads: { feature: MapName; edge: SVGPathElement; core: SVGPathElement }[] = [];
  private select: (label: MapName) => void;

  constructor(select: (label: MapName) => void) {
    this.select = select;
    this.root.classList.add('atlas-type');
    this.root.setAttribute('aria-hidden', 'true');
  }

  reset(container: HTMLElement, names: readonly MapName[], story?: ReadonlySet<string>) {
    this.root.replaceChildren();
    this.lines = [];
    this.roads = [];
    // A standing road is a solid stroke. Its text may move for legibility
    // while the original line and its junctions stay in map coordinates.
    for (const feature of names)
      if (feature.roadRank) {
        const edge = svg('path'),
          core = svg('path');
        edge.style.stroke = '#563b28';
        core.style.stroke = feature.roadRank === 'trunk' ? '#ffdda2' : '#ecd19c';
        core.dataset.standingRoad = feature.id;
        for (const path of [edge, core]) {
          path.style.strokeLinejoin = path.style.strokeLinecap = 'round';
          path.style.pointerEvents = 'none';
        }
        this.roads.push({ feature, edge, core });
      }
    this.root.append(...this.roads.map((r) => r.edge), ...this.roads.map((r) => r.core));
    container.prepend(this.root);
    for (const [i, feature] of names.entries()) {
      const group = svg('g'),
        guide = svg('path'),
        caption = svg('text'),
        text = svg('textPath');
      group.dataset.chartName = feature.id;
      if (story?.has(feature.id)) {
        group.classList.add('active-story');
        group.dataset.mapPanel = feature.id;
      }
      group.classList.add(feature.kind);
      guide.id = 'legend-path-' + i;
      guide.setAttribute('d', 'M 0 20 L 1400 20');
      text.setAttribute('href', '#' + guide.id);
      text.setAttribute('startOffset', '50%');
      text.textContent = feature.name;
      caption.setAttribute('text-anchor', 'middle');
      caption.addEventListener('click', () => this.select(feature));
      caption.append(text);
      if (feature.kind === 'town') {
        const ring = svg('circle');
        ring.setAttribute('r', '3.5');
        ring.addEventListener('click', () => this.select(feature));
        group.append(ring);
      }
      group.append(guide, caption);
      this.root.append(group);
      const short =
        feature.kind === 'river' && !feature.city
          ? feature.aliases?.find((a) => a.startsWith('R. '))
          : undefined;
      this.lines.push({ feature, group, guide, caption, text, length: 0, short });
    }
    for (const line of this.lines)
      line.length = line.caption.getComputedTextLength() || line.feature.name.length * 8;
    for (const line of this.lines) if (line.short) line.text.textContent = line.short;
    for (const line of this.lines)
      if (line.short) line.shortLength = line.caption.getComputedTextLength() || line.short.length * 8;
    for (const line of this.lines) line.group.style.display = 'none';
  }

  draw(
    width: number,
    height: number,
    zoom: number,
    city: string | undefined,
    charted: ((p: Point) => boolean) | undefined,
    selected: string,
    project: Projection,
    occupied: Box[],
  ) {
    for (const { feature, edge, core } of this.roads) {
      const chosen = feature.id === selected;
      const rank = feature.roadRank === 'trunk' ? 1 : feature.roadRank === 'road' ? 0.78 : 0.56;
      let path = '',
        span = 0,
        previous: Point | undefined;
      if (!city && (zoom > 2 || chosen))
        for (const p of feature.path) {
          const q = charted && !charted(p) ? undefined : project(p, false);
          if (q) {
            if (previous) span += distance(previous, q);
            path += (previous ? 'L' : 'M') + q[0].toFixed(2) + ' ' + q[1].toFixed(2);
          }
          previous = q;
        }
      const alpha = chosen ? 1 : Math.min(1, Math.max(0, (span * rank - 28) / 55));
      const weight = rank * Math.min(3.25, 1 + zoom * 0.028) + (chosen ? 0.75 : 0);
      for (const stroke of [edge, core]) {
        stroke.style.display = alpha && span ? '' : 'none';
        if (!alpha || !span) continue;
        stroke.setAttribute('d', path);
        stroke.style.opacity = String(alpha * (stroke === edge ? 0.72 : 0.95));
        stroke.style.strokeWidth = String(weight + (stroke === edge ? 1.32 : 0));
      }
    }
    // At city scale a river can span several districts. Give the districts
    // first choice of label position and shift the river along its course.
    const priority: Partial<Record<MapName['kind'], number>> = {
      hill: 5,
      range: 4,
      water: city ? 0 : 5,
      river: 3,
      canal: 2,
      district: city ? 4 : 1,
      town: -1,
    };
    const score = (l: Line) =>
      l.feature.id === selected ? 100 : (l.feature.maps.length ? 6 : 0) + (priority[l.feature.kind] ?? 0);
    const lines = this.lines.slice().sort((a, b) => score(b) - score(a));
    for (const { feature: f, group, guide, length: fullLength, text, short, shortLength } of lines) {
      const active = selected === f.id;
      group.classList.toggle('chosen', active);
      group.style.display = 'none';
      if (!active && f.id === 'lake-blued' && !f.maps.length) continue;
      if (city !== f.city || (!active && !city && (zoom < 1.45 || (charted && !charted(along(f.path, 0.5))))))
        continue;
      // Town guides describe an approximate area. Keep the small ring fixed
      // to its centre even as the caption switches sides to avoid a collision.
      if (f.kind === 'town') {
        const p = project(along(f.path, 0.5), false);
        if (!p || (!active && zoom < 5)) continue;
        const [x, y] = p;
        const half = fullLength * 0.5 + 4;
        for (const [dx, dy] of [
          [half + 5, 4],
          [-half - 5, 4],
          [0, -9],
          [0, 20],
        ]) {
          const box = {
            left: x + Math.min(-5, dx - half),
            right: x + Math.max(5, dx + half),
            top: y + Math.min(-5, dy - 15),
            bottom: y + Math.max(5, dy + 5),
          };
          if (box.left < 4 || box.top < 4 || box.right > width - 4 || box.bottom > height - 4) continue;
          if (
            occupied.some(
              (r) =>
                box.left < r.right + 3 &&
                box.right > r.left - 3 &&
                box.top < r.bottom + 2 &&
                box.bottom > r.top - 2,
            )
          )
            continue;
          guide.setAttribute('d', 'M ' + (dx - half) + ' ' + dy + ' h ' + 2 * half);
          group.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
          group.style.display = '';
          occupied.push(box);
          break;
        }
        continue;
      }
      const points = f.path.map((point) => project(point, Boolean(city))).filter((p): p is Point => !!p);
      if (points.length < 2) continue;
      const span = points.slice(1).reduce((s, p, i) => s + distance(p, points[i]), 0);
      // At campaign scale use the short spelling printed on the plate.
      // A selected river always shows its full searchable name.
      const compact = !active && short && shortLength && span < fullLength * 2.6;
      const length = compact ? shortLength : fullLength;
      if (short && text.textContent !== (compact ? short : f.name))
        text.textContent = compact ? short : f.name;
      const watercourse = f.kind === 'river' || f.kind === 'canal';
      if (
        !active &&
        span <
          length *
            (city && f.kind === 'hill' ? 0.36 : city || watercourse || f.kind === 'water' ? 0.54 : 0.75)
      )
        continue;
      if (points[0][0] > points[points.length - 1][0]) points.reverse();
      const half = length * 0.5 + (compact ? 4 : 9);
      const fraction = Math.min(0.47, half / Math.max(1, span));
      let placed = false;
      for (const t of [0.5, 0.38, 0.62, 0.24, 0.76]) {
        const p = along(points, t),
          a = along(points, Math.max(0, t - fraction)),
          b = along(points, Math.min(1, t + fraction));
        const dx = b[0] - a[0],
          dy = b[1] - a[1];
        let theta = Math.atan2(dy, dx);
        if (theta > Math.PI / 2) theta -= Math.PI;
        if (theta < -Math.PI / 2) theta += Math.PI;
        if (city && f.kind !== 'river' && f.kind !== 'canal' && f.kind !== 'road')
          theta = Math.max(-0.48, Math.min(0.48, theta));
        const c = Math.cos(theta),
          s = Math.sin(theta);
        const bend = Math.max(
          -half * 0.21,
          Math.min(half * 0.21, ((a[1] + b[1]) / 2 - p[1]) * c - ((a[0] + b[0]) / 2 - p[0]) * s),
        );
        // A small lake, quay or market should still be visible beneath its name.
        const point =
          city && (f.kind === 'water' || f.kind === 'landmark' || f.kind === 'island') && span < length * 1.6;
        const offsets = compact
          ? [-13, 13, 0, -22, 22, -30, 30]
          : active
            ? point
              ? [-22, 22, -39, 39, 0]
              : [0, -19, 20, -36, 39]
            : point
              ? [-16, 16, 0]
              : f.kind === 'district' || watercourse
                ? [0, -12, 13, -21, 21]
                : [0, -12, 13];
        for (const offset of offsets) {
          const x = p[0] - s * offset,
            y = p[1] + c * offset + 3;
          const ex = Math.abs(c * half) + Math.abs(s * 10) + Math.abs(s * bend);
          const ey = Math.abs(s * half) + Math.abs(c * 11) + Math.abs(c * bend);
          const box = compact
            ? compactLabelBox(x, y, c, s, half, bend)
            : { left: x - ex, right: x + ex, top: y - ey - 3, bottom: y + ey };
          if (box.left < 5 || box.top < 5 || box.right > width - 5 || box.bottom > height - 5) continue;
          if (
            occupied.some(
              (r) =>
                box.left < r.right + 3 &&
                box.right > r.left - 3 &&
                box.top < r.bottom + 2 &&
                box.bottom > r.top - 2,
            )
          )
            continue;
          guide.setAttribute('d', 'M ' + -half + ' ' + bend + ' Q 0 ' + -bend + ' ' + half + ' ' + bend);
          group.setAttribute(
            'transform',
            'translate(' + x + ' ' + y + ') rotate(' + (theta * 180) / Math.PI + ')',
          );
          group.style.display = '';
          occupied.push(box);
          placed = true;
          break;
        }
        if (placed) break;
      }
    }
  }
}
