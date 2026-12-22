'use strict';
function View(canvas,hud){
 const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(44,16/9,.04,350);
 const gl=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 ballpark(T,scene);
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
 const ice='#eafaff',navy='#112047',mint='#00d1b8',leather='#864021',skin='#f0a16a',red='#ea3440';
 function athlete(x,y,dir,team,s,role,t,g,a){
  const isBat=role==='bat',pitcher=role==='arm',runner=role==='run',home=team===0,cap=home?navy:'#a21332',jersey=home?ice:red,trim=home?mint:'#ffb639';
  const run=a?.run?Math.sin(a.run*14):0,dive=a?.dive?Math.sin(Math.PI*a.dive/.72):0;
  const wind=pitcher?(g.state==='wind'?g.t/.78:g.state==='pitch'?1+g.t*1.9:0):0;
  const kick=Math.sin(Math.min(1,wind*1.16)*Math.PI),follow=Physics.clamp((wind-.92)*3,0,1);
  const swing=g.state==='impact'?1+g.t*.82:isBat&&g.swing>0?Physics.clamp((g.t-g.swingT)/g.scale/(g.swing===2?.134:.108),0,2.45):0;
  const turn=isBat?-.15+Math.min(1.5,swing)*.71:0;
  const cs=Math.cos(dir),sn=Math.sin(dir),bob=Math.abs(run)*.077+Math.sin(t*3)*.012;
  function p(u,h,w){
   const bend=dive*1.26,dy=h-.28;
   h=.28+dy*Math.cos(bend)-w*Math.sin(bend);w=w*Math.cos(bend)+dy*Math.sin(bend);
   return [x+s*(cs*u+sn*w),s*(h+bob),-y+s*(sn*u-cs*w)]
  }
  orb([x,.022,-y],.39*s,.011,.24*s,'#151825',shadow);
  let lean=.24*follow+(a?.run?.1:0);
  for(let j of [-1,1]){
   const stride=run*j*.39+(j===1&&pitcher?follow*.54:0);
   const knee=p(j*.19,.47+Math.max(0,stride)*.38+(j===1?.45*kick:0),.1+stride*.48+kick*.14);
   const foot=p(j*(isBat?.32:.21),.085+Math.max(0,-stride)*.62+(j===1?.54*kick:0),stride);
   const hip=p(j*.118,.82,0);
   line(hip,knee,.127,ice);orb(knee,.124,.13,.127,ice);line(knee,foot,.091,cap);
   line(knee,knee.map((v,k)=>v*.55+foot[k]*.45),.101,ice);
   orb(foot,.113,.092,.175,navy);orb([foot[0],foot[1]-.049*s,foot[2]],.115,.035,.18,trim);
  }
  const chest=p(0,1.31,lean);
  line(p(0,.79,0),chest,.247,jersey);orb(chest,.273,.146,.235,jersey);line(p(0,.8,0),p(0,.88,0),.248,navy);
  line(p(0,1.349,lean),p(0,1.399,lean),.19,trim);
  for(let j of [-1,1])line(p(.18*j,.887,.155),p(.18*j,1.32,.155+lean),.01,home?navy:ice);
  const head=p(0,1.613,lean);
  orb(head,.24,.275,.238,skin);
  const gaze=isBat?1.08:0;
  function face(z,h,off){return p(Math.sin(gaze)*z+Math.cos(gaze)*off,h,lean+Math.cos(gaze)*z-Math.sin(gaze)*off)}
  orb(face(-.106,1.62,0),.209,.239,.18,'#301927');
  for(let j of [-1,1]){
   orb(face(.207,1.613,.091*j),.038,.05,.036,navy);
   orb(face(.198,1.543,.104*j),.04,.015,.026,navy);
   orb(face(0,1.59,.226*j),.046,.06,.046,isBat?cap:skin)
  }
  orb(face(.235,1.56,0),.042,.035,.044,skin);
  orb(face(0,1.773,0),.272,.202,.276,cap);orb(face(.25,1.736,0),.231,.034,.186,cap);
  orb(face(.26,1.819,0),.045,.067,.039,trim);orb(face(0,1.97,0),.032,.023,.032,trim);
  let handle,tip;
  if(isBat){
   let k=Math.min(1,swing),far=Math.max(0,swing-1);
   let h=g.state==='impact'?g.p.h:g.swing>0?g.ah:g.h;
   let u=.21+(.08+(g.state==='impact'?g.p.x:g.swing>0?g.ax:g.x)*.67)*k-.28*far;
   handle=p(.34-.34*k-.38*far,1.34+(h-1.34)*k+.36*far,u);
   const yaw=.18-k*.18+far*1.72,pitch=1.17*(1-k)+far*.49;
   tip=[handle[0]+.884*Math.cos(yaw)*Math.cos(pitch),handle[1]+.884*Math.sin(pitch),handle[2]-.884*Math.sin(yaw)*Math.cos(pitch)];
   const mid=tip.map((q,i)=>(q+handle[i])/2);
   line(handle,tip,.024,'#e5ab69');line(mid,tip,.046,'#ffc582');orb(tip,.046,.046,.046,'#ffe8ae');
   line(handle,handle.map((z,i)=>.68*z+.32*tip[i]),.029,navy)
  }
  for(let j of [-1,1]){
   const sh=p(j*.239*Math.cos(turn),1.268,lean+j*.2*Math.sin(turn));
   let hand=p(j*.32,.91,lean+.28-run*j*.43),el=p(j*.37,1.043,lean-run*j*.27);
   if(isBat){
    hand=[handle[0]+j*.046,handle[1]+j*.024,handle[2]];
    el=sh.map((v,k)=>(v+hand[k])/2+[.13,-.16,j*.1][k]*s);
   }else if(pitcher){
    let rel=Physics.clamp((wind-.55)/.45,0,1);
    hand=j<0?p(-.32,1.27+rel*.6-follow*.87,.22-.68*Math.sin(rel*Math.PI)+rel*.46):p(.26,1.31-.27*follow,.33+.19*kick);
    el=p(j*.403,1.09+rel*.29,lean-.16*rel)
   }else if(a&&g.pick===a&&g.pass&&j<0){
    let k=Physics.clamp((g.t-g.pass.at)*4+.7,0,1);hand=p(-.22,1.93-.65*k,-.5+1.2*k)
   }
   line(sh,el,.107,jersey);orb(sh,.114,.113,.112,jersey);
   line(el,el.map((v,k)=>v*.75+sh[k]*.25),.111,trim);line(el,hand,.08,cap);
   orb(hand,.091,.096,.089,isBat||runner?ice:skin);
   if(j===1&&!isBat&&!runner){
    orb(hand,.146,.166,.129,leather);orb([hand[0],hand[1]+.07*s,hand[2]+.064*s],.13,.087,.087,'#b46630')
   }
  }
  // scale local radii and limb thickness for broadcast camera
 }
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
   cam.position.set(0,1.56,3.07);cam.lookAt(0,1.06,0);cam.fov=45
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
  for(let a of g.f){
   if(!field&&a.i===1)continue;
   let x=a.x,y=a.y;
   if(field&&a!==g.active&&g.pass&&a.i===[0,2,3,5,1][g.pass.base])[x,y]=g.pass.end;
   person(x,y,a.dir,1-g.side,field?1.66:a.i===0?1.33:1.25,!field&&a.i===0?'arm':'field',a)
  }
  if(!field){
   person(-.85,-.01,Math.PI/2,g.side,1,'bat');
   g.loaded.forEach((l,i)=>{if(l)person(...Physics.bases[i+1],Math.PI,g.side,1.25,'run')})
  }else for(let r of g.runners){
   let j=Math.min(3,Math.floor(r.pos)),a=Physics.bases[j],q=Physics.bases[j+1],k=r.pos-j;
   person(a[0]+k*(q[0]-a[0]),a[1]+k*(q[1]-a[1]),Math.atan2(q[0]-a[0],q[1]-a[1]),g.side,1.66,'run',{run:r.pos<r.to?g.time:0});
  }
  if(b&&(field||g.state==='pitch'||g.state==='impact')){
   const r=field?.245:.054+Math.max(0,b.y)*.002;
   orb([b.x,b.h,-b.y],r,r,r,'#ffffef');
   orb([b.x,.027,-b.y],r*1.55,.01,r,'#0b0d16',shadow);
  }
  for(let m of meshes){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  gl.render(scene,cam);ctx.clearRect(0,0,W,H);overlay(ctx,g,project)
 }
 return draw;
}

