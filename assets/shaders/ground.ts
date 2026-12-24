// Stable chart UVs span the nested sheets. No noise or texture synthesis runs per pixel.
export const groundVaryings = /* glsl */`
  varying vec4 vGroundMask;
`;

export const groundFragment = /* glsl */`
  uniform sampler2D rockScan;
  uniform sampler2D rockNormals;
  uniform sampler2D rockPacked;
  uniform float rockReady;
  uniform float groundUnitScale;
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
  float rockWeight=rockReady*scanWeight*smoothstep(.12,.84,vGroundMask.y);
  float rockRoughness=.92;
  vec2 rockBump=vec2(0.);
  vec3 rockPoint=vec3(groundUV.x,reliefPoint.y*groundUnitScale,groundUV.y)/1.48;
  vec3 rockX=dFdx(rockPoint), rockY=dFdy(rockPoint);
  if (scanWeight > .001) {
    vec3 meadow = textureGrad(groundMeadowColor, meadowUV, meadowX, meadowY).rgb;
    vec3 earth = textureGrad(groundEarthColor, earthUV, earthX, earthY).rgb;
    vec3 scan = mix(meadow, earth, earthWeight);
    // Keep the scale-independent terrain palette and allow the scan's
    // colour and luminance to supply a restrained fine texture.
    vec3 modulation = clamp(.64 + scan * 2.22, .63, 1.70);
    if (rockWeight>.002) {
      vec3 weights=abs(cross(rockX,rockY));
      weights*=weights;
      weights/=max(.00000000001,weights.x+weights.y+weights.z);
      vec3 rockColor=textureGrad(rockScan,rockPoint.zy,rockX.zy,rockY.zy).rgb*weights.x
        +textureGrad(rockScan,rockPoint.xz,rockX.xz,rockY.xz).rgb*weights.y
        +textureGrad(rockScan,rockPoint.xy,rockX.xy,rockY.xy).rgb*weights.z;
      vec2 stoneUV=vec2(rockPoint.x+.43*rockPoint.y,rockPoint.z-.63*rockPoint.y);
      vec2 stoneX=rockX.xz+rockX.y*vec2(.43,-.63),stoneY=rockY.xz+rockY.y*vec2(.43,-.63);
      vec2 arm=textureGrad(rockPacked,stoneUV,stoneX,stoneY).rg;
      rockRoughness=clamp(arm.y,.48,.99);
      rockBump=textureGrad(rockNormals,stoneUV,stoneX,stoneY).xy*2.-1.;
      modulation=mix(modulation,(.73+.27*arm.x)*clamp(.48+2.32*rockColor,.45,1.86),rockWeight);
    }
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
  groundSlope=mix(groundSlope,rockBump,rockWeight);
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
