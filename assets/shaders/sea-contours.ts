export const seaContours = /* glsl */`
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
    ink=mix(ink,vec3(.56,.75,.61),froth*.32);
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
    // At world scale a single fine outer wave suffices. At larger scales
    // reveal progressively closer waves, then yield to the actual water.
    float detail=smoothstep(.046,.19,scale)*(1.-smoothstep(2.1,5.,scale));
    float wide=1.-smoothstep(.38,1.37,scale);
    // At the centre of a strait the two approaching distance fronts
    // meet. Suppress outer offsets when there is no open sea beyond.
    vec2 outwards=normalize(derivative+vec2(.0000001));
    vec2 stepUV=dFdx(uv)*outwards.x+dFdy(uv)*outwards.y;
    float ahead=12.*texture2D(coastField,uv+stepUV*min(6.,2.6/max(.01,length(derivative)))).r;
    float space=smoothstep(.1,1.55,ahead-d);
    // In sounds between two islands shorten the secondary strokes before
    // they touch. A single quiet hairline still locates the near bank.
    wide*=space*smoothstep(.45,2.36,ahead-d);
    float visible=smoothstep(.035,.185,pigment.b-pigment.r+.062)*detail;
    float ink=coastStroke(d,2.45,css)*(.46+.27*wide+.18*space)
      +coastStroke(d,5.14,css)*wide*.58
      +coastStroke(d,8.15,css)*wide*wide*.27;
    return mix(pigment,vec3(.37,.69,.68),ink*visible*.19*(1.-smoothstep(.01,.39,shelf.b)));
  }
`;
