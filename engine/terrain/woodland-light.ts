import * as THREE from 'three';
import { landscapeLight } from '../renderer/landscape-light.ts';

// Integrate a smooth density (1 - r²) along just the visible part of a
// sightline. An eye inside the foliage sees less haze than one looking
// through it. Evaluating the integral at the receiving surface also keeps
// silhouettes clean without transparent planes or a second depth pass.
const gladeLight = `
  float forestDepth(vec3 pt, vec3 toEye, vec3 span){
    vec3 p = pt / span, ray = toEye / span;
    float range = max(.0001, length(ray));
    ray /= range;
    float t = dot(p,ray);
    vec3 closest = p - t*ray;
    float sq = max(0., 1. - dot(closest,closest));
    float edge = sqrt(sq);
    vec2 ends = clamp(vec2(t,t+range),-edge,edge);
    vec2 area = ends * (sq - ends*ends/3.);
    return .75*(area.y-area.x);
  }
  vec3 lightUnderTrees(vec3 ink, vec3 p, vec3 toEye){
    vec3 air = p - vec3(.6,6.,-11.);
    float veil = forestDepth(air,toEye,vec3(30.,13.,14.));
    vec3 q = vec3(p.xz - p.y * canopySlope,p.y);
    vec3 ray = vec3(toEye.xz-toEye.y*canopySlope,toEye.y);
    float shaft = forestDepth(q - vec3(-1.3,4.1,9.),ray,vec3(3.9,7.3,17.));
    float gap = forestDepth(q - vec3(11.,2.,11.),ray,vec3(2.1,5.1,16.));
    float broad = 1.-smoothstep(14.,39.,length(p.xz));
    float speck = sin(q.x*2.82 + sin(q.y*2.6)) * sin(q.y*3.43+q.x*.88);
    float shade = .54 + .21*speck + .14*sin(q.x*1.58 + 1.12*sin(q.y*1.4));
    float opening = 1.-smoothstep(2.,12.,length((q.xy-vec2(-3.,3.))*vec2(.89,.61)));
    vec3 bounce = mix(vec3(.59,.84,.85),vec3(1.31,1.38,.96),opening*.85 + .36*shade);
    ink *= mix(vec3(1.),bounce,broad);
    ink = mix(ink,vec3(.13,.54,.52),.46*veil);
    return ink + vec3(.40,.49,.28)*(.215*shaft + .13*gap);
  }
`;

export function lightGlade(
  details: THREE.Group,
  ground: THREE.Material,
  center: THREE.Vector3,
  weight: { value: number },
) {
  const [x, y, z] = landscapeLight(0, 1).sun;
  const slope = new THREE.Vector2(x / y, z / y);
  const targets = new Set([ground]);
  details.traverse((node) => {
    if (
      node instanceof THREE.Mesh &&
      !Array.isArray(node.material) &&
      (node.material instanceof THREE.MeshStandardMaterial ||
        node.material instanceof THREE.MeshBasicMaterial)
    )
      targets.add(node.material);
  });
  for (const material of targets) {
    const prior = material.onBeforeCompile,
      key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + '/glade-light';
    material.onBeforeCompile = (shader, renderer) => {
      prior.call(material, shader, renderer);
      shader.uniforms.canopySlope = { value: slope };
      shader.uniforms.canopyCenter = { value: center };
      shader.uniforms.canopyWeight = weight;
      const vary = 'varying vec3 vGladePoint; varying vec3 vGladeView;\n';
      shader.vertexShader =
        vary +
        'uniform vec3 canopyCenter;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        // All the batches share one uniformly scaled regional sheet.
        // Undo its rotation and scale after instancing and terrain morphs.
        mat3 basis = mat3(modelViewMatrix);
        mat3 toSheet = transpose(basis)/dot(basis[0],basis[0]);
        vGladePoint = toSheet*(mvPosition.xyz-modelViewMatrix[3].xyz)-canopyCenter;
        vGladeView = -toSheet * mvPosition.xyz;
      `,
        );
      shader.fragmentShader =
        vary +
        'uniform vec2 canopySlope; uniform float canopyWeight;\n' +
        gladeLight +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          outgoingLight=mix(outgoingLight,lightUnderTrees(outgoingLight,vGladePoint,vGladeView),canopyWeight);
          #include <opaque_fragment>
        `,
        );
    };
  }
}
