import type { MeshStandardMaterial } from 'three';

// Dimensions are in local scene units. Meshes supply planar coordinates so
// roof courses run from the eaves to the ridge even on rotated buildings.
export const architectureSurface = {
  plain: 0,
  plaster: 1,
  tile: 2,
  masonry: 3,
  timber: 4,
  paving: 5,
} as const;

export function shadeArchitecture(material: MeshStandardMaterial) {
  material.customProgramCacheKey = () => 'architecture-micro-surfaces';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `
      #include <common>
      attribute vec4 architecture;
      varying vec4 vArchitecture;
    `,
      )
      .replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vArchitecture = architecture;
    `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
      #include <common>
      varying vec4 vArchitecture;

      float grainFromCell(vec2 cell) {
        vec3 p = fract(vec3(cell.xyx) * .1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float blockCourses(vec2 uv, vec2 footprint, bool tile, bool cobble) {
        float row = floor(uv.y);
        float offset = row * .5 + (grainFromCell(vec2(row, 7.)) - .5) * .21;
        vec2 wall = vec2(uv.x + offset, uv.y);
        vec2 part = fract(wall);
        float stone = grainFromCell(floor(wall));
        vec2 jointDistance = min(part, 1. - part);
        vec2 edge = smoothstep(vec2(.019), min(vec2(.42), vec2(.045) + footprint * .53), jointDistance);
        float body = edge.x * edge.y;
        float bevel = clamp(part.y * 1.18, .0, 1.);
        float roll = tile ? .075 * cos((part.x - .5) * 6.283) : 0.;
        float shade = .93 + stone * .17 + bevel * .12 + roll;
        float readable = 1. - smoothstep(.19, .85, max(footprint.x, footprint.y));
        return mix(1., mix(cobble ? .81 : .73, shade, body), readable);
      }
    `,
      )
      .replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 coordinate = vArchitecture.xy;
      vec2 footprint = fwidth(coordinate);
      float surface = vArchitecture.z;
      float pigment = 1.;
      if (surface > .5 && surface < 1.5) {
        float base = smoothstep(.02, .53, max(0., coordinate.y));
        float mottling = grainFromCell(floor(coordinate * vec2(3.7, 4.2)));
        float wash = sin(coordinate.x * 2.1 + coordinate.y * 3.4) * sin(coordinate.y * 5.6 - coordinate.x * 3.8);
        pigment = mix(.76 + mottling * .13, 1., base) + wash * .055;
      } else if (surface < 2.5 && surface > 1.5) {
        vec2 unitSize = vec2(.29, .31);
        pigment = blockCourses(coordinate / unitSize, footprint / unitSize, true, false);
      } else if (surface < 3.5 && surface > 2.5) {
        vec2 unitSize = vec2(.54, .25);
        pigment = blockCourses(coordinate / unitSize, footprint / unitSize, false, false);
        pigment *= mix(.77, 1., smoothstep(.0, .7, coordinate.y));
      } else if (surface < 4.5 && surface > 3.5) {
        vec2 unitSize = vec2(2.1, .27);
        pigment = blockCourses(coordinate / unitSize, footprint / unitSize, false, true);
        pigment += sin(coordinate.y * 69. + sin(coordinate.x * 4.) * .46) * .055 *
          (1. - smoothstep(.018, .10, footprint.y));
      } else if (surface > 4.5) {
        vec2 unitSize = vec2(.34, .24);
        pigment = blockCourses(coordinate / unitSize, footprint / unitSize, false, true);
      }
      diffuseColor.rgb *= pigment;
      diffuseColor.a *= vArchitecture.w;
    `,
      );
  };
}
