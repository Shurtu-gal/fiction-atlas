// Outside the last control point there is no geographical assertion. Use a
// short, irregular continuation of the pigments that actually touch the edge.
// Open water can run to the horizon. Land loses contrast in an atmospheric
// wash rather than acquiring a new straight coast at the paper boundary.
export const horizonInk=/* glsl */`
  float edgeRand(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1067,.1099,.1727));
    q+=dot(q,q.yxz+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float weather(vec2 p) {
    vec2 a=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(edgeRand(a),edgeRand(a+vec2(1,0)),f.x),
               mix(edgeRand(a+vec2(0,1)),edgeRand(a+1.),f.x),f.y)-.5;
  }

  vec3 chartHorizon(vec3 colour,vec2 uv,sampler2D sheet,sampler2D field,inout vec4 coverField){
    vec2 extent=vec2(1000.,600.);
    vec2 pos=vec2(uv.x,1.-uv.y)*extent;
    vec2 interior=min(pos,extent-pos);
    float gap=-min(interior.x,interior.y);
    vec2 p=pos*.013;
    float depth=coverField.r;
    if(gap < -54. && depth<.50)return colour;
    float n=weather(p), banks=weather(vec2(p.x*.57+p.y*.83,p.y*.57-p.x*.83)*2.3+1.8*n);
    float broken=weather(p*7.43+1.4*banks)+.35*weather(p*18.6);
    float swirl=n+.51*banks+.20*broken;
    float seaFade=smoothstep(115.,680.,gap-45.*swirl);
    vec3 ocean=mix(vec3(.009,.044,.096),vec3(.004,.016,.029),seaFade);
    float tooth=weather(pos*1.8)+.38*weather(pos*vec2(.13,.51));
    float ribbon=weather(vec2(.36*pos.x,1.96*pos.y)+.6*banks);
    ocean*=1.+.31*swirl+.26*weather(pos*.0038)+.18*tooth+.12*ribbon;
    if(gap > 255.){ coverField=vec4(1.,0.,1.,0.);return ocean; }
    vec3 printColour=mix(colour,ocean,smoothstep(.53,1.,depth)*.94);
    if(gap < -54.)return printColour;

    // Continue only the banks that really touch the survey boundary.
    // Use a sheared field of inland samples for pigments, independently
    // of land coverage, so neither an island nor an inlet gets replicated.
    vec2 over=pos-clamp(pos,vec2(0.),extent);
    float r=length(over);
    vec2 bend=vec2(-over.y,over.x);
    vec2 edge=pos-over+bend*(.34+.67*n+.26*banks)+
      (vec2(banks,broken)+vec2(broken,n)*.45)*min(11.,r*.52);
    vec2 q=clamp(edge/extent,vec2(.0002),vec2(.9998));
    q.y=1.-q.y;
    float offshore=textureLod(field,q,min(4.6,1.+r*.096)).r;
    vec4 bank=textureLod(field,q,.5);
    float land=(1.-smoothstep(.016,.29,offshore))*smoothstep(.13,.68,bank.g);
    float broad=1.-smoothstep(.015,.6,textureLod(field,q,5.8).r);
    land*=mix(1.,broad,smoothstep(0.,34.,r));
    float feather=weather(p*1.23+9.7)+.52*banks+.13*broken;
    // A chart often ends exactly on a vegetation polygon. Blend across
    // this last brush width with the undiluted wash a few units inland.
    vec2 normal=vec2(step(interior.x,interior.y),step(interior.y,interior.x))*sign(.5*extent-pos);
    // Gather the continuation from a strip running along the edge.
    // Reflecting the normal coordinate here duplicates entire mountain peaks.
    float drag=smoothstep(-45.,-3.,gap+14.*swirl);
    vec2 back=edge-bend*.48;
    back+=normal*(9.+7.*banks+6.*broken)*drag;
    back+=min(26.,r*.86)*vec2(banks+.27*broken,broken*.59+n);
    back=clamp(back,vec2(1.),extent-1.);
    vec2 source=vec2(back.x/1000.,1.-back.y/600.);
    float level=mix(.6,4.96,drag)+min(1.1,.042*r);
    vec3 stain=textureLod(sheet,source,level).rgb;
    float sea=smoothstep(.02,.55,textureLod(field,source,level).r);
    vec3 echo=textureLod(sheet,q+normal*vec2(.008,-.014),min(6.,4.68+r*.055)).rgb;
    vec3 outer=mix(stain,echo,.16+.75*sea);
    outer*=1.+.56*swirl+.38*broken+.22*tooth;
    vec3 cloud=mix(vec3(.022,.061,.094),vec3(.18,.26,.29),.52+.64*banks-.44*n);
    cloud*=1.+.59*broken+.16*tooth;
    float fog=smoothstep(-26.,64.,gap+feather*71.);
    float visible=1.-smoothstep(10.,114.,gap+59.*feather);
    outer=mix(outer,cloud,fog);
    float coast=mix(coverField.g,land,smoothstep(0.,2.,gap));
    // Carry the woodcut over the same strokes as the land pigment.
    // The tree line dissolves in patchy stands well past the last sheet.
    float trees=mix(coverField.a,bank.a,smoothstep(0.,4.,r));
    float fade=smoothstep(-12.,70.,gap+feather*47.+swirl*26.);
    coverField.a=trees*(1.-fade)*coast;
    coverField.g=coast*visible;
    coverField.b=smoothstep(15.,130.,gap+swirl*56.);
    printColour=mix(printColour,cloud,smoothstep(-30.,9.,gap)*coast*fog);
    float lead=mix(1.,clamp(34.+25.*swirl+19.*banks,16.,53.),coast*(1.-sea));
    return mix(printColour,mix(ocean,outer,coast*visible),smoothstep(-lead,1.5,gap));
  }
`;
