import type {Dye,Masonry} from '../../assets/architecture/structure.ts';

type XYZ=[number,number,number];
const oak='#51382b',edge='#815a40',iron='#26232a',snow='#dce6ef',shade='#302526';

// Work from the centreline of the finished ice, not a fixed altitude in
// the Castle Black sheet. All timberwork shares the yard's instance batches.
export function wallAccess({crest,add,height}:Masonry){
  if(!crest)return;
  const lift=crest(60),stairs=crest(72);
  if(!lift || !stairs)return;
  function beam(a:XYZ,b:XYZ,size:number,dye:Dye=oak,depth=size){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    add('joinery',(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
      Math.hypot(dx,dy,dz)+.035,size,depth,dye,-Math.atan2(dz,dx),Math.atan2(dy,Math.hypot(dx,dz)));
  }
  function post(x:number,y:number,z:number,h:number,d=.135){
    add('joinery',x,y+h/2,z,d,h,d,shade);
  }

  // Each flight has a timber stringer on either side, an outside handrail,
  // tie beams buried in the ice and a braced landing for reversing direction.
  const flights=11,run=5.1,half=run/2;
  const foot=height(72-half,stairs.z+6.4)-.14;
  const rise=(stairs.y+.11-foot)/flights;
  function landing(i:number):XYZ{
    const side=i%2===0?-1:1;
    const z=stairs!.z+4.25+2.15*(1-i/flights)**6;
    return [72+side*half,foot+rise*i,z];
  }
  for(let i=0;i<=flights;i++){
    const [x,y,z]=landing(i),sign=i%2===0?-1:1;
    const outside=x+sign*1.43;
    add('joinery',x+sign*.69,y-.13,z,1.61,.26,1.69,oak);
    add('joinery',x+sign*.69,y+.018,z,1.57,.05,1.62,'#adaba6');
    for(const u of [x+sign*.07,outside]){
      beam([u,y-.29,z+.84],[u,y-.29,stairs.z+.72],.21,shade);
      if(i>0)beam([u,y-.38,z+.59],[u,y-2.23,stairs.z+1.28],.175,oak);
      post(u,y-.23,z+.76,1.13);
    }
    post(outside,y-.23,z-.76,1.13);
    beam([outside,y+.87,z-.76],[outside,y+.87,z+.76],.13);
    beam([outside,y+.87,z+.76],[x,y+.87,z+.76],.13);
    if(i===flights){
      add('joinery',x+sign*.7,y-.12,stairs.z+2,1.62,.26,4.05,oak);
      beam([outside,y+.87,z-.76],[outside,y+.87,stairs.z+.45],.14);
      break;
    }
    const [u,v,w]=landing(i+1);
    for(const offset of [-.58,.58]){
      beam([x,y-.14,z+offset],[u,v-.14,w+offset],.24,shade,.19);
      beam([x,y+.87,z+offset],[u,v+.87,w+offset],.13,edge);
      for(let j=1;j<4;j++)post(x+(u-x)*j/4,y+rise*j/4-.24,z+(w-z)*j/4+offset,1.14,.104);
    }
    for(let step=0;step<15;step++){
      const t=(step+.5)/15;
      add('joinery',x+(u-x)*t,y+rise*t,z+(w-z)*t,run/15+.07,.15,1.35,step%3===0?edge:oak);
    }
  }

  // The projecting frame keeps the ropes outside even the widest ice
  // buttress. The upper sheave and diagonal stays carry the suspended car.
  const x=60,y=lift.y+.17,z=lift.z;
  const outreach=z+6.94;
  add('joinery',x,y-.17,z+2.35,3.6,.34,6.55,oak);
  for(let j=0;j<18;j++)add('joinery',x,y+.025,z-.75+j*.355,3.71,.084,.332,j%4?edge:oak);
  for(const side of [-1,1]){
    const a=x+side*1.33;
    beam([a,y-.38,z-.94],[a,y-.38,outreach+.34],.32,shade);
    beam([a,y-.48,z+5.49],[a,y-3.83,z+1.24],.28);
    beam([a,y+.07,z+.84],[a,y+2.96,outreach],.28,oak);
    beam([a,y+.02,outreach-.11],[a,y+2.92,outreach],.28,shade);
    beam([a,y+2.86,outreach-.18],[a,y+.14,z+4.84],.22,edge);
    for(let j=0;j<4;j++)post(x+side*1.75,y,z+.1+j*1.73,1.02);
    beam([x+side*1.75,y+.97,z],[x+side*1.75,y+.97,z+5.4],.15,oak);
  }
  beam([x-1.76,y+2.97,outreach],[x+1.76,y+2.97,outreach],.36,shade);
  add('round',x,y+.92,z+1.54,.91,2.66,.91,edge,0,Math.PI/2);
  const floor=y-(y-height(x,outreach))*.42;
  for(const side of [-1,1]){
    const a=x+side*.81;
    add('round',a,y+2.91,outreach,.77,.28,.77,iron,0,Math.PI/2);
    add('round',x+side*1.22,y+.92,z+1.54,1.58,.18,1.58,iron,0,Math.PI/2);
    beam([a,y+1.22,z+1.54],[a,y+3.23,outreach],.074,iron);
    beam([a,y+3.18,outreach+.29],[a,floor+3.52,outreach+.29],.094,iron);
    for(const s of [-1,1]){
      beam([a,floor+3.62,outreach+.29],[a,floor+2.45,outreach+s*.93],.103,iron);
      post(a,floor,outreach+s*.93,2.52,.16);
    }
    for(let j=-2;j<=2;j++){
      post(x+j*.29,floor,outreach+side*.93,2.37,.068);
      post(a,floor,outreach+j*.31,2.37,.068);
    }
    beam([a,floor+.12,outreach-.86],[a,floor+2.3,outreach+.86],.103,edge);
  }
  for(const k of [0,.36,2.4])add('joinery',x,floor+k,outreach,2.01,.22,2.2,k===.36?edge:shade);
  add('joinery',x,floor+2.56,outreach,2.06,.1,2.24,snow);

  // Snow-covered sentry shelters along the top read as small accents
  // against the unbroken ice. The wall itself remains open for patrols.
  for(const u of [8,39,54,88,109]){
    const at=crest(u);
    if(!at)continue;
    const {y,z}=at;
    add('joinery',u,y+.04,z,3.29,.38,2.78,shade);
    add('joinery',u,y+.86,z,2.54,1.74,1.95,oak);
    add('joinery',u,y+.85,z+.985,.79,1.48,.08,iron);
    add('gable',u,y+2.04,z,3.17,1.1,2.67,snow);
    add('block',u+.81,y+2.28,z-.3,.33,1.39,.42,shade);
    for(const s of [-1,1])post(u+s*1.18,y,z+.97,1.82);
  }
  for(let u=-23;u<145;u+=2.7){
    const a=crest(u),b=crest(u+2.7);
    if(!a||!b)continue;
    post(u,a.y-.06,a.z-1.04,.84,.098);
    beam([u,a.y+.69,a.z-1.04],[u+2.7,b.y+.69,b.z-1.04],.096,shade);
  }
}
