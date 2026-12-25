import {portal,shade,type Masonry,type SiteArchitecture} from '../../assets/architecture/structure.ts';
import type {SitePlan} from '../../engine/series/site-plan.ts';
import type {Vertex} from '../../assets/architecture/facades.ts';
import {turret} from '../../assets/architecture/turret.ts';

const tau=2*Math.PI;
const bronze=0x4a786b,verdigris=0x668e77,dark=0x2b4540,rim=0x91a284,brass=0xba9961;
type Level=[u:number,y:number,v:number,rx:number,rz:number];

// Local front faces the open sea. The two feet have independent sills on
// the charted islands. Nothing joins their plinths across the passage.
function titan({ground,add,height}:Masonry,[,x,z,w,d,h,turn=0]:SitePlan['pieces'][number]){
  const yaw=-turn*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  const at=(u:number,v:number):[number,number]=>[x+c*w*u+s*d*v,z-s*w*u+c*d*v];
  const base=Math.max(height(...at(-.36,0)),height(...at(.36,0)));
  const p=(u:number,y:number,v:number):Vertex=>{
    const [a,b]=at(u,v);
    return [a,base+h*y,b];
  };
  function loft(levels:Level[],ink:number,n=16){
    const ring=([u,y,v,rx,rz]:Level,i:number)=>p(u+rx*Math.sin(i*tau/n),y,v+rz*Math.cos(i*tau/n));
    for(let j=1;j<levels.length;j++){
      const a=levels[j-1],b=levels[j];
      for(let i=0;i<n;i++){
        const first=shade('#'+ink.toString(16),.73+.13*Math.sin(i*5.62)).getHex();
        ground.shadedPanel(first,ink,ring(a,i),ring(a,i+1),ring(b,i+1),ring(b,i));
      }
    }
    for(const edge of [levels[0],levels.at(-1)!]){
      const center=p(edge[0],edge[1],edge[2]);
      for(let i=0;i<n;i++)ground.panel(ink,center,ring(edge,i),ring(edge,i+1));
    }
  }
  for(const sign of [-1,1]){
    const u=.36*sign,v=sign*.031;
    const lo=(height(...at(u,0))-base-.56)/h;
    loft([[u,lo,v,.104,.309],[u,.022,v,.107,.31],[u,.039,v,.098,.28]],0x505752,8);
    loft([[u,.039,v+.051,.07,.218],[u,.066,v+.046,.062,.19],[u,.099,v,.043,.12],
      [.304*sign,.182,v-.022,.074,.138],[.247*sign,.269,v,.063,.124],
      [.22*sign,.292,v+.026,.071,.136],[.146*sign,.397,0,.099,.166],[.112*sign,.479,0,.094,.162]],bronze);
    loft([[.258*sign,.236,v,.078,.16],[.246*sign,.252,v,.078,.158]],rim);
    loft([[.224*sign,.272,v+.11,.071,.068],[.219*sign,.311,v+.084,.059,.06]],verdigris);
    for(let j=0;j<3;j++){
      const a=.339-.056*j;
      loft([[sign*a,.101+.073*j,v,.065,.138],[sign*(a-.005),.116+.073*j,v,.066,.14]],dark);
    }
  }
  loft([[0,.424,0,.218,.278],[0,.51,0,.137,.223],[0,.607,0,.163,.229],
    [0,.707,0,.235,.286],[0,.765,0,.201,.239],[0,.781,0,.086,.157],[0,.862,0,.073,.132]],bronze,24);
  for(let j=0;j<26;j++){
    const pleat=(i:number,r:number,y:number)=>p(r*Math.sin(i*tau/26),y,r*1.54*Math.cos(i*tau/26));
    const y=.377+.036*Math.cos(j*tau/13)**2;
    ground.shadedPanel(j%2?dark:bronze,verdigris,pleat(j,.264,y),pleat(j+.92,.264,y),
      pleat(j+.92,.159,.502),pleat(j,.159,.502));
  }
  for(const y of [.497,.536])loft([[0,y,0,.167,.255],[0,y+.017,0,.161,.244]],rim,24);
  // Layered pauldrons, shield arm and upraised sword arm.
  for(const sign of [-1,1]){
    loft([[sign*.215,.686,0,.09,.183],[sign*.215,.747,0,.104,.21],
      [sign*.215,.793,0,.08,.175],[sign*.202,.807,0,.037,.115]],verdigris);
    loft([[sign*.215,.691,0,.096,.211],[sign*.215,.711,0,.107,.222]],rim);
  }
  loft([[.215,.744,0,.064,.147],[.296,.609,.138,.062,.129],[.316,.596,.25,.052,.092],
    [.322,.636,.382,.051,.093]],bronze);
  loft([[-.21,.694,0,.078,.172],[-.34,.803,.025,.073,.162],[-.399,.849,.084,.056,.129],
    [-.473,.926,.159,.068,.136],[-.536,.996,.21,.043,.095]],bronze);
  loft([[-.446,.889,.141,.081,.16],[-.462,.907,.153,.081,.16]],rim);
  loft([[-.557,.973,.215,.066,.132],[-.565,1.035,.244,.054,.124]],verdigris,9);
  loft([[-.506,.941,.18,.021,.051],[-.621,1.07,.279,.021,.05]],brass,8);
  loft([[-.615,1.065,.27,.045,.078],[-.677,1.126,.31,.036,.057],[-.718,1.168,.36,.015,.043]],rim,6);
  add('joinery',...p(-.61,1.064,.285),.203*w,.028*h,.098*d,'#a48959',yaw,.52);
  const shield=(a:number,r:number,lift:number)=>p(.327+r*Math.cos(a),.588+r*w/h*Math.sin(a),.473+.5*r*Math.cos(a)+lift);
  for(let j=0;j<32;j++){
    const a=j*tau/32,b=(j+1)*tau/32;
    ground.panel(dark,shield(a,.205,0),shield(b,.205,0),shield(b,.205,-.067),shield(a,.205,-.067));
    for(const [r,q,u,v,ink] of [[.205,.184,0,.006,rim],[.184,.068,.006,.07,bronze],[.068,.022,.07,.147,brass]]){
      ground.shadedPanel(dark,ink,shield(a,r,u),shield(b,r,u),shield(b,q,v),shield(a,q,v));
    }
    ground.panel(brass,shield(a,.022,.147),shield(b,.022,.147),shield(0,0,.156));
  }
  loft([[0,.804,.04,.045,.115],[0,.86,.045,.088,.193],[0,.931,.016,.099,.207]],dark);
  loft([[0,.884,0,.115,.251],[0,.905,0,.121,.259],[0,.963,0,.093,.208],[0,.994,0,.041,.106]],verdigris);
  for(const sign of [-1,1]){
    loft([[sign*.073,.808,.149,.028,.041],[sign*.083,.898,.141,.037,.102]],bronze,8);
    loft([[sign*.072,.935,0,.042,.121],[sign*.125,.99,-.06,.026,.081],[sign*.129,1.022,-.096,.006,.021]],rim,7);
    add('joinery',...p(sign*.042,.876,.224),w*.04,.34,.21,'#fac475',yaw);
  }
  loft([[0,.842,.241,.018,.044],[0,.911,.221,.013,.031]],rim,6);
}

export const braavos:SiteArchitecture={
  build(plan,kit){
    const pieces=plan.pieces.filter(piece=>{
      const [kind,x,z,w,d,h]=piece;
      if(kind==='statue')titan(kit,piece);
      else if(kind==='tower')turret(kit,x,z,w,h,'#a1ac99',undefined);
      else if(kind==='dome'){
        const y=kit.height(x,z);
        for(let i=0;i<10;i++){
          const a=i*tau/10,u=x+Math.sin(a)*w*.48,v=z+Math.cos(a)*w*.48;
          portal({...kit,height:()=>y-.24},u,v,a,w*.32,.63,h*.32,h*.26,'#d6cdad');
        }
        kit.add('round',x,y+h*.582,z,w*1.08,.25,w*1.08,'#ccc19c');
        // The two taller domes take ribs and a lantern, while the
        // lower drums across the bridges keep a continuous copper skin.
        if(h>w){
          const rib=(angle:number,t:number):Vertex=>[
            x+w*.541*Math.sin(angle)*Math.cos(t),y+.03+h*(.59+.397*Math.sin(t)),
            z+d*.541*Math.cos(angle)*Math.cos(t)];
          for(let j=0;j<12;j++){
            const a=tau*j/12;
            for(let k=0;k<8;k++){
              const t=k*.18,b=t+.18;
              kit.ground.panel(brass,rib(a,t),rib(a+.049,t),rib(a+.049,b),rib(a,b));
            }
          }
          kit.add('round',x,y+h,z,w*.18,h*.18,w*.18,'#eee1b9');
          kit.add('peak',x,y+h*1.15,z,w*.24,h*.16,w*.24,'#387269');
        }
        return true;
      }else return true;
      return false;
    });
    const groups:SitePlan['groups']=plan.groups?.map(([kind,outline,count,size,tint],i)=>
      kind==='house'?[i%2?'rowhouse':'house',outline,count+3,size*.68,
        ['#66483d','#587068','#73584a','#446460'][i%4]]:[kind,outline,count,size,tint]);
    return {...plan,pieces,groups,colors:{...plan.colors,roof:'#428182'}};
  },
};
