// Emberfall: deterministic side-view combat. Distances are world pixels, time in seconds.
(()=>{
'use strict';
const {abs,min,max,sin,cos,atan2,sign,PI}=Math,cap=(x,a,b)=>min(b,max(a,x)),toward=(x,v,d)=>x+cap(v-x,-d,d);
const layouts=[
 [[0,596],[980,562],[1550,588],[1990,550],[2600,596],[3200,556],[3640,528],[4010,596]],
 [[0,596],[760,564],[1070,530],[1520,586],[2070,548],[2490,586],[3100,550],[3480,576],[3920,540],[4270,596]],
 [[0,596],[650,560],[980,524],[1340,588],[1690,558],[2040,526],[2360,588],[2880,552],[3280,520],[3640,596],[3940,556],[4370,596]]
];
const balconies=[
 [[460,456,260],[1120,408,265],[1710,450,230],[2290,406,210],[2760,448,290],[3420,395,275],[4120,465,200]],
 [[365,444,270],[770,366,230],[1290,397,275],[1890,442,265],[2280,366,230],[2740,440,210],[3300,389,320],[4070,395,235]],
 [[440,445,235],[910,384,295],[1410,442,235],[1950,388,285],[2600,444,240],[3100,391,295],[3680,440,230],[4090,369,235]]
];
const waves=[
 's665 b1110 s1460 m1940 s2150 b2610 s2900 m3370 b3640 s3910 s4210',
 's570 b940 m1260 s1500 b1830 s2100 m2390 b2810 s3000 s3230 m3640 b3830 s4200',
 'b530 s760 m1100 s1390 s1710 b1930 m2240 s2520 b2830 s3100 m3330 s3600 b3850 m4030 s4240'
];
const classes={s:'spear',b:'bat',m:'mage'};
const heights={spear:125,bat:75,mage:130,stag:232,hydra:240,titan:250};
const bosses=['stag','hydra','titan'];
function actor(x,y,kind,hp){
 return {kind,x,y,hp,max:hp,vx:0,vy:0,dir:1,walk:0,run:false,air:false,crouch:false,swing:-1,charge:1,hurt:0,dead:0,cast:0,inv:0,buff:0}
}
class Battle{
 constructor(zone=0,prev=null){
  this.zone=zone;this.width=5660;this.cam=0;this.time=0;this.checkpoint=135;
  this.events=[];this.drops=[];this.shots=[];this.over='';this.boss=null;this.end=0;
  this.score=prev?.score||0;this.lives=prev?.lives??3;this.mana=prev?min(3,prev.mana+1):2;
  this.p=actor(135,596,'hero',100);if(prev)this.p.hp=min(100,prev.p.hp+42);
  this.combo=0;this.chain=0;this.jumpBuffer=0;this.grace=.11;this.queue=0;this.cool=0;this.last={};this.serial=0;
  this.ledges=layouts[zone].map(([x,y],i,list)=>({x,y,w:(list[i+1]?.[0]??this.width)-x,floating:false}));
  for(const [x,y,w] of balconies[zone])this.ledges.push({x,y,w,floating:true});
  this.enemies=waves[zone].split(' ').map((code,i)=>this.spawn(classes[code[0]],+code.slice(1),i));
  const platforms=this.ledges.filter(a=>a.floating);
  platforms.forEach((l,i)=>{if(i%2===0)this.drops.push({kind:['power','potion','mana','potion'][i/2],x:l.x+l.w*.5,y:l.y-28})})
 }
 ground(x){return this.ledges.find(l=>!l.floating&&x>=l.x&&x<l.x+l.w)?.y??596}
 spawn(kind,x,id){
  const boss=bosses.includes(kind),hp=boss?[560,760,970][this.zone]:({spear:90,mage:79,bat:47}[kind]+this.zone*9);
  const a=actor(x,this.ground(x)-(kind==='bat'?180:0),kind,hp);
  return Object.assign(a,{id,dir:-1,boss,h:heights[kind],cool:.36+(id%3)*.21,n:0,clock:0,orig:x,push:0,hitId:-1})
 }
 event(type,a,value=0,offset=0){this.events.push({type,x:a.x,y:a.y-offset,value})}
 tick(dt,u={}){
  this.events=[];if(this.over)return;
  this.time+=dt;const p=this.p;this.chain=max(0,this.chain-dt);if(!this.chain)this.combo=0;
  if(this.end){
   this.end-=dt;this.animateDeaths(dt);p.run=false;p.crouch=false;p.cast=max(0,p.cast-dt);p.hurt=0;
   if(p.swing>=0){p.swing+=dt*2.57;if(p.swing>=1)p.swing=-1}
   if(p.air){p.vy+=1700*dt;p.y=min(this.ground(p.x),p.y+p.vy*dt);p.air=p.y<this.ground(p.x)}
   if(this.end<=0){this.over=this.zone===2?'win':'clear';this.event('clear',p)}
   return
  }
  if(p.dead){
   p.dead=min(1,p.dead+dt*1.05);
   if(p.dead>=1){
    if(--this.lives<=0){this.over='dead';return}
    const x=this.boss?4550:this.checkpoint;
    Object.assign(p,actor(x,this.ground(x),'hero',100),{inv:2.45});
    this.shots=[];this.mana=max(this.mana,1);this.queue=this.jumpBuffer=0;this.cool=0;this.combo=0;
    this.cam=max(0,min(this.width-1280,x-355));this.event('respawn',p)
   }
   this.last={...u};return
  }
  this.player(dt,u);this.last={...u};
  for(const x of [1680,2870,4180])if(p.x>=x&&this.checkpoint<x){
   this.checkpoint=x;this.event('checkpoint',p,x);p.hp=min(p.max,p.hp+8)
  }
  if(!this.boss&&p.x>=4600&&!this.end){
   this.boss=this.spawn(bosses[this.zone],5360,90);
   this.enemies=this.enemies.filter(e=>e.x>=4490&&!e.dead);this.enemies.push(this.boss);
   this.shots=[];this.event('boss',this.boss);this.mana=max(1,this.mana)
  }
  const target=this.boss?this.width-1280:cap(p.x-414,0,this.width-1280);
  this.cam=toward(this.cam,target,dt*max(465,abs(target-this.cam)*5.8));
  for(const a of this.enemies)if(!a.dead&&!this.end&&a.x<this.cam+1370&&a.x>this.cam-270)this.enemy(a,dt);
  for(const q of this.shots){
   q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;
   if(q.kind==='root')q.y=this.ground(q.x)-18;
   const h=p.crouch?80:126;
   if(abs(q.x-p.x)<q.r+19&&q.y>p.y-h-q.r&&q.y<p.y+q.r){
    this.harm(q.damage,q);q.life=0
   }
  }
  this.shots=this.shots.filter(q=>q.life>0&&q.x>0&&q.x<this.width&&q.y<770);
  this.drops=this.drops.filter(d=>{
   if(p.dead||abs(p.x-d.x)>45||d.y<p.y-117||d.y>p.y+5)return true;
   if(d.kind==='potion')p.hp=min(p.max,p.hp+35);
   if(d.kind==='power')p.buff=13;
   if(d.kind==='mana')this.mana=min(3,this.mana+1);
   this.event('pickup',d,d.kind);this.score+=75;return false
  });
  this.animateDeaths(dt)
 }
 animateDeaths(dt){
  for(const a of this.enemies)if(a.dead)a.dead+=dt*1.95;
  this.enemies=this.enemies.filter(a=>a.dead<1)
 }
 player(dt,u){
  let p=this.p;
  for(const key of ['inv','hurt','buff','cast'])p[key]=max(0,p[key]-dt);
  this.cool=max(0,this.cool-dt);
  this.jumpBuffer=u.jump&&!this.last.jump ? .15:max(0,this.jumpBuffer-dt);
  this.queue=u.attack&&!this.last.attack ? .18:max(0,this.queue-dt);
  if(!p.air)this.grace=.11;else this.grace=max(0,this.grace-dt);
  const drop=u.down&&this.jumpBuffer&&this.ledges.some(l=>l.floating&&abs(l.y-p.y)<1&&p.x>=l.x&&p.x<=l.x+l.w);
  if(drop){p.y+=5;this.grace=this.jumpBuffer=0;p.air=true}
  if(this.jumpBuffer&&this.grace&&!p.hurt){
   this.jumpBuffer=this.grace=0;p.vy=-835;p.air=true;this.event('jump',p)
  }
  if(!u.jump&&this.last.jump&&p.vy<-345)p.vy=-345;
  p.crouch=!!u.down&&!p.air;
  let dx=cap(u.x||0,-1,1);
  if(dx&&!p.hurt&&(p.swing<0||p.swing>.7))p.dir=dx>0?1:-1;
  if(!p.hurt)p.vx=toward(p.vx,dx*(p.crouch?105:352)*(p.swing>=0&&!p.air?.77:1),dt*(p.air?2240:3550));
  let X=cap(p.x+p.vx*dt,this.boss?4435:45,this.width-60),Y=this.ground(X);
  if(p.y-Y>45&&!p.air)X=p.x;
  if(p.air&&p.y>Y&&Y<this.ground(p.x))X=p.x;
  p.x=X;Y=this.ground(X);
  if(!p.air&&p.y>Y&&p.y-Y<=45)p.y=Y;
  const old=p.y;p.vy+=1700*dt;p.y+=p.vy*dt;p.air=true;
  for(const l of this.ledges)if(l.floating&&p.vy>=0&&old<=l.y&&p.y>=l.y&&X>=l.x&&X<=l.x+l.w)Y=min(Y,l.y);
  if(p.y>=Y&&(p.vy>=0||old>=Y&&old-Y>45)){p.y=Y;p.vy=0;p.air=false}
  p.run=abs(p.vx)>25&&!p.air;p.walk+=abs(p.vx)*dt*.046;
  p.charge=min(1,p.charge+dt*.91);
  if(u.magic&&!this.last.magic&&this.mana&&!p.cast&&!p.hurt){
   this.mana--;p.cast=.87;p.inv=max(p.inv,.88);this.event('magic',p,0,80);this.shots=[];
   for(const a of this.enemies)if(!a.dead&&abs(a.x-p.x)<670)this.strike(a,a.boss?105:135)
  }
  if(p.swing<0&&(u.attack||this.queue>0)&&!p.hurt){
   this.queue=0;this.serial++;p.swing=0;p.power=roundPower(p);p.charge=max(0,p.charge-.63);this.event('swing',p,p.power,83)
  }
  if(p.swing>=0){
   p.swing+=dt/(p.buff?.325:.389);
   if(p.swing>=.32&&p.swing<=.67){
    const y=p.y-(p.crouch?54:91),arc=p.air?99:p.crouch?51:76;
    for(const a of this.enemies){
     const distance=(a.x-p.x)*p.dir;
     if(a.dead||a.hitId===this.serial||distance<-(a.boss?92:44)||distance>165+(a.boss?57:21)||a.y<y-arc||a.y-a.h>y+arc)continue;
     a.hitId=this.serial;this.strike(a,p.power);
    }
    this.shots=this.shots.filter(q=>(q.x-p.x)*p.dir<0||(q.x-p.x)*p.dir>160||abs(q.y-y)>arc)
   }
   if(p.swing>=1)p.swing=-1
  }
 }
 harm(n,a){
  let p=this.p;if(p.inv||p.dead||this.end)return;
  p.hp=max(0,p.hp-n);p.hurt=.145;p.inv=1.12;p.vx=(sign(p.x-a.x)||1)*260;this.combo=0;this.event('hurt',p,n,66);
  if(!p.hp){p.dead=.001;p.swing=-1}
 }
 strike(a,n){
  if(a.dead)return;
  a.hp=max(0,a.hp-n);a.hurt=.12;this.event('hit',a,n,a.h*.57);
  this.chain=1.48;this.combo++;this.score+=15*min(10,this.combo);
  if(!a.boss)a.push=(sign(a.x-this.p.x)||1)*150;
  if(a.hp)return;
  a.dead=.001;this.event('kill',a,n,a.h*.5);this.score+=a.boss?3800:300;
  if(a.boss){this.end=1.25;this.shots=[];this.boss=null;this.p.inv=3;return}
  const kind=['','potion','','power','','mana','potion'][a.id%7];
  if(kind)this.drops.push({kind,x:a.x,y:this.ground(a.x)-28})
 }
 shoot(a,kind,angle,speed,damage,r=13){
  this.shots.push({kind,x:a.x+a.dir*33,y:a.y-(a.boss?121:86),vx:cos(angle)*speed,vy:sin(angle)*speed,r,life:3.9,damage})
 }
 enemy(a,dt){
  const p=this.p,dx=p.x-a.x,dist=abs(dx),side=sign(dx)||1;
  a.clock+=dt;a.cool=max(0,a.cool-dt);a.hurt=max(0,a.hurt-dt);
  const bat=a.kind==='bat',mage=a.kind==='mage',boss=a.boss,enraged=boss&&a.hp<a.max*.48;
  a.x=cap(a.x+a.push*dt,32,this.width-54);a.push=toward(a.push,0,dt*750);
  a.run=false;
  if(a.swing<0){
   a.dir=side;
   const pace=boss?(enraged?181:144):bat?176:mage?87:111+14*this.zone;
   const gap=bat?73:boss?145:mage?345:118;
   if(dist>gap&&dist<(boss?1350:770)){
    a.x+=side*pace*dt;a.run=true;a.walk+=dt*8
   }
   const mode=boss?[[0,1,3,2],[1,0,2,1],[0,2,1,3]][this.zone][a.n%4]:mage?1:0;
   if(!a.cool&&dist<=(mode?(boss?1110:645):gap+27)){
    a.mode=mode;a.swing=0;a.n++;a.triggered=false;
    a.duration=boss?(enraged?.86:1.14):mage?.96:bat?.66:.83;
    a.aim=atan2(p.y-75-(a.y-(boss?121:86)),dx);
    a.cast=mode?.01:0
   }
  }
  if(bat){
   const target=this.ground(a.x)-(dist>275?181:112)+sin(a.clock*5+a.id)*28;
   a.y=toward(a.y,target,dt*210)
  }else a.y=this.ground(a.x);
  if(a.swing<0)return;
  a.swing+=dt/a.duration;
  if(a.mode)a.cast=sin(PI*min(1,a.swing));
  if(a.mode===3&&a.swing>.29&&a.swing<.67){
   a.x=cap(a.x+a.dir*(enraged?690:515)*dt,4490,5560);a.run=true;a.walk+=dt*16;
   if(abs(a.x-p.x)<70&&p.y>a.y-100)this.harm(23,a)
  }
  if(!a.triggered&&a.swing>=.48){
   a.triggered=true;
   if(a.mode){
    this.event('cast',a,a.mode,boss?120:94);
    if(a.mode===2||a.kind==='stag'&&a.mode===1){
     this.shoot(a,'root',0,358,16,22);this.shoot(a,'root',PI,358,16,22);
     if(a.kind==='stag'&&a.mode===2)this.shoot(a,'root',a.dir>0?0:PI,193,13,30)
    }
    if(a.mode===1&&a.kind!=='stag'){
     const j=boss?(enraged?2:1):0;
     for(let z=-j;z<=j;z++)this.shoot(a,this.zone===1?'mist':'fire',a.aim+z*.23,boss?372:308,boss?15:11)
    }
    if(a.mode===2&&a.kind==='titan')this.shoot(a,'fire',a.aim,262,16,23)
   }else{
    const y=a.y-(bat?24:boss?89:83),h=p.crouch?74:126;
    if(dx*a.dir>=-31&&dist<=(boss?205:bat?93:171)&&p.y>=y-(boss?46:13)&&p.y-h<=y+(boss?45:5))this.harm(boss?22:bat?9:13,a)
   }
  }
  if(a.swing>=1){a.swing=-1;a.cast=0;a.cool=boss?(enraged?.25:.44):mage?1.12:.77}
 }
}
function roundPower(p){return Math.round((25+43*p.charge)*(p.buff?1.55:1)*(p.air?1.12:1))}
window.Battle=Battle;
})();

