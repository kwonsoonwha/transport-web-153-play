'use strict';
const Game=(()=>{
const {dt,bases,pitches,pitch,fly,advance,strike,forecast,clamp}=Physics;
const rand=(x=1)=>(Math.random()*2-1)*x,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const defense=[[0,18.44],[0,-1],[19,22],[11,34],[-12,33],[-20,23],[-44,65],[0,83],[44,65]];
const fieldNames=['투수','포수','1루수','2루수','유격수','3루수','좌익수','중견수','우익수'];
const baseName=i=>i===4?'홈':i+'루';
const aiRates=[.72,1,1.2];
class Match{
 constructor(innings,level,fx=()=>{}){
  this.fx=fx;this.innings=innings;this.practice=!innings;this.level=level;this.rate=aiRates[level];
  this.score=[0,0];this.side=0;this.inning=1;this.line=[0,0];this.outs=this.s=this.b=0;this.loaded=[false,false,false];this.type=0;this.sequence=[];this.time=0;this.stats=[0,0,0];this.reset();
 }
 phase(s){this.state=s;this.t=0}
 reset(){
  this.phase('ready');this.last='';this.x=this.dx=this.dh=0;this.h=1;this.swing=0;this.swingT=-1;this.ball=this.p=this.hit=this.pass=null;
  this.f=defense.map(([x,y],i)=>({x,y,i,name:fieldNames[i],run:0,dir:Math.PI,dive:0}));
  this.active=null;this.runners=[];this.landing=null;this.path=[];this.field=false;this.plan=0;this.pick=null;this.queue=0;this.caught=false;
  this.plateTime=0;this.received=false;this.gap=null;this.callTime=0;this.cover=null;this.motion=0;
  this.takeSpot=null;this.take=0;this.scored=0;this.dove=false;this.receiving=false;this.tagRunner=null;this.missBase=0;this.errors=0;this.looseAt=0;this.holdRunners=false;this.steal=null;this.stealPlay=false;
 }
 get leadBase(){
  if(this.practice||this.side)return 0;
  if(this.loaded[1]&&!this.loaded[2])return 2;
  return this.loaded[0]&&!this.loaded[1]?1:0
 }
 get stealDistance(){
  const r=this.steal;
  return r?Math.min(27.43,r.lead+Math.max(0,this.time-r.start)*r.spd):2.7
 }
 get leadBase(){
  if(this.practice||this.side)return 0;
  if(this.loaded[1]&&!this.loaded[2])return 2;
  return this.loaded[0]&&!this.loaded[1]?1:0
 }
 get stealDistance(){
  const r=this.steal;
  return r?Math.min(27.43,r.lead+Math.max(0,this.time-r.start)*r.spd):2.7
 }
 get hand(){return [1,3,6,8].includes(this.line[this.side])?-1:1}
 get fieldTime(){return this.state==='result'||this.state==='end'?this.motion:this.t}
 get focusPlay(){
  if(!this.field||!this.active||this.hit.foul||this.ball.hr)return '';
  if(this.missBase&&!this.pick&&this.fieldTime-this.looseAt<.36)return '';
  if(this.tagRunner&&(this.pass.base-this.tagRunner.pos)*27.43>4)return 'flight';
  if(this.pass){
   const left=this.pass.at+this.pass.duration-this.fieldTime;
   if(left<Math.min(.33,this.pass.duration*.52)&&this.atBag(this.pass))return 'bag';
   if(this.fieldTime>this.pass.at+.09)return 'flight';
  }
  if(this.pick)return 'grab';
  return this.ball.h<3.9&&dist(this.active,this.ball)<6.6?'approach':''
 }
 // Ball ownership changes only when glove and throwing hand meet.
 handoff(){
  const a=this.pick,s=this.pass,t=this.fieldTime;
  const point=(u,h,w)=>({x:a.x+Math.cos(a.dir)*w-Math.sin(a.dir)*u,y:a.y+Math.sin(a.dir)*w+Math.cos(a.dir)*u,h});
  const blend=(p,q,z)=>{z=clamp(z,0,1);z*=z*(3-2*z);return {x:p.x+(q.x-p.x)*z,y:p.y+(q.y-p.y)*z,h:p.h+(q.h-p.h)*z}};
  const chest=point(-.09,1.28,.37),cock=point(.52,1.68,-.34);
  const lift=blend(this.takeSpot,chest,(t-this.take-.045)/(this.dove?.39:.19));
  if(!s||t<=s.at-.25)return lift;
  if(t<s.at-.112)return blend(lift,cock,(t-s.at+.25)/.138);
  const v=clamp((t-s.at+.112)/.112,0,1),p=blend(cock,s.start,v);
  p.h+=.24*Math.sin(v*Math.PI);return p
 }
 setPitch(){
  let i=this.practice?this.type:Math.floor(Math.random()*4),x=rand(.23),h=1+rand(.34);
  if(this.practice){x=rand(.13);h=1+rand(.15)}
  else if(Math.random()<.28){if(Math.random()<.5)x=Math.sign(x)*(.27+Math.random()*.15);else h+=Math.sign(h-1)*.37}
  if(this.side){
   i=this.type;let e=.022+.1*Math.abs(this.meter-.83);
   x=this.x+rand(e);h=this.h+rand(e);this.sequence.push([i,x,h]);if(this.sequence.length>4)this.sequence.shift();
  }
  this.p=pitch(i,x,h,this.side?Math.round((this.meter-.6)*11):Math.round(rand(4)));
  this.phase('wind');
 }
 press(key,x=0,y=0){
  const z=key==='fire',alt=key==='swap',c=key==='bomb';
  if(!z&&!alt&&!c)return;
  if(this.state==='wind'&&c&&this.leadBase&&!this.steal){
   const from=this.leadBase,early=this.t<.28,clean=!early&&this.t<.54;
   const lead=early?1.7:clean?4.25:3;
   this.steal={from,base:from+1,start:this.time+(early?.49:0),lead,early,clean,spd:clean?8.48:7.82};
   this.fx('break',clean?1:0);return
  }
  if(this.state==='wind'&&c&&this.leadBase&&!this.steal){
   const from=this.leadBase,early=this.t<.28,clean=!early&&this.t<.54;
   const lead=early?1.7:clean?4.25:3;
   this.steal={from,base:from+1,start:this.time+(early?.49:0),lead,early,clean,spd:clean?8.48:7.82};
   this.fx('break',clean?1:0);return
  }
  if(this.state==='ready'&&(this.side||this.practice)){
   if(alt){this.type=(this.type+1)%4;this.fx('select')}
   if(this.side&&z)this.phase('charge');
   if(c){this.x=0;this.h=1}
  }else if(this.state==='charge'&&z)this.setPitch();
  else if(!this.side&&this.state==='pitch'&&!this.swing){
   this.swing=z?1:alt?2:3;this.swingT=this.t;this.ax=this.x;this.ah=this.h;this.fx('swish');
  }else if(this.state==='field'&&!this.hit.foul&&!this.stealPlay){
   if(!this.side){
    const batter=this.runners.at(-1);
    if(z&&batter.to<4&&!this.pass&&batter.pos>=batter.to-1){
     this.holdRunners=false;this.plan=batter.to;this.fx('select');this.destinations()
    }
    if(alt){this.holdRunners=true;this.plan=0;this.destinations();this.fx('select')}
   }else if(!this.pass){
    if(z){
     this.queue=Math.abs(x)+Math.abs(y)<.4?-1:Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:4);
     if(this.pick)this.send();
    }
    if(alt&&!this.pick&&!this.active.dive){this.active.dive=.72;this.fx('swish')}
    if(c&&!this.pick){
     const old=this.active;old.run=old.dive=0;
     this.active=this.f.filter(a=>a&&a!==old).sort((a,b)=>dist(a,this.target)-dist(b,this.target))[0];
     this.coverBases();
     this.fx('select');
    }
   }
  }
 }
 get meter(){return .5-.5*Math.cos(this.t*5.5)}
 get remaining(){return this.p?(this.p.t-this.t)/this.scale:0}
 get scale(){return this.practice?.44:[.51,.60,.73][this.level]}
 get isStrike(){return Math.abs(this.p.x)<=.25&&Math.abs(this.p.h-1)<=.374}
 step(input,opt){
  if(this.state==='end')return;
  const {x,y}=input;
  let pace=this.state==='pitch'?this.scale:this.state==='field'&&this.t<.16?.56:1;
  if(opt.cinema!==false&&this.state==='field'){
   const f=this.focusPlay;
   if(f==='bag')pace=.54;
   if(f==='grab')pace=.79;
   if(f==='approach')pace=.66
  }
  const d=dt*pace;
  this.time+=dt;this.t+=d;
  if(['ready','charge','wind','pitch'].includes(this.state)&&!this.swing&&(!this.side||!this.p)){
   let gain=this.side?.86:1.18;
   this.dx+=(x*gain*opt.sx/100-this.dx)*Math.min(1,dt*(x?19*opt.acc:24*opt.brake)/100);
   this.dh+=(y*gain*opt.sy/100-this.dh)*Math.min(1,dt*(y?19*opt.acc:24*opt.brake)/100);
   this.x=clamp(this.x+this.dx*dt,-.49,.49);this.h=clamp(this.h+this.dh*dt,.38,1.62);
  }
  switch(this.state){
   case 'ready':if(!this.side&&this.t>(this.practice?.63:1))this.setPitch();break;
   case 'charge':if(this.t>1.13)this.setPitch();break;
   case 'wind':if(this.t>=.78){this.ball={...this.p.start};this.phase('pitch');this.fx('pitch',this.p.index,this.p.x)}break;
   case 'pitch':
    fly(this.ball,d);
    if(this.side&&!this.swing&&this.remaining<=.127){
     let n=this.sequence.filter(([i,x,h])=>i===this.p.index&&Math.hypot(x-this.p.x,h-this.p.h)<.18).length;
     let bat=this.isStrike?(.81+.05*this.s):(Math.abs(this.p.x)>.34||Math.abs(this.p.h-1)>.49?.09:.39);
     if(Math.random()<bat){
      let error=(1.14+Math.abs(this.p.x)*.72+Math.abs(this.p.h-1)*.42-.15*n)/this.rate;
      this.swing=Math.random()<.29?2:1;this.swingT=this.t;this.ax=this.p.x+rand(.215)*error;this.ah=this.p.h+rand(.174)*error;
      this.cpuLate=rand(.088)*error;this.fx('swish');
     }else this.swing=-1;
    }
    if(this.ball.y<=0)this.contact();break;
   case 'receive':
    if(!this.received){
     fly(this.ball,d*.14);
     if(this.ball.y<=-.59){
      this.received=true;this.mittTime=this.t;this.fx('mitt',1,clamp(this.ball.x*1.5,-.75,.75));
     }
    }
    if(this.t>.245)this.callPitch();
    break;
   case 'impact':if(this.t>=.144){this.phase('field');this.field=true}break;
   case 'field':this.play(d,x,y);break;
   case 'result':if(this.t>this.hold)this.next();break;
   case 'change':if(this.t>1.65)this.reset();break;
  }
 }
 contact(){
  let late=this.side?this.cpuLate:(this.swingT-this.p.t)/this.scale+(this.swing===2?.134:.108);
  let hit=this.swing>0&&strike(this.p,this.ax,this.ah,late,this.swing,this.hand);
  this.plateTime=this.t;
  if(this.practice)this.stats[0]++;
  if(!hit){
   this.phase('receive');return
  }
  if(hit.foul)this.steal=null;
  if(hit.foul)this.steal=null;
  this.hit=hit;this.ball=hit.b;this.fx(hit.foul?'foul':this.swing===3?'bunt':'crack',hit.sweet,Math.sign(hit.b.vx)*.28);
  this.phase('impact');
  if(hit.foul){
   this.runners.push({start:0,pos:0,to:1,spd:6.6});
   for(let i=0;i<3;i++)if(this.loaded[i])this.runners.push({start:i+1,pos:i+1,to:i+1,spd:0});
   return
  }
  this.stats[1]++;this.planField();
 }
 callPitch(){
   const late=this.side?this.cpuLate:(this.swingT-this.p.t)/this.scale+(this.swing===2?.134:.108);
   if(this.swing>0||this.isStrike){
    this.s++;this.last=this.swing>0?Math.abs(late)>.08?late>0?'늦음':'빠름':'코스 빗나감':'지켜본 공';
    if(this.s===3){
     if(!this.steal||this.outs===2)return this.finish('삼진',true,1);
     this.outs++;this.steal.strikeout=true;return this.throwDown('삼진')
    }
    if(this.steal)return this.throwDown(this.swing>0?'헛스윙':'스트라이크');
    if(this.steal)return this.throwDown(this.swing>0?'헛스윙':'스트라이크');
    return this.finish(this.swing>0?'헛스윙':'스트라이크');
   }
   if(++this.b===4){
    for(let i=0;i<4;i++){if(i===3){this.score[this.side]++;break}if(!this.loaded[i]){this.loaded[i]=true;break}}
    return this.finish('볼넷',true)
   }
   if(this.steal)return this.throwDown('볼');
   this.finish('볼')
 }
 throwDown(call){
  // The pitch count has already been updated. Keep this batter at the plate.
  const r=this.steal,distRun=this.stealDistance;
  this.stealPlay=true;r.call=call;
  this.phase('field');this.field=true;
  this.runners=[{start:r.from,pos:r.from+distRun/27.43,to:r.base,spd:r.spd}];
  this.hit={v:0,angle:0,foul:false};
  this.pick=this.active=this.f[1];this.take=0;
  this.takeSpot={x:this.ball.x,y:this.ball.y,h:Math.max(.1,this.ball.h)};
  this.coverBases();this.queue=r.base;
  this.send();
  // Throwing from the crouch costs time, especially across the body.
  this.pass.at+=(r.base===3?.34:.075)+.12*Math.abs(this.p.x)+.13*Math.abs(this.p.h-1);
  this.fx('steal',1)
 }
 planField(){
  this.fore=forecast(this.ball);
  this.landing=this.fore.find(pt=>pt.h<.23&&pt.t>.1)||this.fore.at(-1);
  this.target=this.landing;
  let best=999;
  for(const a of this.f){
   for(const pt of this.fore){
    if(pt.h>2.2)continue;
    let arrive=dist(a,pt)/7.9+.17;
    if(arrive<=pt.t||pt===this.fore.at(-1)){
     let rank=Math.max(pt.t,arrive)+arrive*.07;
     if(rank<best){this.active=a;this.target=pt;best=rank}
     break
    }
   }
  }
  this.active??=this.f[this.ball.vx>4?8:this.ball.vx< -4?6:7];
  this.coverBases();
  for(let i=3;i>=0;i--)if(!i||this.loaded[i-1])this.runners.push({start:i,pos:i,to:i+1,spd:(7.25+rand(.43))*(this.side?1:.99)});
  if(this.steal){
   const runner=this.runners.find(r=>r.start===this.steal.from);
   if(runner)runner.pos+=Math.min(.92,this.stealDistance/27.43)
  }
  if(this.steal){
   const runner=this.runners.find(r=>r.start===this.steal.from);
   if(runner)runner.pos+=Math.min(.92,this.stealDistance/27.43)
  }
  this.destinations();
 }
 destinations(){
  for(let r of this.runners)r.to=Math.min(4,Math.max(Math.ceil(r.pos-.00001),r.start+1+this.plan));
 }
 get suggestion(){
  const options=this.runners.filter(r=>r.pos<r.to-.001);
  if(!options.length)return 1;
  const lead=options.find(r=>r.to===4&&r.pos>3);
  if(lead&&this.outs<2)return 4;
  return options.sort((a,b)=>(b.to-b.pos)-(a.to-a.pos))[0].to;
 }
 // A receiver has to be on the field, distinct from the thrower, and
 // actually in range. Never manufacture a catch for an empty assignment.
 atBag(s){
  const f=this.cover?.[s.base];
  return f&&f!==this.pick&&this.f.includes(f)&&f.dive<=0&&
   Math.hypot(f.x-s.end[0],f.y-s.end[1])<=.32&&dist(f,s.pocket)<=1.68?f:null
 }
 coverBases(){
  this.cover=[null,null,null,null,null];
  for(const i of [4,1,3,2]){
   const [x,y]=bases[i];
   let best=Infinity;
   for(const f of this.f){
    if(!f||f===this.active||this.cover.includes(f))continue;
    const d=Math.hypot(f.x-x,f.y-y);
    if(d<best){best=d;this.cover[i]=f}
   }
  }
 }
 // On an overthrow the same ball carries its launch velocity through
 // the unoccupied pocket. Let the backup play the bounce off the fence.
 missedThrow(s){
  const b=this.ball;
  this.missBase=s.base;this.errors++;this.looseAt=this.t;
  this.tagRunner=null;this.receiving=false;this.pass=null;this.pick=null;this.queue=0;
  this.dove=false;this.takeSpot=null;this.take=0;
  Object.assign(b,{vx:(s.pocket.x-s.start.x)/s.duration,vy:(s.pocket.y-s.start.y)/s.duration,
   vh:(s.pocket.h-s.start.h)/s.duration-4.905*s.duration,top:0,side:0});
  this.path.length=0;
  let copy={...b};this.fore=[];
  for(let i=1;i<=2400;i++){
   this.rollLoose(copy,dt);
   if(i%12===0)this.fore.push({x:copy.x,y:copy.y,h:copy.h,t:this.t+i*dt});
   if(this.fore.length&&copy.h<.05&&Math.hypot(copy.vx,copy.vy,copy.vh)<.1)break
  }
  this.landing=this.fore.find(pt=>pt.h<.18)||this.fore.at(-1);
  let best=Infinity;
  for(const f of this.f){
   if(!f)continue;
   f.run=0;f.dive=0;
   for(const pt of this.fore){
    const eta=dist(f,pt)/7.6+.12,age=pt.t-this.t;
    if(eta<=age||pt===this.fore.at(-1)){
     const rank=Math.max(age,eta)+.08*eta;
     if(rank<best){best=rank;this.active=f;this.target=pt}
     break
    }
   }
  }
  this.coverBases();
 }
 rollLoose(b,d){
  advance(b,d);
  // Foul territory ends at the side rails and the backstop.
  const edge=Math.sign(b.x)||1,over=Math.abs(b.x)-b.y-15;
  if(over>0){
   b.x-=edge*over*.5;b.y+=over*.5;
   const normal=(b.vx*edge-b.vy)*.5;
   if(normal>0){b.vx-=1.38*normal*edge;b.vy+=1.38*normal;b.wall++}
  }
  if(b.y< -10){b.y=-10;if(b.vy<0){b.vy*=-.38;b.wall++}}
 }
 play(d,x,y){
  const b=this.ball,a=this.active;
  if(this.hit.foul){
   this.runners[0].pos+=d*.195;
   advance(b,d);this.path.push([b.x,b.h,b.y]);if(this.path.length>49)this.path.shift();
   if(this.t>=clamp(this.hit.judge,.58,1.52)||Math.abs(b.x)-b.y>17){
    this.s=Math.min(2,this.s+1);this.last=b.x<0?'3루 쪽':'1루 쪽';this.fx('foulCall');this.finish('파울');
   }
   return;
  }
  if(!this.callTime&&this.hit.closeLine&&this.t>=Math.min(this.hit.judge,1.45))this.callTime=this.t;
  // Off-ball defenders run into position instead of appearing on the bag at release.
  for(let i=1;i<=4;i++){
   const f=this.cover[i];if(!f||f===a||!this.f.includes(f))continue;
   const [x0,y0]=bases[i],u=x0-f.x,v=y0-f.y,l=Math.hypot(u,v);
   if(this.t>.10&&l>.024){
    const k=Math.min(1,7.78*d/l);f.x+=u*k;f.y+=v*k;f.dir=Math.atan2(u,v);f.run=this.t
   }else{f.run=0;f.dir=this.pass?.base===i?this.pass.angle+Math.PI:Math.atan2(b.x-f.x,b.y-f.y)}
  }
  if(!this.pick){
   const wall=b.wall,n=b.bounces;if(this.missBase)this.rollLoose(b,d);else advance(b,d);
   if(b.wall>wall)this.fx('wall',1,Math.sign(b.x)*.6);
   if(b.bounces>n&&n<3)this.fx('bounce',1/(n+1),Math.sign(b.x)*.45);
   if(b.hr){
    this.stats[2]++;this.loaded.fill(false);this.score[this.side]+=this.runners.length;
    this.last=this.runners.length+'점 · 담장 통과 '+Math.round(Math.hypot(b.x,b.y))+' m';
    return this.finish('홈런',true);
   }
   if(this.t>=this.target.t-.015)this.target=this.fore.find(pt=>pt.t>this.t+.14&&pt.h<=2.25)||b;
   let tx=this.target.x-a.x,ty=this.target.y-a.y,l=Math.hypot(tx,ty)||1;
   let manual=this.side&&Math.hypot(x,y)>.08;
   let vx=manual?x+.21*tx/l:tx/l,vy=manual?y+.21*ty/l:ty/l;
   let speed=a.dive>.36?12:a.dive>0?1.2:manual?8.65:this.side?6.6:7.4*this.rate;
   let stride=this.t<.155?0:Math.min(manual?100:l,speed*d)/Math.max(1,Math.hypot(vx,vy));
   a.x+=vx*stride;a.y+=vy*stride;a.run=stride>.001?this.t:0;
   if(a.run)a.dir=Math.atan2(vx,vy);a.dive=Math.max(0,a.dive-d);
   if(this.t>.1&&b.h<2.05&&dist(a,b)<(a.dive>.23&&b.h<1.15?1.88:.91)){
    this.pick=a;this.take=this.t;a.run=0;this.dove=a.dive>.23;
    this.takeSpot={x:b.x,y:b.y,h:Math.max(.09,b.h)};
    Object.assign(b,this.takeSpot);a.dir=Math.atan2(b.x-a.x,b.y-a.y);
    this.fx('catch',1,Math.sign(a.x)*.4);
    if(!this.missBase&&!b.bounces&&!b.wall){this.caught=true;return this.finish('플라이 아웃',true,1)}
    if(this.queue)this.send();
   }
   if(this.missBase&&!this.pick&&!this.holdRunners&&this.t-this.looseAt>.26&&this.plan<this.errors&&dist(a,b)>4){
    this.plan=Math.min(3,this.errors);this.destinations()
   }
   if(!this.missBase&&this.side&&this.t>5.7&&!this.plan&&dist(a,b)>10){this.plan=1;this.destinations()}
   if(!this.missBase&&this.side&&this.t>9.1&&this.plan===1&&dist(a,b)>14){this.plan=2;this.destinations()}
   if(this.t-this.looseAt>15)return this.settle(0);
  }else if(!this.pass){
   Object.assign(b,this.handoff());
   if(this.missBase&&this.t-this.take>.25&&(this.errors>=3||this.runners.every(r=>r.pos>=r.to)))return this.settle(0);
   if(this.t-this.take>(this.side?1.19:.23/this.rate))this.send();
  }else{
   const k=clamp((this.t-this.pass.at)/this.pass.duration,0,1),s=this.pass;
   const turn=clamp((this.t-s.turnAt)/(s.at-s.turnAt),0,1);
   a.dir=s.from+Math.atan2(Math.sin(s.angle-s.from),Math.cos(s.angle-s.from))*Math.sin(turn*Math.PI*.5);
   if(this.t<s.at)Object.assign(b,this.handoff());
   else{
    if(!s.released){s.released=true;this.path.length=0;this.fx('throw',1,Math.sign(s.end[0])*.45)}
    b.x=s.start.x+(s.pocket.x-s.start.x)*k;b.y=s.start.y+(s.pocket.y-s.start.y)*k;
    b.h=s.start.h+(s.pocket.h-s.start.h)*k+4.905*s.duration*s.duration*k*(1-k);
    if(k>=1&&!this.receiving){
     const f=this.atBag(s);
     if(f){s.receiver=f;this.receiving=true;this.fx('mitt',1,Math.sign(s.end[0])*.42)}
     else this.missedThrow(s)
    }
   }
  }
  if(this.pick&&!this.pass?.released)this.path.length=0;
  else this.path.push([b.x,b.h,b.y]);if(this.path.length>49)this.path.shift();
  for(const r of this.runners){
   const old=r.pos;r.pos=Math.min(r.to,r.pos+d*r.spd/27.43*clamp(this.t*2.9,0,1));
   if(Math.floor(old)<Math.floor(r.pos)){r.touch=this.t;r.tag=Math.floor(r.pos)}
  }
  if(this.receiving){
   const base=this.pass.base;
   const runner=this.runners.find(r=>r.pos>=base-1&&r.pos<base&&r.to>=base);
   // A non-forced advance needs a tag. The defender waits for the
   // approaching runner instead of recording an out at the catch.
   if(runner&&!this.forced(runner,base)){
    this.tagRunner=runner;
    if((base-runner.pos)*27.43>.78)return
   }
   this.settle(base)
  }
 }
 send(){
  if(!this.pick||this.pass||this.receiving||this.state!=='field')return;
  const a=this.pick,base=this.queue>0?this.queue:this.suggestion,end=bases[base];
  const angle=Math.atan2(end[0]-a.x,end[1]-a.y),u=Math.sin(angle),v=Math.cos(angle);
  const short=Math.min(1,Math.hypot(end[0]-a.x,end[1]-a.y)/3);
  const start={x:a.x+(.64*u-.31*v)*short,y:a.y+(.64*v+.31*u)*short,h:1.68};
  const pocket={x:end[0]+(-1.33*u-.26*v)*short,y:end[1]+(-1.33*v+.26*u)*short,h:1.06};
  let at=Math.max(this.t+.25,this.take+(this.dove?.71:.505));
  const receiver=this.cover[base];
  const duration=Math.max(.14,dist(start,pocket)/(this.side?34:32*this.rate**.45));
  // Pause briefly with the ball in hand for a teammate already closing in.
  // Ball speed after release never depends on the receiver.
  if(receiver&&receiver!==a&&this.f.includes(receiver)){
   const ready=this.t+Math.hypot(receiver.x-end[0],receiver.y-end[1])/7.78;
   at+=clamp(ready-(at+duration)+.02,0,.46)
  }
  this.pass={base,end,at,duration,start,pocket,receiver,angle,released:false,from:a.dir,turnAt:this.t};
 }
 forced(r,base){
  return !this.stealPlay&&base===r.start+1&&this.loaded.slice(0,r.start).every(Boolean)
 }
 settle(base){
  // Only the runner actually on this leg can be retired here.
  const out=base&&this.runners.find(r=>r.pos>=base-1&&r.pos<base&&r.to>=base);
  const safe=this.runners.find(r=>r.tag===base);
  if(out)this.gap=(base-out.pos)*27.43/out.spd;
  else if(safe)this.gap=this.t-safe.touch;
  if(this.stealPlay){
   const r=this.steal;this.loaded[r.from-1]=false;
   if(!out)this.loaded[r.base-1]=true;
   this.last=r.call+'  ·  '+this.b+'볼 '+this.s+'스트라이크';
   if(out&&this.outs===2&&!r.strikeout)this.s=this.b=0;
   return this.finish(out?'도루 실패':'도루 성공',!!r.strikeout,out?1:0)
  }
  if(this.stealPlay){
   const r=this.steal;this.loaded[r.from-1]=false;
   if(!out)this.loaded[r.base-1]=true;
   this.last=r.call+'  ·  '+this.b+'볼 '+this.s+'스트라이크';
   if(out&&this.outs===2)this.s=this.b=0;
   return this.finish(out?'도루 실패':'도루 성공',false,out?1:0)
  }
  this.loaded.fill(false);let runs=0;
  for(const r of this.runners)if(r!==out){
   let end=Math.min(r.to,Math.max(r.start+1,Math.ceil(r.pos)));
   if(end===4)runs++;else this.loaded[end-1]=true;
  }
  if(out&&this.outs===2)runs=this.forced(out,base)?0:this.runners.filter(r=>r!==out&&r.pos===4&&r.touch<this.t).length;
  this.scored=runs;this.score[this.side]+=runs;
  this.last=(this.missBase?baseName(this.missBase)+' 송구 빠짐  ':'')+(runs?runs+'점 득점  ':'')+(base?baseName(base)+' 송구':'')+(this.gap!==null&&this.gap<1?'  ·  '+this.gap.toFixed(2)+'초 차':'');
  const batter=this.runners.at(-1);
  const basesTaken=Math.min(batter.to,Math.max(1,Math.ceil(batter.pos)));
  this.finish(out?baseName(base)+(this.tagRunner?' 태그 아웃':' 아웃'):this.missBase?'송구 실책':basesTaken===4?'장내 홈런':basesTaken+'루타',true,out?1:0);
 }
 finish(label,done=false,out=0){
  this.label=label;this.done=done;this.outs+=out;this.hold=label==='홈런'?2.45:done?1.54:1.04;
  this.motion=this.t;this.phase('result');if(this.stealPlay){this.hold=1.38;this.fx(out?'out':'cheer')}else if(done)this.fx(out?'out':label.includes('홈런')?'homer':'cheer');else if(label==='스트라이크'||label==='헛스윙')this.fx('strike');else if(label==='볼')this.fx('ball');
 }
 next(){
  if(this.practice){this.b=this.s=this.outs=0;this.loaded.fill(false);this.score.fill(0);return this.reset()}
  if(this.done){this.b=this.s=0;this.line[this.side]=(this.line[this.side]+1)%9}
  const end=this.inning>=this.innings&&(this.side&&this.score[1]>this.score[0]||this.outs===3&&(this.side||this.score[1]>this.score[0]));
  if(end){this.phase('end');this.fx('cheer');return}
  if(this.outs>=3){
   this.loaded.fill(false);this.side=1-this.side;this.outs=0;if(!this.side)this.inning++;
   this.reset();this.phase('change');this.fx('select');return;
  }
  this.reset();
 }
}
return Match;
})();

