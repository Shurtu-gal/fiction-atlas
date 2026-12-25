export type WaterPoint = readonly [x: number, z: number];
export type WaterKind = 'coast' | 'ocean' | 'island' | 'lake' | 'river' | 'canal' | 'inlet' | 'flood';
export type WaterImportance = 'landmark' | 'major' | 'ordinary';
export type WaterGeometry =
  | { type: 'polygon'; rings: readonly (readonly WaterPoint[])[] }
  | { type: 'line'; points: readonly WaterPoint[]; width: number };

export interface WaterFeature {
  id: string;
  kind: WaterKind;
  geometry: WaterGeometry;
  importance: WaterImportance;
  source: string;
  precision: 'registered' | 'schematic' | 'illustrative';
  release: string;
  frame?: string;
  transform?: { origin: WaterPoint; scale: number };
  elevation?: number;
  anchor?: WaterPoint;
  connections?: readonly { id: string; vertex: number }[];
}

export function waterSegmentDistanceSq(x: number, z: number, a: WaterPoint, b: WaterPoint) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const u = x - a[0],
    v = z - a[1];
  const length = dx * dx + dz * dz;
  const t = length ? Math.min(1, Math.max(0, (u * dx + v * dz) / length)) : 0;
  return (u - dx * t) ** 2 + (v - dz * t) ** 2;
}

export function waterLineDistance(path: readonly WaterPoint[], x: number, z: number) {
  let nearest = Infinity;
  for (let i = 1; i < path.length; i++)
    nearest = Math.min(nearest, waterSegmentDistanceSq(x, z, path[i - 1], path[i]));
  return Math.sqrt(nearest);
}

type WaterEdge = { a: WaterPoint; b: WaterPoint; left: number; right: number; top: number; bottom: number };
type WaterBounds = Pick<WaterEdge, 'left' | 'right' | 'top' | 'bottom'>;

export function waterBounds(points: readonly WaterPoint[]): WaterBounds {
  const xs = points.map((point) => point[0]),
    zs = points.map((point) => point[1]);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...zs), bottom: Math.max(...zs) };
}

function waterEdges(points: readonly WaterPoint[], closed: boolean) {
  const edges: WaterEdge[] = [];
  for (let i = 0; i < points.length - Number(!closed); i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    edges.push({
      a,
      b,
      left: Math.min(a[0], b[0]),
      right: Math.max(a[0], b[0]),
      top: Math.min(a[1], b[1]),
      bottom: Math.max(a[1], b[1]),
    });
  }
  return edges;
}

function indexWaterEdges(edges: readonly WaterEdge[], radius: number) {
  const rows = new Map<number, WaterEdge[]>();
  for (const edge of edges) {
    const lo = Math.floor(edge.top - radius),
      hi = Math.floor(edge.bottom + radius);
    for (let row = lo; row <= hi; row++) {
      const bucket = rows.get(row) ?? [];
      if (!bucket.length) rows.set(row, bucket);
      bucket.push(edge);
    }
  }
  return rows;
}

// Positive inside. With a finite radius, sample a row of nearby edges and
// retain the signed result beyond the band without searching the rest.
export function waterPolygonSampler(rings: readonly (readonly WaterPoint[])[], radius = Infinity) {
  const edges = rings.flatMap((ring) => waterEdges(ring, true));
  const rows = Number.isFinite(radius) ? indexWaterEdges(edges, radius) : undefined;
  return (x: number, z: number) => {
    let distance = radius * radius,
      inside = false;
    for (const { a, b, left, right } of rows ? (rows.get(Math.floor(z)) ?? []) : edges) {
      if (a[1] > z !== b[1] > z && x < a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])) inside = !inside;
      if (x >= left - radius && x <= right + radius)
        distance = Math.min(distance, waterSegmentDistanceSq(x, z, a, b));
    }
    return Math.sqrt(distance) * (inside ? 1 : -1);
  };
}

interface CompiledWaterFeature extends WaterFeature {
  bounds: WaterBounds;
  distance(x: number, z: number): number;
}

export interface WaterNetwork {
  features: readonly CompiledWaterFeature[];
  junctions: ReadonlyMap<string, WaterPoint>;
  shoreDistance(x: number, z: number): number;
}

export function compileWater(
  input: readonly WaterFeature[],
  released: (rule: string) => boolean = () => false,
): WaterNetwork {
  const ids = new Set<string>();
  const junctions = new Map<string, WaterPoint>();
  const features: CompiledWaterFeature[] = [];

  for (const feature of input) {
    if (ids.has(feature.id)) throw new Error('Duplicate water feature ' + feature.id);
    ids.add(feature.id);
    if (feature.release !== 'permanent' && !released(feature.release)) continue;

    const transform = feature.transform;
    if (transform && (!(transform.scale > 0) || !Number.isFinite(transform.scale))) {
      throw new Error('Invalid water scale for ' + feature.id);
    }
    const chartPoint = ([x, z]: WaterPoint): WaterPoint =>
      transform
        ? [transform.origin[0] + x * transform.scale, transform.origin[1] + z * transform.scale]
        : [x, z];
    const geometry: WaterGeometry =
      feature.geometry.type === 'line'
        ? {
            type: 'line',
            points: feature.geometry.points.map(chartPoint),
            width: feature.geometry.width * (transform?.scale ?? 1),
          }
        : { type: 'polygon', rings: feature.geometry.rings.map((ring) => ring.map(chartPoint)) };
    const points = geometry.type === 'line' ? geometry.points : geometry.rings[0];
    if (
      geometry.type === 'line'
        ? points.length < 2 || !(geometry.width > 0)
        : !points || geometry.rings.some((ring) => ring.length < 3)
    )
      throw new Error('Invalid water geometry for ' + feature.id);

    for (const join of feature.connections ?? []) {
      const next = points[join.vertex],
        previous = junctions.get(join.id);
      if (!next || (previous && Math.hypot(next[0] - previous[0], next[1] - previous[1]) > 1e-5)) {
        throw new Error('Discontinuous water connection ' + join.id + ' at ' + feature.id);
      }
      junctions.set(join.id, next);
    }
    const distance =
      geometry.type === 'polygon'
        ? waterPolygonSampler(geometry.rings)
        : (x: number, z: number) => geometry.width / 2 - waterLineDistance(geometry.points, x, z);
    features.push({
      ...feature,
      geometry,
      bounds: waterBounds(points),
      distance,
      transform: undefined,
      anchor: feature.anchor && chartPoint(feature.anchor),
    });
  }

  return { features, junctions, shoreDistance: shoreSampler(features) };
}

// Terrain ramps saturate a short distance from a bank. Clip only that
// sampler, leaving the full network available to placement and route tests.
export function shoreBand(network: WaterNetwork, radius: number) {
  if (!Number.isFinite(radius) || radius <= 0) throw Error('Invalid shoreline radius');
  const local = network.features.map((feature) => {
    const { geometry, bounds } = feature;
    const reach = radius + (geometry.type === 'line' ? geometry.width * 0.5 : 0);
    // A long meandering river can cover a whole tile with its bounds.
    // Visit only segments within the same bank band as the sample.
    const sample =
      geometry.type === 'polygon'
        ? waterPolygonSampler(geometry.rings, radius)
        : geometry.points.length > 36
          ? channelBand(geometry, reach)
          : feature.distance;
    const distance = (x: number, z: number) => {
      if (
        x < bounds.left - reach ||
        x > bounds.right + reach ||
        z < bounds.top - reach ||
        z > bounds.bottom + reach
      )
        return -radius;
      return Math.min(radius, Math.max(-radius, sample(x, z)));
    };
    return { ...feature, distance, reach };
  });
  if (local.length < 5) return shoreSampler(local, radius);
  // A detailed patch can ask for the bank distance 100,000 times. Reuse
  // the short list of features that can reach each block, including any
  // enclosing landmass even where the coast itself is far away.
  const hasLand = local.some((f) => f.kind === 'coast');
  const blocks = new Map<number, Map<number, ReturnType<typeof shoreSampler>>>();
  const size = 32;
  return (x: number, z: number) => {
    const i = Math.floor(x / size),
      j = Math.floor(z / size);
    let row = blocks.get(j);
    if (!row) {
      row = new Map();
      blocks.set(j, row);
    }
    let sample = row.get(i);
    if (!sample) {
      const nearby = local.filter(
        ({ bounds: b, reach }) =>
          b.right + reach >= i * size &&
          b.left - reach <= (i + 1) * size &&
          b.bottom + reach >= j * size &&
          b.top - reach <= (j + 1) * size,
      );
      sample = shoreSampler(nearby, radius, hasLand);
      row.set(i, sample);
    }
    return sample(x, z);
  };
}

function channelBand(line: Extract<WaterGeometry, { type: 'line' }>, reach: number) {
  const rows = indexWaterEdges(waterEdges(line.points, false), reach);
  return (x: number, z: number) => {
    let distance = reach * reach;
    const edges = rows.get(Math.floor(z));
    if (edges)
      for (const edge of edges) {
        if (x < edge.left - reach || x > edge.right + reach) continue;
        distance = Math.min(distance, waterSegmentDistanceSq(x, z, edge.a, edge.b));
      }
    return line.width * 0.5 - Math.sqrt(distance);
  };
}

function shoreSampler(features: readonly CompiledWaterFeature[], radius = Infinity, chartedLand = false) {
  const coasts = features.filter((feature) => feature.kind === 'coast');
  const overrides = features.filter((feature) => feature.kind === 'island');
  const water = features.filter((feature) => feature.kind !== 'coast' && feature.kind !== 'island');
  return (x: number, z: number) => {
    let distance = -radius;
    if (coasts.length || chartedLand) {
      let dry = -radius;
      for (const feature of coasts) dry = Math.max(dry, feature.distance(x, z));
      distance = -dry;
    }
    for (const feature of water) distance = Math.max(distance, feature.distance(x, z));
    for (const feature of overrides) distance = Math.min(distance, -feature.distance(x, z));
    return distance;
  };
}

// Quadratic smoothing for surveyed control polygons. Paint and distance
// sampling share the same points between each pair of controls.
export function roundWaterRing(points: readonly WaterPoint[], samples = 10): readonly WaterPoint[] {
  return points.flatMap(([x, z], index, controls) => {
    const previous = controls[(index + controls.length - 1) % controls.length];
    const next = controls[(index + 1) % controls.length];
    return Array.from({ length: samples }, (_, i): WaterPoint => {
      const a = 0.5 * (1 - i / samples) ** 2;
      const b = 0.5 * (i / samples) ** 2;
      return [x + a * (previous[0] - x) + b * (next[0] - x), z + a * (previous[1] - z) + b * (next[1] - z)];
    });
  });
}

// The existing plate transcriptions use absolute SVG M, L, Q, T and Z.
// Flatten each curve once so canvas, distance and Three all see the same edge.
export function traceWaterPath(path: string, error = 0.035): WaterPoint[][] {
  const tokens = path.match(/[MLQTZ]|-?\d*\.?\d+/gi) ?? [];
  const shapes: WaterPoint[][] = [];
  let shape: WaterPoint[] = [],
    control: WaterPoint | undefined;
  let at: WaterPoint = [0, 0];
  let i = 0;
  const point = (): WaterPoint => [Number(tokens[i++]), Number(tokens[i++])];
  while (i < tokens.length) {
    const command = tokens[i++].toUpperCase();
    if (command === 'Z') {
      at = shape[0];
      control = undefined;
      continue;
    }
    if (command === 'M') {
      at = point();
      shape = [at];
      shapes.push(shape);
      control = undefined;
    } else if (command === 'L') {
      at = point();
      shape.push(at);
      control = undefined;
    } else if (command === 'Q' || command === 'T') {
      const previous = control;
      const bend: WaterPoint =
        command === 'Q' ? point() : previous ? [2 * at[0] - previous[0], 2 * at[1] - previous[1]] : at;
      const end = point();
      const errorBound = Math.hypot(at[0] - 2 * bend[0] + end[0], at[1] - 2 * bend[1] + end[1]) / 4;
      const count = Math.max(1, Math.ceil(Math.sqrt(errorBound / error)));
      for (let n = 1; n <= count; n++) {
        const t = n / count,
          u = 1 - t;
        shape.push([
          u * u * at[0] + 2 * u * t * bend[0] + t * t * end[0],
          u * u * at[1] + 2 * u * t * bend[1] + t * t * end[1],
        ]);
      }
      at = end;
      control = bend;
    } else {
      throw new Error('Unsupported water path command ' + command);
    }
  }
  return shapes;
}
