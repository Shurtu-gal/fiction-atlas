// Successively split long fall lines into smaller spurs. A cell contributes
// a short ridge across the local contour. Blend the phases in Cartesian
// coordinates so a branch can divide without a seam at a phase wrap.
export const reliefLight = /* glsl */ `
  #define RELIEF_LIGHT
  uniform sampler2D reliefHeight;
  vec3 flutes(vec2 p,vec2 slope) {
    vec2 cell=floor(p),f=fract(p),t=f*f*(3.-2.*f);
    vec2 across=vec2(-slope.y,slope.x)*inversesqrt(.28+dot(slope,slope));
    vec4 seeds=vec4(edgeRand(cell),edgeRand(cell+vec2(1.,0.)),
      edgeRand(cell+vec2(0.,1.)),edgeRand(cell+1.));
    vec4 phase=8.7*(dot(f,across)-vec4(0.,across.x,across.y,across.x+across.y))+6.283*seeds;
    vec4 weights=vec4((1.-t.x)*(1.-t.y),t.x*(1.-t.y),(1.-t.x)*t.y,t.x*t.y);
    vec4 wave=cos(phase);
    vec2 d=vec2(mix(wave.y-wave.x,wave.w-wave.z,t.y),mix(wave.z-wave.x,wave.w-wave.y,t.x));
    return vec3(dot(weights,wave),d*f*(1.-f)*.69-across*dot(weights,sin(phase)));
  }

  vec3 resolveRidges(vec3 ink,vec2 p,vec2 uv,float footprint,float local,vec4 keys,vec2 warp,float chip) {
    // A wavelength needs several pixels across it, including along a foreshortened face.
    float px=footprint*.707;
    float amount=(1.-smoothstep(.32,.77,px))*smoothstep(.85,1.,keys.g)*(1.-.7*keys.a);
    if(amount<.001)return ink;
    vec2 stepUV=1./vec2(textureSize(reliefHeight,0));
    vec2 at=sheetUV(uv)+stepUV*vec2(1.,-1.)*(warp*.86+chip*.29);
    float h=textureLod(reliefHeight,at,0.).r*21.25;
    amount*=smoothstep(.4,3.5,h);
    if(amount<.001)return ink;
    vec2 x=vec2(stepUV.x,0.),z=vec2(0.,-stepUV.y);
    vec4 heights=vec4(textureLod(reliefHeight,at-x,0.).r,textureLod(reliefHeight,at+x,0.).r,
      textureLod(reliefHeight,at-z,0.).r,textureLod(reliefHeight,at+z,0.).r)*21.25;
    vec2 slope=heights.yw-heights.xz;
    float lip=clamp(h-dot(heights,vec4(.25)),-.5,.5);
    vec2 face=slope*inversesqrt(.64+dot(slope,slope));
    vec2 etched=face;
    float ridge=0.;
    vec2 q=p*.31+warp*.31;
    float strength=.74;
    // Each finer divide takes its bearing from the slope left by the last.
    for(int i=0;i<5;i++){
      float resolved=1.-smoothstep(.092,.239,px*.31);
      if(resolved<.001)break;
      vec3 blade=flutes(q,mix(face,etched,.34));
      etched+=blade.yz*(strength*resolved);
      ridge+=blade.x*(strength*resolved);
      q=2.21*q+vec2(7.7,3.8)+.075*blade.x;
      px*=2.21;
      strength*=.79;
    }
    vec2 sun=vec2(.78,.62);
    float grazing=dot(sun,face);
    float raking=dot(sun,etched)*inversesqrt(.72+dot(etched,etched));
    float sunward=.90*raking-.71*grazing+.29*lip+.138*ridge;
    float gain=clamp(sunward,-.67,.77)*amount*(1.-.42*local);
    gain-=smoothstep(.43,1.,ink.g)*(.17+.73*max(0.,gain))*amount;
    vec3 warm=vec3(.054,.047,.034)*max(gain,0.);
    return ink*(1.+gain*vec3(1.,.96,.81))+warm;
  }
`;
