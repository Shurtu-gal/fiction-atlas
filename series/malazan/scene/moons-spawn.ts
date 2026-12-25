import * as THREE from 'three';
import type { Point } from '../../../engine/series/atlas-types.ts';
import type { SceneLandmark } from '../../../engine/series/scene.ts';

const tau = 2 * Math.PI;
// A local landmark, small enough for the ground plan and its approaches
// to remain usable in the same frame when the camera pitches down.
const scale = .315;

function basalt() {
  const vertices: number[] = [], colors: number[] = [];
  const palette = ['#242d39','#343945','#424652','#303542','#526073','#2a303c','#3e4655'].map(c=>new THREE.Color(c));
  const sectors = 43;
  const ledges = [
    [3.25,2.35,.11,0,0], [3.48,2.48,-.33,.01,0], [2.89,2.19,-.96,-.07,.09],
    [2.29,1.73,-1.74,-.18,.25], [1.14,.85,-2.52,-.42,.22], [.42,.35,-2.96,-.59,.11],
  ] as const;
  const rings = ledges.map(([radius,depth,y,x,z],ring)=>Array.from({length:sectors},(_,i)=>{
    const angle = tau * i / sectors + .035 * Math.sin(i * 2.7 + ring * .9);
    const serration = 1 + .11 * Math.sin(i * 2.17) + .065 * Math.cos(i * 4.31 + ring * .67);
    const fracture = (.18 + ring * .035) * Math.cos(i * 1.52 + ring * .44);
    return new THREE.Vector3(x + radius * Math.cos(angle) * serration,y + fracture,z + depth * Math.sin(angle) * serration);
  }));
  function face(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,index:number) {
    const {r,g,b:blue} = palette[index % palette.length];
    vertices.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    colors.push(r,g,blue,r,g,blue,r,g,blue);
  }
  const summit = new THREE.Vector3(-.28,.28,-.14);
  const tip = new THREE.Vector3(-.55,-3.28,.16);
  for(let i=0;i<sectors;i++){
    const next=(i+1)%sectors;
    face(summit,rings[0][next],rings[0][i],i+3);
    for(let r=1;r<rings.length;r++){
      const upper=rings[r-1],lower=rings[r];
      face(upper[i],upper[next],lower[i],i * 3 + r);
      face(upper[next],lower[next],lower[i],i * 3 + r + 1);
    }
    face(rings.at(-1)![i],rings.at(-1)![next],tip,i+1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.98});
  const mesh = new THREE.Mesh(geometry,material);
  mesh.name = 'fractured basalt';
  mesh.receiveShadow = true;
  return mesh;
}

type Piece = [x:number,y:number,z:number,w:number,h:number,d:number,angle:number,color:string];

function buildPieces(name:string,pieces:Piece[],geometry:THREE.BufferGeometry,material:THREE.Material) {
  const mesh = new THREE.InstancedMesh(geometry,material,pieces.length);
  const transform = new THREE.Object3D(), paint = new THREE.Color();
  pieces.forEach(([x,y,z,w,h,d,angle,color],i)=>{
    transform.position.set(x,y,z);
    transform.rotation.y = angle;
    transform.scale.set(w,h,d);
    transform.updateMatrix();
    mesh.setMatrixAt(i,transform.matrix);
    mesh.setColorAt(i,paint.set(color));
  });
  mesh.name = name;
  mesh.computeBoundingSphere();
  return mesh;
}

function citadel() {
  const stone = '#cbc6ac', coping = '#e5d7b8', granite = '#797575', slate = '#394755', lantern = '#ffd59c';
  const walls:Piece[]=[], towers:Piece[]=[], roofs:Piece[]=[], windows:Piece[]=[];
  const outline: readonly Point[] = [[-2.35,.12],[-1.75,-1.3],[-.42,-1.56],[1.33,-1.09],[2.32,-.49],
    [2.12,.61],[1.12,1.39],[-.39,1.52],[-1.74,1.06]];
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i], [endX,endZ]=outline[(i+1)%outline.length];
    const dx=endX-x,dz=endZ-z, span=Math.hypot(dx,dz), angle=-Math.atan2(dz,dx);
    const top=.68+(i%3)*.07;
    walls.push([x+dx*.5,top/2,z+dz*.5,span+.05,top,.22,angle,granite],
      [x+dx*.5,top,z+dz*.5,span+.06,.11,.27,angle,coping]);
    const count=Math.ceil(span/.24);
    for(let j=0;j<count;j++){
      const t=(j+.5)/count;
      walls.push([x+dx*t,top+.105,z+dz*t,.124,.13,.22,angle,stone]);
    }
    const shaft=.73 + ((i * 5) % 7)*.095, radius=i===5?.29:.21;
    towers.push([x,shaft*.5+.16,z,radius*2,shaft,radius*2,0,stone],
      [x,shaft+.16,z,radius*2.33,.13,radius*2.33,0,coping]);
    if(i%3!==0)roofs.push([x,shaft+.37,z,radius*2.45,.39,radius*2.45,.22,slate]);
    windows.push([x,shaft*.7+.18,z+radius*.93,.063,.18,.055,0,lantern]);
  }
  // Two staggered terraces lead to an offset keep and a cluster of high spires.
  towers.push([-.33,.32,-.11,3.39,.45,2.39,.23,granite],
    [-.47,.62,-.22,2.76,.29,1.95,.17,stone],
    [-.50,.82,-.27,2.06,.19,1.58,.17,coping]);
  walls.push([-.53,1.2,-.28,1.18,.81,.79,.11,stone],
    [-.53,1.62,-.28,1.32,.14,.89,.11,coping],
    [-.59,1.72,-.23,1.04,.18,.66,.11,granite],
    [.37,1.1,-.29,.59,.64,.58,-.14,stone],[-1.32,1.02,-.18,.54,.51,.68,.17,stone]);
  const spires = [[-.68,-.31,2.6,.22],[-1.23,-.50,2.11,.18],[.08,-.47,2.14,.18],
    [.45,.12,1.76,.17],[-.97,.24,1.94,.14],[-.16,.24,2.03,.16]];
  for(const [x,z,top,radius] of spires){
    const bottom=1.04;
    towers.push([x,(bottom+top)/2,z,radius*2,top-bottom,radius*2,0,stone],
      [x,top,z,radius*2.4,.10,radius*2.4,0,coping]);
    roofs.push([x,top+.27,z,radius*2.55,.55,radius*2.55,0,slate]);
    windows.push([x,top-.26,z+radius*.94,.064,.19,.045,0,lantern],
      [x-radius*.94,top-.23,z,.047,.16,.054,0,lantern]);
  }
  // Lower galleries hug the cliff. Pair deep slots with stepped stone ribs
  // to give the inhabited crown a legible underside at oblique angles.
  for(let i=0;i<41;i++){
    const angle=i*tau/41;
    const x=3.05*Math.sin(angle), z=2.26*Math.cos(angle);
    const depth=.45+.36*Math.sin(7*angle)**2+(i%4===0?.6:0);
    walls.push([x,.17-depth/2,z,.16,depth,.22,angle,granite],
      [x,.18,z,.21,.075,.25,angle,coping]);
    if(i%3)windows.push([x*1.045,-.12,z*1.065,.062,.23,.047,angle,lantern]);
    if(i%4===0)towers.push([x*.95,.27,z*.95,.33,.52,.33,angle,stone]);
  }
  // Warm slits in the rock articulate the inhabited shoulder at oblique angles.
  for(const [x,y,z,w,h,d,angle] of [
    [1.30,-.22,2.02,.12,.34,.045,-.26],[.89,-.27,2.25,.09,.32,.048,-.14],
    [.13,-.39,2.30,.085,.43,.04,0],[-.43,-.25,2.24,.12,.36,.05,.1],
    [-1.12,-.16,2.00,.1,.28,.045,.29],[-2.93,-.37,.29,.07,.28,.12,.18],
  ]) windows.push([x,y,z,w,h,d,angle,lantern]);
  const stoneMaterial = new THREE.MeshStandardMaterial({roughness:.78,metalness:.08});
  const rockLit = new THREE.MeshBasicMaterial();
  const group = new THREE.Group();
  group.name = 'silver citadel';
  group.add(buildPieces('walls and battlements',walls,new THREE.BoxGeometry(),stoneMaterial),
    buildPieces('towers and terraces',towers,new THREE.CylinderGeometry(.5,.5,1,10),stoneMaterial),
    buildPieces('slate roofs',roofs,new THREE.ConeGeometry(.5,1,8),stoneMaterial),
    buildPieces('lantern slits',windows,new THREE.BoxGeometry(),rockLit));
  return group;
}

function shadow() {
  const geometry = new THREE.PlaneGeometry(9.8,7.5,10,8).rotateX(-Math.PI/2).translate(1,0,.62).scale(scale,1,scale);
  const material = new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:`
      varying vec2 ellipse;
      void main() {
        ellipse = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader:`
      varying vec2 ellipse;
      void main() {
        float shade = 1.0 - smoothstep(0.15, 1.0, length(ellipse));
        gl_FragColor = vec4(0.016, 0.023, 0.041, shade * 0.49);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry,material);
  mesh.name = 'soft ground shadow';
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  return mesh;
}

export function buildMoonsSpawn(): SceneLandmark {
  const object = new THREE.Group(), mountain = new THREE.Group(), shade = shadow();
  object.name = 'mobile landmark';
  mountain.name = 'airborne fortress';
  mountain.add(basalt(),citadel());
  mountain.scale.setScalar(scale);
  mountain.rotation.y = -.22;
  object.add(mountain,shade);
  const surface = shade.geometry.getAttribute('position');
  return {
    object,
    placeAbove(ground) {
      let crest = ground(0,0);
      for(let i=0;i<surface.count;i++){
        const x=surface.getX(i), z=surface.getZ(i), grade=ground(x,z);
        surface.setY(i,grade+.045);
        if(x*x+z*z<8*scale*scale)crest=Math.max(crest,grade);
      }
      surface.needsUpdate = true;
      mountain.position.y = crest+6.4*scale;
    },
  };
}
