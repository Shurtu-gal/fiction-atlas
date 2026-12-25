import { shade, type Masonry, type Dye } from './structure.ts';

// Diameter, base datum and height to the parapet. The roof bears on
// the oversailing drum. Leave the lower third free for the curtain.
export function turret(
  { add, height }: Masonry,
  x: number,
  z: number,
  diameter: number,
  h: number,
  stone: Dye,
  roof: Dye | undefined,
  pitch = 1,
) {
  const r = diameter * 0.5;
  let top = height(x, z),
    foot = top;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      y = height(x + r * Math.sin(a), z + r * Math.cos(a));
    top = Math.max(top, y);
    foot = Math.min(foot, y);
  }
  foot -= 0.45;
  top += h;
  const course = Math.min(h * 0.055, r * 0.145);
  const drum = (datum: number, height: number, d: number, color: Dye) =>
    add('round', x, datum - height / 2, z, d, height, d, color);
  drum(top, top - foot, diameter, stone);
  drum(foot + h * 0.23, h * 0.23, diameter * 1.07, shade(stone, 0.77));
  drum(top - h * 0.28, course * 0.53, diameter * 1.04, shade(stone, 1.12));
  drum(top - course * 2.15, course * 0.56, diameter * 1.075, shade(stone, 0.68));
  drum(top, course * 2.25, diameter * 1.13, shade(stone, 1.07));
  drum(top + 0.07, course * 0.56, diameter * 1.18, shade(stone, 1.28));
  drum(top + 0.08, course * 0.36, diameter * 0.99, shade(stone, 0.43));
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      s = Math.sin(a),
      c = Math.cos(a);
    add(
      'block',
      x + s * r,
      top - course * 2.9,
      z + c * r,
      diameter * 0.09,
      course * 1.7,
      r * 0.235,
      shade(stone, 0.87),
      a,
    );
    add(
      'block',
      x + s * r * 1.04,
      top + course * 0.87,
      z + c * r * 1.04,
      diameter * 0.14,
      course * 1.92,
      r * 0.2,
      stone,
      a,
    );
    if (i % 2 === 0) {
      for (const t of h > diameter * 1.5 ? [0.38, 0.65] : [0.62]) {
        add('block', x + s * r, top - h * t, z + c * r, r * 0.118, h * 0.106, 0.1, '#222329', a);
      }
    }
  }
  if (roof) {
    const eaves = top + course * 1.85,
      peak = diameter * pitch;
    drum(eaves, course * 2, diameter * 0.98, shade(stone, 0.56));
    drum(eaves + 0.1, course * 0.54, diameter * 1.18, shade(roof, 0.61));
    add('peak', x, eaves + peak * 0.5, z, diameter * 1.24, peak, diameter * 1.24, roof);
    if (diameter >= 3) {
      // A flared skirt and raised seams catch the light on the slate.
      add(
        'peak',
        x,
        eaves + peak * 0.36,
        z,
        diameter * 1.32,
        peak * 0.74,
        diameter * 1.32,
        shade(roof, 1.21),
      );
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          length = r * 1.25;
        add(
          'block',
          x + Math.cos(a) * length * 0.5,
          eaves + peak * 0.5,
          z + Math.sin(a) * length * 0.5,
          Math.hypot(length, peak),
          0.075,
          0.078,
          shade(roof, 1.62),
          -a,
          -Math.atan2(peak, length),
        );
      }
    }
    add('round', x, eaves + peak, z, diameter * 0.044, diameter * 0.29, diameter * 0.044, shade(stone, 0.8));
    add('dome', x, eaves + peak * 1.09, z, r * 0.17, r * 0.2, r * 0.17, stone);
  }
  return top;
}
