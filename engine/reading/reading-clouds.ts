import * as THREE from 'three';
import type { ReliefGrid } from '../series/atlas-types.ts';
import type { DiscoveryArea } from '../reading/map-discovery.ts';
import { inkWash } from '../../assets/shaders/ink.ts';

// Use a sea/land silhouette to suggest coastlines through the cloud cover.
// This texture contains no contours, names, or details from the relief.
function coastline(grid: ReliefGrid) {
  const { columns, rows, heights } = grid;
  const land = Uint8Array.from(heights, (_, i) => {
    const row = rows - 1 - Math.floor(i / columns);
    return heights[row * columns + (i % columns)] > 0 ? 255 : 0;
  });
  const outline = new THREE.DataTexture(land, columns, rows, THREE.RedFormat);
  outline.minFilter = outline.magFilter = THREE.LinearFilter;
  outline.needsUpdate = true;
  return outline;
}

export function makeClouds(grid: ReliefGrid) {
  const mask = document.createElement('canvas');
  mask.width = 1000;
  mask.height = 600;
  const ink = mask.getContext('2d')!;
  const texture = new THREE.CanvasTexture(mask);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { coverage: { value: texture }, coastline: { value: coastline(grid) }, strength: { value: 1 } },
    vertexShader: `
      varying vec2 chart;
      void main() {
        chart = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 chart;
      uniform sampler2D coverage;
      uniform sampler2D coastline;
      uniform float strength;
      ${inkWash}
      float bank(vec2 p) {
        float cloud = 0., gain = .56;
        for (int i=0;i<4;i++) {
          cloud += wash(p) * gain;
          p = mat2(1.75,1.12,-1.12,1.75) * p + 11.37;
          gain *= .48;
        }
        return cloud;
      }
      float density(vec2 p) {
        vec2 curl = vec2(wash(p*.48 + 4.7), wash(p*.57 - 6.1));
        return bank(p + 1.24 * curl) + .13 * wash(p*.43);
      }
      void main() {
        vec2 p = mat2(.91,.42,-.42,.91) * (chart * vec2(10.,8.)) + vec2(4.2,16.3);
        vec2 wind = vec2(wash(p*1.31+1.9),wash(p*1.17+8.3)) - .5;
        float haze = texture2D(coverage,chart + vec2(.023,.034)*wind).r;
        vec2 sunward = vec2(-.24,.21);
        float d = density(p);
        float crest = smoothstep(.28,.76,d);
        float light = clamp(.52 + 2.55*(d-density(p+sunward)) + .48*(d-density(p+sunward*3.4)),0.,1.);
        float wisps = smoothstep(.42,.76,bank(p*2.4 + vec2(d*1.65,-d)));
        vec3 low = mix(vec3(.041,.070,.095),vec3(.175,.213,.243),crest);
        vec3 high = mix(vec3(.31,.39,.45),vec3(.88,.84,.72),light);
        vec3 color = mix(low,high,clamp(crest*.84 + wisps*.16,0.,1.));
        vec2 shoreStep = vec2(.0038,.0056);
        float land = texture2D(coastline,chart).r;
        float shore = length(vec2(
          texture2D(coastline,chart+vec2(shoreStep.x,0.)).r - texture2D(coastline,chart-vec2(shoreStep.x,0.)).r,
          texture2D(coastline,chart+vec2(0.,shoreStep.y)).r - texture2D(coastline,chart-vec2(0.,shoreStep.y)).r));
        // A faint coastline under the opaque bank conveys rough shape only.
        color *= 1.0 + (.052 * land - .235 * smoothstep(.24,.94,shore)) * (1. - .36 * crest);
        color = mix(color,vec3(.035,.094,.14),.13);
        vec2 margin = min(chart, 1.-chart) * vec2(1000.,600.);
        float border = smoothstep(3.,39.,min(margin.x,margin.y) + 11. * wind.x);
        float opacity = strength * border * smoothstep(.05,.93,haze) * (.975 + .025 * crest);
        gl_FragColor = vec4(color, opacity);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1000, 600), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(500, 0, 300);
  mesh.renderOrder = 20;
  mesh.visible = false;
  function clearAround(areas: readonly DiscoveryArea[]) {
    ink.fillStyle = 'white';
    ink.fillRect(0, 0, mask.width, mask.height);
    for (const [x, z, radius] of areas) {
      const hole = ink.createRadialGradient(x, z, radius * 0.35, x, z, radius);
      hole.addColorStop(0, 'black');
      hole.addColorStop(1, 'transparent');
      ink.fillStyle = hole;
      ink.fillRect(x - radius, z - radius, radius * 2, radius * 2);
    }
    texture.needsUpdate = true;
  }
  return { mesh, clearAround, strength: material.uniforms.strength };
}
