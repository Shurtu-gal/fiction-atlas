import {portal,type SiteArchitecture} from '../../assets/architecture/structure.ts';
import {turret} from '../../assets/architecture/turret.ts';

const limestone='#d4d1bc',eave='#33464c',copper='#437575',wood='#593e2e';

// Keep the surveyed walls and the two gate lanes. The beacon occupies the
// paired tower and light anchors on the north side of the harbour castle.
export const teirm:SiteArchitecture={
  finishes:{roof:'roof-slate'},
  build(plan,kit){
    const {height,add}=kit;
    for(const [x,z,yaw,width] of [[41,52.5,Math.PI/2,6.11],[62.5,68,0,6.34]]){
      const y=portal(kit,x,z,yaw,width,2.41,2.83,2.34,limestone);
      add('block',x,y+.58,z,width,1.16,2.43,limestone,yaw);
      add('hip',x,y+1.81,z,width+.39,1.67,2.81,copper,yaw);
    }
    const pieces=plan.pieces.filter(([kind,x,z,w,d,h])=>{
      const base=height(x,z);
      if(kind==='keep'){
        const top=base+h*.87;
        add('block',x,(base+top-1.24)*.5,z,w,top-base+1.24,d,limestone);
        add('block',x,top,z,w+.58,.44,d+.55,'#dfd8c9');
        add('hip',x,top+1.47,z,w+.5,2.7,d+.62,eave);
        for(let i=-3;i<=3;i++){
          const u=x+i*1.76;
          add('joinery',u,top-1.74,z+d*.5,.73,1.76,.19,eave);
          add('block',u,top-2.74,z+d*.5,.95,.21,.54,'#e5dac5');
          const arch=portal(kit,u,z+d*.5+.51,0,1.77,1.48,2.26,1.51,'#c2bca6');
          add('block',u,arch+.22,z+d*.5+.51,1.79,.46,1.77,limestone);
        }
      }else if(kind==='tower'){
        if(x===81&&z===22){
          if(w<4)return false;
          const top=turret(kit,x,z,w*.82,h-1,limestone,undefined);
          add('round',x,top+1.29,z,2.75,2.53,2.75,'#ffd893');
          for(let i=0;i<8;i++){
            const a=i*Math.PI/4;
            add('joinery',x+1.52*Math.sin(a),top+1.39,z+1.52*Math.cos(a),.19,2.81,.19,wood,a);
          }
          add('peak',x,top+3.58,z,4.51,2.22,4.51,copper);
          add('joinery',x,top+4.78,z,.12,1.92,.12,'#d39a42');
        }else turret(kit,x,z,w,h,limestone,h>9?copper:undefined,.77);
      }else return true;
      return false;
    });
    return {...plan,pieces};
  }
};
