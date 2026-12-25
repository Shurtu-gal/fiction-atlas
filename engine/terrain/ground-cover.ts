import * as THREE from 'three';

interface Footprint {
  x: number;
  z: number;
  w: number;
  d: number;
  yaw: number;
  shape: 'tree' | 'round' | 'block';
}

// The builder knows which lots and crowns survived rejection sampling. Use
// those same footprints to paint the dirt and orchard floor under them.
const plots = new WeakMap<THREE.Group, Footprint[]>();
export function plantFootprint(model: THREE.Group, footprint: Footprint) {
  const group = plots.get(model);
  if (group) group.push(footprint);
  else plots.set(model, [footprint]);
}

export function groundCover(model: THREE.Group, mesh: THREE.PlaneGeometry) {
  const stamps = plots.get(model);
  if (!stamps?.length) return;
  const { width, height, widthSegments: nx, heightSegments: nz } = mesh.parameters;
  const dx = width / nx,
    dz = height / nz;
  const pixels = new Uint8Array((nx + 1) * (nz + 1) * 3);
  const { smoothstep } = THREE.MathUtils;
  for (const { x, z, w, d, yaw, shape } of stamps) {
    const tree = shape === 'tree',
      rx = w * 0.5,
      rz = d * 0.5;
    const reach = Math.hypot(rx, rz) + (tree ? 2.6 : 3.5);
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const i0 = Math.max(0, Math.floor((x - reach) / dx)),
      i1 = Math.min(nx, Math.ceil((x + reach) / dx));
    const j0 = Math.max(0, Math.floor((z - reach) / dz)),
      j1 = Math.min(nz, Math.ceil((z + reach) / dz));
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const a = i * dx - x,
          b = j * dz - z;
        const u = Math.abs(a * c - b * s),
          v = Math.abs(a * s + b * c);
        const edge =
          shape === 'block'
            ? Math.hypot(Math.max(0, u - rx), Math.max(0, v - rz))
            : (Math.hypot(u / rx, v / rz) - 1) * Math.min(rx, rz);
        const at = 3 * (j * (nx + 1) + i);
        if (tree) {
          const floor = 1 - smoothstep(edge, -Math.min(rx, rz), 2.55);
          pixels[at + 2] = Math.max(pixels[at + 2], Math.round(255 * floor));
        } else {
          const footing = 1 - smoothstep(edge, 0, 1.32);
          const court = 1 - smoothstep(edge, 0, 3.45);
          pixels[at] = Math.max(pixels[at], Math.round(255 * footing));
          pixels[at + 1] = Math.max(pixels[at + 1], Math.round(255 * court));
        }
      }
  }
  return new THREE.Uint8BufferAttribute(pixels, 3, true);
}

// One normalized vertex attribute, no framebuffer pass or extra texture.
// Fade with the terrain itself so a future building cannot cast a trace
// onto the overview or the previous chapter's ground.
export function bindGroundCover(material: THREE.MeshStandardMaterial) {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '/settlement-floor';
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.vertexShader =
      'attribute vec3 groundCover; varying vec3 plot;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nplot=groundCover;');
    shader.fragmentShader =
      'varying vec3 plot;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float floorCover=detailBlend*paperCoverage*smoothstep(.06,.48,reliefPoint.y);
      float roughEdge=clamp(.89+.62*grain+.25*stain,0.,1.);
      float yard=smoothstep(.04,.91,plot.g*roughEdge)*floorCover;
      float roots=plot.b*floorCover*(1.-.51*yard);
      // Worn aprons pick up the local hue. Soft contact in the corners
      // remains readable on the sunward side of a building.
      float luma=dot(diffuseColor.rgb,vec3(.28,.57,.15));
      diffuseColor.rgb=mix(diffuseColor.rgb,luma*vec3(1.22,.90,.56),.68*yard);
      diffuseColor.rgb*=1.-vec3(.45,.43,.42)*plot.r*floorCover;
      diffuseColor.rgb*=1.-vec3(.43,.27,.34)*roots;
      `,
      );
  };
}
