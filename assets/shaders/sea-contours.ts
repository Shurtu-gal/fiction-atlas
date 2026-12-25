import { waterPigment } from './water-surface.ts';

export const seaContours =
  waterPigment +
  /* glsl */ `
  uniform sampler2D coastField;
  uniform float coastPixelRatio;
  float coastStroke(float d,float r,float px){
    return 1.-smoothstep(px*.13,px*.98,abs(d-r));
  }
  // Magnifying the paper texture also magnifies its antialiasing pixels.
  // Reconstruct one screen-space edge from fractional land coverage and
  // sample pigment independently on each side of the continuous contour.
  vec3 refineShore(vec3 pigment,vec2 uv,sampler2D paint) {
    vec3 field=texture2D(coastField,uv).rgb;
    vec2 texel=1./vec2(textureSize(coastField,0));
    float scale=length(fwidth(uv)/texel)*coastPixelRatio;
    float nearWeight=(1.-smoothstep(.30,1.12,scale))*(1.-smoothstep(.01,.35,field.b));
    float blend=nearWeight*(1.-smoothstep(.28,.49,abs(field.g-.5)));
    float aa=max(.003,length(vec2(dFdx(field.g),dFdy(field.g)))*.85);
    if(blend<.001)return pigment;
    vec2 dx=vec2(texel.x,0.), dy=vec2(0.,texel.y);
    vec2 grad=vec2(textureLod(coastField,uv+dx,0.).g-textureLod(coastField,uv-dx,0.).g,
                   textureLod(coastField,uv+dy,0.).g-textureLod(coastField,uv-dy,0.).g);
    float strength=length(grad);
    vec2 delta=texel*grad*(1.92/max(.01,strength));
    vec3 sea=textureLod(paint,uv-delta,0.).rgb;
    vec3 land=textureLod(paint,uv+delta,0.).rgb;
    float inside=smoothstep(.5-aa,.5+aa,field.g);
    vec3 ink=mix(sea,land,inside);
    float froth=1.-smoothstep(aa,aa*3.5,abs(field.g-.5));
    ink=mix(ink,vec3(.34,.54,.49),froth*.18);
    return mix(pigment,ink,blend*smoothstep(.13,.52,strength));
  }
  vec3 engraveCoast(vec3 pigment, vec2 uv) {
    // On charts with a survey limit the blue channel suppresses shelf
    // lines on the unobserved end of an open coast.
    vec3 shelf=texture2D(coastField,uv).rgb;
    float d=shelf.r*12.;
    vec2 derivative=vec2(dFdx(d),dFdy(d));
    float css=max(.018, length(derivative)*coastPixelRatio);
    float scale=length(fwidth(uv*(vec2(1000.,600.)+2.*sheetPad)))*coastPixelRatio;
    vec2 p = uv*(vec2(1000.,600.)+2.*sheetPad);
    // A weak submerged shelf appears before the printed stroke. It is cut
    // to the observed wet area and kept separate from the coverage edge.
    float known = 1.-smoothstep(.01,.36,shelf.b);
    float wet = smoothstep(.16,.87,d)*(1.-smoothstep(.22,.45,shelf.g))*known;
    vec2 uvX = dFdx(uv), uvY = dFdy(uv);
    if (wet < .001 || d > 11.95) return pigment;
    float shelfWash = waterWash(p*vec2(.16,.19));
    float seams = waterWash(p*vec2(.47,.23)+shelfWash*.8);
    float shoal = exp(-d*(.22+.073*shelfWash))*(1.-smoothstep(7.,11.8,d));
    vec3 coast = mix(pigment,seaShelf,shoal*wet*(.27+.20*shelfWash));
    coast *= 1.+wet*shoal*(.07*(seams-.5)+.10*(shelfWash-.5));

    // Distances meet at the centre of a narrow sound. Admit another offset
    // only where the coast field still increases away from this bank.
    vec2 outwards = derivative/max(.0001,length(derivative));
    vec2 stepUV = uvX*outwards.x+uvY*outwards.y;
    float ahead = 12.*textureGrad(coastField,uv+stepUV*min(6.,2.6/max(.01,length(derivative))),uvX,uvY).r;
    float space = smoothstep(.20,1.60,ahead-d);
    float detail = smoothstep(.046,.19,scale)*(1.-smoothstep(2.1,5.,scale));
    // Let the offset follow broad sandbanks rather than tracing another
    // exact copy of every inlet. The deeper stroke breaks into short runs.
    float swell = waterWash(p*.063+1.4*shelfWash);
    float inner = 2.34+.87*(swell-.5)+.44*(shelfWash-.5);
    float outer = 5.36+1.68*(swell-.5)+.7*(shelfWash-.5);
    float fade = .23+.77*smoothstep(.17,.66,seams*.48+shelfWash*.52);
    float ink = coastStroke(d,inner,css)*(.25+.75*space)*fade
      + coastStroke(d,outer,css)*space*.78*smoothstep(.17,.62,shelfWash)
      + coastStroke(d,8.1+1.5*(swell-.5),css)*space*.44*smoothstep(.44,.8,swell);
    return mix(coast,vec3(.33,.58,.51),ink*wet*detail*.29);
  }
`;
