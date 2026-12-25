// D8 drainage on the illustration grid. Shade small cuts below a divide
// without manufacturing streams or moving a single mapped water feature.
// Accumulate upstream contributions from the leaves in topological order.
// Every link descends strictly, so flats need no arbitrary flow direction.
export function inciseSlopes(height: Float32Array, columns: number, rows: number) {
  if (columns * rows !== height.length) throw Error('Drainage grid size mismatch');
  const count = height.length;
  const next = new Int32Array(count).fill(-1);
  const upstream = new Uint8Array(count);
  const flow = new Float32Array(count);
  const queue = new Int32Array(count);
  const steps = [-1, 1, -columns, columns, -columns - 1, -columns + 1, columns - 1, columns + 1];
  let size = 0;
  for (let j = 1; j < rows - 1; j++)
    for (let i = 1; i < columns - 1; i++) {
      const k = j * columns + i,
        h = height[k];
      if (h < 0.16) continue;
      let steepest = 0;
      for (let d = 0; d < 8; d++) {
        const other = k + steps[d];
        const grade = (h - height[other]) * (d < 4 ? 1 : Math.SQRT1_2);
        if (grade > steepest) {
          steepest = grade;
          next[k] = other;
        }
      }
      if (steepest > 0) {
        upstream[next[k]]++;
        flow[k] = Math.min(1, steepest * 2.4);
      }
    }
  for (let k = 0; k < count; k++) if (!upstream[k] && flow[k]) queue[size++] = k;
  for (let head = 0; head < size; head++) {
    const k = queue[head],
      to = next[k];
    flow[to] += flow[k] * 0.92;
    if (--upstream[to] === 0 && next[to] >= 0) queue[size++] = to;
  }
  for (let k = 0; k < count; k++) {
    if (flow[k] < 1.01) continue;
    const channel = Math.min(1, Math.log(flow[k]) * 0.34);
    height[k] -= Math.min(1.28, height[k] * 0.34) * channel;
  }
}
