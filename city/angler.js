// SPDX-License-Identifier: GPL-2.0-only
// Original reservoir simulation. Length in cm, mass in g, time in seconds.
(function(root){
'use strict';
// species, size range, body coefficient, activity by shore, bait and time,
// preferred depth, hook size and strength in a fight.
const species=[
 ['붕어',13,41,.021,[6,2,4,2],[6,4,2],1.1,1.4,1,.8],
 ['잉어',29,88,.017,[2,2,4,6],[6,3,1],1.4,3.2,2,1.35],
 ['향어',31,74,.022,[1,3,5,5],[6,2,1],.8,3.7,2,1.25],
 ['메기',27,91,.009,[2,5,1,5],[.2,4,6],5,3.9,2,1.15],
 ['동자개',12,34,.014,[2,6,4,3],[.4,6,4],3,2.6,0,.85],
 ['피라미',7,19,.012,[4,3,5,1],[3,5,.3],.1,.6,0,.6],
 ['누치',19,59,.013,[1,6,2,5],[4,5,1],.45,2.8,1,1],
 ['가물치',31,82,.011,[6,1,1,1],[.1,2,6],1.3,1.1,2,1.45]
];
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
// Signed float excursion (px, positive is down), probing strength over time,
// tempo and pull contour. Interpolate successive samples for smooth movement.
const patterns={
 '붕어':['천천히 올림',-10,[0,2,0,-1,-3,-2,0],1.9,[.8,1.4,.7,.45]],
 '잉어':['묵직하게 잠김',16,[0,1,2,3,4,1],3.6,[1.5,1.5,.9,.45,.55]],
 '향어':['두 번 누르고 잠김',13,[0,4,0,0,4,1,0],2.6,[.5,1.4,.5,1.3,.45]],
 '메기':['길게 끌고 감',15,[0,1,1,2,3,4],4.2,[.7,1.2,1.35,1,.55]],
 '동자개':['잘게 떨다 잠김',11,[0,3,0,3,0,3,0,3,0],1.15,[1.2,.4,1.45,.65]],
 '피라미':['짧고 빠른 당김',9,[0,2,0,-1,2,0,1,0,2,0],.84,[1.3,.45,1,.55]],
 '누치':['살짝 올렸다 잠김',12,[0,-1,-3,-2,0,2,1],2.1,[.5,.75,1,1.5,.4]],
 '가물치':['단숨에 깊이 잠김',17,[0,0,0,1,0,4,0],3.1,[1.6,1.15,.5,.4,.4,1.35,.55]]
};
const tips={
 '붕어':['짧게 두드린 뒤 당김',16,[0,4,0,0,5,1,0]],
 '잉어':['묵직하게 차고 나감',27,[0,1,3,3,5,8]],
 '향어':['두 차례 강한 당김',24,[0,7,2,0,8,4,2]],
 '메기':['천천히 조여 오는 원줄',21,[0,1,1,2,5,6]],
 '동자개':['잘게 치는 초릿대',15,[0,3,1,4,0,5,2,3,0]],
 '피라미':['빠르게 연타',13,[0,2,0,4,0,2,0,4,0,3,0]],
 '누치':['한 번 멎었다 당김',19,[0,5,3,0,0,2,6]],
 '가물치':['갑자기 강하게 휨',29,[0,0,1,2,0,0,7]]
};
function sample(points,ratio){
 const p=clamp(ratio,0,1)*(points.length-1),i=Math.floor(p);
 return points[i]+((points[i+1]??points[i])-points[i])*(p-i);
}
// Shared perspective for previews and final casts. Even at night the
// far bank (180,274) has a projected radius of only 675 pixels.
const edges=[0,240,330,420,500,575,650],metres=[0,4,5.5,7,24,42,60];
function project(value,input,output){
 const i=input.findIndex(v=>v>=value);
 if(i<0)return output.at(-1);
 return i?output[i-1]+(output[i]-output[i-1])*(value-input[i-1])/(input[i]-input[i-1]):0
}
function createAngler(random=Math.random){
 let timer,rod,catchData,stress,slack,pulse,tug,feints,pattern,bite;
 const s={method:0,spot:0,night:false,bait:0,line:1,hook:1,float:1,depth:1.5,
  poleLength:1,sinker:1,power:1,drag:1,x:490,y:316,cast,strike,tick,net,reset,preview};
 function reset(){
  Object.assign(s,{phase:'ready',tension:0,fish:'',length:0,weight:0,
   shortCast:false,lift:0,stamina:1,bottom:0,level:0,dip:0,biteStyle:'',wind:0,elapsed:0,pull:0,tailPhase:0,
   settled:false,tip:0,run:false,distance:0,castDistance:0,progress:0,remaining:100,message:'물 위를 눌러 채비를 던지세요.'});
  timer=stress=slack=pulse=tug=0;
  catchData=rod=null;
 }
 function lost(reason){s.phase='lost';s.message=reason;s.dip=s.pull=s.tip=0;s.run=false}
 function preview(x,y,ratio){
  const dx=clamp(x,180,780)-800,dy=clamp(y,242,395)-352,r=Math.hypot(dx,dy*330/96);
  const distance=Math.min(metres[4+s.power],project(r,edges,metres))*clamp(ratio,.25,1);
  const scale=project(distance,metres,edges)/r;
  const tx=clamp(800+dx*scale,180,780),ty=352+dy*scale;
  return {x:tx,y:ty,distance:project(Math.hypot(tx-800,(ty-352)*330/96),edges,metres),ratio}
 }
 function cast(x,y){
  if(s.phase!=='ready'||!Number.isFinite(x)||!Number.isFinite(y))return false;
  s.x=clamp(x,180,780);s.y=clamp(y,242,395);
  const choice=(n,k)=>clamp(Math.round(Number(n)||0),0,k);
  rod={pole:s.method===1,spot:choice(s.spot,3),bait:choice(s.bait,2),line:choice(s.line,2),
   hook:choice(s.hook,2),night:!!s.night};
  if(rod.pole)Object.assign(rod,{float:choice(s.float,2),depth:clamp(+s.depth||.5,.5,5),size:choice(s.poleLength,2)});
  else Object.assign(rod,{sinker:choice(s.sinker,2),force:choice(s.power,2)});
  // Common perspective, separate near-bank and open-water casting limits.
  const dx=s.x-800,dy=s.y-352,radius=Math.hypot(dx,dy*330/96);
  const reach=edges[rod.pole?1+rod.size:4+rod.force];
  if(radius>reach+1e-6){s.shortCast=true;s.x=800+dx*reach/radius;s.y=352+dy*reach/radius}
  s.castDistance=s.distance=project(Math.min(radius,reach),edges,metres);
  const bottom=clamp([1.4,2.3,2,3.8][rod.spot]+(320-s.y)/65+.4*Math.cos(s.x/57),.6,5);
  const level=rod.pole?Math.min(bottom,rod.depth):bottom;
  s.bottom=bottom;rod.target=level;
  rod.windBase=[.65,1.45,.9,1.8][rod.spot]*(rod.night?.65:1);
  rod.sinkTime=rod.pole?level/(1.4+.45*rod.float):level/(1.15+.54*rod.sinker)+s.distance*.009;
  const weights=species.map(f=>f[4][rod.spot]*f[5][rod.bait]*(rod.night?f[6]:1)/
    (1+1.6*Math.abs(f[7]-level))/(1+Math.abs(rod.hook-f[8])*1.4)*
    (f[8]===0?1.4-.35*rod.line:1));
  const total=weights.reduce((a,b)=>a+b,0);
  let r=random()*total;
  catchData=species.find((f,i)=>(r-=weights[i])<=0)||species[0];
  pattern=patterns[catchData[0]];
  bite=rod.pole?pattern:tips[catchData[0]];
  rod.delay=rod.sinkTime+1.3+random()*2.6+2/(1+total/25);
  if(rod.pole)rod.delay+=1.8*Math.max(0,rod.depth-bottom)+.55*Math.abs(rod.float-(level<1.4?0:level<3?1:2));
  else rod.delay+=.25*rod.sinker+.63*Math.max(0,rod.windBase-rod.sinker-.4);
  feints=random()<.35?2:1;
  s.phase='cast';s.message=!rod.pole?(s.shortCast?'투척 거리에 맞춰 봉돌을 던집니다.':'봉돌을 던지는 중입니다.'):s.shortCast?'민장대가 닿는 곳으로 당겨 던집니다.':'민장대 채비를 앞쪽에 내립니다.';return true;
 }
 function strike(){
  if(s.phase==='wait'||s.phase==='nibble'){
   lost(!rod.pole?'너무 일찍 챘습니다. 초릿대가 깊게 휠 때 채세요.':'너무 일찍 챘습니다. 찌가 크게 오르거나 잠길 때 채세요.');return false
  }
  if(s.phase!=='bite')return false;
  const [name,lo,hi,k]=catchData;
  s.fish=name;s.length=Math.round(lo+(hi-lo)*(.7*random()+.3*random()));
  s.weight=Math.round(k*s.length**3*(.9+.2*random()));
  rod.power=catchData[9]*(.75+.35*s.length/hi);
  s.phase='fight';s.tension=37;s.remaining=100;s.dip=s.tip=0;
  if(rod.pole){s.lift=.34;s.message='눌러 대를 세우고 놓아 낮추세요. 장력 30~70%를 유지하세요.';return true}
  s.message='릴을 감으세요. 장력이 높아지면 잠시 놓으세요.';return true;
 }
 function net(){
  if(s.phase!=='fight')return false;
  if(s.remaining>15){s.message='아직 멉니다. 남은 거리가 15% 이하면 뜰채를 쓰세요.';return false}
  s.phase='landed';s.remaining=0;s.tension=0;s.pull=s.dip=s.level=s.distance=s.tip=0;s.run=false;s.lift=0;
  s.message=s.fish+' '+s.length+'㎝를 낚았습니다!';return true;
 }
 // Fixed line: the angler trades rod elevation for spring pressure.
 // A flexed pole tires the fish. Lowering it gives the fish room to run
 // even after it has come near the bank. No line is reeled in.
 function poleFight(dt,raising,pull){
  s.lift=clamp(s.lift+dt*(raising?.69:-.78),0,1);
  const load=2+s.lift*(103-rod.line*2+pull*17);
  s.tension=clamp(s.tension+(load-s.tension)*(1-Math.exp(-dt*8)),0,100);
  stress=s.tension>92?stress+dt:0;
  slack=s.tension<9?slack+dt:0;
  if(s.tension>=100||stress>.48){lost('대를 너무 높이 세워 줄이 끊어졌습니다. 당길 때는 대를 낮추세요.');return}
  if(slack>1.32-.18*Math.abs(rod.hook-catchData[8])){lost('줄이 느슨해져 바늘이 빠졌습니다. 대를 조금 세우세요.');return}
  const pressure=clamp(1-Math.abs(s.tension-53)/37,0,1);
  s.stamina=clamp(s.stamina-dt*(pressure/(2.4+rod.power*2.6)-(s.tension<15?.07:0)),0,1);
  const reach=clamp(23+77*s.stamina-32*s.lift+6*s.pull,0,100);
  s.remaining+=(reach-s.remaining)*(1-Math.exp(-dt*3.6));
  s.level=Math.min(s.bottom,rod.target*(1-.8*s.lift)*(.4+.6*s.stamina));
  s.message=s.remaining<=15?'지금 뜰채를 쓰세요!':s.tension>70?'손을 놓아 대를 낮추세요.':
   s.tension<30?'눌러 대를 세우세요. 줄이 느슨해집니다.':
   s.stamina<.08?'힘이 빠졌습니다. 대를 조금 더 세워 가까이 끌어오세요.':
   '대의 탄력으로 버티세요. 장력 30~70%를 유지하세요.';
 }
 function fight(dt,reeling){
  pulse+=dt;
  if(!tug||pulse>=tug){pulse=0;tug=pattern[3]*(.85+.3*random())}
  const pull=rod.power*sample(pattern[4],pulse/tug)*(.7+.003*s.remaining);
  s.pull=clamp(pull/2.55,0,1);
  s.tailPhase+=dt*(5+12*s.pull+85/(s.length+12));
  if(rod.pole){poleFight(dt,reeling,pull);s.distance=s.castDistance*s.remaining/100;return}
  // A slipping clutch pays out line despite the handle turning.
  const drag=clamp(Math.round(+s.drag||0),0,2),limit=[52,78,105][drag];
  s.run=s.tension>=limit||(s.run&&s.tension>limit-13);
  const rate=s.run?-29:reeling?(14+pull*17)/(1+rod.line*.33):(-39+pull*9);
  s.tension=clamp(s.tension+dt*rate,0,100);
  if(s.tension>=100){lost('줄이 끊어졌습니다. 장력이 높아지면 릴을 놓으세요.');return}
  slack=s.tension<9?slack+dt:0;
  stress=s.tension>92?stress+dt:0;
  if(slack>1.6-.25*Math.abs(rod.hook-catchData[8])){lost('줄이 느슨해져 바늘이 빠졌습니다.');return}
  if(stress>.53){lost('물고기가 세게 몸부림쳐 바늘이 빠졌습니다.');return}
  const speed=s.run?pull*6:reeling?-(17+3*drag)/(.65+rod.power*.5+s.castDistance*.005):pull*1.6;
  s.remaining=clamp(s.remaining+speed*dt,0,100);s.distance=s.castDistance*s.remaining/100;
  s.level=Math.min(s.bottom,rod.target*s.remaining/100*(.85+.5*s.pull));
  s.message=s.remaining<=15?'지금 뜰채를 쓰세요!':s.run?'드랙이 풀립니다. 감기를 멈추고 버티세요.':s.tension>72?'릴을 놓아 장력을 낮추세요.':
   s.tension<20?'줄이 느슨합니다. 릴을 감으세요!':s.pull>.67&&s.tension>54?'강하게 버팁니다. 잠깐 릴을 놓으세요.':
   reeling?'끌어오는 중입니다.':'릴을 감으세요.';
 }
 function bottomBite(dt){
  rod.age+=dt;
  const sway=s.wind*.53*Math.sin(s.elapsed*4.4);
  if(s.phase==='wait'){
   const f=Math.min(1,rod.age/rod.sinkTime);
   s.level=rod.target*f;
   s.tip=Math.max(0,2+sway+4*(1-f));
   if(f===1&&!s.settled){
    s.settled=true;s.message='봉돌이 바닥에 닿았습니다. 초릿대를 지켜보세요.';
   }
  }else if(s.phase==='nibble'){
   s.tip=2+sway+sample(bite[2],rod.age/rod.duration)*(1.15-.16*rod.sinker);
  }else{
   s.tip=clamp(bite[1]*(.76+.24*clamp(rod.age/.25,0,1))+sway+1.2*Math.sin(rod.age*16),0,31);
  }
 }
 function floatBite(dt){
  rod.age+=dt;
  const wave=(.22+.18*s.wind)*(1.2-.24*rod.float)*Math.sin(4.2*s.elapsed+s.x/28);
  if(s.phase==='wait'){
   const fraction=s.settled?1:Math.min(1,rod.age/rod.sinkTime);
   s.level=rod.target*fraction;
   s.dip=wave+3*(1-fraction)*Math.cos(rod.age*11);
   if(fraction===1&&!s.settled){
    s.settled=true;
    s.message=rod.depth>s.bottom+.25?'미끼가 바닥에 닿았습니다. 수심을 조금 줄여도 됩니다.':
     rod.night?'야광 찌를 지켜보세요. 잔물결은 기다리세요.':'찌가 섰습니다. 작은 움직임은 기다리세요.';
   }
  }else if(s.phase==='nibble'){
   s.dip=wave+sample(pattern[2],rod.age/rod.duration)*(1.15-.15*rod.float);
  }else{
   const plunge=Math.min(1,rod.age/(pattern[1]<0?.48:.19));
   s.dip=wave+pattern[1]*(.66+.32*plunge)+.45*Math.sin(rod.age*13);
  }
 }
 function tick(dt,reeling=false){
  if(!Number.isFinite(dt)||dt<=0)return;
  while(dt>0){
   if(s.phase==='ready'||s.phase==='landed'||s.phase==='lost')return;
   const step=Math.min(dt,.025);dt-=step;
   s.elapsed+=step;
   s.wind=rod.windBase*(1+.28*Math.sin(s.elapsed*.83+s.x/90)+.12*Math.sin(2*s.elapsed));
   if(s.phase==='fight'){fight(step,reeling);continue}
   if(s.phase==='cast'){
    // The forward stroke takes the same time even on a long cast.
    const release=rod.pole?.27:.68, stroke=rod.pole?.24:.58;
    const flight=rod.pole?.32+.04*s.distance:.40+.021*s.distance;
    s.progress=s.elapsed<stroke?release*s.elapsed/stroke:Math.min(1,release+(1-release)*(s.elapsed-stroke)/flight);
    if(s.progress>=1){
     s.phase='wait';timer=rod.delay;rod.age=0;
     s.message=rod.pole?'미끼가 가라앉는 중입니다.':'봉돌이 바닥으로 내려갑니다.';
    }
    continue;
   }
   if(!['wait','nibble','bite'].includes(s.phase))return;
   const signal=rod.pole?floatBite:bottomBite;signal(step);timer-=step;if(timer>0)continue;
   if(s.phase==='wait'){
    rod.age=0;s.phase='nibble';timer=rod.duration=.85+random()*.65;
    s.biteStyle=bite[0];s.message=rod.pole?'찌가 움직입니다. 조금 더 기다리세요.':'초릿대가 떨립니다. 조금 더 기다리세요.';
   }else if(s.phase==='nibble'){
    if(--feints>0){s.phase='wait';s.biteStyle='';timer=.85;s.message=rod.pole?'찌가 다시 제자리로 돌아왔습니다.':'원줄이 다시 느슨해졌습니다.'}
    else{
     rod.age=0;s.phase='bite';timer=2.45-.16*(rod.pole?rod.float:rod.sinker)-.14*Math.abs(rod.hook-catchData[8]);
     signal(0);s.message=s.biteStyle+' · 지금 챔질하세요!';
    }
   }else lost('물고기가 미끼만 먹고 달아났습니다. 다음에는 조금 더 빨리 채세요.');
  }
 }
 reset();return s;
}
root.createAngler=createAngler;
if(typeof module!=='undefined')module.exports=createAngler;
})(globalThis);
