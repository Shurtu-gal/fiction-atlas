// Both the painted basin and the mesh surface use the same linear daylight
// colours. Watermark grain is anchored in chart coordinates at every scale.
export const waterPigment = /* glsl */ `
  const vec3 basinDeep = vec3(.014,.070,.108);
  const vec3 basinShelf = vec3(.042,.176,.183);
  const vec3 seaDeep = vec3(.010,.081,.142);
  const vec3 seaShelf = vec3(.052,.211,.228);

  float waterFleck(vec2 cell) {
    vec3 h = fract(cell.xyx * vec3(.1031,.1079,.0973));
    h += dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  float waterWash(vec2 p) {
    vec2 c = floor(p), t = fract(p);
    t = t*t*(3.-2.*t);
    return mix(mix(waterFleck(c),waterFleck(c+vec2(1.,0.)),t.x),
      mix(waterFleck(c+vec2(0.,1.)),waterFleck(c+vec2(1.)),t.x),t.y);
  }
`;

export const waterSurfaceVertex = /* glsl */ `
  attribute vec4 bed;
  attribute vec4 terrainPigment;
  attribute vec3 waterBody;
  uniform vec2 chartOrigin;
  uniform float chartScale;
  uniform float detailBlend;
  varying vec3 waterBed;
  varying vec3 bedPigment;
  varying vec3 body;
  varying vec2 chartPoint;
  varying vec3 worldPoint;
  void main() {
    waterBed = vec3(-mix(bed.x,bed.y,detailBlend),bed.z*detailBlend,bed.w);
    bedPigment = terrainPigment.rgb;
    body = waterBody;
    chartPoint = chartOrigin + position.xz*chartScale;
    worldPoint = (modelMatrix*vec4(position,1.)).xyz;
    gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;

export const waterSurfaceFragment =
  waterPigment +
  /* glsl */ `
  vec2 waterGradient(vec2 p) {
    vec2 c = floor(p), t = fract(p), u = t*t*(3.-2.*t);
    float nw = waterFleck(c), ne = waterFleck(c+vec2(1.,0.));
    float sw = waterFleck(c+vec2(0.,1.)), se = waterFleck(c+vec2(1.));
    return 6.*t*(1.-t)*vec2(mix(ne-nw,se-sw,u.y),mix(sw-nw,se-ne,u.x));
  }
  uniform float waterPixelRatio;
  uniform vec3 sunDirection;
  uniform float chartScale;
  uniform float detailBlend;
  uniform vec3 substrate;
  varying vec3 waterBed;
  varying vec3 bedPigment;
  varying vec3 body;
  varying vec2 chartPoint;
  varying vec3 worldPoint;

  void main() {
    float depth = waterBed.x;
    float bank = waterBed.z;
    float edge = max(.0001,length(vec2(dFdx(depth),dFdy(depth))));
    float footprint = length(fwidth(chartPoint))*waterPixelRatio;
    if (depth <= 0. || waterBed.y <= .001) discard;

    // Absorption follows chart depth even across sheets built at different
    // scales. The local bed and bank still control wet coverage.
    float opticalDepth = sqrt(5.4*depth*chartScale);
    float calm = body.z;
    float flow = min(1.,length(body.xy));
    float open = (1.-calm)*(1.-flow);
    // At a narrow channel's medial axis the slope flips from bank to
    // bank within one triangle. Using its reciprocal for colour there
    // would draw the bed triangulation as dark diagonal teeth.
    float channel = smoothstep(.08,.52,flow);
    float centre = mix(smoothstep(1.3,3.4,depth/(edge*waterPixelRatio)),
      smoothstep(.001,.063,depth*chartScale),channel);
    vec3 bottom = mix(vec3(.30,.35,.234),substrate,.42);
    float tint = clamp(dot(bedPigment,vec3(.21,.72,.07)),0.,.8);
    bottom *= .92+.25*tint*(1.-flow);
    vec3 deep = mix(seaDeep,basinDeep,calm);
    vec3 shelf = mix(seaShelf,basinShelf,calm);
    vec3 lightThroughWater = exp(-opticalDepth*vec3(3.9,1.8,1.4));
    float bedsVisible = (1.-smoothstep(.07,.38,footprint))*centre;
    float silt = waterWash(chartPoint*vec2(.45,.71));
    float wash = waterWash(chartPoint*vec2(.072,.098)+silt*.26);
    vec3 water = mix(deep,shelf,exp(-opticalDepth*(.92+.48*wash))*centre);
    water += lightThroughWater*bottom*vec3(.37,.59,.57)*bedsVisible*(.85+.32*silt)*(1.-.72*channel);
    water = mix(water,vec3(.023,.125,.175),.49*channel);
    float drifts = waterWash(chartPoint*vec2(.15,.51)+.85*wash);
    float swell = waterWash(mat2(.32,.08,-.19,.93)*chartPoint+vec2(drifts,wash)*1.24);
    water *= .79+.28*wash+.13*drifts;
    water += vec3(.012,.041,.036)*open*(swell-.42)*(.23+.77*drifts);

    // At oblique angles the painted sky becomes visible along the surface.
    // Suppress unresolved waves, maintaining the same colour at both pixel densities.
    vec3 eye = normalize(cameraPosition-worldPoint);
    // The smallest crests need several samples across their short axis.
    // Fade the specular response first, before a camera tilt turns the
    // undersampled normals into parallel rows of bright dashes.
    float resolve = (1.-smoothstep(.036,.148,footprint))*centre;
    float warp = waterWash(chartPoint*vec2(.49,.62));
    vec2 normalXZ = vec2(0.);
    if (resolve > .005) {
      vec2 across = normalize(vec2(-.32+.54*(wash-.5),.94));
      vec2 along = vec2(across.y,-across.x);
      // Warp a fixed phase, never multiply the large chart coordinates
      // by a spatially varying rotation.
      vec2 wind = mat2(1.7,-1.41,.55,4.1)*chartPoint;
      vec2 wave = waterGradient(wind+vec2(1.7*wash,1.53*warp+1.3*drifts));
      // A second, short capillary ripple breaks the long crest into dashes.
      // Both follow the wind in chart space and fade before aliasing.
      float fine=1.-smoothstep(.038,.102,footprint);
      vec2 capillary=waterGradient(wind*2.15+vec2(.9*warp,wave.x*.44));
      float crest=wave.y+.52*fine*capillary.y;
      normalXZ = (wave.x*along*.057+crest*across*.117)*resolve*(.54+.46*open);
      float ridge=smoothstep(.27,1.14,crest+warp*.24);
      float brokenLight=(.24+.76*warp)*(.42+.58*drifts)*resolve;
      water+=vec3(.045,.085,.087)*brokenLight*(ridge-.17)*(.68+.32*open);
      water*=1.+(.18*wave.y+.15*fine*capillary.y)*resolve*(.70+.30*open);
    }
    vec3 normal = normalize(vec3(normalXZ.x,1.,normalXZ.y));
    float fresnel = pow(1.-clamp(dot(eye,normal),0.,1.),3.);
    float reflection = (.028+.42*fresnel)*(.42+.58*centre)*(.42+.58*detailBlend);
    vec3 sky = mix(vec3(.115,.238,.282),vec3(.29,.43,.44),fresnel);
    sky *= .70+.25*wash+.24*drifts;
    water = mix(water,sky,reflection*(.88+.12*calm));
    if (resolve > .005) {
      // Soft angular response for the sky's bright patch plus broken crests.
      // A lake keeps a broad reflection, a coast breaks it into shorter strokes.
      vec3 halfVector = normalize(eye+sunDirection);
      float sunlight = pow(max(0.,dot(normal,halfVector)),mix(23.,39.,calm));
      float sparkle = smoothstep(.034,.134,length(normalXZ))*(.31+.69*warp);
      float glint = (1.-smoothstep(.028,.086,footprint))*smoothstep(.22,.78,drifts);
      water += vec3(.46,.48,.38)*sunlight*glint*resolve*sparkle;
    }
    float currentDetail = resolve*(1.-smoothstep(.039,.145,footprint));
    if (flow*currentDetail > .006) {
      float angle = .5*atan(body.y,body.x);
      vec2 axis = vec2(cos(angle),sin(angle));
      // Stretch local noise samples along the centreline. Rotating chart
      // coordinates by the interpolated angle would compress the pattern
      // into subpixel arcs whenever the channel turns.
      vec2 p = chartPoint*7.6;
      float filaments = .42*waterWash(p)+.29*(waterWash(p+axis*1.09)+waterWash(p-axis*1.09));
      float strands = smoothstep(.42,.72,filaments)*(.58+.42*warp);
      water += vec3(.022,.048,.057)*(strands-.18)*flow*currentDetail;
    }

    // Ocean foam breaks on an actual bank. Inland water gets a quiet wet
    // edge, with neither treatment crossing the open join to a chart stroke.
    float shorePx = depth/(edge*waterPixelRatio);
    float tide = (1.-smoothstep(1.1,2.55,shorePx))*smoothstep(.15,.87,shorePx);
    float rim = (1.-smoothstep(.042,.136,footprint))*tide*bank*(1.-channel);
    if (rim > .001) {
      float lace = waterWash(chartPoint*vec2(6.3,8.8));
      float fresh = (1.-calm)*open*smoothstep(.32,.77,lace);
      water = mix(water,vec3(.57,.72,.65),rim*(.035+.38*fresh));
    }
    float opacity = smoothstep(.24,.96,waterBed.y)*smoothstep(0.,.9*edge,depth);
    opacity *= mix(smoothstep(0.,.96,depth),1.,bank);
    gl_FragColor = vec4(water,opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
