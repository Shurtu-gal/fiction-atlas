// A repeating sheet of original brush impressions. The same texture can
// serve map, transition and close terrain without noise loops per pixel.
// R is dry brush, G is forest light, B is brushed waves, A is short grass.
export function cutBlock(size = 512) {
  const data = new Uint8ClampedArray(size * size * 4);
  let state = 17267;
  const roll = () => ((state = (Math.imul(1664525, state) + 1013904223) | 0) >>> 0) / 4294967296;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 127;
    data[i + 1] = 59;
    data[i + 2] = 112;
    data[i + 3] = roll() * 255;
  }
  const touch = (
    x: number,
    y: number,
    w: number,
    h: number,
    skew: number,
    ink: number,
    channel: number,
    load: number,
  ) => {
    const r = Math.ceil(w + h * Math.abs(skew));
    for (let j = Math.floor(y - h); j <= y + h; j++) {
      const v = (j - y) / h;
      for (let i = Math.floor(x - r); i <= x + r; i++) {
        const u = (i - x - skew * (j - y)) / w,
          d = 1 - u * u - v * v;
        if (d <= 0) continue;
        const k = 4 * (((j + size) % size) * size + ((i + size) % size)) + channel;
        data[k] += (ink - data[k]) * load * Math.min(1, d * 2.8);
      }
    }
  };
  for (const span of [32, 15, 6, 2]) {
    for (let i = 0; i < (2.7 * size * size) / (span * span); i++) {
      touch(
        roll() * size,
        roll() * size,
        span * (0.4 + roll()),
        span * 0.47,
        (roll() - 0.6) * 1.6,
        (roll() > 0.52 ? 236 : 20) + 15 * roll(),
        0,
        0.19 + roll() * 0.36,
      );
    }
  }
  for (let i = 0; i < (size * size) / 63; i++) {
    const x = roll() * size,
      y = roll() * size,
      r = 3.1 + roll() * 6.8;
    touch(x, y, r, 0.4 + roll() * 1.1, -2, 140 + roll() * 115, 2, 0.7);
    touch(x - 1, y + 1.8, r * 0.76, 0.84, -2, 52, 2, 0.42);
  }
  // Draw a tile of overlapping, irregular crowns in depth order. Their
  // shadows fall to the southeast. Stagger the stands to avoid orchard rows.
  const trees = Array.from({ length: Math.ceil((size * size) / 91) }, () => ({
    x: roll() * size,
    y: roll() * size,
    r: 4 + roll() * 5.9,
    evergreen: roll() < 0.38,
  })).sort((a, b) => a.y - b.y);
  for (const { x, y, r, evergreen } of trees) {
    const deep = 50 + roll() * 38,
      lit = 148 + roll() * 87;
    touch(x + r * 0.34, y + r * 0.61, r * 1.31, r * 1.12, 0.18, 3, 1, 0.97);
    if (evergreen) {
      for (let t = 0; t < 3; t++) {
        const w = r * (0.83 - t * 0.19),
          v = y - r * (0.12 + t * 0.56);
        touch(x, v, w, r * 0.8, 0, deep * 0.6, 1, 1);
        touch(x - 0.31 * w, v - r * 0.19, w * 0.52, r * 0.52, -0.23, lit * 0.87, 1, 0.92);
      }
      touch(x - 0.12 * r, y - 1.63 * r, 0.19 * r, 0.53 * r, -0.1, 230, 1, 0.88);
    } else {
      for (let l = 0; l < 5; l++) {
        const u = x + Math.cos(l * 2.4) * r * 0.48,
          v = y + Math.sin(l * 2.4) * r * 0.41;
        touch(u, v, 0.69 * r, 0.76 * r, 0.05, deep, 1, 0.96);
        touch(u - r * 0.2, v - r * 0.29, 0.45 * r, 0.37 * r, -0.4, lit, 1, 0.9);
      }
      touch(x - r * 0.41, y - r * 0.68, r * 0.27, r * 0.16, -0.4, 255, 1, 0.87);
    }
  }
  // Engrave small fans of stems into the last channel. Lay down the
  // shadow first, so mip filtering integrates each tuft into a soft wash.
  for (let i = 3; i < data.length; i += 4) data[i] = 119 + 0.063 * data[i];
  for (let i = 0; i < (size * size) / 59; i++) {
    const x = roll() * size,
      y = roll() * size,
      lean = 1.1 * roll() - 0.9;
    const h = 1.9 + roll() * 3;
    touch(x + 0.75, y + 0.75, h, 1.5, 0.16, 14, 3, 0.84);
    for (let j = -1; j <= 1; j++) {
      const span = h * (0.6 + 0.4 * roll()),
        skew = lean + j * 0.53;
      touch(
        x - skew * span * 0.68,
        y - span * 0.68,
        0.64 + roll() * 0.53,
        span,
        skew,
        j === 1 ? 174 : 216 + roll() * 39,
        3,
        0.94,
      );
    }
  }
  return new Uint8Array(data.buffer);
}

export const chartGrain = /* glsl */ `
  uniform sampler2D blockPrint;
  // Return both elevation and the analytic slope along the atlas light.
  // Differentiating the folds in screen space instead gives neighbouring
  // pairs of pixels identical normals and makes a moving crest sparkle.
  vec2 reliefWash(vec2 p,vec2 sun){
    vec2 tile=floor(p), f=fract(p), t=f*f*(3.-2.*f);
    float a=edgeRand(tile), b=edgeRand(tile+vec2(1.,0.));
    float c=edgeRand(tile+vec2(0.,1.)), d=edgeRand(tile+1.);
    vec2 slope=vec2(mix(b-a,d-c,t.y),mix(c-a,d-b,t.x))*6.*f*(1.-f);
    return vec2(mix(mix(a,b,t.x),mix(c,d,t.x),t.y)-.5,dot(sun,slope));
  }
  vec3 inkWash(vec3 colour,vec2 uv,float local,vec4 keys,sampler2D sheet){
    vec2 p=vec2(uv.x,1.-uv.y)*vec2(1000.,600.);
    float footprint=length(fwidth(p))*coastPixelRatio;
    float visible=1.-smoothstep(.6,1.,keys.b);
    // Use the source-space position of each stroke. Smaller brush marks
    // come forward on approach while the chart canopy yields to 3D trees.
    vec4 a=texture2D(blockPrint,p/83.);
    vec4 b=texture2D(blockPrint,mat2(.61,.79,-.79,.61)*p/36.);
    vec4 c=texture2D(blockPrint,p/10.);
    vec4 grove=texture2D(blockPrint,p/157.+(a.rr-.5)*.007);
    float tone=(a.r-.5)*.29+(b.r-.5)*.18+(c.r-.5)*.10;
    vec3 land=colour*(1.+tone*(.73-.41*local));
    float region=1.-smoothstep(.22,.95,footprint);
    float dry=smoothstep(.82,1.,keys.g)*(1.-local);
    // A broad sample of the actual relief print distinguishes mountains
    // from pasture. Restore the ridge contrast as individual texels open
    // out on screen, keeping the boost bounded on dark rock and snow.
    vec3 mean=textureLod(sheet,sheetUV(uv),3.).rgb;
    vec3 luma=vec3(.24,.67,.09);
    float value=dot(colour,luma);
    float contrast=clamp((value-dot(mean,luma))/(value+.10),-.47,.41);
    float stone=smoothstep(.045,.24,abs(contrast));
    float grass=smoothstep(-.008,.063,mean.g-.57*mean.r-.43*mean.b);
    float soil=smoothstep(.025,.17,mean.r-mean.g);
    float ridge=1.-grass*.91-soil*.55;
    float light=smoothstep(.22,.65,value);
    land*=1.+dry*(.49+.51*region)*contrast;
    land+=dry*(colour-vec3(value))*.103;
    land*=1.+dry*(grass*vec3(.014,.008,-.13)+soil*vec3(.039,.004,-.045));
    land+=vec3(.073,.054,.017)*dry*light*(.4+stone);
    // Swathes of dry grass follow subsoil moisture. At grazing seams
    // the turf breaks into small patches of shade, then individual marks.
    vec2 sun=vec2(.78,.62);
    mat2 roll=mat2(.054,-.041,.017,.108),clump=mat2(.33,.12,-.07,.47);
    vec2 bend=reliefWash(p*.078,sun*.078);
    vec2 swale=reliefWash(roll*p+.61*bend.x,roll*sun+.61*bend.y);
    vec2 scrub=reliefWash(clump*p+vec2(swale.x,bend.x)*1.6,clump*sun+vec2(swale.y,bend.y)*1.6);
    float pasture=swale.x+.48*scrub.x+.31*(b.r-.5)+.18*(c.r-.5);
    float blade=(a.a-.53)+.45*(b.a-.53);
    float heath=smoothstep(.04,.37,pasture+.17*blade);
    float bank=1.-smoothstep(-.4,-.06,pasture+blade*.14);
    float lip=1.-smoothstep(.02,.13,abs(pasture-.18));
    float meadow=(swale.y+.38*scrub.y)*(1.+.51*lip);
    vec3 turf=vec3(.54,.17,-.07)*heath-vec3(.27,.18,.11)*bank
      +vec3(.52,.42,.19)*blade+clamp(meadow*1.31,-.32,.32);
    // Irregular planes of pale rock and earth. Warping the bedding
    // before taking its slope keeps the lit lip on the uphill side.
    mat2 axis=mat2(.74,.62,-.66,.81);
    vec2 seam=reliefWash(axis*p*vec2(.28,.45)+vec2(.76*swale.x,.82*scrub.x),
      axis*sun*vec2(.28,.45)+vec2(.76*swale.y,.82*scrub.y));
    vec2 split=reliefWash((axis*p).yx*vec2(.62,.91)+vec2(.37*seam.x,swale.x),
      (axis*sun).yx*vec2(.62,.91)+vec2(.37*seam.y,swale.y));
    vec2 spur=seam+.25*split;
    float crag=.36*scrub.y-spur.y*clamp(spur.x*17.,-1.,1.)-.29*split.y*clamp(split.x*13.,-1.,1.);
    float rib=.54*(.18-abs(spur.x))+clamp(crag*.84,-.43,.52);
    float cut=1.-smoothstep(.13,.54,footprint);
    land*=1.+dry*region*(grass*turf+rib*(.71*ridge+.43*stone+.23*soil)*cut);
    // A few high lit lips separate exposed ridges from the darker
    // interlocking spurs. High snow and grass do not take up the ink.
    land+=vec3(.093,.064,.033)*dry*stone*cut*max(0.,crag)*(1.-light);
    #ifdef RELIEF_LIGHT
      land=resolveRidges(land,p,uv,footprint,local,keys,vec2(scrub.x,seam.x),split.x);
    #endif
    // Read a shadow on the field side of the canopy edge. Only stamp
    // individual crowns when a branch spans enough pixels to be legible.
    float stand=keys.a;
    float backing=texture2D(coastField,sheetUV(uv+vec2(-.002,.003))).a;
    float wash=smoothstep(.08,.83,stand+.28*(grove.r-.5)+.16*(b.r-.5));
    // The mesh crowns become visible once their roots have reached
    // the ground. Hold the printed canopy through the last part of tilt.
    float woods=wash*(1.-smoothstep(.94,1.,local));
    float detail=1.-smoothstep(.56,1.83,footprint);
    float crown=(grove.g-.34)*1.39+(b.g-.36)*.29+(a.g-.35)*.68;
    // Large stands vary with the drainage and light, at a much longer
    // wavelength than the marks defining individual tree crowns.
    float opening=weather(.024*p+1.9*weather(.036*p))+.42*weather(.061*p);
    float moss=(grove.r-.5)*.64+(b.r-.5)*.29;
    vec3 standColour=mix(vec3(.012,.052,.052),vec3(.135,.20,.047),smoothstep(-.29,.51,opening));
    vec3 foliage=mix(land*vec3(.42,.65,.59),standColour,.74);
    foliage*=1.+clamp(crown*detail+moss,-.78,1.27);
    foliage+=vec3(.104,.107,.025)*max(0.,crown+.42*moss)*detail;
    foliage*=1.-.25*smoothstep(.57,.98,stand);
    foliage+=vec3(.060,.066,.009)*max(0.,stand-backing);
    land=mix(land,foliage,woods);
    land*=1.-.57*max(0.,backing-stand)*(1.-local)*(1.-smoothstep(.04,.2,keys.b));
    vec3 sea=colour*(1.+(a.b-.5)*.53+(c.b-.5)*.23+tone*.49);
    return mix(colour,max(vec3(.001),mix(sea,land,keys.g)),visible);
  }
`;
