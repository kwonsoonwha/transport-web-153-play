'use strict';
(()=>{
const {sin,cos,abs,atan2,max,min,sign,hypot,PI}=Math;
const cap=(v,a,b)=>max(a,min(b,v)), glide=(a,b,s)=>a+cap(b-a,-s,s);
const areas=[
 ['외곽 부화장','철갑 게이트',3350,42,105],
 ['냉각 수로','추격자 제타',3950,45,130],
 ['용해 공장','천공 드릴',4530,49,170],
 ['여왕의 둥지','군체 여왕',5160,54,210]
];
const guns=['발칸','산탄','광선','유도탄'],colors=['#ffb732','#88ff80','#49eeff','#ff82cc'];
class Flight{
 constructor(z=0,carry=null){
  this.z=z;this.area=areas[z];this.width=this.area[2];this.maxCam=this.width-512;this.cam=0;
  this.clock=this.area[3];this.frame=0;this.lives=carry?min(3,carry.lives+1):3;this.score=carry?.score||0;
  this.bombs=carry?min(carry.bombs+1,4):2;this.end='';this.intro=100;this.shake=0;this.hold=0;
  this.p={x:112,y:0,dir:1,vx:0,vy:0,ground:true,inv:90,cd:0,flash:0,gun:carry?.p.gun||0,shield:1,dead:0};
  this.p.y=this.floor(this.p.x)-12;
  this.levels=carry?[...carry.levels]:[1,0,0,0];this.foes=[];this.shots=[];this.drops=[];this.events=[];this.walls=[];this.last={};
  this.tip='';this.ttl=0;this.wave=0;this.boss=null;this.won=0;this.top=0;this.strike=0;
  const stops=[
   [760,1380,2060,2460],[690,1250,1690,2220,2730,3090],
   [710,1120,1590,1990,2480,2910,3320,3680],
   [610,1030,1400,1800,2130,2540,2960,3320,3700,4160]
  ][z];
  stops.forEach((x,i)=>{
   const top=(i+z)%2===1,h=108+(i*39+z*11)%42;
   this.walls.push({x,w:70+(i*31)%69,top,y:top?0:288-h,h});
  });
  this.drop(238,this.floor(238)-15,1);
  this.drop(494,126,2);
  this.drop(968,162,3);
  for(let i=0,x=382;x<this.maxCam+100;i++,x+=255-18*z+(i*37)%81){
   const w=this.walls.find(r=>x>r.x-50&&x<r.x+r.w+50);
   let y=w?(w.top?184:95):85+(i*79+z*32)%108;
   if(i===0)y=194;
   const type=['pod','bug','turret','pod','fin','bug','tank','fin'][(i+2*z)%8];
   if(type==='pod'){
    for(let n=0;n<3+(z>1?1:0);n++)this.add('pod',x+n*27,y,n,n===2?1+(i+z)%3:-1)
   }else if(type==='bug'||type==='fin'){
    for(let n=0;n<(type==='bug'?3:2);n++)this.add(type,x+n*43,y,n,n===1&&i%2?((i+z)%3)+1:-1);
   }else if(type==='turret'){
    const top=w?!w.top:i%3===0;
    this.add(type,x,top?this.ceil(x)+10:this.floor(x)-10,top?1:0,4)
   }else this.add(type,x,y,0,5);
   if(i%6===3)this.drop(x+45,y,0);
  }
 }
 floor(x){return 249+Math.round(8*sin(x/117)+4*cos(x/52+this.z)+7*sin(x/203+this.z))}
 ceil(x){return 48+Math.round(7*sin(x/81+this.z)+6*cos(x/153))}
 limits(x,r=10){
  let lo=this.ceil(x),hi=this.floor(x);
  for(const w of this.walls)if(x+r>w.x&&x-r<w.x+w.w){if(w.top)lo=max(lo,w.h);else hi=min(hi,w.y)}
  return [lo,hi]
 }
 add(kind,x,y,n=0,item=-1){
  const hp=({pod:2,bug:2,turret:6,fin:3,tank:10,ace:3,boss:this.area[4]})[kind];
  const e={kind,x,y,base:y,origin:x,n,hp,max:hp,t:0,cd:72+n*13,hit:0,r:({tank:19,boss:[40,21,34,41][this.z],pod:10})[kind]||12,item,dir:-1};
  this.foes.push(e);return e
 }
 drop(x,y,k){this.drops.push({x,y,k,t:0})}
 emit(kind,x,y,v=0){this.events.push({kind,x,y,v})}
 msg(s,n=78){this.tip=s;this.ttl=n}
 hurt(timeout=false){
  const p=this.p;if(p.dead||this.won||(!timeout&&p.inv))return;
  this.shake=9;
  if(!timeout&&p.shield){p.shield--;p.inv=100;this.emit('break',p.x,p.y);this.msg('보호막 파손');return}
  this.emit('boom',p.x,p.y,2);p.dead=68;this.lives--;this.shots=[];this.ttl=0;
  if(p.gun!==0){this.levels[p.gun]=max(0,this.levels[p.gun]-1);p.gun=0}
 }
 hit(e,d){
  if(e.hp<=0)return;
  e.hp-=d;e.hit=4;
  if(e.hp>0){this.emit('spark',e.x,e.y);return}
  const boss=e.kind==='boss';
  this.score+=boss?8000:({tank:850,turret:450,ace:650,fin:300})[e.kind]||150;
  this.emit('boom',e.x,e.y,boss?3:e.r>14?1.5:1);
  if(e.item>=0){const [a,b]=this.limits(e.x);this.drop(e.x,cap(e.y,a+13,b-13),e.item)}
  if(boss){
   this.shots=[];this.won=115;this.shake=13;this.score+=Math.ceil(this.clock)*100;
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
 bossStep(e){
  const z=this.z,t=e.t,p=this.p,phase=e.hp<e.max*.45,v=phase?1.24:1;
  const right=this.width-92;
  if(z===0||z===3){
   e.x=right+sin(t*.025)*22;e.y=146+sin(t*.034)*51;
   if(t%(phase?64:85)===44)this.enemyFire(e,z?7:5,.26,1.65+z*.16);
   if(t%151===89)this.enemyFire(e,z?14:10,PI*2/(z?14:10),1.25,t*.1,true);
   if(z&&t%208===150)this.add('ace',this.cam+4,p.y<148?192:91)
  }else if(z===1){
   const q=t%210;
   if(q===135){e.aim=p.y;e.side=e.x>this.cam+256?-1:1}
   if(q>=151&&q<=194)e.x+=e.side*7.25;
   e.x=cap(e.x,this.cam+52,this.width-52);
   e.y=glide(e.y,q<135?148+73*sin(t*.041):e.aim,2.3);
   if(q<134&&q%35===16)this.enemyFire(e,3,.25,2.4*v);
   e.dir=p.x>e.x?1:-1;e.warn=q>=135&&q<151
  }else{
   const q=t%242;
   e.x=right-((q>118&&q<220)?sin((q-118)/102*PI)*304:0);
   if(q<85)e.y=glide(e.y,cap(p.y,91,207),1.6);
   e.warn=q>=83&&q<118;
   if(q===32||q===72)this.enemyFire(e,6,.3,2.1*v);
   if(q===170)this.enemyFire(e,12,PI/6,1.76,t,true)
  }
 }
 foe(e){
  const p=this.p;if(e.x>this.cam+538||e.hp<=0)return;
  e.t++;e.hit=max(0,e.hit-1);e.cd--;
  const a=e.t*.04+e.n*.54,fast=1+.11*this.z;
  if(e.kind==='boss')this.bossStep(e);
  else if(e.kind==='pod'){e.x-=.85*fast;e.y=e.base+sin(a)*36}
  else if(e.kind==='bug'){e.x-=1.22*fast;e.y=glide(e.y,p.y+sin(a)*19,.79)}
  else if(e.kind==='fin'){e.x-=1.56*fast;e.y=e.base+sin(a*1.3)*49}
  else if(e.kind==='ace'){e.x+=1.88*fast;e.y=glide(e.y,p.y,.87);e.dir=1}
  else if(e.kind==='tank'){e.x-=.54;e.y=e.base+sin(a)*48}
  if(!['boss','turret'].includes(e.kind)){
   const [l,h]=this.limits(e.x,e.r);e.y=cap(e.y,l+e.r,h-e.r)
  }
  if(e.cd<=0&&e.x<this.cam+504&&e.x>this.cam+8&&['fin','tank','turret','ace'].includes(e.kind)){
   if(hypot(e.x-p.x,e.y-p.y)>82)this.enemyFire(e,e.kind==='tank'?3:1,.28,1.49*fast);
   e.cd=116-this.z*9
  }
  if(hypot(p.x-e.x,p.y-e.y)<e.r+7)this.hurt()
 }
 collect(d){
  const p=this.p,k=d.k;this.score+=200;this.emit('up',d.x,d.y,k);
  if(k<4){this.levels[k]=min(k===1?3:2,this.levels[k]+1);p.gun=k;p.cd=0;this.msg(guns[k]+'  Lv.'+this.levels[k])}
  else if(k===4){p.shield=min(2,p.shield+1);this.msg('보호막 충전')}
  else {this.bombs=min(5,this.bombs+1);this.msg('폭탄 보급')}
 }
 tick(u={}){
  this.events=[];if(this.end)return;
  const p=this.p;this.frame++;this.shake*=.87;this.wave=max(0,this.wave-1);
  if(this.won){
   if(this.won%9===0)this.emit('boom',this.boss.x+sin(this.won*3)*41,this.boss.y+cos(this.won*7)*35,1.6);
   if(--this.won===0)this.end=this.z===3?'win':'clear';return
  }
  if(this.ttl)this.ttl--;if(this.intro)this.intro--;
  if(p.dead){
   if(--p.dead===0){
    if(this.lives<=0){this.end='dead';return}
    p.inv=150;p.shield=1;p.vx=p.vy=0;this.clock=max(this.clock,this.boss?35:24);
    this.bombs=max(this.bombs,1);this.emit('up',p.x,p.y)
   }return
  }
  this.clock-=1/60;
  if(this.clock<=0){this.hurt(true);return}
  if(p.inv)p.inv--;if(p.cd)p.cd--;if(p.flash)p.flash--;
  let dx=u.x||0,dy=u.y||0;
  if(dx)p.dir=sign(dx);
  p.vx=glide(p.vx,dx*2.38,.49);p.vy=glide(p.vy,dy*2.07,.45);
  const nx=cap(p.x+p.vx,this.boss?this.cam+16:16,this.width-20);
  let [a,b]=this.limits(nx);
  if(p.y>=a+9&&p.y<=b-9)p.x=nx;else {p.vx=0;[a,b]=this.limits(p.x)}
  if(p.ground&&dy>=0&&b-p.y<17)p.y=b-12;
  p.y=cap(p.y+p.vy,a+12,b-12);p.ground=p.y>=b-12;
  this.cam=this.boss?this.maxCam:cap(p.x-192,0,this.maxCam);
  if(u.swap&&!this.last.swap){
   for(let i=1;i<=4;i++){const k=(p.gun+i)%4;if(this.levels[k]){p.gun=k;break}}
   this.msg(guns[p.gun]+'  Lv.'+this.levels[p.gun]);this.emit('swap',p.x,p.y)
  }
  if(u.bomb&&!this.last.bomb&&this.bombs&&this.wave===0){
   this.bombs--;this.wave=52;p.inv=max(p.inv,64);this.shake=8;this.shots=[];
   this.emit('boom',p.x,p.y,2);
   for(const e of this.foes)if(e.x>=this.cam-15&&e.x<=this.cam+521)this.hit(e,e.kind==='boss'?17:99)
  }
  this.last={...u};
  if(this.won)return;
  if(u.fire&&!p.cd)this.fire();
  if(!this.boss&&p.x>=this.maxCam+192){
   this.foes=[];this.shots=[];this.boss=this.add('boss',this.width-79,144);
   this.clock=43+this.z*4;p.shield=max(1,p.shield);this.emit('boss',0,0);this.msg(this.area[1],110);this.intro=0;
  }
  if(!this.boss&&p.x>1180+this.strike*900&&p.x<this.maxCam-100){
   this.strike++;this.add('ace',this.cam-18,p.y<150?192:90);this.msg('◀  후방 접근',60)
  }
  for(const e of this.foes)this.foe(e);
  this.foes=this.foes.filter(e=>e.hp>0&&e.x>this.cam-96&&!(e.kind==='ace'&&e.x>this.cam+550));
  for(const s of this.shots){
   if(s.k===3&&s.t%3===0){
    let near=290,w=null;
    for(const e of this.foes){let dist=hypot(e.x-s.x,e.y-s.y);if(e.hp>0&&dist<near&&e.x<this.cam+535){near=dist;w=e}}
    if(w){s.vx=glide(s.vx,(w.x-s.x)*5/(near||1),1.38);s.vy=glide(s.vy,(w.y-s.y)*5/(near||1),1.38)}
   }
   s.t++;s.x+=s.vx;s.y+=s.vy;
   const [l,h]=this.limits(s.x,0);
   if(s.y<l||s.y>h||s.t>320||s.x<this.cam-25||s.x>this.cam+544){s.gone=true;continue}
   if(s.k<0){
    if(hypot(p.x-s.x,p.y-s.y)<s.r+6){s.gone=true;this.hurt()}
    continue
   }
   for(const q of this.shots)if(q.k===-1&&!q.gone&&hypot(q.x-s.x,q.y-s.y)<s.r+4){q.gone=true;this.score+=30;this.emit('spark',q.x,q.y)}
   for(const e of this.foes){
    if(e.hp<=0||s.seen?.has(e)||hypot(e.x-s.x,e.y-s.y)>e.r+s.r)continue;
    this.hit(e,s.d);if(s.seen)s.seen.add(e);else{s.gone=true;break}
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

