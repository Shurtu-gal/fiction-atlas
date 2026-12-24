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

  vec3 groundMarks(vec2 p, float footprint, float soilCover, float stoneCover) {
    vec2 seed = groundSeed(floor(p) + vec2(31., 17.));
    vec2 q = (fract(p) - mix(vec2(.29), vec2(.71), seed)) / mix(.61, 1., seed.y);
    float edge = max(.012, footprint * .42);
    if (seed.y < .14 + .63 * soilCover) {
      if (seed.x > .18 + .53 * soilCover + .25 * stoneCover) return vec3(0.);
      q.x += q.y * mix(-.7, .7, seed.x);
      vec2 shape = q * vec2(1., 1.7);
      float radius = mix(.069, .16, seed.x);
      float body = 1. - smoothstep(radius - edge, radius + edge, length(shape));
      float shade = 1. - smoothstep(radius - edge, radius + edge, length(shape + vec2(.022, -.037)));
      vec3 face = mix(vec3(.07, .09, .10), vec3(.43, .44, .41),
        smoothstep(-.065, .11, shape.y - .4 * shape.x));
      return body * face - (shade * (1. - body)) * vec3(.19, .18, .14);
    }
    if (seed.x < mix(.18, .68, soilCover)) return vec3(0.);
    float rise = max(0., q.y + .08);
    q.x += rise * mix(-.54, .54, seed.x);
    float root = smoothstep(-.10 - edge, -.067, q.y);
    float left = (1. - smoothstep(.009, .022 + edge, abs(q.x + rise * (.26 + 2. * rise))))
      * (1. - smoothstep(.11, .16 + edge, rise));
    float right = (1. - smoothstep(.008, .025 + edge, abs(q.x - rise * (.30 + 2.2 * rise) + .013)))
      * (1. - smoothstep(.09, .15 + edge, rise));
    float tip = (1. - smoothstep(.009, .022 + edge, abs(q.x + .18 * rise - .025)))
      * (1. - smoothstep(mix(.12, .22, seed.x), .26 + edge, rise));
    float shadow = 1. - smoothstep(.075 - edge, .12 + edge, length((q + vec2(0., .075)) * vec2(1., 2.)));
    vec3 green = vec3(.24, .30, .12) * max(left, right * .66);
    return (1. - soilCover) * (root * (green + tip * vec3(.18, .24, .10)) - shadow * vec3(.18, .20, .16));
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
  float groundCoverage = vGroundMask.x * detailBlend * smoothstep(.015, .11, reliefPoint.y);
  float earthWeight = clamp(max(vGroundMask.z, .64 * vGroundMask.y) + .34 * vGroundMask.w, 0., 1.);
  float scanWeight = groundCoverage * groundScanWeight
    * (1. - smoothstep(.10, .40, max(length(meadowX), length(meadowY))));
  float paintWeight = groundCoverage * groundPatternWeight
    * (1. - smoothstep(.47, 1.2, groundFootprint));
  if (paintWeight > .001 || scanWeight > .001) {
    // Broad wash with a finer, oblique edge. Both fields use the chart frame.
    mat2 washBasis = mat2(.19, -.09, .07, .29);
    mat2 edgeBasis = mat2(.58, .31, -.26, .91);
    vec3 wash = groundMottle(washBasis * groundUV + vec2(9., 21.));
    vec3 patchEdge = groundMottle(edgeBasis * groundUV);
    float edgeWeight = 1. - smoothstep(.21, .65, groundFootprint);
    float island = clamp(wash.x + (patchEdge.x - .5) * .36 * edgeWeight, 0., 1.);
    float soil = 1. - smoothstep(.21, .53, island + .19 * (1. - earthWeight));
    earthWeight = mix(earthWeight, 1., soil * .85);
    float fertile = smoothstep(.34, .85, island);
    vec3 meadowPigment = mix(vec3(-.11, -.14, -.10), vec3(.13, .24, .13), fertile);
    vec3 soilPigment = vec3(.13, -.27, -.31) + (patchEdge.x - .5) * edgeWeight * .18;
    vec3 pigment = mix(meadowPigment, soilPigment, soil * (.68 + .22 * vGroundMask.z));

    float marksFootprint = groundFootprint * 2.8;
    float marksWeight = 1. - smoothstep(.08, .33, marksFootprint);
    if (marksWeight * paintWeight > .001) {
      vec2 marksUV = mat2(.91, .41, -.41, .91) * groundUV * 2.8;
      pigment += marksWeight * groundMarks(marksUV, marksFootprint, earthWeight, vGroundMask.y);
    }
    diffuseColor.rgb *= 1. + paintWeight * pigment;

    if (scanWeight > .001) {
      vec2 warp = vec2(.71, -.56);
      float warpX = dot(wash.yz, washBasis * groundX);
      float warpY = dot(wash.yz, washBasis * groundY);
      meadowUV += warp * (wash.x - .5);
      meadowX += warp * warpX;
      meadowY += warp * warpY;
      earthUV -= warp * (wash.x - .5);
      earthX -= warp * warpX;
      earthY -= warp * warpY;
    }
  }
  float rockWeight = rockReady * smoothstep(.19, .82, vGroundMask.y);
  float rockRoughness=.92;
  vec2 rockBump=vec2(0.);
  vec3 rockPoint=vec3(groundUV.x,reliefPoint.y*groundUnitScale,groundUV.y)/1.48;
  vec3 rockX=dFdx(rockPoint), rockY=dFdy(rockPoint);
  if (scanWeight > .001) {
    vec3 meadow = textureGrad(groundMeadowColor, meadowUV, meadowX, meadowY).rgb;
    vec3 earth = textureGrad(groundEarthColor, earthUV, earthX, earthY).rgb;
    vec3 scan = mix(meadow, earth, earthWeight);
    // Centre each scan around its mean linear RGB to retain the biome palette.
    vec3 mean = mix(vec3(.171, .121, .027), vec3(.151, .106, .062), earthWeight);
    vec3 modulation = clamp(1. + (scan - mean) * 2.85, .56, 1.73);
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
