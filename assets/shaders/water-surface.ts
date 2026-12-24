export const waterSurfaceVertex = `
  attribute vec4 bed;
  varying float bank;
  uniform float detailBlend;
  varying vec2 sheetPoint;
  varying float waterDepth;
  varying float coverage;
  void main() {
    waterDepth = -mix(bed.x, bed.y, detailBlend);
    coverage = bed.z * detailBlend;
    bank = bed.w;
    sheetPoint = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const waterSurfaceFragment = `
  varying float bank;
  uniform vec2 waveScale;
  uniform float waterPixelRatio;
  varying vec2 sheetPoint;
  varying float waterDepth;
  varying float coverage;

  float waterFleck(vec2 cell) {
    vec3 h = fract(cell.xyx * vec3(.1031, .1079, .0973));
    h += dot(h, h.yzx + 33.33);
    return fract((h.x + h.y) * h.z);
  }
  float waterWash(vec2 p) {
    vec2 c = floor(p), t = fract(p);
    t = t*t*(3.0-2.0*t);
    return mix(mix(waterFleck(c),waterFleck(c+vec2(1.,0.)),t.x),
      mix(waterFleck(c+vec2(0.,1.)),waterFleck(c+vec2(1.)),t.x),t.y);
  }

  void main() {
    float edge = max(.0001, length(vec2(dFdx(waterDepth), dFdy(waterDepth))));
    float cssEdge = edge * waterPixelRatio;
    float footprint = length(fwidth(sheetPoint)) * waterPixelRatio;
    if (waterDepth <= 0.0 || coverage <= .001) discard;

    vec3 deep = vec3(.013, .103, .159);
    vec3 middle = vec3(.029, .139, .187);
    vec3 shallow = vec3(.106, .337, .303);
    // A bank gets colour only if screen space can resolve it. A narrow
    // gap retains an uninterrupted midtone, without a pair of bright rims.
    float resolved = 1.0 - smoothstep(.065, .25, footprint);
    float shallows = (1.0 - smoothstep(.12, 1.72, waterDepth)) * resolved;
    vec3 water = mix(middle, deep, smoothstep(.04, 2.25, waterDepth));
    float centre = smoothstep(1.3 * cssEdge, 3.1 * cssEdge, waterDepth);
    water = mix(water, shallow, shallows * centre * .72);

    // Broad depth and wind bands remain legible even where individual
    // ripples would project to subpixels. The field is fixed to the sheet.
    float large = waterWash(sheetPoint * vec2(.022,.036));
    float shelf = 1.0 - smoothstep(.08, 1.65, waterDepth);
    water *= .94 + .14 * large;
    water = mix(water, shallow, shelf * (1.0-resolved) * .63 * centre);
    float fine = resolved * smoothstep(.12, .68, waterDepth) * centre;
    if (fine > .003) {
      float swell = waterWash(sheetPoint * vec2(.28,.67));
      float ripple = waterWash(sheetPoint * waveScale + swell * 1.6);
      water *= 1.0 + ((swell - .5) * .32 + (ripple - .5) * .17) * fine;
      water += vec3(.052,.097,.086) * smoothstep(.72,.96,ripple) * fine;
    }
    // A broken pale stroke follows the actual waterline. Use the bed
    // gradient to keep this close-up foam narrow as the camera turns.
    float shorePx=waterDepth/max(.0001,cssEdge);
    float tide=(1.-smoothstep(1.3,2.7,shorePx))*smoothstep(.15,1.1,shorePx);
    float rim=(1.-smoothstep(.16,.45,footprint))*tide;
    // A join to a printed river is open water. A band of white foam
    // crossing the current reads as a dam at the relief boundary.
    rim*=bank;
    if(rim>.001) {
      float lace=waterWash(sheetPoint*vec2(2.75,3.8));
      water=mix(water,vec3(.62,.79,.69),rim*(.12+.42*lace));
    }
    float opacity = smoothstep(.04, .94, coverage) * smoothstep(0., .9 * edge, waterDepth);
    opacity *= mix(smoothstep(0.,.96,waterDepth),1.,bank);
    gl_FragColor = vec4(water, opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
