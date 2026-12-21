import * as THREE from 'three';
import type { MapPanel } from './atlas-types.ts';
import { inkWash } from './terrain-scene.ts';

// A weather layer in chart coordinates. The only holes in the cloud field
// come from the current book's printed maps and verified scene settings.
export function makeClouds() {
  const mask = document.createElement('canvas');
  mask.width = 1000;
  mask.height = 600;
  const ink = mask.getContext('2d')!;
  const texture = new THREE.CanvasTexture(mask);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { coverage: { value: texture }, strength: { value: 1 } },
    vertexShader: `
      varying vec2 chart;
      void main() {
        chart = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 chart;
      uniform sampler2D coverage;
      uniform float strength;
      ${inkWash}
      float bank(vec2 p) {
        float cloud = 0.;
        float gain = .54;
        for (int i=0;i<5;i++) {
          cloud += wash(p) * gain;
          p = mat2(1.65,1.13,-1.13,1.65) * p + 8.19;
          gain *= .51;
        }
        return cloud;
      }
      void main() {
        vec2 p = chart * vec2(12.,10.);
        vec2 wind = vec2(wash(p*.74),wash(p*.83+5.3));
        float haze = texture2D(coverage,chart+.046*(wind-.5)).r;
        float d = .64 * bank(p + wind * .83) + .36 * bank(p*2.32 + wind);
        float crest = smoothstep(.38,.77,d);
        float light = clamp(.56 + dFdy(d) * 6. - dFdx(d) * 4.,.06,1.);
        vec3 shadow = vec3(.038,.090,.13);
        vec3 sun = mix(vec3(.32,.46,.51),vec3(.93,.89,.74),light);
        vec3 color = mix(shadow, sun, crest);
        vec2 margin = min(chart, 1.-chart) * vec2(1000.,600.);
        float border = smoothstep(8.,51.,min(margin.x,margin.y));
        gl_FragColor = vec4(color, strength * border * smoothstep(.04,.94,haze) * (.60 + .34 * crest));
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1000,600), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(500, 0, 300);
  mesh.renderOrder = 20;
  mesh.visible = false;
  function clearAround(panels: readonly MapPanel[], visible: ReadonlySet<string>) {
    ink.fillStyle = 'white';
    ink.fillRect(0,0,mask.width,mask.height);
    for (const panel of panels) {
      if (!panel.anchor || !visible.has(panel.id)) continue;
      const [x, z] = panel.anchor.at;
      const kind = panel.geography?.kind;
      const radius = kind === 'continent' ? 112 : kind === 'region' || kind === 'sea' ? 66 : 38;
      const hole = ink.createRadialGradient(x,z,radius * .31,x,z,radius);
      hole.addColorStop(0,'black');
      hole.addColorStop(1,'transparent');
      ink.fillStyle = hole;
      ink.fillRect(x-radius,z-radius,radius*2,radius*2);
    }
    texture.needsUpdate = true;
  }
  return { mesh, clearAround, strength: material.uniforms.strength };
}
