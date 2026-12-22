'use strict';
(()=>{
const {sin,cos,abs,atan2,max,min,sign,hypot,PI}=Math;
const cap=(v,a,b)=>max(a,min(b,v)), glide=(a,b,s)=>a+cap(b-a,-s,s);
const guns=['발칸','산탄','광선','유도탄'],colors=['#ffb732','#88ff80','#49eeff','#ff82cc'];
class Flight{
 constructor(z=0,carry=null){
  this.z=z;this.region=Math.floor(z/6);this.act=z%6;this.duel=this.region===7?this.act===4:this.act===5;
  this.islands=[];this.traps=[];this.area=areas[z];this.width=this.area[2];this.maxCam=this.width-512;this.cam=0;
  this.clock=this.area[3];this.frame=0;this.lives=carry?min(3,carry.lives+Number(this.act===0||this.act===4)):3;this.score=carry?.score||0;
  this.bombs=carry?min(carry.bombs+Number(this.act===0||this.act===4),3):2;this.end='';this.intro=100;this.shake=0;this.hold=0;this.cool=0;this.sweep=null;
  this.p={x:112,y:0,dir:1,vx:0,vy:0,ground:true,inv:90,cd:0,flash:0,gun:carry?.p.gun||0,shield:1,dead:0};
  this.p.y=this.floor(this.p.x)-12;
  this.levels=carry?[...carry.levels]:[1,0,0,0];this.foes=[];this.shots=[];this.drops=[];this.events=[];this.walls=[];this.last={};
  this.tip='';this.ttl=0;this.wave=0;this.boss=null;this.won=0;this.top=0;this.strike=0;
  populate(this)
 }
 floor(x){return 249+Math.round(8*sin(x/117)+4*cos(x/52+this.z)+7*sin(x/203+this.z))}
 ceil(x){return 48+Math.round(7*sin(x/81+this.z)+6*cos(x/153))}
 limits(x,r=10){
  let lo=this.ceil(x),hi=this.floor(x);
  for(const w of this.walls)if(x+r>w.x&&x-r<w.x+w.w){if(w.top)lo=max(lo,w.h);else hi=min(hi,w.y)}
  return [lo,hi]
 }
 add(kind,x,y,n=0,item=-1){
  const hp=({pod:2,bug:3,turret:9,fin:4,tank:14,ace:4,boss:this.area[4]})[kind];
  const e={kind,x,y,base:y,origin:x,n,hp,max:hp,t:0,cd:46+n*11,hit:0,r:({tank:19,boss:38,pod:10})[kind]||12,item,dir:-1};
  this.foes.push(e);return e
 }
 drop(x,y,k){
  for(const w of this.islands)if(x>w.x-10&&x<w.x+w.w+10&&y>w.y-12&&y<w.y+w.h+12)y=w.y-15;
  this.drops.push({x,y,k,t:0})}
 emit(kind,x,y,v=0){this.events.push({kind,x,y,v})}
 msg(s,n=78){this.tip=s;this.ttl=n}
 hurt(timeout=false){
  const p=this.p;if(p.dead||this.won||(!timeout&&p.inv))return;
  this.shake=9;
  if(!timeout&&p.shield){p.shield--;p.inv=60;this.emit('break',p.x,p.y);this.msg('보호막 파손');return}
  this.emit('wreck',p.x,p.y,2);p.dead=68;this.lives--;this.shots=[];this.ttl=0;
  if(p.gun!==0){this.levels[p.gun]=max(0,this.levels[p.gun]-1);p.gun=0}
 }
 hit(e,d,s){
  if(e.hp<=0)return;
  if(s&&e.kind==='boss'&&s.k===1&&s.d===1)d=.58;
  if(s&&e.open)d*=1.65;
  e.hp-=d;e.hit=4;
  if(e.hp>0){this.emit('spark',s?.x??e.x,s?.y??e.y,s?.k??0);return}
  const boss=e.kind==='boss';
  this.score+=boss?8000:({tank:850,turret:450,ace:650,fin:300})[e.kind]||150;
  this.emit(boss?'collapse':'boom',e.x,e.y,boss?3:e.r>14?1.5:e.kind==='pod'?.72:1);
  if(!boss)this.shake=max(this.shake,e.r>14?3:1.4);
  if(e.item>=0){const [a,b]=this.limits(e.x);this.drop(e.x,cap(e.y,a+13,b-13),e.item)}
  if(boss){
   this.shots=[];this.won=115;this.sweep=null;this.shake=13;this.score+=Math.ceil(this.clock)*100;
   this.ttl=0;this.foes=[]
  }
 }
 shot(x,y,vx,vy,k,d=1,r=3){this.shots.push({x,y,vx,vy,k,d,r,t:0})}
 fire(){
  const p=this.p,k=p.gun,l=this.levels[k],dir=p.dir,x=p.x+dir*17,y=p.y+1;
  p.cd=[6,10,12,13][k];p.flash=4;
  this.emit('shot',x,y,k);
  if(!k){
   this.shot(x,y,dir*7.5,0,0,2);if(l>1)this.shot(x,y-6,dir*7.5,0,0,1)
  }else if(k===1){
   for(let i=-l;i<=l;i++)this.shot(x,y,dir*(6.4-abs(i)*.25),i*1.6,k,i===0?2:1)
  }else if(k===2){
   this.shot(x,y,dir*9,0,k,3+l,4);this.shots.at(-1).seen=new Set()
  }else{
   for(let i=0;i<l;i++)this.shot(x,y-5*i,dir*4.6,i?-1.8:0,k,3,4)
  }
 }
 enemyFire(e,n,spread,speed,angle=atan2(this.p.y-e.y,this.p.x-e.x),hard=false){
  for(let j=0;j<n;j++){
   const a=angle+(j-(n-1)/2)*spread;
   this.shot(e.x,e.y,cos(a)*speed,sin(a)*speed,hard?-2:-1,1,hard?4:3)
  }
  this.emit('zap',e.x,e.y)
 }
 bossStep(e){guardian(this,e)}
 foe(e){
  const p=this.p;if(e.x>this.cam+538||e.hp<=0)return;
  e.t++;e.hit=max(0,e.hit-1);e.cd--;
  const a=e.t*.04+e.n*.54,fast=1.13+.052*this.region;
  if(e.kind==='boss')this.bossStep(e);
  else if(e.kind==='pod'){e.x-=.85*fast;e.y=e.base+sin(a)*36}
  else if(e.kind==='bug'){e.x-=1.22*fast;e.y=glide(e.y,p.y+sin(a)*19,.79)}
  else if(e.kind==='fin'){e.x-=1.56*fast;e.y=e.base+sin(a*1.3)*49}
  else if(e.kind==='ace'){e.x+=2.63*fast;e.y=glide(e.y,p.y,1.15);e.dir=1}
  else if(e.kind==='tank'){e.x-=.54;e.y=e.base+sin(a)*48}
  if(!['boss','turret'].includes(e.kind)){
   const [l,h]=this.limits(e.x,e.r);e.y=cap(e.y,l+e.r,h-e.r)
  }
  if(e.cd<=0&&e.x<this.cam+504&&e.x>this.cam+8&&(['fin','tank','turret','ace'].includes(e.kind)||e.kind==='bug'&&e.n===1)){
   const range=hypot(e.x-p.x,e.y-p.y);
   if(range>82){
    const heavy=e.kind==='tank'||e.kind==='turret';
    const lead=atan2(p.y-e.y+p.vy*17,p.x-e.x+p.vx*12);
    this.enemyFire(e,heavy?3:1,.25,1.79*fast,lead,e.kind==='ace'||e.kind==='fin'&&e.n===1);
    if(heavy&&this.region>0)this.enemyFire(e,1,0,1.44*fast,lead+.12,true)
   }
   e.cd=91-this.region*5
  }
  if(hypot(p.x-e.x,p.y-e.y)<e.r+7)this.hurt()
 }
 collect(d){
  const p=this.p,k=d.k;this.score+=200;this.emit('up',d.x,d.y,k);
  if(k<4){this.levels[k]=min(k===1?3:2,this.levels[k]+1);p.gun=k;p.cd=0;this.msg(guns[k]+'  Lv.'+this.levels[k])}
  else if(k===4){p.shield=min(2,p.shield+1);this.msg('보호막 충전')}
  else {this.bombs=min(3,this.bombs+1);this.msg('폭탄 보급')}
 }
 tick(u={}){
  this.events=[];if(this.end)return;
  const p=this.p;this.frame++;this.shake*=.87;this.wave=max(0,this.wave-1);
  if(this.won){
   if(this.boss&&this.won>38&&this.won%11===0)this.emit('boom',this.boss.x+sin(this.won*3)*41,this.boss.y+cos(this.won*7)*35,1.3);
   if(this.boss&&this.won===38){this.emit('nova',this.boss.x,this.boss.y,3);this.shake=11}
   if(--this.won===0)this.end=this.z===areas.length-1?'win':'clear';return
  }
  if(this.ttl)this.ttl--;if(this.intro)this.intro--;
  if(p.dead){
   if(--p.dead===0){
    if(this.lives<=0){this.end='dead';return}
    p.inv=96;p.shield=1;p.vx=p.vy=0;this.clock=max(this.clock,this.boss?22:15);
    this.emit('up',p.x,p.y,4)
   }return
  }
  this.clock-=1/60;
  if(this.clock<=0){this.hurt(true);return}
  if(p.inv)p.inv--;if(p.cd)p.cd--;if(p.flash)p.flash--;if(this.cool)this.cool--;
  let dx=u.x||0,dy=u.y||0;
  if(dx)p.dir=sign(dx);
  const cfg=window.prefs||{sx:100,sy:100,acc:100,brake:100};
  p.vx=glide(p.vx,dx*2.38*cfg.sx/100,.49*(dx?cfg.acc:cfg.brake)/100);
  p.vy=glide(p.vy,dy*2.07*cfg.sy/100,.45*(dy?cfg.acc:cfg.brake)/100);
  const nx=cap(p.x+p.vx,this.boss?this.cam+16:16,this.width-20);
  let [a,b]=this.limits(nx);
  if(!this.islands.some(w=>nx+10>w.x&&nx-10<w.x+w.w&&p.y>w.y-12&&p.y<w.y+w.h+12)&&p.y>=a+9&&p.y<=b-9)p.x=nx;else {p.vx=0;[a,b]=this.limits(p.x)}
  for(const w of this.islands)if(p.x+10>w.x&&p.x-10<w.x+w.w){
   if(p.y<=w.y)b=min(b,w.y);else a=max(a,w.y+w.h)
  }
  if(p.ground&&dy>=0&&b-p.y<17)p.y=b-12;
  p.y=cap(p.y+p.vy,a+12,b-12);p.ground=p.y>=b-12;
  this.cam=this.boss?this.maxCam:cap(p.x-192,0,this.maxCam);
  for(const o of this.traps){
   const q=(this.frame+o.offset)%o.period;
   o.y=o.base+sin(this.frame*.036+o.offset)*59;
   o.live=q<42;o.warn=q>o.period-43;
   if(o.kind===0&&o.live&&abs(p.x-o.x)<10)this.hurt();
   if(o.kind===1&&hypot(o.x-p.x,o.y-p.y)<18)this.hurt();
   if(o.kind===2&&o.live&&p.y>145&&abs(p.x-o.x)<16)this.hurt()
  }
  if(u.swap&&!this.last.swap){
   for(let i=1;i<=4;i++){const k=(p.gun+i)%4;if(this.levels[k]){p.gun=k;break}}
   this.msg(guns[p.gun]+'  Lv.'+this.levels[p.gun]);this.emit('swap',p.x,p.y)
  }
  if(u.bomb&&!this.last.bomb&&this.bombs&&!this.cool){
   this.bombs--;this.wave=52;this.cool=180;p.inv=max(p.inv,42);this.shake=8;this.shots=[];
   this.emit('bomb',p.x,p.y,2);
   for(const e of this.foes)if(e.x>=this.cam-15&&e.x<=this.cam+521)this.hit(e,e.kind==='boss'?10:99)
  }
  this.last={...u};
  if(this.won)return;
  if(u.fire&&!p.cd)this.fire();
  if(!this.boss&&p.x>=this.width-42){
   this.shots=[];this.won=42;this.score+=Math.ceil(this.clock)*100;this.ttl=0;this.emit('up',p.x,p.y);return
  }
  if(!this.boss&&p.x>900+this.strike*775&&p.x<this.maxCam-100){
   this.strike++;this.add('ace',this.cam-18,p.y<150?192:90);this.msg('◀  후방 접근',60);this.emit('rear',this.cam,p.y)
  }
  for(const e of this.foes)this.foe(e);
  this.foes=this.foes.filter(e=>e.hp>0&&e.x>this.cam-96&&!(e.kind==='ace'&&e.x>this.cam+550));
  for(const s of this.shots){
   if(s.k===3&&s.t%3===0){
    let near=290,w=null;
    for(const e of this.foes){let dist=hypot(e.x-s.x,e.y-s.y);if(e.hp>0&&dist<near&&e.x<this.cam+535){near=dist;w=e}}
    if(w){s.vx=glide(s.vx,(w.x-s.x)*5/(near||1),1.38);s.vy=glide(s.vy,(w.y-s.y)*5/(near||1),1.38)}
   }
   if(s.k===3){s.tail??=[];s.tail.push([s.x,s.y]);if(s.tail.length>12)s.tail.shift()}
   s.t++;s.x+=s.vx;s.y+=s.vy;
   const [l,h]=this.limits(s.x,0);
   if(this.islands.some(w=>s.x>w.x&&s.x<w.x+w.w&&s.y>w.y&&s.y<w.y+w.h)||s.y<l||s.y>h||s.t>320||s.x<this.cam-25||s.x>this.cam+544){s.gone=true;continue}
   if(s.k<0){
    if(hypot(p.x-s.x,p.y-s.y)<s.r+6){s.gone=true;this.hurt()}
    continue
   }
   for(const q of this.shots)if(q.k===-1&&!q.gone&&hypot(q.x-s.x,q.y-s.y)<s.r+4){q.gone=true;this.score+=30;this.emit('spark',q.x,q.y)}
   for(const e of this.foes){
    if(e.hp<=0||s.seen?.has(e)||hypot(e.x-s.x,e.y-s.y)>e.r+s.r)continue;
    this.hit(e,s.d,s);if(s.seen)s.seen.add(e);else{s.gone=true;break}
   }
  }
  this.shots=this.shots.filter(s=>!s.gone);
  this.drops=this.drops.filter(d=>{
   if(d.x<this.cam-26)return false;
   d.t++;if(!p.dead&&hypot(p.x-d.x,p.y-d.y)<23){this.collect(d);return false}return true
  })
 }
}
Object.assign(window,{Flight,areas,guns,colors})
})();

