// Stable chart UVs span the nested sheets. No noise or texture synthesis runs per pixel.
export const groundVaryings = /* glsl */`
  varying vec4 vGroundMask;
`;

export const groundFragment = /* glsl */`
  uniform sampler2D groundMeadowColor;
  uniform sampler2D groundMeadowNormal;
  uniform sampler2D groundEarthColor;
  uniform sampler2D groundEarthNormal;
  uniform float groundScanWeight;
  uniform vec2 groundChartSize;
  ${groundVaryings}
`;

export const groundColor = /* glsl */`
  vec2 groundUV = vMapUv * groundChartSize;
  vec2 meadowUV = mat2(.92, .39, -.39, .92) * groundUV / 1.12;
  vec2 earthUV = mat2(.78, -.63, .63, .78) * groundUV / .63;
  vec2 meadowX = dFdx(meadowUV), meadowY = dFdy(meadowUV);
  vec2 earthX = dFdx(earthUV), earthY = dFdy(earthUV);
  float groundCoverage = vGroundMask.x * detailBlend * smoothstep(.01, .10, reliefPoint.y);
  float earthWeight = clamp(max(vGroundMask.z, .72 * vGroundMask.y) + .25 * vGroundMask.w, 0., 1.);
  float scanWeight = groundCoverage * groundScanWeight
    * (1. - smoothstep(.13, .42, max(length(meadowX), length(meadowY))));
  if (scanWeight > .001) {
    vec3 meadow = textureGrad(groundMeadowColor, meadowUV, meadowX, meadowY).rgb;
    vec3 earth = textureGrad(groundEarthColor, earthUV, earthX, earthY).rgb;
    vec3 scan = mix(meadow, earth, earthWeight);
    // Keep the scale-independent terrain palette and allow the scan's
    // colour and luminance to supply a restrained fine texture.
    vec3 modulation = clamp(.64 + scan * 2.22, .63, 1.70);
    diffuseColor.rgb *= mix(vec3(1.), modulation, scanWeight);
  }
`;

export const groundNormal = /* glsl */`
  vec3 groundViewX = dFdx(-vViewPosition), groundViewY = dFdy(-vViewPosition);
  // The texture bases differ, so express both normals in the same UV frame.
  vec2 groundSlope = vec2(0.);
  if (scanWeight > .001) {
    vec2 meadowNormal = textureGrad(groundMeadowNormal, meadowUV, meadowX, meadowY).xy * 2. - 1.;
    vec2 earthNormal = textureGrad(groundEarthNormal, earthUV, earthX, earthY).xy * 2. - 1.;
    groundSlope = mix(mat2(.92, -.39, .39, .92) * meadowNormal,
      mat2(.78, .63, -.63, .78) * earthNormal, earthWeight);
  }
  if (scanWeight > .001 && dot(groundSlope, groundSlope) > .00001) {
    vec2 uvX = vec2(.92 * meadowX.x + .39 * meadowX.y, -.39 * meadowX.x + .92 * meadowX.y);
    vec2 uvY = vec2(.92 * meadowY.x + .39 * meadowY.y, -.39 * meadowY.x + .92 * meadowY.y);
    vec3 dp2perp = cross(groundViewY, normal), dp1perp = cross(normal, groundViewX);
    vec3 tangent = dp2perp * uvX.x + dp1perp * uvY.x;
    vec3 bitangent = dp2perp * uvX.y + dp1perp * uvY.y;
    float scale = inversesqrt(max(max(dot(tangent, tangent), dot(bitangent, bitangent)), 1e-15));
    normal = normalize(normal + (tangent * groundSlope.x + bitangent * groundSlope.y) * scale * (.58 * scanWeight));
  }
`;
