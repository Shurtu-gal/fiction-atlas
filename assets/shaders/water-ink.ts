import { waterPigment } from './water-surface.ts';

const cutTest = `
  uniform vec4 waterCut;
  uniform float reliefBlend;
  float coverage(vec2 p) {
    vec2 edge = min(p - waterCut.xy, waterCut.zw - p);
    return 1.0 - smoothstep(.55, 1.0, reliefBlend) * smoothstep(0.0, 2.4, min(edge.x, edge.y));
  }
`;

export const waterInkVertex = `
  attribute vec3 lakeUV;
  varying vec3 lakeSample;
  varying vec2 chartPoint;
  uniform float basinSurfaceBlend;
  void main() {
    chartPoint = position.xz;
    lakeSample = lakeUV;
    vec3 waterPoint = position;
    waterPoint.y = mix(position.y, 0.0, basinSurfaceBlend);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(waterPoint, 1.0);
  }
`;

export const waterInkFragment =
  cutTest +
  waterPigment +
  /* glsl */ `
  uniform sampler2D lakeField;
  uniform float waterPixelRatio;
  varying vec3 lakeSample;
  varying vec2 chartPoint;
  float contour(float d, float target, float px) {
    return 1. - smoothstep(.12*px, .98*px, abs(d-target));
  }
  void main() {
    #ifdef BASIN_UNDERLAY
    float alpha = 1.0;
    #else
    float alpha = coverage(chartPoint);
    if (alpha <= .001) discard;
    #endif
    float d = (texture2D(lakeField,lakeSample.xy).r*255.-16.)/470.;
    float pixel = max(.0005,waterPixelRatio*length(vec2(length(dFdx(chartPoint)),length(dFdy(chartPoint))))*.7071/lakeSample.z);
    float span = 1./pixel;
    // Let the lake register as a continuous blue shape at a distance,
    // then reveal the shelf and broken depth lines as it opens up.
    float detailed = smoothstep(16.,44.,span);
    float edge = max(.0006,length(vec2(dFdx(d),dFdy(d)))*waterPixelRatio);
    float wash = waterWash(chartPoint*vec2(.42,.59));
    float longGrain = waterWash(chartPoint*vec2(.21,.97)+.33*wash);
    float shelf = exp(-max(0.,d)*mix(10.,14.,wash));
    vec3 pigment = mix(basinDeep,basinShelf,shelf*.94);
    float shoal = waterWash(chartPoint*.124);
    float tidemark = contour(d,.078+.024*(shoal-.5),edge)*detailed*(.50+.50*wash);
    float deepLine = contour(d,.166+.037*(shoal-.5),edge)*smoothstep(32.,84.,span)
      *smoothstep(.12,.72,.58*longGrain+.42*wash);
    pigment = mix(pigment,vec3(.33,.55,.49),.235*tidemark+.187*deepLine);
    pigment *= 1.+detailed*(.13*(wash-.5)+.08*(longGrain-.5));
    float bank = (1.-smoothstep(.16*edge,1.44*edge,d))*smoothstep(8.,18.,span);
    pigment *= 1.-.32*bank;
    gl_FragColor = vec4(pigment, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const waterSymbolVertex = `
  uniform float waterPixelRatio;
  varying vec2 chartPoint;
  void main() {
    chartPoint = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = 4.0 * waterPixelRatio;
  }
`;

export const waterSymbolFragment =
  cutTest +
  `
  uniform vec3 waterColour;
  varying vec2 chartPoint;
  void main() {
    float d = length(gl_PointCoord - vec2(.5));
    float alpha = coverage(chartPoint) * (1.0 - smoothstep(.32, .50, d));
    if (alpha <= .001) discard;
    gl_FragColor = vec4(waterColour, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
