// A repeating sheet of original brush impressions. The same texture can
// serve map, transition and close terrain without noise loops per pixel.
// R is dry brush, G is forest light, B is brushed waves, A is a tooth mask.
export function cutBlock(size=512){
  const data=new Uint8ClampedArray(size*size*4);
  let state=17267;
  const roll=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296;
  for(let i=0;i<data.length;i+=4){
    data[i]=127;data[i+1]=59;data[i+2]=112;data[i+3]=roll()*255;
  }
  const touch=(x:number,y:number,w:number,h:number,skew:number,ink:number,channel:number,load:number)=>{
    const r=Math.ceil(w+h*Math.abs(skew));
    for(let j=Math.floor(y-h);j<=y+h;j++){
      const v=(j-y)/h;
      for(let i=Math.floor(x-r);i<=x+r;i++){
        const u=(i-x-skew*(j-y))/w,d=1-u*u-v*v;
        if(d<=0)continue;
        const k=4*(((j+size)%size)*size+(i+size)%size)+channel;
        data[k]+=(ink-data[k])*load*Math.min(1,d*2.8);
      }
    }
  };
  for(const span of [32,15,6,2]){
    for(let i=0;i<2.7*size*size/(span*span);i++){
      touch(roll()*size,roll()*size,span*(.4+roll()),span*.47,(roll()-.6)*1.6,
        (roll()>.52?236:20)+15*roll(),0,.19+roll()*.36);
    }
  }
  for(let i=0;i<size*size/63;i++){
    const x=roll()*size,y=roll()*size,r=3.1+roll()*6.8;
    touch(x,y,r,.4+roll()*1.1,-2,140+roll()*115,2,.7);
    touch(x-1,y+1.8,r*.76,.84,-2,52,2,.42);
  }
  // Draw a tile of overlapping, irregular crowns in depth order. Their
  // shadows fall to the southeast. Stagger the stands to avoid orchard rows.
  const trees=Array.from({length:Math.ceil(size*size/91)},()=>({
    x:roll()*size,y:roll()*size,r:4+roll()*5.9, evergreen:roll()<.38,
  })).sort((a,b)=>a.y-b.y);
  for(const {x,y,r,evergreen} of trees) {
    const deep=50+roll()*38,lit=148+roll()*87;
    touch(x+r*.34,y+r*.61,r*1.31,r*1.12,.18,3,1,.97);
    if(evergreen){
      for(let t=0;t<3;t++){
        const w=r*(.83-t*.19),v=y-r*(.12+t*.56);
        touch(x,v,w,r*.8,0,deep*.6,1,1);
        touch(x-.31*w,v-r*.19,w*.52,r*.52,-.23,lit*.87,1,.92);
      }
      touch(x-.12*r,y-1.63*r,.19*r,.53*r,-.1,230,1,.88);
    } else {
      for(let l=0;l<5;l++){
        const u=x+Math.cos(l*2.4)*r*.48,v=y+Math.sin(l*2.4)*r*.41;
        touch(u,v,.69*r,.76*r,.05,deep,1,.96);
        touch(u-r*.2,v-r*.29,.45*r,.37*r,-.4,lit,1,.9);
      }
      touch(x-r*.41,y-r*.68,r*.27,r*.16,-.4,255,1,.87);
    }
  }
  return new Uint8Array(data.buffer);
}

export const chartGrain=/* glsl */`
  uniform sampler2D blockPrint;
  vec3 inkWash(vec3 colour,vec2 uv,float local,vec4 keys){
    vec2 p=vec2(uv.x,1.-uv.y)*vec2(1000.,600.);
    float footprint=length(fwidth(p))*coastPixelRatio;
    float visible=1.-smoothstep(.6,1.,keys.b);
    // Use the source-space position of each stroke. Smaller brush marks
    // come forward on approach while the chart canopy yields to 3D trees.
    vec4 a=texture2D(blockPrint,p/83.);
    vec4 b=texture2D(blockPrint,mat2(.61,.79,-.79,.61)*p/36.);
    vec4 c=texture2D(blockPrint,p/10.);
    vec4 grove=texture2D(blockPrint,p/157.+(a.rr-.5)*.007);
    float tone=(a.r-.5)*.46+(b.r-.5)*.23+(c.r-.5)*.11+(a.a-.5)*.055;
    vec3 land=colour*(1.+tone*(.88-.34*local));
    land+=vec3(.035,.031,.012)*tone;
    // Read a shadow on the field side of the canopy edge. Only stamp
    // individual crowns when a branch spans enough pixels to be legible.
    float stand=keys.a;
    float backing=texture2D(coastField,sheetUV(uv+vec2(-.002,.003))).a;
    float wash=smoothstep(.08,.83,stand+.28*(grove.r-.5)+.16*(b.r-.5));
    float woods=wash*(1.-local);
    float detail=smoothstep(.02,.18,footprint);
    float crown=(grove.g-.34)*1.52+(b.g-.36)*.19+(a.g-.35)*.38;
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
