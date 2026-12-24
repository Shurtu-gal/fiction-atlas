export const seaContours = /* glsl */`
  uniform sampler2D coastField;
  uniform float coastPixelRatio;
  float coastStroke(float d,float r,float px){
    return 1.-smoothstep(px*.13,px*.98,abs(d-r));
  }
  vec3 engraveCoast(vec3 pigment, vec2 uv) {
    // A single-channel shelf has green zero. The second channel in
    // cropped charts attenuates the ink before a physical survey ends.
    vec2 shelf=texture2D(coastField,uv).rg;
    float d=shelf.r*12.;
    vec2 derivative=vec2(dFdx(d),dFdy(d));
    float css=max(.018, length(derivative)*coastPixelRatio);
    float scale=length(fwidth(uv*vec2(1000.,600.)))*coastPixelRatio;
    // At world scale a single fine outer wave suffices. At larger scales
    // reveal progressively closer waves, then yield to the actual water.
    float detail=smoothstep(.046,.19,scale)*(1.-smoothstep(2.1,5.,scale));
    float wide=1.-smoothstep(.67,1.83,scale);
    // At the centre of a strait the two approaching distance fronts
    // meet. Suppress outer offsets when there is no open sea beyond.
    vec2 outwards=normalize(derivative+vec2(.0000001));
    vec2 stepUV=dFdx(uv)*outwards.x+dFdy(uv)*outwards.y;
    float ahead=12.*texture2D(coastField,uv+stepUV*min(6.,2.6/max(.01,length(derivative)))).r;
    float space=smoothstep(.1,1.55,ahead-d);
    wide*=space;
    float visible=smoothstep(.035,.185,pigment.b-pigment.r+.062)*detail;
    float ink=coastStroke(d,2.45,css)*(.46+.27*wide+.18*space)
      +coastStroke(d,5.14,css)*wide*.58
      +coastStroke(d,8.15,css)*wide*wide*.27;
    return mix(pigment,vec3(.37,.69,.68),ink*visible*.42*(1.-smoothstep(.01,.39,shelf.g)));
  }
`;
