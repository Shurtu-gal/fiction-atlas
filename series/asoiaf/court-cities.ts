import {portal,shade,type Masonry,type SiteArchitecture} from '../../assets/architecture/structure.ts';
import type {Point} from '../../engine/series/atlas-types.ts';
import {along,point,terrace,type Enclosure} from './garden-courts.ts';

const tau=Math.PI*2,shadow='#342423',gold='#e3a642',sides=[-1,1];
const seedStream=()=>{
  let seed=87352;
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
};

// Run the pier just past the actual bank, even where the chart inlet
// cuts diagonally across the sheet. Timber piles continue into the bed.
function quay({add,dry,height}:Masonry,x:number,z:number,run:number){
  while(z<89&&dry(x,z)>0)z+=.22;
  if(z+run>89)return;
  const y=Math.max(.41,height(x,z-1.27)+.16);
  const width=1.38;
  for(let j=-5;j<run*4;j++){
    const v=z+j*.25;
    add('joinery',x,y,v,width,.15,.24,shade('#996746',.83+.23*Math.sin(j*71)));
    if(j%6===0)for(const side of [-1,1]){
      const u=x+width*.48*side,bottom=Math.min(-.3,height(u,v)-.36);
      add('joinery',u,(bottom+y+.38)*.5,v,.128,y+.38-bottom,.13,'#5b3a26');
    }
  }
  const b=z+run-.77;
  add('joinery',x+1.79,y,b,4.9,.19,1.37,'#a3724b');
  for(const u of [x+1.72,x+4])for(const v of [b-.58,b+.58]){
    add('joinery',u,y*.5-.39,v,.17,y+1.7,.17,'#5d3d28');
  }
}

// Heavy stonework, recessed lights, deep ledges and a lighter lantern above.
function lantern(kit:Masonry,[x,z]:Point,y:number,w:number,h:number,ink:string,cap:'spire'|'dome'|'slate'|'walk'){
  const {add}=kit;
  const top=y+h;
  add('round',x,y+h*.47,z,w,h*1.06,w,ink);
  for(const [level,diameter] of [[.08,1.14],[.61,1.058],[.77,1.09],[.953,1.123],[1,1.17]]){
    add('round',x,y+h*level,z,w*diameter,.098*w+.07,w*diameter,shade(ink,1.38));
  }
  for(let i=0;i<10;i++){
    const a=i*tau/10,u=x+Math.sin(a)*.5*w,v=z+Math.cos(a)*.5*w;
    add('joinery',u,top-.139*h,v,.102*w,.117*h,.093*w,shadow,a);
    if(cap==='walk')add('block',u,top+.11*w,v,.182*w,.24*w,.191*w,ink,a);
    else if(i%2===0)add('joinery',u,y+h*.46,v,.078*w,.132*h,.091*w,shadow,a);
  }
  if(cap==='walk')return;
  if(cap==='dome')add('dome',x,top+.1*w,z,w*1.09,1.19*w,w*1.09,gold);
  else add('peak',x,top+(cap==='spire'?1.19:.72)*w,z,w*1.24,(cap==='spire'?2.38:1.44)*w,w*1.24,cap==='spire'?gold:'#36424a');
  const pin=top+(cap==='spire'?2.38:cap==='slate'?1.44:.68)*w;
  add('joinery',x,pin,z,.075,1.31,.075,gold);
  add('crown',x,pin+.53,z,.31,.34,.31,gold);
}

export const sunspear:SiteArchitecture={
  build(plan,kit){
    const random=seedStream(),{add,height}=kit;
    const stone='#e6af73',lime='#f9d69c',roof='#985136';
    const x=54,z=35,base=height(x,48);
    // A straight ceremonial way through three progressively narrower courts.
    const rings:Enclosure[]=[
      {x,z,rx:21.4,rz:13.84,y:3.78,gate:0,wall:'#c58a56'},
      {x:x-.9,z,rx:15.7,rz:9.51,y:5.32,gate:.059,wall:stone},
      {x,z:z-.6,rx:8.9,rz:5.36,y:6.99,gate:0,wall:lime}
    ];
    for(const [i,r] of rings.entries()){
      terrace(kit,r,i?rings[i-1].y:base,2.18,0xd0a774,false);
      for(const s of [-1,1]){
        lantern(kit,point(r,r.gate+s*.127),r.y-.53,1.76,3.62,stone,i===2?'dome':'walk');
        for(let k=1;k<=4;k++){
          const [u,v]=point(r,s*k*.69);
          const at=Math.min(height(u,v)-.43,r.y-.75);
          add('block',u,(r.y+at+2.96)*.5,v,1.61,r.y-at+2.96,1.63,r.wall,s*k*.69);
          add('block',u,r.y+2.91,v,1.88,.19,1.9,lime,s*k*.69);
        }
      }
      if(i===2)break;
      const count=i?28:38;
      for(let k=1;k<count;k++){
        const a=tau*k/count;
        if(Math.abs(Math.sin(a))<.245 && Math.cos(a)>0)continue;
        const [u,v]=point(r,a,2.47);
        const yaw=Math.atan2(r.rz*Math.sin(a),r.rx*Math.cos(a));
        const w=(i?2.17:2.32)*(.65+random()*.45),h=1.48+random()*2.01;
        const material=shade(random()<.7?stone:lime,.72+random()*.45);
        add('block',u,r.y+h/2,v,w,h,2.32,material,yaw);
        add('block',u,r.y+h,v,w+.17,.19,2.48,lime,yaw);
        for(const s of [-1,1]){
          const edge=1.135*s;
          const px=u+Math.sin(yaw)*edge,pz=v+Math.cos(yaw)*edge;
          add('joinery',px,r.y+h*.69,pz,w*.43,.673,.15,shadow,yaw);
          add('block',px,r.y+h+.23,pz,w,.39,.164,material,yaw);
        }
        if(k%4===1)add('dome',u,r.y+h+.15,v,w*.98,1.54,w*.98,k%3===1?'#398888':roof);
        if(k%3===2)add('block',u,r.y+h+.5,v,w*.66,1,1.25,material,yaw);
      }
    }
    const y=rings[2].y;
    add('block',x,y+2.24,z-1,10.92,4.5,4.21,stone);
    for(const s of sides){
      for(let j=0;j<7;j++){
        const u=x-4.65+j*1.55;
        add('joinery',u,y+3.68,z-1+2.12*s,.6,.94,.13,shadow);
        add('block',u,y+3.12,z-1+2.18*s,.88,.13,.32,lime);
      }
    }
    add('block',x,y+4.5,z-1,11.25,.28,4.51,lime);
    for(let i=-4;i<=4;i++)portal({...kit,height:()=>y},x+i*1.17,z+1.53,0,1.18,1.2,1.64,1.22,lime);
    add('block',x,y+2.87,z+1.53,10.95,.23,1.48,roof);
    lantern(kit,[x-2,z-1],y,4.65,6.73,lime,'dome');
    lantern(kit,[x+4,z-1.4],y,2.07,12.8,'#f0c390','spire');
    lantern(kit,[x-6.4,z],y,2.16,5.21,stone,'walk');
    // The gate stair leads down to the landing. Walled terraces give
    // way to courtyards of the shadow city farther inland.
    quay(kit,x,49,3.5);
    for(const i of [0,1,2,3,4,5,6,7,8,9,10,11,12]){
      const a=3.5+i*.197,u=x+Math.sin(a)*25.9,v=z+Math.cos(a)*17.9;
      const h=height(u,v);
      if(kit.dry(u,v)<3.3)continue;
      const yaw=Math.atan2(Math.sin(a)*.6,Math.cos(a));
      add('block',u,h+.68,v,3.62,2.69,3.27,shade(stone,.67+.41*random()),yaw);
      add('block',u,h+2,v,3.89,.23,3.47,lime,yaw);
      for(const s of sides){
        add('joinery',u+s*1.64*Math.sin(yaw),h+1.1,v+s*1.64*Math.cos(yaw),.85,1.48,.1,shadow,yaw);
        add('block',u+s*1.74*Math.cos(yaw),h+2.19,v-s*1.74*Math.sin(yaw),.17,.41,3.46,stone,yaw);
      }
      if(i%3)add('dome',u,h+2.07,v,2.4,2,2.38,i%2?'#b05528':'#579085');
    }
    return {...plan,paths:[['road',[[19,27],[23,37],[28,43],[34,48],[44,50],[53,50]],1.24,0,'#d4b286']]};
  }
};

// An illustrative city silhouette on the early chart. It supplies no printed
// street names, room labels, visit evidence or later changes to the skyline.
export const kingsLanding:SiteArchitecture={
  build(plan,kit){
    const {add,height,dry}=kit,random=seedStream();
    const brick='#ae5536',pale='#d6b486';
    const blocks:Point[]=[[23,30],[31,18],[46,14],[62,18],[70,26],[71,41],[66,53],[58,60],[40,64],[23,60],[15,50],[15,38]];
    for(let i=0;i<blocks.length;i++){
      const a=blocks[i],b=blocks[(i+1)%blocks.length];
      const steps=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.4);
      const sample=(k:number):Point=>[a[0]+(b[0]-a[0])*k/steps,a[1]+(b[1]-a[1])*k/steps];
      for(let k=0;k<steps;k++){
        if(i===8&&Math.abs(k-steps*.5)<=1)continue;
        const p=sample(k),q=sample(k+1),lo=Math.min(height(...p),height(...q))-.39,top=Math.max(height(...p),height(...q))+2.33;
        along(kit,p,q,(lo+top)*.5,top-lo,.78,'#bd9972');
        along(kit,p,q,top,.22,.91,pale);
        along(kit,p,sample(k+.53),top+.3,.51,.51,'#d1ab7f');
      }
      lantern(kit,a,height(...a)-.5,2.46,4.2,pale,'walk');
    }
    const pieces=plan.pieces.slice(),paths=plan.paths.slice();
    const street:Point[]=[[5,52],[15,49],[23,51],[36,54],[50,49],[55,45],[59,45]];
    paths.push(['road',street,1.53,0,'#d0ad7c']);
    paths.push(['road',[[40,63],[39,46],[40,26],[45,15]],1.43,0,'#cfac7b']);
    // Fan narrow frontages around the two hills, leaving a lane between
    // the ridge of the citadel and the larger mass of the lower town.
    for(let row=0;row<11;row++){
      const v=20+row*3.93;
      const half=25*Math.sqrt(1-((v-40)/24)**2);
      for(let u=44-half+random()*1.57;u<44+half-1.25;u+=2.91+random()*.6){
        const z=v+.66*Math.sin(u*.27+row*.52),y=height(u,z);
        if(dry(u,z)<2.3||y<.67||Math.abs(u-39.7)<2.05||
          Math.hypot(u-36,z-30)<7.49||Math.hypot(u-61,z-39)<10.26||
          Math.abs(z-(67-u*.384))<1.63||z>58&&u>56)continue;
        const w=2.1+random()*.67,h=1.89+random()*2.18;
        const yaw=.25*Math.sin(.238*u+.43*row)+random()*.13;
        add('block',u,y+.4*h,z,w,h+.46,2.93,shade(random()<.61?pale:'#e5cca1',.65+.45*random()),yaw);
        const top=y+.9*h+.23,red=['#a33c25','#b55733','#713421','#864127','#434646'][Math.floor(random()*5)];
        add('joinery',u,top,z,w+.21,.18,3.14,'#5e3928',yaw);
        if(random()<.48){
          add('plaster',u,top-.83,z,w,1.69,2.93,'#dbbe94',yaw);
          add('gable',u,top+.39,z,w+.33,1.21,3.29,red,yaw);
        }else add('hip',u,top+.51,z,w+.36,1.23,3.26,red,yaw);
        for(const s of sides){
          const px=u+1.47*s*Math.sin(yaw),pz=z+1.47*s*Math.cos(yaw);
          for(const sign of sides){
            add('joinery',px+sign*w*.24*Math.cos(yaw),top-.69,pz-sign*w*.24*Math.sin(yaw),.39,.69,.13,shadow,yaw);
          }
          add('joinery',u+s*w*.5*Math.cos(yaw),top-.73,z-s*w*.5*Math.sin(yaw),.13,.78,.57,shadow,yaw);
        }
        if(random()<.44)add('block',u+.63,top+.9,z-.5,.33,1.6,.33,'#946049');
      }
    }
    // Dark spires on the red hill, a pale dome above the western roofs.
    const x=61,z=39,y=height(x,z);
    add('block',x,y+1.77,z,14.69,5.11,11.54,'#95482e');
    add('block',x,y+4.24,z,15.3,.37,12.03,'#db8651');
    add('block',x+1,y+7.34,z-1,8.79,6.32,6.27,brick);
    add('hip',x+1,y+11.6,z-1,9.1,2.59,6.72,'#433934');
    for(let i=-2;i<=2;i++){
      const u=x+2.01*i;
      portal({...kit,height:()=>y+4.41},u,z+3.27,0,2.02,2.49,1.81,1.36,'#cd6e44');
      add('hip',u,y+8.01,z+3.27,2.24,1.12,2.86,'#683b32');
      for(const s of sides){
        add('block',u,y+1.4,z+5.76*s,.5,5,.74,'#bc623a');
        add('joinery',u+.73,y+2.89,z+5.76*s,.43,1.42,.25,shadow);
      }
    }
    for(const s of sides){
      for(let i=-2;i<=2;i++){
        add('block',x+7.37*s,y+1.73,z+1.82*i,.97,5.77,.61,'#c46b42');
        add('joinery',x+7.37*s,y+2.91,z+1.82*i+.8,.19,.93,.45,shadow);
      }
      add('block',x+6.96*s,y+4.63,z,1.3,.89,9.54,'#ad5937');
    }
    for(let j=0;j<15;j++){
      const h=4.4-j*.28;
      add('block',x-1.1,y+h*.5-.14,z+5.81+j*.32,2.64,h+.28,.44,'#d49068');
    }
    for(const s of sides){
      lantern(kit,[x+6.27*s,z+4.8],y,2.8,8.7,brick,'walk');
      lantern(kit,[x+6.33*s,z-4.6],y,3.15,10.1,brick,'slate');
      lantern(kit,[x+3.64*s,z+1.15],y+3.87,2.47,8.8,brick,'slate');
    }
    lantern(kit,[x+1,z-2.34],y+4,2.84,11.5,'#c4603d','slate');
    for(let i=-3;i<=3;i++)add('joinery',x+1+i*1.08,y+8.49,z+2.16,.57,2.36,.1,shadow);
    for(let i=0;i<7;i++){
      const a=i*tau/7;
      pieces.push(['spire',36+4.79*Math.sin(a),30+4.79*Math.cos(a),1.86,1.86,7.59,0,'#ead6b4']);
    }
    pieces.push(['dome',36,30,8.27,8.27,11.3,0,'#e8d3b9']);
    for(const x of [25,32,43,51,58,64,69]){
      quay(kit,x,53,x%3+4.25);
      const z=x<51?65:61;
      if(dry(x,z)>1.8)pieces.push(['house',x,z,4.6,2.6,2.72,-7,'#87503b']);
    }
    return {...plan,colors:{...plan.colors,roof:'#678582'},pieces,paths};
  },
};
