import type * as THREE from 'three';

// Instance-space deposition is stable through rotation and the change from
// base pigment to scanned slate. A steeper pitch exposes more slate.
export function snowOnStructure(material: THREE.MeshStandardMaterial, roof: boolean) {
  const previous = material.onBeforeCompile,
    key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + (roof ? '/snow-roof' : '/snow-ledge');
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    const varying = 'varying vec3 snowPoint; varying float snowSlope;\n';
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      snowPoint=(instanceMatrix*vec4(position,1.)).xyz;
      snowSlope=inverseTransformDirection(transformedNormal,viewMatrix).y;
    `,
      );
    shader.fragmentShader =
      varying +
      `
      float flurryHash(vec2 k){
        vec3 q=fract(k.xyx*vec3(.1031,.0973,.1099));
        q+=dot(q,q.zxy+31.7);
        return fract((q.x+q.z)*q.y);
      }
      float flurry(vec2 p){
        vec2 a=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(flurryHash(a),flurryHash(a+vec2(1,0)),f.x),
          mix(flurryHash(a+vec2(0,1)),flurryHash(a+1.),f.x),f.y);
      }
    ` +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      vec2 roofPoint=snowPoint.xz+vec2(.16,.23)*snowPoint.y;
      float snowPixel=length(fwidth(roofPoint));
      float drift=flurry(roofPoint*.83);
      float torn=flurry(roofPoint*3.5+drift);
      float grit=(flurry(roofPoint*14.)-.5)*(1.-smoothstep(.03,.19,snowPixel));
      float lee=flurry(roofPoint*.17);
      float depth=.34*lee+.31*drift+.35*torn+.21*grit;
      float powder=smoothstep(.32,.76,snowSlope+depth*.54-${roof ? '.31' : '.57'});
      powder*=smoothstep(.38,.72,depth+.22*snowSlope);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.24,.32,.45),vec3(.85,.92,1.),depth),powder);
      roughnessFactor=mix(roughnessFactor,.95,powder);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec3 packedNormal=normal;
      #include <normal_fragment_maps>
      normal=normalize(mix(normal,packedNormal,powder*.83));
    `,
        );
  };
}
