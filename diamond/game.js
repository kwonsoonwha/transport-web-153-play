'use strict';
const Game=(()=>{
const {dt,bases,pitches,pitch,fly,advance,strike,forecast,clamp}=Physics;
const rand=(x=1)=>(Math.random()*2-1)*x,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const defense=[[0,18.44],[0,-1],[19,22],[11,34],[-12,33],[-20,23],[-44,65],[0,83],[44,65]];
const fieldNames=['투수','포수','1루수','2루수','유격수','3루수','좌익수','중견수','우익수'];
const baseName=i=>i===4?'홈':i+'루';
const aiRates=[.72,1,1.2];
// Fictional season records are for the broadcast. All ratings below affect play.
const brands=[
 ['부산 볼츠','BOLTS','기동력과 내야 수비','#63ccff',[47,111,231]],
 ['서울 폭스','FOXES','장타와 강속구','#ff786a',[226,37,61]],
 ['대구 라이츠','LIGHTS','중심 타선의 한 방','#ffc14f',[245,147,15]],
 ['인천 웨이브','WAVE','빠른 발과 외야 송구','#51ebbf',[12,170,137]],
 ['광주 코멧츠','COMETS','정교한 타격과 연속 안타','#d69bff',[154,69,220]],
 ['대전 팔콘스','FALCONS','변화구와 제구력','#ff98c7',[222,51,135]]
];
// Every expansion roster has a full positional alignment, three starters,
// a power pinch hitter, a runner and a defensive replacement.
function makeClub(id,names,bat,arms){
 const list=names.split(' '),out=[],pos=[7,4,8,2,5,6,3,1,0,0,0,6,7,4];
 for(let i=0;i<14;i++){
  const no=1+(i*17+id*13)%89,hand=(i+id)%3===0?-1:1;
  if(i>=8&&i<=10){
   const a=arms[i-8];out.push([no,list[i],0,hand,136+id*6+i,1,40+id,36+i,46+i,70+i,a[0]-60,...a]);continue
  }
  const [con,pow,spd,gl,arm]=bat[i<8?i:i-3];
  out.push([no,list[i],pos[i],hand,110+Math.round(con*2.32),Math.max(1,Math.round((pow-42)*.78)),con,pow,spd,gl,arm])
 }
 return out
}
const expansion=[
 makeClub(2,'유재성 최정우 장한결 강우진 서동혁 이현찬 오세준 정우빈 노현수 문찬희 유한솔 박찬혁 김태민 임도현',
 [[81,64,92,88,82],[89,71,77,91,79],[84,94,63,76,94],[75,100,43,67,74],[79,95,56,71,89],[75,89,61,73,81],[74,58,72,87,78],[65,81,45,85,93],[68,99,45,66,85],[74,53,98,75,80],[79,55,86,98,86]],
 [[158,72,79,83,'3.24'],[146,88,91,82,'3.52'],[153,78,88,74,'3.13']]),
 makeClub(3,'차은호 안시완 문태경 신정훈 양재현 정유빈 이정빈 배하준 최기준 송지오 윤찬성 전민재 남태양 강건희',
 [[91,49,100,98,96],[87,50,97,96,91],[84,83,93,94,99],[73,94,64,80,75],[77,74,79,81,81],[79,58,99,98,97],[83,51,91,92,82],[62,59,65,92,95],[70,94,63,75,75],[75,47,100,90,76],[81,54,92,98,87]],
 [[154,81,84,86,'3.17'],[149,93,78,98,'3.28'],[141,96,97,74,'3.04']]),
 makeClub(4,'최우현 김예준 서민규 유태오 한서율 조준서 백시온 이상운 주동현 임명준 오시혁 김승현 양도윤 안재민',
 [[93,60,91,92,82],[99,52,81,90,84],[96,76,75,80,89],[85,92,50,77,72],[92,81,62,80,88],[89,72,78,83,80],[88,58,78,95,79],[77,56,49,91,96],[81,90,49,63,76],[87,45,96,80,72],[96,54,82,94,84]],
 [[151,89,82,87,'3.18'],[156,73,86,80,'3.65'],[145,96,92,94,'3.52']]),
 makeClub(5,'윤시후 이동규 신한울 최진수 서효준 김도건 백은찬 임주원 오태건 양한결 문성호 이주현 장재영 민성진',
 [[84,53,95,94,86],[88,46,84,97,89],[84,77,76,90,94],[75,93,58,80,71],[74,82,68,91,88],[80,69,82,89,87],[77,49,83,95,85],[70,59,55,99,100],[73,94,57,75,82],[77,42,99,93,79],[85,52,75,97,90]],
 [[149,97,100,94,'2.32'],[155,91,90,96,'2.68'],[145,100,98,87,'2.45']])
];
function appearance(id,slot,no,power,speed,fast,hand){
 const face=id*14+slot,art=face<42?face:(face*13+19)%42;
 const heavy=[1,17,20,24,29].includes(art);
 const height=(fast?180:170)+(no*5+slot*11+id*7)%(fast?16:22);
 const mass=face===34?83:clamp(Math.round((height-100)*.95+(power-speed)*.22+((slot*7+id*11)%13)+(+heavy)*14),66,115);
 // Match-day form must not change physical attributes or the default stance.
 const stance=power>=90?3:speed>=90?0:(no+id)%3;
 // Physical traits are stable across substitutions, form rolls and replays.
 const step=power>=90?3:speed>=94?0:(face+no)%6;
 const style=['짧은 스텝','발끝 찍기','레그 킥','넓은 스탠스','노 스텝','두 번 찍기'][step];
 const lift=[5,8,17,7,1,9][step]+(no%3)*.65;
 const start=[.40,.14,.09,.23,.34,.06][step]+(face%4)*.025;
 const throwHand=fast?hand:0;
 const form=fast?(slot-8+id)%3:0;
 const windup=fast?['와인드업','하이킥','세트 포지션'][form]:'';
 const windSeconds=[.78,.89,.68][form]+(no%5-2)*.012;
 return {club:id,face,art,height,mass,stance,style,step,lift,start,throwHand,motionType:form,windup,windSeconds,tall:height/181,build:clamp(.98+(mass-height+100)/92+(heavy?.06:0),.85,1.26)}
}
const clubs=[
 [
  [7,'한바람',7,1,327,6,89,54,99,93,80],
  [34,'류지환',4,-1,342,9,98,61,86,98,86],
  [21,'윤태준',8,1,318,28,90,86,77,84,96],
  [55,'강태산',2,-1,268,48,65,99,42,72,66],
  [12,'오재혁',5,1,289,32,76,91,58,79,89],
  [9,'박이든',6,1,302,17,83,73,82,74,74],
  [47,'최도윤',1,-1,254,15,68,71,49,91,98],
  [16,'정한결',3,1,276,4,78,46,91,96,78],
  [3,'백강호',0,1,148,1,42,38,53,70,95,157,68,76,82,'3.21'],
  [18,'유시온',0,-1,186,2,50,40,66,82,80,144,98,85,97,'2.97'],
  [29,'문서진',0,1,168,0,46,34,62,75,86,149,80,99,68,'3.12'],
  [30,'신유찬',6,1,276,33,72,96,55,67,78],
  [6,'조하늘',7,-1,284,3,79,42,100,83,72],
  [14,'배준영',4,1,305,8,91,59,83,97,93]
 ],[
  [11,'서준호',4,1,315,12,86,64,95,95,93],
  [4,'임찬우',3,-1,329,5,95,51,89,91,76],
  [27,'장현우',5,1,309,34,86,92,67,82,87],
  [44,'고대웅',6,-1,282,43,71,97,48,62,85],
  [25,'민건우',2,1,297,25,80,85,57,86,71],
  [8,'남시후',8,-1,273,20,74,79,81,81,99],
  [23,'조승재',7,1,288,7,81,55,97,97,89],
  [2,'황인호',1,1,245,13,65,68,54,96,88],
  [17,'이도경',0,-1,173,1,49,43,56,78,90,152,86,89,88,'2.83'],
  [38,'신지혁',0,1,136,0,36,41,51,67,98,160,61,72,71,'3.65'],
  [61,'하선우',0,1,201,3,55,48,64,85,79,142,97,98,95,'3.09'],
  [50,'김태오',6,-1,265,35,68,98,50,69,82],
  [15,'이강우',4,1,270,6,76,48,99,84,80],
  [13,'이솔',3,-1,312,9,91,64,76,93,89]
 ]
].concat(expansion).map((team,id)=>team.map(([no,name,pos,hand,avg,hr,contact,power,speed,glove,arm,fast,control,spin,stamina,era],slot)=>
 Object.freeze({no,name,pos,...appearance(id,slot,no,power,speed,fast,hand),stealing:clamp(Math.round(speed*.71+contact*.29+no%11-5),35,99),
  accuracy:clamp(Math.round(glove*.67+arm*.33+no%9-4),40,99),position:fieldNames[pos],hand,avg:'.'+avg,hr,contact,power,speed,glove,arm,fast,control,spin,stamina,era})));
const runSpeed=p=>7.25+(p.speed-75)*.041;
const coverSpeed=f=>7.78+(f.player.speed-75)*.022+(f.player.glove-80)*.014;
class Match{
 // Both the line-up and reserve list point at the same game-day player cards.
 initClubs(starters){
  this.book={};this.used=new Set();this.rng=this.replay?()=>.99:Math.random;
  this.cards=this.order.map((id,team)=>clubs[id].map(p=>{
   const form=this.practice||this.replay?0:Math.floor(this.rng()*7)-3;
   const a={...p,team,form};
   for(const k of ['contact','power','glove','arm','speed','stealing','accuracy','control','spin'])if(a[k])a[k]=clamp(a[k]+form,25,100);
   a.error=+(clamp(.55+(100-a.glove)*.083,.5,7)).toFixed(1);
   this.book[p.name]={team,pa:0,ab:0,h:0,hr:0,bb:0,k:0,r:0,rbi:0,sb:0,cs:0,e:0,po:0,pk:0,wp:0,pb:0,pitches:0,so:0,sf:0,sh:0,dp:0};
   return a
  }));
  this.teams=this.cards.map((list,i)=>[...list.slice(0,8),list[starters[i]]?.fast?list[starters[i]]:list[8]]);
  this.teams.flat().forEach(p=>this.used.add(p.name));
  this.strategy={bat:'기본',run:'직접',lead:'보통',pitch:'기본',shift:'기본',relay:'자동'};
  this.tried=0;this.log=[];this.note='';this.nextSub=null;
 }
 entry(p){return this.book[p.name]}
 get reserves(){return this.cards[0].filter(p=>!this.used.has(p.name))}
 get canSub(){return !this.practice&&['ready','change'].includes(this.state)}
 changePlayer(team,slot,sub){
  const old=this.teams[team][slot];
  if(!sub||sub.team!==team||this.used.has(sub.name)||!old)return false;
  if(slot===8&&!sub.fast){
   const relief=this.cards[team].find(p=>p.fast&&!this.used.has(p.name));
   if(!relief)return false;
   this.nextSub=relief
  }
  this.used.add(sub.name);
  const incoming={...sub,pos:old.pos,position:old.position};
  this.teams[team][slot]=incoming;
  if(team===this.side)this.bags.forEach((p,i)=>{if(p?.name===old.name)this.put(i+1,incoming)});
  if(slot===8&&sub.fast){this.counts[team]=0;this.sequence=[];if(this.nextSub===sub)this.nextSub=null}
  if(team!==this.side){
   const f=this.f[old.pos];f.player=incoming;f.name=old.position+' '+incoming.name
  }
  this.note=old.name+' → '+sub.name;this.log.unshift(this.note);
  return true
 }
 substitute(role,name){
  if(!this.canSub)return false;
  const sub=this.reserves.find(p=>p.name===name);
  let slot=role==='투수'?8:role==='타자'?this.line[0]:this.teams[0].indexOf(this.bags[Number(role)-1]);
  if(!sub||slot<0||!!sub.fast!==(role==='투수')||this.side!==Number(role==='투수'))return false;
  return this.changePlayer(0,slot,sub)
 }
 positionField(){
  const style=this.side?this.strategy.shift:'기본';
  this.f.forEach((f,i)=>{
   if(i<2)return;
   [f.x,f.y]=defense[i];
   if(style==='전진'&&i<=5){f.y-=6;f.x*=.84}
   if(style==='장타 경계'&&i>=6)f.y+=9;
   if(style==='당겨치기 시프트'&&i!==2&&i!==5)f.x-=this.hand*(i>=6?10:5);
   if(style==='번트 경계'&&(i===2||i===5)){f.x*=.64;f.y*=.59}
  })
 }
 get lead(){
  return this.side?this.cpuLead:this.strategy.lead==='과감'?5.65:this.strategy.lead==='짧게'?1.8:3.35
 }
 get stealFrom(){
  if(this.practice)return 0;
  if(this.loaded[2]&&(!this.loaded[0]||this.loaded[1]||this.strategy.run==='스퀴즈'||this.strategy.run==='홈스틸'))return 3;
  if(this.loaded[1]&&!this.loaded[2])return 2;
  return this.loaded[0]&&!this.loaded[1]?1:0
 }
 breakAway(from){
  if(!from||this.steal||!this.loaded[from-1])return;
  const player=this.occupant(from),skill=player.stealing;
  const planned=from===3&&this.state==='ready'&&this.strategy.run==='홈스틸';
  const early=!planned&&this.t<this.jumpOpens-(skill-75)*.001;
  const clean=planned||!early&&this.t<this.jumpCloses+(skill-75)*.001;
  // Start at the lead already visible on the diamond. A bad read costs
  // time, never metres. A planned steal of home risks a real pickoff.
  this.steal={from,player,base:from+1,start:this.time+(early?.49:0),lead:this.lead,early,clean,
   spd:this.breakSpeed(player,clean)};
  if(from===2&&this.loaded[0]&&(this.side?this.rng()<.3:this.strategy.run==='더블스틸'))this.steal.trail=this.occupant(1);
  this.fx('break',clean?1:0)
 }
 pickoff(base){
  if(this.state!=='ready'||!this.loaded[base-1]||this.tried>=2)return false;
  const lead=this.steal?.from===base?this.stealDistance:this.lead;
  this.steal=null;
  this.tried++;
  const runner=this.occupant(base),p=this.f[0],f=this.f[[0,2,3,5][base]];
  const [x,y]=bases[base];
  this.field=true;this.phase('field');this.picking=base;
  this.hit={v:0,angle:0};this.ball=Physics.ball(p.x,p.y,1.35,0,0,0,0,0);
  this.active=this.pick=p;this.takeSpot={...this.ball};
  this.coverBases();this.cover[base]=f;
  for(let i=1;i<=4;i++)if(i!==base&&this.cover[i]===f)this.cover[i]=null;

  this.runners=[{start:base,slideLead:lead,pos:base+lead/27.43,to:base,player:runner,spd:runSpeed(runner)}];
  this.backDelay=.15+(80-runner.stealing)*.003+this.rng()*.24;
  this.queue=base;this.send();
  const canCatchAt=Math.hypot(f.x-x,f.y-y)/coverSpeed(f);
  this.pass.at=Math.max(.28,this.pass.at-.16,canCatchAt-this.pass.duration+.025);
  if(this.rng()<(100-p.player.accuracy)*.0006){
   this.pass.wild=true;this.pass.pocket.x+=3.7
  }
  this.event='견제!';this.fx('break');return true
 }
 retreat(d){
  const r=this.runners[0],s=this.pass,b=this.ball,f=s.receiver;
  const [x,y]=s.end,distBag=Math.hypot(x-f.x,y-f.y);
  const k=distBag>0?Math.min(1,coverSpeed(f)*d/distBag):1;f.travel+=k*distBag;f.dir=Math.atan2(x-f.x,y-f.y);f.x+=(x-f.x)*k;f.y+=(y-f.y)*k;f.run=k===1?0:this.t;
  if(this.t>this.backDelay)r.pos=Math.max(r.to,r.pos-r.spd*d/27.43);
  if(this.t<s.at)Object.assign(b,this.handoff());
  else{
   if(!s.released){s.released=true;this.fx('throw')}
   const t=clamp((this.t-s.at)/s.duration,0,1);
   for(const key of ['x','y','h'])b[key]=s.start[key]+(s.pocket[key]-s.start[key])*t;
   b.h+=4.905*s.duration*s.duration*t*(1-t);
   if(t>=1){
    if(s.wild||!this.atBag(s)){this.picking=0;this.loosePlay='견제 악송구';r.to=r.start+1;this.missedThrow(s);return}
    if(!this.receiving){s.receivedAt=this.t;this.fx('mitt');this.receiving=true;this.tagRunner=r}
    if(!this.tagInReach((r.pos-r.to)*27.43))return;
    const caught=r.pos>r.to+.001;
    if(caught){this.put(r.start,null);this.entry(this.pitcher).pk++;this.entry(f.player).po++}
    this.last=r.player.name+'  ·  '+baseName(r.start)+' 귀루';
    this.finish(caught?'견제사':'귀루 성공',false,+caught)
   }
  }
 }
 scoreBook(label,done,out){
  if(this.practice)return;
  const h=this.entry(this.batter),p=this.entry(this.pitcher);
  if(done){
   h.pa++;
   if(this.walkSteal||['볼넷','고의사구'].includes(label))h.bb++;
   else if(this.sacFly||label==='희생플라이')h.sf++;
   else if(label==='희생번트'||label==='스퀴즈')h.sh++;
   else if(label!=='몸에 맞는 공')h.ab++;
   if(this.s>=3||label.includes('삼진')){h.k++;p.so++}
   if(this.baseHit||label==='홈런'){h.h++;if(label==='홈런'||label==='장내 홈런')h.hr++}
   if(!this.errors&&!this.stealPlay&&!this.loosePlay&&(this.turns<2||this.sacFly))h.rbi+=this.scored
  }
  if(this.turns>=2)for(const p of new Set([...this.participants,this.pass?.receiver?.player||this.active.player]))this.entry(p).dp++;
  if(done||out||this.event||this.stealPlay||this.picking)this.log.unshift(this.inning+'회'+(this.bottom?'말':'초')+'  '+(this.stealPlay?this.steal.player.name:this.picking?this.runners[0].player.name:this.batter.name)+'  '+label+(this.scored?'  +'+this.scored:''))
 }
 grantFirst(label){
  // The award extends only through the unbroken chain from first.
  // A steal beyond that chain is still live on ball four.
  const free=this.loaded.indexOf(false),chain=free<0?3:free;
  const live=label==='볼넷'&&this.steal&&this.steal.from>chain;
  const legs=[];
  for(let start=3;start>=0;start--){
   if(start&&!this.loaded[start-1]||live&&start===this.steal.from)continue;
   const player=start?this.occupant(start):this.batter;
   const lead=start?this.breakDistance(start):0;
   const back=start>chain;
   const running=this.steal&&(this.steal.from===start||start===1&&this.steal.trail);
   const spd=runSpeed(player)*(back?.58:.81);
   legs.push({player,start,pos:start+lead/27.43,to:back?start:start+1,back,spd,
    delay:running?0:start?.12+.036*(player.no%4):label==='몸에 맞는 공'?.16:.32,
    box:start?0:-this.hand*2.8,protected:true,pivotPhase:0,gait:running?1:0,waiting:!running})
  }
  if(live){
   this.walkSteal=true;this.throwDown(label);
   this.runners.push(...legs.map(r=>({...r,waiting:false,gait:1})));
   return
  }
  this.award=label;this.steal=null;this.hit={foul:false};this.field=true;
  this.phase('award');this.runners=legs;
  const [pitcher,catcher]=this.f;
  if(label==='볼넷'){
   // A relaxed return to the mound uses the same hands and arc as a throw.
   this.pick=catcher;catcher.dir=0;this.takeSpot={...this.ball};
   const start={x:catcher.x-.31,y:catcher.y+.64,h:1.68};
   const pocket={x:pitcher.x+.26,y:pitcher.y-.84,h:1.06};
   this.pass={at:.71,duration:dist(start,pocket)/21.5,start,pocket,end:[pitcher.x,pitcher.y],
    angle:0,thrower:catcher,receiver:pitcher,released:false,returning:true}
  }else if(label==='고의사구'){
   this.pick=pitcher;this.take=-1;
   this.ball=Physics.ball(pitcher.x,pitcher.y,1.25,0,0,0,0,0);
   this.takeSpot={...this.ball}
  }
 }
 awardStep(d){
  const s=this.pass,b=this.ball;
  if(s){
   if(this.t<s.at)Object.assign(b,this.handoff());
   else if(!this.receiving){
    if(!s.released){s.released=true;this.fx('throw',.54)}
    const u=clamp((this.t-s.at)/s.duration,0,1);
    for(const k of ['x','y','h'])b[k]=s.start[k]+(s.pocket[k]-s.start[k])*u;
    b.h+=4.905*s.duration*s.duration*u*(1-u);
    if(u===1&&this.expectedGlove&&dist(s.receiver,b)<1.68){
     this.receiving=true;s.receivedAt=this.t;this.fx('tossCatch',.63)
    }
   }else if(this.t-s.receivedAt>.18){
    this.pick=s.receiver;this.pass=null;this.receiving=false;
    this.take=this.t;this.takeSpot={...b};this.pivot={fielder:this.pick,at:this.t}
   }
  }else if(this.pick)Object.assign(b,this.handoff());
  else{
   const hops=b.bounces;advance(b,d);
   if(hops!==b.bounces)this.fx('bounce',.42)
  }
  // Give the batter and the scoring runner their own lane past the plate.
  const clear=(f,x,y)=>{
   const dx=x-f.x,dy=y-f.y,l=Math.hypot(dx,dy);
   const step=Math.min(l,d*4.3);
   if(l>.001){
    f.x+=dx*step/l;f.y+=dy*step/l;f.dir=Math.atan2(dx,dy);f.travel+=step;f.run=this.t
   }else f.run=0
  };
  if(this.t>(this.award==='볼넷'?1.03:0))clear(this.f[1],-3.6,-3.1);
  for(const i of [2,5]){
   const f=this.f[i];
   if(Math.abs(f.x)>16&&f.y<25.7)clear(f,i===5?-17.5:22,25.5)
  }
  this.facePlay(d);
  let moving=false;
  for(const r of this.runners){
   if(r.touch!=null)continue;
   const age=this.t-r.delay,remaining=Math.abs(r.to-r.pos)*27.43;
   r.waiting=age<0;
   if(r.back)r.pivotPhase=clamp((age+.09)/.32,0,1);
   const accel=r.delay===0?1:clamp(age/.32,0,1);
   r.gait=accel*(r.to===4?1:clamp(Math.sqrt(remaining/1.7),.28,1));
   const step=r.spd*r.gait*d;
   if(remaining>step){
    r.pos+=Math.sign(r.to-r.pos)*step/27.43;moving=true;continue
   }
   r.pos=r.tag=r.to;r.touch=this.t;r.safe=true;
   this.fx('bagStep',r.to===4?.9:.47,Math.sign(bases[r.to][0])*.4);
   if(r.to===4){this.scored++;this.score[this.side]++;this.entry(r.player).r++}
  }
  if(moving)return;
  this.clearBases();
  for(const r of this.runners)if(r.to<4)this.put(r.to,r.player);
  this.last=this.batter.name+'  ·  1루 출루';
  this.finish(this.award,true)
 }

 losePitch(kind,third){
  this.loosePlay=kind;this.event=kind;this.field=true;this.phase('field');
  this.entry(kind==='폭투'?this.pitcher:this.f[1].player)[kind==='폭투'?'wp':'pb']++;
  this.hit={v:0,angle:0};this.pick=null;this.rushedK=third;
  this.runners=[];
  for(let i=3;i>=1;i--)if(this.loaded[i-1]){
   const p=this.occupant(i);
   this.runners.push({start:i,to:i+1,pos:i+this.breakDistance(i)/27.43,player:p,spd:runSpeed(p)})
  }
  if(third&&(!this.loaded[0]||this.outs===2)){
   this.runners.push({start:0,pos:0,to:1,player:this.batter,spd:runSpeed(this.batter)});this.event='낫아웃 · '+kind
  }else if(third)this.outs++;
  // Continue the deflection without resetting its height or velocity.
  this.missBase=4;this.trackLoose()
 }
 catchRisk(a){
  if(this.practice||this.errors||this.loosePlay||this.stealPlay||this.picking)return false;
  const hard=this.hit.v>155?1.5:1,range=a.dive>0?2.1:1;
  return this.rng()<a.player.error*.01*hard*range
 }
 muff(a){
  const b=this.ball;
  this.errorCall=this.event=b.bounces?'알까기!':'포구 실책';this.errors++;this.entry(a.player).e++;
  this.missBase=this.suggestion;this.looseAt=this.t;this.recoverAt=this.t+.55;
  b.vx=b.vx*.56+2;b.vy=Math.max(5,b.vy*.58);b.vh=-1.5;b.h=Math.max(.13,b.h);b.bounces++;
  this.queue=0;this.trackLoose();this.fx('bounce',.95)
 }
 cutTo(a,base,distToBase){
  if(this.errors||this.cutDone||distToBase<44||this.stealPlay||this.picking||(this.turns&&(!this.tagPlay||this.pivot))||this.loosePlay)return false;
  const mode=this.side?this.strategy.relay:'자동';
  if(mode==='직송'||(mode==='자동'&&(this.tagPlay||distToBase<64)))return false;
  const [x,y]=bases[base];
  const rank=f=>Math.hypot(f.x-(a.x+x)/2,f.y-(a.y+y)/2);
  const options=this.f.filter(f=>f&&f!==a&&f!==this.cover[base]&&f.i!==1&&f!==this.extraCover?.f&&f.dive<=0&&dist(a,f)>8&&Math.hypot(f.x-x,f.y-y)>7);
  const free=options.filter(f=>!this.cover.includes(f)&&rank(f)<=distToBase*.42);
  const f=(free.length?free:options).sort((l,r)=>rank(l)-rank(r))[0];
  if(!f||rank(f)>distToBase*.48)return false;
  this.cutDone=true;this.cut=f;f.run=0;
  for(let i=1;i<=4;i++)if(this.cover[i]===f)this.cover[i]=null;
  if(!this.errors)this.event='중계  ·  '+f.player.name+' → '+baseName(base);
  return true
 }
 transfer(f,base){
  const old=this.pass;
  this.pivot={fielder:f,at:this.t,base:this.playBase,relay:!!this.cut,carry:!!this.carry,
   angle:old?.angle??f.dir,tag:!!this.tagRunner,pocket:{x:this.ball.x,y:this.ball.y,h:this.ball.h}};
  f.run=0;f.dive=0;
  this.active=this.pick=f;this.take=this.t;this.takeSpot={x:this.ball.x,y:this.ball.y,h:this.ball.h};
  this.path=[];this.tagRunner=this.pass=this.cut=this.carry=null;this.receiving=this.dove=false;
  if(this.pivot.relay){
   if(this.nextThrow>0&&bases[this.nextThrow])base=this.nextThrow;
   this.nextThrow=0;
   this.event=f.player.name+' 중계 포구  →  '+baseName(base)
  }
  this.coverBases();this.queue=base;this.send()
 }
 // Airborne balls have a separate base-running phase. Each runner owns
 // their original bag until they actually retouch it and take the next one.
 get flyLive(){
  return this.state==='field'&&this.outs<2&&this.skyBall&&!this.hit.foul&&!this.tagPlay&&!this.pick&&!this.missBase&&!this.ball.bounces&&!this.ball.wall&&!this.ball.hr
 }
 get runnerControl(){
  return this.state==='field'&&!this.side&&(this.flyLive||this.tagPlay)
 }
 runnerInput(key,x,y){
  const base=Math.hypot(x,y)<.4?0:Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:0);
  const chosen=this.runners.filter(r=>r.start&&(!base||r.start===base)&&!r.out&&!r.safe);
  if(!chosen.length)return;
  const go=key==='fire';
  for(const r of chosen){
   if(!this.tagPlay){
    r.breakEarly=go;r.stay=!go;r.back=false;
    if(!go)r.react=0;
   }else{
    if(!this.waitTag&&r.cancelled)continue;
    if(!go&&r.cleared&&r.pos>r.start)r.cancelled=true;
    r.go=go;
    if(key==='bomb')r.react=0
   }
  }
  if(this.waitTag){this.waitTag=base?Math.max(1.25,this.waitTag):.78;this.resolveOrder()}
  if(this.tagPlay&&!this.waitTag)this.resolveOrder();
  this.fx('select')
 }
 // Keep an out batter available for animation only. Base decisions
 // and the scorebook continue to use the active runners exclusively.
 get drawRunners(){
  const list=[...this.runners,...this.retired];
  if(this.flyExit)list.push(this.flyExit);
  return list
 }
 flyCaught(a){
  this.caught=true;this.participants.push(a.player);this.entry(a.player).po++;
  if(this.outs>=2||!this.runners.some(r=>r.start))return this.finish(this.infieldFly?'인필드 플라이':'플라이 아웃',true,1);
  const batter=this.runners.find(r=>!r.start);
  if(batter)this.flyExit={...batter,outAt:this.t,deadBase:Math.ceil(batter.pos)};
  this.runners=this.runners.filter(r=>r.start);
  this.tagPlay=true;this.caught=false;this.turns=1;this.outs++;
  this.tagOuts=[];this.tagSent=new Set();this.tagStart=this.t;
  for(const r of this.runners){
   const target=bases[r.start+1],depth=Math.hypot(a.x-target[0],a.y-target[1]);
   r.to=r.start;r.tag=r.touch=null;r.back=false;
   r.cleared=r.pos<=r.start+.000001;
   r.react=r.stay?0:r.breakEarly?.34:.08;
   r.go=this.side?depth>92-(r.player.speed-75)*.44&&!r.breakEarly:this.tagChoice==='도전'&&!r.stay;
   r.cancelled=false
  }
  this.event=this.infieldFly?'인필드 플라이':'플라이 아웃';
  if(this.side||this.tagChoice==='도전')this.tagUp();
  else{this.waitTag=2.1;this.event=this.infieldFly?"인필드 플라이 · 주루 선택":"포구!  태그업 선택"}
 }
 resolveOrder(){
  // The front runner must vacate the destination. Cancel a trailing
  // advance if the front runner turns back before committing.
  let occupied=5;
  for(const r of this.runners){
   if(r.out)continue;
   if(r.safe){occupied=r.pos;continue}
   const advance=r.go&&!r.cancelled&&r.start+1<occupied;
   if(!this.waitTag&&!advance&&r.cleared&&r.pos>r.start)r.cancelled=true;
   r.blocked=r.go&&!advance;
   r.to=r.start+(advance?1:0);
   occupied=r.to
  }
 }
 tagTarget(){
  const candidates=[];
  for(const r of this.runners){
   if(r.safe||r.out)continue;
   const remaining=Math.abs(r.pos-r.start)*27.43/r.spd;
   const eta=n=>Math.hypot(this.pick.x-bases[n][0],this.pick.y-bases[n][1])/33+.48;
   if(!r.cleared&&remaining+r.react>eta(r.start)-.12)candidates.push({base:r.start,priority:10+remaining});
   if(r.cancelled&&r.pos>r.start)candidates.push({base:r.start,priority:5});
   if(r.to>r.start)candidates.push({base:r.to,priority:r.to+(r.to===4?1:0)});
  }
  return candidates.filter(q=>!this.tagSent.has(q.base)).sort((a,b)=>b.priority-a.priority)[0]?.base||0
 }
 tagUp(){
  this.waitTag=0;this.tagStart=this.t;this.take=this.t;this.resolveOrder();
  const advancing=this.runners.filter(r=>r.to>r.start);
  const returning=this.runners.some(r=>!r.cleared);
  this.event=advancing.length>1?advancing.length+'명 동시 태그업':advancing.length?'태그업!':returning?'귀루 중':this.event;
  if(!advancing.length&&!returning)return this.endFly();
  const base=this.queue>0?this.queue:this.tagTarget();
  if(base){this.queue=base;this.send()}
 }
 flyFeet(d){
  for(const r of this.runners){
   if(!r.start)continue;
   const stride=r.spd*d/27.43;
   // Hold a short lead on a liner. On a high arc, get back on the bag.
   if(!this.tagPlay){
    const lead=r.breakEarly?.975:r.stay?0:this.t<.46?.09:0;
    r.pos+=clamp(r.start+lead-r.pos,-stride,stride);
    r.back=r.pos>r.start+lead+.0001;
    r.waiting=Math.abs(r.pos-r.start-lead)<.0001;
    continue
   }
   if(r.out||r.safe)continue;
   if(!r.cleared||r.cancelled){
    if(r.react>0){r.react-=d;continue}
    r.pos=Math.max(r.start,r.pos-stride);
    if(r.pos===r.start){r.cleared=true;r.retouch=this.t}
   }else if(r.to>r.start){
    const accel=clamp((this.t-(r.retouch??this.tagStart))*3.4,0,1);
    const ahead=this.runners.find(f=>!f.out&&f.start===r.to);
    const limit=ahead&&ahead.pos<r.to+.04?r.to-.04:r.to;
    r.pos=Math.min(limit,r.pos+stride*accel);
    if(r.pos>=r.to){r.touch=this.t;r.tag=r.to;r.safe=true}
   }
   r.back=!r.cleared||r.cancelled;
   r.waiting=r.safe||r.pos===r.start&&r.to===r.start;
  }
 }
 get flyMoving(){
  return this.runners.some(r=>!r.out&&!r.safe&&(!r.cleared||r.pos!==r.to))
 }
 flyReceive(){
  const s=this.carry?{base:this.carry.base,receiver:this.carry.holder}:this.pass,n=s.base;
  const appeal=this.runners.find(r=>!r.out&&!r.cleared&&r.start===n);
  const live=this.runners.find(r=>!r.out&&!r.safe&&r.cleared&&r.to===n&&r.pos!==r.to);
  const r=appeal||live;
  if(r){
   const left=Math.abs(n-r.pos)*27.43;
   if(!appeal){
    this.tagRunner=r;
    if(!this.tagInReach(left))return
   }
   r.out=true;r.appeal=!!appeal;r.outAt=this.t;
   this.tagOuts.push(r);this.turns++;this.outs++;this.gap=left/r.spd;
   this.event=baseName(n)+(appeal?' 귀루 아웃':' 태그 아웃');
   this.entry(s.receiver.player).po++;this.participants.push(s.receiver.player);
   if(this.outs===3)return this.endFly();
   this.fx('out')
  }
  this.tagSent.add(n);
  const f=s.receiver;
  const prior=this.pick;this.pick=f;
  const target=this.nextThrow&&!this.tagSent.has(this.nextThrow)?this.nextThrow:this.tagTarget();
  this.pick=prior;this.nextThrow=0;
  if(target&&this.flyMoving){this.transfer(f,target);return}
  if(!this.flyMoving)return this.endFly();
  this.tagRunner=null
 }
 endFly(){
  const last=this.tagOuts.at(-1);
  this.clearBases();this.scored=0;
  for(const r of this.runners){
   if(r.out)continue;
   if(r.safe&&r.tag===4){
    if(this.outs<3||r.touch<last.outAt){this.scored++;this.score[this.side]++;this.entry(r.player).r++}
   }else if(this.outs<3)this.put(r.safe?r.tag:r.start,r.player)
  }
  this.sacFly=!!this.scored&&!this.infieldFly;
  this.last=this.runners.map(r=>r.start+'루 '+(r.out?r.appeal?'귀루 아웃':'태그 아웃':r.safe?'→ '+baseName(r.tag):r.retouch||r.breakEarly?'귀루':'대기')).join(' · ');
  const label=this.turns===3?'삼중살!':this.turns===2?'병살!':this.sacFly?'희생플라이':this.infieldFly?'인필드 플라이':this.runners.some(r=>r.safe)?'태그업':'플라이 아웃';
  this.finish(label,true)
 }
 continueTurn(out,base){
  if(!out||this.stealPlay||this.loosePlay&&!this.rushedK||this.tagPlay||this.outs>=2)return false;
  const f=this.receiver;
  if(!f)return false;
  const follow=this.runners.filter(r=>r!==out&&!r.back&&r.start<out.start&&r.pos<r.start+1&&this.forced(r,r.start+1));
  // Putting out a trailing runner cancels the force ahead. A return
  // throw can still beat the lead runner, but now requires a real tag.
  const live=this.runners.filter(r=>r!==out&&!r.back&&r.to>r.pos+.00001&&r.pos<4);
  const target=r=>Math.min(r.to,Math.floor(r.pos)+1);
  const selected=this.nextThrow&&live.find(r=>target(r)===this.nextThrow&&this.nextThrow!==base);
  const extra=live.find(r=>{
   const n=target(r);
   if(n===base||n<2||r.start<=out.start||this.loosePlay)return false;
   const [x,y]=bases[n];
   const distance=Math.hypot(x-f.x,y-f.y);
   const eta=.34+Math.max(.14,(distance-1.85)/(32+(f.player.arm-80)*.185))+.095;
   return (n-r.pos)*27.43/r.spd>eta-.15
  });
  const next=selected||follow[0]||extra;
  if(!next)return false;
  const n=target(next);
  this.participants.push(this.pick.player,f.player);this.turns++;this.outs++;this.entry(f.player).po++;
  out.outAt=this.t;out.deadBase=base;
  this.retired.push(out);this.runners=this.runners.filter(r=>r!==out);
  this.event=(this.turns===1?'병살':'삼중살')+' 도전  ·  '+baseName(n)+(this.forced(next,n)?'':' 태그');
  this.nextThrow=0;this.fx('out');this.transfer(f,n);return true
 }
 static get clubs(){return clubs}
 get batter(){return this.teams[this.side][this.line[this.side]]}
 get pitcher(){return this.teams[1-this.side][8]}
 get fatigue(){
  if(this.practice)return 0;
  const limit=this.pitcher.stamina*(this.innings/9);
  return clamp((this.counts[1-this.side]/limit-.6)/.65,0,1)
 }
 occupant(base){
  // Replays that seed a base without a prior plate appearance use the preceding hitter.
  return this.bags[base-1]||this.teams[this.side][(this.line[this.side]+9-base)%9]
 }
 clearBases(){this.loaded.fill(false);this.bags.fill(null)}
 put(base,player){this.loaded[base-1]=!!player;this.bags[base-1]=player}
 constructor(innings,level,fx=()=>{},starters=[8,8],training=0,replay=false,order=[0,1],first=0){
  this.order=order.slice();this.first=innings?first:0;this.paceMode=this.breakMode=0;this.buntMode="기본 번트";
  this.replay=replay;
  this.practice=!innings;this.initClubs(starters);
  this.bags=[null,null,null];this.counts=[0,0];
  this.fx=fx;this.innings=innings;this.practice=!innings;this.level=level;this.rate=aiRates[level];
  this.score=[0,0];this.side=this.first;this.inning=1;this.line=[innings?0:training,0];this.outs=this.s=this.b=0;this.loaded=[false,false,false];this.type=0;this.sequence=[];this.time=0;this.stats=[0,0,0];this.reset();
 }
 phase(s){this.state=s;this.t=0}
 reset(){
  this.bodyHit=null;this.award=null;this.walkSteal=false;this.flyExit=null;this.pivot=null;this.arrivals=null;this.follow={x:0,y:12,zoom:6.25};this.carry=null;this.infieldAction=false;this.extraCover=null;this.support=[];this.skyBall=this.sacFly=false;this.tagOuts=[];this.picking=0;this.waitTag=0;this.tagPlay=this.tagRequest=this.cutDone=this.infieldFly=this.rushedK=false;
  this.tagChoice='자동';this.participants=[];this.retired=[];this.turns=this.nextThrow=this.recoverAt=this.baseHit=0;
  this.cut=null;this.loosePlay=this.event=this.spill='';this.cpuLead=2.65+this.rng()*3.4;
  this.phase('ready');this.last='';this.x=this.dx=this.dh=0;this.h=1;this.setFeet();this.swing=0;this.swingT=-1;this.ball=this.p=this.hit=this.pass=null;
  this.f=defense.map(([x,y],i)=>{
   const player=this.teams[1-this.side].find(p=>p.pos===i);
   return {x,y,i,player,travel:0,name:fieldNames[i]+' '+player.name,run:0,dir:Math.PI,dive:0}
  });
  this.positionField();this.active=null;this.runners=[];this.landing=null;this.path=[];this.field=false;this.plan=0;this.pick=null;this.queue=0;this.caught=false;
  this.plateTime=0;this.outOnPlay=false;this.mittPoint=null;this.received=false;this.returned=false;this.gap=null;this.callTime=0;this.cover=null;this.motion=0;
  this.takeSpot=null;this.caughtAt=null;this.take=0;this.scored=0;this.dove=false;this.receiving=false;this.tagRunner=null;this.missBase=0;this.errors=0;this.errorCall='';this.looseAt=0;this.holdRunners=false;this.steal=null;this.stealPlay=false;
 }
 get leadBase(){return this.side?0:this.stealFrom}
 breakSpeed(player,clean){
  return (clean?8.48:7.82)+(player.speed-75)*.036+(player.stealing-75)*.012
 }
 breakDistance(base){
  const s=this.steal;
  if(!s||base!==s.from&&!(base===1&&s.trail))return this.lead;
  const runner=this.runners.find(r=>r.start===base);
  if(runner)return (runner.pos-base)*27.43;
  const p=base===s.from?s.player:s.trail;
  const elapsed=Math.max(0,(this.bodyHit?.at??this.time)-s.start),ramp=(s.clean?.22:.36)+(75-p.stealing)*.002;
  const travel=elapsed<ramp?.5*elapsed*elapsed/ramp:elapsed-.5*ramp;
  return Math.min(27.43,s.lead+travel*this.breakSpeed(p,s.clean))
 }
 get stealDistance(){return this.steal?this.breakDistance(this.steal.from):this.lead}
 get hand(){return this.batter.hand}
 get returnPitch(){return !this.field&&this.received&&!this.spill&&this.state==='result'&&this.outs<3}
 get fieldTime(){return this.state==='result'||this.state==='end'?this.motion:this.t}
 get focusPlay(){
  if(this.nearPlay||this.award)return 'flight';
  if(this.cut||this.picking||this.waitTag||!this.field||!this.active||this.hit.foul||this.ball.hr)return '';
  if(this.missBase&&!this.pick&&this.fieldTime-this.looseAt<.36)return '';
  if(this.tagPlay&&this.pass&&this.runners.some(r=>!r.out&&r.start===this.pass.base&&!r.cleared&&r.pos-r.start>.15))return 'flight';
  if(this.tagRunner&&Math.abs(this.playBase-this.tagRunner.pos)*27.43>4)return 'flight';
  if(this.pass){
   const left=this.pass.at+this.pass.duration-this.fieldTime;
   if(left<Math.min(.33,this.pass.duration*.52)&&this.atBag(this.pass))return 'bag';
   if(this.fieldTime>this.pass.at+.09)return 'flight';
  }
  if(this.pick)return 'grab';
  return this.ball.h<3.9&&dist(this.active,this.ball)<6.6?'approach':''
 }
 // Advance the visible turn on simulation ticks, including in replays.
 // Never feed this angle back into movement, throw targets or rulings.
 facePlay(d){
  const b=this.ball,s=this.pass;
  for(const f of this.f){
   if(!f)continue;
   const dx=b.x-f.x,dy=b.y-f.y;
   let target=Math.atan2(dx,-dy);
   const run=f.run&&this.fieldTime-f.run<.09;
   if(s?.thrower===f)target=Math.PI-s.angle;
   else if(f===s?.receiver&&!s.wild)target=-s.angle;
   else if(f===this.pick||run&&(f!==this.active||dx*dx+dy*dy>8))target=Math.PI-f.dir;
   const yaw=f.poseYaw??Math.atan2(-f.x,f.y);
   const delta=target-yaw;
   const step=d*(13.4+(f.player.glove-75)*.025);
   f.poseYaw=yaw+clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-step,step)
  }
 }
 // Ball ownership changes only when glove and throwing hand meet.
 handoff(){
  const a=this.pick,s=this.pass,t=this.fieldTime;
  const point=(u,h,w)=>({x:a.x+Math.cos(a.dir)*w-Math.sin(a.dir)*u,y:a.y+Math.sin(a.dir)*w+Math.cos(a.dir)*u,h});
  const blend=(p,q,z)=>{z=clamp(z,0,1);z*=z*(3-2*z);return {x:p.x+(q.x-p.x)*z,y:p.y+(q.y-p.y)*z,h:p.h+(q.h-p.h)*z}};
  const chest=point(-.09,1.28,.37),cock=point(.52,1.68,-.34);
  const lift=blend(this.takeSpot,chest,(t-this.take-.045)/(this.dove?.39:.19));
  if(!s||t<=s.at-.25)return lift;
  if(t<s.at-.112)return blend(lift,cock,(t-s.at+.25)/.138);
  const v=clamp((t-s.at+.112)/.112,0,1),p=blend(cock,s.start,v);
  p.h+=.24*Math.sin(v*Math.PI);return p
 }
 static get brands(){return brands}
 get bottom(){return this.side!==this.first}
 get kit(){return this.order[this.side]}
 get pitchBoost(){
  const p=this.pitcher,i=this.strategy.pitch==='피치아웃'?0:this.type;
  const effort=((this.state==='ready'?.83:this.meter)-.6)*11;
  return Math.round((p.fast-151)*(i?.72:1)+effort-7*this.fatigue+(this.strategy.pitch==='전력투구'?5:this.strategy.pitch==='퀵모션'?-4:0)+[0,4,-7,-14][this.paceMode])
 }
 get velocity(){return pitches[this.strategy.pitch==='피치아웃'?0:this.type][1]+this.pitchBoost}
 get movement(){return (1+(this.pitcher.spin-80)*.012-this.fatigue*.18)*[1,1.34,.68][this.breakMode]}
 get paceName(){return ['기본','강속','완급','저속'][this.paceMode]}
 get breakName(){return ['기본','크게','작게'][this.breakMode]}
 get batStyle(){return this.strategy.bat.includes('번트')?'기본':this.strategy.bat}
 get buntStyle(){return this.strategy.bat.includes('번트')?this.strategy.bat:this.buntMode}
 technique(key,x,y){
  const ready=this.state==='ready'||this.state==='charge';
  const rotate=(arr,v)=>arr[(arr.indexOf(v)+1)%arr.length];
  if(key==='cover'&&this.side&&!this.stealPlay&&!this.picking&&this.state==='field'&&!this.pass&&!this.pick&&this.cover&&!this.hit.foul){
   const n=Math.hypot(x,y)<.4?this.suggestion:Math.abs(x)>Math.abs(y)?(x>0?1:3):y>0?2:4;
   if(!bases[n])return;const [u,v]=bases[n];
   const old=this.cover[n];
   const options=this.f.filter(f=>f!==this.active&&f!==this.cut&&f!==old&&!this.cover.includes(f))
    .sort((a,b)=>Math.hypot(a.x-u,a.y-v)/coverSpeed(a)-Math.hypot(b.x-u,b.y-v)/coverSpeed(b));
   const helper=options[0];
   if(!helper)return;
   if(this.extraCover)this.extraCover.f.run=0;this.extraCover={base:n,f:helper};
   this.support=this.support.filter(job=>job.f!==helper);
   this.event=baseName(n)+' 추가 커버 · '+helper.player.name
  }else if(ready&&this.side){
   if(key==='pace')this.paceMode=(this.paceMode+1)%4;
   else if(key==='spin')this.breakMode=(this.breakMode+1)%3;
   else if(key==='cover'&&this.side){
    this.strategy.shift=rotate(['기본','전진','장타 경계','번트 경계','당겨치기 시프트'],this.strategy.shift);this.positionField()
   }else return
  }else if(!this.side&&!this.swing&&['ready','pitch','wind'].includes(this.state)){
   if(key==='pace')this.strategy.bat=rotate(['기본','밀어치기','당겨치기','어퍼스윙','다운스윙','커트'],this.batStyle);
   else if(key==='spin'){this.buntMode=rotate(['기본 번트','1루 번트','3루 번트','희생번트','푸시번트'],this.buntStyle);if(this.strategy.bat.includes('번트'))this.strategy.bat='기본'}
   else return
  }else return;
  this.fx('select')
 }
 setPitch(){
  let i=this.practice?this.type:Math.floor(Math.random()*pitches.length),x=rand(.23),h=1+rand(.34);
  if(this.practice){x=rand(.13);h=1+rand(.15)}
  else if(Math.random()<.28){if(Math.random()<.5)x=Math.sign(x)*(.27+Math.random()*.15);else h+=Math.sign(h-1)*.37}
  const p=this.pitcher,tired=this.fatigue,scatter=1+(80-p.control)*.022+tired*.82;
  if(this.side){
   i=this.type;let e=(.022+.1*Math.abs(this.meter-.83)+(this.paceMode===1?.026:0)+(this.breakMode===1?.021:0))*scatter;
   x=this.x+rand(e);h=this.h+rand(e);this.sequence.push([i,x,h]);if(this.sequence.length>4)this.sequence.shift();
  }
  if(!this.side&&!this.practice){x+=rand(.078)*scatter;h+=rand(.11)*scatter}
  const manualBoost=this.side?this.pitchBoost:0;
  const style=this.side?this.strategy.pitch:'기본';
  if(style==='피치아웃'){x=this.hand*.62;h=1.28;i=0;this.strategy.pitch='기본'}
  this.pitchStyle=style;
  if(style==='전력투구'){x+=rand(.055)*scatter;h+=rand(.069)*scatter}
  const effort=this.side?(this.meter-.6)*11:this.practice?0:rand(4);
  const boost=Math.round((p.fast-151)*(i ? .72 : 1)+effort-7*tired+(style==='전력투구'?5:style==='퀵모션'?-4:0));
  const manual=this.side||this.practice;
  const speedMod=this.side?manualBoost:boost+(this.practice?[0,4,-7,-14][this.paceMode]:0);
  const release={arm:p.throwHand,x:-p.throwHand*.26*p.build,h:1.85*p.tall};
  this.p=pitch(i,x,h,speedMod,manual?this.movement:1+(p.spin-80)*.012-tired*.18,release);
  if(!this.practice){this.entry(p).pitches++;this.counts[1-this.side]+=(style==='전력투구'?2:1)+(this.side&&this.paceMode===1?.45:0)}
  this.jumpAt=0;
  if(this.side&&this.stealFrom&&this.rng()<.06+this.occupant(this.stealFrom).stealing*.0015)this.jumpAt=this.jumpOpens+.02+this.rng()*.36;
  if(!this.side&&this.stealFrom&&['히트앤런','더블스틸','홈스틸','스퀴즈'].includes(this.strategy.run)){
   if(this.strategy.run==='히트앤런'||this.strategy.run==='더블스틸'&&this.stealFrom===2&&this.loaded[0]||['홈스틸','스퀴즈'].includes(this.strategy.run)&&this.stealFrom===3)this.jumpAt=this.jumpOpens+.04
  }
  this.phase('wind');
 }
 press(key,x=0,y=0){
  if(this.arrivals)return;
  if(['pace','spin','cover'].includes(key))return this.technique(key,x,y);
  const z=key==='fire',alt=key==='swap',c=key==='bomb';
  if(!z&&!alt&&!c)return;
  if(this.picking&&this.state==='field'&&!this.side&&alt){this.backDelay=0;return}
  if(this.state==='wind'&&c&&this.leadBase&&!this.steal){this.breakAway(this.leadBase);return}
  if(this.state==='ready'&&this.side&&c&&this.loaded.some(Boolean)){
   const b=Math.abs(x)+Math.abs(y)<.4?this.loaded.lastIndexOf(true)+1:Math.abs(x)>Math.abs(y)?(x>0?1:3):2;
   if(this.pickoff(b))return
  }
  if(this.state==='ready'&&(this.side||this.practice)){
   if(alt){this.type=(this.type+1)%pitches.length;this.fx('select')}
   if(this.side&&z)this.phase('charge');
   if(c){this.x=0;this.h=1}
  }else if(this.state==='charge'&&z)this.setPitch();
  else if(!this.side&&this.state==='pitch'&&!this.swing){
   this.swing=z?1:alt?2:3;this.swingT=this.t;this.ax=this.x;this.ah=this.h;this.fx('swish');
  }else if(this.state==='field'&&!this.hit.foul&&!this.stealPlay&&!this.picking){
   if(!this.side){
    if(this.runnerControl){this.runnerInput(key,x,y);return}
    if(this.tagPlay||!this.runners.length||this.retired.some(r=>r.start===0))return;
    const batter=this.runners.at(-1);

    if(c&&!this.pass){
     for(const r of this.runners)if(r.start>0&&!this.forced(r,r.start+1)&&r.pos<r.start+1){r.back=true;r.to=r.start}
     this.holdRunners=true;return
    }
    if(z&&batter.to<4&&!this.pass&&batter.pos>=batter.to-1){
     this.holdRunners=false;this.plan=batter.to;this.fx('select');this.destinations()
    }
    if(alt){this.holdRunners=true;this.plan=0;this.destinations();this.fx('select')}
   }else if((this.pass||this.carry)&&z){
    this.nextThrow=this.cut&&Math.hypot(x,y)<.4?0:Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:4);
    if(this.cut){
     this.event=this.cut.player.name+' 중계  →  '+baseName(this.nextThrow||this.playBase);
     this.fx('select')
    }
   }else if(!this.pass&&!this.carry){
    if(z){
     this.queue=Math.abs(x)+Math.abs(y)<.4?-1:Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:4);
     if(this.pick)this.send();
    }
    if(alt&&!this.pick&&!this.active.dive){this.active.dive=.72;this.fx('swish')}
    if(c&&!this.pick){
     const old=this.active;old.run=old.dive=0;
     this.active=this.f.filter(a=>a&&a!==old).sort((a,b)=>dist(a,this.target)-dist(b,this.target))[0];
     this.coverBases();
     this.fx('select');
    }
   }
  }
 }
 get windTime(){return this.replay?.78:this.side&&this.pitchStyle==='퀵모션'?.56:this.pitcher.windSeconds}
 get jumpOpens(){return this.replay?.28:this.windTime*[.32,.26,.38][this.pitcher.motionType]}
 get jumpCloses(){return this.replay?.54:this.windTime*[.67,.69,.63][this.pitcher.motionType]}
 get jumpCue(){return this.state==='wind'&&this.t>=this.jumpOpens&&this.t<this.jumpCloses}
 get meter(){return .5-.5*Math.cos(this.t*5.5)}
 // Time available in the same scaled seconds as the live input clock.
 // A swing started too late must continue past the plate on a miss.
 get swingLead(){return this.swing>0?(this.p.t-this.swingT)/this.scale:0}
 get swingSpan(){
  const lead=this.swingLead,power=this.swing===2,bunt=this.swing===3;
  if(lead<((power||bunt)?.055:.04)||lead>.25)return power?.134:bunt?.14:.108;
  return bunt?Math.min(lead,.14):lead
 }
 get remaining(){return this.p?(this.p.t-this.t)/this.scale:0}
 get scale(){return this.practice?.44:[.51,.60,.73][this.level]}
 get isStrike(){return Math.abs(this.p.x)<=.25&&Math.abs(this.p.h-1)<=.374}
 // Lateral adjustments are alternating steps in the batter's own frame.
 // A committed step lands before another foot can leave the ground.
 setFeet(){
  const target=this.x*this.hand*54;
  this.feet={at:[target,target],moving:-1,from:0,to:0,age:0,lift:0,hip:target}
 }
 adjustFeet(){
  const f=this.feet,target=this.x*this.hand*54;
  if(f.moving<0){
   const toward=target>(f.at[0]+f.at[1])*.5?1:0;
   const n=Math.abs(target-f.at[1-toward])>Math.abs(target-f.at[toward])+1?1-toward:toward;
   const delta=target-f.at[n],speed=Math.abs(this.dx);
   if(Math.abs(delta)>(speed>.18?3.6:1.35)){
    f.moving=n;f.from=f.at[n];f.age=0;
    const advance=this.dx*this.hand*3.3;
    f.to=clamp(target+advance,-26.46,26.46);
    f.duration=clamp(.073+Math.abs(delta)*.002,.076,.11)
   }
  }
  if(f.moving>=0){
   const t=Math.min(1,(f.age+=dt)/f.duration);
   f.at[f.moving]=f.from+(f.to-f.from)*t*t*(3-2*t);
   f.lift=4*t*(1-t)*Math.min(6,Math.abs(f.to-f.from)*.72);
   if(t===1)f.moving=-1
  }
  const middle=(f.at[0]+f.at[1])*.5;
  f.hip=middle+clamp(target-middle,-5.5,5.5)*.68
 }
 step(input,opt){
  if(this.state==='end')return;
  const {x,y}=input;
  let pace=this.state==='pitch'?this.scale:this.state==='field'&&this.t<.16?.56:1;
  if(opt.cinema!==false&&this.state==='field'){
   const f=this.focusPlay;
   if(f==='bag')pace=.54;
   if(f==='grab')pace=.79;
   if(f==='approach')pace=.66;
   if(this.nearPlay){
    if(this.waitTag)pace=1;
    else if(this.runners.some(r=>r.slide&&!r.slide.touch)||this.carry||this.receiving)pace=.51;
    else if(this.pick&&!this.pass?.released)pace=.68;
    else if(this.pass&&this.pass.at+this.pass.duration-this.t<.28)pace=.61;
    else if(!this.pick&&dist(this.active,this.ball)<4.5)pace=this.follow.deep&&this.ball.h<1&&dist(this.active,this.ball)>1.65?1:.72
   }
  }
  if(this.arrivals)pace=opt.cinema!==false&&this.t-this.arrivals.at<.18?.62:1;
  const d=dt*pace;
  this.time+=dt;this.t+=d;
  if(['ready','charge','wind','pitch'].includes(this.state)&&!this.swing&&(!this.side||!this.p)){
   let gain=this.side?.86:1.18;
   this.dx+=(x*gain*opt.sx/100-this.dx)*Math.min(1,dt*(x?19*opt.acc:24*opt.brake)/100);
   this.dh+=(y*gain*opt.sy/100-this.dh)*Math.min(1,dt*(y?19*opt.acc:24*opt.brake)/100);
   this.x=clamp(this.x+this.dx*dt,-.49,.49);this.h=clamp(this.h+this.dh*dt,.38,1.62);
   if(!this.side)this.adjustFeet()
  }
  switch(this.state){
   case 'ready':
    if(!this.side&&!this.steal&&this.strategy.run==='홈스틸'&&this.leadBase===3&&this.t>=1.625)this.breakAway(3);
    if(!this.side&&this.t>(this.practice?.63:this.loaded.some(Boolean)?1.85:1.25)){
     if(!this.tried&&this.loaded.some(Boolean)&&this.rng()<(this.lead>5?.33:.055)){this.pickoff(this.leadBase||this.loaded.lastIndexOf(true)+1);break}
     this.setPitch()
    }break;
   case 'charge':if(this.t>1.13)this.setPitch();break;
   case 'wind':
    if(this.jumpAt&&this.t>=this.jumpAt&&!this.steal)this.breakAway(this.stealFrom);
    if(this.t>=this.windTime){this.ball={...this.p.start};this.phase('pitch');this.fx('pitch',this.p.index,this.p.x)}break;
   case 'pitch':{
    const b=this.ball,px=b.x,py=b.y,ph=b.h;
    fly(b,d);
    if(this.side&&!this.swing&&this.remaining<=.127){
     let n=this.sequence.filter(([i,x,h])=>i===this.p.index&&Math.hypot(x-this.p.x,h-this.p.h)<.18).length;
     let bat=this.isStrike?(.81+.05*this.s):(Math.abs(this.p.x)>.34||Math.abs(this.p.h-1)>.49?.09:.39);
     if(Math.random()<bat){
      let error=(1.14+Math.abs(this.p.x)*.72+Math.abs(this.p.h-1)*.42-.15*n)/this.rate;
      this.swing=Math.random()<.29+(this.batter.power-75)*.008?2:1;this.swingT=this.t;this.ax=this.p.x+rand(.215)*error;this.ah=this.p.h+rand(.174)*error;
      this.cpuLate=rand(.088)*error;this.fx('swish');
     }else this.swing=-1;
    }
    if(b.y<=0){
     const u=py/(py-b.y);
     if(this.swing<=0&&this.checkBody(px+(b.x-px)*u,ph+(b.h-ph)*u))break;
     this.contact()
    }
    break
   }
   case 'recoil':{
    const hops=this.ball.bounces;
    advance(this.ball,d*.68);
    if(this.ball.bounces!==hops)this.fx('bounce',.42);
    if(this.t>=.76)this.grantFirst('몸에 맞는 공');
    break
   }
   case 'receive':
    if(!this.received){
     fly(this.ball,d*.14);
     if(this.ball.y<=-.59){
      this.received=true;this.mittTime=this.t;
      const outside=Math.abs(this.p.x)>.46||this.p.h<.48||this.p.h>1.58;
      if(!this.practice&&(this.loaded.some(Boolean)||this.s===2&&(this.swing>0||this.isStrike))&&(this.s<2||this.outs<2||!this.steal)&&this.b!==3){
       const risk=this.pitchStyle==='피치아웃'?.002:outside?.075+this.fatigue*.12+(100-this.pitcher.control)*.002:this.f[1].player.error*.004;
       if(this.rng()<risk)this.spill=outside?'폭투':'포일'
      }
      if(!this.spill)this.fx('mitt',1,clamp(this.ball.x*1.5,-.75,.75));
      else Object.assign(this.ball,{vx:Math.sign(this.ball.x||1)*6,vy:-12,vh:-2,top:0,side:0});
     }
    }else if(this.spill){
     const hops=this.ball.bounces;
     this.rollLoose(this.ball,d*.14);
     if(this.ball.bounces>hops)this.fx('bounce',.7)
    }
    if(this.t>.245)this.callPitch();
    break;
   case 'impact':if(this.t>=.144){this.phase('field');this.field=true}break;
   case 'award':this.awardStep(d);break;
   case 'field':this.play(d,x,y);this.facePlay(d);this.watchRunners(d);this.trackPlay(d);break;
   case 'result':
    if(this.returnPitch&&!this.returned&&this.t>=.85){
     this.returned=true;this.fx('tossCatch',.63)
    }
    if(this.t>this.hold)this.next();break;
   case 'change':if(this.t>1.65)this.reset();break;
  }
 }
 // Intersect the pitch at the plate in the batter's local pose. These
 // capsules use the same stance and projection in both graphics modes.
 checkBody(x,h){
  if(x*this.hand>=-.25||this.isStrike||this.swing>0)return false;
  const p=this.batter,size=93*p.tall,shift=this.side?0:this.feet.hip;
  const u=(91-shift+84*x*this.hand)/size,v=(9+68*h)/size;
  const aim=this.side?0:clamp((this.h-1)/.62,-1,1);
  const waist=.839-.048*p.stance+.066*aim+.013*Math.sin(this.time*(3.18+.22*(p.face%6))+p.face*.68);
  const hip=.035+.06*aim,foot=.189+.021*p.stance+(this.side?0:(this.feet.at[1]-shift)/size);
  const intersects=(a,b,c,d,r)=>{
   const dx=c-a,dy=d-b,k=clamp(((u-a)*dx+(v-b)*dy)/(dx*dx+dy*dy),0,1);
   return Math.hypot(u-a-k*dx,v-b-k*dy)<=r+6/size
  };
  const knee=foot+.085;
  const part=intersects(hip,waist-.065,hip+.065,waist+.33,.169*p.build)?'body':
   intersects(hip+.105,waist+.29,.216,1.23-.043*p.stance+.048*aim,.094)?'arm':
   intersects(hip,waist-.054,knee,.502,.115)||intersects(knee,.502,foot,.169,.086)?'leg':null;
  if(!part)return false;
  const b=this.ball,speed=Math.hypot(b.vx,b.vy,b.vh);
  this.bodyHit={part,x,h,at:this.time};
  Object.assign(b,{x,h,y:0,vx:this.hand*speed*(part==='leg'?.056:.076),vy:speed*.046,
   vh:part==='leg'?.54:-1.56,top:0,side:0});
  this.phase('recoil');this.fx('bodyHit',clamp(speed/40,.6,1.2),-this.hand*.48);
  return true
 }
 contact(){
  let late=this.side?this.cpuLate:(this.swingT-this.p.t)/this.scale+(this.swing===2?.134:.108);
  const style=this.side?'기본':this.swing===3?this.buntStyle:this.batStyle;
  let hit=this.swing>0&&this.swingLead>=this.swingSpan&&strike(this.p,this.ax,this.ah,late,this.swing,this.hand,this.batter,style);
  this.plateTime=this.t;
  if(this.practice)this.stats[0]++;
  if(!hit){
   // Predict the pocket from the same post-plate integration as the ball.
   // The actual catch and spill roll still occur only at the mitt plane.
   const pocket={...this.ball};
   for(let n=0;n<60&&pocket.y>-.59;n++)fly(pocket,dt*.14);
   this.mittPoint={x:pocket.x,h:pocket.h,y:pocket.y,startY:this.ball.y};
   this.phase('receive');return
  }
  if(hit.foul)this.steal=null;
  this.hit=hit;this.ball=hit.b;this.fx(hit.foul?'foul':this.swing===3?'bunt':'crack',hit.sweet,Math.sign(hit.b.vx)*.28);
  this.phase('impact');
  if(hit.foul){
   this.runners.push({start:0,pos:0,to:1,spd:6.6});
   for(let i=0;i<3;i++)if(this.loaded[i])this.runners.push({start:i+1,pos:i+1,to:i+1,spd:0});
   return
  }
  this.stats[1]++;this.planField();
 }
 callPitch(){
   const late=this.side?this.cpuLate:(this.swingT-this.p.t)/this.scale+(this.swing===2?.134:.108);
   if(this.swing>0||this.isStrike){
    this.s++;this.last=this.swing>0?this.swingLead<this.swingSpan?'늦음':Math.abs(late)>.08?late>0?'늦음':'빠름':'코스 빗나감':'지켜본 공';
    if(this.spill)return this.losePitch(this.spill,this.s===3);
    if(this.s===3){
     if(!this.steal||this.outs===2)return this.finish('삼진',true,1);
     this.outs++;this.steal.strikeout=true;return this.throwDown('삼진')
    }
    if(this.steal)return this.throwDown(this.swing>0?'헛스윙':'스트라이크');
    return this.finish(this.swing>0?'헛스윙':'스트라이크');
   }
   if(++this.b===4){
    return this.grantFirst('볼넷')
   }
   if(this.spill&&this.loaded.some(Boolean))return this.losePitch(this.spill,false);
   if(this.steal)return this.throwDown('볼');
   this.finish('볼')
 }
 throwDown(call){
  // The pitch count has already been updated. Keep this batter at the plate.
  const r=this.steal,distRun=this.stealDistance;
  this.stealPlay=true;r.call=call;
  this.phase('field');this.field=true;
  this.runners=[{player:r.player,start:r.from,pos:r.from+distRun/27.43,to:r.base,spd:r.spd}];
  if(distRun>=27.43)Object.assign(this.runners[0],{tag:r.base,touch:0});
  if(r.trail)this.runners.push({player:r.trail,start:1,pos:1+this.breakDistance(1)/27.43,to:2,spd:this.breakSpeed(r.trail,r.clean)});
  this.hit={v:0,angle:0,foul:false};
  this.pick=this.active=this.f[1];this.take=0;
  this.takeSpot={x:this.ball.x,y:this.ball.y,h:Math.max(.1,this.ball.h)};
  this.coverBases();this.queue=r.base;
  if(r.base===4){
   this.startCarry(4);this.carry.ready=.19+(100-this.pick.player.glove)*.002;
   this.fx('steal',1);return
  }
  this.send();
  if(this.side&&this.pitchStyle==='피치아웃')this.pass.at-=.18;
  // Throwing from the crouch costs time, especially across the body.
  this.pass.at+=(r.base===3?.34:.075)+.12*Math.abs(this.p.x)+.13*Math.abs(this.p.h-1);
  this.fx('steal',1)
 }
 // Read the hit once. The nearest free outfielder takes the backup angle.
 // The opposite corner shades towards the gap without abandoning its side.
 assignBackup(){
  this.support=[];
  if(this.hit.foul||this.target.y<25)return;
  const depth=Math.max(1,Math.hypot(this.target.x,this.target.y));
  const ux=this.target.x/depth,uy=this.target.y/depth;
  const behind=Math.min(depth+10,Physics.fence(Math.atan2(ux,uy))-3);
  // The middle infielder without a bag gets into the throwing lane
  // before the ball is fielded. The assigned bag defenders stay put.
  if(this.follow.deep&&depth>62&&(!this.side||this.strategy.relay!=='직송')){
   const f=this.f.find(f=>f&&(f.i===3||f.i===4)&&f!==this.active&&!this.cover.includes(f));
   if(f){
    const goal=clamp(depth*.5,42,57);
    this.support.push({f,x:ux*goal,y:uy*goal,start:.32+(96-f.player.glove)*.004,
     rate:.93,cutoff:true})
   }
  }
  const out=this.f.slice(6).filter(f=>f!==this.active&&!this.cover.includes(f))
   .sort((l,r)=>dist(l,this.target)-dist(r,this.target));
  for(const [j,f] of out.entries()){
   const u=behind*ux-f.x,v=behind*uy-f.y;
   const ratio=Math.min(1,(j?8:31)/Math.max(.1,Math.hypot(u,v)));
   this.support.push({f,x:f.x+u*ratio,y:f.y+v*ratio,
    start:.22+(96-f.player.glove)*.003+j*.12,rate:j?.55:.9})
  }
 }
 helpField(d){
  const extra=this.extraCover;
  if(extra&&extra.f!==this.active&&!this.cover.includes(extra.f)&&extra.f!==this.cut){
   const f=extra.f,[x,y]=bases[extra.base],u=x-f.x,v=y-f.y,len=Math.hypot(u,v);
   const other=this.cover[extra.base],room=other&&Math.hypot(x-other.x,y-other.y)<.4?2.1:0;
   const distance=Math.min(coverSpeed(f)*d,Math.max(0,len-room));
   f.run=0;
   if(distance>0){f.x+=distance*u/len;f.y+=distance*v/len;f.dir=Math.atan2(u,v);f.run=this.t;f.travel+=distance}
  }
  for(const job of this.support){
   const f=job.f;
   if(f===this.active||f===this.cut||this.cover.includes(f))continue;
   f.run=0;
   if(this.t<job.start||this.pick||this.missBase)continue;
   const u=job.x-f.x,v=job.y-f.y,l=Math.hypot(u,v);
   if(l<.08)continue;
   const delta=Math.min(coverSpeed(f)*d*job.rate,l);
   f.x+=u*delta/l;f.y+=v*delta/l;f.travel+=delta;f.dir=Math.atan2(u,v);f.run=this.t
  }
 }
 planField(){
  this.loadedBefore=this.loaded.some(Boolean);this.fore=forecast(this.ball);
  this.landing=this.fore.find(pt=>pt.h<.23&&pt.t>.1)||this.fore.at(-1);
  this.target=this.landing;
  let best=999;
  for(const a of this.f){
   for(const pt of this.fore){
    if(pt.h>2.2)continue;
    let arrive=dist(a,pt)/coverSpeed(a)+.17-(a.player.glove-80)*.002;
    if(arrive<=pt.t||pt===this.fore.at(-1)){
     let rank=Math.max(pt.t,arrive)+arrive*.07;
     if(rank<best){this.active=a;this.target=pt;best=rank}
     break
    }
   }
  }
  this.active??=this.f[this.ball.vx>4?8:this.ball.vx< -4?6:7];
  this.infieldAction=this.active.i<=5||this.target.y<44;
  this.follow.deep=!this.infieldAction&&!this.hit.foul;
  this.coverBases();this.assignBackup();
  for(let i=3;i>=0;i--)if(!i||this.loaded[i-1]){
   const player=i?this.occupant(i):this.batter;
   const moving=this.steal&&(this.steal.from===i||i===1&&this.steal.trail);
   this.runners.push({player,start:i,pos:i+(moving?this.breakDistance(i)/27.43:0),to:i+1,spd:runSpeed(player)})
  }
  this.infieldFly=this.outs<2&&this.loaded[0]&&this.loaded[1]&&this.swing!==3&&this.hit.angle>48&&this.active.i<=5&&this.landing.y<40&&this.landing.t>2;
  this.skyBall=this.loadedBefore&&this.outs<2&&(this.landing.t>.55||this.hit.angle>5);
  if(this.skyBall)for(const r of this.runners)if(r.start){
   r.breakEarly=this.steal?.from===r.start||!!(this.steal?.trail&&r.start===1)||!!(this.side&&this.hit.angle<22&&this.rng()<.28);
   r.stay=false
  }
  if(this.infieldFly)this.event='인필드 플라이';
  this.destinations();
 } 
 destinations(){
  for(let r of this.runners)r.to=Math.min(4,Math.max(Math.ceil(r.pos-.00001),r.start+1+this.plan));
 }
 get suggestion(){
  const options=this.runners.filter(r=>r.pos<r.to-.001);
  if(!options.length)return 1;
  if(!this.tagPlay&&!this.stealPlay&&!this.loosePlay&&!this.outs&&this.loaded[0]&&this.loaded[1]&&this.pick?.i===5&&!this.turns)return 3;
  if(this.outs<2&&this.loaded[0]&&!this.turns&&this.pick?.i<=5&&!this.loosePlay&&!this.tagPlay&&!this.stealPlay&&!this.missBase&&this.t<2.45)return 2;
  const lead=options.find(r=>r.to===4&&r.pos>3);
  if(lead&&this.outs<2)return 4;
  return options.sort((a,b)=>(b.to-b.pos)-(a.to-a.pos))[0].to;
 }
 // A receiver has to be on the field, distinct from the thrower, and
 // actually in range. Never manufacture a catch for an empty assignment.
 atBag(s){
  if(!s||s.wild||s.homeTag||s.returning)return null;
  const cover=this.cover?.[s.base],help=this.extraCover?.base===s.base?this.extraCover.f:null;
  return [cover,help,...this.f].find(f=>f&&f!==this.pick&&f.player!==this.pick?.player&&this.f.includes(f)&&f.dive<=0&&
   Math.hypot(f.x-s.end[0],f.y-s.end[1])<=.32&&dist(f,s.pocket)<=1.68)||null
 }
 coverBases(){
  this.cover=[null,null,null,null,null];
  for(const i of [4,1,3,2]){
   const [x,y]=bases[i];
   let best=Infinity;
   for(const f of this.f){
    if(!f||f===this.active||f===this.pick||f===this.cut||this.cover.includes(f))continue;
    const d=Math.hypot(f.x-x,f.y-y);
    const rank=i===1&&this.active?.i===2&&f.i===0?d*.73:d;
    if(rank<best){best=rank;this.cover[i]=f}
   }
  }
 }
 // On an overthrow the same ball carries its launch velocity through
 // the unoccupied pocket. Let the backup play the bounce off the fence.
 missedThrow(s){
  const b=this.ball;
  this.errorCall=this.event=s.wild?'악송구!':s.drop?'포구 실책':'송구 빠짐!';
  this.entry(s.drop?s.receiver.player:this.pick.player).e++;
  this.missBase=s.base;this.errors++;this.looseAt=this.t;
  this.pivot=this.cut=this.caughtAt=null;this.nextThrow=0;
  this.tagRunner=null;this.receiving=false;this.pass=null;this.pick=null;this.queue=0;
  this.dove=false;this.takeSpot=null;this.take=0;
  Object.assign(b,{vx:(s.pocket.x-s.start.x)/s.duration,vy:(s.pocket.y-s.start.y)/s.duration,
   vh:(s.pocket.h-s.start.h)/s.duration-4.905*s.duration,top:0,side:0});
  if(s.drop){b.vx*=.17;b.vy*=.17;b.vh=-1.4}
  this.recoverAt=this.t+.36;
  this.trackLoose()
 }
 trackLoose(){
  const b=this.ball;
  this.path.length=0;
  let copy={...b};this.fore=[];
  for(let i=1;i<=2400;i++){
   this.rollLoose(copy,dt);
   if(i%12===0)this.fore.push({x:copy.x,y:copy.y,h:copy.h,t:this.t+i*dt});
   if(this.fore.length&&copy.h<.05&&Math.hypot(copy.vx,copy.vy,copy.vh)<.1)break
  }
  this.landing=this.fore.find(pt=>pt.h<.18)||this.fore.at(-1);
  let best=Infinity;
  for(const f of this.f){
   if(!f)continue;
   f.run=0;f.dive=0;
   for(const pt of this.fore){
    const eta=dist(f,pt)/coverSpeed(f)+.12,age=pt.t-this.t;
    if(eta<=age||pt===this.fore.at(-1)){
     const rank=Math.max(age,eta)+.08*eta;
     if(rank<best){best=rank;this.active=f;this.target=pt}
     break
    }
   }
  }
  this.coverBases();
 }
 rollLoose(b,d){
  advance(b,d);
  // Foul territory ends at the side rails and the backstop.
  const edge=Math.sign(b.x)||1,over=Math.abs(b.x)-b.y-15;
  if(over>0){
   b.x-=edge*over*.5;b.y+=over*.5;
   const normal=(b.vx*edge-b.vy)*.5;
   if(normal>0){b.vx-=1.38*normal*edge;b.vy+=1.38*normal;b.wall++}
  }
  if(b.y< -10){b.y=-10;if(b.vy<0){b.vy*=-.38;b.wall++}}
 }
 play(d,x,y){
  const b=this.ball,a=this.active;
  if(this.arrivals)return this.finishPaths(d);
  if(this.picking)return this.retreat(d);
  if(this.waitTag){this.t-=d;this.waitTag-=d;if(this.waitTag<=0)this.tagUp();return}
  if(this.hit.foul){
   this.runners[0].pos+=d*.195;
   advance(b,d);this.path.push([b.x,b.h,b.y]);if(this.path.length>49)this.path.shift();
   if(this.t>=clamp(this.hit.judge,.58,1.52)||Math.abs(b.x)-b.y>17){
    if(this.s===2&&this.swing===3){this.s=3;return this.finish('번트 삼진',true,1)}
    this.s=Math.min(2,this.s+1);this.last=b.x<0?'3루 쪽':'1루 쪽';this.fx('foulCall');this.finish('파울');
   }
   return;
  }
  if(!this.callTime&&this.hit.closeLine&&this.t>=Math.min(this.hit.judge,1.45))this.callTime=this.t;
  this.helpField(d);
  // Off-ball defenders run into position instead of appearing on the bag at release.
  for(let i=1;i<=4;i++){
   const f=this.cover[i];if(!f||f===a||!this.f.includes(f))continue;
   const [x0,y0]=bases[i],u=x0-f.x,v=y0-f.y,l=Math.hypot(u,v);
   if(this.t>.10&&l>.024){
    const k=Math.min(1,coverSpeed(f)*d/l);f.x+=u*k;f.y+=v*k;f.travel+=l*k;f.dir=Math.atan2(u,v);f.run=this.t
   }else{f.run=0;f.dir=this.pass?.base===i?this.pass.angle+Math.PI:Math.atan2(b.x-f.x,b.y-f.y)}
  }
  if(!this.pick){
   const wall=b.wall,n=b.bounces;if(this.missBase)this.rollLoose(b,d);else advance(b,d);
   if(b.wall>wall)this.fx('wall',1,Math.sign(b.x)*.6);
   if(this.skyBall&&!this.tagPlay&&(b.bounces||b.wall||this.missBase)){
    this.skyBall=false;
    for(const r of this.runners){r.back=r.waiting=false}
   }
   if(b.bounces>n&&n<3)this.fx('bounce',1/(n+1),Math.sign(b.x)*.45);
   if(b.hr){
    this.stats[2]++;this.scored=this.runners.length;for(const r of this.runners)this.entry(r.player).r++;this.clearBases();this.score[this.side]+=this.runners.length;
    this.last=this.runners.length+'점 · 담장 통과 '+Math.round(Math.hypot(b.x,b.y))+' m';
    return this.finish('홈런',true);
   }
   if(this.t>=this.target.t-.015)this.target=this.fore.find(pt=>pt.t>this.t+.14&&pt.h<=2.25)||b;
   let tx=this.target.x-a.x,ty=this.target.y-a.y,l=Math.hypot(tx,ty)||1;
   let manual=this.side&&Math.hypot(x,y)>.08;
   let vx=manual?x+.21*tx/l:tx/l,vy=manual?y+.21*ty/l:ty/l;
   let speed=a.dive>.36?12:a.dive>0?1.2:manual?8.65:this.side?6.6:7.4*this.rate;
   speed*=1+(a.player.speed-75)*.0035;
   let stride=this.t<.155-(a.player.glove-80)*.002?0:Math.min(manual?100:l,speed*d)/Math.max(1,Math.hypot(vx,vy));
   a.travel+=Math.hypot(vx,vy)*stride;a.x+=vx*stride;a.y+=vy*stride;a.run=stride>.001?this.t:0;
   if(a.run)a.dir=Math.atan2(vx,vy);a.dive=Math.max(0,a.dive-d);
   if(this.t>Math.max(.1,this.recoverAt)&&b.h<2.05&&dist(a,b)<(a.dive>.23&&b.h<1.15?1.88:.91)+(a.player.glove-80)*.005){
    if(!this.infieldFly&&this.catchRisk(a)){if(this.skyBall)this.runners.forEach(r=>r.back=r.waiting=false);this.muff(a);return}
    this.pick=a;this.take=this.t;this.caughtAt=this.time;a.run=0;this.dove=a.dive>.23;
    this.takeSpot={x:b.x,y:b.y,h:Math.max(.09,b.h)};
    Object.assign(b,this.takeSpot);a.dir=Math.atan2(b.x-a.x,b.y-a.y);
    this.fx('catch',1,Math.sign(a.x)*.4);
    if(this.infieldFly||!this.missBase&&!b.bounces&&!b.wall)return this.flyCaught(a)
    if(this.queue)this.send();
   }
   if(this.missBase&&!this.loosePlay&&!this.stealPlay&&!this.tagPlay&&!this.pick&&!this.holdRunners&&this.t-this.looseAt>.26&&this.plan<this.errors&&dist(a,b)>4){
    this.plan=Math.min(3,this.errors);this.destinations()
   }
   if(!this.missBase&&!this.turns&&this.side&&this.t>5.7&&!this.plan&&dist(a,b)>10){this.plan=1;this.destinations()}
   if(!this.missBase&&!this.turns&&this.side&&this.t>9.1&&this.plan===1&&dist(a,b)>14){this.plan=2;this.destinations()}
   if(this.t-this.looseAt>15)return this.tagPlay?this.endFly():this.settle(0);
  }else if(this.carry){
   this.carryStep(d)
  }else if(!this.pass){
   Object.assign(b,this.handoff());
   if(this.tagPlay){
    if(!this.flyMoving)return this.endFly();
    const target=this.tagTarget();
    if(target&&this.t-this.take>.22){this.queue=target;this.send()}
   }
   else if(this.missBase&&this.t-this.take>.25&&(this.errors>=3||this.runners.every(r=>r.pos>=r.to)))return this.settle(0);
   if(!this.tagPlay&&this.t-this.take>(this.side?1.19:.23/this.rate))this.send();
  }else{
   const k=clamp((this.t-this.pass.at)/this.pass.duration,0,1),s=this.pass;
   const turn=clamp((this.t-s.turnAt)/(s.at-s.turnAt),0,1);
   a.dir=s.from+Math.atan2(Math.sin(s.angle-s.from),Math.cos(s.angle-s.from))*Math.sin(turn*Math.PI*.5);
   if(this.t<s.at)Object.assign(b,this.handoff());
   else{
    if(!s.released){s.released=true;this.path.length=0;if(!s.homeTag)this.fx('throw',1,Math.sign(s.end[0])*.45)}
    b.x=s.start.x+(s.pocket.x-s.start.x)*k;b.y=s.start.y+(s.pocket.y-s.start.y)*k;
    b.h=s.start.h+(s.pocket.h-s.start.h)*k+4.905*s.duration*s.duration*k*(1-k);
    if(k>=1&&!this.receiving){
     if(this.cut){
      const f=this.cut;
      if(f===this.pick||!this.f.includes(f)||f.dive>0||dist(f,s.pocket)>1.68){this.cut=null;this.missedThrow(s);return}
      this.fx('mitt',1,Math.sign(f.x)*.42);this.transfer(f,s.base)
     }else{
      const f=this.atBag(s);
      if(f)s.receiver=f;
      if(f&&!this.missBase&&!this.practice&&!this.stealPlay&&this.rng()<f.player.error*.003)s.drop=true;
      if(f&&!s.drop&&!s.wild){s.receiver=f;this.receiving=true;s.receivedAt=this.t;this.fx('mitt',1,Math.sign(s.end[0])*.42)}
      else this.missedThrow(s)
     }
    }
   }
  }
  if(this.pick&&!this.pass?.released)this.path.length=0;
  else this.path.push([b.x,b.h,b.y]);if(this.path.length>49)this.path.shift();
  if(this.tagPlay){
   this.flyFeet(d);
   if(this.receiving)this.flyReceive();
   else if(!this.pass&&!this.flyMoving)this.endFly();
   return
  }
  if(this.flyLive)this.flyFeet(d);
  // Runners are ordered from the lead runner back to the batter.
  // A quick runner must wait at the bag until the runner ahead clears it.
  let freeThrough=4;
  for(const r of this.runners){
   if(r.start&&this.flyLive){freeThrough=Math.min(freeThrough,r.pos-.055);continue}
   if(r.back){r.pos=Math.max(r.start,r.pos-d*r.spd/27.43);freeThrough=r.start-1;continue}
   const sprint=this.steal&&(this.steal.from===r.start||r.start===1&&this.steal.trail);
   const old=r.pos;r.pos=Math.min(freeThrough,r.to,r.pos+d*r.spd/27.43*(sprint?1:clamp(this.t*2.9,0,1)));
   freeThrough=r.pos>=4?4:Math.ceil(r.pos)-1;
   if(Math.floor(old)<Math.floor(r.pos)){r.touch=this.t;r.tag=Math.floor(r.pos)}
  }
  if(this.receiving){
   const base=this.playBase;
   const runner=this.runners.find(r=>r.pos>=base-1&&r.pos<base&&r.to>=base);
   // A non-forced advance needs a tag. The defender waits for the
   // approaching runner instead of recording an out at the catch.
   if(runner&&!this.forced(runner,base)){
    this.tagRunner=runner;
    if(!this.tagInReach((base-runner.pos)*27.43))return
   }
   this.settle(base)
  }
 }
 // A carry is not a pass. The owner has to plant a cleat before a force
 // can be applied. The lead runner still advances on every simulation tick.
 startCarry(base){
  const f=this.pick;
  this.carry={base,holder:f,ready:Math.max(this.t,this.take+(this.dove?.54:.115)),touch:null};
  this.queue=base;this.path.length=0;
  const backup=this.cover[base];
  if(backup&&backup!==f)backup.run=0;
  this.cover[base]=null;
  if(this.extraCover?.base===base)this.extraCover=null;
  this.event=f.player.name+' · '+baseName(base)+' 직접 처리'
 }
 carryStep(d){
  const c=this.carry,f=c.holder,b=this.ball,[x,y]=bases[c.base];
  if(f!==this.pick||!this.f.includes(f)||f!==this.active){
   this.carry=null;this.receiving=false;this.pick=null;this.queue=0;
   this.missBase=c.base;this.looseAt=this.t;this.recoverAt=this.t+.1;this.trackLoose();return
  }
  if(this.t<c.ready){Object.assign(b,this.handoff());return}
  const dx=x-f.x,dy=y-f.y,l=Math.hypot(dx,dy),speed=coverSpeed(f);
  const stride=Math.min(l,speed*d*clamp(.62+(this.t-c.ready)*2.5,.62,1));
  f.dive=0;f.run=0;
  if(stride>0){
   f.dir=Math.atan2(dx,dy);f.x+=dx*stride/l;f.y+=dy*stride/l;
   f.travel+=stride;f.run=this.t
  }
  b.x=f.x+.14*Math.sin(f.dir);b.y=f.y+.14*Math.cos(f.dir);b.h=this.tagRunner?.56:1.12;
  if(l<=stride+.000001&&!this.receiving){
   f.run=0;c.touch=this.t;this.receiving=true;this.fx('bagStep',1,Math.sign(x)*.36);
   this.event=f.player.name+' · '+baseName(c.base)+' 베이스 터치'
  }
 }
 // A throw can be aimed at a moving teammate's future reach.
 // This forecast never awards a catch. atBag still checks the actual feet.
 get expectedGlove(){
  const s=this.pass,f=s?.receiver;
  if(!f||s.wild||f===this.pick||f.dive>0||!this.f.includes(f))return null;
  const left=Math.max(0,s.at+s.duration-this.fieldTime);
  return Math.hypot(f.x-s.end[0],f.y-s.end[1])<=left*coverSpeed(f)+.32?f:null
 }
 // A tag requires both a completed catch and the glove sweep.
 // On a force play the separate foot check in atBag is sufficient.
 get tagDelay(){return .075+(100-(this.receiver?.player.glove??75))*.0013}
 get tagAge(){return this.fieldTime-(this.pass?.receivedAt??this.carry?.touch??this.fieldTime)}
 tagInReach(distance){return distance<=.78&&this.tagAge>=this.tagDelay}
 get receiver(){return this.carry?.holder||this.pass?.receiver||null}
 get playBase(){return this.carry?.base||this.pass?.base||0}
 // Integrate the infield camera at the simulation tick. It cannot change
 // the ball, receiver, or any of the distances used by the umpire.
 // Follow a deep hit all the way back through the cutoff. Lead the ball
 // just far enough to reveal the next glove without hiding it behind the HUD.
 followOutfield(d){
  const c=this.follow,b=this.ball,a=this.active,s=this.pass;
  const flight=s?.released&&!this.receiving;
  const x=flight?s.end[0]:this.pick?this.pick.x:a.x;
  const y=flight?s.end[1]:this.pick?this.pick.y:a.y;
  const gap=Math.hypot(x-b.x,y-b.y),height=Math.max(0,b.h);
  const meeting=clamp(1-gap/(flight?24:19),0,1);
  const tight=meeting*meeting*(3-2*meeting);
  const transfer=this.pivot?.relay&&!s?.released;
  const target=6.3+tight*(this.receiving?11:transfer?14:14.5);
  const zoom=Math.min(target,Math.max(3.65,164/(height+.6)));
  c.zoom+=(zoom-c.zoom)*(1-Math.exp(-d*(zoom<c.zoom?6:5.5)));
  const k=1-Math.exp(-d*(flight?16:10));
  const lead=flight?.36:this.pick?.65:.38;
  const ahead=Math.min(lead,68/((gap+.01)*c.zoom));
  const aimX=b.x+(x-b.x)*ahead;
  const aimY=b.y+(y-b.y)*ahead+height*.65;
  c.x+=(aimX-c.x)*k;c.y+=(aimY-c.y)*k;
  // The ball, its shadow and the readable flight arc share one projection.
  const u=b.y+height*.72/.58;
  c.x=clamp(c.x,b.x-104/c.zoom,b.x+104/c.zoom);
  const top=u-91/(.58*c.zoom),bottom=Math.min(u+40/(.58*c.zoom),b.y+62/(.58*c.zoom));
  c.y=clamp(c.y,top,Math.max(top,bottom))
 }
 trackPlay(d){
  const c=this.follow,b=this.ball;
  if(!b||!this.nearPlay)return;
  // Keep the throw and both separate base paths visible through the
  // last touch, even if the play at third finishes several steps earlier.
  if(this.walkSteal&&!this.missBase){
   const k=1-Math.exp(-d*5);
   c.x-=c.x*k;c.y+=(16.4-c.y)*k;c.zoom+=(7.35-c.zoom)*k;
   return
  }
  if(this.stealPlay&&this.steal.trail&&!this.missBase){
   const flight=this.pass?.released||this.receiving;
   const k=1-Math.exp(-d*5);
   c.x+=((flight?-8:-2)-c.x)*k;c.y+=((flight?27:17)-c.y)*k;
   c.zoom+=((flight?10.3:7.25)-c.zoom)*k;
   return
  }
  if(this.arrivals){
   const k=1-Math.exp(-d*4.6),r=this.arrivals.legs.find(l=>l.end===4)||this.arrivals.legs[0];
   const [tx,ty]=bases[r.end];
   c.x+=(tx-c.x)*k;c.y+=(ty-c.y)*k;c.zoom+=(10.2-c.zoom)*k;return
  }
  if(c.deep)return this.followOutfield(d);
  const n=this.playBase||(this.queue>0?this.queue:this.suggestion);
  const target=this.cut?[this.cut.x,this.cut.y]:bases[n]||[b.x,b.y];
  const dx=target[0]-b.x,dy=target[1]-b.y,len=Math.hypot(dx,dy);
  const fraction=(this.pass||this.carry||this.picking) ? .4 : this.pick ? .24 : .11;
  const s=this.pass;
  const chase=this.pick||this.stealPlay||this.picking;
  const x=b.x+dx*fraction,y=b.y+dy*fraction;
  const near=chase?1:clamp(1-dist(this.active,b)/20,0,1);
  const zoom=clamp(Math.min(8.4+near*5+(this.receiving?3.6:0),280/(len+3)+3),6.25,17);
  const blend=1-Math.exp(-d*(s?.released?14:8));
  c.x+=(x-c.x)*blend;c.y+=(y-c.y)*blend;c.zoom+=(zoom-c.zoom)*(1-Math.exp(-d*4.3));
  // Keep fast throws in shot even if the camera was tracking a relay.
  c.x=clamp(c.x,b.x-145/c.zoom,b.x+145/c.zoom);
  c.y=clamp(c.y,b.y-125/c.zoom,b.y+95/c.zoom)
 }
 get nearPlay(){
  return !!(this.field&&!this.award&&!this.hit?.foul&&!this.ball?.hr&&(this.arrivals||this.carry||this.picking||this.stealPlay||
   this.follow.deep||this.infieldAction||this.pass&&!this.cut&&!this.pass.homeTag||this.missBase))
 }
 slideState(r){
  if(!this.field||r.protected||this.hit?.foul||this.ball?.hr||r.out||r.outAt!=null||r.waiting||!r.spd)return null;
  const back=!!(this.picking||r.back||this.tagPlay&&!r.cleared&&r.start);
  const base=back?r.start:r.to;
  if(!base||base===1&&!back||!back&&base<=r.start||this.picking&&this.fieldTime<this.backDelay)return null;
  const gap=(back?r.pos-base:base-r.pos)*27.43;
  if(gap<-.001||gap>4.5||gap<=.0001&&!r.slide)return null;
  if(this.arrivals&&!this.stealPlay&&base!==this.playBase&&!r.slide)return null;
  const contested=this.picking||this.stealPlay||this.tagPlay||this.playBase===base||this.queue===base||
   this.suggestion===base||this.turns||this.loosePlay||r.slide;
  if(!contested)return null;
  const length=back?Math.min(3.75,Math.max(1.55,(r.slideLead||this.lead)*.86)):3.85;
  if(gap>length)return null;
  return {base,back,gap,length}
 }
 watchRunners(d){
  for(const r of this.runners){
   // Replayable footwork. A short lead is recovered with a shuffle.
   // A full reversal needs several steps before the hips face the bag.
   const target=this.picking?1:r.back||r.appeal||r.slide?.back&&r.to===r.slide.base?(this.flyLive?.32:1):0;
   const rate=d/(.239+((r.player?.face||0)%5)*.012);
   const prior=r.pivotPhase??(this.picking?1:0);
   r.pivotPhase=prior+clamp(target-prior,-rate,rate);
   const a=this.slideState(r);
   if(!a){if(r.slide&&r.to!==r.slide.base)r.slide=null;continue}
   if(!r.slide||r.slide.base!==a.base||r.slide.back!==a.back){
    r.slide={...a,at:this.fieldTime};this.fx('slide',a.back?.78:1,Math.sign(bases[a.base][0])*.43)
   }
   if(a.gap<=.0001&&r.slide.touch==null){
    r.slide.touch=this.fieldTime;this.fx('bagStep',.7,Math.sign(bases[a.base][0])*.43)
   }
  }
 }
 send(){
  if(!this.pick||this.pass||this.carry||this.receiving||this.state!=='field')return;
  const a=this.pick,base=this.queue>0?this.queue:this.suggestion;
  let end=bases[base];
  if(!end||!this.f.includes(a))return;
  const gap=Math.hypot(end[0]-a.x,end[1]-a.y);
  const cover=this.cover[base];
  const eta=cover&&cover!==a&&this.f.includes(cover)?Math.hypot(cover.x-end[0],cover.y-end[1])/coverSpeed(cover):Infinity;
  if(!this.picking&&!this.stealPlay&&(gap<=5.25||gap<=9.5&&eta>gap/coverSpeed(a)+.02)){this.startCarry(base);return}
  if(this.cutTo(a,base,Math.hypot(end[0]-a.x,end[1]-a.y)))end=[this.cut.x,this.cut.y];
  const angle=Math.atan2(end[0]-a.x,end[1]-a.y),u=Math.sin(angle),v=Math.cos(angle);
  const short=Math.min(1,Math.hypot(end[0]-a.x,end[1]-a.y)/3);
  const start={x:a.x+(.64*u-.31*v)*short,y:a.y+(.64*v+.31*u)*short,h:1.68};
  const pocket={x:end[0]+(-1.33*u-.26*v)*short,y:end[1]+(-1.33*v+.26*u)*short,h:1.06};
  let at=Math.max(this.t+.25,this.take+(this.dove?.71:.505)-(a.player.glove-80)*.003);
  const receiver=[this.cut||this.cover[base],this.extraCover?.base===base?this.extraCover.f:null].find(f=>f&&f!==a&&f.player!==a.player&&this.f.includes(f))||null;
  if(this.turns&&!this.tagPlay||this.cutDone&&!this.cut)at=Math.max(this.t+.25,this.take+.34-(a.player.glove-80)*.002);
  const wild=!this.cut&&!this.picking&&!this.practice&&!this.stealPlay&&!this.missBase&&this.rng()<(101-a.player.accuracy)*.0007*(this.dove?2:1)*clamp(dist(start,pocket)/32,.45,2.1);
  if(wild){pocket.x+=v*3.8;pocket.y-=u*3.8}
  const duration=Math.max(.14,dist(start,pocket)/((this.side?34:32*this.rate**.45)+(a.player.arm-80)*.185));
  // Pause briefly with the ball in hand for a teammate already closing in.
  // Ball speed after release never depends on the receiver.
  if(receiver&&receiver!==a&&this.f.includes(receiver)){
   const ready=this.t+Math.hypot(receiver.x-end[0],receiver.y-end[1])/coverSpeed(receiver);
   at+=clamp(ready-(at+duration)+.02,0,base===1&&a.i===2?.76:.46)
  }
  this.pass={base,wild,end,at,duration,start,pocket,thrower:a,receiver,angle,released:false,from:a.dir,turnAt:this.t};
 }
 forced(r,base){
  return !this.tagPlay&&!this.stealPlay&&(!this.loosePlay||this.rushedK&&this.runners.some(x=>x.start===0))&&base===r.start+1&&!this.retired.some(k=>k.start<r.start)&&this.loaded.slice(0,r.start).every(Boolean)
 }
 // Keep the out and its original clock. Other runners still have to
 // traverse the remainder of the base path before their runs can count.
 completePaths(base,out,legs){
  if(!legs.some(l=>Math.abs(l.r.pos-l.end)>.00001))return false;
  this.arrivals={base,out,legs,at:this.t};
  for(const {r,end} of legs)r.to=end;
  if(out){out.outAt=this.t;out.deadBase=base}
  this.event=out?baseName(base)+' 아웃  ·  주자 이동':base?baseName(base)+' 세이프  ·  주자 이동':'주자 이동';
  return true
 }
 finishPaths(d){
  const {base,out,legs}=this.arrivals;
  // With the ball held elsewhere the catcher must leave the scoring lane.
  const f=this.f[1];
  if(f&&base!==4&&f!==this.receiver&&f!==this.pick&&legs.some(l=>l.end===4)){
   const x=.28-f.x,y=3.42-f.y,len=Math.hypot(x,y);
   if(len>.005){
    const step=Math.min(len,d*coverSpeed(f)*.78);
    f.x+=x*step/len;f.y+=y*step/len;f.dir=Math.atan2(x,y);f.travel+=step;f.run=this.t
   }else f.run=0;
   f.clearLane=true
  }
  let busy=false;
  for(const {r,end} of legs){
   const gap=end-r.pos;
   if(!gap)continue;
   const step=Math.min(Math.abs(gap),d*r.spd/27.43);
   r.pos=step>=Math.abs(gap)?end:r.pos+Math.sign(gap)*step;
   if(r.pos===end){
    r.tag=end;r.touch=this.t;
    if(!r.slide)this.fx('bagStep',end===4?.84:.38,Math.sign(bases[end][0])*.44)
   }else busy=true
  }
  if(!busy)this.settle(base,{out,legs})
 }
 settle(base,completed=null){
  // Only the runner actually on this leg can be retired here.
  const out=completed?completed.out:base&&this.runners.find(r=>r.pos>=base-1&&r.pos<base&&r.to>=base);
  const safe=this.runners.find(r=>r.tag===base);
  if(!completed){
   if(out)this.gap=(base-out.pos)*27.43/out.spd;
   else if(safe)this.gap=this.t-safe.touch;
   if(this.continueTurn(out,base))return;
   if(!(out&&this.outs===2)){
    const legs=this.runners.filter(r=>r!==out).map(r=>({r,end:r.back?r.start:Math.min(r.to,Math.max(r.start+1,Math.ceil(r.pos)))}));
    if(this.completePaths(base,out,legs))return
   }
  }
  this.arrivals=null;
  if(out&&this.receiver)this.entry(this.receiver.player).po++;
  if(this.stealPlay){
   const r=this.steal;this.put(r.from,null);
   if(out)this.entry(r.player).cs++;
   else{
    if(r.base===4){this.scored=1;this.score[this.side]++;this.entry(r.player).r++}
    else this.put(r.base,r.player);
    if(!this.errors)this.entry(r.player).sb++
   }
   if(r.trail&&this.runners.some(t=>t.start===1&&t.pos===2&&t.touch!=null)){
    this.put(1,null);this.put(2,r.trail);
    if(!out&&!this.errors)this.entry(r.trail).sb++
   }
   if(this.walkSteal){
    for(const leg of this.runners)if(leg.start!==r.from&&!leg.back&&leg.pos===leg.to){
     if(leg.start)this.put(leg.start,null);
     this.put(leg.to,leg.player)
    }
    this.last=this.batter.name+'  ·  볼넷';
    return this.finish('볼넷 · '+(r.base===4?'홈스틸':'도루')+(out?' 실패':' 성공'),true,+!!out)
   }
   this.last=r.call+'  ·  '+this.b+'볼 '+this.s+'스트라이크';
   const act=r.base===4?'홈스틸':r.trail?'더블스틸':'도루';
   return this.finish(this.errors?'송구 실책':act+(out?' 실패':' 성공'),!!r.strikeout,out?1:0)
  }
  if(!this.loosePlay||!this.loosePlay.startsWith('견제'))this.clearBases();
  else this.put(this.runners[0].start,null);
  const scoring=[];
  for(const r of this.runners)if(r!==out){
   const end=r.back?r.start:Math.min(r.to,Math.max(r.start+1,Math.ceil(r.pos)));
   if(end===4)scoring.push(r);
   else if(end>0)this.put(end,r.player)
  }
  const valid=out&&this.outs===2?this.forced(out,base)?[]:scoring.filter(r=>r.pos===4&&r.touch<this.t):scoring;
  const runs=valid.length;
  for(const r of valid)this.entry(r.player).r++;
  this.scored=runs;this.score[this.side]+=runs;
  if(this.loosePlay){
   this.last=(this.rushedK?'낫아웃  ·  ':'')+(out?baseName(base)+' 아웃':runs?runs+'점 득점':'진루');
   const caption=out?this.loosePlay+' · '+baseName(base)+' 아웃':this.loosePlay;
   return this.finish(this.rushedK?(out?'낫아웃 · 아웃':'낫아웃 · 출루'):caption,!!this.rushedK,+!!out)
  }
  this.turns+=Number(!!out);
  this.last=(this.missBase?baseName(this.missBase)+' 송구 빠짐  ':'')+(runs?runs+'점 득점  ':'')+(this.carry?this.pick.player.name+' 직접 처리':base?baseName(base)+' 송구':'')+(this.gap!==null&&this.gap<1?'  ·  '+this.gap.toFixed(2)+'초 차':'');
  const batter=this.runners.at(-1);
  const basesTaken=Math.min(batter.to,Math.max(1,Math.ceil(batter.pos)));
  const sacrifice=this.tagPlay&&runs>0;
  const bunt=this.swing===3&&out===batter&&this.loadedBefore&&this.outs<2&&!this.errors&&this.turns===1;
  this.baseHit=!this.errors&&!this.tagPlay&&!this.turns&&basesTaken;
  const label=this.turns>=3?'삼중살!':this.turns===2?'병살!':sacrifice?'희생플라이':this.tagPlay?'태그업':bunt?(runs?'스퀴즈':'희생번트'):
   out?baseName(base)+(this.tagRunner?' 태그 아웃':' 아웃'):this.errors?(this.errorCall||'송구 실책'):this.turns?'야수 선택':basesTaken===4?'장내 홈런':basesTaken+'루타';
  this.finish(label,true,out?1:0)
 }
 finish(label,done=false,out=0){
  this.outOnPlay=!!out;this.scoreBook(label,done,out);
  this.label=label;this.done=done;this.outs+=out;this.hold=label==='홈런'?2.45:done?1.54:1.04;
  this.motion=this.t;this.phase('result');if(this.stealPlay){this.hold=1.38;this.fx(out?'out':'cheer')}else if(done)this.fx(out?'out':label.includes('홈런')?'homer':'cheer');else if(label==='스트라이크'||label==='헛스윙')this.fx('strike');else if(label==='볼')this.fx('ball');
 }
 next(){
  if(this.practice){this.b=this.s=this.outs=0;this.clearBases();this.score.fill(0);return this.reset()}
  if(this.done||this.outs>=3)this.tried=0;
  if(this.done||this.outs>=3)this.s=this.b=0;
  if(this.done){this.b=this.s=0;this.line[this.side]=(this.line[this.side]+1)%9}
  const homeLead=this.score[1-this.first]>this.score[this.first];
  const end=this.inning>=this.innings&&(this.bottom&&homeLead||this.outs>=3&&(this.bottom||homeLead));
  if(end){this.phase('end');this.fx('cheer');return}
  if(this.outs>=3){
   this.clearBases();this.side=1-this.side;this.outs=0;if(!this.bottom)this.inning++;
   if(this.side&&this.nextSub)this.changePlayer(0,8,this.nextSub);
   this.reset();this.phase('change');this.fx('select');return;
  }
  if(!this.side&&this.fatigue>.62&&this.done)this.changePlayer(1,8,this.cards[1].find(p=>p.fast&&!this.used.has(p.name)));
  if(this.side&&this.done&&this.inning>=this.innings-1&&this.bags[0]?.speed<60&&this.bags[0].pos!==0&&this.score[1]<=this.score[0]){
   this.changePlayer(1,this.teams[1].indexOf(this.bags[0]),this.cards[1][12])
  }
  if(this.side&&this.done&&this.inning>=this.innings-1&&this.line[1]<8&&this.batter.power<65&&this.loaded.some(Boolean))this.changePlayer(1,this.line[1],this.cards[1][11]);
  this.reset();
 }
}
return Match;
})();

