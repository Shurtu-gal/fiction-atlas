import * as THREE from 'three';
import { vault } from '../../../assets/architecture/structure.ts';
import type { Point } from '../../../engine/series/atlas-types.ts';
import type { SceneLandmark } from '../../../engine/series/scene.ts';

// Small enough for the observed ground plan and approaches to remain visible.
const scale = .315;
// Lift the retaining courses to expose the crag, preserving keel clearance.
const shoulderRise = .45;

// The overhanging galleries and the top of the crag share this plan. The
// layout, including the axis of light, interprets the supplied painting.
// +Z is the front. The eastern spur is longer, the west shoulder higher.
const shoulder: Point[] = [
  [-.45,2.23],[.45,2.23],[1.45,1.98],[2.26,1.59],[2.79,.98],[3.46,.24],
  [3.38,-.35],[2.38,-1.35],[1.64,-1.88],[.37,-1.97],[-.94,-2.18],
  [-2.1,-1.55],[-2.64,-.91],[-3.31,-.34],[-3.42,.32],[-2.61,1.28],[-1.49,1.96],
];

// Upper terraces rake back from the front gate to a high inner court.
function plan(size:number, setback:number): Point[] {
  return shoulder.map(([x,z])=>[size*x,size*z-setback]);
}

function basalt() {
  const vertices:number[]=[], colors:number[]=[];
  function face(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,colour:THREE.Color){
    for(const p of [a,b,c]){
      vertices.push(p.x,p.y,p.z);
      const depth=.68+.32*THREE.MathUtils.smoothstep(p.y,-2.7,-.2);
      colors.push(colour.r*depth,colour.g*depth,colour.b*depth);
    }
  }
  // Jointed rock. A fracture persists down successive ledges before it
  // breaks off. Keep the close vertical fluting distinct from the wider
  // fracture planes, especially in the lee of the galleries.
  const rim:Point[]=[];
  shoulder.forEach(([x,z],i)=>{
    const [u,v]=shoulder[(i+1)%shoulder.length];
    const columns=Math.ceil(Math.hypot(u-x,v-z)/.21);
    for(let j=0;j<columns;j++)rim.push([x+(u-x)*j/columns,z+(v-z)*j/columns]);
  });
  const strata=[
    [.95,.06+shoulderRise,0,0,0], [.985,-.32+shoulderRise,.025,.04,0], [.95,-.58+shoulderRise,.05,.065,-.015],
    [1.014,-1.06,.056,.128,-.03], [.961,-1.51,.062,.17,-.06],
    [.884,-1.84,.077,.14,-.14], [.691,-2.38,.067,.13,-.21],
    [.36,-2.67,.05,.11,-.29], [.21,-2.88,.032,.075,-.36],
  ];
  const layers=strata.map(([radius,y,rough,split,shift],k)=>rim.map(([x,z],i)=>{
    const fault=.46*Math.sin(2.33*i)+.43*Math.cos(.67*i)+.39*Math.cos(i*1.26+k*.54);
    const offset=Math.atan2(z,x);
    const ledge=Math.sin(offset*5.0+.38*k)+.45*Math.cos(7.*offset-.67*k);
    const r=radius+rough*(1.34*fault+.94*ledge);
    const breakage=split*(.91*Math.sin(1.53*i+k*.45)+.86*Math.cos(i*.43-k*.9)+.8*ledge);
    return new THREE.Vector3(x*r+shift,y+breakage,z*r-shift*.3);
  }));
  const summit=new THREE.Vector3(0,.06+shoulderRise,0),toe=new THREE.Vector3(-.44,-3.16,.15);
  const stone=new THREE.Color('#767385');
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length;
    face(summit,layers[0][i],layers[0][j],stone);
    const seam=.68+.2*Math.sin(i*2.33)+.13*Math.cos(i*.93);
    for(let k=1;k<layers.length;k++){
      const top=layers[k-1],foot=layers[k];
      const colour=stone.clone().multiplyScalar(seam*(.86+.18*Math.sin(k*1.71+i*.14)));
      face(top[i],foot[i],top[j],colour);
      face(top[j],foot[i],foot[j],colour);
    }
    face(layers.at(-1)![i],toe,layers.at(-1)![j],stone);
  }

  // Uneven broken ends below the long joints. Bury the broad end of
  // each splinter in a ledge and leave a few long teeth at the keel.
  for(let i=0;i<rim.length;i+=2){
    const k=3+(i*7)%5;
    const p=layers[k][i], a=Math.atan2(p.z,p.x+.2);
    const r=.055+.095*Math.cos(i*1.32)**2;
    const cap=Array.from({length:5},(_,j)=>{
      const t=a+j*Math.PI*2/5;
      return new THREE.Vector3(p.x+r*Math.cos(t),p.y+.05,p.z+r*Math.sin(t));
    });
    const end=new THREE.Vector3(p.x-.064,Math.max(-3.16,p.y-.22-.55*Math.sin(i*2.32)**2),p.z+.035);
    const root=new THREE.Vector3(p.x*.85,p.y+.28,p.z*.85);
    for(let j=0;j<cap.length;j++){
      const b=cap[(j+1)%cap.length];
      face(root,b,cap[j],stone);
      face(cap[j],b,end,stone);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.98}));
  mesh.name='fractured basalt';
  mesh.receiveShadow=true;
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
  const ash='#675c5a',silver='#998a78',chalk='#bfad8e',iron='#49414b',slate='#594e4b';
  const bronze='#986338',gilt='#c69956',recess='#292331',light='#ffcb73';
  const walls:Piece[]=[], arches:Piece[]=[], lights:Piece[]=[];
  // A local frame along a curtain. Depth is measured outward from the
  // wall. Keeping all the heights absolute ties the stairs to the sills.
  function bay(x:number,z:number,angle=0) {
    const c=Math.cos(angle),s=Math.sin(angle);
    function put(u:number,v:number,base:number,top:number,w:number,d:number,colour:string,batch=walls){
      batch.push([x+u*c+v*s,(base+top)/2,z-u*s+v*c,w,top-base,d,angle,colour]);
    }
    function opening(u:number,v:number,base:number,top:number,w:number,d:number,stone:string){
      const spring=top-.52*w;
      put(u,v,spring,top,w,d,stone,arches);
      for(const pier of [-1,1]){
        const edge=u+pier*.45*w;
        put(edge,v,base,spring,.1*w,d,stone);
        put(edge,v,spring-.038,spring,.15*w,d+.035,chalk);
      }
    }
    return {put,opening};
  }

  // Silver galleries projecting beyond the dark lip. The outer piers
  // hang down into deep rock joints. Omit bays at the two pointed spurs.
  const paving:number[]=[];
  function curtain(outline:Point[],tier:number,base:number,top:number){
    const stone=[ash,silver,chalk,silver][tier];
    outline.forEach(([x,z],i)=>{
      const [u,v]=outline[(i+1)%outline.length];
      paving.push(0,top,0,x,top,z,u,top,v);
      const w=Math.hypot(u-x,v-z),angle=Math.atan2(z-v,u-x);
      const {put,opening}=bay((u+x)/2,(v+z)/2,angle);
      const edge=tier===0, gate=i===0;
      const arcaded=edge ? [1,2,3,7,9,10,12,15,16].includes(i) : tier===2;
      const lip=edge?.21:.095;
      const bottom=edge ? (arcaded||gate ? -.76 : -.26)-.12*Math.sin(i*2)**2 : base;
      put(0,-.085,bottom,top-.03,w+.065,.18,arcaded||gate?recess:stone);
      put(0,0,top-.082,top-.03,w+.085,lip*2,slate);
      put(0,0,top-.034,top+.009,w+.11,lip*2+.05,tier===1?gilt:chalk);
      if(gate)return;
      if(arcaded){
        const n=Math.max(2,Math.round(w/(edge?.31:.235))),span=w/n;
        for(let floor=0;floor<(edge?2:1);floor++){
          const head=top-.08-floor*.405,sill=edge?head-.39:base;
          put(0,.075,sill-.035,sill,w+.04,.23,ash);
          for(let j=0;j<n;j++){
            const p=(j+.5)*span-w/2;
            opening(p,edge?.155:.092,sill,head,span,.079,floor?ash:silver);
            if((j+i*3+floor)%5===1)put(p,.014,sill+.042,head-.16,.045,.029,light,lights);
          }
        }
      }else if(edge){
        // Interrupted flanks leave the underlying rock visible beside
        // the long flights, between the short bronze-clad brackets.
        for(const side of [-1,1]){
          const p=side*w*.27;
          put(p,.044,bottom-.19,top-.04,.108,.18,iron);
          put(p,.136,bottom-.03,top-.1,.046,.018,bronze);
        }
      }else if(tier===1){
        for(const side of [-1,1]){
          const p=side*w*.24;
          put(p,0,base+.04,top-.15,.095,.025,iron);
          put(p,.021,base+.16,top-.18,.025,.025,light,lights);
        }
        put(0,.011,base,base+.09,w+.04,.15,ash);
      }
      if(tier===3){
        put(0,0,base+.024,top-.083,w*.44,.04,iron);
        put(0,.022,base+.06,top-.11,w*.116,.024,i%3?bronze:light,i%3?walls:lights);
        return;
      }
      const rib=bay(x,z,angle).put;
      const toe=edge?bottom-.12-.32*Math.sin(1.15*i)**2:base-.04;
      rib(0,.02,toe,top+.073,edge?.132:.084,lip*2,edge?ash:silver);
      rib(0,.012,top+.05,top+.11,edge?.16:.118,lip*2+.02,chalk);
      if(edge){
        rib(0,-.11,toe-.06,bottom+.18,.181,.56,iron);
        rib(0,.15,bottom-.04,top+.068,.067,.13,silver);
        rib(0,.23,bottom+.04,top-.15,.028,.041,bronze);
      }
    });
  }
  curtain(shoulder,0,-.75,.14);
  curtain(plan(.785,.27),1,.1,.84);
  curtain(plan(.575,.46),2,.81,1.29);
  curtain(plan(.36,.55),3,1.25,1.71);

  // Square-cut watchtowers with deep lantern chambers, offset vanes and
  // a dark inset parapet. Their broad backs brace the tier behind them.
  function tower(x:number,z:number,angle:number,width:number,base:number,top:number,stone:string){
    const {put}=bay(x,z,angle);
    const d=width*.83;
    put(0,0,base,top-.08,width,d,stone);
    put(0,0,base,base+.12,width+.063,d+.07,ash);
    put(0,0,top-.14,top-.069,width+.064,d+.064,slate);
    put(0,0,top-.075,top,width+.097,d+.093,chalk);
    put(0,0,top,top+.017,width-.021,d-.032,iron);
    put(0,0,top+.016,top+.038,width*.39,d*.46,bronze);
    if(top-base>.76){
      put(0,0,top-.37,top-.342,width+.024,d+.096,bronze);
      for(const side of [-1,1])put(side*width*.5,0,base+.21,top-.16,.035,d*.34,iron);
    }
    for(const side of [-1,1]){
      put(width*.433*side,0,base+.055,top+.085,width*.178,d+.055,silver);
      put(width*.433*side,0,top,top+.095,width*.19,d+.066,chalk);
      const wall=bay(x,z,side===1?angle:angle+Math.PI);
      wall.put(0,d/2,base+.16,top-.139,width*.43,.024,recess);
      wall.put(0,d/2+.017,top-.31,top-.17,width*.135,.027,light,lights);
    }
  }
  for(const [x,z,angle,w,base,top] of [
    [-2.51,.85,-.85,.45,-.23,.97],[-1.52,1.71,-.37,.35,-.28,.69],
    [1.57,1.63,.39,.39,-.26,.76],[2.61,.85,.8,.42,-.23,.58],
    [2.16,-1.32,2.36,.45,-.28,1.06],[.34,-1.78,3.13,.37,-.27,.67],
    [-1.32,-1.61,3.49,.51,-.3,.84],[-2.75,-.49,-1.92,.38,-.2,.71],
    [-1.72,.77,-.47,.37,.25,1.43],[1.54,.85,.39,.33,.2,1.31],
    [2.03,-.28,1.53,.39,.2,1.18],[-1.18,-1.37,3.4,.49,.23,1.64],
    [.81,-1.48,2.95,.32,.23,1.51],
  ])tower(x,z,angle,w,base,top,base<0?ash:silver);

  // Outboard steps project over the air on the two long flanks.
  for(const side of [-1,1]){
    const {put}=bay(3*side,0,side*Math.PI/2);
    for(let n=0;n<5;n++){
      put(0,.08+n*.134,-.19,.465-.097*n,.89-n*.105,.3,n%2?silver:ash);
      put(0,.08+n*.134,.45-.097*n,.48-.097*n,.94-n*.105,.315,chalk);
    }
  }

  // The great landing breaks through the galleries. A bright line of
  // thresholds rises from a gold lantern to the summit court.
  const {put,opening}=bay(0,2.23);
  put(0,.08,-1.27,-.65,.95,.52,iron);
  put(0,.16,-.71,-.64,1.02,.56,silver);
  put(0,.06,-.64,.06,.72,.11,recess);
  opening(0,.286,-.64,.102,.74,.23,bronze);
  put(0,.154,-.64,-.071,.11,.032,light,lights);
  put(0,.11,.06,.188,1.04,.68,bronze);
  put(0,.12,.172,.213,1.09,.7,gilt);
  for(const side of [-1,1]){
    put(.43*side,.165,-1.52,.39,.174,.42,ash);
    put(.43*side,.365,-1.22,.42,.08,.092,silver);
    put(.43*side,.186,.327,.405,.193,.437,chalk);
    put(.169*side,.147,.2,1.011,.062,.13,bronze);
  }
  put(0,.14,.207,.91,.181,.126,'#ffe996',lights);
  put(0,.14,.872,.962,.46,.28,gilt);
  put(0,.14,.96,1.08,.233,.192,chalk);
  for(const [outer,inner,from,to] of [[2.23,1.48,.14,.85],[1.48,.82,.85,1.30],[.82,.26,1.30,1.72]]){
    const steps=Math.round((to-from)/.065);
    for(let i=0;i<steps;i++){
      const depth=(outer-inner)/steps,level=from+(to-from)*(i+1)/steps;
      const step=bay(0,outer-depth*(i+.5)).put;
      step(0,0,from-.025,level,.456,depth+.006,ash);
      step(0,0,level,level+.011,.089,depth+.01,'#ffe59c',lights);
      for(const side of [-1,1])step(.225*side,0,level-.108,level+.057,.053,depth+.009,bronze);
    }
  }

  // High court, crossing galleries and two unequal skyline accents.
  const hall=bay(0,-.68).put;
  hall(0,0,1.68,1.993,1.16,.54,silver);
  hall(0,0,1.982,2.021,1.22,.63,chalk);
  hall(0,0,2.02,2.043,1.075,.496,ash);
  hall(0,.285,1.692,1.99,.15,.082,light,lights);
  for(const side of [-1,1]){
    const walk=bay(side*.75,-.526,side*Math.PI/2);
    for(let i=0;i<3;i++)walk.opening((i-1)*.21,0,1.68,1.959,.21,.16,silver);
    walk.put(0,0,1.95,2.013,.82,.26,chalk);
    tower(side*.74,-.86,side*.08,.315,1.42,side===1?2.098:2.42,silver);
    tower(side*.74,-.14,side*.16,.32,1.43,side===1?2.128:1.978,silver);
  }
  tower(.307,-.657,0,.309,1.8,2.728,chalk);
  tower(-.295,-.865,0,.229,1.81,2.242,silver);
  tower(-1.255,-.12,-.18,.24,.96,1.733,ash);
  tower(1.236,-.56,.16,.317,1.048,1.903,ash);
  for(const side of [-1,1]){
    hall(.205*side,.276,1.71,1.99,.071,.093,bronze);
    hall(.412*side,.272,1.71,1.953,.13,.042,iron);
  }

  // Shadow the foot of each stone and pick up a little more light at
  // the top cut. No distant texture requests for a released landmark.
  const stoneMaterial=new THREE.MeshStandardMaterial({roughness:.93,vertexColors:true});
  function weather(geometry:THREE.BufferGeometry){
    const positions=geometry.getAttribute('position'),tones=[];
    for(let i=0;i<positions.count;i++){
      const tone=.88+.52*positions.getY(i)+.19*positions.getX(i);
      tones.push(tone,tone,tone);
    }
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
    return geometry;
  }
  const courts=new THREE.BufferGeometry();
  courts.setAttribute('position',new THREE.Float32BufferAttribute(paving,3));
  courts.computeVertexNormals();
  const terraces=new THREE.Mesh(courts,new THREE.MeshStandardMaterial({color:slate,roughness:.97}));
  terraces.name='terrace pavements';
  const group=new THREE.Group();
  group.name='silver citadel';
  group.position.y=shoulderRise;
  group.add(terraces,
    buildPieces('curtains and hanging piers',walls,weather(new THREE.BoxGeometry()),stoneMaterial),
    buildPieces('arcades',arches,weather(vault()),stoneMaterial),
    buildPieces('axial lantern and windows',lights,new THREE.BoxGeometry(),new THREE.MeshBasicMaterial()),lanternHaze());
  return group;
}

// Feather the two recessed light sources in camera space. Keep depth
// testing on, so that solid stone hides the glow from the opposite side.
function lanternHaze(){
  const geometry=new THREE.BufferGeometry();
  const positions:number[]=[],coords:number[]=[];
  for(const [y,z,radius] of [[.55,2.49,.65],[.27,2.52,.54],[1.87,-.32,.39]]){
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      positions.push(0,y,z);
      coords.push(u,v,radius);
    }
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('ray',new THREE.Float32BufferAttribute(coords,3));
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      attribute vec3 ray;
      varying vec2 offset;
      void main(){
        offset=ray.xy;
        vec4 center=modelViewMatrix*vec4(position,1.0);
        center.xy+=offset*ray.z*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      varying vec2 offset;
      void main(){
        float falloff=max(1.0-length(offset),0.0);
        gl_FragColor=vec4(1.0,.49,.11,.54*falloff*falloff);
        #include <colorspace_fragment>
      }`,
  });
  const haze=new THREE.Mesh(geometry,material);
  haze.name='lantern haze';
  return haze;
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
