import type { Point } from '../engine/series/atlas-types.ts';
import { fairWater } from '../importer/water-controls.ts';
import type { Review } from '../importer/model.ts';

// Cartographic corrections in source coordinates, before the sheet is
// stretched. Keep the original trace for comparisons. Both the name path
// and the incised channel must use the same stations.
export function riverControls(review: Review): Review {
  if (review.id !== 'asoiaf' && review.id !== 'middle-earth') return review;
  const water = review.water.map((line) => {
    const stations = line.points;
    if (review.id === 'asoiaf' && line.id === 'white-knife-east-branch') {
      // Drain the western side of the divide, clear of both King's River
      // forks. Retain the registered confluence on the White Knife.
      const points: Point[] = [
        [274.8, 164.1],
        [271.9, 163.7],
        [268.7, 161.8],
        [265.1, 162.2],
        [261.7, 160.7],
        [258.2, 161.5],
        [256.6, 162.7],
        [251.8, 162.4],
        stations.at(-1)!,
      ];
      return { ...line, points: fairWater(points, false, undefined, [], 0.72) };
    }
    if (review.id === 'middle-earth' && line.id === 'brandywine') {
      // The lower floodplain below Sarn Ford has long straight chords.
      // Fit bends between the stations, retaining the ford and the mouth.
      const bends = new Map<number, Point[]>([
        [
          288.322,
          [
            [281.83, 205.37],
            [279.06, 208.8],
            [273.31, 210.55],
          ],
        ],
        [
          269.163,
          [
            [264.51, 214.19],
            [261.68, 216.62],
            [257.02, 216.97],
            [254.43, 216.16],
            [252.38, 216.76],
            [249.43, 220.8],
            [245.51, 221.6],
          ],
        ],
        [
          242.706,
          [
            [242.28, 227.46],
            [240.46, 230.1],
            [241.52, 234.94],
          ],
        ],
        [
          239.057,
          [
            [235.42, 239.06],
            [232.04, 242.06],
            [226.66, 242.72],
          ],
        ],
        [
          223.548,
          [
            [219.2, 245.71],
            [214.56, 243.46],
            [211.58, 243.23],
            [207.45, 244.37],
            [203.47, 241.83],
          ],
        ],
        [
          199.828,
          [
            [196.85, 245.14],
            [196.57, 249.93],
            [194.42, 252.78],
            [195.8, 258.19],
          ],
        ],
      ]);
      const ford = stations.findIndex(([x, z]) => x === 288.322 && z === 202.006);
      if (ford < 0) throw Error('Missing lower Brandywine control');
      const downstream = stations.slice(ford).flatMap((p) => [p, ...(bends.get(p[0]) ?? [])]);
      return {
        ...line,
        points: [...stations.slice(0, ford), ...fairWater(downstream, false, undefined, [], 0.72)],
      };
    }
    return line;
  });
  return { ...review, water };
}
