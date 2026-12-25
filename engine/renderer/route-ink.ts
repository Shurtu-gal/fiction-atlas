import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import type { AtlasEntry } from '../series/atlas-types.ts';

export function drawRoute(
  entry: AtlasEntry,
  height: (x: number, z: number) => number,
  street = false,
): THREE.Group {
  const group = new THREE.Group();
  const route = entry.route;
  const points = route?.regional?.path ?? route?.points;
  if (!route || !points || points.length < 2) return group;

  // Keep each turn and sample the surface between turns, including bridge decks.
  const interval = street ? 0.12 : route.regional ? 0.14 : 0.24;
  const lift = street ? 0.085 : 0.06;
  const positions: number[] = [];
  function add(x: number, z: number) {
    positions.push(x, Math.max(0.035, height(x, z)) + lift, z);
  }
  add(...points[0]);
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1];
    const [tx, tz] = points[i];
    const steps = Math.ceil(Math.hypot(tx - x, tz - z) / interval);
    for (let j = 1; j <= steps; j++) {
      add(THREE.MathUtils.lerp(x, tx, j / steps), THREE.MathUtils.lerp(z, tz, j / steps));
    }
  }
  if (positions.length < 6) return group;

  // Share the same centreline and dash distances. Line2 maintains widths in
  // CSS pixels as the camera moves, with roofs and foliage occluding both passes.
  const geometry = new LineGeometry().setPositions(positions);
  const dashed = route.certainty !== 'stated';
  const extent = route.regional
    ? Math.max(
        Math.max(...points.map((p) => p[0])) - Math.min(...points.map((p) => p[0])),
        Math.max(...points.map((p) => p[1])) - Math.min(...points.map((p) => p[1])),
      )
    : 0;
  const dashSize = street ? 1.1 : route.regional ? Math.max(0.85, extent / 54) : 1.65;
  function stroke(color: number, linewidth: number, order: number) {
    const material = new LineMaterial({
      color,
      linewidth,
      worldUnits: false,
      dashed,
      dashSize,
      gapSize: dashSize * 0.36,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      // Keep the casing legible on steep cobbles without drawing over walls.
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const line = new Line2(geometry, material);
    line.renderOrder = order;
    return line;
  }
  const edge = stroke(street ? 0xfff0bf : 0x422314, 5, 10);
  const ink = stroke(street ? 0xb02e16 : 0xffdc7b, 2.85, 11);
  if (dashed) ink.computeLineDistances();
  return group.add(edge, ink);
}
