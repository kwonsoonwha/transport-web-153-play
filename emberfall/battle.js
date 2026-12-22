// Emberfall: deterministic side-view combat. Distances are world pixels, time in seconds.
(()=>{
'use strict';
const {abs,min,max,sin,cos,atan2,sign,PI}=Math,cap=(x,a,b)=>min(b,max(a,x)),toward=(x,v,d)=>x+cap(v-x,-d,d);
// Each route ends in a flat, single-screen arena. The first rise introduces the
// long jump, later terraces offer safe balconies and optional supply caches.
const routes=[
 {
  width:14400,boss:'stag',hp:1330,cycle:[2,0,3,4,0,2,3],
  terrain:[[0,596],[1230,500],[1880,596],[2460,565],[2990,441],[3620,596],[4460,480],[5240,592],[5930,466],[6400,596],[7280,491],[7800,461],[8570,596],[9220,466],[9810,596],[10560,452],[11240,596],[11900,479],[12540,596]],
  waves:'s615 g1270 g1400 b1690 s2180 m2630 s3380 b3930 s4140 g4510 g4650 m4980 s5550 s5730 b6360 m6890 b7530 s8150 m8470 s9010 b9540 m10280 s10950 b11400 s11600 m12260 b12520 s12860',
  saves:[2110,4640,6740,8960,11430],
 },
 {
  width:16320,boss:'hydra',hp:1440,cycle:[1,3,2,4,1,0,4],
  terrain:[[0,596],[970,482],[1480,370],[2030,474],[2250,596],[3020,456],[3700,592],[4520,470],[5070,344],[5620,470],[5820,596],[6570,458],[7320,596],[8090,492],[8540,364],[8930,467],[9170,565],[9910,425],[10790,596],[11460,468],[12080,336],[12640,466],[12840,596],[13610,450],[14390,596]],
  waves:'b560 g1030 g1160 s1370 m1810 b2210 s2640 s2860 b3340 m3950 s4210 b4880 s5440 m6110 s6330 b6990 s7570 m7830 g8150 g8290 s8420 b8870 s9400 m9650 b10250 s10560 m11070 s11280 b11880 s12540 m13200 b13490 s14030 b14430 s14720',
  saves:[2460,4820,6810,9340,10950,13030],
 },
 {
  width:17920,boss:'titan',hp:1810,cycle:[3,0,4,2,1,3,4,0],
  terrain:[[0,596],[930,460],[1440,596],[2120,450],[2760,596],[3490,460],[3940,345],[4380,470],[4570,596],[5180,464],[5640,596],[6280,450],[6990,596],[7770,476],[8270,350],[8660,470],[8860,596],[9510,454],[10140,596],[10880,456],[11450,596],[12160,460],[12740,334],[13090,471],[13270,596],[13930,449],[14600,596],[15380,444],[16090,596]],
  waves:'s560 g965 g1100 b1200 m1340 s1670 s1920 b2490 m3010 s3310 b3780 s4360 m4790 b5100 s5500 m5910 s6080 b6550 s6810 m7220 b7490 s8110 b8620 m9170 s9320 g9580 g9720 b10330 m10630 s11230 b11670 s11970 m12420 b13020 s13540 m13760 b14360 s14820 m15100 s15700 b15920 s16400',
  saves:[2300,4740,7190,9710,11700,13500,14900],
 },
 {width:1280,boss:"heart",hp:1640,cycle:[1,3,4,2,0,1,2,4,3,0],terrain:[[0,596]],waves:"",saves:[]}
];
const classes={s:'spear',b:'bat',m:'mage'};
const heights={spear:125,bat:75,mage:130,stag:232,hydra:240,titan:250,heart:226};
const warnings=[
 ['뿔 휘두르기 · 점프','독가시 · 숙이기','뿌리 솟구침 · 점프','돌진 · 뛰어넘기','가시 비 · 옆으로 이동'],
 ['꼬리치기 · 점프','빙결 숨결 · 숙이기','해일 · 점프','쇄도 · 뛰어넘기','얼음 비 · 옆으로 이동'],
 ['망치질 · 점프','화염 분사 · 숙이기','지면 폭발 · 점프','어깨 돌진 · 뛰어넘기','불비 · 옆으로 이동'],
 ['궤도 절단 · 점프','섬광 연사 · 숙이기','충격파 · 점프','별의 돌진 · 뛰어넘기','유성우 · 옆으로 이동']
];
function actor(x,y,kind,hp){
 return {kind,x,y,hp,max:hp,vx:0,vy:0,dir:1,walk:0,run:false,air:false,crouch:false,swing:-1,charge:1,hurt:0,dead:0,cast:0,inv:0,buff:0}
}
class Battle{
 constructor(zone=0,prev=null){
  this.zone=zone;this.route=routes[zone];this.width=this.route.width;this.arena=this.width-1280;this.cam=0;this.time=0;this.checkpoint=135;
  this.events=[];this.drops=[];this.shots=[];this.over='';this.boss=null;this.end=0;
  this.score=prev?.score||0;this.lives=prev?.lives??3;this.mana=prev?min(3,prev.mana+1):2;
  this.p=actor(135,596,'hero',100);if(prev)this.p.hp=min(100,prev.p.hp+(this.arena?20:0));
  this.p.heavy=false;this.combo=0;this.chain=0;this.jumpBuffer=0;this.grace=.11;this.queue=0;this.last={};this.serial=0;
  this.ledges=this.route.terrain.map(([x,y],i,list)=>({x,y,w:(list[i+1]?.[0]??this.width)-x,floating:false}));
  this.walls=[];this.gate=null;this.spellDelay=0;
  for(const [i,l] of [...this.ledges].entries()){
   const h=i?this.ledges[i-1].y-l.y:0;
   if(h>45)this.walls.push({x:l.x,y:l.y,h});
   if(l.w>=620&&l.x+l.w<this.arena&&i%3!==1){
    const x=l.x+l.w*.42,y=l.y-132;
    this.ledges.push({x:x-123,y,w:246,floating:true});
    this.drops.push({kind:['power','potion','mana','potion'][this.drops.length%4],x,y:y-28});
   }
  }
  this.enemies=this.route.waves.split(' ').filter(Boolean).map((code,i)=>{
   const guard=code[0]==='g',a=this.spawn(guard?'spear':classes[code[0]],+code.slice(1),i);
   if(guard){a.guard=true;a.wait=true;a.delay=0}
   return a
  });
 }
 ground(x){return this.ledges.find(l=>!l.floating&&x>=l.x&&x<l.x+l.w)?.y??596}
 spawn(kind,x,id){
  const boss=kind===this.route.boss,hp=boss?this.route.hp:({spear:75,mage:70,bat:45}[kind]+this.zone*6);
  const a=actor(x,this.ground(x)-(kind==='bat'?180:0),kind,hp);
  return Object.assign(a,{id,dir:-1,boss,h:heights[kind],cool:.36+(id%3)*.21,n:0,clock:0,orig:x,push:0,hitId:-1,warning:"",telegraph:0,weak:0,phase:1,mode:0})
 }
 event(type,a,value=0,offset=0){this.events.push({type,x:a.x,y:a.y-offset,value})}
 tick(dt,u={}){
  this.events=[];if(this.over)return;
  this.time+=dt;const p=this.p;this.chain=max(0,this.chain-dt);if(!this.chain)this.combo=0;
  if(this.end){
   this.end-=dt;this.animateDeaths(dt);p.run=false;p.crouch=false;p.cast=max(0,p.cast-dt);p.hurt=0;
   if(p.swing>=0){p.swing+=dt*2.57;if(p.swing>=1){p.swing=-1;p.heavy=false}}
   if(p.air){p.vy+=1700*dt;p.y=min(this.ground(p.x),p.y+p.vy*dt);p.air=p.y<this.ground(p.x)}
   if(this.end<=0){this.over=this.zone===routes.length-1?'win':'clear';this.event('clear',p)}
   return
  }
  if(p.dead){
   p.dead=min(1,p.dead+dt*1.05);
   if(p.dead>=1){
    if(--this.lives<=0){this.over='dead';return}
    const x=this.boss?this.arena+116:this.checkpoint;
    Object.assign(p,actor(x,this.ground(x),'hero',100),{inv:2.45});
    this.shots=[];this.mana=max(this.mana,1);this.queue=this.jumpBuffer=0;this.spellDelay=0;this.combo=0;
    this.cam=max(0,min(this.width-1280,x-355));this.event('respawn',p)
   }
   this.last={...u};return
  }
  this.player(dt,u);this.last={...u};
  for(const x of this.route.saves)if(p.x>=x&&this.checkpoint<x){
   this.checkpoint=x;this.event('checkpoint',p,x);p.hp=min(p.max,p.hp+4)
  }
  if(!this.boss&&(!this.arena||p.x>=this.arena+208)&&!this.end){
   this.boss=this.spawn(this.route.boss,this.width-320,90);
   if(!this.arena)this.boss.cool=1.4;
   this.enemies=[this.boss];p.hp=min(100,p.hp+(this.arena?10:0));
   this.shots=[];this.event('boss',this.boss);this.mana=max(1,this.mana)
  }
  const target=this.boss?this.width-1280:cap(p.x-414,0,this.width-1280);
  this.cam=toward(this.cam,target,dt*max(465,abs(target-this.cam)*5.8));
  for(const a of this.enemies)if(!a.dead&&!this.end&&a.x<this.cam+1370&&a.x>this.cam-270)this.enemy(a,dt);
  for(const q of this.shots){
   q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;
   if(q.kind==='root')q.y=this.ground(q.x)-18;
   if(q.y-q.r>this.ground(q.x)){q.life=0;continue}
   const h=p.crouch?80:126;
   if(abs(q.x-p.x)<q.r+19&&q.y>p.y-h-q.r&&q.y<p.y+q.r){
    this.harm(q.damage,q);q.life=0
   }
  }
  this.shots=this.shots.filter(q=>q.life>0&&q.x>0&&q.x<this.width&&q.y<770);
  this.drops=this.drops.filter(d=>{
   if(p.dead||abs(p.x-d.x)>45||d.y<p.y-117||d.y>p.y+5)return true;
   if(d.kind==='potion')p.hp=min(p.max,p.hp+18);
   if(d.kind==='power')p.buff=9;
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
  this.spellDelay=max(0,this.spellDelay-dt);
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
  if(!p.hurt)p.vx=toward(p.vx,dx*(p.crouch?105:305)*(p.swing>=0&&!p.air?.77:1),dt*(p.air?2240:3550));
  // Footprint collision in both directions. The leading foot may cross a
  // cliff only above its rim. The trailing foot supports a walk off a ledge.
  let X=cap(p.x+p.vx*dt,this.boss?this.arena+45:45,this.width-60);
  const floor=x=>min(this.ground(x-16),this.ground(x+16));
  let Y=floor(X);
  if(Y<floor(p.x)&&p.y>Y&&(p.air||p.y-Y>45)){
   X=p.x;Y=floor(X);p.vx=0;
  }
  p.x=X;
  this.gate=this.walls.find(w=>w.x>=X&&w.x-X<240&&p.y>w.y+2)||null;
  if(!p.air&&p.y>Y&&p.y-Y<=45)p.y=Y;
  const old=p.y;p.vy+=1700*dt;p.y+=p.vy*dt;p.air=true;
  for(const l of this.ledges)if(l.floating&&p.vy>=0&&old<=l.y&&p.y>=l.y&&X>=l.x&&X<=l.x+l.w)Y=min(Y,l.y);
  if(p.y>=Y&&(p.vy>=0||old>=Y&&old-Y>45)){p.y=Y;p.vy=0;p.air=false}
  p.run=abs(p.vx)>25&&!p.air;p.walk+=abs(p.vx)*dt*.046;
  p.charge=min(1,p.charge+dt*1.12);
  if(u.magic&&!this.last.magic&&this.mana&&!this.spellDelay&&!p.cast&&!p.hurt){
   this.mana--;p.cast=.87;this.spellDelay=2.4;p.inv=max(p.inv,.68);this.event('magic',p,0,80);this.shots=[];
   for(const a of this.enemies)if(!a.dead&&abs(a.x-p.x)<670)this.strike(a,a.boss?70:135)
  }
  if(p.swing<0&&(u.attack||this.queue>0)&&!p.hurt){
   this.queue=0;this.serial++;p.swing=0;p.heavy=p.charge>=.93;p.power=roundPower(p);p.charge=0;this.event('swing',p,p.power,83)
  }
  if(p.swing>=0){
   p.swing+=dt/(p.buff?.325:.389);
   if(p.swing>=.32&&p.swing<=.67){
    const y=p.y-(p.crouch?54:91),arc=p.air?99:p.crouch?51:76;
    for(const a of this.enemies){
     const distance=(a.x-p.x)*p.dir;
     if(a.dead||a.hitId===this.serial||distance<-(a.boss?92:44)||distance>165+(a.boss?57:21)||a.y<y-arc||a.y-a.h>y+arc)continue;
     a.hitId=this.serial;
     if(a.guard&&!p.heavy&&a.swing<0&&!a.air&&(p.x-a.x)*a.dir>0){
      this.event('block',a,0,80);continue
     }
     const ratio=!a.boss?1:a.weak?(p.heavy?1.58:1):p.heavy?.25:.09;
     this.strike(a,Math.round(p.power*ratio));
    }
    if(p.heavy&&!this.boss)this.shots=this.shots.filter(q=>(q.x-p.x)*p.dir<0||(q.x-p.x)*p.dir>160||abs(q.y-y)>arc)
   }
   if(p.swing>=1){p.swing=-1;p.heavy=false}
  }
 }
 harm(n,a){
  let p=this.p;if(p.inv||p.dead||this.end)return;
  p.hp=max(0,p.hp-n);p.hurt=.145;p.inv=1.12;p.vx=(sign(p.x-a.x)||1)*260;this.combo=0;this.event('hurt',p,n,66);
  if(!p.hp){p.dead=.001;p.swing=-1;p.heavy=false}
 }
 strike(a,n){
  if(a.dead)return;
  a.hp=max(0,a.hp-n);a.hurt=.12;this.event('hit',a,n,a.h*.57);
  this.chain=1.48;this.combo++;this.score+=15*min(10,this.combo);
  if(!a.boss)a.push=(sign(a.x-this.p.x)||1)*150;
  if(a.hp)return;
  a.dead=.001;this.event('kill',a,n,a.h*.5);this.score+=a.boss?3800:300;
  if(a.boss){this.end=1.25;this.shots=[];this.boss=null;this.p.inv=3;return}
  const kind=['potion','','','power','','mana','','','potion',''][a.id%10];
  if(kind)this.drops.push({kind,x:a.x,y:this.ground(a.x)-28})
 }
 shoot(a,kind,angle,speed,damage,r=13){
  this.shots.push({kind,x:a.x+a.dir*33,y:a.y-(a.boss?121:86),vx:cos(angle)*speed,vy:sin(angle)*speed,r,life:3.9,damage})
 }
 bossTurn(a,dt,dx,dist,side){
  const p=this.p;
  a.phase=a.hp>a.max*.67?1:a.hp>a.max*.33?2:3;
  if(a.weak>0){
   a.weak=max(0,a.weak-dt);
   return
  }
  if(a.swing<0){
   a.dir=side;
   const order=this.route.cycle,mode=order[a.n%order.length];
   if(dist>155){
    a.x+=side*(134+a.phase*24)*dt;a.run=true;a.walk+=dt*8;
   }
   if(a.cool||dist>(mode===0?184:mode===3?545:750))return;
   a.mode=mode;a.n++;a.swing=0;a.triggered=false;
   a.warning=(a.follow?(a.follow+1)+'연격　':'')+warnings[this.zone][mode];a.telegraph=0;
   if(a.kind==='heart'&&mode===4)a.warning='쌍둥이 유성우 · 빛기둥 피하기';
   a.duration=(mode===4?2.02:1.76)-a.phase*.10-(a.follow?.11:0);
   a.aim=p.x;a.cast=mode?.01:0;
  }
  a.swing+=dt/a.duration;
  const m=a.mode;
  if(a.mode)a.cast=sin(PI*min(1,a.swing));
  if(!a.triggered){
   a.telegraph=min(1,a.swing/.48);
   if(a.swing>=.48){
    a.triggered=true;a.warning='';a.telegraph=0;
    this.event('cast',a,m,120);
    if(m===0){
     if(dx*a.dir>=-40&&dist<=218&&p.y>a.y-128)this.harm(24+this.zone*2,a);
    }else if(m===1){
     // High bolts pass harmlessly over a crouching player.
     for(let i=0;i<2+a.phase;i++){
      this.shoot(a,this.zone===1?'mist':'fire',a.dir>0?0:PI,410+30*a.phase,18+this.zone,14);
      const q=this.shots.at(-1);q.x-=i*60*a.dir;q.y=a.y-110-(i%2)*12
     }
    }else if(m===2){
     for(const d of [-1,1]){
      this.shoot(a,'root',d===1?0:PI,360+38*a.phase,21+this.zone,21);
      const q=this.shots.at(-1);q.x=a.x+25*d;q.y=a.y-18;
     }
    }else if(m===4){
     for(let j=0;j<(a.kind==='heart'?2:1);j++){
      for(let i=-a.phase;i<=a.phase;i++){
       this.shoot(a,this.zone===1?'mist':'fire',PI/2,545+26*a.phase,21+this.zone,17);
       const q=this.shots.at(-1);q.x=a.aim+i*118+j*59;q.y=132-abs(i)*36-j*365;
      }
     }
    }
   }
  }
  if(m===3&&a.swing>=.48&&a.swing<.78){
   a.x=cap(a.x+a.dir*(775+50*a.phase)*dt,this.arena+95,this.width-95);
   a.run=true;a.walk+=dt*16;
   if(abs(a.x-p.x)<78&&p.y>a.y-107)this.harm(24+this.zone,a)
  }
  if(a.swing>=1){
   a.swing=-1;a.cast=0;a.cool=.22;
   if((!a.follow&&(a.kind==='heart'||a.phase===3||a.phase===2&&a.n%3!==0))||
      (a.follow===1&&a.kind==='heart'&&a.phase===3)){
    a.cool=.12;a.follow=(a.follow||0)+1;return
   }
   a.follow=false;
   a.weakMax=a.weak=(m===3?1.12:1)-.08*a.phase;
   this.event('weak',a,a.weak,135);
  }
 }
 enemy(a,dt){
  const p=this.p,dx=p.x-a.x,dist=abs(dx),side=sign(dx)||1;
  a.clock+=dt;a.cool=max(0,a.cool-dt);a.hurt=max(0,a.hurt-dt);a.run=false;
  if(a.boss)return this.bossTurn(a,dt,dx,dist,side);
  // A shield patrol leaps off the high path in order. Land on the
  // actual terrain so racing past them or turning back stays possible.
  if(a.wait){
   if(dx < -365)return;
   a.wait=false;a.air=true;a.vy=-295;a.vx=-318;a.dir=-1;
  }
  if(a.air){
   a.x=max(30,a.x+a.vx*dt);a.vy+=1450*dt;a.y+=a.vy*dt;
   if(a.vy>=0&&a.y>=this.ground(a.x)){
    a.air=false;a.y=this.ground(a.x);a.cool=.05
   }
   return
  }
  const bat=a.kind==='bat',mage=a.kind==='mage';
  let next=cap(a.x+a.push*dt,32,this.width-54);a.push=toward(a.push,0,dt*750);
  if(a.swing<0){
   a.dir=side;
   const pace=bat?215:mage?94:145+14*this.zone;
   const gap=bat?73:mage?345:118;
   if(dist>gap&&dist<770){
    next+=side*pace*dt;a.run=true;a.walk+=dt*8
   }
   if(!a.cool&&dist<=(mage?645:gap+27)){
    a.mode=mage?1:0;a.swing=0;a.n++;a.triggered=false;
    a.duration=mage?.84:bat?.58:.71;
    a.aim=atan2(p.y-75-(a.y-86),dx);
    a.cast=mage?.01:0
   }
  }
  if(bat){
   a.x=next;
   const target=this.ground(a.x)-(dist>275?181:112)+sin(a.clock*5+a.id)*28;
   a.y=toward(a.y,target,dt*210)
  }else if(abs(this.ground(next)-a.y)<=45){
   a.x=next;a.y=this.ground(next)
  }else a.run=false;
  if(a.swing<0)return;
  a.swing+=dt/a.duration;
  if(a.mode)a.cast=sin(PI*min(1,a.swing));
  if(!a.triggered&&a.swing>=.48){
   a.triggered=true;
   if(a.mode){
    this.event('cast',a,a.mode,94);
    this.shoot(a,this.zone===1?'mist':'fire',a.aim,360,15)
   }else{
    const y=a.y-(bat?24:83),h=p.crouch?74:126;
    if(dx*a.dir>=-31&&dist<=(bat?93:171)&&p.y>=y-13&&p.y-h<=y+5)this.harm(bat?13:19,a)
   }
  }
  if(a.swing>=1){a.swing=-1;a.cast=0;a.cool=mage?.84:.53}
 }
}
function roundPower(p){return Math.round((p.heavy?92:10+36*p.charge**2)*(p.buff?1.3:1)*(p.air?1.1:1))}
window.Battle=Battle;
})();



