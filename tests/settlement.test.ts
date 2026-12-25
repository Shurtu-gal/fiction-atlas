import assert from 'node:assert/strict';
import { test } from 'node:test';
import { read } from '../importer/files.ts';
import { compileReview } from '../importer/compile.ts';
import type { Review } from '../importer/model.ts';
import type { ChartData } from '../engine/series/chart-data.ts';
import { compileCover } from '../engine/terrain/cover.ts';
import { compileWater, waterLineDistance } from '../engine/terrain/water.ts';
import { chartRelief } from '../engine/terrain/chart-relief.ts';
import { sketchSettlement } from '../engine/terrain/settlement.ts';
import { siteRelief } from '../engine/terrain/site-relief.ts';
import { chartWidth, chartDepth } from '../engine/camera/frame.ts';
import type { Reading } from '../engine/reading/reading.ts';
import type { Point, Snapshot } from '../engine/series/atlas-types.ts';
import { MathUtils } from 'three';

const nonBuildings = new Set(['rock', 'tree', 'pine', 'field', 'orchard']);
const homes = new Set(['house', 'rowhouse', 'hall']);

for (const id of ['inheritance', 'middle-earth', 'asoiaf']) {
  const data = read<Review>('series/' + id + '/review.json');
  const output = compileReview(data);
  const chart = output.get('worlds/' + id + '.json') as ChartData;
  const water = compileWater(chart.water);
  const cover = compileCover(chart.cover ?? []);
  const relief = chartRelief(chart.ridges);
  const cities = data.places.filter((p) => p.kind === 'city' && !p.learned);
  test(
    id +
      ' · all ' +
      cities.length +
      ' settlement sketches respect their banks and symbols at each road release',
    () => {
      const checkpoints = [...output.entries()].flatMap(([path, value]) =>
        path.startsWith('checkpoints/')
          ? [[path, (value as Snapshot & { reading: Reading }).reading] as const]
          : [],
      );
      const permanent = new Map(chart.source.geography.map((p) => [p.id, p]));
      const failures: string[] = [];
      for (const place of cities) {
        const name = place.id;
        const geography =
          permanent.get(name) ??
          checkpoints
            .find(([, r]) => r.locations?.some((p) => p.id === name))?.[1]
            .locations?.find((p) => p.id === name);
        assert(geography, name + ' never released');
        const {
          at: [x, z],
          mark,
          vernacular,
        } = geography;
        assert.equal(mark, place.mark, name);
        assert.equal(vernacular, place.vernacular, name);
        const scale = Math.min(0.16, (geography.radius ?? 10) * 0.027);
        const center: Point = [60, 45];
        const local = ([u, v]: Point): Point => [60 + (u - x) / scale, 45 + (v - z) / scale];
        const world = (u: number, v: number): Point => [x + (u - 60) * scale, z + (v - 45) * scale];
        const dry = (u: number, v: number) => {
          const [east, south] = world(u, v);
          return Math.min(
            u,
            120 - u,
            v,
            90 - v,
            Math.min(east, chartWidth - east, south, chartDepth - south, -water.shoreDistance(east, south)) /
              scale,
          );
        };
        // Approximate the generic close terrain before its mesh is sampled.
        const baseHeight = (u: number, v: number) => {
          const point = world(u, v);
          const bank = -water.shoreDistance(...point);
          return (
            (bank < 0
              ? Math.max(-1.5, 0.35 * bank)
              : Math.min(1, bank * 0.24) + relief(...point) * MathUtils.smoothstep(bank, 0, 9)) / scale
          );
        };
        const level = baseHeight(...center);
        const altitude = (u: number, v: number) => {
          const height = baseHeight(u, v);
          const radius = Math.hypot((u - 60) / 49, (v - 45) / 34);
          const grade = (1 - MathUtils.smoothstep(radius, 0.52, 1.12)) * MathUtils.smoothstep(height, 0.5, 3);
          return mark !== 'site' && level > 0.5 ? MathUtils.lerp(height, level, grade * 0.84) : height;
        };
        const setting = cover(x, z);
        assert(mark && dry(...center) > 0, name);
        const roadSets = new Set<string>();
        for (const [path, reading] of checkpoints) {
          if (!permanent.has(name) && !reading.locations?.some((p) => p.id === name)) continue;
          const roads = reading.names.filter((f) => f.roadRank);
          const key = roads.map((r) => r.id).join(',');
          if (roadSets.has(key)) continue;
          roadSets.add(key);
          const context = name + ' · ' + path.replace('checkpoints/' + id + '/', '');
          const drawing = sketchSettlement(
            name,
            center,
            chart.palette.roof,
            dry,
            altitude,
            mark,
            setting,
            roads.map((r) => r.path.map(local)),
            vernacular,
          );
          const structures = drawing.pieces.filter(([kind]) => !nonBuildings.has(kind));
          if (mark === 'site') {
            if (structures.length || drawing.paths.length) failures.push(context + ' · developed site');
          } else if (mark === 'castle') {
            const seat = vernacular === 'woodland' ? 'hall' : 'keep';
            if (!structures.some(([k]) => k === seat)) failures.push(context + ' · missing ' + seat);
          } else if (mark === 'tower') {
            if (!structures.some(([k]) => k === 'tower')) failures.push(context + ' · missing tower');
          } else {
            const housing = structures.filter(([kind]) => homes.has(kind));
            if (!housing.length) failures.push(context + ' · missing housing');
            // A doorway track does not count as frontage on a settlement street.
            const streets = drawing.paths.filter(
              ([kind, line, width]) =>
                kind === 'road' && width > 1 && line.length >= 6 && waterLineDistance(line, ...center) < 17,
            );
            if (streets.some(([, line]) => !housing.some(([, u, v]) => waterLineDistance(line, u, v) < 10)))
              failures.push(context + ' · street without frontage');
          }
          for (const [kind, u, v, w, d, , turn = 0] of structures) {
            const yaw = (turn * Math.PI) / 180,
              cos = Math.cos(yaw),
              sin = Math.sin(yaw);
            // The base plinth extends 3.5% beyond the plan dimensions.
            for (const dx of [-w * 0.5175, 0, w * 0.5175])
              for (const dz of [-d * 0.5175, 0, d * 0.5175])
                assert(dry(u + dx * cos - dz * sin, v + dx * sin + dz * cos) > 0, context + ' · wet ' + kind);
            // Hall and house porch posts can sit farther out than the plinth.
            if (kind === 'hall' || kind === 'house') {
              const dz = d * (kind === 'hall' ? 0.62 : 0.54);
              for (const dx of [-w * 0.2, w * 0.2])
                assert(
                  dry(u + dx * cos - dz * sin, v + dx * sin + dz * cos) > 0,
                  context + ' · wet ' + kind + ' porch',
                );
            }
          }
          for (const [kind, points, width] of drawing.paths)
            for (let i = 1; i < points.length; i++) {
              const [u, v] = points[i - 1],
                [x, z] = points[i];
              const steps = Math.max(1, Math.ceil(Math.hypot(x - u, z - v)));
              for (let step = 0; step <= steps; step++)
                assert(
                  dry(MathUtils.lerp(u, x, step / steps), MathUtils.lerp(v, z, step / steps)) > width * 0.5,
                  context + ' · wet ' + kind,
                );
            }
          if (setting.kind === 'forest' && setting.weight > 0.3)
            assert(drawing.pieces.filter(([k]) => k === 'tree' || k === 'pine').length > 35, context);
        }
        assert(roadSets.size, name + ' never released');
      }
      assert.deepEqual(failures, []);
    },
  );
  test(id + ' · new landings, bridges and named buildings sit on the correct side of the water', () => {
    const places = [
      'ceris',
      'silthrim',
      'therinsford',
      'mithlond',
      'dol-amroth',
      'pelargir',
      'the-twins',
      'riverrun',
    ];
    for (const a of data.approaches ?? []) {
      if (!a.site || !places.includes(a.place)) continue;
      const p = cities.find((p) => p.id === a.place)!;
      const scale = Math.min(0.16, (p.radius ?? 10) * 0.027);
      const [cx, cz] = a.anchor ?? [60, 45];
      const { bank } = siteRelief(
        a.site,
        (x, z) => -water.shoreDistance(p.at[0] + (x - cx) * scale, p.at[1] + (z - cz) * scale) / scale,
        1,
        '#000000',
      );
      for (const [kind, x, z, w, d, , angle = 0] of a.site.pieces) {
        const yaw = (angle * Math.PI) / 180;
        for (const dx of [-w / 2, w / 2])
          for (const dz of [-d / 2, d / 2]) {
            assert(
              bank(x + dx * Math.cos(yaw) - dz * Math.sin(yaw), z + dx * Math.sin(yaw) + dz * Math.cos(yaw)) >
                0,
              [a.place, kind, x, z].join(' '),
            );
          }
      }
      for (const [kind, [a1, b]] of a.site.paths) {
        if (!['bridge', 'tower-bridge', 'arch'].includes(kind)) continue;
        assert(
          bank(...a1) > 0 && bank(...b) > 0 && bank((a1[0] + b[0]) * 0.5, (a1[1] + b[1]) * 0.5) < 0,
          a.place + ' ' + kind,
        );
      }
    }
  });
}
test('a chapter-only structure cannot be supplied as an opening-map symbol', () => {
  const sample = read<Review>('series/asoiaf/review.json');
  const city = sample.places.find((p) => p.kind === 'city')!;
  Object.assign(city, { mark: 'tower-bridge' });
  assert.throws(() => compileReview(sample), /Invalid settlement mark/);
});
