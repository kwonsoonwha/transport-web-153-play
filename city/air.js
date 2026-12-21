// SPDX-License-Identifier: GPL-2.0-only
// Original projected artwork. Local axes are bow, starboard, elevation.
// The engine owns movement, orientation and the stopped/running phase.
(function(root){
'use strict';
const {sin,cos,PI,abs}=Math, tau=PI*2;
const dark='#152b42',glass='#24516e',foam='#f2ffff',red='#ed4e36',steel='#afc4ce';
// Local engine index 0..40 matches the aircraft entries in the bundled game.
// Original designs: name, propulsion, half-length/span, radius, sweep, wing,
// tail, engine count and livery. Small-runway capability does not imply a prop.
const liveries=[
 ['#17618e','#ffad37'],['#963456','#f7c884'],['#0b857c','#ed674b'],['#344698','#42d8d5'],
 ['#d14529','#ffde73'],['#335162','#c0df5a'],['#7342a5','#ff9978'],['#0878ad','#fff18a'],
 ['#16705e','#a2edc3'],['#464578','#ff6353'],['#ac5131','#8be0d0'],['#9e2a5f','#fca034']
];
const catalog=[
 ['Sampson U52','prop',52,68,8,6,'round','twin',2,4],
 ['Coleman Count','prop',69,87,9,13,'straight','low',4,0],
 ['FFP Dart','jet',70,66,9,36,'arrow','tee',2,2],
 ['Yate Haugan','fast',108,56,8,80,'delta','low',4,3],
 ['Bakewell Cotswald LB-3','prop',57,75,8,2,'high','tee',2,8],
 ['Bakewell Luckett LB-8','jet',84,93,12,41,'high','low',4,1],
 ['Bakewell Luckett LB-9','jet',73,72,10,24,'kink','twin',2,5],
 ['Bakewell Luckett LB80','jet',79,82,11,46,'arrow','low',2,7],
 ['Bakewell Luckett LB-10','jet',89,94,13,50,'split','tee',3,4],
 ['Bakewell Luckett LB-11','jet',87,99,13,38,'kink','low',4,9],
 ['Yate Aerospace YAC 1-11','jet',68,73,9,31,'swept','tee',2,6],
 ['Darwin 100','jet',82,84,11,30,'swept','low',4,0],
 ['Darwin 200','jet',74,76,10,28,'arrow','tee',3,1],
 ['Darwin 300','jet',99,103,15,53,'wide','low',4,2],
 ['Darwin 400','jet',87,90,12,33,'round','low',2,3],
 ['Darwin 500','jet',96,92,12,52,'arrow','tee',2,4],
 ['Darwin 600','jet',98,101,13,39,'split','twin',2,5],
 ['Guru Galaxy','jet',91,98,14,28,'high','tee',4,10],
 ['Airtaxi A21','jet',94,103,14,49,'kink','low',2,2],
 ['Airtaxi A31','jet',85,88,13,32,'split','low',2,8],
 ['Airtaxi A32','jet',78,81,11,26,'round','low',2,5],
 ['Airtaxi A33','jet',90,98,13,43,'wide','tee',3,7],
 ['Yate Aerospace YAe46','jet',64,77,10,21,'high','tee',4,4],
 ['Dinger 100','jet',67,75,9,25,'kink','vee',2,1],
 ['AirTaxi A34-1000','jet',62,74,9,17,'straight','low',2,10],
 ['Yate Z-Shuttle','jet',71,74,10,27,'split','tee',2,0],
 ['Kelling K1','jet',60,69,8,21,'high','twin',2,7],
 ['Kelling K6','jet',75,73,10,40,'swept','vee',2,6],
 ['Kelling K7','jet',88,86,12,34,'split','twin',3,11],
 ['Darwin 700','jet',83,89,11,55,'arrow','vee',2,9],
 ['FFP Hyperdart 2','fast',101,57,7,74,'canard','twin',2,4],
 ['Dinger 200','jet',105,108,16,51,'wide','twin',4,3],
 ['Dinger 1000','fast',111,64,9,85,'canard','vee',4,8],
 ['Ploddyphut 100','prop',48,59,9,4,'round','low',1,11],
 ['Ploddyphut 500','prop',65,82,11,12,'high','twin',2,6],
 ['Flashbang X1','jet',72,78,10,37,'split','vee',2,10],
 ['Juggerplane M1','jet',84,100,15,31,'high','twin',4,4],
 ['Flashbang Wizzer','fast',94,61,9,70,'delta','twin',2,11],
 ['Tricario Helicopter','heli',62,65,15,0,'single','rotor',1,4],
 ['Guru X2 Helicopter','heli',72,49,16,0,'tandem','rotor',2,2],
 ['Powernaut Helicopter','heli',58,61,16,0,'duct','rotor',1,6]
].map(([name,kind,L,W,R,sweep,wing,tail,engines,livery],id)=>({
 id,name,kind,L,W,R,sweep,wing,tail,engines,livery,
 family:{prop:'프로펠러기',jet:'제트기',fast:'초음속기',heli:'헬기'}[kind],model:kind==='heli'?10:11
}));
function draw(g,model,dir,state,ox=128,oy=112,variant){
 const f=catalog[variant];
 const alt=root.CityAir.sunset;
 const [blue,warm]=f?liveries[(f.livery+(alt?5:0))%liveries.length]:alt?['#892a45','#ffcd60']:['#107290','#ff983d'];
 const trim=alt?'#612443':red;
 const a=dir*PI/4,X=sin(a),Y=-cos(a),S=cos(a),T=sin(a);
 const near=T<0?-1:1,end=Y<0?-1:1,side=abs(T)>.1,head=abs(Y)>.1;
 const P=([x,y,z=0])=>[ox+x*X+y*S,oy+.5*(x*Y+y*T)-z];
 function paint(v,c,b,w=1,close=true){
  g.beginPath();g.moveTo(...P(v[0]));for(let t=1;t<v.length;t++)g.lineTo(...P(v[t]));
  if(close)g.closePath();
  if(c){g.fillStyle=c;g.fill()}
  if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke()}
 }
 const line=(a,b,c,w=1)=>paint([a,b],null,c,w,false);
 function light(p,r,c,b,h=r){
  g.beginPath();g.ellipse(...P(p),r,h,0,0,tau);g.fillStyle=c;g.fill();
  if(b){g.lineWidth=.85;g.strokeStyle=b;g.stroke()}
 }
 function fade(l,r,...cs){
  const grad=g.createLinearGradient(...P(l),...P(r));cs.forEach((c,i)=>grad.addColorStop(i/(cs.length-1),c));return grad
 }
 function slab(l,r,w,z,h,col,top=foam,y=0,rake=0){
  const e=end>0?r:l,k=y+near*w;
  if(side)paint([[l,k,z],[r,k,z],[r-rake,k,z+h],[l+rake,k,z+h]],col,dark,.85);
  if(head)paint([[e,y-w,z],[e,y+w,z],[e-end*rake,y+w,z+h],[e-end*rake,y-w,z+h]],col,dark,.85);
  paint([[l+rake,y-w,z+h],[r-rake,y-w,z+h],[r-rake,y+w,z+h],[l+rake,y+w,z+h]],top,dark,.9)
 }
 // Tapered hull made of elliptical rings. Lay strips from underside to crown.
 function tube(rings,y,palette){
  const n=24;
  const point=([x,r,z,h],i)=>[x,y+r*sin(i*tau/n),z+h*cos(i*tau/n)];
  for(let i=n/2;i>0;i--)for(let sign of [-near,near]){
   let start=sign*i,stop=sign*(i-1);
   for(let j=end===1?0:rings.length-2;j>=0&&j<rings.length-1;j+=end){
    const m=rings[j],o=rings[j+1];
    const c=palette(i,sign,j);
    paint([point(m,start),point(o,start),point(o,stop),point(m,stop)],c,c,.75)
   }
  }
 }
 function aircraft(f){
  const {L,W,R,sweep,wing:shape,tail,engines,id}=f;
  const prop=f.kind==='prop',fast=f.kind==='fast',deck=shape==='wide';
  const Z=R+8,high=shape==='high',rootZ=high?Z+R*.73:Z-R*.32;
  const nose=fast?.52:.78,lead=fast?L*.57:prop?L*.32:L*.27;
  const chord=fast?L*1.15:prop?L*.46:L*.54;
  const rear=tail==='tee'&&engines===2&&!prop;
  const white=alt?'#fff3df':'#eff8fc';
  function pod(x,y,z,r){
   const len=r*1.85;
   tube([[x-len,r*.48,z,r*.48],[x-len*.55,r*.8,z,r*.8],[x+len*.65,r,z,r],[x+len,r*.96,z,r*.96]],y,
    (i,s,j)=>j===2?steel:j===0?dark:i<=2?white:i<=7?blue:dark);
   const front=x+len;
   if(prop){
    const fan=r*2.45;
    for(let j=0;j<(id%2?4:3);j++){
     const b=j*tau/(id%2?4:3)+state*.61;
     const tip=d=>[front+2,y+cos(b)*d,z+sin(b)*d];
     line(tip(0),tip(fan),dark,3);line(tip(fan*.76),tip(fan),warm,2.7)
    }
    light([front+3,y,z],2.8,steel,dark)
   }else if(Y>.1){
    const at=b=>[front,y+cos(b)*r*.84,z+sin(b)*r*.84];
    paint(Array.from({length:20},(_,i)=>at(i*tau/20)),dark,steel);
    for(let j=0;j<7;j++)line([front,y,z],at(tau*j/7+state*.33),'#637d90',.85);
    light([front,y,z],1.4,foam)
   }
  }
  function planeWing(s){
   const v=(x,y,z)=>[x,y*s,z],tip=lead-sweep,z=rootZ+(high?-4:prop?2:6);
   const edge=shape==='round'?6:shape==='arrow'?8:fast?9:shape==='wide'?18:14;
   const elbow=shape==='kink'||shape==='split';
   const pts=[v(lead,R*.48,rootZ)];
   if(fast)pts.push(v(L*.04,W*.36,rootZ+1));
   if(elbow)pts.push(v(lead-6,W*.51,rootZ+2));
   if(shape==='round')pts.push(v(tip+4,W-9,z));
   pts.push(v(tip,W,z),v(tip-edge,W,z));
   if(shape==='round')pts.push(v(tip-17,W-7,z));
   pts.push(v(fast?-L*.57:tip-edge*.84-L*.08,W*.51,rootZ+2),v(lead-chord,R*.48,rootZ));
   paint(pts,fade(pts[0],v(tip,W,z),'#95abbd',white,'#b9ccd7'),dark,1.35);
   line(pts.at(-2),v(tip-edge*.65,W*.96,z),glass,.85);
   for(let j=0;j<3;j++){
    const t=.58+j*.12,u=1-(1-t)/.49;
    const back=pts.at(-2)[0]*(1-u)+(tip-edge)*u;
    line(v(back,W*t,z-1),v(back+4,W*t,z-1),steel,1.7)
   }
   if(['split','wide','arrow'].includes(shape)){
    paint([v(tip,W,z),v(tip-edge,W,z),v(tip-edge-5,W+3,z+11),v(tip-6,W+3,z+11)],blue,dark);
    if(shape==='split')paint([v(tip,W,z),v(tip-edge,W,z),v(tip-edge-4,W+4,z-6)],warm,dark)
   }
   line(v(tip,W,z),v(tip-edge,W,z),warm,2.8);
   light(v(tip,W,z+1),1.7,s>0?'#5dff99':red,dark);
   if(shape==='canard')paint([v(L*.51,0,Z),v(L*.26,W*.41,Z+3),v(L*.2,W*.42,Z+3),v(L*.35,0,Z)],white,dark);
   if(engines>1)for(const q of engines===4?[.39,.69]:[.47]){
    const y=rear?R+6:W*q,x=rear?-L*.52:fast?-L*.25:lead-sweep*q-6;
    const h=rear?Z+1:prop?rootZ:rootZ-(fast?4:6),r=prop?5.5:fast?4.3:engines===4?6:7.2;
    if(rear)line(v(x,R*.6,Z),v(x,y,h),steel,5);
    else line(v(x-5,y,rootZ+2),v(x+3,y,h),steel,4);
    pod(x,s*y,h,r)
   }
  }
  function fin(y){
   const top=Math.min(106-L/2,Z+R+(tail==='twin'?15:23));
   paint([[-L,y,Z+5],[-L*.97,y,top],[-L*.82,y,top],[-L*.51,y,Z+6]],blue,dark,1.3);
   line([-L*.94,y,top-2],[-L*.83,y,top-2],warm,3);
   paint([[-L*.92,y,top-6],[-L*.68,y,Z+10],[-L*.85,y,Z+14]],white)
  }
  function stab(s){
   const height=tail==='tee'?Math.min(106-L/2,Z+R+23):Z+6;
   const w=W*(fast?.26:.36),tip=height+(tail==='vee'?20:2);
   if(!fast||tail!=='low')paint([[-L*.54,0,height],[-L*.84,s*w,tip],[-L*.98,s*w,tip],[-L*.92,0,height]],white,dark);
   if(tail==='twin')fin(s*w*.72)
  }
  function aft(){
   if(tail!=='vee'&&tail!=='twin')fin(0);
   if(engines===3)pod(-L*.74,0,Z+R+3,5.5)
  }
  if(Y>0)aft();stab(-near);planeWing(-near);
  if(!side){stab(near);planeWing(near)}
  const rings=[[-L,1,Z+5,1],[-L*.78,R*.55,Z+3,R*.58],[-L*.55,R,Z,R],[L*.36,R,Z,R],[L*nose,R*.85,Z,R*.84],[L*(nose+.08),R*.65,Z-2,R*.58],[L,1,Z-4,1]];
  const hull=(i,s,j)=>j===4&&i>=3&&i<=5?glass:
   j===0?blue:i<=2?white:i<=4?'#dbe6ef':i===5?steel:i===6?blue:i===7?warm:i===8?'#7796ad':dark;
  tube(rings,0,hull);
  if(deck)tube([[-L*.32,1,Z+R-2,1],[0,R*.64,Z+R-1,7],[L*.59,R*.6,Z+R-1,7],[L*.76,1,Z+R-2,2]],0,(i,s,j)=>i<4?white:i===6?blue:steel);
  if(side){
   for(let x=-L*.53;x<L*(nose-.05);x+=prop?7:5){
    line([x,near*R*.94,Z+2],[x,near*R*.91,Z+4],dark,2.3);
    if(deck&&x>0&&x<L*.59)light([x,near*R*.62,Z+R+1],1.15,dark)
   }
   for(const x of [-L*.45,L*.41]){
    const y=near*R;
    paint([[x-2,y,Z-3],[x+2,y,Z-3],[x+2,y,Z+6],[x-2,y,Z+6]],white,glass);
    light([x,y,Z+3],1.2,dark)
   }
  }
  if(Y>.1){
   const r=L*nose;
   paint([[r,-R*.7,Z+R*.63],[r,R*.7,Z+R*.63],[r+6,R*.45,Z+R*.32],[r+6,-R*.45,Z+R*.32]],glass,dark);
   line([r,0,Z+R*.63],[r+6,0,Z+R*.32],white,1.1)
  }
  if(engines===1)pod(L-5,0,Z-2,5);
  if(side){planeWing(near);stab(near)}
  if(Y<=0)aft();
  light([-L*.14,0,Z+R+1],[1.3,2.4,1.65][state],['#7e2c2c','#ff5b35','#fbc75f'][state],dark)
 }
 function rotorcraft(f){
  const tandem=f.wing==='tandem',h=tandem?21:18,L=tandem?61:42;
  function rotor(x,z,n,r){
   line([x,0,30],[x,0,z],steel,4);
   for(let j=0;j<n;j++){
    const a=tau*j/n+state*(x<0?-.79:.79)+(x<0?.7:0);
    const tip=(d,w)=>[x+d*cos(a)-w*sin(a),d*sin(a)+w*cos(a),z];
    paint([tip(3,-1),tip(r,-2),tip(r-3,3),tip(6,2)],state?'#193142db':dark);
    line(tip(r-7,0),tip(r-2,0),warm,3)
   }
   light([x,0,z],4,steel,dark,2.7)
  }
  function boom(){
   paint([[-18,0,11],[-72,0,19],[-82,0,39],[-73,0,47],[-56,0,29],[-7,0,28]],blue,dark,2);
   const center=[-68,0,29];
   for(const [r,c] of [[14,warm],[11,dark],[9,glass]])paint(Array.from({length:24},(_,i)=>[-68+r*cos(i*tau/24),0,29+r*sin(i*tau/24)]),c,dark);
   for(let j=0;j<7;j++)line(center,[-68+8*cos(j*tau/7+state*.38),0,29+8*sin(j*tau/7+state*.38)],steel,1.4)
  }
  if(!tandem&&Y>0)boom();
  for(const s of [-1,1])for(const x of [-L*.63,L*.59]){
   line([x,s*10,16],[x,s*17,4],steel,4);light([x,s*17,4],4,dark);light([x,s*17,4],1.7,steel)
  }
  tube([[-L,2,h+7,2],[-L*.74,14,h,13],[L*.45,17,h,15],[L*.82,14,h-2,12],[L,1,h-6,1]],0,
   (i,s,j)=>j>=2&&i>=2&&i<=5?glass:i<=2?foam:i<=5?blue:i===6?warm:i<10?blue:dark);
  if(side)for(let x=-L*.62;x<L*.43;x+=10)light([x,near*15,h+4],3.1,glass,foam);
  slab(-L*.58,L*.41,9,h+12,7,blue,steel,0,4);
  if(!tandem&&Y<=0)boom();
  if(tandem){
   slab(-51,-29,7,29,14,blue,warm,0,4);
   rotor(-41,53,3,f.W);rotor(35,46,3,f.W)
  }else rotor(3,46,5,f.W)
 }
 function wing(s){
  const v=(x,y,z)=>[x,y*s,z];
  paint([v(28,6,17),v(-34,92,22),v(-46,92,22),v(-19,36,15),v(-27,6,15)],
   fade(v(4,12,16),v(-39,91,22),'#9dabb9',foam,'#aebfcc'),dark,1.5);
  line(v(24,10,18),v(-35,90,23),foam,2);
  line(v(-11,23,16),v(-42,89,22),'#7f98a8',1.25);
  for(let i=0;i<4;i++)line(v(-9-i*7,24+i*15,16+i),v(-17-i*7,26+i*15,16+i),'#617588',1);
  paint([v(-34,92,22),v(-46,92,22),v(-50,95,35),v(-45,95,35)],blue,dark);
  if(alt){
   paint([v(-17,68,20),v(-34,91,22),v(-46,91,22),v(-33,68,20)],blue,dark);
   line(v(-23,74,22),v(-36,74,22),warm,2.6)
  }
  light(v(-35,92,23),2,s===1?'#64ffc8':red,dark);
  line(v(-4,42,14),v(12,42,11),steel,6);
  tube([[-10,5,10,5],[-4,7,10,7],[13,9,10,9],[16,8,10,8]],42*s,
   (i,t,j)=>j===2?steel:j===0?dark:i<=3?(alt?'#ed7855':'#32b6c5'):i<=6?blue:alt?'#532342':'#13405c');
  if(Y>.1){
   const loop=r=>Array.from({length:20},(_,i)=>v(16,42+r*cos(i*tau/20),10+r*sin(i*tau/20)));
   paint(loop(7),dark,steel,1.2);
   for(let j=0;j<7;j++){let b=j*tau/7+state*.35;line(v(16,42,10),v(16,42+5.8*cos(b),10+5.8*sin(b)),'#698190',1)}
   light(v(16,42,10),1.7,foam)
  }
 }
 function jet(){
  const tail=s=>{
   paint([[-52,0,21],[-80,s*34,27],[-90,s*35,27],[-75,0,19]],'#dde7eb',dark);
   line([-79,32*s,27],[-88,33*s,27],warm,2)
  };
  function fin(){
   paint([[-88,0,24],[-95,0,61],[-82,0,61],[-48,0,27]],blue,dark,1.3);
   if(alt){
    for(let i=0;i<3;i++)paint([[-91+i*5,0,54-i*5],[-87+i*5,0,54-i*5],[-77+i*5,0,31],[-81+i*5,0,31]],warm)
   }else paint([[-92,0,51],[-86,0,33],[-65,0,37],[-84,0,39]],foam);
   line([-92,0,60],[-82,0,60],warm,3);
   light([-94,0,61],1.8,foam)
  }
  wing(-near);tail(-near);if(!side){wing(near);tail(near)}if(Y>0)fin();
  const rings=[[-92,1,24,1],[-80,5,24,5],[-56,12,21,12],[-40,13,20,13],[55,13,20,13],[69,12,20,12],[81,9,18,8],[88,6,17,5],[93,1,16,1]];
  tube(rings,0,(i,s,j)=>j===5&&i>=3&&i<=5?glass:
   alt?(i<4?'#fff7e5':i<6?'#eecfaf':i===6?warm:i===7?'#da5942':i<=9?blue:'#47273e'):i<3?foam:i<=4?'#e1ebf0':i===5?'#b3d3df':i===6?blue:i===7?warm:i<=9?'#195579':'#243d56');
  if(side){
   for(let x=-51;x<=61;x+=5.1){
    if(abs(x-42)<4||abs(x+36)<4)continue;
    line([x,near*12,23],[x,near*12,25],dark,2.4)
   }
   for(let x of [-36,42]){
    const y=near*12.6;
    paint([[x-3,y,17],[x+3,y,17],[x+3,y,27],[x-3,y,27]],steel,glass,.9);
    light([x,y,24],1.5,dark)
   }
  }
  if(Y>.1){
   paint([[72,-10,26],[72,10,26],[82,6,22],[82,-6,22]],glass,dark);
   for(let j of [-1,0,1])line([72,j*7,26],[82,j*5,22],foam,1.3);
  }
  if(side){wing(near);tail(near)}if(Y<=0)fin();
  light([23,0,33],[1.3,2.7,1.8][state],['#8c2e29','#ff5442','#eb4434'][state],dark)
 }
 function heli(){
  for(let s of [-1,1]){
   paint([[-21,s*14,1],[35,s*14,1],[42,s*14,4]],null,dark,3,false);
   for(let x of [-11,26])line([x,s*8,11],[x+1,s*14,2],glass,2.5)
  }
  function boom(){
   paint([[-11,0,12],[-69,0,23],[-76,0,42],[-69,0,42],[-59,0,29],[-9,0,28]],warm,dark,1.8);
   if(alt)for(let i=-55;i<-30;i+=7)line([i,0,22],[i+3,0,28],blue,3);
   line([-57,0,25],[-18,0,20],foam,2);
   paint([[-57,0,24],[-63,-17,24],[-57,-17,24],[-49,0,24],[-57,17,24],[-63,17,24]],red,dark);
   for(let i=0;i<3;i++){
    const u=i*tau/3+state*.97;
    line([-68,near*2,30],[-68+cos(u)*12,near*2,30+sin(u)*12],dark,2.8);
    light([-68+cos(u)*12,near*2,30+sin(u)*12],1.6,foam)
   }
   light([-68,near*2,30],2.8,red,dark)
  }
  if(Y>=0)boom();
  tube([[-29,2,21,3],[-12,14,22,13],[16,17,21,15],[33,14,19,13],[43,7,16,7],[46,1,14,2]],0,
   (i,s,j)=>j>=2&&j<4&&i>=2&&i<=6?(i<=3?'#7dc1cd':i<=5?glass:dark):alt?(i<=3?warm:i===7?foam:i>=9?'#3a2438':blue):i<=3?'#ffc45d':i===7?foam:i>=9?'#943a29':warm);
  if(side){
   for(let x of [-10,2])paint([[x,16*near,20],[x+10,16*near,20],[x+10,14*near,30],[x,14*near,30]],glass,dark);
   line([-9,near*16,16],[11,near*16,16],dark,1.2);
   line([21,near*13,34],[26,near*16,17],warm,2.5)
  }
  if(Y>.1)line([28,0,34],[43,0,17],warm,2.3);
  slab(-16,14,8,32,6,red,'#ffd287',0,3);
  for(let x=-10;x<0;x+=3)line([x,-6,38],[x,6,38],glass,1.4);
  if(Y<0)boom();
  line([4,0,37],[4,0,47],dark,4);
  const count=alt?4:3;
  for(let i=0;i<count;i++){
   const b=i*tau/count+state*.88;
   const blade=(r,w)=>[4+r*cos(b)-w*sin(b),r*sin(b)+w*cos(b),47];
   paint([blade(3,-1),blade(65,-2),blade(64,3),blade(8,2)],state?'#1b3045c9':dark);
   line(blade(57,0),blade(64,0),'#ffe26a',3.2)
  }
  light([4,0,48],4,steel,dark,2.6)
 }
 function vessel(ferry){
  const L=ferry?80:92,W=ferry?28:31;
  if(state){
   for(let s of [-1,1])for(let i=0;i<16;i++){
    const x=L-18-11*i-4*state,b=s*(W+2+i*.68- Math.max(0,x-L+37)*.63);
    line([x,b,0],[x-8,b+s*2,0],i%2?'#b6eef1c4':'#defcfbc1',2.1);
    light([x-6,b+s*(3+sin(i*3.1+state)*2),0],1.4,foam,null,.8)
   }
   for(let i=0;i<28;i++)light([-L-4-8*sin(i*1.3+state),i*1.6-22,0],2+(i%3),'#d8f7fcc5',null,1.5)
  }
  const border=[[-L,-W+6],[-L+7,-W],[L-43,-W],[L-20,-W+6],[L,0],[L-20,W-6],[L-43,W],[-L+7,W],[-L,W-6]];
  function deck(z,f){return border.map(([x,y])=>[x*f,y*f,z])}
  const rim=deck(17,1);
  for(let [z,h,f,k,c] of [[0,5,.94,.96,red],[5,15,.96,1,ferry?blue:alt?'#632637':'#203952'],[15,17,1,1,foam]]){
   const b=deck(z,f),t=deck(h,k);
   b.forEach((v,i)=>{const j=(i+1)%b.length;
    if((b[j][0]-v[0])*T-(b[j][1]-v[1])*Y<=0)paint([v,b[j],t[j],t[i]],c,c,.8)
   })
  }
  if(alt&&side)for(let i=0;i<5;i++){
   const x=-L+13+6*i;
   paint([[x,near*W,14],[x+3,near*W,14],[x+9,near*W*.97,6],[x+6,near*W*.97,6]],warm)
  }
  paint(rim,ferry?'#cfb28b':'#93aab1',dark,1.35);
  for(let i=0;i<rim.length;i++){
   const [x,y]=rim[i],[r,b]=rim[(i+1)%rim.length],n=Math.ceil(Math.hypot(x-r,y-b)/13);
   line([x,y,22],[r,b,22],foam,1.4);
   for(let j=0;j<n;j++){const u=x+(r-x)*j/n,v=y+(b-y)*j/n;line([u,v,17],[u,v,22],steel,1.4)}
  }
  function cabin(l,r,w,z,h,n){
   slab(l,r,w,z,h,'#c4d8dc',foam,0,2);
   const v=w*near;
   if(side)for(let i=0;i<n;i++){
    const x=l+3+i*(r-l-6)/n,b=x+(r-l-6)/n-1.5;
    paint([[x,v,z+3],[b,v,z+3],[b,v,z+h-2],[x,v,z+h-2]],fade([x,v,z+3],[x,v,z+h-2],dark,'#4c97af'))
   }
   if(head)for(let i=-w+3;i<w-4;i+=7){
    const x=Y>0?r:l;
    paint([[x-end,i,z+3],[x-end,i+5,z+3],[x-end*2,i+5,z+h-2],[x-end*2,i,z+h-2]],glass)
   }
   slab(l+1,r-1,w+1,z+h,1.8,blue,foam)
  }
  function mast(x,z){
   line([x,0,z],[x,0,z+16],dark,2.5);
   line([x,-8,z+11],[x,8,z+11],steel,1.8);
   light([x,0,z+16],1.8,red,dark);
   light([x+7,0,z+3],4.2,steel,dark);
   light([x+7,0,z+4],3.5,foam)
  }
  if(ferry){
   cabin(-66,48,23,17,12,13);cabin(-53,40,20,31,12,12);
   cabin(8,34,21,45,11,4);mast(21,58);
   for(let s of [-1,1]){
    slab(-38,-18,5,44,13,trim,dark,s*10,3);
    if(alt)for(let i=0;i<3;i++){
     slab(-14+i*6,-9+i*6,7,45,1,blue,'#374764',s*8);
     line([-11+i*6,s*2,46],[-11+i*6,s*14,46],steel,.9)
    }
    line([-35,s*15,51],[-21,s*15,51],foam,2.8);
    if(s===near&&side)for(let i=0;i<3;i++){
     const x=-49+i*18;line([x,s*23,33],[x+12,s*23,33],dark,7);
     line([x,s*23,34],[x+12,s*23,34],warm,5.5)
    }
   }
  }else{
   function bridge(){
    if(Y>0)slab(-88,-81,7,17,28,red,dark);
    cabin(-84,-52,21,17,13,4);cabin(-81,-54,20,32,12,4);
    cabin(-80,-55,25,46,11,5);mast(-67,59);
    if(Y<=0)slab(-88,-81,7,17,28,red,dark)
   }
   if(Y>=0)bridge();
   for(let layer=0;layer<2;layer++)for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=-48+27*(Y>=0?i:3-i),y=(j-1)*near*17,z=17+14*layer;
    if(layer&&(x>28||x<0&&j===0))continue;
    const [c,t]=(alt?[['#783449','#b15858'],['#784420','#ed8d44'],['#a66f28','#fdd56b'],['#4a445c','#877e98']]:[['#a74335','#e7734b'],['#186a71','#47b2b1'],['#95621e','#ffc34e'],['#315381','#6490b8']])[(i+j*3+layer)%4];
    slab(x,x+26,8,z,13,c,t,y);
    for(let b=x+2;b<x+26;b+=3.5){
     line([b,y-7,z+13],[b,y+7,z+13],'#ffffff50',.9);
     if(side)line([b,y+near*8,z+1],[b,y+near*8,z+12],'#182c4544',1)
    }
   }
   if(Y<0)bridge()
  }
  for(let s of [-1,1])light([L-24,s*(W-5),23],2,s===1?'#62ffd0':red,dark)
 }
 if(f&&model===11)aircraft(f);
 else if(f&&model===10&&f.wing!=='single')rotorcraft(f);
 else if(model===11)jet();else if(model===10)heli();else vessel(model===8)
}
root.CityAir={draw,catalog,sunset:typeof location!=='undefined'&&new URLSearchParams(location.search).get('fleet')==='sunset'};
if(typeof module!=='undefined')module.exports=root.CityAir
})(globalThis);
