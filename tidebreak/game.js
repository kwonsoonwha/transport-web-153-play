'use strict';
(()=>{
const $=id=>document.getElementById(id),C=$('hud'),ctx=C.getContext('2d'),can=$('screen'),T=window.THREE;
let renderer;
try{renderer=new T.WebGLRenderer({canvas:can,antialias:true,powerPreference:'high-performance',alpha:false})}catch(e){$('error').hidden=false;return}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.35,3200),world=new Seascape(scene);
const light=new T.HemisphereLight(0xfffcf2,0x779abe,1.83),sun=new T.DirectionalLight(0xfff1d5,2.54),rim=new T.DirectionalLight(0xb3ebff,1.28);
sun.position.set(120,145,-110);rim.position.set(-60,35,65);scene.add(light,sun,rim);
const player=Fleet.make('hero');scene.add(player);
const ordnance=new Ordnance(scene,player);
let launchTime=-9,launchN=0,passTime=-9,passSide=0,slow=0,hintEnd=-1;
const lens=new Lens(renderer,scene,sun,player);
const escort=[Fleet.make('dart'),Fleet.make('dart'),Fleet.make('heavy')];scene.add(...escort);
const audio=window.AirSound?new AirSound():{event(){},update(){},mute(){},unlock(){}};
const routes=[...document.querySelectorAll('.routes button')],buttons=['go','help','pause','back','dismiss','next','sound','full','rocket','fast','roll'];
const messages=['군도에 침투한 적기를 요격하세요.','석양 속 두 지휘기를 추격하세요.','폭풍 속 공중 요새를 격추하세요.'];
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n)),rnd=Math.random,fmt=n=>Math.round(n).toLocaleString('ko-KR'),tau=Math.PI*2;
let w,h,unit,ratio,slim,mode='home',g,zone=0,clock=0,scroll=0,timer=0,last=0,acc=0,freeze=0,call='',expire=0,record=0,mute=false,touch=matchMedia('(pointer:coarse)').matches,press={},finger=null,level=1;
try{record=+localStorage.getItem('tidebreak.1')||0;mute=localStorage.getItem('tidebreak.mute')==='y'}catch{}
$('best').textContent=fmt(record);
let clouds=[],tags=[];
const pool={},actors=new Map(),trails=new Map(),v=new T.Vector3();
const obs=new T.Vector3(),vector=new T.Vector3();
let autoGun=false,physical=new Map(),vis,deadline=0,fpsStart=0,fpsCount=0,fpsValue=0;
const controls=new FlightControls({
 live:applySettings,noPass:!lens.hasPass,preview:k=>audio.preview?.(k),stop:()=>audio.stopPreview?.()
});
controls.cfg.silence=mute;
function applySettings(settings){
 const res=vis?.resolution;vis={...settings};
 audio.configure?.(vis);audio.mute(!!vis.silence);lens.configure?.(vis);
 if(!w||res!==vis.resolution)resize();
 const pad=$('touch');pad.classList.toggle('leftHand',!!vis.leftHand);
 pad.style.transform='scale('+((vis.touchSize||100)/100)+')'
}
function resize(){
 w=innerWidth;h=innerHeight;unit=clamp(Math.min(w/1180,h/700),.72,1.65);slim=w/h<.8;
 ratio=Math.min(devicePixelRatio,2);const native=Math.min(ratio,Math.max(.72,Math.sqrt(2450000/(w*h))));renderer.setPixelRatio(Math.min(native*(vis.resolution||100)/100,Math.sqrt(6600000/(w*h)),4096/Math.max(w,h)));
 renderer.setSize(w,h,false);C.width=w*ratio;C.height=h*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);cam.aspect=w/h;cam.updateProjectionMatrix()
}
applySettings(controls.cfg);addEventListener('resize',resize);
function project(x,y,z){
 v.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);if(v.z>-.6)return null;
 v.applyMatrix4(cam.projectionMatrix);return {x:(1+v.x)*w*.5,y:(1-v.y)*h*.5}
}
function release(){for(const [a,m] of actors){if(!g||a.gone||!g.enemies.includes(a)){scene.remove(m);(pool[a.kind]??=[]).push(m);actors.delete(a)}}}
function position(m,x,y,z,b,p,yaw,boost,gun,damage){
 lens.prepare(m);
 m.position.set(x,y,z);m.rotation.set(p,yaw,b,'YXZ');Fleet.animate(m,clock,b,p,boost,gun,damage);
}
function stage(){
 let isMenu=mode==='home'||mode==='help';cam.clearViewOffset();
 for(let a of escort)a.visible=isMenu;
 player.visible=isMenu||g.p.hp>0;
 if(isMenu){
  const shift=Math.sin(clock*.4),f=slim?61:44;
  cam.fov=f;
  let scale=slim?1.46:clamp(1.55/(w/h),.85,1.48);
  cam.position.set((11.3+shift*1.2)*scale,25+(slim?5.2:4.1)*scale,(15.65-shift*1.2)*scale);
  cam.lookAt(0,25,0);
  cam.setViewOffset(w,h,-w*(slim?.014:.208),h*(slim?.25:-.032),w,h);
  const roll=-.28+shift*.125;
  position(player,0,25+.32*shift,0,roll,.042+.032*Math.cos(clock*.53),0,.22+.15*shift,false,0);
  for(let i=0;i<3;i++){
   const t=clock*.6+i;
   position(escort[i],(slim?-35:w/h<1.28?-29:-18)-i*17+Math.sin(t)*3,(slim?20:30)+i*2+Math.cos(t),-72-i*13,-.4+.14*Math.cos(t),.02,-.18,.65,false,0);
  }
 }else{
  const kick=clamp(1-(clock-launchTime)*2.8,0,1),pass=clamp(1-(clock-passTime)*1.65,0,1);
  cam.fov=(slim?68:52)+vis.fov+vis.zoom*.01*(g.p.thrust*7+3.4*kick+4.5*pass+2*Math.sin(g.p.roll/.76*Math.PI));
  const p=g.p,k=slim?1.45:1,jitter=vis.shake*.01,shake=jitter*(g.flash*.73+Math.max(0,g.ending-1.9)*.72),r=p.roll/.76;
  const air=jitter*(.018+.035*p.thrust);
  cam.position.set(p.x*.938+shake*(rnd()-.5)+air*Math.sin(clock*21)+jitter*passSide*.55*pass*Math.sin(pass*5),p.y+5.46*k+shake*(rnd()-.5)+air*Math.sin(clock*27)+jitter*kick*.21*Math.sin(kick*10),21.1*k+.5*kick*vis.zoom*.01);
  cam.lookAt(p.x*1.035,p.y+1.3+p.pitch*5,-58);
  cam.rotateZ(-p.bank*.225*vis.tilt*.01+jitter*(.003*Math.sin(clock*2.2)+passSide*.07*Math.sin(pass*Math.PI*2)*pass));
  position(player,p.x,p.y,0,p.bank-tau*p.side*(r?1-r:0),p.pitch,-p.vx*.002,p.thrust,p.gun>.03,1-p.hp/100);
  for(let a of g.enemies){
   let m=actors.get(a);if(!m){m=pool[a.kind]?.pop()||Fleet.make(a.kind);actors.set(a,m);scene.add(m)}
   m.scale.setScalar(a.kind==='fort'?1.35:a.leader?1.92:1.56);
   if(a.flank)m.scale.setScalar(1.06);
   position(m,a.x,a.y,a.z,a.bank,a.pitch,a.yaw??a.bank*.25,a.flank?.85:.35,a.shoot<.24,1-a.hp/a.max);
  }
  release()
 }
 ordnance.sync(g);
 cam.updateProjectionMatrix();cam.updateMatrixWorld();world.update(clock,scroll,zone,cam);
 sun.color.set([0xfff0da,0xffb476,0xd4ddea][zone]);light.intensity=[1.58,1.38,1.24][zone];rim.intensity=.72;sun.intensity=[2.77,2.4,1.25][zone];
 lens.render(cam,clock,zone,g?.p.thrust??.3,g?Math.max(g.p.thrust*.65,Math.sin(g.p.roll/.76*Math.PI)):0)
}
function banner(s,time=1.25){call=s;expire=clock+time}
function event(e){
 let {type,x,y,z,value}=e;
 audio.event(type,value,x-g.p.x,y-g.p.y,z-g.p.z);
 if(type==='launch'){launchTime=clock;launchN=value;hintEnd=-1;queued.KeyX=queued.MouseX=0}
 if(type==='flank')banner((value<0?'좌측':'우측')+' 적기 접근',1.15);
 if(type==='flyby'){passTime=clock;passSide=Math.sign(x-g.p.x)||1}
 if(type==='counter'){slow=.42;banner(value?'회피 성공   ·   미사일 +'+value+'   ·   즉시 반격':'회피 성공   ·   즉시 반격',1.2)}
 if(type==='boss')banner('지휘기 접근   ·   '+g.leader,2);
 if(type==='beam')banner('집중 사격   ·   붉은 구역 이탈',1.45);
 if(type==='rage')banner('집중 포화에 대비하세요');
 if(type==='clear')banner('작전 성공',1.9);
 if(type==='repair')banner('긴급 보급   ·   장갑 +7    미사일 +2');
 if(type==='near')banner('근접 회피  +90',.64);
 if(type==='kill')tags.push({at:clock,text:'+'+fmt(value)});
 if(type==='evade'){
  for(let i=0;i<12;i++)clouds.push({x:x+Math.sign(i%2-.5)*.92,y:y-1,z:2,at:clock+i*.014,vx:Math.sign(i%2-.5)*(6+rnd()*14),vy:-3-rnd()*6,vz:21+rnd()*13,life:.49+rnd()*.2,size:.24,flare:true})
 }
 if(type==='boom'||type==='hit'){
  let size=type==='boom'?value:.22;
  for(let i=0;i<(type==='boom'?73:5);i++){
   const m=i%3===0&&type==='boom',speed=(m?12:62)*Math.sqrt(size),fire=m&&i%2===0;
   clouds.push({x,y,z,at:clock+(m?rnd()*.18:0),vx:(rnd()-.5)*speed,vy:(rnd()-.38)*speed,vz:17+rnd()*25,life:(m?(fire?.33+rnd()*.28:.9+rnd()*.6):.19+rnd()*.68)*Math.sqrt(size),size,m,fire,index:i%5});
  }
  if(type==='boom'){freeze=.025;clouds.push({x,y,z,at:clock,life:.21,size,ring:true,vx:0,vy:0,vz:0})}
 }
}
const smokeTiles=Array.from({length:10},(_,i)=>{
 let tile=document.createElement('canvas');tile.width=tile.height=96;let c=tile.getContext('2d'),im=c.createImageData(96,96),b=im.data;
 let data=Float32Array.from({length:65536},()=>rnd()),sample=(x,y)=>data[(x&255)+(y&255)*256];
 const noise=(x,y)=>{let u=Math.floor(x),v=Math.floor(y),a=x-u,h=y-v;
 return (sample(u,v)*(1-a)+sample(u+1,v)*a)*(1-h)+(sample(u,v+1)*(1-a)+sample(u+1,v+1)*a)*h};
 for(let x=0;x<96;x++)for(let y=0;y<96;y++){
  const r=Math.hypot(x-48,y-48)/48,t=(x+y*96)*4;
  let n=noise(x*.064,y*.064)*.39+noise(x*.15,y*.15)*.32+noise(x*.34,y*.34)*.18+noise(x*.6,y*.6)*.11;
  let d=clamp((n*.84+.48-r)*2.7,0,1)*Math.max(0,1-r*r),a=clamp((n-r*.32)*1.32,0,1);
  if(i<5){b[t]=42+a*72;b[t+1]=41+a*70;b[t+2]=39+a*69;b[t+3]=d*160}
  else{b[t]=237+18*a;b[t+1]=50+a*184;b[t+2]=12+139*a*a;b[t+3]=d*230}
 }
 c.putImageData(im,0,0);return tile
})
function fx(){
 const c=ctx;c.save();c.lineCap='round';
 if(player.visible){
  c.save();c.globalCompositeOperation='lighter';
  for(let dx of [-.88,.88]){
   vector.set(dx,-.1,5.81).applyMatrix4(player.matrixWorld);
   let a=project(vector.x,vector.y,vector.z);
   vector.set(dx+.52,-.1,5.81).applyMatrix4(player.matrixWorld);
   let b=project(vector.x,vector.y,vector.z);
   if(!a||!b)continue;
   let heat=g?.p.thrust??.28,r=Math.hypot(a.x-b.x,a.y-b.y)*(1.22+heat*1.55+.057*Math.sin(clock*41));
   let glow=c.createRadialGradient(a.x,a.y,0,a.x,a.y,r);
   c.globalAlpha=.31+heat*.63;
   glow.addColorStop(0,'#ffca89da');glow.addColorStop(.44,'#ff6c3650');glow.addColorStop(1,'#fc502200');circle(a.x,a.y,r,glow);
  }
  c.restore()
 }
 if(mode==='home'||mode==='help'){
  for(const m of [player,...escort])for(let side of [-1,1]){
   if(m===player)vector.set(5.02*side,.01,2.62).applyMatrix4(m.matrixWorld);
   else vector.set(3.8*side,0,2).applyMatrix4(m.matrixWorld);
   let pt=project(vector.x,vector.y,vector.z);if(!pt)continue;
   let end=project(vector.x,vector.y+.15,vector.z+(m===player?(slim?9:6):26));if(!end)continue;
   let grad=c.createLinearGradient(pt.x,pt.y,end.x,end.y);grad.addColorStop(0,'#f4ffffaf');grad.addColorStop(1,'#d4ffff00');
   line(pt,end,grad,Math.max(1,h/560))
  }
 }else{
  if(g.beam){
   let b=g.beam,active=b.remaining<=.38;
   c.save();
   for(let sign of [-1,1]){
    let a=project(b.x+sign*b.width,g.p.y,-132),end=project(b.x+sign*b.width,g.p.y,6);
    if(a&&end){c.setLineDash([7,5]);line(a,end,'#ff9651ce',1.6)}
   }
   c.setLineDash([]);
   if(active)for(let i=-6;i<=6;i++){
    let x=b.x+i*b.width/6,z=-135+((clock*415+i*38)%145+145)%145;
    let pt=project(x,g.p.y,z),end=project(x,g.p.y,z-19);
    if(pt&&end){line(pt,end,'#ff7933ac',3);line(pt,end,'#fffbe7',1.4)}
   }
   c.restore()
  }
  for(let a of g.enemies){
   if(a.z>-24||a.kind==='fort')continue;
   let m=actors.get(a);
   if(!m)continue;
   for(let side of [-1,1]){
    vector.set(side*a.r*.86,.08,1.45).applyMatrix4(m.matrixWorld);
    let pt=project(vector.x,vector.y,vector.z),end=project(vector.x+a.bank*9,vector.y-2,vector.z+20);
    if(!pt||!end)continue;
    let grad=c.createLinearGradient(pt.x,pt.y,end.x,end.y);
    grad.addColorStop(0,a.hp/a.max<.35?'#333538d0':'#f6fbffc2');grad.addColorStop(1,'#acdaff00');
    line(pt,end,grad,clamp(h/(14-a.z)*.42,1,6));
   }
  }
  ordnance.draw(c,g,project,h);
  for(let q of g.shots){
   if(q.kind==='rocket')continue;
   let pt=project(q.x,q.y,q.z);if(!pt)continue;
   if(!trails.has(q))trails.set(q,[]);
   let tr=trails.get(q);tr.push({x:q.x,y:q.y,z:q.z});if(tr.length>14)tr.shift();
   let old=tr[0],enemy=q.side<0;
   let tail=project(old.x,old.y,old.z)||pt;
   if(!enemy){
    let k=Math.max(0,1-.045/q.age);tail=project(q.x*k+q.ox*(1-k),q.y*k+q.oy*(1-k),q.z*k-3*(1-k))||pt;
   }
   let scale=clamp(h/(16-q.z),2,16),rad=enemy?scale*.34:1;
   if(enemy){
    let grad=c.createLinearGradient(pt.x,pt.y,tail.x,tail.y);
    grad.addColorStop(0,'#ffb964');grad.addColorStop(.28,'#ccc8bfb5');grad.addColorStop(1,'#f1fbff00');
    line(pt,tail,grad,clamp(scale*.24,1.5,4));
    let glow=c.createRadialGradient(pt.x,pt.y,0,pt.x,pt.y,rad*4.8);
    glow.addColorStop(0,'#fff');glow.addColorStop(.17,'#fff4cb');glow.addColorStop(.36,'#f96826f5');glow.addColorStop(1,'#ff9b4700');
    circle(pt.x,pt.y,rad*4.8,glow);
   }else{line(pt,tail,'#f99b3c8c',3);line(pt,tail,'#fff4cd',1.12)}
  }
  for(let q of trails.keys())if(q.dead||g.ending||!g.shots.includes(q))trails.delete(q);
  const load=Math.max(g.p.thrust*.64,Math.abs(g.p.bank),Math.min(1,g.p.roll*3));
  if(load>.27)for(let sign of [-1,1]){
   let prev;
   for(let i=0;i<12;i++){
    let f=i/11;
    vector.set(sign*(5.02+.12*f),.01+f*.12,2.62+f*6.6).applyMatrix4(player.matrixWorld);
    let pt=project(vector.x+f*f*g.p.bank*1.8,vector.y-f*f*.2,vector.z);
    if(pt&&prev){
     c.globalAlpha=load*(1-f)*.33;line(prev,pt,'#eaf3fd',1+f*5);
     c.globalAlpha=load*(1-f)*.12;line(prev,pt,'#eaf3fd',4+f*14)
    }prev=pt
   }
  }
 }
 clouds=clouds.filter(b=>{
  let t=clock-b.at,f=t/b.life;if(f>=1)return false;if(t<0)return true;
  let gravity=b.m?0:10;
  let pt=project(b.x+b.vx*t,b.y+b.vy*t-gravity*t*t,b.z+t*b.vz);if(!pt)return false;
  let s=clamp(h/(19-b.z-t*b.vz),2,38)*b.size;c.globalAlpha=1-f;
  if(b.ring){
   let r=s*14*(1-f);let gr=c.createRadialGradient(pt.x,pt.y,0,pt.x,pt.y,r);gr.addColorStop(0,'white');gr.addColorStop(.23,'#ffeaad');gr.addColorStop(1,'#ff802000');circle(pt.x,pt.y,r,gr)
  }else if(b.m){
   let r=s*(b.fire?2.3+f*3:2+f*4.5);
   c.drawImage(smokeTiles[b.index+(b.fire?5:0)],pt.x-r,pt.y-r,2*r,2*r)
  }else{
   let past=t-.035,old=project(b.x+b.vx*past,b.y+b.vy*past-gravity*past*past,b.z+past*b.vz);
   if(old)line(pt,old,b.flare?'#fff7cb':f<.26?'#fff8cb':f<.56?'#ffab4d':'#423931',Math.min(5,Math.max(1,s*(1-f)*.18)));
   if(b.flare){circle(pt.x,pt.y,3,'#fffdea');circle(pt.x,pt.y,7,'#ffb04777')}
  }return true;
 });
 tags=tags.filter(tag=>clock-tag.at<.85);
 if(tags.length){c.globalAlpha=1-(clock-tags[tags.length-1].at)/.85;txt(tags[tags.length-1].text,w*.036,Math.max(22,h*.054)+51*unit,14,'#fff2d5')}
 c.restore()
}
function circle(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()}
function line(a,b,col,thick){let c=ctx;c.strokeStyle=col;c.lineWidth=thick;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()}
function txt(s,x,y,sz,col='#fff',align='left'){
 let c=ctx;c.fillStyle=col;c.textAlign=align;c.font='bold '+Math.max(11,Math.round(sz*unit))+'px "Malgun Gothic",sans-serif';c.textBaseline='middle';c.fillText(s,x,y)
}
function reticle(pt,r,color,l=8){
 let c=ctx;c.lineWidth=1.35;c.strokeStyle=color;
 for(let a of [-1,1])for(let b of [-1,1]){
  let x=pt.x+r*a,y=pt.y+r*b;c.beginPath();c.moveTo(x-a*l,y);c.lineTo(x,y);c.lineTo(x,y-b*l);c.stroke()
 }
}
function hud(){
 const c=ctx,p=g.p,s=unit,mid=w*.5,white='#f1f5f3',gold='#f5be77',aqua='#afffd0',red='#ff8061';
 c.save();
 let grad=c.createLinearGradient(0,0,0,Math.min(h*.29,200*s));grad.addColorStop(0,'#00182cc4');grad.addColorStop(1,'#001b3100');c.fillStyle=grad;c.fillRect(0,0,w,h*.31);
 grad=c.createLinearGradient(0,h,0,h-117*s);grad.addColorStop(0,'#001728c7');grad.addColorStop(1,'#09203200');c.fillStyle=grad;c.fillRect(0,h-117*s,w,117*s);
 if(g.flash>0){let a=c.createRadialGradient(mid,h/2,h*.19,mid,h/2,Math.max(h,w)*.66);a.addColorStop(0,'#f8191500');a.addColorStop(1,'#ff3d05');c.globalAlpha=g.flash*1.9*vis.flash*.01;c.fillStyle=a;c.fillRect(0,0,w,h);c.globalAlpha=1}
 c.shadowColor='#041925';c.shadowBlur=3;c.shadowOffsetY=1;
 // Low-altitude flight tapes. Ticks scroll continuously with actual speed and altitude.
 if(vis.tapes&&!slim&&w>680&&h>400){
  const bandY=h*.49,dx=Math.min(w*.327,h*.59),ink='#d2ffe0';
  c.save();c.globalAlpha=.85;
  for(let side of [-1,1]){
   let x=mid+side*dx,val=side===1?p.y:(g.speed||97)*3.6,inc=side===1?2:10;
   txt(side===1?'고도':'시속',x,bandY-82*s,13,ink,'center');
   const a=val/inc;
   for(let i=Math.floor(a)-4;i<=Math.ceil(a)+4;i++){
    let y=bandY+(a-i)*14*s;
    if(Math.abs(y-bandY)<14*s||Math.abs(y-bandY)>69*s)continue;
    line({x:x+side*14*s,y},{x:x+side*(i%2?7:2)*s,y},ink,1);
    if(i%4===0)txt(i*inc,x-side*4*s,y,12,ink,side===1?'right':'left')
   }
   c.strokeStyle=ink;c.lineWidth=1.15;c.strokeRect(x-22*s,bandY-10*s,44*s,20*s);
   txt(String(Math.round(val)),x,bandY,14,ink,'center')
  }
  c.restore()
 }
 for(let a of g.enemies){
  let pt=project(a.x,a.y,a.z),locked=g.locks.includes(a),r=clamp(a.r*h/(20-a.z)*(a.leader?2.12:1.56),12*s,Math.min(w,h)*.22);
  if(!pt||a.z>-6)continue;
  if(pt.x<10||pt.x>w-10||pt.y<15||pt.y>h-15){
   txt(pt.x<mid?'◀':'▶',pt.x<mid?13:w-13,clamp(pt.y,82*s,h-90*s),16,gold,'center');continue
  }
  if(a.leader||a.lock>0||a.z<-140)reticle(pt,r,locked?aqua:a.lock>0?gold:'#ffb188',Math.min(12*s,r*.46));
  if(vis.distances&&locked&&g.locks[0]===a)txt(Math.round(-a.z)+' m',pt.x,pt.y-r-11*s,12,aqua,'center');
  if(a.hit>0){c.save();c.globalAlpha=.6;circle(pt.x,pt.y,4*s,white);c.restore()}
 }
 const aim=project(p.x*1.18,p.y+1.4,-123);
 const targets=g.locks.filter(a=>!a.gone&&a.reserved<a.hp);
 const ready=targets.length>0&&p.ammo>0&&p.rocket===0&&!p.roll&&!g.ending&&!g.over;
 const firing=clock-launchTime<.54;
 const requested=held('KeyX')||held('MouseX')||hintEnd>clock;
 const action=touch?'미사일':label('KeyX');
 let msg=ready?action+'  발사  ·  '+Math.min(p.ammo,targets.length)+'대':'';
 if(firing)msg=launchN+'발 발사';
 else if(!ready&&requested&&!g.ending){
  msg=!p.ammo?'재장전 '+Math.max(0,1.85-p.stock).toFixed(1)+'초':p.rocket?'발사 준비 중':g.locks.some(a=>!a.gone)?'미사일 추적 중':g.enemies.length?'적기를 중앙에 조준':'표적 대기 중';
 }
 const rb=$('rocket');
 if(touch){
  rb.classList.toggle('locked',!!ready);rb.classList.toggle('firing',firing);
  const label=firing?'발사 중':ready?'발사 ×'+Math.min(targets.length,p.ammo):p.ammo?'미사일':'재장전';
  if(rb.textContent!==label)rb.textContent=label;
 }
 if(aim&&!p.roll){
  let x=aim.x,y=aim.y;
  const size=s*vis.aimSize*.01,col=g.pulse?gold:g.locks.length?aqua:({cyan:'#71eeff',lime:'#c6ff48',amber:'#ffb040',pink:'#ff8bda'}[vis.aimColor]||white);
  c.strokeStyle=col;c.lineWidth=1.2;
  c.beginPath();c.arc(x,y,12*size,0,tau);c.stroke();circle(x,y,1.65,col);
  for(let i of [0,1,2]){let dx=Math.cos(i*tau/4)*size,dy=Math.sin(i*tau/4)*size;line({x:x+dx*12,y:y+dy*12},{x:x+dx*(i===1?20:28),y:y+dy*(i===1?20:28)},col,1.25)}
  if(msg){
   let yy=y+Math.max(37*s,21*size+16*s),bw=Math.max(94,msg.length*10)*s+18;
   c.fillStyle='#03141cc4';c.fillRect(x-bw/2,yy-12*s,bw,24*s);
   txt(msg,x,yy,14,firing?gold:ready?aqua:white,'center')
  }
 }
 const left=w*.036,top=Math.max(22,h*.054);
 txt(fmt(g.score),left,top+3,28);txt((g.combo>1?g.combo+'연속 격추':'격추 '+g.kills),left,top+30*s,15,g.combo>1?gold:white);
 let cy=slim?90:(w<660?64:top);
 if(g.boss&&!g.ending){
  txt(g.leader+'   '+Math.ceil(100*g.hp/g.top)+'%',mid,cy,17,white,'center');let b=Math.min(w*.4,350*s);
  c.fillStyle='#092034aa';c.fillRect(mid-b/2,cy+16*s,b,7*s);c.fillStyle='#ff744e';c.fillRect(mid-b/2,cy+16*s,b*g.hp/g.top,7*s)
 }else txt('0'+(zone+1)+'   '+g.title+'    /    '+Math.max(1,g.wave+1)+' 편대',mid,cy,16,white,'center');
 if(expire>clock)txt(call,mid,cy+49*s,slim?16:20,gold,'center');
 else if(vis.hints&&g.clock<7&&g.zone===0&&!touch&&h>410)txt(label('KeyZ')+'  기관포   ·   '+label('KeyX')+'  미사일   ·   '+label('KeyC')+'  회피',mid,cy+38*s,14,white,'center');
 let danger=g.shots.some(q=>q.side<0&&q.z>-90&&Math.hypot(p.x-q.tx,p.y-q.ty)<7.8);
 if(danger&&!p.safe&&!p.roll)txt((p.cool?'방향 전환':touch?'회피 버튼':label('KeyC')+'  회피'),mid,h*.687,19,Math.sin(clock*21)>0?gold:'#ff9e7a','center');
 const ww=Math.min(180*s,w*.31),base=h-Math.max(20*s,18);
 txt('장갑   '+p.hp,left,base-42*s,16,p.hp<31?red:white);
 for(let i=0;i<10;i++){c.fillStyle=i*10<p.hp?(p.hp<31?red:aqua):'#123348aa';c.fillRect(left+i*ww/10,base-24*s,ww/10-2,8*s)}
 c.fillStyle='#032034';c.fillRect(left,base-9*s,ww,4*s);c.fillStyle='#78c9ff';c.fillRect(left,base-9*s,ww*p.boost,4*s);
 txt((touch?'':'['+label('KeyX')+']  ')+'미사일   '+p.ammo+' / 8',w-left,base-42*s,16,ready?aqua:p.ammo?white:gold,'right');
 for(let i=0;i<8;i++){c.fillStyle=i<p.ammo?gold:'#152c3d';c.fillRect(w-left-ww+i*ww/8,base-24*s,ww/8-3,8*s)}
 c.fillStyle='#032034';c.fillRect(w-left-ww,base-9*s,ww,4*s);c.fillStyle=gold;c.fillRect(w-left-ww,base-9*s,ww*(p.ammo===8?1:p.stock/1.85),4*s);
 if(vis.tapes&&!slim&&(w<=680||h<=400))txt('시속 '+Math.round((g.speed||97)*3.6)+'㎞',mid,base-35*s,16,white,'center');
 txt(p.cool?'회피 '+p.cool.toFixed(1):'회피 준비',mid,base-12*s,15,p.cool?gold:aqua,'center');
 c.restore()
}

let queued={},mouse=null,drag=null,axisX=0,axisY=0;
const label=k=>controls.label(k);
function clearMouse(){
 mouse=drag=null;
 for(const k of ['MouseZ','MouseX','MouseC','MouseBoost'])press[k]=false;
}
function axis(n,dead,gain,invert=false,curve=100){
 let a=clamp((Math.abs(n)-dead*.01)/(1-dead*.01),0,1);
 return Math.sign(n)*(invert?-1:1)*clamp(Math.pow(a,curve*.01)*gain*.01,0,1)
}
function pilot(){
 const o=controls.cfg,p=g.p;
 let x=(+!!press.ArrowRight)-(+!!press.ArrowLeft),y=(+!!press.ArrowUp)-(+!!press.ArrowDown);
 const move=(val,target)=>{
  const ms=target?o.ramp:o.brake;
  return ms?val+clamp(target-val,-1000/(60*ms),1000/(60*ms)):target
 };
 axisX=move(axisX,x);axisY=move(axisY,y);
 x=axisX*o.turn*.01;y=axisY*(o.pitchPower??o.turn)*.01;
 if(finger){x=finger.x;y=finger.y}
 else if(mouse&&!steering()){
  x=mouse.x;y=mouse.y;
  if(o.mode==='follow'){
   // Approach a world-space target with velocity damping. A stationary pointer holds position.
   const k=o.ease*.001;
   x=clamp((x*42-p.x)*k-p.vx*.009,-1,1);
   y=clamp((y*(y>0?18:13)+24-p.y)*k*1.5-p.vy*.012,-1,1)
  }
 }
 return {x,y,fire:!!(autoGun||held('KeyZ')||held('Space')||held('MouseZ')||(finger&&o.auto)||held('TouchGun')),missile:held('KeyX')||held('MouseX'),dodge:held('KeyC')||held('MouseC'),boost:press.ShiftLeft||press.ShiftRight||press.MouseBoost}
}
function steering(){return press.ArrowLeft||press.ArrowRight||press.ArrowUp||press.ArrowDown}

function wipe(){physical.clear();press={};finger=null;queued={};clearMouse();axisX=axisY=0}
function held(k){return !!press[k]||(queued[k]||0)>clock}
function push(k){press[k]=true;if(k==='KeyX')hintEnd=clock+1.15;if(k==='TouchGun'||k==='KeyZ'||k==='Space'||k==='KeyC'||k==='KeyX')queued[k]=clock+(k==='KeyX'?.46:.09)}
function tools(){let play=mode==='play';$('touchGun').hidden=controls.cfg.auto;$('pauseSettings').hidden=mode!=='pause'&&mode!=='help';$('home').hidden=mode!=='home'&&mode!=='help';$('pause').hidden=!play;$('touch').hidden=!touch||!play;$('dialog').hidden=play||mode==='home';if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur()}
function select(i){zone=i;routes.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));$('mission').textContent=messages[i]}
function menu(){autoGun=false;mode='home';g=null;release();wipe();trails.clear();tags=[];clouds=[];tools();select(zone)}
function start(i,prev=null){
 autoGun=false;wipe();ordnance.reset();launchTime=passTime=-9;slow=0;hintEnd=-1;zone=i;g=new Battle(i,level,prev);mode='play';release();trails.clear();clouds=[];tags=[];acc=expire=freeze=0;audio.unlock();audio.event('start');tools();banner(touch?(controls.cfg.auto?'화면을 끌어 조종하고 사격하세요':'화면을 끌어 조종하고 기관포 버튼으로 사격하세요'):messages[i],2.1);
}
function resume(){mode='play';tools();wipe();audio.unlock()}
function dialog(m){
 mode=m;wipe();tools();
 if(m==='pause')audio.update(false);
 let help=m==='help',pause=m==='pause',pass=m==='clear',win=m==='win',dead=m==='dead';
 $('heading').textContent=help?'비행 조작법':pause?'일시 정지':win?'전 해역 확보':pass?'해역 확보':'기체 격추';
 $('eyebrow').textContent=help?'출격 안내':g.title;
 $('body').innerHTML=help?controls.help():pause?controls.pause():'<dl><dt>작전 점수</dt><dd>'+fmt(g.score)+'</dd><dt>격추</dt><dd>'+g.kills+'대</dd><dt>최다 연속 격추</dt><dd>'+g.best+'대</dd></dl>'+(pass?'<p>다음 해역에서 장갑을 42만큼 수리하고 미사일을 채웁니다.</p>':'');
 $('next').textContent=help?'출격하기':pause?'계속하기':pass?'다음 해역':win?'처음부터':'다시 도전';
 $('back').textContent=help?'돌아가기':'첫 화면';$('dismiss').hidden=!help&&!pause;
 if(dead||win||pass){record=Math.max(record,g.score);$('best').textContent=fmt(record);try{localStorage.setItem('tidebreak.1',record)}catch{}audio.event(dead?'dead':'win')}
}
function confirm(){if(mode==='pause')resume();else if(mode==='clear')start(zone+1,g);else start(mode==='win'?0:zone)}
function escape(){if(mode==='play')dialog('pause');else if(mode==='pause')resume();else if(mode!=='home')menu()}
function syncSound(){controls.cfg.silence=mute;audio.mute(mute);$('wav').setAttribute('d',mute?'M16 9l6 6m0-6l-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14');$('sound').setAttribute('aria-label',mute?'소리 켜기':'소리 끄기')}
syncSound();routes.forEach((b,i)=>b.onclick=()=>select(i));
$('go').onclick=()=>start(zone);$('help').onclick=()=>dialog('help');$('back').onclick=menu;$('pause').onclick=$('dismiss').onclick=escape;$('next').onclick=confirm;
$('sound').onclick=()=>{mute=!mute;audio.unlock();syncSound();try{localStorage.setItem('tidebreak.mute',mute?'y':'n')}catch{}};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{if(mode==='play')banner('이 브라우저는 전체 화면을 지원하지 않습니다.')}};
if(!document.fullscreenEnabled)$('full').hidden=true;
function configure(){
 if(controls.active)return;
 if(mode==='play')dialog('pause');
 wipe();controls.open(()=>{
  mute=!!controls.cfg.silence;syncSound();applySettings(controls.cfg);
  try{localStorage.setItem('tidebreak.mute',mute?'y':'n')}catch{}
  if(mode==='pause'||mode==='help')dialog(mode);else tools()
 })
}
$('settings').onclick=$('pauseSettings').onclick=configure;
addEventListener('resize',()=>{clearMouse();finger=null});
addEventListener('keydown',e=>{
 if(controls.active)return;
 const code=controls.key(e.code);
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if((e.code==='Enter'||e.code==='Space')&&e.target.tagName==='BUTTON'&&mode!=='play')return;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter','Escape'].includes(e.code))e.preventDefault();
 if(e.repeat)return;
 if(code==='KeyO'&&['home','play','pause','help'].includes(mode)){e.preventDefault();configure();return}
 if(code==='KeyM'){e.preventDefault();$('sound').click();return}
 if(e.code==='Escape'||code==='KeyP'){escape();return}
 if(mode!=='play'){
  if(e.code==='Enter'||e.code==='Space')confirm();
  else if(mode==='home'&&e.code.startsWith('Arrow'))select((zone+(e.code==='ArrowRight'?1:2))%3);
  return
 }
 if(!code)return;
 e.preventDefault();
 if(code==='KeyT'){autoGun=!autoGun;banner(autoGun?'기관포 자동 사격 켜짐':'기관포 자동 사격 꺼짐');return}
 if(code==='KeyH'){vis.tapes=controls.cfg.tapes=!vis.tapes;try{localStorage.setItem('tidebreak.controls.v1',JSON.stringify(controls.cfg))}catch{}banner(vis.tapes?'계기 표시 켜짐':'계기 표시 꺼짐');return}
 if(code.startsWith('Arrow'))mouse=null;
 physical.set(e.code,code);push(code)
});
addEventListener('keyup',e=>{
 const k=physical.get(e.code);physical.delete(e.code);
 if(k&&![...physical.values()].includes(k))press[k]=false
});
addEventListener('blur',()=>{wipe();if(mode==='play')dialog('pause')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')dialog('pause')});
can.oncontextmenu=e=>e.preventDefault();
const mouseCodes={KeyZ:'MouseZ',KeyX:'MouseX',KeyC:'MouseC',ShiftLeft:'MouseBoost'};
function point(e){
 if(mode!=='play'||controls.active)return;
 const o=controls.cfg;
 if(e.pointerType==='mouse'){
  if(e.clientX<0||e.clientX>=w||e.clientY<0||e.clientY>=h){clearMouse();return}
  const heldButtons=e.buttons||0;
  o.buttons.forEach((binding,i)=>{
   const k=mouseCodes[binding];if(!k)return;
   const down=!!(heldButtons&(1<<i));
   if(down&&!press[k]){
    if(k==='MouseX')hintEnd=clock+1.15;
    if(k!=='MouseBoost')queued[k]=clock+(k==='MouseX'?.46:.09)
   }
   press[k]=down
  });
  if(o.mode==='off'||steering()||finger)return;
  let dx=e.clientX*2/w-1,dy=1-e.clientY*2/h;
  if(o.mode==='drag'){
   if(!(heldButtons&1)){mouse=drag=null;return}
   if(!drag)drag={x:e.clientX,y:e.clientY};
   const r=Math.min(125,Math.min(w,h)*.2);
   dx=(e.clientX-drag.x)/r;dy=(drag.y-e.clientY)/r
  }else if(e.type!=='pointermove')return;
  mouse={x:axis(dx,o.dead,o.sx,false,o.curve),y:axis(dy,o.dead,o.sy,o.reverse,o.curve)};
  return
 }
 if(!finger&&e.buttons&&e.type==='pointerdown'){clearMouse();finger={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:0,y:0}}
 if(finger?.id===e.pointerId){
  let r=Math.min(95,Math.min(w,h)*.17);
  finger.x=axis((e.clientX-finger.ox)/r,o.td,o.tx);
  finger.y=axis((finger.oy-e.clientY)/r,o.td,o.ty,o.treverse)
 }
}
can.onpointerdown=e=>{if(mode!=='play')return;e.preventDefault();if(e.pointerType==='touch'){touch=true;tools()}can.setPointerCapture(e.pointerId);point(e)};
can.onpointermove=point;
can.onpointerleave=e=>{if(e.pointerType==='mouse')clearMouse()};
can.onpointerup=can.onlostpointercapture=can.onpointercancel=e=>{
 if(e.pointerType==='mouse'){
  const keep=controls.cfg.mode!=='drag'&&e.type!=='pointercancel'?mouse:null;
  clearMouse();mouse=keep
 }
 if(finger?.id===e.pointerId)finger=null
};
for(let [id,key] of [['touchGun','TouchGun'],['rocket','KeyX'],['roll','KeyC'],['fast','ShiftLeft']]){
 const b=$(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);push(key);e.preventDefault()};b.onpointercancel=b.onpointerup=b.onlostpointercapture=()=>press[key]=false
}
function frame(now){
 const step=vis.fps>0?1000/Number(vis.fps):0;
 if(step&&now+.7<deadline){requestAnimationFrame(frame);return}
 deadline=step?(now-deadline>step?now+step:deadline+step):0;
 if(now-fpsStart>500){fpsValue=Math.round(1000*fpsCount/(now-fpsStart));fpsCount=0;fpsStart=now}fpsCount++;
 const d=Math.min(.09,(now-last)/1000||0);last=now;
 if(mode==='home'||mode==='help'){clock+=d;scroll+=d*62}
 if(mode==='play'){
  freeze-=d;
  if(freeze<=0)acc+=d*(slow>0?.54:1);
  slow=Math.max(0,slow-d);
  while(acc>=1/60&&mode==='play'){
   const u=pilot();
   const pre=g.travel;g.tick(1/60,u);scroll+=g.travel-pre;clock+=1/60;acc-=1/60;
   for(let e of g.events)event(e);g.events.length=0;
   if(g.over)dialog(g.over)
  }
 }
 audio.update(mode==='play',g?.p.thrust||0,g?.p.bank||0,zone,!!g?.boss);
 stage();ctx.clearRect(0,0,w,h);fx();if(g)hud();
 if(g&&autoGun&&mode==='play')txt('자동 사격',w*.036,h-Math.max(20*unit,18)-66*unit,13,'#ffcf83');
 if(vis.meter)$('meter').textContent=fpsValue+' FPS · '+can.width+' × '+can.height;
 $('meter').hidden=!vis.meter;
 requestAnimationFrame(frame)
}
tools();requestAnimationFrame(frame)
})();
