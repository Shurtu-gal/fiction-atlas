import * as THREE from 'three';
import type { MapPanel as Panel } from '../series/atlas-types.ts';

// Screen-space layout uses CSS pixels. Do not feed it world units or device pixels.
interface LabelContext {
  activePanel?: Panel;
  selection: string;
  local: boolean;
  regional: boolean;
  crossing: boolean;
}

export type Rect = { left: number; top: number; right: number; bottom: number };

export type Label = {
  element: HTMLElement;
  point: THREE.Vector3;
  ids: readonly string[];
  panel?: string;
  anchor: boolean;
  priority: number;
  stem?: HTMLElement;
  dot?: HTMLElement;
  pin?: boolean;
  secondary?: boolean;
  sheet?: Panel;
};

export function collides(a: Rect, b: Rect) {
  const gap = 4;
  return a.left < b.right + gap && a.right + gap > b.left && a.top < b.bottom + gap && a.bottom + gap > b.top;
}

// A fixed story dot can be the only indication of an unlocked site.
// Search one dot-width at a time near the region's centre, keeping the
// original caption if no free spot exists within two rows of its anchor.
export function regionGap(
  x: number,
  y: number,
  box: Rect,
  width: number,
  height: number,
  obstacles: readonly Rect[],
) {
  const w = box.right - box.left,
    h = box.bottom - box.top;
  for (const dy of [0, 18, -18, 35, -35]) {
    for (const dx of [0, 12, -12, 24, -24, 36, -36, 48, -48, 60, -60, 72, -72]) {
      const left = x - w / 2 + dx,
        top = y - h / 2 + dy;
      const candidate = { left, top, right: left + w, bottom: top + h };
      if (left < 7 || candidate.right > width - 7 || top < 8 || candidate.bottom > height - 8) continue;
      if (!obstacles.some((r) => collides(r, candidate))) return candidate;
    }
  }
  return box;
}

// Reserve the actual ink of a displaced pin and its leader. Its button's
// layout box stays at the name and does not contain the translated dot.
export function pinLeader(x: number, y: number, box: Rect): Rect[] {
  const dx = THREE.MathUtils.clamp(x, box.left, box.right) - x;
  const dy = THREE.MathUtils.clamp(y, box.top, box.bottom) - y;
  const marks = [{ left: x - 6, top: y - 6, right: x + 6, bottom: y + 6 }];
  // Trace the thin segment rather than blocking out a whole diagonal rectangle.
  const steps = Math.ceil(Math.hypot(dx, dy) / 6);
  for (let i = 1; i <= steps; i++) {
    const px = x + (i * dx) / steps,
      py = y + (i * dy) / steps;
    marks.push({ left: px - 1, top: py - 1, right: px + 1, bottom: py + 1 });
  }
  return marks;
}

export function labelBox(
  context: LabelContext,
  label: Label,
  x: number,
  y: number,
  itemWidth: number,
  itemHeight: number,
  width: number,
  height: number,
  occupied: readonly Rect[],
  ink: readonly Rect[],
) {
  const gap = label.element.classList.contains('quiet-stop')
    ? 5
    : label.element.dataset.waypoint !== undefined
      ? 7
      : label.ids.includes('crest-walk')
        ? 54
        : label.element.classList.contains('route-label')
          ? 35
          : 15;
  const preferredTop = label.anchor ? y - itemHeight / 2 : y - itemHeight - gap;
  const pin = label.pin;
  const preferredLeft = label.anchor && pin && itemWidth > 24 ? x - 8 : x - itemWidth / 2;
  if (label.anchor && pin) {
    label.element.classList.remove('pin-right');
    for (const right of [false, true]) {
      const left = right ? x - itemWidth + 8 : preferredLeft;
      const box = { left, top: preferredTop, right: left + itemWidth, bottom: preferredTop + itemHeight };
      if (
        left < 2 ||
        box.right > width - 2 ||
        box.top < 3 ||
        box.bottom > height - 3 ||
        occupied.some((other) => collides(other, box))
      )
        continue;
      label.element.classList.toggle('pin-right', right);
      return box;
    }
    if (label.element.classList.contains('dot-only')) return;
  }
  if (label.anchor && label.priority < 5 && label.panel !== context.activePanel?.id) {
    const box = {
      left: preferredLeft,
      top: preferredTop,
      right: preferredLeft + itemWidth,
      bottom: preferredTop + itemHeight,
    };
    if (
      box.left < 2 ||
      box.right > width - 2 ||
      box.top < 3 ||
      box.bottom > height - 3 ||
      occupied.some((other) => collides(other, box))
    )
      return;
    return box;
  }
  const continent = label.sheet?.geography?.kind === 'continent';
  const street = context.local && label.ids.includes(context.selection);
  const trace =
    label.element.classList.contains('route-label') &&
    label.ids.includes(context.selection) &&
    (!context.activePanel?.geography || street);
  const shore =
    label.anchor &&
    context.regional &&
    label.panel === context.activePanel?.id &&
    (label.sheet?.geography?.kind === 'lake' || label.sheet?.geography?.kind === 'island');
  const offsets = shore
    ? [itemWidth / 2 + 60, -itemWidth / 2 - 60, 0]
    : continent
      ? [0, 17, -17, 37, -37]
      : trace
        ? [-(itemWidth / 2 + 34), itemWidth / 2 + 34, -92, 92, 0]
        : [0, 17, -17, 37, -37, 58, -58, 84, -84, 108, -108, -itemWidth - 16, -itemWidth - 42];
  const crossing = context.crossing && !label.anchor;
  const rows = shore
    ? [0, -28, 28, -72, 72, -105, 105]
    : crossing
      ? [-74, -103, -54, 79, -123, -32, 0]
      : street
        ? [-100, -83, -67, -39, 0, itemHeight + 110]
        : continent
          ? [0, -18, 18, -31, 31, -46, 46, -64, 64]
          : [0, -18, itemHeight + 29, -35, 35, -57, 57, -79, 79];
  // Moving a name a few pixels off the row is better than running a
  // leader across a second city. Search by distance to the ink edge,
  // retaining the usual horizontal preference for equally short stems.
  const nearby = label.anchor && !continent && !shore && label.panel !== context.activePanel?.id;
  let best: Rect | undefined,
    score = Infinity;
  for (const dy of rows) {
    if (nearby && Math.abs(dy) - itemHeight / 2 > score) continue;
    for (const dx of offsets) {
      const left = THREE.MathUtils.clamp(preferredLeft + dx, 7, Math.max(7, width - itemWidth - 7));
      const top = THREE.MathUtils.clamp(preferredTop + dy, 8, Math.max(8, height - itemHeight - 8));
      const placement = { left, top, right: left + itemWidth, bottom: top + itemHeight };
      const length = Math.hypot(
        Math.max(0, left - x, x - placement.right),
        Math.max(0, top - y, y - placement.bottom),
      );
      const cost = length + 0.16 * Math.abs(dy) + 0.085 * Math.abs(left + itemWidth / 2 - x);
      if ((nearby && cost >= score) || occupied.some((other) => collides(other, placement))) continue;
      // The two flush positions above are the only ones where a city's
      // dot is already aligned. Never put the true point under its name.
      if (pin && nearby && length === 0) continue;
      // A displaced regional name can point across a different region
      // on a narrow overview. Defer it until there is room or it is selected.
      if (nearby && length > 56 && label.element.classList.contains('area-name')) continue;
      if (nearby && (pin || length >= 9)) {
        const leader = pinLeader(x, y, placement);
        if (leader.some((mark, i) => (pin || i > 0) && ink.some((other) => collides(other, mark)))) continue;
      }
      if (!nearby || cost === 0) return placement;
      score = cost;
      best = placement;
    }
  }
  return best;
}
