// Film response, heated exhaust and aircraft shadow pass. Input is display-encoded RGB.
(function(T){
'use strict';
class Lens {
 constructor(renderer,scene,sun,hero){
  this.r=renderer;this.sun=sun;this.scene=scene;this.hero=hero;
  this.hasPass=renderer.capabilities.isWebGL2;
  this.postfx=this.hasPass;
  this.sunOffset=new T.Vector3();this.projected=new T.Vector3();
  this.mat=new WeakSet();this.prepared=new WeakSet();
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:80});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00018;sun.shadow.normalBias=.018;scene.add(sun.target);
  if(!this.hasPass)return;
  this.buffer=new T.WebGLRenderTarget(1,1,{samples:innerWidth<700?0:2,depthBuffer:true,stencilBuffer:false});
  this.fx=new T.Scene();this.ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);
  this.u={source:{value:this.buffer.texture},res:{value:new T.Vector2()},p1:{value:new T.Vector4()},p2:{value:new T.Vector4()},clock:{value:0},thrust:{value:0},rush:{value:0},azimuth:{value:new T.Vector3()}};
  this.u.grade={value:new T.Vector3(1,1,1)};
  this.u.amount={value:new T.Vector4(1,1,1,1)};
  let post=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:this.u,
   vertexShader:'varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   uniform sampler2D source;
   uniform vec2 res;
   uniform float clock,thrust,rush;
   uniform vec3 azimuth,grade;
   uniform vec4 p1,p2,amount;
   varying vec2 tc;
   float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
   float wake(vec2 p,vec4 ends){
    vec2 v=ends.zw-ends.xy, d=p-ends.xy;
    float t=clamp(dot(d,v)/max(dot(v,v),.00001),0.,1.);
    float x=length(d-t*v);
    return (1.-smoothstep(.012,.024+.063*t,x))*smoothstep(.0,.17,t)*(1.-smoothstep(.43,1.,t));
   }
   void main(){
    vec2 pixel=1./res, a=vec2(res.x/res.y,1.), p=tc*a;
    float k=max(wake(p,p1),wake(p,p2));
    vec2 wave=vec2(sin(p.y*321.+p.x*39.-clock*19.)+sin(p.x*143.+clock*41.),cos(p.x*215.-clock*21.)+sin(p.y*518.+clock*13.));
    vec2 uv=tc+wave*pixel*k*(.85+thrust*1.65);
    vec2 radial=(uv-.5)*a;
    float r2=dot(radial,radial);
    vec3 center=texture2D(source,uv).rgb;
    vec3 c=center;
    vec2 v=(uv-.5)*rush*amount.w*min(1.,r2*2.)*.019;
    if(amount.w>0.&&rush>.1&&r2>.12){
     c=(center*3.+texture2D(source,uv-v*.33).rgb+texture2D(source,uv-v*.67).rgb+texture2D(source,uv-v).rgb)/6.;
    }
    // Small edge-preserving sharpen and diffuse halation.
    vec2 dx=vec2(pixel.x,0.), dy=vec2(0.,pixel.y);
    vec3 near=(texture2D(source,uv+dx).rgb+texture2D(source,uv-dx).rgb+texture2D(source,uv+dy).rgb+texture2D(source,uv-dy).rgb)*.25;
    c+=clamp(center-near,vec3(-.065),vec3(.065))*.34;
    if(amount.x>0.){
     vec3 glare=vec3(0.);
     for(int i=0;i<6;i++){
      float j=float(i)*2.4;
      vec2 v1=vec2(cos(j),sin(j))*pixel*(4.+2.*float(i));
      glare+=max(texture2D(source,uv+v1).rgb-.79,0.);
     }
     c+=glare*(.052*amount.x);
    }
    float y=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(y),c,.9);
    c=(c-.48)*1.055+.48;
    c+=vec3(.008,.017,.026)*(1.-smoothstep(.02,.58,y));
    c*=mix(vec3(1.),vec3(1.012,1.006,.977),smoothstep(.5,.95,y));
    vec2 ray=(tc-azimuth.xy)*a;
    float corona=azimuth.z*exp(-4.8*length(ray));
    c+=vec3(.118,.088,.064)*corona*amount.x;
    c*=1.-.23*amount.y*min(dot(tc-.5,tc-.5)*1.8,1.);
    c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,grade.z);
    c=((c-.5)*grade.y+.5)*grade.x;
    float grain=(noise(gl_FragCoord.xy+mod(clock*13.,173.))-.5)*(.009*amount.z);
    gl_FragColor=vec4(clamp(c+grain,0.,1.),1.);
   }`});
  this.fx.add(new T.Mesh(new T.PlaneGeometry(2,2),post));
 }
 configure(cfg={}){
  // Color controls remain available on the direct renderer and never filter the HUD.
  const scale=(v,min=0)=>Number.isFinite(v)?Math.max(min,Math.min(150,v))*.01:1;
  const b=scale(cfg.brightness,50),c=scale(cfg.contrast,50),s=scale(cfg.saturation,50);
  this.postfx=this.hasPass&&cfg.postfx!==false;
  if(this.hasPass){
   this.u.grade.value.set(b,c,s);
   this.u.amount.value.set(scale(cfg.bloom),scale(cfg.vignette),scale(cfg.grain),scale(cfg.streaks));
  }
  this.r.domElement.style.filter=this.postfx||(b===1&&c===1&&s===1)?'none':
   'saturate('+s+') contrast('+c+') brightness('+b+')';
 }
 prepare(g){
  if(this.prepared.has(g))return;this.prepared.add(g);
  g.traverse(obj=>{
   if(!obj.isMesh)return;
   const m=obj.material;
   if(!m.transparent&&(!m.isMeshBasicMaterial||obj.name==='hull'))obj.castShadow=obj.receiveShadow=true;
   if(this.hasPass&&!m.isShaderMaterial&&!this.mat.has(m)){
    this.mat.add(m);const old=m.onBeforeCompile;
    m.onBeforeCompile=function(s,r){
     old.call(this,s,r);s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor = sRGBTransferOETF( gl_FragColor );')
    };
    m.needsUpdate=true;
   }
  });
 }
 render(camera,clock,zone,thrust,rush){
  const {r,scene,sun,hero}=this;
  sun.target.position.copy(hero.position);
  sun.position.copy(hero.position).add(this.sunOffset.set(12,zone===0?11.4:zone===1?5.2:9.3,-21));
  if(!this.postfx){r.render(scene,camera);return}
  const u=this.u;
  r.getDrawingBufferSize(u.res.value);const {x:w,y:h}=u.res.value;
  if(this.buffer.width!==w||this.buffer.height!==h)this.buffer.setSize(w,h);
  r.setRenderTarget(this.buffer);r.render(scene,camera);r.setRenderTarget(null);
  const a=w/h;
  const v=this.projected;
  for(let side=-1;side<=1;side+=2){
   const ends=(side===1?u.p1:u.p2).value;
   v.set(side*.88,-.1,5.9).applyMatrix4(hero.matrixWorld).project(camera);
   ends.x=(v.x+1)*.5*a;ends.y=(v.y+1)*.5;
   v.set(side*.88,-.1,9.85).applyMatrix4(hero.matrixWorld).project(camera);
   ends.z=(v.x+1)*.5*a;ends.w=(v.y+1)*.5
  }
  const sunPos=v.set(520,zone===0?230:zone===1?90:160,-1000).add(camera.position).project(camera);
  u.azimuth.value.set((sunPos.x+1)/2,(sunPos.y+1)/2,zone===2?.24:1);
  u.clock.value=clock;u.thrust.value=thrust;u.rush.value=rush;
  r.render(this.fx,this.ortho)
 }
}
window.Lens=Lens;
})(window.THREE);
