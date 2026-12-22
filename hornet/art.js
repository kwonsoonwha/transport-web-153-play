'use strict';
(()=>{
const {sin,cos,PI,round:R,abs,max,min}=Math;
let c,t,zone;
const vistas=['habitats','habitats2'].map(k=>{const i=new Image();i.src=k+'.webp?v=2';return i});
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
 ell(x,y,r+1,r+1,dark);
 if(r>=4){
  const g=c.createRadialGradient(x-r*.37,y-r*.56,.2,x,y,r);
  for(const [a,n] of [[0,3],[.23,2],[.49,2],[.57,1],[.82,0],[.94,1],[1,0]])g.addColorStop(a,p[n]);
  ell(x,y,r,r,g);ell(x-r*.37,y-r*.55,r*.19,r*.1,white);
  c.beginPath();c.arc(x,y,r-.45,3.55,5.77);c.lineWidth=.55;c.strokeStyle=p[3];c.stroke();return
 }
 ell(x,y,r,r,p[0]);ell(x,y-r*.18,r*.92,r*.81,p[1]);ell(x-r*.17,y-r*.35,r*.68,r*.57,p[2]);ell(x-r*.37,y-r*.52,r*.25,r*.19,p[3])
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
  const save=c,el=document.createElement('canvas');const scale=w===768?1:2;el.width=w*scale;el.height=h*scale;c=el.getContext('2d');c.scale(scale,scale);fn();c=save;return el
 }
 bg=make(768,288,()=>{
  box(0,0,768,288,sky)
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
 const atlas=vistas[g.region>>2];
 if(atlas.naturalWidth){
  const w=atlas.naturalWidth/2,h=Math.floor(atlas.naturalHeight/2);
  let u=(g.region%2)*w+3,v=(g.region%4>1?h:0)+3;
  const pan=g.maxCam?cam/g.maxCam:.48+.2*sin(t*.004),extra=170+g.act*22;
  c.drawImage(atlas,u,v,w-6,h-6,-extra*pan,-extra*.28+sin(t*.006)*4,512+extra,288+extra*.56);
  box(0,0,512,288,['#06071835','#03051e44','#0b04183b','#12030d45','#06051548','#1107114a','#050d123b','#10031942'][g.region]);
 }else c.drawImage(bg,0,0);
 c.save();c.globalAlpha=.38;
 if(zone===0&&g.region===0)for(let x=96-R(cam*.26)%384;x<610;x+=384){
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
 c.restore();for(let i=0;i<39*prefs.particles/100;i++){
  const x=(i*137+t*.36+6200-cam*.48)%544-16,y=(i*i*37+sin(i+t*.026)*11+317)%210+40;
  box(x,y,i%4===0?2:1,1,lit+'aa')
 }
 c.drawImage(front,2*cam,0,1024,576,0,0,512,288);
 for(const w of g.islands){
  const x=w.x-cam;if(x>520||x+w.w<0)continue;
  plate(x,w.y,w.w,w.h,p);plate(x+5,w.y+4,w.w-10,w.h-8,metal);
  for(let j=10;j<w.w-16;j+=17){box(x+j,w.y+10,12,15,dark);line(lit,2,x+j+1,w.y+23,x+j+10,w.y+12)}
  for(let j of [14,w.w-14])wheel(x+j,w.y+18,11,p,t*.02,9)
 }
 for(const o of g.traps){
  const x=o.x-cam;if(x< -25||x>537)continue;
  const a=g.ceil(o.x),b=g.floor(o.x);
  if(o.kind===1){line('#9ee0fa66',1,x,a,x,b);wheel(x,o.y,14,pink,t*.087,11);orb(x,o.y,6,amber);halo(x,o.y,12,hot)}
  else{
   const y=o.kind===2?145:a;
   plate(x-12,b-7,24,9,metal);if(!o.kind)plate(x-12,a-3,24,9,metal);
   if(o.warn||o.live)line(o.live?hot:'#ffbd6abc',o.live?6:1,x,y,x,b);
   if(o.warn)halo(x,b-10,14+sin(t*.4)*4,gold);
   if(o.live){line('#fff9d7',2,x,y,x,b);for(let j=0;j<5;j++)halo(x,(b-y)*j/5+y,12,hot)}
  }
 }
 if(!g.boss&&cam>g.maxCam-450){
  const x=g.width-cam-38;
  for(let j=0;j<3;j++)line('#72ffe0',2,x-32+j*12,132,x-20+j*12,144,x-32+j*12,156);
  box(x,66,2,164,'#65ffe794');halo(x,144,28,blue)
 }
}
function hero(p,lev){
 at(p.x,p.y);c.scale(p.dir,1);
 c.scale(1.12,1.12);const fly=!p.ground,run=sin(p.x*.24)*min(1,abs(p.vx)),k=p.gun;
 if(p.shield){ring(0,0,19+sin(t*.1),blue+'75');if(p.shield>1)ring(0,0,21,'#ffdf85aa')}
 if(p.inv&&t%6<2)c.globalAlpha=.55;
 for(let i of [-1,1]){
  at(-6,-3,i*.48+sin(t*.8)*.24);
  poly('#7ffdedc4',0,0,-11,-4,-20,-3,-17,1,-7,3);line('#aefffe',.65,-18,-2,-4,1);line('#236885',.52,-14,-3,-9,2,-5,-2);end()
 }
 plate(-10,-4,6,12,metal);orb(1,2,7,amber);box(-5,2,12,2,dark);
 for(let i of [1,-1]){
  at(i*4+(fly?-2:run*i*3),7+(fly?i*1:max(0,i*run)*-3),fly?.35:0);
  plate(-3,-2,6,6,metal);plate(-4,1,9,5,amber);
  line('#ffd062',.6,-3,2,3,2);box(-2,4,5,1,dark);
  if(fly){poly(blue,-3,6,3,6,0,11+sin(t)*3);box(-1,6,2,3,white);halo(0,9,7,blue)}
  end()
 }
 line(dark,2,-5,-10,-9,-16,-12,-16);line(gold,1,-6,-10,-9,-16,-12,-16);
 line(dark,2,3,-10,7,-17,10,-17);line(gold,1,3,-10,7,-17,10,-17);
 orb(0,-7,9,amber);box(-3,-15,3,4,dark);box(-7,-8,16,6,dark);box(7,-7,3,4,dark);
 poly(blue,-4,-7,2,-6,2,-4,-2,-4);box(5,-7,3,3,blue);box(-2,-6,3,1,white);
 line('#ffe4a1',.65,-8,-10,-4,-13,3,-13,7,-10);
 line('#8d3816',.7,2,-14,4,-10,8,-9);line('#95fcff',.62,-4,-7,1,-6);
 orb(-7,-5,3,metal);box(-8,-6,2,2,gold);
 const recoil=p.flash>2?2:0;at(-recoil,0);plate(3,-2,14,7,metal);plate(13,-3,5,9,metal);box(6,0,7,2,colors[k]);
 if(k===1){for(let j of [-3,4]){plate(10,j,9,3,metal);box(17,j,2,2,colors[k])}}
 if(k===2){line(blue,1,4,-3,13,-4,20,-3);line(blue,1,4,5,13,6,20,5);halo(17,1,4,blue)}
 if(k===3){for(let j=0;j<3;j++){plate(5+j*3,-5,3,5,pink);box(6+j*3,-5,1,2,white)}}
 for(let j=0;j<4;j++)box(6+j*1.7,-1,.7,1,dark);
 line('#ffe688',.66,14,-2,14,5);orb(0,2,5,amber);box(-3,1,7,2,dark);if(p.flash>1&&prefs.flash){c.globalAlpha*=prefs.flash/100;halo(19,1,12,colors[k]);poly(white,17,-2,26,1,17,4)}end();end()
}
function enemy(e){
 at(e.x,e.y);c.scale(-e.dir,1);
 const a=e.t*.12;
 if(e.kind==='boss'){
  const p=[amber,sea,purp,metal,sea,amber,pink,purp][e.region];
  if(!e.duel&&e.region===7){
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
  if(e.duel){
   for(let j of [-1,1]){
    poly('#7afffd',5,j*5,34,j*28,23,j*2);line('#fff',1,7,0,34,j*28);
    plate(-13,j*13-3,26,9,p);box(-16,j*13,15,2,hot)
   }
   for(let i=0;i<e.region%4+1;i++)box(-8+i*5,14,3,2,p[3]);
   wheel(1,0,16,p,a*.2);orb(-6,-2,12,p);box(-18,-6,19,9,dark);box(-17,-4,12,3,hot);plate(0,6,22,7,metal)
  }else if([1,2,4,6].includes(e.region)){
   const blades=[0,6,4,0,8,0,5][e.region];
   for(let j=0;j<blades;j++){
    at(0,0,j*2*PI/blades+a*.13);
    const len=52+sin(a*.35+j*2)*8;
    line(dark,10,0,0,8,-30,0,-len);
    line(p[1],7,0,0,8,-30,0,-len);
    line(p[3],1,0,0,6,-30,-2,-len);
    orb(8,-30,6,metal);orb(0,-len,7,p);
    if(e.region===1||e.region===4){
     poly(p[2],-4,-len,0,-len-21,7,-len);
     line(p[3],1,-3,-len,0,-len-20)
    }else{
     plate(-12,-len-5,23,10,p);box(-7,-len-2,14,4,hot)
    }
    end()
   }
   wheel(0,0,34,p,-a*.14,16);wheel(0,0,25,metal,a*.26,12);
   orb(-3,0,16,pink);ell(-6,0,6,12,dark);ell(-7,0,3,8,white);halo(-7,0,18,hot)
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
 if(e.hit>1){c.globalAlpha*=prefs.flash/100;c.globalCompositeOperation='lighter';halo(0,0,e.r*1.6,'#ffffee')}
 end()
}
window.paintGame=(ctx,g,fx)=>{
 c=ctx;t=g.frame;zone=[0,1,3,2,1,2,0,3][g.region];
 const motion=g.shake*prefs.shake*.0045;
 at(sin(t*76)*motion,cos(t*92)*motion);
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
  c.globalAlpha=min(1,q.life/9)*(q.r?prefs.flash/100:1);
  if(q.r){let r=q.r*(1-q.life/24);ring(q.x,q.y,r,white,1);halo(q.x,q.y,r+3,hot)}
  else box(q.x,q.y,q.w,q.w,q.col)
 }
 c.globalAlpha=1;
 if(g.wave){c.globalAlpha=prefs.flash/100;let r=(52-g.wave)*12;ring(p.x,p.y,r,blue,3);ring(p.x,p.y,r*.8,'#f9fcff',1)}
 end()
}
})();

