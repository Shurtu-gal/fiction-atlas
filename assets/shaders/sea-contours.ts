export const seaContours = /* glsl */`
  uniform sampler2D coastField;
  uniform float coastPixelRatio;
  float coastStroke(float d,float r,float px){
    return 1.-smoothstep(px*.13,px*.98,abs(d-r));
  }
  vec3 engraveCoast(vec3 pigment, vec2 uv) {
    float d=texture2D(coastField,uv).r*12.;
    vec2 derivative=vec2(dFdx(d),dFdy(d));
    float css=max(.018, length(derivative)*coastPixelRatio);
    float scale=length(fwidth(uv*vec2(1000.,600.)))*coastPixelRatio;
    // At world scale a single fine outer wave suffices. At larger scales
    // reveal progressively closer waves, then yield to the actual water.
    float detail=smoothstep(.046,.19,scale)*(1.-smoothstep(2.1,5.,scale));
    float wide=1.-smoothstep(1.05,2.65,scale);
    float visible=smoothstep(.035,.185,pigment.b-pigment.r+.062)*detail;
    float ink=coastStroke(d,2.25,css)*(.60+.30*wide)
      +coastStroke(d,4.61,css)*wide*.58
      +coastStroke(d,7.35,css)*wide*.33;
    return mix(pigment,vec3(.37,.69,.68),ink*visible*.42);
  }
`;
