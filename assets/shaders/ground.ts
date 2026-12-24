// The scans and painted marks share chart coordinates across nested sheets.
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
  uniform float groundPatternWeight;
  uniform float groundScanWeight;
  uniform vec2 groundChartSize;
  ${groundVaryings}

  vec2 groundSeed(vec2 cell) {
    vec3 h = fract(cell.xyx * vec3(.1031, .1030, .0973));
    h += dot(h, h.yzx + 33.33);
    return fract((h.xx + h.yz) * h.zy);
  }

  // Return value noise and its gradient so the warped scan keeps its mip filtering.
  vec3 groundMottle(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    vec2 t = f * f * (3. - 2. * f);
    float a = groundSeed(cell).x;
    float b = groundSeed(cell + vec2(1., 0.)).x;
    float c = groundSeed(cell + vec2(0., 1.)).x;
    float d = groundSeed(cell + vec2(1.)).x;
    vec2 slope = vec2(mix(b-a, d-c, t.y), mix(c-a, d-b, t.x));
    return vec3(mix(mix(a, b, t.x), mix(c, d, t.x), t.y), slope * (6. * f * (1. - f)));
  }

  vec3 meadowTuft(vec2 p, float footprint, float cover) {
    vec2 seed = groundSeed(floor(p) + vec2(31., 17.));
    vec2 q = (fract(p) - mix(vec2(.32), vec2(.68), seed)) / mix(.68, 1., seed.y);
    q.x += q.y * mix(-.48, .48, seed.x);
    float edge = max(.014, footprint * .34);
    float base = length((q + vec2(0., .07)) * vec2(1., 1.45));
    float shadow = 1. - smoothstep(.12 - edge, .19 + edge, base);
    float rise = max(0., q.y + .10);
    float blade = min(abs(q.x + .67 * rise + .01), abs(q.x - .62 * rise + .01));
    blade = min(blade, abs(q.x + .12 * rise - .03));
    float stroke = (1. - smoothstep(.016, .025 + edge, blade))
      * smoothstep(-.13 - edge, -.09, q.y)
      * (1. - smoothstep(mix(.09, .19, seed.x), .22 + edge, q.y));
    float presence = smoothstep(.23, .62, cover + (seed.y - .5) * .42);
    return presence * (stroke * vec3(.31, .29, .12) - shadow * vec3(.22, .19, .20));
  }
`;

export const groundColor = /* glsl */`
  vec2 groundUV = vMapUv * groundChartSize;
  vec2 groundX = dFdx(groundUV), groundY = dFdy(groundUV);
  float groundFootprint = max(length(groundX), length(groundY));
  mat2 meadowBasis = mat2(.92, .39, -.39, .92) / 1.12;
  mat2 earthBasis = mat2(.78, -.63, .63, .78) / .63;
  vec2 meadowUV = meadowBasis * groundUV;
  vec2 earthUV = earthBasis * groundUV;
  vec2 meadowX = meadowBasis * groundX, meadowY = meadowBasis * groundY;
  vec2 earthX = earthBasis * groundX, earthY = earthBasis * groundY;
  float groundCoverage = vGroundMask.x * detailBlend * smoothstep(.01, .10, reliefPoint.y);
  float earthWeight = clamp(max(vGroundMask.z, .72 * vGroundMask.y) + .25 * vGroundMask.w, 0., 1.);
  float meadowShare = (1. - smoothstep(.30, .76, earthWeight)) * (1. - .60 * vGroundMask.w);
  float scanWeight = groundCoverage * groundScanWeight
    * (1. - smoothstep(.13, .42, max(length(meadowX), length(meadowY))));
  float paintWeight = groundCoverage * groundPatternWeight * meadowShare
    * (1. - smoothstep(.24, .60, groundFootprint));
  if (meadowShare > .012 && (paintWeight > .001 || scanWeight > .001)) {
    mat2 patchBasis = mat2(.35, -.21, .13, .55);
    vec3 grassPatch = groundMottle(patchBasis * groundUV);
    vec2 warp = vec2(.56, -.38) * meadowShare;
    meadowUV += warp * (grassPatch.x - .5);
    meadowX += warp * dot(grassPatch.yz, patchBasis * groundX);
    meadowY += warp * dot(grassPatch.yz, patchBasis * groundY);
    earthWeight += .18 * meadowShare * (1. - smoothstep(.22, .58, grassPatch.x));

    float density = smoothstep(.16, .82, grassPatch.x);
    vec3 pigment = mix(vec3(-.19, -.14, -.19), vec3(.18, .21, .07), density);
    float tuftFootprint = groundFootprint * 1.75;
    float tuftWeight = 1. - smoothstep(.08, .26, tuftFootprint);
    if (tuftWeight * paintWeight > .001) {
      vec2 tuftUV = mat2(.96, .28, -.28, .96) * groundUV * 1.75;
      pigment += tuftWeight * meadowTuft(tuftUV, tuftFootprint, density);
    }
    diffuseColor.rgb *= 1. + paintWeight * pigment;
  }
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
    vec3 dp2perp = cross(groundViewY, normal), dp1perp = cross(normal, groundViewX);
    vec3 tangent = dp2perp * groundX.x + dp1perp * groundY.x;
    vec3 bitangent = dp2perp * groundX.y + dp1perp * groundY.y;
    float scale = inversesqrt(max(max(dot(tangent, tangent), dot(bitangent, bitangent)), 1e-15));
    normal = normalize(normal + (tangent * groundSlope.x + bitangent * groundSlope.y) * scale * (.58 * scanWeight));
  }
`;
