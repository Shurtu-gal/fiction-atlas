// Both meshes use the same chart UVs. Anchor the pigment to those UVs so
// that the broken edges of the brushwork stay put across the terrain join.
export const inkWash = `
  float fleck(vec2 cell) {
    vec3 h = fract(cell.xyx * vec3(.1031, .1079, .0973));
    h += dot(h, h.yzx + 33.33);
    return fract((h.x + h.y) * h.z);
  }
  float wash(vec2 p) {
    vec2 c = floor(p), t = fract(p);
    t = t * t * (3.0 - 2.0 * t);
    return mix(mix(fleck(c), fleck(c + vec2(1.,0.)), t.x),
      mix(fleck(c + vec2(0.,1.)), fleck(c + vec2(1.)), t.x), t.y);
  }
  vec3 chartPaint(vec3 pigment, vec2 uv) {
    vec2 p = uv * vec2(1000.,600.);
    float footprint = length(fwidth(p));
    float opacity = 1.0 - smoothstep(.14, .68, footprint);
    if (opacity < .001) return pigment;
    float land = smoothstep(-.015, .047, pigment.r - pigment.b * .77);
    mat2 brush = mat2(.84,.54,-.54,.84);
    vec2 q = brush * p;
    float body = wash(q * vec2(.23,.34));
    float stain = wash(p * 1.55 + body * 1.4);
    float mark = wash(q * vec2(3.4,8.9) + stain * 2.0);
    float tooth = wash(p * 22.0);
    float small = 1.0 - smoothstep(.025,.14,footprint);
    float tint = body * .51 + stain * .32 + mark * .17 - .5;
    float broken = smoothstep(.063,.103,tint) - smoothstep(.047,.087,-tint);
    vec3 glaze = tint * vec3(.56,.31,.03) + broken * vec3(.047,.026,-.004);
    float dry = small * ((mark - .5) * .23 + (tooth - .5) * .15);
    vec3 printColor = pigment * (1.0 + opacity * (land * glaze + dry + .09 * (stain - .5)));
    // Preserve a sharp, fine slope texture below the resolution of the
    // chart. Bend the smaller strokes around the larger paint washes.
    vec2 contour = q*.89 + 1.64*vec2(stain,body);
    float fold = abs(2.*wash(contour)-1.);
    float rib = abs(2.*wash(contour*3.7 + fold)-1.);
    float strata = (fold-.38)*.21 + (rib-.39)*.12 + (mark-.5)*.19;
    float facet = smoothstep(.34,.71,pigment.r) * (1.0-smoothstep(.43,.94,pigment.b));
    float tone = clamp((rib+fold)*.5,0.,1.);
    printColor *= 1. + land * opacity * (strata + facet * (.29*strata + .13 * (tone-.4)));
    return printColor;
  }
`;
