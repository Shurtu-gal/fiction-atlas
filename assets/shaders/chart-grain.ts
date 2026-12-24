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
  // Scatter trees in rows from the distant bank to the foreground. Dark
  // outer rims, overlapping lobes and a small upper left highlight.
  for(let row=0;row<size;row+=8)for(let col=0;col<size;col+=9){
    if(roll()<.12)continue;
    const x=col+roll()*8,y=row+roll()*6,r=4.3+roll()*4.5,m=roll()*43;
    touch(x+1,y+2,r*1.22,r*1.17,.2,12,1,.9);
    for(let l=0;l<6;l++){
      const u=x+Math.cos(l*2.4)*r*.5,v=y+Math.sin(l*2.4)*r*.41;
      touch(u,v,.69*r,.76*r,.05,88+m+roll()*50,1,.93);
      touch(u-r*.17,v-r*.24,.48*r,.42*r,-.45,138+m+roll()*52,1,.91);
    }
    touch(x-r*.41,y-r*.68,r*.33,r*.2,-.4,255,1,.84);
  }
  return new Uint8Array(data.buffer);
}

export const chartGrain=/* glsl */`
  uniform sampler2D blockPrint;
  vec3 inkWash(vec3 colour,vec2 uv,float local){
    vec2 p=vec2(uv.x,1.-uv.y)*vec2(1000.,600.);
    vec4 keys=texture2D(coastField,uv);
    float footprint=length(fwidth(p))*coastPixelRatio;
    float visible=1.-smoothstep(.1,.7,keys.b);
    // Use the source-space position of each stroke. Smaller brush marks
    // come forward on approach while the chart canopy yields to 3D trees.
    vec4 a=texture2D(blockPrint,p/83.);
    vec4 b=texture2D(blockPrint,mat2(.61,.79,-.79,.61)*p/36.);
    vec4 c=texture2D(blockPrint,p/10.);
    float tone=(a.r-.5)*.47+(b.r-.5)*.31+(c.r-.5)*.22+(a.a-.5)*.09;
    float woods=keys.a*(1.-local);
    float branch=(a.g-.5)*.86+(b.g-.5)*.84;
    vec3 land=colour*(1.+tone*(.92-.48*local));
    land+=vec3(.023,.021,.005)*tone;
    float crown=mix(-.04,branch,smoothstep(.03,.18,footprint));
    land=mix(land,land*vec3(.64,.94,.82)*(1.+crown)
         +vec3(.065,.074,.023)*max(0.,crown),woods);
    vec3 sea=colour*(1.+(a.b-.5)*.42+(c.b-.5)*.18+tone*.35);
    return mix(colour,max(vec3(.001),mix(sea,land,keys.g)),visible);
  }
`;
