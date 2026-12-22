'use strict';
function View(canvas,hud){
 const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(44,16/9,.04,350);
 const gl=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 ballpark(T,scene);const players=Players(T,scene);
 const up=new T.Vector3(0,1,0),v=new T.Vector3(),o=new T.Object3D(),col=new T.Color();
 function batch(geometry,n,material=new T.MeshStandardMaterial({roughness:.6})){
  let m=new T.InstancedMesh(geometry,material,n);m.frustumCulled=false;scene.add(m);return m;
 }
 const blob=batch(new T.SphereGeometry(1,16,10),560),rod=batch(new T.CylinderGeometry(1,1,1,12),450),shadow=batch(new T.SphereGeometry(1,12,6),32,new T.MeshBasicMaterial({transparent:true,opacity:.4,depthWrite:false}));
 const meshes=[blob,rod,shadow];
 function part(m,p,x,y,z,color){
  o.position.set(...p);o.scale.set(x,y,z);o.updateMatrix();m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,col.set(color))
 }
 function orb(p,w,h,d,c,m=blob){o.quaternion.identity();part(m,p,w,h,d,c)}
 function line(p,q,r,c,m=rod){
  v.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]);const l=v.length();o.quaternion.setFromUnitVectors(up,v.normalize());
  part(m,[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2],r,l,r,c)
 }
 const ice='#eafaff',navy='#0b1839',mint='#0fe1bd',leather='#913b19',skin='#df8d54',red='#d11a39';
 function athlete(x,y,dir,team,s,role,t,g,a){
  const runner=role==='run',cap=team?'#a00e25':navy,jersey=team?red:ice,trim=team?'#ffbd42':mint;
  const run=a?.run?Math.sin(a.run*14):0,dive=a?.dive?Math.sin(Math.PI*a.dive/.72):0;
  const throwTime=g.pick===a&&g.pass?(g.t-g.pass.at):null;
  const active=g.active===a;
  const reach=active&&g.ball?Math.max(0,1-Math.hypot(g.ball.x-x,g.ball.y-y)/4):0;
  const cs=Math.cos(dir),sn=Math.sin(dir),bob=Math.abs(run)*.075;
  const crouch=runner?0:.13+reach*.29;
  function p(u,h,w){
   const bend=dive*1.38,dy=h-.25;
   h=.25+dy*Math.cos(bend)-w*Math.sin(bend);w=w*Math.cos(bend)+dy*Math.sin(bend);
   return [x+s*(cs*u+sn*w),s*(h+bob),-y+s*(sn*u-cs*w)]
  }
  orb([x,.022,-y],.39*s,.011,.24*s,'#151825',shadow);
  const lean=.07+Math.abs(run)*.12+crouch*.4;
  for(let j of [-1,1]){
   const stride=run*j*.38;
   const knee=p(j*.18,.47+Math.max(0,stride)*.35-crouch*.29,.095+stride*.48+crouch*.31);
   const foot=p(j*(.17+crouch*.29),.085+Math.max(0,-stride)*.62,stride);
   const hip=p(j*.103,.82-crouch,0);
   line(hip,knee,.117,ice);orb(knee,.114,.12,.115,ice);line(knee,foot,.079,navy);
   line(knee,knee.map((v,k)=>v*.58+foot[k]*.42),.093,trim);
   orb(foot,.103,.086,.16,navy)
  }
  const chest=p(0,1.29-crouch,lean);
  line(p(0,.76-crouch,0),chest,.215,jersey);orb(chest,.262,.135,.216,jersey);
  line(p(0,.77-crouch,0),p(0,.84-crouch,0),.218,navy);
  line(p(0,1.342-crouch,lean),p(0,1.386-crouch,lean),.163,trim);
  function face(z,h,off){return p(off,h-crouch-.037,lean+z)}
  orb(face(0,1.61,0),.2,.234,.205,skin);orb(face(-.084,1.62,0),.207,.227,.166,'#241727');
  for(let j of [-1,1]){
   orb(face(.18,1.615,.079*j),.029,.042,.023,navy);
   orb(face(.173,1.55,.091*j),.043,.014,.016,navy)
  }
  orb(face(0,1.77,0),.242,.192,.241,cap);orb(face(.21,1.724,0),.214,.031,.168,cap);
  orb(face(.232,1.81,0),.04,.055,.026,trim);
  for(let j of [-1,1]){
   const sh=p(j*.21,1.25-crouch,lean);
   let hand=p(j*.31,.87-crouch,lean+.28-run*j*.4),el=p(j*.352,1.02-crouch,lean-run*j*.23);
   if(active&&j<0)hand=p(-.17,1.04-crouch+reach*(Math.min(1.6,g.ball.h)-.78),lean+.48+dive*.36);
   if(throwTime!==null&&j>0){
    let k=Physics.clamp(throwTime*4+.7,0,1);hand=p(.24,1.92-.66*k,-.5+1.2*k)
   }
   line(sh,el,.097,jersey);orb(sh,.103,.109,.108,jersey);
   line(el,el.map((v,k)=>v*.72+sh[k]*.28),.099,trim);line(el,hand,.072,navy);
   orb(hand,.081,.085,.083,runner?ice:skin);
   if(j<0&&!runner){
    orb(hand,.158,.172,.139,leather);orb([hand[0],hand[1]+.07*s,hand[2]+.064*s],.125,.093,.099,'#ca7637')
   }
  }
 }

 const baseball=new T.Group();scene.add(baseball);
 const leatherBall=new T.Mesh(new T.SphereGeometry(1,32,20),new T.MeshStandardMaterial({color:0xfff9ea,roughness:.62}));
 baseball.add(leatherBall);
 const stitch=new T.MeshStandardMaterial({color:0xbd132b});
 const seamPoint=(t,d=0)=>{
  let h=.64*Math.sin(2*t)+d;
  return new T.Vector3(Math.cos(h)*Math.cos(t),Math.sin(h),Math.cos(h)*Math.sin(t))
 };
 const seam=new T.CatmullRomCurve3(Array.from({length:96},(_,i)=>seamPoint(i*Math.PI/48)),true);
 baseball.add(new T.Mesh(new T.TubeGeometry(seam,144,.022,5,true),stitch));
 const threads=new T.InstancedMesh(new T.CylinderGeometry(.022,.022,.17,5),72,stitch);
 for(let i=0;i<72;i++){
  let t=i*Math.PI/36;o.position.copy(seamPoint(t)).multiplyScalar(1.003);
  o.quaternion.setFromUnitVectors(up,seamPoint(t+.029,.077).sub(seamPoint(t-.029,-.077)).normalize());
  o.updateMatrix();threads.setMatrixAt(i,o.matrix)
 }
 baseball.add(threads);
 const ctx=hud.getContext('2d'),W=1600,H=900;
 let prev,cacheQ=0,trackX=0,trackY=0,focus=0;
 function project(x,y,h){
  v.set(x,h,-y).project(cam);return [(v.x+1)*W/2,(1-v.y)*H/2]
 }
 function draw(g,shake){
  if(cacheQ!==prefs.quality){cacheQ=prefs.quality;gl.setSize(640*cacheQ,360*cacheQ,false)}
  for(let m of meshes)m.count=0;
  const b=g.ball,field=g.field;
  if(field){
   let f=g.pass?.base||0;
   let x=b.x,y=b.y;
   let k=Math.min(1,.07+(g.pass?.15:0));
   if(!prev){trackX=x;trackY=y}
   trackX+=(x-trackX)*k;trackY+=(y-trackY)*k;
   const ht=Math.max(0,b.h-2),z=28+ht*.38;
   cam.position.set(trackX*.86,22+ht*.85,z-trackY);
   cam.lookAt(trackX*.98,ht*.52,-trackY-3);cam.fov=56;
  }else{
   cam.position.set(0,2.04,3.91);cam.lookAt(0,.96,0);cam.fov=39
  }

  const shot=g.cameraCut=prefs.cinema?(g.state==='wind'||g.state==='pitch'&&g.t<.047?'arm':g.focusPlay):'';
  if(shot==='arm'){
   cam.position.set(4.35,2.12,-14.77);cam.lookAt(.04,1.42,-17.79);cam.fov=35
  }else if(shot==='approach'||shot==='grab'){
   const a=g.active,k=g.pick?0:Math.min(.31,1.1/Math.max(.01,Math.hypot(b.x-a.x,b.y-a.y)));
   const x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k;
   const sign=a.x>0?-1:1;
   cam.position.set(x+sign*3.6,2.07,4.48-y);
   cam.lookAt(x,.99+Math.max(0,b.h-2)*.28,-y);cam.fov=31
  }else if(shot==='flight'){
   const s=g.pass,dist=Math.hypot(s.end[0]-s.start.x,s.end[1]-s.start.y);
   const gap=Math.min(21,8+dist*.23);
   cam.position.set(b.x*.93,5.1+b.h*.71,gap-b.y);
   cam.lookAt(b.x,b.h*.64,-b.y);cam.fov=43
  }else if(shot==='bag'){
   const s=g.pass,[x,y]=s.end,dx=[0,-1.66,-3.3,1.66,3.3][s.base];
   cam.position.set(x+dx,1.84,5.24-y);cam.lookAt(x+(s.pocket.x-x)*.59,1.12,-y-(s.pocket.y-y)*.59);cam.fov=31
  }
  prev=field;cam.position.x+=shake*(Math.random()-.5);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  function person(x,y,dir,team,s,role,a){
   let start=meshes.map(m=>m.count);
   athlete(x,y,dir,team,s,role,g.time,g,a);
   const mat=new T.Matrix4();
   for(let i=0;i<2;i++){
    const m=meshes[i];
    for(let j=start[i];j<m.count;j++){
     m.getMatrixAt(j,mat);mat.scale(v.set(s,i?1:s,s));m.setMatrixAt(j,mat)
    }
   }
  }
  const grip=players(g);
  for(let a of g.f){
   if(!field&&a.i<=1)continue;
   let x=a.x,y=a.y;
   if(field&&(g.active===a||g.pass?.receiver===a)){
    orb([x,.021,-y],.61,.009,.41,'#2b1425',shadow);continue
   }
   if(shot&&shot!=='flight'&&Math.hypot(cam.position.x-x,cam.position.z+y)<14)continue;
   person(x,y,a.dir,1-g.side,field?1.25:a.i===0?1.33:1.25,!field&&a.i===0?'arm':'field',a)
  }
  if(!field){
   orb([-.86*g.hand,.024,0],.38,.01,.57,'#142034',shadow);orb([0,.065,-18.44],.56,.018,.38,'#142034',shadow);
   orb([0,.023,1.1],.54,.01,.34,'#141626',shadow);
   g.loaded.forEach((l,i)=>{if(l)person(...Physics.bases[i+1],Math.PI,g.side,1.25,'run')})
  }else for(let r of g.runners){
   let j=Math.min(3,Math.floor(r.pos)),a=Physics.bases[j],q=Physics.bases[j+1],k=r.pos-j;
   if(g.pass&&r===g.runners.find(p=>p.to===g.pass.base)){
    if(g.runnerFocus)orb([g.runnerFocus.x,.022,-g.runnerFocus.y],.45,.01,.35,'#20121a',shadow);continue
   }
   person(a[0]+k*(q[0]-a[0]),a[1]+k*(q[1]-a[1]),Math.atan2(q[0]-a[0],q[1]-a[1]),g.side,1.25,'run',{run:r.pos<r.to?g.time:0});
  }
  baseball.visible=!!g.cradled||!!grip||!!(b&&(field&&!g.receiving&&!g.caught||g.state==='pitch'||g.state==='impact'||g.state==='receive'&&!g.received));
  if(baseball.visible){
   const close=shot&&shot!=='flight'||g.pick&&!g.pass?.released;
   const r=field?(close?.088:.208):((shot==='arm'||grip)?.079:.054+Math.max(0,b.y)*.002);
   const current=g.cradled||b;
   if(grip)baseball.position.copy(grip);else baseball.position.set(current.x,current.h,-current.y);
   baseball.scale.setScalar(g.cradled?r*Math.min(1,(.2-g.t)/.13):r);
   const spin=g.field?g.fieldTime:g.t;
   baseball.rotation.set((grip||g.pick&&!g.pass?.released)?.4:spin*31,.18,spin*5);
   const p=baseball.position;
   orb([p.x,.027,p.z],r*1.55,.01,r,'#0b0d16',shadow);
  }
  if(shot==='bag'||shot==='grab'){
   const a=shot==='bag'?g.pass.receiver:g.active,t=(shot==='bag'?g.fieldTime-g.pass.at-g.pass.duration+.19:g.fieldTime-g.take)+(g.state==='result'?g.t:0);
   for(let i=0;i<34*prefs.particles/100&&t<.51;i++){
    const k=t-i%7*.018;if(k<0||k>.37)continue;
    const rad=(.021+i%3*.005)*(1-k/.38),angle=i*3.88;
    orb([a.x+Math.sin(angle)*(.22+k*2),.033+(1+i%3*.44)*k*(1-k/.37),-a.y+Math.cos(angle)*(.23+k*1.8)],rad,rad*.65,rad,i%2?'#e99b55':'#9c5531')
   }
  }
  for(let m of meshes){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  gl.render(scene,cam);ctx.clearRect(0,0,W,H);overlay(ctx,g,project)
 }
 return draw;
}

