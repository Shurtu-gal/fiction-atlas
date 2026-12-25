import { margin } from '../../engine/terrain/outside.ts';

// Continue the same land polygons beyond the survey. At the limit of the
// illustration both land and sea yield to neutral paper, never to open sea.
export const horizonInk = /* glsl */ `
  uniform sampler2D outerField;
  uniform float sheetPad;
  vec2 sheetUV(vec2 uv){
    vec2 size=vec2(1000.,600.);
    return (uv*size+sheetPad)/(size+2.*sheetPad);
  }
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
    float edge=gap-sheetPad;
    if(edge<=-36. && depth<.48)return colour;
    float n=weather(p), banks=weather(vec2(p.x*.57+p.y*.83,p.y*.57-p.x*.83)*2.3+1.8*n);
    float broken=weather(p*7.43+1.4*banks)+.35*weather(p*18.6);
    float swirl=n+.51*banks+.20*broken;
    float tooth=weather(pos*1.8)+.38*weather(pos*vec2(.13,.51));
    float ribbon=weather(vec2(.36*pos.x,1.96*pos.y)+.6*banks);
    vec3 ocean=mix(vec3(.007,.037,.077),vec3(.018,.091,.138),
      clamp(.46+.58*swirl+.47*weather(pos*.0038),0.,1.));
    ocean*=1.+.15*tooth+.11*ribbon;
    vec3 printed=mix(colour,ocean,smoothstep(.50,1.,depth));
    if(edge<=-36.)return printed;

    float fade=smoothstep(78.,304.,gap+swirl*53.);
    vec3 paper=vec3(.072,.104,.116)*(1.+swirl*.28+.14*broken+.14*tooth);
    if(gap>330.){coverField=vec4(0.,0.,1.,0.);return paper;}
    vec2 texel=1./vec2(textureSize(outerField,0));
    vec2 at=(.5*(pos+${margin}.)+.5)*texel;
    vec2 terrain=textureLod(outerField,at,0.).rg;
    float d=(terrain.r*255.-128.)/8.+(2.8*broken+.73*tooth)*smoothstep(1.,12.,gap);
    float land=smoothstep(-.86,.86,d);
    vec2 over=pos-clamp(pos,vec2(0.),extent);
    vec2 normal=gap>0.?normalize(over):vec2(0.,1.);
    // Sample an increasingly broad band of the adjacent climate. Fixed
    // offsets would pull every clearing and valley into a parallel streak.
    float drift=smoothstep(-23.,78.,edge);
    float radius=mix(4.,7.6,drift);
    vec2 bank=pos-over+normal*(sheetPad-14.+9.*banks+5.*broken-drift*(32.+34.*n+17.*broken))
      +vec2(-normal.y,normal.x)*(swirl+broken*.45)*drift*74.;
    bank=clamp(bank,vec2(0.,0.)-sheetPad,extent+sheetPad);
    vec2 inner=sheetUV(bank/extent);
    inner.y=1.-inner.y;
    vec4 ink=textureLod(field,inner,radius);
    vec3 soil=textureLod(sheet,inner,radius+.85).rgb;
    vec3 base=mix(vec3(.24,.25,.149),soil,smoothstep(.26,.94,ink.g));
    // Unpadded polar ice crosses three sides of the sheet. Keep the blue
    // ice tint and carry its seaward edge through the same distance field.
    if(sheetPad==0.)base=vec3(.33,.48,.53)+vec3(.06,.065,.05)*banks;
    float height=terrain.g*19.6;
    float light=terrain.g-textureLod(outerField,at-vec2(1.2,1.)*texel,0.).g;
    float rock=smoothstep(.5,4.7,height);
    vec3 stone=mix(vec3(.184,.184,.16),vec3(.68,.72,.72),smoothstep(5.,11.,height+2.*broken));
    vec3 ground=mix(base,stone,rock);
    ground*=max(.28,1.+.54*swirl+.35*broken+.14*tooth+rock*clamp(light*4.4,-.67,.8));
    float shoal=1.-smoothstep(.1,11.,-d);
    vec3 coast=ocean+vec3(.018,.095,.093)*shoal*shoal;
    coast+=vec3(.10,.14,.10)*(1.-smoothstep(.12,1.4,abs(d)));
    float breaks=weather(p*1.65+swirl)+.63*broken+.35*weather(p*11.7);
    float density=mix(ink.a,smoothstep(.14,.77,ink.a+.76*breaks)*smoothstep(0.,.12,ink.a),drift);
    float trees=density*(1.-rock)*land;
    float join=smoothstep(-34.,0.,edge+swirl*min(19.,max(0.,-edge)));
    if(sheetPad==0. && gap<0.) {
      // Preserve small islands that end before the edge. The coarse outer
      // field contains only the bodies of land that cross the frame.
      join*=1.-smoothstep(.01,.8,coverField.g)*step(d,-12.);
    }
    coverField=mix(coverField,vec4(clamp(-d/12.,0.,1.),land,fade,trees),join);
    return mix(printed,mix(mix(coast,ground,land),paper,fade),join);
  }
`;
