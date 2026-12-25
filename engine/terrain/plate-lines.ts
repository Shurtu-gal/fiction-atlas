import { iceField, iceColour, iceNormal } from '../../assets/shaders/rampart.ts';
import * as THREE from 'three';
import type { Point } from '../series/atlas-types.ts';
import type { Elevation } from '../series/scene.ts';
import { paperNoise } from './engraving.ts';

export interface PlateLine {
  kind: 'boundary' | 'rampart';
  points: Point[];
  source: string;
}

// Neutral marks on an opening plate. Dashes have a dark core and a pale
// margin so they read on shaded hills without looking like a journey.
export function strokePlate(ctx: CanvasRenderingContext2D, lines: PlateLine[]) {
  ctx.save();
  ctx.lineJoin = 'round';
  for (const { points, kind } of lines) {
    if (kind === 'rampart') continue;
    ctx.setLineDash([3.25, 2.2]);
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const p of points.slice(1)) ctx.lineTo(...p);
    ctx.strokeStyle = '#f8e3abbb';
    ctx.lineWidth = 1.65;
    ctx.stroke();
    ctx.strokeStyle = '#654327';
    ctx.lineWidth = 0.88;
    ctx.stroke();
  }
  ctx.restore();
}

// Only build a physical barrier where the close view intersects it.
// Once in view it must continue across the edge of the local mesh.
export function nearbyRamparts(
  strokes: PlateLine[],
  origin: Point,
  scale: number,
  width: number,
  depth: number,
) {
  const [left, top] = origin;
  return strokes.filter(
    (line) =>
      line.kind === 'rampart' &&
      line.points.some(([x, z], i, points) => {
        if (i === 0) return false;
        const [u, v] = points[i - 1];
        return (
          Math.max(x, u) >= left &&
          Math.min(x, u) <= left + width * scale &&
          Math.max(z, v) >= top &&
          Math.min(z, v) <= top + depth * scale
        );
      }),
  );
}

// A barrier can reach beyond the local terrain. Its shadow must fade
// with the same apron as the receiving surface at the edge of the sheet.
export function fadeRampartShadow(material: THREE.MeshStandardMaterial) {
  const key = material.customProgramCacheKey(),
    prior = material.onBeforeCompile;
  material.customProgramCacheKey = () => key + '/rampart-shadow';
  material.onBeforeCompile = (shader, renderer) => {
    prior.call(material, shader, renderer);
    const lights = THREE.ShaderChunk.lights_fragment_begin.replace(
      'directionalLightShadow.shadowIntensity,',
      'directionalLightShadow.shadowIntensity * smoothstep(0.,.72,paperCoverage),',
    );
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', lights);
  };
}

// A screen-filtered crest preserves the bend even when the entire
// width of the crown is less than a pixel on the overview.
export function iceInk(
  material: THREE.MeshStandardMaterial,
  lines: PlateLine[],
  active: { value: number },
  origin: Point = [0, 0],
  scale = 1,
) {
  const segments: THREE.Vector4[] = [];
  for (const line of lines)
    if (line.kind === 'rampart')
      line.points.slice(1).forEach((p, i) => {
        const [x, z] = line.points[i];
        segments.push(new THREE.Vector4(x, z, p[0] - x, p[1] - z));
      });
  if (!segments.length) return material;
  const bounds = new THREE.Box2();
  for (const p of segments) {
    bounds.expandByPoint(new THREE.Vector2(p.x, p.y));
    bounds.expandByPoint(new THREE.Vector2(p.x + p.z, p.y + p.w));
  }
  // Keep the regional winter wash continuous across adjoining terrain
  // patches, including patches that do not contain the ice itself.
  bounds.min.add(new THREE.Vector2(-68, -86));
  bounds.max.add(new THREE.Vector2(22, 21));
  if (
    (origin[0] !== 0 || origin[1] !== 0) &&
    (origin[0] > bounds.max.x ||
      origin[1] > bounds.max.y ||
      origin[0] + 120 * scale < bounds.min.x ||
      origin[1] + 90 * scale < bounds.min.y)
  )
    return material;
  const key = material.customProgramCacheKey(),
    prior = material.onBeforeCompile;
  material.customProgramCacheKey = () => key + '/ice-' + segments.length;
  material.onBeforeCompile = (s, r) => {
    prior.call(material, s, r);
    s.uniforms.icePath = { value: segments };
    s.uniforms.iceSheet = { value: new THREE.Vector3(...origin, scale) };
    s.uniforms.iceBuilt = active;
    s.uniforms.iceRegion = {
      value: new THREE.Vector4(bounds.min.x, bounds.min.y, bounds.max.x, bounds.max.y),
    };
    const flat = s.uniforms.cut ? '(cut.z>cut.x ? 1.-iceBuilt : 1.)' : '(1.-iceBuilt)';
    const varying = 'varying vec2 frostAt;\n';
    s.vertexShader =
      varying +
      'uniform vec3 iceSheet;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfrostAt=iceSheet.xy+position.xz*iceSheet.z;',
      );
    s.fragmentShader =
      varying +
      `
      uniform float iceBuilt;
      uniform vec4 iceRegion;
      uniform vec4 icePath[${segments.length}];
      vec2 nearestIce(vec2 at){
        vec2 closest=vec2(1000.);
        if(any(lessThan(at,iceRegion.xy)) || any(greaterThan(at,iceRegion.zw)))return closest;
        for(int i=0;i<${segments.length};i++){
          vec4 line=icePath[i];
          vec2 v=at-line.xy;
          vec2 off=v-line.zw*clamp(dot(v,line.zw)/max(.00001,dot(line.zw,line.zw)),0.,1.);
          if(dot(off,off)<dot(closest,closest)) closest=off;
        }
        return closest;
      }
    ` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      vec2 frostGap=nearestIce(frostAt);
      float iceDistance=length(frostGap);
      float icePixel=max(.001,length(fwidth(frostAt))*.67);
      // The same drifting snowfield covers the world sheet, the hillshade
      // apron and the close terrain. Leave the sea and the tree ink clear.
      if(iceDistance<92. && inks.g>.42){
        float dune=waterWash(frostAt*vec2(.72,1.1));
        float scour=waterWash(frostAt*vec2(3.2,5.7)+dune);
        float flake=(waterWash(frostAt*vec2(24.,49.)+scour)-.5)*(1.-smoothstep(.006,.044,icePixel));
        float drift=iceDistance+2.3*(dune-.5)+1.2*(scour-.5)+.66*flake;
        float north=1.-smoothstep(-3.,3.,frostGap.y);
        float approach=${s.uniforms.cut ? 'iceBuilt' : 'detailBlend'};
        float nearSnow=approach*(1.-smoothstep(.022,.094,icePixel));
        float forest=smoothstep(.045,.68,inks.a+.19*(dune-.5)+.11*(scour-.5));
        float apron=1.-smoothstep(.36+nearSnow*11.4,2.15+nearSnow*16.7,drift);
        float gift=1.-smoothstep(4.+nearSnow*9.,17.+nearSnow*3.,drift);
        float winter=max(gift,north*(1.-smoothstep(49.,81.,iceDistance)));
        winter*=smoothstep(.47,.90,inks.g)*smoothstep(0.,9.,frostAt.x-iceRegion.x)
          *smoothstep(0.,8.,iceRegion.z-frostAt.x);
        vec3 baseSnow=mix(vec3(.38,.49,.65),vec3(.85,.92,.99),.54*dune+.46*scour+.41*flake);
        float shade=dot(diffuseColor.rgb,vec3(.23,.67,.10));
        vec3 meadow=diffuseColor.rgb*vec3(.73,.97,1.13)+vec3(.035,.065,.067);
        float snow=max(apron,north*(.45+.26*smoothstep(6.,38.,drift)+.32*(dune-.5)));
        // The crags keep their deep occluded faces beneath a thin mantle.
        float light=mix(.16+1.01*smoothstep(.015,.47,shade),.81+.24*shade,apron);
        vec3 clearing=mix(meadow,baseSnow*light,snow);
        // Rime catches the upper brush strokes. Keep the valleys between
        // crowns dark and let real snow-covered boughs take over on tilt.
        float fleck=texture2D(blockPrint,frostAt*.061).g;
        float tuft=smoothstep(.52,.88,fleck+.17*(scour-.5));
        vec3 spruce=diffuseColor.rgb*vec3(.46,.72,.88)+vec3(.002,.014,.021);
        spruce=mix(spruce,baseSnow,(.027+.29*tuft)*(.6+.4*dune));
        float printed=1.-.90*approach;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(clearing,spruce,forest*printed),winter);
      }
      #include <color_fragment>
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float px=icePixel;
      vec2 gap=frostGap;
      float d=iceDistance;
      float rime=(sin(9.*frostAt.x+2.*sin(3.7*frostAt.x))*.5+.5*sin(22.*frostAt.x))*(1.-smoothstep(.06,.29,px));
      float width=max(.216+.023*rime,.84*px);
      float visible=${flat}*(1.-smoothstep(.55,1.5,px));
      float band=1.-smoothstep(width-.52*px,width+.52*px,d);
      float lip=smoothstep(-.28,.48,-gap.y/width);
      vec3 ice=mix(vec3(.085,.265,.42),vec3(.86,.965,1.),lip)+.05*rime;
      outgoingLight*=1.-visible*.49*(1.-smoothstep(width,width*2.6+px,length(gap-vec2(.025,.068))));
      outgoingLight=mix(outgoingLight,ice,visible*band);
      #include <opaque_fragment>
    `,
        );
  };
  return material;
}

// The centre of the walk is sampled between actual sections, including
// their small changes of grade. Never interpolate across a gap at water.
type Station = { x: number; y: number; z: number; start: boolean };
function crestSampler(stations: Station[]) {
  return (x: number) => {
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1],
        b = stations[i];
      if (b.start || x < Math.min(a.x, b.x) || x > Math.max(a.x, b.x) || a.x === b.x) continue;
      const t = (x - a.x) / (b.x - a.x);
      return { y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
    }
  };
}

// Shared vertices along the parapet prevent cracks at changes of bearing.
// Keep the crown narrow and let the foot spread into wind-scoured ice.
export function rampart(lines: PlateLine[], origin: Point, scale: number, dry: Elevation, height: Elevation) {
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const stations: Station[] = [];
  const profile = [
    [0.64, 0],
    [0.52, 0.023],
    [0.46, 0.047],
    [0.385, 0.083],
    [0.35, 0.13],
    [0.329, 0.184],
    [0.316, 0.24],
    [0.309, 0.3],
    [0.296, 0.36],
    [0.298, 0.43],
    [0.286, 0.5],
    [0.282, 0.56],
    [0.28, 0.63],
    [0.267, 0.7],
    [0.273, 0.76],
    [0.269, 0.82],
    [0.265, 0.87],
    [0.266, 0.91],
    [0.251, 0.953],
    [0.243, 0.973],
    [0.216, 0.99],
    [0.154, 1],
  ];
  for (const line of lines) {
    if (line.kind !== 'rampart') continue;
    const path: Point[] = [];
    for (let i = 1; i < line.points.length; i++) {
      const [x, z] = line.points[i - 1],
        [u, v] = line.points[i];
      const n = Math.ceil(Math.hypot(u - x, v - z) / 0.028);
      for (let j = path.length ? 1 : 0; j <= n; j++)
        path.push([x + ((u - x) * j) / n, z + ((v - z) * j) / n]);
    }
    let last = -1;
    function cap(start: number, west: boolean) {
      if (start < 0) return;
      for (let j = 0; j < profile.length - 1; j++) {
        const a = start + j,
          b = start + 2 * profile.length - 1 - j;
        if (west) indices.push(a, b, a + 1, b, b - 1, a + 1);
        else indices.push(a, a + 1, b, b, a + 1, b - 1);
      }
    }
    path.forEach(([t, v], i) => {
      const x = (t - origin[0]) / scale,
        z = (v - origin[1]) / scale;
      const bank = dry(x, z);
      if (bank < 0.12 / scale) {
        cap(last, false);
        last = -1;
        return;
      }
      const a = path[Math.max(0, i - 5)],
        b = path[Math.min(path.length - 1, i + 5)];
      const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const base = height(x, z),
        start = pos.length / 3;
      const drift = paperNoise(t * 2, 7);
      const crown = base + (5.15 + 0.095 * drift + 0.044 * paperNoise(t * 6, 31)) / scale;
      stations.push({ x, y: crown, z, start: last < 0 });
      for (const sign of [-1, 1])
        for (let j = 0; j < profile.length; j++) {
          const [radius, h] = profile[sign < 0 ? j : profile.length - j - 1];
          // Wide buttresses split into narrower spurs. The inner walk stays
          // level, with chipped edges projecting on either side of its lip.
          const u0 = t + 0.083 * paperNoise(t * 3, sign + 3 * h);
          const fissure = paperNoise(5 * u0, 2.6 * h + sign);
          const rib =
            0.42 * Math.abs(2 * fissure) +
            fissure +
            0.56 * paperNoise(13 * u0, 9 * h + sign) +
            0.18 * paperNoise(23 * t, 13 * h);
          const wear = 0.86 - THREE.MathUtils.smoothstep(h, 0.945, 1) * 0.7;
          const flare = (1 - h) ** 6 * (0.4 * drift + 0.3 * paperNoise(t * 3, 37));
          const r = sign * Math.min(bank * 0.95, (radius * (1 + flare + rib * wear * 0.54)) / scale);
          const u = x - Math.sin(angle) * r,
            w = z + Math.cos(angle) * r;
          const y =
            h === 0
              ? height(u, w) - 0.12 / scale
              : base + (crown - base) * h + (0.22 * rib * Math.sin(Math.PI * h)) / scale;
          const k = pos.length / 3;
          pos.push(u, y, w);
          uv.push(t, h);
          if (last >= 0 && k > start) {
            const prev = last + k - start;
            indices.push(prev - 1, k, k - 1, prev - 1, prev, k);
          }
        }
      if (last < 0) cap(start, true);
      last = start;
    });
    cap(last, false);
  }
  if (!pos.length) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const ice = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.63, emissive: 0x091932 });
  ice.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 iceUV;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\niceUV=uv;');
    s.fragmentShader =
      iceField +
      s.fragmentShader
        .replace('#include <color_fragment>', iceColour)
        .replace('#include <normal_fragment_maps>', iceNormal);
  };
  const barrier = new THREE.Mesh(geo, ice);
  barrier.name = 'Printed barrier';
  barrier.castShadow = barrier.receiveShadow = true;
  return Object.assign(barrier, { crest: crestSampler(stations) });
}
