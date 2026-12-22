'use strict';
(function(G){
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),abs=Math.abs, sin=Math.sin, cos=Math.cos;
const settings={
 dart:[24,4.7,300],heavy:[57,7,650],ace:[106,5.3,1150],fort:[2120,12,7000]
};
const sectorNames=['백파 군도','적운 협곡','천둥 전선'];
const leaders=['붉은 매','쌍둥이 송곳니','공중 요새 해일'];
class Battle{
 constructor(zone=0,level=1,previous=null){
  this.zone=zone;this.level=level;this.clock=0;this.travel=0;this.frame=0;this.wave=-1;this.timer=1.25;this.boss=false;this.over='';this.ending=0;
  this.p={x:0,y:24,z:0,vx:0,vy:0,bank:0,pitch:0,hp:previous?Math.min(100,previous.p.hp+42):100,boost:1,thrust:0,roll:0,side:1,cool:0,ammo:8,stock:0,gun:0,rocket:0,safe:1.4};
  this.enemies=[];this.shots=[];this.events=[];this.locks=[];this.score=previous?previous.score:0;this.kills=previous?previous.kills:0;this.chain=0;this.combo=0;this.best=previous?previous.best:0;this.stageKills=0;this.seed=1921+zone*41;this.serial=0;this.flash=0;this.pulse=0;this.title=sectorNames[zone];this.leader=leaders[zone];this.top=0;this.hp=0;this.streak=0;
 }
 rand(){this.seed=(1664525*this.seed+1013904223)>>>0;return this.seed/4294967296}
 event(type,a={},value=0){this.events.push({type,x:a.x||0,y:a.y||0,z:a.z||0,value})}
 add(kind,x,y,d,pattern,dir=1,leader=false){
  const [base,r,score]=settings[kind],hp=Math.round((leader?(kind=='ace'?(this.zone==0?1040:810):base):base)*(this.level===0?.76:1));
  const a={id:++this.serial,kind,x,y,z:-d,ox:x,oy:y,age:0,bank:0,pitch:0,hp,max:hp,r,score,leader,pattern,dir,lock:0,burst:0,shoot:1.55+this.rand()*2,phase:0,hit:0,reserved:0};
  this.enemies.push(a);return a;
 }
 spawn(){
  this.wave++;const w=this.wave,k=this.zone,dir=w%2?-1:1;
  if(w>=5+k){
   this.boss=true;this.event('boss');
   if(k==2)this.add('fort',0,33,400,6,1,true);
   else for(let i=0;i<=k;i++)this.add('ace',k?(i?35:-35):0,27,285+i*50,6,i?-1:1,true);
   this.hp=this.top=this.enemies.filter(a=>a.leader).reduce((s,a)=>s+a.hp,0);this.timer=7;return
  }
  const n=w===0?3+k:4+(w%2)+k;
  for(let i=0;i<n;i++){
   let x=(i-(n-1)/2)*(n>5?12:16),y=24+sin(i*1.7)*8,d=245+abs(x)*2.7;
   if(w===0){x=i===0?0:Math.ceil(i/2)*17*(i%2?-1:1);y=25+(i%3)*3;d=178+i*36}
   if(w%3===1){x=dir*(47-i*9);y=15+i*4;d=268+i*45}
   if(w%3===2){x=(i%2?1:-1)*(38+i*2);d=225+i*40}
   const kind=(w>1||k)&&i===0?'heavy':(w>=3&&i===n-1?'ace':'dart');
   this.add(kind,x,y,d,w%5,dir);
  }
  this.timer=7.5-k*.35;
 }
 ai(a,dt){
  let p=this.p,t=a.age+=dt,k=this.zone,x=a.x,y=a.y,d=-a.z;
  a.hit=Math.max(0,a.hit-dt);
  let zspeed=35+this.zone*5+this.p.thrust*24;
  if(a.leader){
   a.z+=Math.min(65*dt,Math.max(0,d-(a.kind=='fort'?134:99))*.03);
   const rage=a.hp/a.max<.43;
   if(rage&&!a.phase){a.phase=1;this.event('rage',a);a.shoot=.6}
   if(a.kind=='fort'){
    a.x=sin(t*(rage?.74:.47))*32;a.y=29+sin(t*1.1)*9;a.z+=sin(t*.7)*dt*6;
    if(t>8&&t%8<dt&&this.enemies.length<4)for(let s of [-1,1])this.add('dart',s*36,18,215,2,s);
    if(t>5&&t%6.6<dt){
     this.beam={x:p.x,remaining:1.82,width:rage?11:8};
     this.event('beam',a);this.event('warning',a)
    }
   }else{
    a.x=a.dir*(sin(t*(rage?1.24:.86)+a.dir*.52)*34+(k?12:0));a.y=26+sin(t*1.4+a.dir)*13;a.z+=dt*18*sin(t*1.6);
    if(t>6&&t%7<dt&&this.enemies.length<3)this.add('dart',-a.dir*40,22,200,2,a.dir);
   }
  }else{
   if(a.pattern===0){a.x=a.ox+sin(t*1.14)*Math.min(14,5+t*1.4);a.y=a.oy+sin(t*.9+a.id)*4}
   if(a.pattern===1){a.x=a.ox-a.dir*(t*13-6*sin(t));a.y=a.oy+sin(t*1.8)*6}
   if(a.pattern===2){a.x=a.ox*cos(t*.53);a.y=a.oy+sin(t*1.3)*9}
   if(a.pattern===3){a.x=a.ox*.66+24*sin(t*1.2+a.id);a.y=26+14*cos(t*1.1+a.id)}
   if(a.pattern===4){a.x=a.ox+19*sin(t*.8);a.y=25+16*cos(t*1.7+a.id)}
   if(a.kind==='ace'){a.x=37*sin(t*1.1);a.y=26+12*sin(t*1.7);zspeed*=.83}
   if(a.kind==='heavy')zspeed*=.8;
   a.z+=dt*(zspeed+(d<40?35:0));
  }
  a.bank+=(-clamp((a.x-x)/dt*.023,-1.1,1.1)-a.bank)*dt*6;
  a.pitch+=(clamp((a.y-y)/dt*.01,-.26,.26)-a.pitch)*dt*5;
  if(d<5&&d>2&&Math.hypot(a.x-p.x,a.y-p.y)<a.r+1.1){this.hurt(21);a.gone=true}
  if(a.z>22){a.gone=true;return}
  a.shoot-=dt;
  if(a.shoot<=0&&d>58&&d<238){
   let strong=a.leader||a.kind==='heavy'||a.kind==='ace',n=a.kind==='fort'?(a.phase?5:3):strong?2:1;
   const delay=Math.max(.92,Math.min(2.4,d/(86+9*k)))*(this.level?1:1.2);
   for(let j=0;j<n;j++){
    let s=j-(n-1)/2;
    let tx=p.x+clamp(p.vx*.2,-7,7)+s*12,ty=p.y+clamp(p.vy*.14,-4,4)+sin(j*2)*3;
    let sx=a.x+(a.kind==='fort'?s*8:0);
    this.shots.push({x:sx,y:a.y,z:a.z,vx:(tx-sx)/delay,vy:(ty-a.y)/delay,vz:d/delay,x0:sx,y0:a.y,z0:a.z,tx,ty,age:0,life:delay,side:-1,kind:strong?'danger':'bolt',power:strong?16:12});
   }
   this.event('warning',a);a.shoot=(a.leader?(a.phase?1.24:1.95):3.9)+this.rand()*.62;
  }
 }
 hurt(power){
  let p=this.p;if(p.safe>0||p.roll>0||this.ending)return;
  p.hp=Math.max(0,p.hp-Math.round(power*(this.level?1:.62)));p.safe=1.08;this.flash=.38;this.combo=this.chain=0;this.event('hurt',p);
  if(!p.hp){this.event('boom',p,2);this.over='dead'}
 }
 damage(a,amount){
  if(a.gone)return;
  a.hp-=amount;a.hit=.085;this.pulse=.12;this.event('hit',a);
  if(a.hp>0)return;
  a.gone=true;this.kills++;this.stageKills++;this.combo=Math.min(8,this.combo+1);this.chain=3.2;this.best=Math.max(this.best,this.combo);
  let pts=Math.round(a.score*(1+(this.combo-1)*.25))+(a.leader?2400:0);
  this.score+=pts;this.event('kill',a,pts);this.event('boom',a,a.leader?2.6:a.kind=='heavy'?1.4:1);
  if(this.stageKills%5===0){this.p.hp=Math.min(100,this.p.hp+7);this.p.ammo=Math.min(8,this.p.ammo+2);this.event('repair')}
 }
 tick(dt,u){
  if(this.over)return;
  let p=this.p;this.frame++;this.clock+=dt;this.flash=Math.max(0,this.flash-dt);this.pulse=Math.max(0,this.pulse-dt);this.chain-=dt;if(this.chain<=0)this.combo=0;
  if(this.ending){this.travel+=120*dt;this.ending-=dt;if(this.ending<=0)this.over=this.zone==2?'win':'clear';return}
  for(let n of ['safe','cool','roll','rocket','gun'])p[n]=Math.max(0,p[n]-dt);
  if(u.dodge&&p.cool===0){p.roll=.76;p.cool=3.2;p.side=u.x?Math.sign(u.x):p.x>0?-1:1;p.safe=.91;this.event('evade',p)}
  let thrust=u.boost&&p.boost>.015?1:0;
  if(!u.boost)p.boost=Math.min(1,p.boost+dt*.21);else p.boost=Math.max(0,p.boost-dt*.32);
  p.thrust+=(thrust-p.thrust)*dt*5;
  this.speed=97+68*p.thrust;this.travel+=dt*this.speed;
  let mx=clamp(u.x||0,-1,1),my=clamp(u.y||0,-1,1);
  p.vx+=(mx*36*(1+p.thrust*.32)-p.vx)*dt*9;p.vy+=(my*24-p.vy)*dt*9;
  p.x=clamp(p.x+dt*(p.vx+(p.roll?p.side*25:0)),-42,42);p.y=clamp(p.y+p.vy*dt,11,42);
  p.bank+=(-mx*.92-p.bank)*dt*6;p.pitch+=(my*.19-p.pitch)*dt*6;
  this.timer-=dt;
  if(!this.boss&&(this.timer<=0||(!this.enemies.length&&this.wave>=0&&this.timer<4.55)))this.spawn();
  for(let a of this.enemies)this.ai(a,dt);
  if(this.beam){
   this.beam.remaining-=dt;
   if(this.beam.remaining<=.38&&abs(p.x-this.beam.x)<this.beam.width)this.hurt(25);
   if(this.beam.remaining<=0)this.beam=null;
  }
  const valid=this.enemies.filter(a=>!a.gone&&a.z<-8&&a.z>-355);
  for(let a of valid){
   const d=-a.z;a.err=Math.hypot(a.x-p.x*(1+d*.0014),a.y-p.y-1.4);
   let inCone=a.err<a.r+Math.min(30,8+d*.113);
   let old=a.lock;
   a.lock=clamp(a.lock+dt*(inCone?3.8:-2.7),0,1);
   if(a.lock===1&&old!==1)this.event('lock',a);
  }
  valid.sort((a,b)=>(a.err-a.r)-(b.err-b.r));
  this.locks=valid.filter(a=>a.lock>=.99).slice(0,4);
  if(u.fire&&!p.gun&&!p.roll){
   p.gun=.076;let a=valid.find(a=>a.err<a.r+4.4-a.z*.026&&a.z>-267);
   const dx=a?a.x:p.x*1.35,dy=a?a.y:p.y+1.4,d=a?-a.z:250;
   const side=this.streak++%2?1.7:-1.7,ox=p.x+side*cos(p.bank),oy=p.y+side*sin(p.bank)+p.pitch*3;
   this.event('gun',p);this.shots.push({side:1,kind:'gun',x:ox,y:oy,ox,oy,z:-3,tx:dx,ty:dy,tz:-d,life:Math.max(.055,d/960),age:0,target:a});
  }
  if(p.ammo<8){p.stock+=dt*(1+p.thrust);if(p.stock>=1.85){p.ammo++;p.stock=0}}else p.stock=0;
  if(u.missile&&p.ammo&&p.rocket===0&&!p.roll){
   let targets=this.locks.filter(a=>a.reserved<a.hp);
   if(targets.length){
    let n=Math.min(p.ammo,targets.length===1&&targets[0].leader?2:targets.length);
    for(let i=0;i<n;i++){
     let a=targets[i%targets.length],sign=i%2?-1:1;
     let amount=a.leader?(a.kind==='fort'&&a.phase?25:32):43;
     a.reserved+=amount;
     this.shots.push({side:1,kind:'rocket',x:p.x+sign*3,y:p.y-.25,z:0,age:0,life:.2-a.z/323,sign,target:a,power:amount});
    }
    p.ammo-=n;p.rocket=.64;this.event('launch',p,n);
   }
  }
  for(let q of this.shots){
   q.age+=dt;
   if(q.side===1){
    let a=q.target;
    let f=Math.min(1,dt/Math.max(dt,q.life-q.age+dt));
    if(a&&a.gone&&q.kind==='rocket'){
     a=valid.find(v=>!v.gone&&v.z<q.z-5&&v.reserved<v.hp);
     if(a){q.target=a;a.reserved+=q.power}else{q.dead=true;continue}
    }
    q.x+=((a?a.x:q.tx)-q.x)*f;q.y+=((a?a.y:q.ty)-q.y)*f;q.z+=((a?a.z:q.tz)-q.z)*f;
    if(q.kind==='rocket'){q.x+=q.sign*dt*14;q.y+=dt*7}
    if(q.age>=q.life){q.dead=true;if(a&&!a.gone){if(q.kind==='rocket')a.reserved-=q.power;this.damage(a,q.power||6)}}
   }else{
    q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
    if(q.z>=-1){
     const r=Math.hypot(q.x-p.x,q.y-p.y);
     if(r<5.7)this.hurt(q.power);
     if((r<9&&r>5.7)||(p.roll&&r<8)){this.score+=90;this.event('near',p)}
     q.dead=true;
    }
   }
  }
  this.shots=this.shots.filter(q=>!q.dead);this.enemies=this.enemies.filter(a=>!a.gone);
  if(this.boss){
   this.hp=this.enemies.reduce((s,a)=>s+(a.leader?a.hp:0),0);
   if(this.hp<=0&&!this.over){
    this.ending=2.15;this.beam=null;this.score+=Math.ceil(p.hp)*30+2000;this.event('clear');this.enemies=[];this.shots=[];
   }
  }
 }
}
G.Battle=Battle;
})(typeof window==='undefined'?globalThis:window);
