// SPDX-License-Identifier: GPL-2.0-only
// Original reservoir landscape. Coordinates are in logical pixels.
(()=>{
'use strict';
const {sin,cos,PI,abs,min,max}=Math,tau=PI*2;
let base,key,ctx;
const images={};
if(typeof Image!=='undefined')for(const name of ['angler-pole','angler-rest','angler-cast','angler-net','catch','tackle','reservoir','reservoir-night','fisher','lake-day','lake-night','lake-rock','angler-poses']){
 const img=new Image();img.src=name+'.png?v=153hd37';images[name]=img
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
  if(f)hooked(s,nx+19,ny,s.phase==='landed');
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
 if(s.method===1)return;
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
// A segmented body follows the hooked mouth. Propulsion travels down the
// spine. Deep fish lose contrast and only disturb the surface faintly.
function hooked(s,x,y,net=false){
 const [h,dark,side,fin]=markings[s.fish]||markings['붕어'];
 const z=net?0:s.level,phase=s.tailPhase||0;
 const len=(net?24:21)+s.length*(net?.36:.68),w=len*h/400;
 const strength=.42+.8*s.pull,flat=/가물치|메기|동자개/.test(s.fish);
 ctx.save();ctx.translate(x,y+z*3);ctx.scale(-1,1);
 ctx.rotate(net?0:.24*sin(phase*.27)+.13);
 ctx.globalAlpha=net?1:(s.night?.52:.85)*Math.exp(-z*1.86);
 const centre=u=>len*strength*u*u*.16*sin(phase-5.7*u);
 const point=(u,v=0)=>[u*len,centre(u)+v*w];
 const flank=[];
 for(let j=0;j<=22;j++){
  const u=.8*j/22,r=(.16+.84*Math.pow(max(0,sin(PI*u/.8)),.7))*(1-.5*u);
  flank.push(point(u,-r));flank.unshift(point(u,r))
 }
 poly([point(.71),point(1,-1.06),point(flat?1.02:.92),point(1,1.06)],fin,dark,.65);
 poly([point(.26),point(.4,1.6+.2*sin(phase)),point(.49)],fin,dark,.65);
 poly(flank,grad(-w,w*2,dark,side,dark),dark,.75);
 for(let i=1;i<15;i++)line(...point(i*.048,-.24),...point((i+1)*.048,-.24),'#fff4bb66',.8);
 oval(.095*len,-.09*w,max(1,w*.16),max(.7,w*.12),'#131f21','#d8b673',.5);
 ctx.restore()
}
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
 if(!s.method){line(rx,ry,rx,ry-13,ink,5);oval(rx,ry,11,10,'#879ba0',ink,2);oval(rx,ry,7,7,'#d69638',ink,1.6)}
 let ax=rx+12*cos(crank),ay=ry+12*sin(crank);
 if(!s.method)line(rx,ry,ax,ay,ink,3);else{ax=846;ay=370}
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
// Shaft centre and tangent in source pixels, fitted to the alpha-weighted
// centre of 16 cross sections 6..21 px behind each photographed endpoint.
// The grip, hand and (on spinning rods) reel seat belong to the same frame.
const polePins=[[298.6,117.8,18.7],[611.6,117.9,19],[926.8,110.2,21.1],[1239.7,111.1,20.6],
 [297.7,421.1,21.5],[610.8,421.2,20.9],[922.2,420.5,20.1],[1244.4,421.2,20],
 [304.2,728,23.1],[604.3,702.2,29.2],[906.3,667.3,39.9],[1188.5,630.5,50.3],
 [234.9,944,48.5],[519.3,944.4,52.3],[883.1,986.3,36.5],[1218.2,1040.8,25.3]];
const restPins=[[293.4,129.1,20.9],[607,127.9,21.2],[919.4,127.1,20.1],[1232.4,122.1,21],
 [291.4,433.2,20.4],[605.3,431.9,20.7],[915,432,20],[1229.5,430.4,17.6],
 [292.3,743.9,18.7],[608.5,741.4,20],[925.3,740,21.5],[1240.4,740.1,21.3],
 [304.1,1053.4,20.8],[614.1,1053.2,20.8],[927.1,1057.3,20.9],[1234.4,1062.2,21.1]];
const castPins=[[263.5,163.5,5.4],[576.8,111.4,20],[883.8,71.9,36],[1195.9,47.8,43.7],
 [223.3,338,65.6],[481.2,316.5,86.5],[883.9,329.9,43.5],[1235.8,377.7,12.6],
 [262.5,777.8,5.7],[585.7,702,21.2],[882.8,669.2,26.5],[1196.1,643,27.5],
 [241.3,947.2,30.6],[505.2,941.5,50.9],[872.3,972.2,30.6],[1205.6,1024.7,18]];
const netPins=[[337,225],[764,277],[1215,328],[365,720],[783,750],[1207,760],[355,1100],[746,1025],[1170,976]];
const clamp01=v=>min(1,max(0,v));
const ping=(v,n)=>{let u=Math.floor(v)%(n*2);return u<=n?u:n*2-u};
function motion(s,elapsed){
 const t=s.time,p=s.phase,cast=p==='cast',fight=p==='fight',pole=s.method===1;
 const net=p==='landed'||fight&&s.remaining<=15;
 let k='angler-rest',pins=restPins,i=ping(t*4,15);
 if(net){
  k='angler-net';pins=netPins;
  i=p==='landed'?min(8,Math.floor((t-netStart)*7)):min(5,Math.floor((t-netStart)*8))
 }else if(pole){
  k='angler-pole';pins=polePins;
  i=cast?[8,9,10,11,10,9,8,6][min(7,Math.floor(s.progress*8))]:fight?[8,9,10,14,13,12][Math.round(clamp01(s.lift||0)*5)]:ping(t*3,7)
 }else if(cast||fight){
  k='angler-cast';pins=castPins;
  i=cast?min(7,Math.floor(s.progress*9)):elapsed<.56?8+Math.floor(elapsed*7.1):
   [15,14,12,13,12,14][Math.floor((s.tailPhase||0)*.64)%6]
 }
 const img=images[k];if(!img?.naturalWidth||!images.tackle?.naturalWidth)return null;
 const [px,py,deg]=pins[i],row=Math.floor(i/(net?3:4)),col=i%(net?3:4);
 const left=net?[0,415,828][col]:[0,313,627,940][col];
 const top=net?[0,426,812][row]:[0,313,627,940][row];
 const right=net?[415,828,1254][col]:[313,627,940,1254][col];
 const bottom=net?[426,812,1254][row]:[313,627,940,1254][row];
 const chairX=net?[20,424,837,19,417,827,15,420,834][i]:left+(k==='angler-rest'?43:k==='angler-pole'?22:36);
 const baseY=k==='angler-pole'?[311,624,937,1253][row]:net?[413,413,413,790,790,790,1236,1236,1236][i]:[306,620,933,1246][row];
 const q=net?[.55,.60,.58][row]:.745;
 const X=u=>936-(u-chairX)*q,Y=v=>454+(v-baseY)*q;
 const ax=X(px),ay=Y(py);
 const angle=(deg||0)*PI/180;
 const length=pole?[141,191,241][s.poleLength??1]:156,load=fight?s.tension/100:0;
 const bend=load*(pole?1.2:.98)+(cast?.19:.065)+.014*sin(3*t);
 // Seat the extension inside the existing shaft, beyond the cork and fingers.
 const overlap=16*q;
 const points=[[ax+cos(angle)*overlap,ay+sin(angle)*overlap],[ax,ay]];
 for(let j=1;j<=36;j++){
  const a=angle-bend*(j/36)**1.7;
  const [u,v]=points[points.length-1];
  points.push([u-length*cos(a)/36,v-length*sin(a)/36])
 }
 // A bite loads the free end of the blank. The rigid grip and first
 // joint are unchanged. Keep the lens centred on the unloaded tip.
 const neutral=points.at(-1).slice();
 if(!pole&&!net&&!cast){
  const force=s.tip||0;
  for(let j=2;j<points.length;j++){
   const f=(j-1)/36;
   points[j][1]+=force*f*f*(1.5-.5*f)
  }
 }
 return {img,i,net,left,top,w:right-left,h:bottom-top,x:X(left),y:Y(top),q,points,ax,ay,neutral,tip:points.at(-1)}
}
function drawBlank(points,pole,night){
 // Continuous tapered silhouette. Each section shares its exact two edge
 // vertices with the next, even during large bends under load.
 const edges=[],glint=[],underside=[];
 for(let j=0;j<points.length;j++){
  const [x,y]=points[j],[ax,ay]=points[max(0,j-1)],[bx,by]=points[min(points.length-1,j+1)];
  const d=Math.hypot(bx-ax,by-ay)||1,nx=(ay-by)/d,ny=(bx-ax)/d;
  const f=max(0,j-1)/(points.length-2),radius=.42+(pole?.95:.74)*(1-f);
  const at=r=>[x+nx*r*radius,y+ny*r*radius];
  edges.push(at(1));underside.push(at(-1));glint.push(at(.47))
 }
 poly(edges.concat(underside.slice().reverse()),pole?'#30241b':'#151c20');
 poly(glint,null,pole?'#c59e6fba':'#9fbabccc',.38);
 // Ferrules and the line guides are attached to the same moving centreline.
 for(const j of pole?[1,11,21,30]:[1,10,19,27,33]){
  if(!pole)line(...edges[j],...underside[j],'#60523c',.72);
  if(!pole){
   const [x,y]=underside[j],f=1-j/points.length;
   line(x,y,x,y+.4+f,'#322d25',.72);
   oval(x,y+1.05+f*1.8,.52+f*.62,.7+f*.96,null,'#282523',.56)
  }
 }
 if(!pole){
  for(const j of [33,34,36,37])line(...points[j-1],...points[j],night?'#defd97':'#da642f',1.28)
 }
}
function photoAngler(g,s,m){
 const {img,left,top,w,h,x,y,q,points,net}=m;
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(s.night)g.filter='brightness(63%) saturate(72%)';
 g.save();g.beginPath();g.moveTo(771,416);g.lineTo(960,416);g.lineTo(960,480);g.lineTo(730,480);g.closePath();g.clip();
 g.drawImage(images.tackle,2,631,620,340,725,415,237,111);g.restore();
 oval(853,445,98,12,'#0f100e66');
 g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(img,left,top,w,h,0,0,w*q,h*q);g.restore();
 if(!net){
  drawBlank(points,s.method===1,s.night)
 }else if(s.phase==='landed'&&m.i>=6&&s.fish==='붕어'){
  const width=min(52,22+s.length*.48);
  g.drawImage(images.tackle,630,739,624,370,m.ax-width/2,m.ay-4,width,width*.49)
 }
 g.restore()
}
function trophy(g,s,t){
 if(!images.catch?.naturalWidth)return catchArt(s.fish,t);
 const i=Object.keys(markings).indexOf(s.fish),row=Math.floor(i/2);
 g.save();g.beginPath();g.roundRect(306,93,348,277,16);g.clip();
 rect(306,93,348,277,'#10232b');
 g.drawImage(images.catch,i%2*512,[72,439,802,1170][row],512,318,306,93,348,216);
 g.fillStyle='#fff4cf';g.font='bold 20px system-ui';g.textAlign='center';
 g.fillText(s.fish+'   '+s.length+'㎝   '+s.weight+'g',480,345);g.restore()
}
let netStart=0,inNet=false,leadOrigin=null;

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
 const fight=p==='fight',cast=p==='cast',u=cast?s.progress:1,load=s.tension/100,pole=s.method===1;
 const indication=!pole&&(p==='wait'||p==='nibble'||p==='bite')?(s.tip||0):0;
 let x=s.x,y=s.y;

 if(fight){
  const pull=min(1,max(0,(100-(s.remaining??100))/85));
  const swing=(1-pull)*(5+18*s.pull),beat=s.tailPhase||0;
  x+=(726-x)*pull+sin(beat*.28)*swing;y+=(405-y)*pull+sin(beat*.47)*swing*.36
 }
 if(lastPhase!==p){lastPhase=p;started=t;leadOrigin=null}
 const elapsed=t-started;
 if(!pole&&fight&&(s.reeling||s.run))crank+=min(.08,max(0,t-previousTime))*(s.run?-17:11);
 previousTime=t;
 const strike=fight?Math.exp(-elapsed*4.5):0,wind=cast?sin(PI*u):0;
 const lean=cast?-15*wind:fight?11*load:p==='landed'?-11:sin(t*1.6)*1.5;
 let hx=824+lean+wind*19+strike*12,hy=334-28*wind-30*strike-(fight?16*load:0)+sin(2*t);
 const pose=p==='landed'||fight&&s.remaining<=15?3:cast&&u<.58?1:fight||p==='bite'?2:0;
 const painted=s.pixel&&images['angler-poses']?.naturalWidth===512;
 if(painted){const [gx,gy]=[[189,124],[202,42],[153,73],[227,165]][pose];hx=966-gx*244/256;hy=222+gy*244/256}
 const bx=pole?548-47*((s.poleLength??1)-1)+(fight?86*(s.lift||0):0):638+(s.x-480)*.21;
 const by=216+sin(t*1.8)*2-(pole&&fight?80*(s.lift||0):0);
 let tipX=bx+(cast?175*wind:fight?sin(23*t)*3+strike*55:0);
 let tipY=by+(cast?-119*wind:fight?38*load-100*strike:indication);
 const scoop=p==='landed'||fight&&s.remaining<=15;
 if(scoop&&(!inNet||t<netStart))netStart=t;
 inNet=scoop;
 const m=!s.pixel?motion(s,elapsed):null;
 if(!s.pixel&&!m){
  // Never substitute a photograph of a spinning reel for a fixed pole.
  const atlas=images[scoop?'angler-net':pole?'angler-pole':cast||fight?'angler-cast':'angler-rest'];
  const failed=[atlas,images.tackle].some(img=>!img||img.complete&&!img.naturalWidth);
  if(!failed){
   globalThis.rodTip=undefined;
   rect(702,404,238,46,'#112327e8');
   g.fillStyle='#fff4da';g.font='bold 15px system-ui';g.textAlign='center';
   g.fillText(pole?'민장대 준비 중':'릴낚싯대 준비 중',821,433);g.restore();return
  }
 }
 if(m){
  [tipX,tipY]=m.tip;

  if(fight&&scoop){x+=clamp01((t-netStart)*1.8)*(m.ax-x);y+=clamp01((t-netStart)*1.8)*(m.ay-y)}
 }
 globalThis.rodTip=m?m.neutral:[tipX,tipY-indication];
 if(cast){
  if(pole){
   // The fixed trace swings under the pole and drops onto the near water.
   const f=clamp01((u-.27)/.73);
   x=tipX+(s.x-tipX)*f+40*(1-f)*cos(f*PI);
   y=tipY+(s.y-tipY)*f+74*(1-f)
  }else{
   // An overhead cast releases the lead after the forward stroke.
   // Once released the sinker no longer tracks the moving rod.
   const f=clamp01((u-.68)/.32);
   if(u<.68||!leadOrigin)leadOrigin=[tipX,tipY+48];
   const [sx,sy]=leadOrigin,arc=min(max(0,sy-18),24+min(60,s.distance??30)*1.2);
   x=sx+(s.x-sx)*f;
   y=sy+(s.y-sy)*f-4*arc*f*(1-f)
  }
 }
 if(real&&p==='wait'&&elapsed<1.8&&s.elapsed<=(pole?.65:.72+.008*s.distance)+1.8){
  for(let j=0;j<4;j++){
   const z=elapsed-j*.13;
   if(z<0||z>1.38)continue;
   const r=Math.sqrt(z)*(pole?31:48+9*(s.sinker??1));g.globalAlpha=.7*(1-z/1.38);
   oval(x,y+1,r,r*.27,null,'#092e39',1.55);oval(x,y,r,r*.27,null,'#dafff6',1)
  }
  for(let j=0;j<(pole?5:14);j++){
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
 if(fight)hooked(s,x,y);
 if((pole||fight)&&!cast&&p!=='landed'&&p!=='lost'&&p!=='ready'){
  for(let i=0;i<3;i++){
   const f=(i/3+t*(fight?1.6:p==='nibble'?.99:.48))%1;
   g.globalAlpha=1-f;oval(x,y,4+f*(fight?74:28),2+f*(fight?19:8),null,'#e7fffdd1',1.2)
  }
  g.globalAlpha=1;
  if(fight&&s.level<1)for(let j=0;j<13;j++){
   g.globalAlpha=(1-s.level)*(.32+s.pull*.68);
   const f=(t*2+j*.27)%1;oval(x+(j-6)*8*f,y-60*f*(1-f)*(j%4),1.4,1.8,'#efffffc9');g.globalAlpha=1
  }
 }
 const dy=(s.dip||0)+sin(t*3)*1.2;
 if(p!=='landed'&&p!=='lost'&&p!=='ready'&&!(fight&&s.remaining<=15)){
  // With a bottom rig the lead sinks out of sight. Only taut line
  // enters the water, with no float or pulsing surface marker.
  const sag=fight?(s.run?0:2):cast?7:pole?24:s.settled?max(0,3-indication*.2):9;
  const target=pole?y+dy-11:y;
  g.beginPath();g.moveTo(tipX,tipY);g.quadraticCurveTo((tipX+x)/2,(tipY+target)/2+sag,x,target);
  shape(null,'#15314470',1.4);shape(null,s.run?'#ffffffed':'#f4ffffc7',.63);
  if(!pole&&cast){
   const lead=2.1+(s.sinker??1)*.45;
   oval(x,y,lead,lead*1.4,grad(y-lead,lead*2,'#b4c3c9','#43525c','#283337'),'#202b30',.6);
   line(x,y+lead,x-2,y+lead+8,'#e0eeedaa',.6)
  }
  if(pole){
  g.save();
  if(!cast){
   g.beginPath();g.rect(x-19,y-64,38,66);g.clip();
   if(n){
    const halo=g.createRadialGradient(x,y+dy-19,0,x,y+dy-19,14);
    halo.addColorStop(0,'#e9ff9bcc');halo.addColorStop(1,'#ceff7600');
    oval(x,y+dy-19,14,14,halo)
   }
  }
  g.translate(x,y+dy);g.rotate(.08*sin(2*t));
  if(m){g.drawImage(images.tackle,282,2,65,619,-3,-26,6,56)}else{
  oval(0,-4,5,10,'#fff8cf','#1d3643',1.5);rect(-4,-11,8,7,'#f03b25');rect(-1,-20,2,10,'#231f18');rect(-2,-22,4,6,'#f9ff69')}g.restore()
  }
 }
 if(p==='ready'||p==='lost'){
  oval(x,y,16,5,null,'#173d4699',3);oval(x,y,16,5,null,'#fff8cc',1.3);
  line(x-4,y,x+4,y,'#fff8cc',1);line(x,y-3,x,y+3,'#fff8cc',1)
 }
 if(m)photoAngler(g,s,m);else if(s.pixel&&painted)drawPose(g,s,pose,hx,hy,tipX,tipY,elapsed);else fisherman(s,hx,hy,tipX,tipY,lean,elapsed);
 if(!pole&&!scoop&&!m)line(tipX,tipY,tipX+4,tipY+1,n?'#defd97':'#ec6a25',2);
 if(p==='landed'&&(!m||m.i>=7))trophy(g,s,t);
 g.restore()
};
})();
