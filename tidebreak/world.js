/* Tidebreak | the archipelago. All maps are generated locally from a periodic field.
   Positive distance means flight along -Z. Only the small local offset goes to GLSL. */
(function (T) {
  'use strict';
  const LOOP = 4096, TILE = 512, SEA = 640, TAU = Math.PI * 2;
  const clamp = a => Math.max(0, Math.min(1, a));
  const smooth = a => a * a * (3 - 2 * a);
  const mix = (a, b, k) => a + (b - a) * k;
  const wrap = a => a - LOOP * Math.floor(a / LOOP);
  const vec = (r,g,b) => new T.Vector3(r,g,b);
  function texture(bytes, w, h) {
    const image = new T.DataTexture(bytes, w, h, T.RGBAFormat);
    image.wrapS = image.wrapT = T.RepeatWrapping;
    image.minFilter = T.LinearMipmapLinearFilter;
    image.magFilter = T.LinearFilter;
    image.generateMipmaps = image.needsUpdate = true;
    return image;
  }
  function maps() {
    let seed = 294713;
    function rand() {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const field = Float32Array.from({length:65536}, rand);
    function noise(x, z, mask=255) {
      let i = Math.floor(x), j = Math.floor(z);
      const u = smooth(x-i), v = smooth(z-j);
      const a = i & mask, b = (i+1) & mask, c = (j & mask)<<8, d = ((j+1) & mask)<<8;
      return mix(mix(field[c+a],field[c+b],u),mix(field[d+a],field[d+b],u),v);
    }
    // Red contains cloud mass, green its billows, blue/alpha the two slopes of
    // a tileable wave field. Blending rotated samples breaks grid alignment.
    const surface = new Uint8Array(256*256*4), hills = new Float32Array(65536);
    for(let i=0;i<65536;i++) {
      const x=i&255, z=i>>8;
      const a=noise(x/32,z/32,7), b=noise(x/16,z/16,15),
        c=noise(x/8,z/8,31), d=noise(x/4,z/4,63), e=noise(x/2,z/2,127), f=field[i];
      surface[i*4] = 255*clamp((.49*a+.25*b+.136*c+.069*d+.036*e+.019*f-.5)*1.32+.5);
      surface[i*4+1] = 255*(.48*c+.26*d+.15*e+.11*f);
      hills[i] = c+.61*d+.25*e+.1*f;
    }
    for(let i=0;i<65536;i++) {
      const j=i&65280;
      surface[i*4+2] = 255*clamp(.5+.8*(hills[j+((i-1)&255)]-hills[j+((i+1)&255)]));
      surface[i*4+3] = 255*clamp(.5+.8*(hills[(i-256)&65535]-hills[(i+256)&65535]));
    }
    // Each promontory has its own aspect and strike. Broad saddles behind the
    // exposed headlands split the skyline into several distinct depths.
    const sites = [[],[]];
    for(let s=0;s<2;s++) {
      let z=90+s*230;
      while(z<LOOP){
        const x=228+rand()*120, w=x-85-rand()*65;
        const length=115+rand()*247, tilt=rand()-.5;
        sites[s].push([x,z,w,length,48+rand()*51,tilt]);
        sites[s].push([x+136,z+90,142+rand()*82,195+rand()*162,65+rand()*71,tilt]);
        if(rand()<.75)sites[s].push([x-107,z-length,61+rand()*53,36+rand()*124,30+rand()*21,tilt]);
        z+=length+173+rand()*190;
      }
    }
    function height(side,x,z) {
      if(x<=82)return -44;
      const sx=x+side*930;
      const f=noise(sx/128,z/128,31)-.5, m=noise(sx/32,z/32,127)-.5;
      const coast=noise((sx+86)/256,z/256,15)-.5;
      let value=-68;
      for(const site of sites[side]) {
        const dz=wrap(z-site[1]+2048)-2048;
        if(Math.abs(dz)>site[3]*1.65) continue;
        const u=(x-site[0]+f*46+m*18+dz*site[5])/site[2], v=(dz+f*38)/site[3];
        const r=u*u+v*v;
        value=Math.max(value, site[4]*(.96-r*.69-r*r*.24));
      }
      const range=55+coast*167+f*34;
      value=Math.max(value-25,range-(545-x)*.52-Math.max(0,x-545)*.82);
      const crag=noise(sx/16,z/16)-.5, grit=noise(sx/8,z/8)-.5;
      const fault=Math.abs(noise(sx/64+coast,z/64,63)-.5);
      value+=f*20+m*11+crag*7+grit*4-fault*22+coast*23;
      value+=Math.sin(value*.32+f*2.4)*1.92;
      value=Math.min(value,(x-82)*.94-11+f*9+crag*5);
      if(value<3)value=3+(value-3)*.52;
      return Math.max(-44,value)*(.81+.19*smooth(clamp((x-170)/275)));
    }
    const bath=new Uint8Array(128*1024*4), grids=[];
    for(let s=0;s<2;s++) {
      const grid=new Float32Array(129*1024); grids.push(grid);
      for(let j=0;j<1024;j++) for(let i=0;i<=128;i++) {
        const h=height(s,i*5,j*4);
        grid[j*129+i]=h;
        if(i<128)bath[(j*128+i)*4+s]=255*clamp(.5+h/88);
      }
    }
    // Canopy texture. Cellular tree crowns include a lit shoulder, an occluded
    // lee edge and underlying soil. The smaller scale also gives fractured granite.
    const canopy=new Uint8Array(256*256*4);
    for(let i=0;i<65536;i++){
      let x=(i&255)/8,z=(i>>8)/8, nearest=5, next=5, tone=0, slope=0;
      for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++){
        const ix=Math.floor(x)+k,iz=Math.floor(z)+j,seed=(ix&31)|((iz&31)<<8);
        const u=x-ix-field[seed],v=z-iz-field[seed+64],ds=u*u+v*v;
        if(ds<nearest){
          next=nearest;nearest=ds;tone=field[seed+128];slope=.55*u+.84*v;
        } else next=Math.min(next,ds);
      }
      canopy[i*4]=255*clamp(1-nearest*1.14+(field[i]-.5)*.19);
      canopy[i*4+1]=255*tone;
      canopy[i*4+2]=255*clamp(.5+slope*.80);
      canopy[i*4+3]=255*clamp((next-nearest)*2.34);
    }
    return { field: texture(surface,256,256), depth:texture(bath,128,1024), canopy:texture(canopy,256,256), grids };
  }
  const common = `
    uniform sampler2D fieldMap,canopyMap;
    uniform float clockSec, scrollOffset, lightning, relief;
    uniform vec3 sunDir, sunTint, horizon, zenith, cloudShade, deepWater, reef, vegetation, granite;
    uniform vec2 season;
    varying vec3 wp;
    vec3 haze(vec3 c,float d){
      float amount=1.-exp(-max(0.,d-45.)*(.00128+.00042*season.y));
      vec3 mist=mix(horizon*vec3(.62,.73,.79)+vec3(.018,.045,.10),horizon,smoothstep(.37,.98,amount));
      return mix(c,mist,amount);
    }
    vec3 skyBase(vec3 ray) {
      float k=max(0.,ray.y);
      float l=max(0.,dot(ray,sunDir));
      vec3 color=mix(horizon,zenith,1.-exp(-k*4.34));
      color+=sunTint*(.124*pow(l,10.)+.18*pow(l,180.));
      return color;
    }
  `;
  const skyVertex = `
    varying vec3 wp;
    void main(){
      wp=position;
      vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position=p.xyww;
    }`;
  const skyFragment=common+`
    // Puffy anvil bases with smaller sunlit lobes. Two vertical cloud banks
    // behind the high cirrus drift independently rather than stretching at zenith.
    vec3 bank(vec3 bg,vec2 uv,float ht,float pre,float sun,float scale) {
      vec2 warp=texture2D(fieldMap,uv*1.93).rg-.5;
      uv+=warp*.027;
      vec2 macro=texture2D(fieldMap,vec2(uv.x*.83,uv.y*.58)).rg;
      vec2 wisps=texture2D(fieldMap,uv*4.17).rg;
      float detail=texture2D(fieldMap,uv*13.16).r-.5;
      vec3 puff=texture2D(canopyMap,uv*1.04+warp*.011).rgb;
      float billow=sqrt(max(0.,puff.x))-.7;
      float cloud=macro.x*.89+macro.y*.16+.20*billow+(wisps.x-.5)*.158;
      float shape=cloud-ht*.18+season.y*.056+detail*.057;
      float cover=smoothstep(pre-.03,pre+.06,shape)*smoothstep(-.08,.13,ht)*(1.-smoothstep(.65,1.17,ht));
      float left=texture2D(fieldMap,(uv+vec2(.009,.024))*vec2(.83,.58)).r;
      float bright=clamp(.33+ht*.66+(macro.x-left)*.94+(puff.b-.5)*.16,0.,1.);
      vec3 base=mix(cloudShade,mix(vec3(1.),sunTint,.78),bright);
      float edge=1.-smoothstep(pre-.05,pre+.095,shape);
      base+=sunTint*(.069*wisps.g+.152*edge+.107*sun+.049*detail);
      base+=lightning*vec3(.45,.55,.71)*puff.x;
      return mix(bg,base,cover*scale);
    }
    void main(){
      vec3 ray=normalize(wp);
      float h=max(0.,ray.y);
      float l=max(0.,dot(ray,sunDir));
      vec3 sky=skyBase(ray);
      float r=length(ray-sunDir);
      float sun=1.-smoothstep(.012,.015,r);
      vec2 uv=ray.xz*(.153/(h+.096))+vec2(clockSec*.00079,.24);
      vec2 cir=texture2D(fieldMap,vec2(uv.x*.31,uv.y*1.75)).rg;
      sky=mix(sky,sunTint*.65+horizon*.35,.31*smoothstep(.42,.89,cir.x*.57+cir.y*.43));
      float x=atan(ray.x,-ray.z);
      float nearSun=pow(l,19.);
      sky=bank(sky,vec2(x*.32+clockSec*.00091+.126,h*.76+.035), (h-.014)*5.8,.385,nearSun,.70);
      sky=bank(sky,vec2(x*.178+clockSec*.00129+.772,h*.39+.56), (h-.079)*2.55,.455,nearSun,.98);
      sky=bank(sky,vec2(x*.131+clockSec*.00197+.49,h*.25+.73), (h-.227)*2.18,.613,nearSun,.94);
      sky+=sunTint*(sun*1.2+.57*exp(-r*30.)+.058*pow(l,6.));
      sky=mix(horizon,sky,smoothstep(.001,.068,h));
      gl_FragColor=vec4(sky,1.);
    }`;
  const waterVertex = `
    varying vec3 wp;
    varying vec2 uvWorld;
    uniform float clockSec,scrollOffset;
    uniform vec2 season;
    void main(){
      vec3 p=position;
      vec2 uv=vec2(p.x,-p.z+scrollOffset);
      uvWorld=uv;
      float a=sin(dot(uv,vec2(.137,.17333983))+clockSec*1.66);
      float b=sin(dot(uv,vec2(-.225,.08283496))-clockSec*1.34);
      float c=sin(dot(uv,vec2(.051,.2929903))+clockSec*1.97);
      p.y=(a*.13+b*.16+c*.11)*(1.+season.y*.79);
      wp=p;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`;
  const waterFragment=common+`
    varying vec2 uvWorld;
    uniform sampler2D bathMap;
    void main(){
      vec3 ray=normalize(wp-cameraPosition);
      float d=distance(cameraPosition,wp);
      vec2 p=uvWorld;
      vec2 mapUV=vec2(abs(p.x)/640.,p.y/4096.)+vec2(.00390625,.00048828125);
      vec4 bath=texture2D(bathMap,mapUV);
      float shore=step(0.,p.x);
      // Mip levels at the zero meridian must not sample the opposite, inland
      // edge of the repeating bathymetry texture and leave phantom whitecaps.
      float shelf=smoothstep(49.,77.,abs(p.x))*(1.-smoothstep(544.,637.,abs(p.x)));
      float ledge=mix(bath.x,bath.y,shore)*shelf;
      vec2 w=vec2(clockSec*.013,clockSec*.005);
      vec4 swell=texture2D(fieldMap,p*vec2(.0048828125,.0078125)+w*.22,-.74);
      vec4 rip=texture2D(fieldMap,p*vec2(.0146484375,.03125)-w*.77,-.82);
      vec4 micro=texture2D(fieldMap,vec2(p.y*.0625,p.x*.033203125)+w*1.63,-.85);
      vec4 grain=texture2D(fieldMap,vec2(p.y*.125+p.x*.02734375,p.x*.053-p.y*.0546875)-w*2.15,-1.);
      vec2 slope=.23*(swell.ba-.5)+.25*(rip.ba-.5)+.26*(micro.ab-.5)+.23*(grain.ba-.5);
      slope+=vec2(.018,.022)*cos(dot(p,vec2(.137,.17333983))+clockSec*1.66);
      slope+=vec2(-.024,.012)*cos(dot(p,vec2(-.225,.08283496))-clockSec*1.34);
      slope*=1.+.48*season.y;
      vec3 normal=normalize(vec3(-slope.x,1.,slope.y));
      vec3 reflected=reflect(ray,normal);
      float fresnel=pow(clamp(1.+dot(normal,ray),0.,1.),3.);
      float depthMask=clamp(.05+.65*smoothstep(.10,.47,ledge)+.12*(swell.r-.5),0.,1.);
      float shoals=texture2D(fieldMap,p/256.).r;
      vec3 col=mix(deepWater,reef,clamp(depthMask+.23*(shoals-.5),0.,1.));
      col+=.055*(rip.g-.45)+.069*(swell.r-.5)+.061*(micro.r-.5);
      vec3 reflection=skyBase(reflected)*.82;
      reflection+=.085*smoothstep(.44,.81,swell.r);
      // Horizon and reflected capes darken the leeward side of the channel.
      vec2 shoreUV=mapUV+vec2(abs(reflected.x)*.126,-reflected.z*.023);
      vec2 cape=texture2D(bathMap,shoreUV).rg;
      float land=smoothstep(.54,.94,mix(cape.r,cape.g,shore)-reflected.y*.63);
      reflection=mix(reflection,granite*vec3(.44,.53,.58),land*.83);
      col=mix(col,reflection,.025+fresnel*.56);
      vec2 shadowPos=mapUV+vec2((shore-.5)*.086,.015);
      vec2 oc=texture2D(bathMap,shadowPos).rg;
      float shadow=smoothstep(.56,.93,mix(oc.r,oc.g,shore))*smoothstep(45.,90.,abs(p.x));
      col*=1.-.27*shadow;
      float align=max(0.,dot(reflected,sunDir));
      float gloss=.053*pow(align,63.)+.24*pow(align,470.)+2.92*pow(align,3100.);
      col+=sunTint*gloss*(1.-shadow*.91);
      float lap=ledge+.049*(rip.r-.5)+.036*(swell.g-.5);
      float line=sin(lap*92.-clockSec*2.25+swell.g*2.);
      float foam=smoothstep(.32,.53,lap+.035*line)*smoothstep(.26,.68,rip.g*.43+micro.r*.32+grain.g*.25);
      foam+=.37*smoothstep(.22,.49,lap)*smoothstep(.61,.97,line)*smoothstep(.27,.69,micro.r);
      foam+=smoothstep(.645-.04*season.y,.83,swell.g*.31+rip.r*.25+micro.g*.24+grain.r*.20);
      col=mix(col,vec3(.86,.971,1.)*mix(vec3(1.),sunTint,.33),min(1.,foam));
      float pile=mix(bath.b,bath.a,shore);
      col=mix(col,vec3(.83,.96,1.),.61*smoothstep(.17,.55,pile)*rip.r);
      col*=1.-.4*smoothstep(.46,.83,pile);
      col+=lightning*.2*fresnel;
      gl_FragColor=vec4(haze(col,d),1.);
    }`;
  const terrainVertex=`
    varying vec3 wp;
    varying vec3 nrm;
    varying vec2 landUV;
    attribute vec2 habitat;
    varying vec2 flora;
    uniform float relief;
    void main(){
      vec3 p=position; p.y*=relief;
      wp=(modelMatrix*vec4(p,1.)).xyz;
      nrm=vec3(normal.x,normal.y/relief,normal.z);
      landUV=vec2(p.x,-p.z);
      flora=habitat;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`;
  const terrainFragment=common+`
    varying vec3 nrm;
    varying vec2 landUV;
    varying vec2 flora;
    void main(){
      vec2 p=landUV;
      float h=wp.y;
      float d=distance(cameraPosition,wp);
      vec4 large=texture2D(fieldMap,p/256.);
      vec2 stone=vec2(p.x+p.y*.625,p.y*.5+h*.56);
      vec2 face=vec2(p.y+p.x*.125,h);
      float cliff=smoothstep(.43,.79,abs(nrm.x));
      vec4 veins=mix(texture2D(fieldMap,stone/64.,-.7),texture2D(fieldMap,face/64.,-.7),cliff);
      vec4 chips=mix(texture2D(fieldMap,stone/16.,-1.),texture2D(fieldMap,face/16.,-1.),cliff);
      float broken=.51*large.r+.29*veins.r+.20*chips.g;
      vec3 n=normalize(nrm+vec3(veins.b-.5,chips.a-.5,veins.a-.5)*1.16);
      float nd=dot(n,sunDir);
      float light=.62+.63*max(0.,nd)+.19*n.y;
      vec4 crowns=texture2D(canopyMap,(p+vec2(.38,.16)*h)/128.+.013*veins.rg,-.75);
      vec4 flakes=texture2D(canopyMap,face/80.,-.51);
      float canopy=clamp(.065+crowns.r*.65+crowns.b*.38+crowns.g*.48+crowns.a*.21,0.,1.52);
      float veg=smoothstep(.26,.74,n.y+(broken-.5)*1.25+crowns.r*.34)*smoothstep(3.,12.,h+4.*crowns.r);
      vec3 moss=vegetation*(.29+.95*large.g+.72*(veins.r-.5)+.61*(chips.r-.5))*canopy;
      moss+=vec3(.094,.046,-.023)*smoothstep(.53,.74,veins.x);
      vec3 rock=granite*(.30+1.13*broken+.42*(chips.g-.5)+.31*(flakes.b-.47)+.29*(flakes.a-.56));
      float layers=sin(h*1.19+large.r*16.+p.x*.09+veins.x*9.);
      rock*=.92+.043*layers+.105*veins.g;
      float beach=(1.-smoothstep(1.1,5.6,h+broken*2.))*smoothstep(.64,.91,n.y);
      rock=mix(rock,mix(vec3(.71,.67,.59),granite,.79*max(season.x,season.y)),beach*.61);
      vec3 col=mix(rock,moss,veg);
      if(flora.y>.5){
        vec4 brush=texture2D(canopyMap,(p+vec2(.39,.92)*h)*.046875,-.43);
        float leaves=dot(brush,vec4(.21,.32,.25,.22));
        float rim=abs(dot(n,normalize(cameraPosition-wp)));
        if(rim+leaves*.86<.465)discard;
        col=mix(vegetation,moss,.39)*(.39+leaves*1.17)*(1.+(flora.y-1.)*.31);
        col*=.86+.36*clamp(n.y+.23,0.,1.);
      }
      if(flora.y<-.5)col=rock*(.82-.19*flora.y);
      float snow=smoothstep(63.,88.,h+(broken-.5)*32.)*smoothstep(.22,.61,n.y+.28*(veins.r-.5));
      col=mix(col,vec3(.85,.92,1.),snow*season.y);
      col*=light*mix(vec3(.81,.89,1.),sunTint,.22+.62*max(0.,nd));
      col*=mix(vec3(.49,.62,.75),vec3(1.),flora.x);
      col+=vec3(.04,.055,.072)*(1.-flora.x);
      col*=.69+smoothstep(.25,3.5,h)*.31;
      float fault=abs(sin(p.y*.055223308+p.x*.12+h*.061+large.r*6.+veins.r*1.8));
      float lava=(1.-smoothstep(.036,.144,fault))+.38*(1.-smoothstep(.12,.55,fault));
      col+=season.x*vec3(.53,.155,.019)*lava*smoothstep(.55,.68,large.r)*smoothstep(.6,7.,h)*(.79+.21*sin(h*.23+clockSec*2.));
      col+=lightning*vec3(.14,.21,.32)*max(0.,n.y);
      gl_FragColor=vec4(haze(col,d),1.);
    }`;

  function grid(w,h,write,decorate) {
    const pos=[], nrm=[], idx=[];
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++) {
      write(i,j,pos,nrm);
      if(i===w||j===h)continue;
      const a=j*(w+1)+i,b=a+w+1;
      idx.push(a,a+1,b,b,a+1,b+1);
    }
    const g=new T.BufferGeometry();
    if(nrm.length) {
      // Permanently submerged faces never break the surface, even in storm swells.
      const top=[];
      for(let i=0;i<idx.length;i+=3){
        const a=idx[i],b=idx[i+1],c=idx[i+2];
        if(Math.max(pos[a*3+1],pos[b*3+1],pos[c*3+1])>-2)top.push(a,b,c);
      }
      if(decorate)decorate(pos,nrm,top,g);
      g.setIndex(top);
    } else g.setIndex(idx);
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    if(nrm.length)g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3));
    return g;
  }
  function seaGrid(){
    return grid(142,130,(i,j,p)=>{
      const x=(i-71)/71, z=j/130;
      p.push(106*x+2730*Math.pow(x,5),0,62-251*z-2600*Math.pow(z,5));
    });
  }
  function landGrid(side,part,g){
    const dir=side?1:-1;
    function read(i,j){return g[(j&1023)*129+i];}
    // Precompute soft terrain shadows once. The shadowed sides are lit mostly
    // by the sky and remain cooler than ridgelines in direct light.
    function decorate(pos,nrm,indices,geom){
      const habitat=[];
      for(let i=0;i<pos.length;i+=3){
        const x=Math.round(pos[i]/5),z=-pos[i+2]/4,h=pos[i+1];
        let occult=0;
        if(h>-4)for(let k=1;k<38;k=k<6?k+1:k+3){
          const ax=Math.abs(x+k);
          if(ax>128)break;
          occult=Math.max(occult,(read(ax,z+Math.round(k*2.41))-h)/(k*10.8));
        }
        habitat.push(1.-smooth(clamp((occult-.16)*4.2)),0);
      }
      let seed=7018+part*212+side*37;
      const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      function cluster(x,y,z,r,h,shade,type){
        const v=pos.length/3;
        const rot=random()*TAU;
        pos.push(x+(random()-.5)*r*.58,y+h,z+(random()-.5)*r*.58,x,y-r*1.42,z);
        nrm.push(0,1,0,0,-1,0);
        habitat.push(shade,type,shade*.53,type);
        for(let i=0;i<5;i++){
          const a=rot+i*TAU/5,cs=Math.cos(a),sn=Math.sin(a);
          pos.push(x+cs*r*(.68+random()*.57),y+(.047+random()*.34)*h,z+sn*r*(.71+random()*.59));
          nrm.push(cs,-.12,sn);
          habitat.push(shade*(.53+random()*.45),type);
          pos.push(x+cs*r*(.41+random()*.45),y+(.59+random()*.36)*h,z+sn*r*(.47+random()*.44));
          nrm.push(cs*.69,.71,sn*.69);
          habitat.push(shade,type);
          const k=v+2+i*2,m=v+2+((i+1)%5)*2;
          indices.push(v,k+1,m+1,v+1,m,k,k,m,m+1,m+1,k+1,k);
        }
      }
      geom.userData.terrainCount=indices.length;
      for(let i=0;i<1580;i++){
        const gx=2+random()*46,gz=random()*128,j=(gz|0)*87+(gx|0);
        const u=gx-(gx|0),v=gz-(gz|0);
        // Place roots on the same triangle actually used by the coastline.
        // Sampling a nearest grid vertex leaves detached crowns on steep shores.
        const forward=u+v<=1;
        const a=forward?j:j+88,b=j+1,c=j+87;
        const wb=forward?u:1-v,wc=forward?v:1-u,wa=1-wb-wc;
        const h=pos[3*a+1]*wa+pos[3*b+1]*wb+pos[3*c+1]*wc;
        if(h< -2.4||h>83)continue;
        const rock=h<4.1||nrm[3*a+1]<.53;
        if(rock&&h>4.1&&random()<.89)continue;
        const x=pos[j*3]+dir*u*5,z=pos[j*3+2]-v*4,shade=habitat[a*2];
        if(!rock&&Math.sin(x*.071+z*.053)+Math.sin(z*.042+Math.cos(x*.1))<-.86)continue;
        if(rock){
          const r=1.08+random()*3.2;
          cluster(x,h-1.2,z,r,r*(.56+random()*.82),shade,-.74-random()*.64);
        }else{
          const r=1.24+random()*1.82;
          cluster(x,h-.83,z,r,r*(1.01+random()*.68),shade,.59+random()*.87);
        }
      }
      geom.setAttribute('habitat',new T.Float32BufferAttribute(habitat,2));
    }
    return grid(86,128,(i,j,p,n)=>{
      const x=i<51?i+16:67+Math.floor((i-51)*1.71);
      const z=part*128+j;
      const y=read(x,z);
      p.push(dir*x*5,y,-z*4);
      const dx=(read(x+1,z)-read(x-1,z))*.1;
      const dz=(read(x,z+1)-read(x,z-1))*.125;
      const k=1/Math.hypot(dx,1,dz);
      n.push(-dir*dx*k,k,dz*k);
    },decorate);
  }

  // Offshore farms. A single batch holds all foundation piles, nacelles and
  // airfoils. Rotation is around the drive shaft, with fixed bases on the seabed.
  const farmVertex=`
    attribute vec3 paint;
    attribute vec4 tower;
    uniform float scrollOffset,clockSec;
    varying vec3 wp,tint,nrm;
    void main(){
      vec3 p=position,n=normal;
      if(tower.w>.5){
        float a=clockSec*(.88+.14*sin(tower.z))+tower.z*.03;
        mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
        p.xy=rot*p.xy;n.xy=rot*n.xy;
      }
      float b=-sign(tower.x)*.49;
      mat2 heading=mat2(cos(b),-sin(b),sin(b),cos(b));
      p.xz=heading*p.xz;n.xz=heading*n.xz;
      p+=vec3(tower.x,tower.y,180.-mod(tower.z-scrollOffset+180.,4096.));
      wp=p;tint=paint;nrm=n;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`;
  const farmFragment=common+`
    varying vec3 tint,nrm;
    void main(){
      float d=distance(cameraPosition,wp);
      vec3 col=tint*(.78+dot(nrm,sunDir)*.24)*mix(sunTint,vec3(1.),.33);
      gl_FragColor=vec4(haze(col,d),1.);
    }`;
  function windFarms(grids,bath,material) {
    const pos=[],nor=[],color=[],bases=[],idx=[];
    const white=[.98,.99,1],dark=[.24,.32,.43],tip=[1,.29,.12],yellow=[1,.70,.14];
    function tower(x,height,z){
      function add(g,paint,moving){
        const offset=pos.length/3, p=g.attributes.position, n=g.attributes.normal;
        for(let i=0;i<p.count;i++){
          pos.push(p.getX(i),p.getY(i),p.getZ(i));
          nor.push(n.getX(i),n.getY(i),n.getZ(i));
          color.push(...paint);bases.push(x,height,z,moving?1:0);
        }
        for(const i of g.index.array)idx.push(offset+i);
        g.dispose();
      }
      const post=(top,base,h,y,paint)=>add(new T.CylinderGeometry(top,base,h,9).translate(0,y-height,0),paint);
      post(1.56,1.82,6,1,dark);
      post(1.61,1.68,2,3,yellow);
      post(1.85,1.85,.45,4.12,dark);
      post(.70,1.24,height-4,2+height*.5,white);
      add(new T.BoxGeometry(2,1.95,4.3).translate(0,0,-.45),white);
      add(new T.BoxGeometry(2.04,.43,1.45).translate(0,-.19,-1.53),tip);
      add(new T.CylinderGeometry(.4,1.22,2.3,10).rotateX(Math.PI/2).translate(0,0,2.62),white,true);
      for(let k=0;k<3;k++){
        function blade(a,b,wa,wb,paint){
          const v=new T.BufferGeometry();
          v.setAttribute('position',new T.Float32BufferAttribute([
            -wa,a,2.45,wa,a,2.68,wb,b,2.72,-wb,b,2.59
          ],3));v.setIndex([0,1,2,2,3,0]);v.computeVertexNormals();
          v.rotateZ(k*TAU/3);add(v,paint,true);
        }
        const span=height*.54;
        blade(.55,4,.29,.84,white);
        blade(4,span-2.6,.84,.34,white);
        blade(span-2.6,span,.34,.20,tip);
      }
    }
    for(let side=0;side<2;side++) {
      const g=grids[side];
      for(let j=0;j<1;j++){
        const start=side*1740+990;
        let count=0;
        for(let q=0;q<11&&count<2;q++){
          const z=(start+q*57)%LOOP, x=111+count*8;
          let dry=false;
          for(let i=-3;i<=3;i++){
            const row=((Math.round(z/4)+i)&1023)*129+Math.round(x/5);
            for(let k=-2;k<=2;k++)if(g[row+k]>-3)dry=true;
          }
          if(dry)continue;
          tower(side?x:-x,33+5*Math.sin(j*3.4),z);
          for(let m=-2;m<=2;m++)for(let n=-3;n<=3;n++){
            const i=Math.round(x/5)+m,jj=(Math.round(z/4)+n)&1023;
            const dx=i*5-x, dz=wrap(jj*4-z+2048)-2048;
            bath[(jj*128+i)*4+2+side]=255*Math.exp(-(dx*dx+dz*dz)*.047);
          }
          count++;
        }
      }
    }
    const g=new T.BufferGeometry();
    for(const [name,values,size] of [['position',pos,3],['normal',nor,3],['paint',color,3],['tower',bases,4]])
      g.setAttribute(name,new T.Float32BufferAttribute(values,size));
    g.setIndex(idx);
    const turbines=new T.Mesh(g,material);
    turbines.frustumCulled=false;
    return turbines;
  }

  const palettes=[
    // horizon, upper sky, sun, cloud shadows, deep sea, shallows, foliage, cliffs
    [0xd8e2e5,0x265a87,0xfff6e7,0x7c8f9d,0x092b3c,0x2f8b88,0x384a25,0x958a78],
    [0xffc697,0x4d6079,0xffc37e,0x756475,0x142a37,0x584e46,0x463325,0x645755],
    [0xabbbc9,0x1e3346,0xc8dfff,0x35445c,0x0c1c2a,0x306166,0x1c3029,0x576474]
  ].map(row=>row.map(c=>vec((c>>16)/255,((c>>8)&255)/255,(c&255)/255)));
  const keys=['horizon','zenith','sunTint','cloudShade','deepWater','reef','vegetation','granite'];
  class Seascape {
    constructor(scene) {
      const data=maps();
      this.scene=scene;
      this.fog=scene.fog=new T.FogExp2(0xcfe7f1,.00125);
      const u=this.u={
        fieldMap:{value:data.field},bathMap:{value:data.depth},canopyMap:{value:data.canopy},
        clockSec:{value:0},scrollOffset:{value:0},lightning:{value:0},
        relief:{value:1},sunDir:{value:vec(.5,.26,-1).normalize()},
        season:{value:new T.Vector2()}
      };
      keys.forEach((k,i)=>u[k]={value:palettes[0][i].clone()});
      const shader=(vertexShader,fragmentShader,props)=>new T.ShaderMaterial({
        uniforms:u,vertexShader,fragmentShader,...props
      });
      const sky=new T.Mesh(new T.BoxGeometry(2,2,2),shader(skyVertex,skyFragment,{
        side:T.BackSide,depthWrite:false
      }));
      sky.frustumCulled=false;
      sky.renderOrder=20;
      scene.add(sky);
      const sea=new T.Mesh(seaGrid(),shader(waterVertex,waterFragment,{side:T.DoubleSide}));
      sea.frustumCulled=false;
      sea.renderOrder=10;
      scene.add(sea);
      const rock=shader(terrainVertex,terrainFragment,{side:T.DoubleSide});
      const farms=windFarms(data.grids,data.depth.image.data,shader(farmVertex,farmFragment,{side:T.DoubleSide}));
      scene.add(farms);
      this.chunks=[];
      for(let s=0;s<2;s++)for(let i=0;i<8;i++){
        const m=new T.Mesh(landGrid(s,i,data.grids[s]),rock);
        m.geometry.computeBoundingSphere();
        m.geometry.boundingSphere.radius+=120;
        m.userData.start=i*TILE;
        scene.add(m);
        this.chunks.push(m);
      }
      this.previousTime=null;
      this.season=[1,0,0];
    }
    update(t,distance,zone,camera) {
      const u=this.u;
      const z=Math.max(0,Math.min(2,zone|0));
      const k=this.previousTime===null||t<this.previousTime?1:1-Math.exp(-Math.max(0,t-this.previousTime)*1.69);
      this.previousTime=t;
      const a=this.season;
      for(let i=0;i<3;i++)a[i]=mix(a[i],i===z?1:0,k);
      for(let i=0;i<keys.length;i++)u[keys[i]].value.set(0,0,0)
        .addScaledVector(palettes[0][i],a[0]).addScaledVector(palettes[1][i],a[1]).addScaledVector(palettes[2][i],a[2]);
      const horizon=u.horizon.value;
      this.fog.color.setRGB(horizon.x,horizon.y,horizon.z,T.SRGBColorSpace);
      this.fog.density=.00125+a[2]*.00029;
      u.season.value.set(a[1],a[2]);
      u.relief.value=1+.41*a[1]+.32*a[2];
      u.clockSec.value=t;
      u.scrollOffset.value=wrap(distance);
      u.sunDir.value.set(.52,.23-.14*a[1]-.07*a[2],-1).normalize();
      const flash=t%12.82;
      u.lightning.value=a[2]*(.57*Math.exp(-flash*6)+.28*Math.exp(-Math.abs(flash-.43)*10));
      for(const m of this.chunks) {
        const start=m.userData.start;
        const inFront=wrap(start-distance+650)-650;
        m.position.z=start-inFront;
        // Sub-pixel tree canopies are indistinguishable in distant marine haze.
        const g=m.geometry;
        g.setDrawRange(0,inFront>1190?g.userData.terrainCount:g.index.count);
      }
    }
  }
  window.Seascape=Seascape;
})(window.THREE);
