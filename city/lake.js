// SPDX-License-Identifier: GPL-2.0-only
// Original reservoir landscape. Coordinates are in logical pixels.
(()=>{
'use strict';
const {sin,cos,PI,abs,min,max}=Math,tau=PI*2;
let base,key,ctx;
const images={};
if(typeof Image!=='undefined')for(const name of ['reservoir','reservoir-night','fisher','lake-day','lake-night','lake-rock','angler-poses']){
 const img=new Image();img.src=name+'.png?v=153hd27';images[name]=img
}
function lakePlate(g,img,n,spot,time){
 // The shoreline stays still. Below it draw separate small surface reflections.
 const horizon=n?242:spot===1?217:215;
 const edge=n?226:spot===1?189:194;
 g.save();g.imageSmoothingEnabled=false;
 if(spot===3){g.translate(960,0);g.scale(-1,1)}
 g.drawImage(img,0,0,688,edge,0,0,960,horizon);
 g.drawImage(img,0,edge,688,352-edge,0,horizon,960,480-horizon);
 for(let i=0;i<60;i++){
  const f=(i*0.618)%1,a=1+Math.sin(i*34+time*1.2);
  const sx=(i*137)%570,sy=(edge+14+f*(332-edge))|0;
  g.globalAlpha=.15+.24*a;
  g.drawImage(img,sx,sy,65,1,sx*960/688+4*a,(horizon+(sy-edge)*(480-horizon)/(352-edge))|0,91,2);
 }
 g.restore()
}
function drawPose(g,s,pose,hx,hy,tipX,tipY,elapsed){
 const sheet=!s.pixel&&images.fisher?.naturalWidth?images.fisher:images['angler-poses'],net=pose===3;
 for(let i=0;i<6;i++){
  const a=762-i*7,b=418+i*11;
  rect(a,b,960-a,11,'#352326');rect(a,b,960-a,9,i%2?'#79523c':'#986e47');
  line(a,b,960,b,'#d6ad77');oval(a+12,b+4,1.7,1.3,'#2d2322');
  for(let j=0;j<4;j++)line(a+24+j*31,b+4+sin(i*j)*2,a+43+j*31,b+4,'#5b382d',.75)
 }
 oval(866,452,86,13,'#12233270');
 g.save();g.imageSmoothingEnabled=!s.pixel;g.imageSmoothingQuality="high";
 g.translate(966,222);g.scale(-1,1);
 if(s.night)g.filter='brightness(76%) saturate(78%)';
 const half=sheet.naturalWidth/2,h=sheet.naturalHeight/2;
 g.drawImage(sheet,(pose%2)*half,Math.floor(pose/2)*h,half,h,0,0,244,244);
 g.restore();
 const ink='#162536';
 if(net){
  const f=s.phase==='landed'?min(1,elapsed*2):0;
  const nx=707+f*15,ny=404-50*f;
  line(hx,hy,nx+18,ny,ink,6);line(hx,hy-1,nx+18,ny-1,'#b9c8bd',2);
  for(let i=-4;i<=4;i++)for(const d of [-1,1])line(nx+8*i,ny,nx+d*4*i,ny+24-abs(i)*3,'#d4eee6ac',1.3);
  oval(nx,ny,33,12,'#17354840','#fbb856',3);
  if(f)oval(nx,ny,21,7,'#dec184',ink);
  return
 }
 const angle=Math.atan2(tipY-hy,tipX-hx),dx=cos(angle),dy=sin(angle);
 let prev=[hx,hy];
 for(let i=1;i<=32;i++){
  const f=i/32,a=[hx+(tipX-hx)*f,hy+(tipY-hy)*f-(s.phase==='fight'?s.tension*.48:6)*sin(f*PI)];
  line(...prev,...a,ink,5-f*3.6);line(prev[0],prev[1]-1,a[0],a[1]-1,i%6?'#8aabac':'#faad39',1.65-f);
  prev=a
 }
 line(hx,hy,hx-dx*30,hy-dy*30,ink,6);line(hx,hy,hx-dx*30,hy-dy*30,'#b28753',3);
 const rx=hx+dx*10,ry=hy+10;
 line(rx,ry,hx,hy,ink,3);oval(rx,ry,7,7,'#80999b',ink,2);oval(rx,ry,4,4,'#e3ab56');
 line(rx,ry,rx+8*cos(crank),ry+8*sin(crank),ink,2)
}
function grad(y,h,...cols){
 const g=ctx.createLinearGradient(0,y,0,y+h);
 cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c));return g
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function shape(c,b,l=1){
 if(c){ctx.fillStyle=c;ctx.fill()}
 if(b){ctx.strokeStyle=b;ctx.lineWidth=l;ctx.stroke()}
}
function line(x,y,u,v,c,l=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);shape(null,c,l)}
function poly(a,c,b,l){
 ctx.beginPath();ctx.moveTo(...a[0]);for(const p of a.slice(1))ctx.lineTo(...p);
 if(c)ctx.closePath();shape(c,b,l)
}
function oval(x,y,w,h,c,b,l=1,a=0){ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,tau);shape(c,b,l)}
function tree(x,y,h,c,d){
 line(x,y,x-1,y-h,c,h*.046);
 for(let j=0;j<8;j++){
  let a=(j%2?1:-1)*(.12+j*.021)*h,b=y-h+j*h*.095;
  line(x,b+.09*h,x+a,b,c,h*.036);
  oval(x+a*.65,b,abs(a)*.92,h*.095,c);
  oval(x+a*.78,b-h*.034,abs(a)*.7,h*.041,d)
 }
}
function reeds(x,y,h,a){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);
 ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-9,-h*.57,1,-h);
 shape(null,'#67754a',1.7);
 poly([[0,0],[-9,-h*.44],[-24,-h*.64],[-9,-h*.32]],'#688444');
 poly([[0,0],[6,-h*.35],[20,-h*.56],[4,-h*.18]],'#3c6445');
 oval(1,-h,2.3,h*.112,'#c69855',null,0,.11);ctx.restore()
}
function rock(x,y,r){
 poly([[x-r,y],[x-.72*r,y-.64*r],[x+.1*r,y-.89*r],[x+.68*r,y-.52*r],[x+r,y]],'#32484b');
 poly([[x-r,y],[x-.72*r,y-.64*r],[x+.1*r,y-.89*r],[x-.13*r,y-.49*r]],'#809081');
 poly([[x-.14*r,y-.48*r],[x+.1*r,y-.89*r],[x+.68*r,y-.52*r],[x+.22*r,y-.6*r]],'#5e7068');
 line(x-r-5,y,x+r+4,y,'#afc8b9',1.4)
}
function landscape(n,spot,scale){
 let seed=44663+spot*57;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(960,480):document.createElement('canvas');
 c.width=960*scale;c.height=480*scale;ctx=c.getContext('2d');ctx.scale(scale,scale);ctx.lineCap='round';
 const sun=[630,300,696,424][spot];
 rect(0,0,960,201,n?grad(0,198,'#101632','#27496c','#88869b'):grad(0,194,'#65bbdc','#f8ead3','#ffde9e'));
 if(n)for(let i=0;i<130;i++)oval(rand()*960,rand()*122,.3+rand(),.65,'#fff9');
 const light=ctx.createRadialGradient(sun,61,8,sun,61,110);
 light.addColorStop(0,n?'#daeaff7f':'#fffbe6ff');light.addColorStop(1,'#fff0c100');
 rect(0,0,960,196,light);oval(sun,61,n?16:25,n?16:25,n?'#ecf7ff':'#fffdec');
 for(let j=0;j<12;j++){
  let x=rand()*960,y=rand()*98;
  for(let i=0;i<8;i++)oval(x+rand()*100,y+rand()*8,15+rand()*49,1+rand()*4,n?'#daeaff0c':'#fff9f029')
 }
 for(let i=0;i<4;i++){
  const tint=(n?['#44577a','#304665','#1a3652','#0e2738']:['#97b7ba','#739eaa','#4c8388','#296667'])[i];
  let prev=0;
  for(let x=0;x<960;x+=2){
   let u=x+spot*71+i*153;
   prev=prev*.91+(rand()-.5)*3;
   let y=104+22*i+19*sin(.012*u)+11*cos(.023*u)+6*sin(.049*u)+prev;
   if(i===3)y+=39*sin(x/960*PI);
   if(y<194)rect(x,y,2.2,195-y,tint);
   if(i>=2&&y<193)tree(x,y+5,6+rand()*11,tint,n?'#8294be20':'#b4ca8c2b')
  }
 }
 for(let i=0;i<11;i++){
  const x=(spot===1?576:110)+rand()*142,y=181+rand()*10;
  rect(x,y-9,20,10,n?'#24394a':'#efe0bd');rect(x+6,y-6,5,5,n?'#ffe299':'#695b48');
  poly([[x-4,y-8],[x+2,y-15],[x+16,y-15],[x+25,y-8]],i%2?'#854c3d':'#304555')
 }
 rect(0,194,960,286,n?grad(194,286,'#557393','#203e59','#0b293b'):grad(194,286,'#8fc3c8','#3a919e','#135563'));
 for(let i=0;i<660;i++){
  const x=rand()*960,y=194+rand()*7;
  rect(x,y-1,3+rand()*25,.4+rand(),n?'#12263a65':'#27655b45')
 }
 if(spot===1){
  for(let j=0;j<3;j++)tree(717+j*28,203,55+rand()*42,'#183d34','#466e4e');
  for(let j=0;j<11;j++)rock(628+j*22,211+rand()*6,15+rand()*22)
 }else if(spot===2){
  for(let i=0;i<7;i++){
   let x=27+i*53;
   rect(x,179,7,47,'#513b34');line(x,181,x+50,184,'#453834',2)
  }
  rect(0,197,352,9,'#463931');rect(0,195,352,3,'#b08a67');
  for(let x of [69,142])rect(x,145,6,50,'#873c28');
  rect(58,146,103,5,'#46816e');
  poly([[39,147],[68,137],[106,114],[145,137],[177,147],[157,144],[109,149],[62,144]],'#213446');
  line(106,114,106,108,'#273849',3)
 }else if(spot===0){
  for(let i=0;i<104;i++)reeds(rand()*192,204+rand()*17,12+rand()*39,rand()-.45)
 }
 const edge=spot===1?218:spot===2?226:spot===0?221:195;
 const mirror=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(c.width,edge*scale):document.createElement('canvas');
 mirror.width=c.width;mirror.height=edge*scale;mirror.getContext('2d').drawImage(c,0,0);
 for(let y=edge;y<430;y++){
  const dy=y-edge;
  ctx.globalAlpha=.43*min(1,dy/22)*(1-dy/242);
  ctx.drawImage(mirror,0,max(0,edge-1-dy*.82)*scale,c.width,scale,rand()*8-4,y,960,1)
 }
 ctx.globalAlpha=1;
 for(let i=0;i<2300;i++){
  let x=rand()*960,y=195+rand()*285;
  rect(x,y,rand()*21+.6,.3+rand(),i%3?'#dffbff21':'#072e481f')
 }
 for(let j=0;j<154;j++){
  const y=202+rand()*278;
  rect(sun+(rand()-.5)*(y-120)*.45,y,rand()*25,.45+rand(),n?'#ecf7ff60':'#ffeec774')
 }
 for(let j=0;j<15;j++){
  rock(j*10,451+rand()*30,19+rand()*35);rock(947-j*9,456+rand()*28,24+rand()*29)
 }
 if(spot===2){
  for(let i=0;i<6;i++){
   const y=419+11*i;rect(166-17*i,y,623+34*i,12,'#392f29');rect(166-17*i,y,623+34*i,10,'#966642');
   for(let j=0;j<17;j++)rect(173+rand()*552,y+rand()*9,rand()*50,1,'#ce995655')
  }
 }
 if(n)rect(0,194,960,286,'#0a18323f');
 return c
}
const markings={
 '붕어':[51,'#866537','#d8bb6f','#9e6b38'],
 '잉어':[43,'#724520','#eda548','#bb4824'],
 '향어':[50,'#35352a','#aa8253','#774b2f'],
 '메기':[28,'#1f2f31','#736f5f','#414347'],
 '동자개':[35,'#524834','#cd9a4d','#995525'],
 '피라미':[26,'#20546a','#97d3d3','#e76144'],
 '누치':[32,'#475e55','#b4c4b0','#a96842'],
 '가물치':[29,'#263622','#837c40','#394131']
};
function catchArt(name,t){
 ctx.save();ctx.translate(480,221);ctx.rotate(-.11);
 const [h,dark,side,fin]=markings[name]||markings['붕어'];
 const cat=/메기|동자개/.test(name),snake=name==='가물치';
 oval(0,9,152,h+17,'#00162259');
 const end=cat?-5:snake?84:47,depth=cat?19:snake?5:10;
 poly([[-20,0],[-44,-h-16],[end,-h+depth],[end+13,0]],fin,dark,2);
 for(let i=0;i<10;i++)line(-30+i*(end+39)/10,-h*.62,-42+i*(end+41)/10,2-h-16+(depth+16)*i/10,'#ffe1948a',1.2);
 ctx.save();ctx.translate(71,0);ctx.rotate(.06*sin(3*t));ctx.translate(-71,0);
 if(cat||snake)oval(103,0,29,24,fin,dark,2);
 else poly([[55,0],[134,-42],[121,0],[134,42]],fin,dark,2);
 for(let j=-4;j<=4;j++)line(82,0,cat||snake?125-abs(j)*3:118+abs(j)*4,j*(cat||snake?5:9),'#fff5c583',1.5);
 ctx.restore();
 oval(-16,0,111,h,grad(-h,h*2,dark,side,'#fff4d7'),dark,2);
 if(snake||cat){
  for(let i=0;i<9;i++)for(let j=0;j<2;j++)oval(-57+i*15,j*14-10+sin(i)*3,4+i%3,2+i%2,'#151d177a',null,0,sin(i))
 }else if(name==='피라미'){
  for(let i=0;i<9;i++)oval(-47+i*14,-3,3,13,i%2?'#cb555985':'#225d725f',null,0,.3)
 }
 for(let i=0;i<11;i++)for(let j=-3;j<4;j++){
  if(cat||name==='향어'&&j!==-2)continue;
  let x=-56+i*13+(j%2)*5,y=j*h*.22;
  if(((x+16)/104)**2+(y/h)**2<.83){
   ctx.beginPath();ctx.arc(x,y,7,-1,1);shape(null,'#fffad46b',1.4)
  }
 }
 oval(-98,-h*.27,10,10,'#ffe594',dark,2);oval(-99,-h*.27,6,6,'#142324');oval(-101,-h*.27-2,2,2,'white');
 line(-125,5,-109,8,dark,2);
 ctx.beginPath();ctx.moveTo(-68,-h*.69);ctx.quadraticCurveTo(-49,0,-76,h*.77);shape(null,dark,2);
 poly([[-55,8],[-19,22],[-14,h+6],[-42,h*.7]],fin,dark,2);
 if(cat||name==='잉어'||name==='향어')for(let k of [1,2]){
  ctx.beginPath();ctx.moveTo(-120,7);ctx.quadraticCurveTo(cat?-154:-137,30,cat?-98:-117,(cat?26:12)+k*8);shape(null,dark,2)
 }
 ctx.restore()
}
let lastPhase,started,crank=0,previousTime=0;
function fisherman(s,hx,hy,tipX,tipY,lean,elapsed){
 const t=s.time,ink='#162536',sun='#efbc80',cloth='#385265',skin='#ba784e';
 const x=881+lean,y=309+sin(t*2)*1.2;
 const landed=s.phase==='landed',scoop=landed?min(1,elapsed*1.6):0;
 const net=landed||s.phase==='fight'&&s.remaining<=15;
 const limb=(a,b,w,c,d)=>{
  line(...a,...b,ink,w+2);line(...a,...b,c,w);line(a[0],a[1]-w*.27,b[0],b[1]-w*.27,d,w*.27)
 };
 function arm(sx,sy,a,b){
  const dx=a-sx,dy=b-sy,len=Math.hypot(dx,dy)||1;
  const bend=Math.sqrt(max(0,40*40-len*len*.25));
  const elbow=[sx+dx*.5+dy*bend/len,sy+dy*.5-dx*bend/len];
  limb([sx,sy],elbow,21,cloth,'#567383');
  limb(elbow,[a,b],16,'#426477','#73919b');
  line(a-dx*.12,b-dy*.12,a-dx*.17,b-dy*.17,ink,16)
 }
 function hand(a,b){
  oval(a,b,8,7,skin,ink,1.1);for(let j=-1;j<=1;j++)line(a+j*3-2,b-4,a+j*3+1,b+1,sun,2.3);
  line(a+4,b-4,a-2,b-6,'#e1a168',3.8)
 }
 // A short timber landing keeps the chair feet above the shoreline.
 for(let i=0;i<6;i++){
  const a=796-i*8,b=418+i*11;
  rect(a,b,960-a,11,'#4d3528');rect(a,b,960-a,9,i%2?'#926848':'#a9794e');
  line(a,b,960,b,'#d6ad77');oval(a+12,b+4,1.7,1.3,ink);
  for(let j=0;j<4;j++)line(a+24+j*31,b+4+sin(i*j)*2,a+43+j*31,b+4,'#785038',.75)
 }
 oval(879,452,78,13,'#12233266');
 for(const a of [867,889]){
  limb([a,389],[a+42,450],4,'#85969a','#d6e3db');
  limb([a+44,389],[a-5,451],4,'#85969a','#d6e3db')
 }
 for(const k of [0,1]){
  const ax=815+24*k,ay=382+11*k;
  limb([884+12*k,385], [ax,ay],28,'#273947','#405362');
  limb([ax,ay],[ax-4,ay+47],22,'#263746','#455769');
  poly([[ax-16,ay+36],[ax+7,ay+36],[ax+9,ay+57],[ax-32,ay+57],[ax-33,ay+49],[ax-17,ay+45]],'#533f32',ink,2);
  line(ax-32,ay+56,ax+8,ay+56,'#152533',5);
  for(let i=0;i<3;i++)line(ax-16-i*2,ay+40+i*3,ax-8-i*2,ay+41+i*3,'#c6a575',1.6)
 }
 limb([858,394],[931,394],8,'#763e2c','#e19b58');
 arm(x-23,y+8,hx,hy);
 // Vest, padded shoulder panels, reflective tape, zippered storage.
 poly([[x-28,y+3],[x-12,y-10],[x+12,y-9],[x+33,y+4],[x+39,y+43],[915,384],[851,380],[x-31,y+35]],'#bd592c',ink,2);
 poly([[x-14,y-5],[x+18,y-3],[x+25,y+24],[908,370],[871,370]],'#d87b36','#804121',1.5);
 line(x-11,y+4,x+18,y+10,'#ffe1a1',4);
 line(x-9,y+13,873,371,'#723725',2);
 rect(x-1,y+23,26,22,'#854228');rect(x,y+24,25,18,'#eebb6a');
 rect(x-1,y+24,27,7,'#af5326');oval(x+12,y+28,1.6,1.6,'#e8d59b');
 line(861,372,915,377,ink,6);rect(895,372,10,7,'#b5b6a1');
 // Neck and left-facing profile under a broad, stitched sun hat.
 const cx=x-8,cy=y-32;
 limb([cx,cy+9],[x,y-7],18,skin,sun);
 oval(cx,cy,20,25,'#dd995e',ink,1.6);
 poly([[cx-18,cy-6],[cx-25,cy+6],[cx-16,cy+8]],'#df9f69');
 oval(cx+5,cy-3,17,22,'#302d2e');oval(cx-6,cy+5,5,7,skin);
 line(cx-22,cy-3,cx-8,cy-1,ink,3);oval(cx-19,cy,4,4,ink);
 oval(cx-3,cy-12,37,8,'#75633f',ink,2,.09);
 poly([[cx-25,cy-13],[cx-17,cy-30],[cx+9,cy-31],[cx+21,cy-27],[cx+25,cy-9]],'#d4b36f',ink,1.4);
 line(cx-22,cy-17,cx+23,cy-14,'#54624c',5);line(cx-15,cy-28,cx+9,cy-29,'#ffe6a2',2);
 // Flexible blank, cork grip and reel seat share the hand pivot.
 const angle=Math.atan2(tipY-hy,tipX-hx),dx=cos(angle),dy=sin(angle);
 let prev=[hx,hy];
 for(let i=1;i<=30;i++){
  const f=i/30,a=[hx+(tipX-hx)*f,hy+(tipY-hy)*f-(s.phase==='fight'?s.tension*.56:7)*sin(f*PI)];
  line(...prev,...a,ink,6-f*4.6);line(prev[0],prev[1]-1,a[0],a[1]-1,i%6?'#69989d':'#faad39',2-f);
  prev=a
 }
 limb([hx+dx*12,hy+dy*12],[hx-dx*48,hy-dy*48],7,'#ae7443','#ebc78b');
 hand(hx,hy);
 const rx=hx-dx*14,ry=hy-dy*14+12;
 line(rx,ry,rx,ry-13,ink,5);oval(rx,ry,11,10,'#879ba0',ink,2);oval(rx,ry,7,7,'#d69638',ink,1.6);
 let ax=rx+12*cos(crank),ay=ry+12*sin(crank);
 line(rx,ry,ax,ay,ink,3);
 if(net){
  ax=817+12*scoop;ay=359-24*scoop;
  const nx=731+23*scoop,ny=412-83*scoop;
  line(ax+19,ay-10,nx+27,ny,'#142939',6);line(ax+19,ay-11,nx+27,ny-1,'#bbcacc',2);
  for(let i=-4;i<=4;i++){
   line(nx+8*i,ny,nx+4*i,ny+24-abs(i)*3,'#d4eee6ac',1.25);
   line(nx+8*i,ny,nx-4*i,ny+24-abs(i)*3,'#d4eee6ac',1.25)
  }
  oval(nx,ny,33,12,'#17354844','#fbb856',3)
  if(landed){
   const col=markings[s.fish]||markings['붕어'];
   poly([[nx+11,ny],[nx+26,ny-6],[nx+26,ny+7]],col[3],ink);
   oval(nx-3,ny,19,7,col[2],col[1],1.6,.08*sin(elapsed*13)*Math.exp(-elapsed*2));
   oval(nx-15,ny-1.5,1.8,1.8,ink)
  }
 }
 arm(x+22,y+10,ax,ay);hand(ax,ay);
 limb([932,388],[940,343],5,'#829393','#eee6d2');
 poly([[895,347],[941,342],[935,383],[896,387]],'#243f40',ink,1.5);
 line(898,350,938,346,'#83a797',3);
}
globalThis.drawLake=(g,s)=>{
 const scale=min(8,max(1,Math.ceil(g.getTransform?.().a||1)));
 const {time:t,night:n,spot,phase:p}=s,k=spot*2+Number(n)+10*scale;
 const photo=images[n?'reservoir-night':'reservoir'],real=!s.pixel&&photo?.naturalWidth>0;
 const plate=images[n?'lake-night':spot===1?'lake-rock':'lake-day'];
 if(!plate?.naturalWidth&&(!base||key!==k)){if(base)base.width=1;base=landscape(n,spot,scale);key=k}
 ctx=g;g.save();g.lineCap='round';if(real){if(globalThis.paintReservoir)globalThis.paintReservoir(g,photo,s);else g.drawImage(photo,0,0,960,480)}else if(plate?.naturalWidth)lakePlate(g,plate,n,spot,t);else g.drawImage(base,0,0,960,480);
 if(!real)for(let i=0;i<98;i++){
  const x=(i*227)%960+7*sin(t+i),y=210+i*71%270;
  rect(x,y,12+10*sin(.9*t+i),.85,'#c5f9ff44')
 }
 if(!real)for(let i=0;i<32;i++)reeds(i%2?961-i*4:i*4,480,44+i*37%82,(i%2?-.28:.28)+.19*sin(i*7)+.045*sin(t*1.5+i*.3));
 const fight=p==='fight',cast=p==='cast',u=cast?s.progress:1,load=s.tension/100;
 let x=s.x,y=s.y;
 if(cast){x=549+(x-549)*u;y=218+(y-218)*u-145*sin(PI*u)}
 if(fight){
  const pull=min(1,max(0,(100-(s.remaining??100))/85));
  x+=(731-x)*pull+sin(t*7)*8;y+=(407-y)*pull+cos(t*9)*3
 }
 if(lastPhase!==p){lastPhase=p;started=t}
 const elapsed=t-started;
 if(s.reeling&&fight)crank+=min(.08,max(0,t-previousTime))*11;
 previousTime=t;
 const strike=fight?Math.exp(-elapsed*4.5):0,wind=cast?sin(PI*u):0;
 const lean=cast?-15*wind:fight?11*load:p==='landed'?-11:sin(t*1.6)*1.5;
 let hx=824+lean+wind*19+strike*12,hy=334-28*wind-30*strike-(fight?16*load:0)+sin(2*t);
 const pose=p==='landed'||fight&&s.remaining<=15?3:cast&&u<.58?1:fight||p==='bite'?2:0;
 const painted=(!s.pixel&&images.fisher?.naturalWidth)||images['angler-poses']?.naturalWidth===512;
 if(painted){const [gx,gy]=(real?[[185,128],[202,40],[156,75],[218,172]]:[[189,124],[202,42],[153,73],[227,165]])[pose];hx=966-gx*244/256;hy=222+gy*244/256}
 const bx=638+(s.x-480)*.31,by=216+sin(t*1.8)*2;
 const tipX=bx+(cast?175*wind:fight?sin(23*t)*3+strike*55:0);
 const tipY=by+(cast?-119*wind:fight?38*load-100*strike:p==='bite'?13:0);
 if(real&&p==='wait'&&elapsed<1.8){
  for(let j=0;j<4;j++){
   const z=elapsed-j*.13;
   if(z<0||z>1.38)continue;
   const r=Math.sqrt(z)*61;g.globalAlpha=.7*(1-z/1.38);
   oval(x,y+1,r,r*.27,null,'#092e39',1.55);oval(x,y,r,r*.27,null,'#dafff6',1)
  }
  for(let j=0;j<14;j++){
   const f=elapsed/(.24+.05*(j%6));if(f>=1)continue;
   g.globalAlpha=1-f;oval(x+39*sin(j*5.3)*f,y-80*f*(1-f),.8,1.6,'#e5ffff')
  }
  g.globalAlpha=1
 }
 if(real){
  for(let j=0;j<3;j++){
   const age=(t+j*4.7)%13;if(age>2.4)continue;
   const seq=Math.floor((t+j*4.7)/13),px=123+((seq*101+j*232)%522),py=258+((seq*89+j*39)%128);
   for(let i=0;i<3;i++){
    const w=age-i*.29;if(w<0||w>1.8)continue;
    g.globalAlpha=.36*Math.sin(w/1.8*PI);oval(px,py,3+w*17,1+w*4,null,'#d5eee6',.78)
   }
  }
  g.globalAlpha=1
 }
 if(!cast&&p!=='landed'){
  for(let i=0;i<3;i++){
   const f=(i/3+t*(fight?1.6:p==='nibble'?.99:.48))%1;
   g.globalAlpha=1-f;oval(x,y,4+f*(fight?74:28),2+f*(fight?19:8),null,'#e7fffdd1',1.2)
  }
  g.globalAlpha=1;
  if(fight)for(let j=0;j<13;j++){
   const f=(t*2+j*.27)%1;oval(x+(j-6)*8*f,y-60*f*(1-f)*(j%4),2,2,'#efffffc9')
  }
 }
 const dy=(s.dip||0)+sin(t*3)*1.2;
 if(p!=='landed'){
  g.beginPath();g.moveTo(tipX,tipY);g.quadraticCurveTo((tipX+x)/2,(tipY+y)/2+(fight?1:29),x,y+dy-11);
  shape(null,'#16384c77',2.3);shape(null,'#f4ffffda',1);
  g.save();g.translate(x,y+dy);g.rotate(.08*sin(2*t));
  oval(0,-4,5,10,'#fff8cf','#1d3643',1.5);rect(-4,-11,8,7,'#f03b25');rect(-1,-20,2,10,'#231f18');rect(-2,-22,4,6,'#f9ff69');g.restore()
 }
 if(painted)drawPose(g,s,pose,hx,hy,tipX,tipY,elapsed);else fisherman(s,hx,hy,tipX,tipY,lean,elapsed);
 if(p==='landed')catchArt(s.fish,t);
 g.restore()
};
})();
