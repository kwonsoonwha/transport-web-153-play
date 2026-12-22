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
    const sites = [[],[]];
    for(let s=0;s<2;s++) {
      for(let i=0;i<10;i++) {
        const z=wrap(i*LOOP/10+140+210*s+(rand()-.5)*115);
        const x=185+rand()*128, w=x-83-rand()*48;
        sites[s].push([x,z,w,100+rand()*145,72+rand()*98]);
        sites[s].push([x+125,z+60,124+rand()*89,155,100+rand()*123]);
        sites[s].push([x-54,z-139,42+rand()*56,47+rand()*72,46+rand()*69]);
      }
    }
    function height(side,x,z) {
      if(x<=82)return -44;
      const sx=x+side*930;
      const f=noise(sx/128,z/128,31)-.5, m=noise(sx/32,z/32,127)-.5;
      let value=-70;
      for(const site of sites[side]) {
        const dz=wrap(z-site[1]+2048)-2048;
        if(Math.abs(dz)>site[3]*1.36) continue;
        const u=(x-site[0]+f*59+m*19)/site[2], v=(dz+m*12)/site[3];
        const ridge=1-u*u-v*v;
        value=Math.max(value, site[4]*ridge);
      }
      const range=110+f*124+m*28;
      value=Math.max(value-38,range-(540-x)*.84);
      const crag=noise(sx/16,z/16)-.5, grit=noise(sx/8,z/8)-.5;
      value+=f*50+m*28+crag*19+grit*8;
      value+=Math.sin(value*.19)*3.7;
      // Shelves under the surf and a guaranteed obstacle-free flight envelope.
      if(value<4)value=4+(value-4)*.42;
      value=Math.min(value,(x-90)*2.6-12);
      return Math.max(-44,value)*(.70+.30*smooth(clamp((x-170)/350)));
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
    return { field: texture(surface,256,256), depth:texture(bath,128,1024), grids };
  }
  const common = `
    uniform sampler2D fieldMap;
    uniform float clockSec, scrollOffset, lightning, relief;
    uniform vec3 sunDir, sunTint, horizon, zenith, cloudShade, deepWater, reef, vegetation, granite;
    uniform vec2 season;
    varying vec3 wp;
    vec3 haze(vec3 c,float d){
      float amount=1.-exp(-max(0.,d-56.)*(.00114+.00031*season.y));
      return mix(c,horizon,amount);
    }
    vec3 skyBase(vec3 ray) {
      float k=max(0.,ray.y);
      float l=max(0.,dot(ray,sunDir));
      vec3 color=mix(horizon,zenith,1.-exp(-k*4.12));
      color+=sunTint*(.155*pow(l,13.)+.20*pow(l,180.));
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
    void main(){
      vec3 ray=normalize(wp);
      float h=max(0.,ray.y);
      float l=max(0.,dot(ray,sunDir));
      vec3 sky=skyBase(ray);
      float r=length(ray-sunDir);
      float sun=1.-smoothstep(.022,.024,r);
      sky+=sunTint*(sun*1.8+.48*exp(-r*24.));
      vec2 uv=ray.xz*(.099/(h+.082))+vec2(clockSec*.0016,.044+clockSec*.0011);
      vec2 cir=texture2D(fieldMap,vec2(uv.x*.66,uv.y*2.0)).rg;
      sky=mix(sky,sunTint*.68+horizon*.32,.32*smoothstep(.51,.83,cir.x*.64+cir.y*.36));
      uv+=.073*(texture2D(fieldMap,uv*.79).rg-.5);
      vec2 n=texture2D(fieldMap,uv).rg;
      vec2 fine=texture2D(fieldMap,uv*2.41+vec2(.01,clockSec*.001)).rg;
      float mass=.73*n.x+.14*n.y+.09*fine.x+.04*fine.y;
      float lit=texture2D(fieldMap,uv+vec2(.008,-.013)).r;
      float light=clamp(.55+(mass-lit)*2.5+.25*h-.3*n.x,0.,1.);
      float f=mass+.085*season.y;
      float mask=smoothstep(.488,.588,f)*smoothstep(.015,.108,h);
      vec3 top=mix(vec3(1.),sunTint,.54);
      vec3 clouds=mix(cloudShade,top,light)+sunTint*pow(l,15.)*.12;
      clouds+=lightning*vec3(.52,.62,.78)*smoothstep(.33,.80,mass);
      clouds=mix(clouds,horizon,.48*exp(-h*4.));
      float edge=smoothstep(.475,.546,f)*(1.-smoothstep(.546,.655,f));
      sky=mix(sky,clouds,mask*(1.-.58*sun));
      sky+=edge*sunTint*(.048+.18*pow(l,8.))*smoothstep(.025,.09,h);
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
      p.y=(a*.24+b*.18+c*.13)*(1.+season.y*.67);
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
      vec2 slope=.28*(swell.ba-.5)+.22*(rip.ba-.5)+.22*(micro.ab-.5);
      slope+=vec2(.046,.035)*cos(dot(p,vec2(.137,.17333983))+clockSec*1.66);
      slope+=vec2(-.031,.013)*cos(dot(p,vec2(-.225,.08283496))-clockSec*1.34);
      slope*=1.+.48*season.y;
      vec3 normal=normalize(vec3(-slope.x,1.,slope.y));
      vec3 reflected=reflect(ray,normal);
      float fresnel=pow(clamp(1.+dot(normal,ray),0.,1.),3.);
      float depthMask=clamp(.19+.93*smoothstep(.055,.46,ledge)+.46*(swell.r-.5),0.,1.);
      float shoals=texture2D(fieldMap,p/256.).r;
      vec3 col=mix(deepWater,reef,clamp(depthMask+.33*(shoals-.5),0.,1.));
      col+=.075*(rip.g-.45)+.081*(swell.r-.5)+.084*(micro.r-.5);
      vec3 reflection=skyBase(reflected)*.79;
      reflection+=.10*smoothstep(.44,.81,swell.r);
      col=mix(col,reflection,.12+fresnel*.55);
      vec2 shadowPos=mapUV+vec2((shore-.5)*.086,.015);
      vec2 oc=texture2D(bathMap,shadowPos).rg;
      float shadow=smoothstep(.56,.93,mix(oc.r,oc.g,shore))*smoothstep(45.,90.,abs(p.x));
      col*=1.-.33*shadow;
      float align=max(0.,dot(reflected,sunDir));
      float gloss=.096*pow(align,42.)+.28*pow(align,390.)+1.28*pow(align,1530.);
      col+=sunTint*gloss*(1.-shadow*.91);
      float lap=ledge+.049*(rip.r-.5)+.036*(swell.g-.5);
      float line=sin(lap*92.-clockSec*2.25+swell.g*2.);
      float foam=smoothstep(.29,.52,lap+.035*line)*smoothstep(.19,.58,rip.g*.68+micro.r*.32);
      foam+=.58*smoothstep(.15,.47,lap)*smoothstep(.61,.97,line)*smoothstep(.23,.59,micro.r);
      foam+=smoothstep(.61-.025*season.y,.79,swell.g*.38+rip.r*.25+micro.g*.37);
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
    uniform float relief;
    void main(){
      vec3 p=position; p.y*=relief;
      wp=(modelMatrix*vec4(p,1.)).xyz;
      nrm=vec3(normal.x,normal.y/relief,normal.z);
      landUV=vec2(p.x,-p.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`;
  const terrainFragment=common+`
    varying vec3 nrm;
    varying vec2 landUV;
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
      float light=.51+.59*max(0.,nd)+.18*n.y;
      float veg=smoothstep(.27,.67,n.y+(broken-.5)*.94)*smoothstep(2.,8.,h);
      vec3 moss=vegetation*(.44+.93*large.g+.84*(veins.r-.5)+.49*(chips.r-.5));
      vec3 rock=granite*(.40+1.02*broken+.42*(chips.g-.5));
      float layers=sin(h*1.19+large.r*16.+p.x*.09+veins.x*9.);
      rock*=.92+.043*layers+.105*veins.g;
      float beach=(1.-smoothstep(1.1,5.6,h+broken*2.))*smoothstep(.12,.73,n.y);
      rock=mix(rock,mix(vec3(.98,.88,.69),granite,.79*max(season.x,season.y)),beach);
      vec3 col=mix(rock,moss,veg);
      float snow=smoothstep(63.,88.,h+(broken-.5)*32.)*smoothstep(.22,.61,n.y+.28*(veins.r-.5));
      col=mix(col,vec3(.85,.92,1.),snow*season.y);
      col*=light*mix(vec3(.81,.89,1.),sunTint,.22+.62*max(0.,nd));
      col*=.83+smoothstep(0.,14.,h)*.17;
      float fault=abs(sin(p.y*.055223308+p.x*.12+h*.061+large.r*6.+veins.r*1.8));
      float lava=(1.-smoothstep(.036,.144,fault))+.38*(1.-smoothstep(.12,.55,fault));
      col+=season.x*vec3(1.38,.29,.02)*lava*smoothstep(.46,.67,large.r)*smoothstep(.6,7.,h)*(.79+.21*sin(h*.23+clockSec*2.));
      col+=lightning*vec3(.14,.21,.32)*max(0.,n.y);
      gl_FragColor=vec4(haze(col,d),1.);
    }`;

  function grid(w,h,write) {
    const pos=[], nrm=[], idx=[];
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++) {
      write(i,j,pos,nrm);
      if(i===w||j===h)continue;
      const a=j*(w+1)+i,b=a+w+1;
      idx.push(a,a+1,b,b,a+1,b+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    if(nrm.length)g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3));
    if(nrm.length) {
      // Permanently submerged faces never break the surface, even in storm swells.
      const top=[];
      for(let i=0;i<idx.length;i+=3){
        const a=idx[i],b=idx[i+1],c=idx[i+2];
        if(Math.max(pos[a*3+1],pos[b*3+1],pos[c*3+1])>-2)top.push(a,b,c);
      }
      g.setIndex(top);
    } else g.setIndex(idx);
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
    return grid(86,128,(i,j,p,n)=>{
      const x=i<51?i+16:67+Math.floor((i-51)*1.71);
      const z=part*128+j;
      const y=read(x,z);
      p.push(dir*x*5,y,-z*4);
      const dx=(read(x+1,z)-read(x-1,z))*.1;
      const dz=(read(x,z+1)-read(x,z-1))*.125;
      const k=1/Math.hypot(dx,1,dz);
      n.push(-dir*dx*k,k,dz*k);
    });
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
      for(let j=0;j<5;j++){
        const start=side*440+80+j*805;
        let count=0;
        for(let q=0;q<11&&count<3;q++){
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
    [0xc3e6f3,0x0054b9,0xfff6df,0x4c87bf,0x00478a,0x10d7c5,0x4f9d34,0x988d7c],
    [0xffb16c,0x653e73,0xffb14a,0x7f4257,0x322e52,0x964b3a,0x753528,0x714852],
    [0x9aaed8,0x201f55,0xc8dfff,0x252c55,0x0c2142,0x1b8695,0x17465c,0x5d7083]
  ].map(row=>row.map(c=>vec((c>>16)/255,((c>>8)&255)/255,(c&255)/255)));
  const keys=['horizon','zenith','sunTint','cloudShade','deepWater','reef','vegetation','granite'];
  class Seascape {
    constructor(scene) {
      const data=maps();
      this.scene=scene;
      this.fog=scene.fog=new T.FogExp2(0xcfe7f1,.00125);
      const u=this.u={
        fieldMap:{value:data.field},bathMap:{value:data.depth},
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
      u.relief.value=1+.4*a[1]+.19*a[2];
      u.clockSec.value=t;
      u.scrollOffset.value=wrap(distance);
      u.sunDir.value.set(.52,.23-.14*a[1]-.07*a[2],-1).normalize();
      const flash=t%12.82;
      u.lightning.value=a[2]*(.57*Math.exp(-flash*6)+.28*Math.exp(-Math.abs(flash-.43)*10));
      for(const m of this.chunks) {
        const start=m.userData.start;
        const inFront=wrap(start-distance+650)-650;
        m.position.z=start-inFront;
      }
    }
  }
  window.Seascape=Seascape;
})(window.THREE);
