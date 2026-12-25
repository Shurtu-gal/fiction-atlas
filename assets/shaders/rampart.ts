// UVs are anchored to the source chart. The same buttresses, embedded
// fracture seams and frost veins stay in register on every intersecting tile.
export const iceField = /* glsl */ `
  varying vec2 iceUV;
  float iceHash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float frost(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(iceHash(i),iceHash(i+vec2(1,0)),u.x),
               mix(iceHash(i+vec2(0,1)),iceHash(i+1.),u.x),u.y);
  }
  // Two closest cell sites define the relief of a single cracked slab.
  // Stretched cells give way to smaller angular flakes on the broken edges.
  vec3 slab(vec2 p){
    vec2 a=floor(p),b=fract(p);
    float first=8.,second=8.,salt=0.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 q=vec2(i,j),cell=q+a;
      vec2 d=q+.12+.76*vec2(iceHash(cell),iceHash(cell+7.3))-b;
      float r=dot(d,d);
      if(r<first){
        second=first; first=r; salt=iceHash(cell+3.4);
      }else second=min(second,r);
    }
    return vec3(sqrt(second)-sqrt(first),sqrt(first),salt);
  }
`;

export const iceColour = /* glsl */ `
  float h=iceUV.y;
  vec2 p=vec2(iceUV.x,h*5.15);
  float pixel=length(fwidth(p));
  float fine=1.-smoothstep(.009,.046,pixel);
  float rough=frost(p*vec2(3.,1.3));
  p+=.148*vec2(rough,frost(p*vec2(2.,3.)))-.074;
  float split=frost(p*vec2(11.,7.))-.5;
  float chip=frost(p*vec2(34.,19.))-.5;
  p+=vec2(.052,.11)*split+vec2(.028,-.032)*chip*fine;
  vec3 plate=slab(p*vec2(4.8,1.13));
  float edge=(1.-smoothstep(.007,.16,plate.x))*smoothstep(.11,.66,rough+.34*chip);
  float lens=.54*frost(p*vec2(6.,2.6))+.46*plate.z;
  float fracture=frost(p*vec2(12.,4.5))-.5;
  float fissure=1.-smoothstep(.015,.093+pixel*2.,abs(fracture));
  float flake=frost(vec2(19.*p.x-12.*p.y,17.*p.y+7.*p.x))-.5;
  float crystals=frost(p*vec2(84.,63.))-.5;
  float chips=flake+chip*.7+crystals*.54;
  float flutes=.20*split+.12*fracture+.11*rough;
  float cleft=edge*(.49+.57*lens)+fissure*.38;
  float thick=.15+.52*h+.39*(rough-.44)+.52*(lens-.5)+flutes-.19*cleft+chips*.22*fine;
  vec3 core=mix(vec3(.035,.083,.178),vec3(.136,.287,.48),smoothstep(.08,.46,thick));
  vec3 glaze=mix(core,vec3(.55,.74,.91),smoothstep(.39,.83,thick));
  float oldSnow=smoothstep(.72,.98,h+.32*(rough-.59)+.24*fracture+.17*chips*fine);
  float frostLine=smoothstep(.41,.7,edge+.39*chips+.48*fracture)*(.17+.26*h);
  float drift=1.-smoothstep(.008,.14,h+.14*(rough-.54)+.058*chips);
  float crust=clamp(oldSnow+frostLine*fine+.62*drift+smoothstep(.97,1.,h),0.,1.);
  diffuseColor.rgb=mix(glaze,vec3(.83,.922,1.)*(.88+.17*lens+.15*chip),crust);
  float displacement=(.049*flutes+.026*split+.019*plate.x-.011*edge-.011*fissure
      +fine*(.005*flake+.0035*chip+.0012*crystals))*(1.-.82*crust);
`;

// The surface gradient is evaluated in view space. There is no UV tangent
// singularity at the snowy crown or at the closed ends of the barrier.
export const iceNormal = /* glsl */ `
  vec3 dxIce=-dFdx(vViewPosition),dyIce=-dFdy(vViewPosition);
  vec3 aIce=cross(dyIce,normal),bIce=cross(normal,dxIce);
  float areaIce=dot(dxIce,aIce);
  vec3 gradientIce=dFdx(displacement)*aIce+dFdy(displacement)*bIce;
  normal=normalize(max(abs(areaIce),1e-10)*normal-sign(areaIce)*gradientIce);
  roughnessFactor=mix(.47,.94,crust);
  totalEmissiveRadiance+=vec3(.028,.049,.082)*(.48+.88*thick)*(1.-crust*.73);
`;
