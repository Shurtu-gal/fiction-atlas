import {Color} from 'three';
import {portal,type Masonry,type SiteArchitecture} from '../../assets/architecture/structure.ts';
import {Facades,type Vertex} from '../../assets/architecture/facades.ts';

const tau=2*Math.PI,iron='#25232a',slate='#414552';
const signs=[-1,1];

// A continuous section through a round building or wall walk, including
// battered courses, soffits and the inside of the open parapet.
type Course=[radius:number,height:number,pigment:number];
function turn(kit:Masonry,x:number,z:number,aspect:number,n:number,section:Course[],gap=0){
  const vertex=([r,h]:Course,a:number):Vertex=>[x+r*Math.sin(a),h,z+aspect*r*Math.cos(a)];
  for(let i=0;i<n;i++){
    const a=gap+i*(tau-2*gap)/n,b=gap+(i+1)*(tau-2*gap)/n;
    for(let k=1;k<section.length;k++){
      const p=section[k-1],q=section[k];
      const v=vertex(p,a),w=vertex(p,b),u=vertex(q,b),t=vertex(q,a);
      if(!q[0])kit.stone.panel(q[2],v,w,t);
      else kit.stone.panel(q[2],v,w,u,t);
    }
  }
}

function drum(kit:Masonry,x:number,z:number,r:number,y:number,h:number,black=false){
  const t=y+h,stone=black?0x524d53:0xa4a19a,trim=black?0x857a79:0xc9c4b6;
  const n=r>6?36:20;
  turn(kit,x,z,1,n,[
    [r*1.19,y-1,stone],[r*1.08,y+h*.21,black?0x403d45:0x797776],
    [r,t-1.52,stone],[r*1.1,t-.96,black?0x38353c:0x6b6967],
    [r*1.1,t-.74,trim],[r*1.06,t-.64,stone],[r*1.06,t,stone],
    [r*.96,t,trim],[r*.96,t-.55,stone],[0,t-.55,black?0x342f38:0x696360],
  ]);
  for(let j=0;j<n;j++){
    const a=tau*j/n,c=Math.cos(a),s=Math.sin(a);
    if(!black)kit.add('block',x+s*r,t+.43,z+c*r,r*3.85/n,.91,r*.135,'#b2aca1',a);
    for(const f of r>6?[.32,.55,.8]:[.7]){
      if(j%2===0&&f<.8)continue;
      const d=r*(1.11-.11*f);
      kit.add('block',x+s*d,y+h*f,z+c*d,r*.055,r*.245,.37,iron,a);
      if(f===.8)kit.add('block',x+s*d,y+h*f-r*.133,z+c*d,r*.1,.14,.5,'#c9c4b6',a);
    }
  }
}

export const stormsEnd:SiteArchitecture={
  finishes:{wall:'castle-stone',roof:'roof-slate'},
  build(plan,kit){
    const {height,add}=kit;
    const y=height(60,45),t=y+9.8;
    // A smooth, unbroken seaward face. The only gap runs through the
    // south gate, whose two small guard rooms cap the ends of the section.
    turn(kit,60,45,.81,92,[
      [28,-.3,0],[27,y+3,0x777877],[26,t-1.2,0x999996],
      [26,t-.93,0xb8b6ab],[26,t,0x898a88],[25.38,t,0xc3bdac],
      [25.38,t-.96,0x888885],[23.25,t-.96,0xa5a196],
      [23.25,t-.35,0x777674],[22.8,t-.35,0xc8c2b7],[22.8,-.3,0x97938b],
    ],.101);
    const spring=portal(kit,60,65,0,5.52,3.62,2.5,2.9,'#b5aea2');
    add('block',60,(t+spring)/2,65,5.52,t-spring,3.65,'#999894');
    for(const side of signs){
      drum(kit,60+side*4.18,65,2.04,y,11.2);
      add('block',60+side*1.65,t-1.83,66.85,.34,1.15,.18,iron);
    }
    drum(kit,71,41,8.5,height(71,41),23.6);
    // Turret stair, flat lead roof and a raised smoke vent.
    drum(kit,66.8,34.9,2.3,height(71,41),24.3);
    add('round',71,height(71,41)+23.29,41,6.6,.66,6.6,slate);
    add('peak',71,height(71,41)+24,41,7,1.11,7,'#6e7377');
    return {...plan,pieces:[
      ['hall',51,37,14,6,5.8,3],['house',44,46,8,5,3.8,87],
      ['hall',52,53,9,4.6,3.4,15],['house',69,55,8,4,3.45,-17],
    ],paths:[['road',[[40,81],[54,74],[60,69],[60,46],[64,44]],3.3,0],
      ['road',[[60,46],[53,44],[48,45]],2.3,0]]};
  }
};

// A sweep through polygonal cross sections. The centreline can bend away
// from the tower to form the raised neck, brow and jaw of a stone dragon.
type Loft=[x:number,y:number,z:number,rx:number,rz:number];
function carve({ground}:Masonry,sections:Loft[],color:number,n=9,rough=0){
  const ring=([x,y,z,w,d]:Loft,i:number):Vertex=>{
    const a=tau*i/n,k=1+rough*(Math.sin(9*a+3*x+z)+.36*Math.cos(4*a+y));
    return [x+w*k*Math.sin(a),y+rough*w*.76*Math.cos(5*a+x),z+d*k*Math.cos(a)];
  };
  for(let j=1;j<sections.length;j++){
    const p=sections[j-1],q=sections[j];
    for(let i=0;i<n;i++){
      const a=ring(p,i),b=ring(p,i+1),c=ring(q,i+1),d=ring(q,i);
      const dark=new Color(color).multiplyScalar(.7+.19*Math.sin(i*4.3+j)).getHex();
      if(!q[3])ground.panel(color,a,b,d);
      else ground.shadedPanel(dark,color,a,b,c,d);
    }
  }
}

function dragon(kit:Masonry,x:number,z:number,y:number,s:number){
  const body=0x514b52,horn=0x948280;
  carve(kit,[[x,y-.4,z,1.8,1.9],[x-.43*s,y+2,z,1.26,1.12],
    [x,y+3.9,z,.86,.77],[x+1.2*s,y+4.9,z,1.25,.84],
    [x+1.26*s,y+5.45,z,.75,.71],[x+s,y+5.6,z,0,0]],body);
  for(const side of signs){
    carve(kit,[[x+.95*s,y+5,z+.47*side,.46,.36],
      [x-.7*s,y+6.74,z+.94*side,0,0]],horn,5);
    kit.add('block',x+1.63*s,y+5,z+.71*side,.48,.22,.17,'#ebb375');
  }
  kit.add('block',x+2*s,y+4.49,z,2.3,.64,1.05,'#49434a',0,-.18*s);
  kit.add('block',x+2*s,y+3.9,z,2.1,.27,.92,'#60565a',0,-.31*s);
  for(const sign of signs)kit.add('peak',x+2.7*s,y+3.79,z+sign*.37,.25,.53,.25,'#b5a398',0,Math.PI);
}

export const dragonstone:SiteArchitecture={
  build(plan,site){
    // The island is framed on a much wider sheet than a city. Keep the
    // outworks within the two tidal margins and give them one level yard.
    const scale=Math.min(.32,site.dry(60,45)/12);
    if(scale<=0)return plan;
    const X=(x:number)=>60+(x-60)*scale,Z=(z:number)=>45+(z-45)*scale;
    const point=([x,y,z]:Vertex):Vertex=>[X(x),y*scale,Z(z)];
    class Basalt extends Facades{
      override panel(color:number,...face:Vertex[]){site.ground.panel(color,...face.map(point))}
      override shadedPanel(lo:number,hi:number,a:Vertex,b:Vertex,c:Vertex,d:Vertex){
        site.ground.shadedPanel(lo,hi,point(a),point(b),point(c),point(d));
      }
    }
    const ground=new Basalt('Gardens');
    const y=site.height(60,45)/scale+3.5,t=y+3.9;
    const add:Masonry['add']=(shape,x,h,z,w,r,d,tone,a,b)=>
      site.add(shape,X(x),h*scale,Z(z),w*scale,r*scale,d*scale,tone,a,b);
    const kit:Masonry={...site,ground,stone:ground,height:()=>y,add};
    carve(kit,[[60,-1,45,18,9.5],[60,y-.26,45,16,8],[60,y,45,0,0]],0x625753,32,.055);
    turn(kit,60,45,.49,66,[
      [17.4,-.2,0],[16.1,t-.53,0x49424a],[16.35,t,0x74666a],
      [15.84,t,0x9b8681],[15.84,t-.48,0x423a43],[14.4,t-.48,0x575056],
      [14.4,y-5,0x3f3942],
    ],.092);
    const gate=portal(kit,60,52.6,0,3.1,1.71,1.68,1.68,'#665961');
    add('block',60,(gate+t)/2,52.6,3.1,t-gate,1.71,'#554a51');
    drum(kit,63,42,4,y,9.6,true);
    for(const s of signs){
      const x=60+s*14.64;
      drum(kit,x,45,2.02,y-4,10.2,true);
      dragon(kit,x,45,y+5.88,s);
      drum(kit,60+s*2.32,52.31,1.19,y-4,8.43,true);
      for(let j=1;j<=5;j++){
        const a=j*.55;
        add('peak',60+s*16*Math.sin(a),t+.58,45+7.81*Math.cos(a),.72,1.74,.77,'#554952',0,-s*.38);
      }
    }
    // Paired folded roofs descend from a long central spine to scalloped eaves.
    const ridge:Vertex[]=[],heel:Vertex[]=[];
    for(let i=0;i<=6;i++){
      ridge.push([55,y+7+Math.sin(i*.65)*1.9,38+i*1.94]);
      heel.push([55,y+3,38+i*1.94]);
    }
    for(const s of signs)for(let i=0;i<6;i++){
      const edge=(j:number):Vertex=>[55+s*(j%2?3.7:5.4),y+3.1,38+j*1.94+1];
      const a=edge(i),b=edge(i+1);
      ground.panel(0x514c59,ridge[i],a,b);
      ground.panel(0x625664,ridge[i],b,ridge[i+1]);
      ground.panel(0x433d43,a,b,[b[0],y-3,b[2]],[a[0],y-3,a[2]]);
      if(!i)ground.panel(0x413941,ridge[i],a,heel[i]);
      if(i===5)ground.panel(0x514851,ridge[i+1],b,heel[i+1]);
    }
    add('block',55,y+1.6,44,7.32,4.2,11.64,'#403941');
    dragon(kit,55,43,y+8,-1);
    return plan;
  }
};

// The Rock is an inhabited promontory. The openings and balconies are
// set into strata, leaving the crown broken and mostly bare.
export const casterlyRock:SiteArchitecture={
  finishes:{wall:'castle-stone',roof:'roof-slate'},
  build(plan,kit){
    const {add,height,dry}=kit;
    const y=height(60,45),ochre=[0x98735b,0xb78e67,0xa38a73,0xc4a284,0x8a7162];
    const marble='#d9b18a';
    for(let i=0;i<13;i++){
      const x=29+4.75*i,z=42+Math.sin(i*.58)*2.6;
      const peak=y+24-1.29*i+Math.sin(i*1.35)*2.18;
      const width=10+Math.sin(i*1.8)*1.6;
      carve(kit,[[x,-1,z,11,width+4],[x-1,y+3.5,z+1,8,width+1],[x,peak-6,z,7,width],
        [x+.43,peak-4,z,7.3,width*.98],[x+.83,peak,z,5,width*.65],
        [x+1,peak+1.35,z,0,0]],ochre[i%5],13,.15);
      for(const sign of signs)for(let j=0;j<4;j++){
        const u=x+j*1.27,v=z+sign*(width+2.22*Math.sin(8*i+j*3.7));
        if(dry(u,v)<3.5||Math.abs(u-77)<6.2&&v>46)continue;
        const h=peak-(peak-y)*(.12+.38*Math.sin(i+j)**2);
        const rock=ochre[(j+i)%5],slant=1.42*Math.cos(i*4+j);
        carve(kit,[[u,-.7,v+2*sign,4.7,5.6],[u,y+1,v+1.7*sign,4.4,4.1],
          [u+slant,y+(h-y)*.46,v+.28*sign,2.78,3.3],[u+slant*.55,y+(h-y)*.61,v,3,3.25],
          [u,h-2,v,2.2,2.6],[u+.6,h,v-.47,1.4,1.6],[u,h+.6,v,0,0]],rock,11,.26);
        if(j%2===0)add('foliage',u,h+.27,v,1.87,.92,2.05,'#71622b',u);
      }
    }
    function gallery(x:number,z:number,level:number,n:number){
      const span=2.21,w=n*span,floor=y+level;
      add('block',x,floor-1.5,z-3,w+.9,3.4,7.2,'#987356');
      add('block',x,floor-.15,z-2.8,w+1,.49,7.64,marble);
      add('block',x,floor+1.56,z-2.4,w,3.23,3.82,'#372a28');
      for(let j=0;j<n;j++){
        const u=x+(j-(n-1)/2)*span;
        add('vault',u,floor+2.24,z,span+.01,1.38,1.12,marble);
        add('round',u-span/2,floor+.9,z,.53,1.87,.64,marble);
        add('block',u-span/2,floor+1.56,z,.78,.34,.74,'#ba8055');
        add('block',u,floor+1.13,z-.47,.26,1.14,.08,'#e4a14d');
      }
      add('round',x+w/2,floor+.9,z,.53,1.87,.64,marble);
      add('block',x,floor+3,z-2,w+.64,.39,5.9,'#cb986d');
      add('block',x,floor+3.29,z-2,w+.44,.21,5.74,'#804339');
    }
    gallery(36,56.1,15,5);
    gallery(48,59.4,9,7);
    gallery(64,56,6,5);
    gallery(42,49.8,19,4);
    // The crown steps down from a fortified summit into smaller galleries.
    for(const [i,u] of [30,35,39,43,47,53].entries()){
      const top=y+26-i*1.58,w=i===0?4.71:2.76;
      add('block',u,top-3.17,42,w,8.4,4.56,'#b58155');
      add('hip',u,top+1.49,42,w+.71,1.93,5.12,'#8f3325');
      add('block',u,top+.84,42,w+.62,.32,5.16,'#efc68c');
      for(const s of signs){
        add('joinery',u,top-.24,42+s*2.31,.72,1.59,.24,iron);
        add('round',u+s*w*.48,top-2.31,44,1.01,7.1,1.01,'#c6986b');
        add('peak',u+s*w*.48,top+2.07,44,1.34,2.09,1.34,'#613838');
      }
    }
    // Arched road entry with deep jambs, recessed doors and stepped coping.
    const base=height(77,61);
    const t=portal(kit,77,59,0,8.7,9.1,3.17,4.7,marble);
    add('block',77,base+3.24,59.6,7.34,7.6,.43,'#422920');
    add('block',77,t+.3,59,9.55,.66,9.5,'#ae7550');
    for(let j=0;j<13;j++){
      const a=Math.PI*j/12;
      add('block',77+3.78*Math.cos(a),t-4.57+4.01*Math.sin(a),63.66,.78,1.14,.39,marble,0,a-Math.PI/2);
    }
    for(const s of signs){
      add('block',77+4.74*s,(t+base)/2,59,1.53,t-base+.6,9.5,marble);
      add('crown',77+4.74*s,t+1,63,1.54,2,1.56,'#ddae6c');
    }
    return {...plan,paths:[['road',[[77,57],[77,65],[82,69],[95,72],[106,78]],3.8,0]]};
  }
};
