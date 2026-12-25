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

export const waterInkFragment = cutTest + `
  uniform vec3 waterColour;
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
    // Space depth lines by apparent size. A small lake reads as one
    // shaded shape. Pen work is anchored to the shore at both densities.
    float detailed = smoothstep(16.,34.,span);
    float line = contour(d,.081,pixel)*detailed;
    line += contour(d,.163,pixel)*smoothstep(34.,70.,span)*.72;
    line += contour(d,.247,pixel)*smoothstep(66.,122.,span)*.44;
    float shallow = 1.-smoothstep(.0,.26,d);
    float grain = sin(chartPoint.y*13.+sin(chartPoint.x*3.))*.017
                + sin(chartPoint.y*23.+chartPoint.x*.97)*.011;
    vec3 pigment = mix(waterColour,vec3(.015,.056,.087),smoothstep(.08,.37,d));
    pigment = mix(pigment,vec3(.094,.264,.266),shallow*.49);
    pigment *= 1.+grain*detailed;
    pigment = mix(pigment,vec3(.31,.56,.48),line*.19);
    pigment *= 1.-.5*(1.-smoothstep(.15*pixel,1.38*pixel,d))*smoothstep(8.,18.,span);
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

export const waterSymbolFragment = cutTest + `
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
