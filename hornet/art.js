'use strict';
(()=>{
const {sin,cos,PI,round:R,abs,max,min}=Math;
let c,t,zone;
const dark='#060710',white='#fffbd2',blue='#57eeff',gold='#ffb823',hot='#ff4527',metal=['#141528','#404462','#737b97','#e0e0df'],
amber=['#772411','#d5570e','#ffad12','#fff580'],sea=['#072549','#117295','#32d9ed','#c6fff6'],pink=['#4b0e38','#a31953','#f64664','#ffbc8f'],purp=['#251644','#683d92','#bf71ec','#ffd8ff'];
const maps=[
 ['#090b20','#193151','#204354',['#371721','#723c38','#c07c54','#ffcb84'],'#ff952f'],
 ['#050e26','#163762','#07577a',['#101b38','#224466','#49899e','#96ffeb'],'#01f3f9'],
 ['#1a0512','#551729','#8e341a',['#281522','#593741','#976756','#eeb977'],'#ff591d'],
 ['#10051b','#301441','#522035',['#25122e','#533054','#99406b','#f5a587'],'#ff407d']
];
function box(x,y,w,h,f){c.fillStyle=f;c.fillRect(R(x),R(y),R(w),R(h))}
function line(f,w,...p){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.lineWidth=w;c.strokeStyle=f;c.stroke()}
function poly(f,...p){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=f;c.fill()}
function ell(x,y,w,h,f){c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fillStyle=f;c.fill()}
function halo(x,y,r,f){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,f+'b5');g.addColorStop(1,f+'00');box(x-r,y-r,2*r,2*r,g)}
function ring(x,y,r,f,w=1){c.beginPath();c.arc(x,y,r,0,PI*2);c.lineWidth=w;c.strokeStyle=f;c.stroke()}
function at(x,y,ang=0,s=1){c.save();c.translate(R(x),R(y));c.rotate(ang);c.scale(s,s)}
function end(){c.restore()}
function orb(x,y,r,p){
 ell(x,y,r+1,r+1,dark);ell(x,y,r,r,p[0]);ell(x,y-r*.18,r*.92,r*.81,p[1]);ell(x-r*.17,y-r*.35,r*.68,r*.57,p[2]);ell(x-r*.37,y-r*.52,r*.25,r*.19,p[3])
}
function plate(x,y,w,h,p){
 box(x-1,y+1,w+2,h-2,dark);box(x+1,y-1,w-2,h+2,dark);box(x,y,w,h,p[0]);box(x,y,w-1,h-2,p[1]);box(x+1,y,w-3,max(1,h*.38),p[2]);box(x+2,y,w-4,1,p[3]);box(x,y+1,1,h-3,p[2])
}
function wheel(x,y,r,p,a,b=10){
 at(x,y,a);for(let i=0;i<b;i++){c.rotate(2*PI/b);box(-r*.13,-r*1.09,r*.26,r*.22,p[1]);box(-r*.13,-r*1.09,r*.26,1,p[3])}
 ell(0,0,r,r,dark);ring(0,0,r*.84,p[1],r*.2);ring(0,0,r*.94,p[2]);ring(0,0,r*.65,p[0],2);
 for(let i=0;i<6;i++){c.rotate(PI/3);box(-r*.12,-r*.78,r*.24,r*.68,p[1]);box(-r*.12,-r*.78,1,r*.63,p[2]);box(-1,-r*.86,2,2,p[3])}
 orb(0,0,r*.34,p);end()
}
function pipe(x,y,w,h,p){
 box(x-1,y,w+2,h,dark);box(x,y,w,h,p[0]);box(x+1,y,w*.62,h,p[1]);box(x+2,y,w*.2,h,p[2]);
 for(let j=y;j<y+h;j+=34){box(x-2,j,w+4,6,dark);box(x-1,j,w+2,4,p[1]);box(x,j,w-1,1,p[2])}
}
let bg,front,back,trim,stamp;
function cache(g){
 const [sky,fog,shine,p,lit]=maps[zone];
 function make(w,h,fn){
  const save=c,el=document.createElement('canvas');el.width=w;el.height=h;c=el.getContext('2d');fn();c=save;return el
 }
 bg=make(768,288,()=>{
  const grad=c.createLinearGradient(0,0,0,288);grad.addColorStop(0,sky);grad.addColorStop(.61,shine);grad.addColorStop(1,sky);box(0,0,768,288,grad);
  for(let i=0;i<96;i++){
   let x=i*8,y=124+sin(i*413)*49;
   box(x,y,9,175,sky+'82');box(x+1,y-9,2,10,sky+'85');box(x+1,y-9,1,2,lit);
   for(let j=0;j<8;j++)box(x+2+(j%3)*2,y+4+j*5,1,2,lit+'6e')
  }
  for(let i=0;i<4;i++){
   let x=96+i*192;
   for(let j=-1;j<=1;j+=2){
    box(x+j*76-11,0,22,288,sky);pipe(x+j*76,0,7,288,[sky,fog,shine,shine]);
    for(let a=0;a<9;a++)line(fog,4,x+j*76-12,a*34,x+j*76+11,a*34+27)
   }
   for(let j=0;j<4;j++){
    c.beginPath();c.moveTo(x-97,0);c.quadraticCurveTo(x,135+j*41,x+97,0);c.lineWidth=j+1;c.strokeStyle=sky;c.stroke()
   }
   if(i%2===0){
    at(x,144);c.scale(.77,1);
    ring(0,0,75,sky,11);ring(0,0,78,fog,3);
    for(let j=0;j<20;j++){c.rotate(PI/10);box(-2,-72,4,9,sky)}
    ring(0,0,68,shine,1);end();
   }else{
    for(let j=-1;j<=1;j++)pipe(x-9+23*j,0,17,288,[sky,fog,shine,lit]);
    for(let j=0;j<3;j++){box(x-33,62+j*76,66,9,sky);box(x-24,64+j*76,48,1,lit)}
   }
  }
  if(zone===1){
   for(let i=0;i<4;i++){
    at(94+192*i,0);ell(0,148,60,119,'#073856a8');ring(0,146,58,'#3cebf44a',4);
    for(let d of [-1,1]){
     pipe(58*d-5,0,11,288,p);box(53*d,0,2,288,lit+'cc');
     line('#9cffff50',5,38*d,0,38*d,288)
    }
    for(let j=0;j<6;j++)box(-20,40*j,40,2,lit+'55');
    end()
   }
  }else if(zone===2){
   for(let i=0;i<8;i++){
    const x=46+i*96;
    for(let j=0;j<7;j++){
     let y=j*33+15;
     c.beginPath();c.ellipse(x,y,7,18,0,0,PI*2);c.lineWidth=5;c.strokeStyle=sky;c.stroke();line(fog,2,x-6,y-8,x-6,y+7)
    }
    if(i%2===0){
     at(x+47,0);box(-19,0,38,288,sky);box(-15,0,30,288,'#be370f');box(-10,0,8,288,'#ff7818');box(3,0,7,288,'#ffb634');
     for(let j=0;j<6;j++){plate(-23,j*58+5,46,12,p);line(sky,5,-15,j*58+16,16,j*58+64)}
     end()
    }
   }
  }else if(zone===3){
   for(let i=0;i<16;i++)for(let j=0;j<6;j++){
    const x=24+i*48,y=28+j*55+(i%2)*27;
    poly('#130926ba',x-23,y-13,x,y-26,x+23,y-13,x+23,y+13,x,y+26,x-23,y+13);
    line(p[1],2,x-23,y-13,x,y-26,x+23,y-13);
    if((i+j*5)%4===0){
     halo(x,y,25,'#cb1961');ell(x,y,12,18,'#220d24');ell(x,y-2,9,14,'#67133d');ell(x-4,y-10,3,4,'#dc757b')
    }
   }
  }
  box(0,0,768,288,'#0304106b')
 });
 const len=g.width+8;
 front=make(len,288,()=>{
  for(let side of [1,-1]){
   at(0,side===1?0:288);c.scale(1,side);
   const edge=x=>side===1?g.floor(x):288-g.ceil(x);
   for(let x=0;x<len;x++){
    let y=edge(x);box(x,y,1,80,dark);box(x,y+4,1,3,p[1]);box(x,y+12,1,2,p[0]);
    for(let j=0;j<3;j++)box(x,y+17+j*13,1,5,p[j%2])
   }
   for(let x=0;x<len+16;x+=16){
    at(x,edge(x));const slope=(edge(x+16)-edge(x))/16;c.transform(1,slope,0,1,0,0);
    plate(0,0,16,8,p);box(3,3,2,2,dark);box(4,3,1,1,p[3]);box(8,5,6,1,p[2]);
    if((x/16)%4===1){box(1,8,13,4,dark);box(3,9,9,2,lit);halo(8,9,9,lit)}
    if(x%64===0){pipe(1,12,9,60,p);wheel(7,26,9,p,0,8)}
    else{
     for(let j=0;j<3;j++){
      const y=14+j*13;
      poly(p[0],0,y,9,y+2,15,y+12,6,y+11);line(p[2],2,0,y,6,y+2,12,y+10);line(p[1],3,1,y+3,5,y+4,9,y+10)
     }
    }
    end()
   }
   end()
  }
  for(const w of g.walls){
   at(w.x,w.top?w.h:w.y);if(w.top)c.scale(1,-1);
   box(0,0,w.w,w.h,dark);
   for(let j=4;j<w.w-7;j+=13)pipe(j,0,9,w.h,p);
   for(let j=15;j<w.h+10;j+=35){plate(1,j,w.w-2,12,p);for(let i=7;i<w.w-5;i+=12)box(i,j+4,3,4,dark)}
   plate(0,0,w.w,14,p);box(3,3,w.w-6,8,dark);
   for(let j=4;j<w.w-11;j+=12)poly(gold,j,10,j+5,4,j+11,4,j+6,10);
   for(let x of [6,w.w-6]){pipe(x-4,14,8,w.h,p);orb(x,8,4,metal);box(x-1,7,2,2,lit)}
   wheel(w.w/2,44,21,p,1,12);orb(w.w/2,44,5,pink);end()
  }
 });stamp=g
}
function world(g){
 const cam=R(g.cam),[sky,fog,shine,p,lit]=maps[zone];
 if(stamp!==g)cache(g);
 for(let x=-R(cam*.26)%768;x<512;x+=768)c.drawImage(bg,x,0);
 if(zone===0)for(let x=96-R(cam*.26)%384;x<610;x+=384){
  at(x,144);c.scale(.77,1);c.globalAlpha=.52;wheel(0,0,57,[sky,fog,shine,lit],t*.004,20);end()
 }
 if(zone===1||zone===2){
  for(let i=0;i<45;i++){
   const x=(i*91+sin(t*.03+i)*6+4096-cam*.3)%532-10,y=253-(t*(.37+i%7*.19)+i*73)%216;
   if(zone===1)ring(x,y,1+i%4,'#8bfaff6a');else box(x,y,1,2+i%6,'#ffb95486')
  }
 }
 for(let i=0;i<7;i++){
  const x=(i*151+951-R(cam*.6)%951)%951-95;
  at(x,0);if(i%2){c.translate(0,288);c.scale(1,-1)}
  c.globalAlpha=.65;const h=57+(i*53)%83;
  pipe(0,0,8,h, [sky,fog,shine,lit]);plate(-5,h,18,9,[sky,fog,shine,lit]);box(1,h+8,6,2,lit);halo(4,h+10,12,lit);end()
 }
 for(let i=0;i<39;i++){
  const x=(i*137+t*.36+6200-cam*.48)%544-16,y=(i*i*37+sin(i+t*.026)*11+317)%210+40;
  box(x,y,i%4===0?2:1,1,lit+'aa')
 }
 c.drawImage(front,-cam,0);
}
function hero(p,lev){
 at(p.x,p.y);c.scale(p.dir,1);
 const fly=!p.ground,run=sin(p.x*.24)*min(1,abs(p.vx)),k=p.gun;
 if(p.shield){ring(0,0,19+sin(t*.1),blue+'75');if(p.shield>1)ring(0,0,21,'#ffdf85aa')}
 if(p.inv&&t%6<2)c.globalAlpha=.55;
 for(let i of [-1,1]){
  at(-6,-3,i*.48+sin(t*.8)*.24);
  poly('#7ffdedc4',0,0,-11,-4,-20,-3,-17,1,-7,3);line('#aefffe',1,-17,-2,-4,1);end()
 }
 plate(-10,-4,6,12,metal);orb(1,2,7,amber);box(-5,2,12,2,dark);
 for(let i of [1,-1]){
  at(i*4+(fly?-2:run*i*3),7+(fly?i*1:max(0,i*run)*-3),fly?.35:0);
  plate(-3,-2,6,6,metal);plate(-4,1,9,5,amber);
  if(fly){poly(blue,-3,6,3,6,0,11+sin(t)*3);box(-1,6,2,3,white);halo(0,9,7,blue)}
  end()
 }
 line(dark,2,-5,-10,-9,-16,-12,-16);line(gold,1,-6,-10,-9,-16,-12,-16);
 line(dark,2,3,-10,7,-17,10,-17);line(gold,1,3,-10,7,-17,10,-17);
 orb(0,-7,9,amber);box(-3,-15,3,4,dark);box(-7,-8,16,6,dark);box(7,-7,3,4,dark);
 poly(blue,-4,-7,2,-6,2,-4,-2,-4);box(5,-7,3,3,blue);box(-2,-6,3,1,white);
 orb(-7,-5,3,metal);box(-8,-6,2,2,gold);
 const recoil=p.flash>2?2:0;at(-recoil,0);plate(3,-2,14,7,metal);plate(13,-3,5,9,metal);box(6,0,7,2,colors[k]);
 orb(0,2,5,amber);box(-3,1,7,2,dark);if(p.flash>1){halo(19,1,12,colors[k]);poly(white,17,-2,26,1,17,4)}end();end()
}
function enemy(e){
 at(e.x,e.y);c.scale(-e.dir,1);
 const a=e.t*.12;
 if(e.kind==='boss'){
  const p=[amber,sea,metal,purp][zone];
  if(zone===3){
   for(let d of [-1,1]){
    at(0,0);c.scale(1,d);
    for(let j=0;j<2;j++){
     at(10,7,.35+j*.55+sin(a)*.1);
     poly('#571642',0,0,15,-12,75,-14,88,-5,70,13,35,17);
     line('#fb6485',2,0,0,15,-12,75,-14,88,-5,70,13,35,17,0,0);
     line('#d03767',1,0,0,57,-4,88,-5);line('#ed518b',1,30,-2,46,14,57,-4,47,-14);
     for(let i=0;i<4;i++)orb(18+i*13,-6,3,pink);end()
    }
    end()
   }
   for(let i=-1;i<=1;i++){
    at(i*14,-34,.35*i);poly('#f1a233',-8,0,-2,-24,7,-1);poly(white,-8,0,-2,-24,-3,-5);orb(0,-9,4,pink);end()
   }
  }
  if(e.warn){box(-440,-2,880,4,'#ff332d8a');box(-440,0,880,1,'#ffda91')}
  if(zone===1){
   for(let j of [-1,1]){
    poly('#7afffd',5,j*5,34,j*28,23,j*2);line('#fff',1,7,0,34,j*28);
    plate(-13,j*13-3,26,9,p);box(-16,j*13,15,2,hot)
   }
   wheel(1,0,16,metal,a*.2);orb(-6,-2,12,sea);box(-18,-6,19,9,dark);box(-17,-4,12,3,hot);plate(0,6,22,7,metal)
  }else{
   wheel(4,0,zone===2?31:39,p,a*.14,18);
   for(let j of [-1,1]){
    at(0,0);c.scale(1,j);
    for(let k=0;k<(zone===3?3:2);k++){
     const ax=14-k*14,ay=26+k*4,bx=ax-18,by=46+sin(a*.42+k)*9;
     line(dark,10,ax,ay,bx,by,bx-25,by-5);line(p[1],7,ax,ay,bx,by,bx-25,by-5);
     line(p[3],1,ax,ay-2,bx,by-3,bx-25,by-8);orb(bx,by,6,metal);
     poly(p[2],bx-18,by-10,bx-22,by,bx-33,by-21);box(bx-25,by-9,5,3,hot)
    }
    plate(-23,16,42,11,p);for(let j=0;j<5;j++)box(-18+j*7,19,4,5,dark);end()
   }
   orb(0,0,25,metal);wheel(-4,0,21,p,-a*.16,14);
   if(zone===2){
    for(let i=0;i<5;i++){at(-11-i*8,0);ell(0,0,8,20-i*3,dark);ell(0,0,7,19-i*3,metal[1]);box(-3,(sin(a+i)*.75)*(14-i*3)-2,7,4,white);end()}
   }else if(zone===3){
    for(let i=0;i<5;i++){at(0,0,a*.4+i*PI*2/5);orb(0,-29,5,pink);end()}
   }
   orb(zone===2?-15:-7,0,12,pink);halo(-9,0,18,hot);ell(-10,0,4,7,white)
  }
 }else if(e.kind==='pod'){
  at(0,0,a*.6);for(let i=0;i<6;i++){c.rotate(PI/3);orb(0,-7,4,sea)}end();orb(0,0,6,pink);box(-3,-2,4,3,white)
 }else if(e.kind==='turret'){
  if(e.n)c.scale(1,-1);plate(-12,3,25,8,metal);orb(0,0,9,pink);plate(-14,-5,14,7,metal);box(-15,-3,5,3,gold);
  if(e.cd<28)halo(-13,-2,10,hot)
 }else if(e.kind==='tank'){
  wheel(0,0,18,sea,a*.2);for(const j of [-1,1])plate(-19,j*10-4,26,7,metal);orb(-7,0,9,pink)
 }else{
  const p=e.kind==='bug'?purp:e.kind==='ace'?amber:pink;
  for(let d of [-1,1]){
   at(5,d*4,d*(.5+.48*sin(a*2)));
   poly(p[1],-5,0,14,-4,18,0,1,5);line(p[3],1,1,-1,14,-4,18,0);end()
  }
  orb(0,0,9,p);plate(-10,-4,12,7,metal);box(-10,-2,7,3,gold);box(-10,-2,4,1,white);
  if(e.kind==='fin')wheel(2,0,7,p,a,6)
 }
 if(e.hit>1){c.globalCompositeOperation='lighter';halo(0,0,e.r*1.6,'#ffffee')}
 end()
}
window.paintGame=(ctx,g,fx)=>{
 c=ctx;t=g.frame;zone=g.z;at(sin(t*76)*g.shake*.45,cos(t*92)*g.shake*.45);
 world(g);c.translate(-R(g.cam),0);
 for(const d of g.drops){
  if(d.x>g.cam+530)continue;
  at(d.x,d.y+sin(t*.095+d.x)*3);let f=colors[d.k]||[blue,hot][d.k-4];
  halo(0,0,19,f);plate(-9,-9,18,18,metal);box(-8,-8,16,16,f);box(-7,-7,14,14,dark);
  c.fillStyle=f;c.textAlign='center';c.font='bold 13px monospace';c.fillText('VSLH+B'[d.k],0,5);end()
 }
 for(const e of g.foes)if(e.x<g.cam+590&&e.x>g.cam-85)enemy(e);
 const p=g.p;if(!p.dead)hero(p);
 for(const s of g.shots){
  const f=s.k<0?s.k===-1?'#fa43cb':'#ff3115':colors[s.k];
  at(s.x,s.y,Math.atan2(s.vy,s.vx));
  if(s.k<0){halo(0,0,10,f);ell(0,0,s.r+1,s.r+1,dark);ell(0,0,s.r,s.r,f);ell(0,0,s.r-1,s.r-1,s.k===-1?'#ffdcfa':'#740517');box(-2,-2,2,2,white)}
  else if(s.k===3){poly('#ff427d',-12,0,-3,-2,-3,2);plate(-5,-2,10,5,metal);box(2,-2,4,4,f);halo(-5,0,6,f)}
  else{const l=[9,6,27][s.k];halo(0,0,8,f);box(-l,-2,l+2,5,f);box(1-l,-1,l,3,white)}end()
 }
 for(let q of fx){
  c.globalAlpha=min(1,q.life/9);
  if(q.r){let r=q.r*(1-q.life/24);ring(q.x,q.y,r,white,1);halo(q.x,q.y,r+3,hot)}
  else box(q.x,q.y,q.w,q.w,q.col)
 }
 c.globalAlpha=1;
 if(g.wave){let r=(52-g.wave)*12;ring(p.x,p.y,r,blue,3);ring(p.x,p.y,r*.8,'#f9fcff',1)}
 end()
}
})();

