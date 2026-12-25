import type { Point } from '../../engine/series/atlas-types.ts';

// Shared local controls for the roads and their lettering. The junctions
// follow the printed diagram, while individual curves are illustrative.
const cutter: Point = [25.3, 72.2],
  foss: Point = [46, 73],
  raven: Point = [67.5, 75.5],
  urs: Point = [114.8, 67.1];
const gate: Point = [24.83, 69.02],
  gadrobi: Point = [23.32, 61.9],
  worry: Point = [113.7, 44.2];
const toCutter: Point[] = [gate, [25.15, 70.35], cutter];
export const daruRoads = {
  'cutter-lake-road': [
    [10, 84],
    [15.5, 80.25],
    [20, 76.1],
    [23.7, 73.65],
    ...toCutter.slice().reverse(),
    [25.37, 68.63],
    [26, 68],
  ],
  'gadrobi-road': [
    [24.93, 46.95],
    [24, 48.5],
    [23.8, 50.1],
    [23.5, 53.75],
    [23.78, 57.72],
    gadrobi,
    [22.58, 65.2],
    [22.58, 66.9],
    [22.86, 67.9],
    [23.5, 68.58],
    [24.25, 68.98],
    ...toCutter,
  ],
  'maiten-approach': [
    [16, 41],
    [13, 40],
    [9, 39.8],
    [5.5, 40.1],
    [1.55, 39.2],
  ],
  'foss-road': [cutter, [28.62, 71.6], [33.4, 71.8], [39.4, 72.74], [42.4, 73], [43.6, 73], foss],
  'ridge-road': [foss, [48.4, 73], [49.6, 73], [53.5, 72.84], [58.38, 73.52], [63.64, 75.12], raven],
  'raven-link': [[67, 71], [67.36, 73.42], raven, [67.19, 79.1], [66.1, 83.4], [65.55, 87.8]],
  'hinter-road': [
    raven,
    [75.2, 75.26],
    [84.3, 75.62],
    [93.44, 75.24],
    [99.24, 74.4],
    [104.74, 72.5],
    [110.39, 69.45],
    urs,
  ],
  'urs-link': [
    worry,
    [115.66, 49.55],
    [116.6, 54.8],
    [116.74, 60.63],
    [115.9, 63.75],
    urs,
    [115.44, 71.56],
    [118.66, 76.77],
  ],
  'jatems-worry-road': [[111, 45], worry, [116, 43.2], [119, 42]],
} as const satisfies Record<string, readonly Point[]>;
