'use strict';
// Coordinates in metres from the plate. y runs to center field, h is height.
// Integration uses a 240 Hz clock independent of render rate.
const Physics=(()=>{
const dt=1/240,R=.0366,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),hyp=Math.hypot;
const bases=[[0,0],[19.396,19.396],[0,38.792],[-19.396,19.396],[0,0]];
const pitches=[['포심',151,38,195],['슬라이더',137,-155,-35],['커브',119,-105,-210],['체인지업',127,105,42],['커터',145,-87,105],['싱커',143,153,-42],['스플리터',133,22,-142],['스위퍼',129,-252,4],['투심',147,129,94],['너클커브',124,-67,-246]];
const fence=a=>98+23*Math.cos(2*a);
function ball(x,y,h,vx,vy,vh,top,side){
 return {x,y,h,vx,vy,vh,top,side,bounces:0,wall:0,land:0,hr:false};
}
function fly(b,d=dt){
 const {vx,vy,vh,top,side}=b;
 const v=hyp(vx,vy,vh),drag=.00545*v;
 // Lift normal to velocity from backspin and sidespin, with spin decay.
 const lift=.00082,dir=vy<0?-1:1;
 b.vx+=d*(-drag*vx+lift*side*Math.abs(vy));
 b.vy+=d*(-drag*vy-lift*dir*(top*vh+side*vx));
 b.vh+=d*(-9.81-drag*vh+lift*top*Math.abs(vy));
 b.top*=1-d*.065;b.side*=1-d*.065;
 b.x+=d*(vx+b.vx)*.5;b.y+=d*(vy+b.vy)*.5;b.h+=d*(vh+b.vh)*.5;
}
function advance(b,d=dt){
 if(b.h<=R&&b.vh===0){
  const v=hyp(b.vx,b.vy),k=Math.max(0,1-d*(Math.hypot(b.x,b.y-18)<24?3.7:5.3)/Math.max(.01,v));
  b.vx*=k;b.vy*=k;b.x+=b.vx*d;b.y+=b.vy*d;
 }else fly(b,d);
 const r=hyp(b.x,b.y),a=Math.atan2(b.x,b.y),f=fence(a);
 if(!b.hr&&r>=f&&Math.abs(a)<.81){
  if(b.h>3.3&&!b.bounces){b.hr=true;return}
  // Gradient of the curved wall, reflect the normal and brake the tangent.
  let n=a+Math.atan2(46*Math.sin(2*a),f),nx=Math.sin(n),ny=Math.cos(n),dot=nx*b.vx+ny*b.vy;
  if(dot>0){
   b.vx=.81*b.vx-1.32*dot*nx;b.vy=.81*b.vy-1.32*dot*ny;
   b.vh*=.79;b.side*=-.5;b.top*=.65;b.wall++;
  }
  b.x*=(f-.025)/r;b.y*=(f-.025)/r;
 }
 if(b.h<R&&b.vh<0){
  const dirt=Math.hypot(b.x,b.y-18)<23&&Math.abs(b.x)+Math.abs(b.y-19)>16||r<4;
  if(!b.bounces)b.land=r;
  b.bounces++; b.h=R;
  let k=clamp((dirt?.81:.69)-b.top*.00026,.51,.9);
  b.vx*=k;b.vy*=k;b.vh*=dirt?-.49:-.36;b.top*=.32;b.side*=.4;
  if(b.vh<.88)b.vh=0;
 }
}
function pitch(index,x,h,boost=0,breakScale=1,release=null){
 const [,speed,side,spin]=pitches[index],v=(speed+boost)/3.6;
 let start=ball(release?.x??.37,16.78,release?.h??1.88,0,-v,0,spin*breakScale,side*breakScale*(release?.arm??1)),t=16.78/v;
 for(let i=0;i<5;i++){
  let b={...start},p,n=0;
  do{p={...b};fly(b);n++}while(b.y>0&&n<240);
  const k=p.y/(p.y-b.y);t=(n-1+k)*dt;
  start.vx+=(x-(p.x+(b.x-p.x)*k))/t;
  start.vh+=(h-(p.h+(b.h-p.h)*k))/t;
 }
 return {start,t,x,h,index,speed:Math.round(v*3.6)};
}
// Arcade contact envelope around the barrel. Swing phase changes the face
// normal; a glancing blow loses normal velocity and gains spin.
function strike(p,x,h,late,kind,hand=1,batter=null,style='기본'){
 const power=kind===2,bunt=kind===3;
 const dx=p.x-x,dz=p.h-h;
 // Contact expands the barrel and timing window. Power changes bat speed.
 const aim=(style==='커트'?1.14:1)+((batter?.contact??75)-75)*.0065;
 const q=Math.hypot(dx/(power?.245:.34)/aim,dz/(power?.205:.29)/aim,late/(bunt?.18:power?.092:.122)/Math.sqrt(aim));
 if(q>=1)return null;
 const sweet=Math.pow(1-q*q,.82);
 const bat=(style==='커트'?.82:1)*(power?33.4:27.4)*(1+((batter?.power??75)-75)*(power?.005:.0038));
 const v=bunt?(6+7*sweet)*(style==='푸시번트'?1.38:style==='희생번트'?.7:1):(1.27*bat+.207*p.speed/3.6)*(.36+.64*sweet);
 const bias=style==='당겨치기'?-.34:style==='밀어치기'?.34:0;
 const yaw=clamp((bunt?x*1.8+(style==='3루 번트'?-.55:style==='1루 번트'?.55:0):hand*(late*9.6+bias)+dx*1.65+p.x*.48),-1.38,1.38);
 const el=clamp((bunt?-.17:style==='어퍼스윙'?.53:style==='다운스윙'?-.16:power?.44:.235)+dz*3.8+late*.7,-.76,1.32);
 const b=ball(p.x,.03,p.h,v*Math.cos(el)*Math.sin(yaw),v*Math.cos(el)*Math.cos(yaw),v*Math.sin(el),clamp(110+dz*1040+(power?63:0),-170,340),-dx*420);
 // For a grounder near the chalk, check the baseline crossing. A fly is
 // judged at first landing, including the lateral drift from sidespin.
 let probe={...b},judge=.42;
 if(Math.abs(yaw)>.6){
  for(let i=1;i<=2160;i++){
   advance(probe);judge=i*dt;
   const travel=Math.hypot(probe.x,probe.y);
   if(probe.hr||probe.wall||probe.bounces&&travel>=27.43||
     Math.hypot(probe.vx,probe.vy,probe.vh)<.12||travel>126)break;
  }
 }
 return {b,sweet,v:Math.round(v*3.6),angle:Math.round(el*180/Math.PI),
  closeLine:Math.abs(yaw)>.665,judge,foul:Math.abs(yaw)>.6&&Math.abs(probe.x)>probe.y+.05};
}
function forecast(ball){
 const b={...ball},pts=[];
 for(let i=1;i<=2400;i++){
  advance(b);
  if(i%12===0||b.hr)pts.push({x:b.x,y:b.y,h:b.h,t:i*dt});
  if(b.hr||b.bounces&&hyp(b.vx,b.vy,b.vh)<.1)break;
 }
 return pts;
}
return {dt,bases,pitches,fence,clamp,ball,fly,advance,pitch,strike,forecast};
})();
if(typeof module!=='undefined')module.exports=Physics;

