// The scans and painted marks share chart coordinates across nested sheets.
export const groundVaryings = /* glsl */ `
  varying vec4 vGroundMask;
  varying float vCavity;
`;

export const groundFragment = /* glsl */ `
  uniform sampler2D groundControls;
  uniform vec4 groundTransform;
  uniform sampler2D rockScan;
  uniform sampler2D rockNormals;
  uniform sampler2D rockPacked;
  uniform float rockReady;
  uniform float groundUnitScale;
  uniform sampler2D groundMeadowColor;
  uniform sampler2D groundMeadowNormal;
  uniform sampler2D groundEarthColor;
  uniform sampler2D groundEarthNormal;
  uniform float groundPatternWeight;
  uniform float groundScanWeight;
  uniform vec2 groundChartSize;
  ${groundVaryings}

  vec2 groundSeed(vec2 cell) {
    vec3 h = fract(cell.xyx * vec3(.1031, .1030, .0973));
    h += dot(h, h.yzx + 33.33);
    return fract((h.xx + h.yz) * h.zy);
  }

  // Return value noise and its gradient so the warped scan keeps its mip filtering.
  vec3 groundMottle(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    vec2 t = f * f * (3. - 2. * f);
    float a = groundSeed(cell).x;
    float b = groundSeed(cell + vec2(1., 0.)).x;
    float c = groundSeed(cell + vec2(0., 1.)).x;
    float d = groundSeed(cell + vec2(1.)).x;
    vec2 slope = vec2(mix(b-a, d-c, t.y), mix(c-a, d-b, t.x));
    return vec3(mix(mix(a, b, t.x), mix(c, d, t.x), t.y), slope * (6. * f * (1. - f)));
  }

  vec3 groundMarks(vec2 p, float footprint, float soilCover, float stoneCover) {
    vec2 seed = groundSeed(floor(p) + vec2(31., 17.));
    vec2 q = (fract(p) - mix(vec2(.29), vec2(.71), seed)) / mix(.61, 1., seed.y);
    float edge = max(.012, footprint * .42);
    if (seed.y < .14 + .63 * soilCover) {
      if (seed.x > .18 + .53 * soilCover + .25 * stoneCover) return vec3(0.);
      q.x += q.y * mix(-.7, .7, seed.x);
      vec2 shape = q * vec2(1., 1.7);
      float radius = mix(.069, .16, seed.x);
      float body = 1. - smoothstep(radius - edge, radius + edge, length(shape));
      float shade = 1. - smoothstep(radius - edge, radius + edge, length(shape + vec2(.022, -.037)));
      vec3 face = mix(vec3(.07, .09, .10), vec3(.43, .44, .41),
        smoothstep(-.065, .11, shape.y - .4 * shape.x));
      return body * face - (shade * (1. - body)) * vec3(.19, .18, .14);
    }
    if (seed.x < mix(.18, .68, soilCover)) return vec3(0.);
    float rise = max(0., q.y + .08);
    q.x += rise * mix(-.54, .54, seed.x);
    float root = smoothstep(-.10 - edge, -.067, q.y);
    float left = (1. - smoothstep(.009, .022 + edge, abs(q.x + rise * (.26 + 2. * rise))))
      * (1. - smoothstep(.11, .16 + edge, rise));
    float right = (1. - smoothstep(.008, .025 + edge, abs(q.x - rise * (.30 + 2.2 * rise) + .013)))
      * (1. - smoothstep(.09, .15 + edge, rise));
    float tip = (1. - smoothstep(.009, .022 + edge, abs(q.x + .18 * rise - .025)))
      * (1. - smoothstep(mix(.12, .22, seed.x), .26 + edge, rise));
    float shadow = 1. - smoothstep(.075 - edge, .12 + edge, length((q + vec2(0., .075)) * vec2(1., 2.)));
    vec3 green = vec3(.24, .30, .12) * max(left, right * .66);
    return (1. - soilCover) * (root * (green + tip * vec3(.18, .24, .10)) - shadow * vec3(.18, .20, .16));
  }
  // Keep derivatives for mip selection. Lift a sampled slope into the
  // projection's own pair of chart axes, independent of camera position.
  void stoneFace(vec2 p, vec2 dx, vec2 dy, float amount,
    inout vec3 color, inout vec2 bump, inout float roughness) {
    if (amount < .003) return;
    vec2 arm=textureGrad(rockPacked,p,dx,dy).rg;
    vec2 slope=textureGrad(rockNormals,p,dx,dy).xy*2.-1.;
    vec3 rock=textureGrad(rockScan,p,dx,dy).rgb;
    color+=amount*(.64+.36*arm.x)*clamp(.43+2.65*rock,.42,1.92);
    bump+=amount*slope;
    roughness+=amount*clamp(arm.y,.48,.99);
  }
`;

export const groundColor = /* glsl */ `
  vec2 groundUV=vec2(vMapUv.x,1.-vMapUv.y)*groundChartSize;
  vec2 groundX=dFdx(groundUV), groundY=dFdy(groundUV);
  float groundFootprint=max(length(groundX),length(groundY));
  float groundCoverage=vGroundMask.x*detailBlend*smoothstep(.015,.11,reliefPoint.y);
  float paintWeight=groundCoverage*groundPatternWeight*(1.-smoothstep(.47,1.2,groundFootprint));
  float groundRoughness=.95;
  vec3 groundBump=vec3(0.);
  vec3 rockPoint=vec3(groundUV.x,reliefPoint.y*groundUnitScale,groundUV.y);
  vec3 rockX=dFdx(rockPoint), rockY=dFdy(rockPoint);
  float rockFootprint=max(length(rockX),length(rockY));

  if (paintWeight > .001) {
    vec4 field=groundTransform.x>0. ? texture2D(groundControls,groundUV*groundTransform.xy+groundTransform.zw)
      : vec4(0.,0.,0.,vGroundMask.w);
    float wet=field.a;
    mat2 washBasis=mat2(.19,-.09,.07,.29);
    vec3 wash=groundMottle(washBasis*groundUV);
    vec2 washSlope=wash.yz*washBasis;
    vec2 washD=vec2(dot(washSlope,groundX),dot(washSlope,groundY));
    mat2 strokes=mat2(.74,-.81,.31,2.12);
    vec3 brush=groundMottle(strokes*groundUV+wash.x*1.32);
    float brushWeight=1.-smoothstep(.12,.38,groundFootprint);
    // Snow buries the combed marks of grass. Reusing their full contrast
    // on a broad white slope creates rows across the ice.
    float tooth=(brush.x-.5)*brushWeight*(1.-.82*field.g);
    float patchTone=wash.x-.5+.52*tooth;
    // Break up the lip of snow banks and patches of scree. Re-normalize
    // after interpolation so a saturated cliff never adds light to snow.
    vec3 cover=clamp(field.rgb+(field.rgb*(1.-field.rgb))*patchTone*1.61,0.,1.);
    float rock=clamp(vGroundMask.y*(1.+patchTone*.89),0.,1.);
    float soil=clamp(vGroundMask.z*(1.-patchTone*.91),0.,1.);
    float used=dot(cover,vec3(1.))+rock+soil;
    float norm=max(1.,used);
    cover/=norm; rock/=norm; soil/=norm;
    float grass=max(0.,1.-used);
    float organic=grass+soil+cover.z;
    float earthWeight=(soil+.93*cover.z)/max(.001,organic);
    // A swale is green at its foot and dries towards its lip. Keep the
    // long, curving boundary broken with the smaller clumps of grass.
    mat2 lay=mat2(.063,.14,-.086,.092);
    float swale=groundMottle(lay*groundUV+vec2(.31,-.16)*wash.x).x;
    float seedHead=smoothstep(.51,.81,swale+.26*patchTone+.27*tooth-.24*wet);
    vec3 fresh=mix(vec3(.132,.27,.055),vec3(.037,.164,.041),wet);
    vec3 meadow=mix(fresh,vec3(.298,.314,.068),seedHead*.89);
    meadow*=1.+patchTone*vec3(.69,.51,.29);
    vec3 loam=mix(vec3(.298,.138,.049),vec3(.111,.061,.023),wet);
    vec3 litter=mix(vec3(.038,.072,.017),vec3(.139,.083,.029),wash.x);
    vec3 stratum=mix(vec3(.107,.111,.103),vec3(.355,.265,.172),wash.x);
    vec3 drift=mix(vec3(.57,.321,.108),vec3(.81,.587,.286),wash.x);
    vec3 frost=mix(vec3(.51,.653,.788),vec3(.836,.89,.93),smoothstep(.07,.93,wash.x+.38*tooth));
    vec3 pigment=grass*meadow+soil*loam+cover.z*litter+rock*stratum+cover.x*drift+cover.y*frost;
    float strokesWeight=.22+.5*organic+.27*rock;
    pigment*=1.+tooth*strokesWeight;
    // Keep local palette differences in the sunlit grass and the roads.
    vec3 washColor=mix(diffuseColor.rgb,pigment,.53+.17*rock+.23*cover.y+.18*soil);
    #ifdef TINTED_ROCK
      // Keep the mapped mineral colour under the same cliff projections,
      // fractures and lighting as the ordinary stone around it.
      washColor=mix(washColor,diffuseColor.rgb*1.07+vec3(.011,.009,.008),vBedrock);
    #endif
    washColor*=1.+patchTone*.15+tooth*(.19-.11*cover.y);
    float nearDetail=1.-smoothstep(.048,.167,groundFootprint);
    if(nearDetail>.001) {
      // Wind-combed blades, sand grains and scree. Keep the brush anchored
      // to the chart and taper it out before it becomes subpixel.
      mat2 bristle=mat2(6.2,1.98,-3.24,2.7);
      vec3 flecks=groundMottle(bristle*groundUV+vec2(1.4,1.82)*brush.x+wash.x*2.4);
      float grit=(flecks.x-.5)*nearDetail;
      washColor*=1.+grit*(.63*grass+.45*(soil+cover.z)+.28*cover.x+.19*rock+.13*cover.y);
      // Pair a short dark stroke with its sunward rim. This remains
      // legible after the normal and colour scans have each mipmapped.
      float tuft=(flecks.y*.42+flecks.z*.71)*nearDetail*organic;
      washColor*=1.+tuft*vec3(.26,.22,.10);
      washColor+=vec3(.102,.079,.018)*grass*max(0.,tuft)*smoothstep(.29,.68,brush.x);
      groundBump.xz+=(flecks.yz*bristle)*(nearDetail*(.033*grass+.016*(cover.z+cover.x+soil)+.004*cover.y));
    }
    float marksFootprint=groundFootprint*1.95;
    float marksWeight=1.-smoothstep(.08,.33,marksFootprint);
    if (marksWeight*organic>.001) {
      vec2 marksUV=mat2(.91,.41,-.41,.91)*groundUV*1.95;
      washColor*=1.+1.41*organic*marksWeight*groundMarks(marksUV,marksFootprint,earthWeight,rock);
    }
    float scanWeight=groundScanWeight*(1.-smoothstep(.095,.34,groundFootprint));
    float stoneWeight=rock*rockReady*(1.-smoothstep(.085,.32,rockFootprint));
    groundRoughness=.94-.24*wet-.11*cover.y+.04*cover.x;
    // The crest of a sand drift has a short lee slope. Disturb its line
    // with the broader wind field and interrupt it at patches of gravel.
    if(cover.x>.025) {
      vec2 wind=vec2(.34,.94);
      float crossing=dot(groundUV,wind);
      float driftPhase=crossing*3.4+5.2*wash.x+1.9*tooth;
      float driftLip=smoothstep(.35,.97,sin(driftPhase));
      float driftFace=cos(driftPhase)*(.24+.76*driftLip);
      float driftStrength=cover.x*smoothstep(.18,.74,brush.x);
      float ripple=crossing*17.+17.*wash.x+5.*tooth;
      float grainStrength=driftStrength*(1.-smoothstep(.04,.13,groundFootprint));
      washColor*=1.+driftStrength*(.24*driftFace+.07*driftLip-.018)+grainStrength*.046*sin(ripple);
      groundBump.xz+=wind
        *(.21*driftStrength*driftFace+.09*grainStrength*cos(ripple));
    }
    // Cool sastrugi collect against the lee of exposed rock. Avoid a
    // periodic ripple and keep the snow bright enough to read in shade.
    if(cover.y>.025) {
      mat2 iceBasis=mat2(1.23,3.31,-.46,4.3);
      vec3 crust=groundMottle(iceBasis*groundUV+vec2(wash.x,brush.x)*1.85);
      float iceCover=cover.y*(1.-smoothstep(.054,.19,rockFootprint));
      float lip=smoothstep(.54,.91,crust.x);
      washColor*=1.+iceCover*(lip-.28)*vec3(.17,.135,.095);
      groundBump.xz+=(crust.yz*iceBasis)*(.023*iceCover);
    }
    if(scanWeight*organic>.001) {
      mat2 meadowBasis=mat2(.92,.39,-.39,.92)/7.9;
      mat2 earthBasis=mat2(.78,-.63,.63,.78)/5.4;
      vec2 warp=vec2(.14,-.12);
      vec2 meadowUV=meadowBasis*groundUV+warp*(wash.x-.5);
      vec2 earthUV=earthBasis*groundUV-warp*(wash.x-.5);
      vec2 meadowX=meadowBasis*groundX+warp*washD.x, meadowY=meadowBasis*groundY+warp*washD.y;
      vec2 earthX=earthBasis*groundX-warp*washD.x, earthY=earthBasis*groundY-warp*washD.y;
      vec3 leaves=textureGrad(groundMeadowColor,meadowUV,meadowX,meadowY).rgb;
      vec3 earth=textureGrad(groundEarthColor,earthUV,earthX,earthY).rgb;
      vec3 scan=mix(leaves-vec3(.171,.121,.027),earth-vec3(.151,.106,.062),earthWeight);
      vec3 scanTone=clamp(scan*5.9,-.59,1.14);
      // Preserve the cool greens of the chart while lifting the fine
      // dry stems and the gravel collected in the shadow of each tuft.
      float fiber=dot(scanTone,vec3(.45,.48,.07));
      washColor*=1.+scanWeight*organic*mix(scanTone,vec3(fiber),.74);
      vec2 leavesN=textureGrad(groundMeadowNormal,meadowUV,meadowX,meadowY).xy*2.-1.;
      vec2 earthN=textureGrad(groundEarthNormal,earthUV,earthX,earthY).xy*2.-1.;
      groundBump.xz+=mix((leavesN*meadowBasis+dot(leavesN,warp)*washSlope)*7.9,
        (earthN*earthBasis-dot(earthN,warp)*washSlope)*5.4,earthWeight)*scanWeight*organic;
    }
    if(stoneWeight>.001){
      // The geometric cross product is constant per triangle. Orient the
      // blend with the interpolated, morph-aware world normal so a crest
      // never changes texture projection at a tessellation edge.
      vec3 axes=abs(inverseTransformDirection(vNormal,viewMatrix));
      axes*=axes;
      axes/=max(1e-14,axes.x+axes.y+axes.z);
      vec3 stoneColor=vec3(0.);
      vec3 stoneBump=vec3(0.);
      float rough=0.;
      // A continuous fold through all three projections. Its derivative
      // also enters the normal and the mip footprint on each face.
      vec3 bend=vec3(.79,.61,-.22);
      vec3 p=rockPoint/3.3+bend*wash.x;
      vec3 dx=rockX/3.3+bend*washD.x,dy=rockY/3.3+bend*washD.y;
      stoneFace(p.zy,dx.zy,dy.zy,axes.x,stoneColor,stoneBump.zy,rough);
      stoneFace(p.xz,dx.xz,dy.xz,axes.y,stoneColor,stoneBump.xz,rough);
      stoneFace(p.xy,dx.xy,dy.xy,axes.z,stoneColor,stoneBump.xy,rough);
      washColor*=mix(vec3(1.),stoneColor,stoneWeight);
      groundBump+=stoneBump*stoneWeight;
      groundBump.xz+=3.3*dot(stoneBump,bend)*washSlope*stoneWeight;
      groundRoughness=mix(groundRoughness,rough,stoneWeight);
    }
    // Fracture the large faces with intersecting, uneven planes. Use the
    // height of the same bed as the scans, including on sheer slopes.
    float exposed=rock+.45*cover.y*smoothstep(.05,.46,rock);
    float cutWeight=exposed*(1.-smoothstep(.097,.34,rockFootprint));
    if(cutWeight>.01){
      vec3 planeU=vec3(.76,.21,.52), planeV=vec3(-.21,1.32,.63);
      vec2 foldUV=vec2(dot(rockPoint,planeU),dot(rockPoint,planeV))+.58*wash.x;
      vec3 rib=groundMottle(foldUV);
      vec3 split=groundMottle(foldUV*2.9+rib.x*1.67);
      float fault=rib.x-.5+.26*(split.x-.5);
      float gully=1.-smoothstep(.0,.13+rockFootprint,abs(fault));
      float facet=smoothstep(-.04,.04,fault);
      washColor*=1.+cutWeight*(.30*facet-.058-.39*gully+.49*(split.x-.5));
      vec2 bevel=(rib.yz+.46*split.yz)*(2.*facet-1.);
      vec3 cut=planeU*bevel.x+planeV*bevel.y;
      cut.xz+=.58*(bevel.x+bevel.y)*washSlope;
      groundBump+=cut*(.49*cutWeight);
      // Subdivide the face itself. A top-down projection smears into long
      // vertical pixels when the camera approaches an escarpment.
      vec3 bedU=vec3(1.83,-.46,.86),bedV=vec3(.43,3.26,-.66);
      vec2 bedding=vec2(dot(rockPoint,bedU),dot(rockPoint,bedV));
      vec3 strata=groundMottle(bedding+vec2(rib.x,split.x)*.94);
      vec3 chips=groundMottle(bedding*2.84+strata.x);
      float ledge=strata.x+.32*(chips.x-.5);
      float cleft=1.-smoothstep(.012,.142+rockFootprint,abs(ledge-.38));
      float ledgeWeight=cutWeight*(1.-smoothstep(.029,.153,rockFootprint));
      washColor*=1.+ledgeWeight*(.35*smoothstep(.37,.50,ledge)-.36*cleft-.12+.47*(chips.x-.5));
      vec3 grit=strata.y*bedU+strata.z*bedV;
      float fine=1.-smoothstep(.012,.058,rockFootprint);
      if(fine>.001) {
        // Split the bedding into chips on near walls. Both scales stay
        // fixed to the rock, including where a slope is almost vertical.
        mat2 turn=mat2(.8,.6,-.6,.8);
        vec2 q=turn*bedding*5.1+.91*chips.x;
        vec3 seam=groundMottle(q);
        float joint=1.-smoothstep(.01,.12+rockFootprint,abs(seam.x-.46));
        float dust=groundMottle(turn*q*2.37+seam.x).x-.5;
        float resolved=1.-smoothstep(.006,.025,rockFootprint);
        washColor*=1.+fine*ledgeWeight*(.38*(seam.x-.5)+.047-.23*joint+.47*dust*resolved);
        vec2 d=seam.yz*turn;
        grit+=(d.x*bedU+d.y*bedV)*(.74*fine);
      }
      groundBump+=grit*.13*ledgeWeight;
    }
    // Keep reflected sky light in the hollows and fade to the chart at the apron.
    washColor*=1.-vCavity*vec3(.51,.43,.32);
    diffuseColor.rgb=mix(diffuseColor.rgb,washColor,paintWeight);
    groundRoughness=mix(groundRoughness,.96,smoothstep(.035,.23,rockFootprint));
  }
`;

export const groundNormal = /* glsl */ `
  // Project onto the smooth tangent plane. Reconstructing it from the
  // triangle's screen derivatives caused abrupt light changes on cliffs.
  if (dot(groundBump,groundBump)>1e-14) {
    vec3 gradient=mat3(viewMatrix)*groundBump;
    vec3 slope=gradient-normal*dot(normal,gradient);
    normal=normalize(normal+slope*(.69*paintWeight));
  }
`;
