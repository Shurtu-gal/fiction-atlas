import * as THREE from 'three';

// The centre vein and the leaves share an axis. Paint the cutout once, then
// bend it over each bough. The depth pass samples this exact alpha as well.
const size = 128;
function paintSpray(needles: boolean) {
  const pixels = new Uint8Array(size * size * 4);
  let state = needles ? 73451 : 27391;
  const random = () => ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Neutral colour outside the cutout avoids a black fringe on mip levels.
  for (let i = 0; i < pixels.length; i += 4) pixels[i] = pixels[i + 1] = pixels[i + 2] = 183;
  function stroke(x: number, y: number, tx: number, ty: number, r: number, light: number) {
    const dx = tx - x,
      dy = ty - y,
      n = Math.max(0.01, dx * dx + dy * dy);
    for (
      let j = Math.max(0, Math.floor(Math.min(y, ty) - r));
      j <= Math.min(size - 1, Math.max(y, ty) + r);
      j++
    ) {
      for (
        let i = Math.max(0, Math.floor(Math.min(x, tx) - r));
        i <= Math.min(size - 1, Math.max(x, tx) + r);
        i++
      ) {
        const t = ((i - x) * dx + (j - y) * dy) / n;
        if (t <= 0 || t >= 1) continue;
        const side = ((i - x) * dy - (j - y) * dx) / Math.sqrt(n);
        if (Math.abs(side) > r * Math.sqrt(4 * t * (1 - t))) continue;
        const k = (i + size * j) * 4;
        const value = Math.min(255, light * (0.77 + t * 0.32 + (side > 0 ? 0.08 : 0)));
        pixels[k] = value;
        pixels[k + 1] = value;
        pixels[k + 2] = value * 0.94;
        pixels[k + 3] = 255;
      }
    }
  }
  stroke(64, -3, 64, 124, 2, 105);
  if (!needles) {
    // Off-centre groups of short leaves break up the outline of the spray.
    for (let i = 0; i < 12; i++) {
      const base = 7 + i * 7.6,
        angle = i * 2.4;
      const x = 64 + Math.cos(angle) * (0.44 + 0.56 * random()) * 42;
      const y = base + 12 + random() * 8;
      stroke(64, base, x, y, 1.7, 92);
      for (let j = 0; j < 23; j++) {
        const a = random() * Math.PI * 2,
          reach = random() * 19;
        const u = x + Math.cos(a) * reach,
          v = y + Math.sin(a) * reach;
        const turn = a + random() - 0.5;
        stroke(
          u,
          v,
          u + Math.cos(turn) * 10,
          v + Math.sin(turn) * 9,
          2.5 + random() * 1.9,
          110 + random() * 121 + y * 0.19,
        );
      }
    }
  } else
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1,
        y = 7 + i * 6.4;
      const span = side * (0.56 + 0.44 * random()) * 50 * Math.sin(0.73 + i * 0.132);
      const rise = 8 + random() * 16;
      stroke(64, y, 64 + span, y + rise, 1.6, 113);
      for (let j = 0; j < 26; j++) {
        const t = random(),
          x = 64 + span * t,
          z = y + rise * t;
        const angle = Math.atan2(rise, Math.abs(span)) + (j % 2 ? 1 : -1) * (0.3 + random());
        const reach = 11 * (0.65 + random() * 0.6);
        stroke(
          x,
          z,
          x + side * Math.cos(angle) * reach,
          z + Math.sin(angle) * reach,
          0.8 + random() * 0.94,
          103 + random() * 137 + y * 0.21 + t * 24,
        );
      }
    }
  // Constant UV for the woody part of the same mesh.
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) pixels.fill(255, (y * size + x) * 4, (y * size + x + 1) * 4);
  return pixels;
}

const plates = new Map<boolean, Uint8Array>();
export function sprayMaterial(needles: boolean) {
  if (!plates.has(needles)) plates.set(needles, paintSpray(needles));
  const map = new THREE.DataTexture(plates.get(needles)!, size, size);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  const material = new THREE.MeshStandardMaterial({
    map,
    alphaTest: 0.36,
    vertexColors: true,
    roughness: 0.96,
    side: THREE.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    // Thin foliage admits diffuse backlight. Keep the bark opaque.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
      #include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        float thin = smoothstep(.06,.18,vMapUv.y) * sampledDiffuseColor.g;
        float back = max(0.0, -dot(normal, directionalLights[0].direction));
        reflectedLight.indirectDiffuse += diffuseColor.rgb * thin * back * .24 * directionalLights[0].color;
      #endif
    `,
    );
  };
  return material;
}
