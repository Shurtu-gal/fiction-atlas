const cutTest = `
  uniform vec4 waterCut;
  uniform float reliefBlend;
  float coverage(vec2 p) {
    vec2 edge = min(p - waterCut.xy, waterCut.zw - p);
    return 1.0 - smoothstep(.55, 1.0, reliefBlend) * smoothstep(0.0, 2.4, min(edge.x, edge.y));
  }
`;

export const waterInkVertex = `
  varying vec2 chartPoint;
  void main() {
    chartPoint = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const waterInkFragment = cutTest + `
  uniform vec3 waterColour;
  varying vec2 chartPoint;
  void main() {
    float alpha = coverage(chartPoint);
    if (alpha <= .001) discard;
    gl_FragColor = vec4(waterColour, alpha);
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
