'use strict';
const $=id=>document.getElementById(id),key=keyName;
let game,draw,paused=false,last=0,lag=0,sx=0,sy=0,stickId,burst=0,force=0,theme=-1;
const keys=new Set();
const order=[0,1],portraits22=new Image();
portraits22.src='faces.webp?v=220';
function face22(p,el=document.createElement('i')){
 el.className='face22';el.style.backgroundPosition=((p.face%7*715/7+1.07)*100/615)+'% '+((Math.floor(p.face/7)*1226/12+1.08)*100/1126)+'%';
 el.title=p.name+' · '+p.height+'cm · '+p.mass+'kg';el.setAttribute('aria-label',el.title);return el
}
function head22(c,p,x,y,w){
 if(!portraits22.naturalWidth)return;
 c.drawImage(portraits22,p.face%7*96,Math.floor(p.face/7)*96,96,96,x,y,w,w)
}
let matchLength=3;
function cards22(){
 for(const i of [0,1]){
  const card=$('card22'+i),team=order[i],data=Game.brands[team],players=Game.clubs[team],ace=players[starters[i]];
  card.style.setProperty('--kit',data[3]);card.style.setProperty('--shade',data[3]+'49');
  $('team22'+i).value=team;
  card.querySelector('strong').textContent=data[1];card.querySelector('span').textContent=data[2];
  face22(ace,card.querySelector('.hero22 i'));
  const mean=k=>Math.round(players.slice(0,8).reduce((a,p)=>a+p[k],0)/8);
  card.querySelector('.rating22').replaceChildren(...['장타','주력','투구'].map((label,j)=>{
   const n=[mean('power'),mean('speed'),Math.round(((ace.fast-60)+ace.control+ace.spin)/3)][j];
   const div=document.createElement('div');div.innerHTML=label+'<b>'+n+'</b><i></i>';div.style.setProperty('--rate',n+'%');return div
  }));
  const arm=$('arm22'+i);
  arm.replaceChildren(...players.slice(8,11).map((p,k)=>new Option(p.name+' '+(p.throwHand>0?'우':'좌')+' · '+p.windup+' · '+p.fast+' km/h',k+8)));arm.value=starters[i];
  card.querySelector('.five22').replaceChildren(...players.slice(0,8).map(p=>face22(p)))
 }
}
for(const i of [0,1]){
 const team=$('team22'+i);
 team.replaceChildren(...Game.brands.map((b,j)=>new Option(b[0],j)));
 team.onchange=()=>{const id=+team.value;if(order[1-i]===id){order[1-i]=order[i];starters[1-i]=starters[i]}order[i]=id;starters[i]=8;cards22()};
 $('arm22'+i).onchange=e=>{starters[i]=+e.target.value;cards22()};
 $('card22'+i).querySelector('.squad22').onclick=()=>Dugout.open(0,i)
}
$('roster').addEventListener('close',()=>{if(!$('matchup').hidden)cards22()});
function matchup22(n){
 matchLength=n;clearInput();cards22();$('menu').hidden=true;$('matchup').hidden=false;
 $('first22').hidden=!n;$('mode22').textContent=n?n+'이닝  /  '+$('level').selectedOptions[0].text:'타격 연습';
 $('confirm22').textContent=n?'경기 시작　▶':'연습 시작　▶';$('confirm22').focus()
}
$('back22').onclick=()=>{$('matchup').hidden=true;$('menu').hidden=false;$('start').focus()};
$('confirm22').onclick=()=>launch(matchLength);
const techButtons=[...document.querySelectorAll('[data-tech]')];
for(const b of techButtons)b.onclick=()=>{press(b.dataset.tech);b.blur()};
function skills22(g){
 const bar=$('skills22'),field=g.side&&g.state==='field'&&!g.pick&&!g.pass&&!g.hit.foul&&!g.picking&&!g.stealPlay;
 bar.hidden=paused||!field&&!(g.side?['ready','charge']:['ready','wind','pitch']).includes(g.state)||!g.side&&!!g.swing;
 if(bar.hidden)return;
 const lines=field?['','','방향 + 커버'+(g.extraCover?' · '+g.extraCover.f.player.name:'')]:g.side?[g.paceName+' '+g.velocity+' km/h','변화 '+g.breakName,'수비 '+g.strategy.shift]:['타법 '+g.batStyle,g.buntStyle,''];
 techButtons.forEach((b,i)=>{const label=key(b.dataset.tech)+'  '+lines[i];b.hidden=!lines[i];if(b.textContent!==label)b.textContent=label})
}

draw=View($('pixels'),$('hud'));draw.title();
const startLabel=$('start').textContent;
$('start').disabled=$('practice').disabled=true;
$('start').textContent='선수 준비 중…';
Promise.all([draw.ready,portraits22.decode()]).then(()=>{
 $('start').textContent=startLabel;
 $('start').disabled=$('practice').disabled=false
}).catch(()=>{
 $('start').textContent='선수 다시 불러오기';
 $('start').onclick=()=>location.reload();
 $('start').disabled=false
});
const coarse=matchMedia('(pointer:coarse)');
function axis(){
 const dir=a=>prefs.keys[a].some(k=>keys.has(k))?1:0;
 return {x:sx||dir('right')-dir('left'),y:sy||dir('up')-dir('down')}
}
function clearInput(){keys.clear();sx=sy=0;stickId=null;$('knob').style.transform=''}
function callPlay(g){
 const state=g.state,prev=g.broadcastState;g.broadcastState=state;
 const say=audioRack.say;
 if(state==='award'){
  if(prev!==state&&g.award==='볼넷')say('walk',true);
  return
 }
 if(state==='field'){
  if(g.pass?.released&&!g.pass.homeTag&&!g.pass.called){
   g.pass.called=true;
   if(g.pass.duration>.41&&!g.cut)say('throw'+g.pass.base,true);
   return
  }
  if(g.missBase&&!g.pick)g.announcedGrab=false;
  if(!g.announcedGrab&&g.pick){
   g.announcedGrab=true;
   if(g.side&&!g.queue||g.dove)say(g.dove?'dive':'grab');
  }
  return
 }
 if(prev===state)return;
 if(state==='ready'){
  g.announcedGrab=false;
  if(g.practice)return;
  if(!prev)say('intro',true);
  else if(g.b===3&&g.s===2)say('full');
  else if(g.s===2&&g.b===0)say('two');
  else if(!g.b&&!g.s&&prev!=='change'){
   if(g.loaded.every(Boolean))say('loaded');
   else if(g.loaded[1]||g.loaded[2])say('risp');
   else if(g.inning===g.innings&&g.score[0]===g.score[1])say('match');
  }
 }
 if(state==='change')say(!g.side&&g.inning===g.innings?'last':g.side?'defense':'offense',true);
 if(state==='receive'&&g.swing>0)audioRack.fx('whiff',1,-g.hand*.34);
 if(state==='wind'&&!g.s&&!g.b&&!g.practice&&g.line[g.side]%3===2)say('pitch');
 if(state==='impact'&&!g.hit.foul){
  const dir=g.ball.vx/Math.max(1,g.ball.vy),lane=dir<-.29?'L':dir>.29?'R':'C';
  say(g.swing===3?'bunt':g.hit.v>138&&g.hit.angle>19&&g.hit.angle<47?'deep':(g.hit.angle<9?'ground':'field')+lane,true)
 }
 if(state==='result'){
  if(g.award){if(g.scored)say('score',true);return}
  if(g.stealPlay||g.picking){say(/실패|견제사/.test(g.label)?'out':'safe',true);return}
  const tight=g.gap!==null&&g.gap<.13;
  let key={'스트라이크':'strike','헛스윙':'miss','삼진':'outK','볼넷':'walk','볼':'ball','파울':'foul','플라이 아웃':g.dove?'dive':'fly','홈런':g.runners.length===4?'slam':'hr','장내 홈런':'score'}[g.label];
  // A wild pitch can end in a tag, and 낫아웃 can end safely.
  // Use the actual ruling rather than matching either caption as text.
  if(g.loosePlay)key=g.outOnPlay?(tight?'tightOut':'out'):g.scored?'score':tight?'tightSafe':'safe';
  if(!key)key=/아웃|병살|삼중살|삼진|인필드/.test(g.label)?(tight?'tightOut':'out'):g.scored?'score':tight?'tightSafe':g.label==='2루타'?'double':g.label==='3루타'?'triple':'safe';
  say(key,true)
 }
}
function effect(k,q,pan){
 InstantReplay.sound(k,q,pan);
 if(k==='wall')audioRack.say('wall');
 audioRack.fx(k,q,pan);
 if(k==='crack'){burst=.49;force=.35+q*.65}
 if(k==='wall'){burst=.22;force=.45}
}
const starters=[8,8];
let practiceSlot=0,club=0;
function showClub(team){
 club=team;
 const color=Game.brands[order[team]][3];
 $('busan').textContent=Game.brands[order[0]][0];$('seoul').textContent=Game.brands[order[1]][0];
 $('roster').style.setProperty('--club',color);
 $('busan').setAttribute('aria-pressed',String(!team));
 $('seoul').setAttribute('aria-pressed',String(!!team));
 const pool=Game.clubs[order[team]],list=game?game.teams[team]:[...pool.slice(0,8),pool[starters[team]]];
 const starter=$('starter'),train=$('train');
 starter.replaceChildren(...pool.slice(8,11).map((p,i)=>new Option(p.name+' · '+p.fast+' km/h',i+8)));
 starter.value=starters[team];starter.disabled=!!game;
 $('trainLabel').hidden=!!team||!!game&&!game.practice;
 train.replaceChildren(...list.map((p,i)=>new Option((i+1)+'번 '+p.name,i)));
 train.value=practiceSlot;
 $('season').textContent=game?'노란색은 90점 이상':'양 팀 선발을 고를 수 있어요';
 $('lineup').replaceChildren(...list.map((p,i)=>{
  const row=document.createElement('tr');
  row.classList.toggle('current',i===(game?game.line[team]:team?-1:practiceSlot));
  const values=[i+1,p.name,p.position,p.avg,p.hr,p.contact,p.power,p.speed,p.glove,p.arm];
  values.forEach((v,j)=>{
   const cell=row.insertCell();cell.textContent=v;
   if(j===1){
    cell.prepend(face22(p));const small=document.createElement('small');small.textContent='  '+(p.hand>0?'우':'좌')+' · '+p.no;cell.append(small)
   }
   if(j>=5){cell.style.setProperty('--val',v+'%');if(v>=90)cell.className='elite'}
  });
  return row
 }));
 const p=list[8].fast?list[8]:game.nextSub;
 $('pitchInfo').innerHTML='<b>'+p.name+'</b> '+(p.throwHand>0?'우투':'좌투')+' · '+p.windup+'　평균자책 '+p.era+'　포심 '+p.fast+' km/h　 제구 '+p.control+'　 변화 '+p.spin+'　 체력 '+p.stamina+(game&&!game.practice?'　 '+game.entry(p).pitches+'구':'');Dugout.render(team)
}
for(const b of document.querySelectorAll('.roster'))b.onclick=()=>{
 Dugout.open(0)
};
$('strategy').onclick=()=>Dugout.open(1);
$('busan').onclick=()=>showClub(0);$('seoul').onclick=()=>showClub(1);
$('starter').onchange=()=>{if(!game){starters[club]=+$('starter').value;showClub(club)}};
$('train').onchange=()=>{
 practiceSlot=+$('train').value;
 if(game?.practice){game.line[0]=practiceSlot;game.reset();draw(game,0)}
 showClub(0)
};
$('closeClub').onclick=()=>$('roster').close();
function launch(n){
 InstantReplay.reset();
 game=new Game(n,+$('level').value,effect,starters,practiceSlot,false,order,+$('first22').value);Object.assign(game.strategy,Dugout.plan);game.positionField();paused=false;theme=-1;lag=burst=0;
 $('matchup').hidden=$('menu').hidden=$('pausePanel').hidden=true;$('pad').hidden=false;$('pause').disabled=false;$('pause').textContent='일시 정지';
 audioRack.music(game.side);callPlay(game);skills22(game);theme=game.side;clearInput();document.activeElement.blur();draw(game,0);last=performance.now()
}
function pause(yes){
 if(!game||InstantReplay.active())return;
 InstantReplay.menu();
 const end=game.state==='end';paused=yes||end;clearInput();$('pausePanel').hidden=!paused;$('pad').hidden=paused;skills22(game);
 $('pause').textContent=paused&&!end?'계속하기':'일시 정지';
 const [a,b]=game.score,[n,h,hr]=game.stats;
 $('heading').textContent=end?(a===b?'무승부':a>b?'승리':'패배'):'일시 정지';
 $('summary').textContent=game.practice?'투구 '+n+'  ·  페어 타구 '+h+'  ·  홈런 '+hr:Game.brands[game.order[0]][0]+'　'+a+'  :  '+b+'　'+Game.brands[game.order[1]][0];
 if(game.saveError)$('summary').textContent+=' · 누적 저장 실패';
 $('resume').textContent=end?'다시 경기':'계속하기';
 if(paused)audioRack.stop();else{last=performance.now();audioRack.music(game.side)}
}
$('pause').disabled=true;$('pause').onclick=e=>{e.target.blur();pause(!paused)};
$('resume').onclick=()=>game.state==='end'?launch(game.innings):pause(false);
$('leave').onclick=()=>{InstantReplay.reset();paused=false;game=null;draw.title();$('pausePanel').hidden=true;$('menu').hidden=false;$('pause').disabled=true;$('pause').textContent='일시 정지';clearInput()};
$('start').onclick=()=>matchup22(+$('innings').value);$('practice').onclick=()=>matchup22(0);
$('full').onclick=async e=>{e.target.blur();try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').textContent='화면 제한'}};
window.beforeSettings=()=>{if(game&&!paused)pause(true);clearInput()};
window.afterSettings=()=>{$('quick').textContent=key('left')+key('right')+key('up')+key('down')+' 조준　 '+key('fire')+' 스윙　 '+key('swap')+' 강타　 '+key('bomb')+' 번트';if(game)draw(game,0);else draw.title()};
afterSettings();
for(const b of document.querySelectorAll('.setup'))b.onclick=()=>$('settings').click();
function press(a){if(!game||paused||$('options').open)return;let {x,y}=axis();game.press(a,x,y)}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||$('roster').open||$('options').open)return;
 if(!$('matchup').hidden){if(e.key==='Escape')$('back22').click();return}
 if(!e.repeat&&prefs.keys.dugout.includes(e.code)&&!new URLSearchParams(location.search).has('review')){e.preventDefault();Dugout.open(1);return}
 if(e.key==='Enter'&&e.target===document.body&&!game){$('start').click();return}
 const a=Object.keys(prefs.keys).find(k=>prefs.keys[k].includes(e.code));if(!a||!game)return;
 if(paused&&a!=='pause')return;
 e.preventDefault();if(e.repeat||keys.has(e.code))return;
 keys.add(e.code);if(a==='pause')pause(!paused);else press(a)
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{if(game&&!paused)pause(true);clearInput()});
for(const b of document.querySelectorAll('[data-a]'))b.onpointerdown=e=>{e.preventDefault();press(b.dataset.a)};
function move(e){
 if(stickId!==e.pointerId)return;let b=$('stick').getBoundingClientRect(),r=b.width*.385;
 let x=(e.clientX-b.x-b.width/2)/r,y=(b.y+b.height/2-e.clientY)/r,k=Math.max(1,Math.hypot(x,y));
 if(k===1&&Math.hypot(x,y)<prefs.deadzone/100)x=y=0;
 sx=x/k;sy=y/k;$('knob').style.transform='translate('+sx*62+'%,'+(-sy*62)+'%)'
}
$('stick').onpointerdown=e=>{stickId=e.pointerId;$('stick').setPointerCapture(stickId);move(e)};
$('stick').onpointermove=move;$('stick').onlostpointercapture=()=>{sx=sy=0;stickId=null;$('knob').style.transform=''};
function frame(now){
 requestAnimationFrame(frame);
 if(!game||paused)return;
 const d=Math.min(.095,Math.max(0,(now-last)/1000));last=now;lag+=d;burst=Math.max(0,burst-d);
 let input=axis();while(lag>=Physics.dt){game.step(input,prefs);lag-=Physics.dt}
 if(theme!==game.side){theme=game.side;audioRack.music(theme)}
 callPlay(game);
 InstantReplay.capture(game,burst,force);
 skills22(game);draw(game,burst*force*prefs.shake*.002);
 if(game.state==='end'){Dugout.save(game);pause(true);audioRack.say(game.score[0]>game.score[1]?'win':'end',true)}
}
requestAnimationFrame(frame);
function headline(c,caption,x,y,size,color,t,accent='#cc3546'){
 c.save();c.translate(x,y);
 const scale=.81+.19*Math.min(1,t*16)+.135*Math.sin(Math.min(1,t*5)*Math.PI);
 c.scale(scale,scale);c.transform(1,-.028,-.125,1,0,0);
 c.font='1000 '+size+'px "Malgun Gothic",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';
 const w=c.measureText(caption).width/2;
 c.lineJoin='round';
 const shape=(col,...pts)=>{c.fillStyle=col;c.beginPath();for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);c.closePath();c.fill()};
 for(const f of [-1,1]){
  const a=(w+size*.23)*f;
  for(let j=-1;j<2;j++){
   const h=size*.32*j;
   shape(j?accent:color,a,h-size*.08,a+(size*(j?.48:.9)*f),h*1.52-size*.06,a,h+size*.08)
  }
 }
 for(const [dy,b,paint] of [[size*.105,size*.245,'#0c102d'],[size*.076,size*.137,accent],[0,size*.145,'#0b1434'],[0,size*.047,'#fff6cd']]){
  c.strokeStyle=paint;c.lineWidth=b;c.strokeText(caption,0,dy)
 }
 const fill=c.createLinearGradient(0,-size*.44,0,size*.49);
 fill.addColorStop(0,'#fffddd');fill.addColorStop(.46,color);fill.addColorStop(.51,color);fill.addColorStop(1,accent);
 c.fillStyle=fill;c.fillText(caption,0,0);c.restore()
}
function overlay(c,g,pr,hasModels=false){
 const navy='#041127e8',mint='#53ffe0',yellow='#ffda5d',white='#fff',pink='#ff7565',side=g.side;
 const text=(str,x,y,s=30,col=white,align='center')=>{
  c.textAlign=align;c.textBaseline='middle';c.font='900 '+s+'px Arial,"Malgun Gothic"';c.fillStyle=col;
  c.shadowColor='#020714bb';c.shadowBlur=5;c.shadowOffsetY=2;c.fillText(str,x,y);c.shadowBlur=c.shadowOffsetY=0
 };
 const box=(x,y,w,h,col=navy)=>{c.fillStyle=col;c.beginPath();c.rect(x,y,w,h);c.fill()};
 const ring=(x,y,r,col,w=4,fill=false)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.lineWidth=w;c.strokeStyle=c.fillStyle=col;fill?c.fill():c.stroke()};
 const segment=(x,y,X,Y,w,col)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=col;c.stroke()};
 let primary='스윙',second='강타',third='번트',hint='';
 if(g.field){
  if((!g.cameraCut||g.cameraCut==='flight')&&!(g.state==='result'&&g.label==='홈런')){
  if(g.landing&&!g.pick&&!g.ball.hr&&!g.missBase){
   const [x,y]=pr(g.landing.x,g.landing.y,.05);
   c.save();c.translate(x,y);c.scale(1,.59);ring(0,0,36+6*Math.sin(g.time*7),yellow);ring(0,0,20,'#fffa',2);c.restore()
  }
  if(g.baseReview&&g.state==='field'){
   const lead=g.runners.find(r=>r.start===2);
   if(lead){
    box(566,24,468,67);
    const status=lead.tag===4?'홈 통과':lead.pos>=3?'3루 통과 · 홈으로':lead.to===4?'홈까지 진루 지시':'3루로 출발';
    text(lead.player.name+'  ·  '+status,800,58,27,mint)
   }
  }
  if(g.defenseReview&&!g.baseReview&&g.state==='field'&&!g.pick&&g.support?.length){
   for(const [j,job] of g.support.entries()){
    if(!job.f.run)continue;
    const [x,y]=pr(job.f.x,job.f.y,.1);
    text((job.cutoff?'중계 준비  ':job===g.support.find(s=>!s.cutoff)?'백업  ':'간격 조절  ')+job.f.player.name,x,y-87,23,yellow)
   }
  }
  if(g.nearPlay){
   const n=g.playBase||(g.queue>0?g.queue:g.suggestion);
   const bag=Physics.bases[n],owner=g.receiving?g.receiver:g.pick||g.active;
   const helper=g.carry?null:g.pass?.receiver||g.cover?.[n];
   const scale=prefs.cinema&&!g.defenseReview?Math.pow(g.follow.zoom/6.2,.82):1;
   const badge=(f,col,below)=>{
    if(!f||!g.f.includes(f))return;
    const [x,y]=pr(f.x,f.y,0);
    if(x<32||x>1568||y<42||y>859)return;
    const w=176,cx=Physics.clamp(x,100,1500);
    const cy=Physics.clamp(below||g.picking||g.stealPlay||y<260+104*scale?y+53:y-104*scale-27,198,785);
    c.save();c.translate(x,y);c.scale(1,.55);ring(0,0,28*scale,col,3);c.restore();
    box(cx-w/2,cy-19,w,38);box(cx-w/2,cy-19,5,38,col);
    text(f.name,cx+2,cy,21,col)
   };
   if(!g.receiving&&g.pass?.released){if(!g.follow.deep||g.fieldTime-g.pass.at<.21)badge(g.pick,white,true)}
   else badge(owner,mint,true);
   if(g.cut&&g.pass?.released)badge(g.cut,yellow,true);
   if(!g.receiving&&helper!==owner&&bag&&!g.cut&&(n===1||g.pass||g.stealPlay||g.picking))badge(helper,yellow,false);
  }else if(g.active&&!g.pass){
   const [x,y]=pr(g.active.x,g.active.y,.1);
   c.save();c.translate(x,y);c.scale(1,.64);ring(0,0,36,mint);c.restore();
   text((side?'▼ ':'')+g.active.name,Physics.clamp(x,100,1500),y-98,23,mint)
  }
  if(!((g.nearPlay||hasModels)&&(g.receiving||g.pick&&!g.pass?.released))){
  let prev=null;
  g.path.forEach(([x,h,y],i)=>{const pt=pr(x,y,h,true);if(prev)segment(...prev,...pt,2+8*i/g.path.length,'rgba(255,207,79,'+(.75*i/g.path.length)+')');prev=pt});
  const b=g.ball,[bx,by]=pr(b.x,b.y,b.h,true);
  const radius=Math.min(19,10+b.h*.43);
  ring(bx,by,radius+1,'#101220',4);ring(bx,by,radius,white,0,true);
  if(radius>12){
   c.save();c.translate(bx,by);c.rotate(g.time*11);
   for(let j of [-1,1]){c.beginPath();c.moveTo(j*radius*.66,-radius*.72);c.quadraticCurveTo(0,0,j*radius*.66,radius*.72);c.strokeStyle='#dc4445';c.lineWidth=2;c.stroke()}
   c.restore()
  }
  }
  }
  if(g.walkSteal&&g.state==='field'){
   box(580,22,440,70);
   text('볼넷  ·  '+(g.steal.base===4?'홈스틸':g.steal.base+'루 도루'),800,57,28,yellow)
  }else if(!g.defenseReview&&!side&&g.state==='field'&&!g.loosePlay&&!g.picking&&!g.tagPlay&&!g.flyLive){
   const p=g.stealPlay?g.arrivals?.legs[0]?.r.player||g.steal.player:g.batter;
   box(607,28,386,58);text(p.name+'   ·   '+(g.stealPlay?'주력 '+p.speed:'파워 '+p.power),800,57,27,yellow)
  }
  if(g.award){
   primary=second=third='';
   if(g.state==='award'){
    const count=g.runners.filter(r=>r.start&&!r.back).length;
    box(550,22,500,83);
    text(g.award+(count===3?'  ·  밀어내기':''),800,64,42,yellow);
    const runner=g.runners.at(-1);
    box(1194,176,380,95);
    text(runner.player.name+'  →  1루',1384,204,26,white);
    text(runner.safe?'1루 도착':'남은 거리  '+((1-runner.pos)*27.43).toFixed(1)+' m',1384,245,24,mint)
   }
  }else if(g.arrivals){
   primary=second=third='';hint='';
   const lead=g.arrivals.legs.find(a=>a.r.pos!==a.end);
   if(lead){
    const n=lead.end;
    const distance=Math.abs(n-lead.r.pos)*27.43;
    box(578,788,444,62);
    text(lead.r.player.name+'  →  '+(n===4?'홈':n+'루')+'   '+distance.toFixed(1)+' m',800,820,28,mint)
   }
  }else if(g.runnerControl){
   primary=g.flyLive?'선행':'태그업';second='대기';third='귀루';
   hint='방향 없이 전원   '+key('fire')+' '+primary+'   '+key('swap')+' 대기   '+key('bomb')+' 귀루'
  }
  else if(g.picking){primary=third='';second=side?'':'귀루';hint=side?'견제 송구':key('swap')+'  즉시 귀루!'}
  else if(g.stealPlay){primary=second=third='';hint=''}
  else if(g.hit.foul){primary=second=third=''}
  else if(side){
   primary=g.carry?'다음 루':'송구';second=g.pick?'':'다이빙';third=g.pick?'':'교대';
   hint=g.cut?(g.nextThrow?'중계 변경  →  '+(g.nextThrow===4?'홈':g.nextThrow+'루'):'방향 + '+key('fire')+' 중계 목적지 변경'):g.pass||g.carry?(g.nextThrow?'다음 송구  '+(g.nextThrow===4?'홈':g.nextThrow+'루'):'방향 + '+key('fire')+' 다음 송구 지정'):key('fire')+' 송구   → 1루  ↑ 2루  ← 3루  ↓ 홈    '+key('swap')+' 다이빙   '+key('bomb')+' 교대';
   const target=g.cut&&g.nextThrow||g.pass?.base||(g.queue>0?g.queue:g.suggestion);
   box(655,28,290,61);text((g.carry?'직접':g.pass?'송구':g.queue?'예약':'추천')+'  '+(target===4?'홈':target+'루'),800,59,32,mint)
  }else if(g.retired.some(r=>r.start===0)){
   primary=second=third='';hint='타자 아웃  ·  다음 루에서 태그 승부'
  }else{primary='진루';second='정지';third='귀루';hint=key('fire')+' 진루　'+key('swap')+' 정지　'+key('bomb')+' 귀루  •  목표 '+(g.runners.at(-1).to===4?'홈':g.runners.at(-1).to+'루')}
 }else if(g.state==='recoil'){
  primary=second=third='';
  box(587,27,426,68);text('몸에 맞는 공',800,62,36,yellow)
 }else if(g.state==='impact'){
  let [x,y]=pr(g.p.x,0,g.p.h);
  ring(x,y,29+g.t*540,'rgba(255,229,116,'+prefs.flash*.009+')',8);
  text(g.hit.sweet>.85?'정타!':g.swing===3?'번트':'타격',x,y-108,46,yellow)
 }else if(g.state==='receive'){
  if(!hasModels&&!g.received){const [x,y]=pr(g.ball.x,g.ball.y,g.ball.h);ring(x,y+Math.min(1,g.t/.1)*3,17,white,1,true)}
 }else if(g.state!=='change'&&g.state!=='result'){
  const [x1,y1]=pr(-.25,0,1.374),[x2,y2]=pr(.25,0,.626),[x,y]=pr(g.x,0,g.h);
  c.strokeStyle='#ffffffb0';c.lineWidth=3;c.strokeRect(x1,y1,x2-x1,y2-y1);
  c.strokeStyle='#ffffff50';c.lineWidth=2;
  for(let i of [1,2]){let a=x1+(x2-x1)*i/3,b=y1+(y2-y1)*i/3;segment(a,y1,a,y2,2,'#fff6');segment(x1,b,x2,b,2,'#fff6')}
  c.save();c.translate(x,y);c.scale(1.65,1);ring(0,0,32,'#02122da6',9);ring(0,0,32,mint,4);c.restore();ring(x,y,4,mint,0,true);
  if(!side&&g.state==='pitch'&&g.t/g.p.t>(g.practice?0:[.07,.17,.29][g.level])){
   const [ax,ay]=pr(g.p.x,0,g.p.h);
   const time=g.remaining;ring(ax,ay,18+Math.abs(time-.115)*161,time<.18?yellow:'#fff9',5);
   ring(ax,ay,17,yellow,3);
   if(time<.201&&time>.047&&!g.swing)text('지금!',ax,ay-62,31,yellow);
  }
  if(g.state==='pitch'){
   let b=g.ball,[u,v]=pr(b.x,b.y,b.h);

   const prev=g.pitchTrail;
   if(prev&&prev.p===g.p)for(let i=1;i<prev.points.length;i++)segment(...prev.points[i-1],...prev.points[i],i*1.3,'rgba(255,231,146,'+i*.065+')');
   if(!prev||prev.p!==g.p)g.pitchTrail={p:g.p,points:[]};
   g.pitchTrail.points.push([u,v]);if(g.pitchTrail.points.length>6)g.pitchTrail.points.shift();
   // Leave the seam and shadow visible on the scene layer.
  }
  const moveKeys=['left','right','up','down'].map(key).join('');
  hint=moveKeys+' 조준　 '+key('fire')+' 스윙　 '+key('swap')+' 강타　 '+key('bomb')+' 번트';
  if(side){
   primary=g.state==='charge'?'릴리스':'투구';second='구종';third=g.loaded.some(Boolean)&&g.tried<2?'견제':'중앙';
   hint=moveKeys+' 코스　 '+key('swap')+' 구종　 '+key('fire')+' 시작 → 노란 칸에서 '+key('fire')+' 한 번 더';
   if(g.state==='charge'){
    box(587,661,426,64);box(605,681,390,22,'#677a90');box(897,681,61,22,yellow);box(600+g.meter*390,671,10,42,white)
   }
  }
  if((side||g.practice)&&g.state!=='pitch'){box(1002,102,332,54);text(key('swap')+'  '+Physics.pitches[g.type][0]+(g.practice?' · 연습':''),1168,129,27,yellow)}
 }
 const hr=g.state==='result'&&g.label==='홈런';
 if(hr){
  const runs=g.runners.length,now=g.score[g.side],opp=g.score[1-g.side];
  const title=runs===4?(now>opp&&now-runs<opp?'역전 만루 홈런':'만루 홈런'):now>opp&&now-runs<opp?'역전 홈런':now===opp?'동점 홈런':runs===1?'솔로 홈런':runs+'점 홈런';
  headline(c,title,800,138,126,yellow,g.t);
  box(518,233,564,71);
  text(Math.round(Math.hypot(g.ball.x,g.ball.y))+' m   •   '+g.hit.v+' km/h    +'+runs+'점',800,270,38,white);
  if(g.t>.67){
   box(41,469,396,179);
   text(g.order.map(id=>Game.brands[id][0].split(' ')[0]).join('                 '),239,509,33,mint);
   text((g.t<1.08&&!g.side?now-runs:g.score[0])+'   :   '+(g.t<1.08&&g.side?now-runs:g.score[1]),239,583,75,yellow)
  }
  document.querySelectorAll('[data-a]').forEach(b=>b.hidden=true);
  return
 }
 if(!g.defenseReview&&g.leadBase&&!g.field&&['ready','wind','pitch','receive'].includes(g.state)){
  const xx=g.hand>0?1360:240,r=g.steal;
  const jump=g.jumpCue;
  const label=r?r.early?'발이 꼬였다!':r.clean?'스타트 성공!':'늦은 출발':g.state==='pitch'||g.state==='receive'?'주자 대기':key('bomb')+'  '+(g.leadBase===3?'홈스틸':(g.leadBase+1)+'루 도루')+(jump?'  지금!':'');
  const lead=g.occupant(g.leadBase);
  box(xx-171,560,342,42);
  text(lead.name+'  주력 '+lead.speed+'  도루 '+lead.stealing,xx,581,23,white);
  text(label,xx,309,29,r?r.clean?mint:yellow:jump?mint:white);
  if(g.state==='wind'||g.state==='ready'){
   third=r?'출발!':'도루';
   if(!r)hint='투수가 무릎을 들 때  '+key('bomb')+'  도루    •    그대로 타격 가능'
  }
 }
 const names=[third,second,primary];
 document.querySelectorAll('[data-a]').forEach((b,i)=>{if(b.textContent!==names[i])b.textContent=names[i];b.hidden=!names[i]});
 box(28,27,390,133);box(28,27,9,133,mint);
 for(let i of [0,1]){text(Game.brands[g.order[i]][0],52,66+i*52,27,Game.brands[g.order[i]][3],'left');text(g.score[i],240,66+i*52,39);if(side===i)text('◀',269,66+i*52,18,yellow)}
 text(g.inning+' '+(g.bottom?'▼':'▲'),343,63,28,yellow);
 for(let j=0;j<3;j++){c.save();c.translate(343+(1-j)*31,j===1?94:121);c.rotate(Math.PI/4);c.fillStyle=(g.award?g.runners.some(r=>r.pos===j+1):g.loaded[j])?yellow:'#536582';c.fillRect(-11,-11,22,22);c.restore()}
 if(g.field&&!g.hit.foul&&!g.defenseReview){
  c.save();if(g.cameraCut&&g.cameraCut!=='flight'){c.translate(18,471);c.scale(.76,.76)}
  const bags=[[151,386],[245,292],[151,198],[57,292],[151,386]];
  box(28,175,247,235,'#041127ce');
  for(let i=0;i<4;i++){
   const p=bags[i],q=bags[i+1];
   segment(...p,...q,4,'#86a2bc');
   if((g.cut&&g.nextThrow||g.pass?.base||g.queue)===i+1){ring(...q,18,mint,4)}
   c.save();c.translate(...q);c.rotate(Math.PI/4);c.fillStyle=white;c.fillRect(-8,-8,16,16);c.restore()
  }
  for(let r of g.runners){
   if(r.out||r.outAt!=null||r.safe&&r.tag===4)continue;
   if(g.caught&&!r.start||r.pos>=4)continue;
   const pos=r.pos,n=Math.min(3,Math.floor(pos)),k=pos-n,a=bags[n],b=bags[n+1];
   const u=a[0]*(1-k)+b[0]*k,v=a[1]*(1-k)+b[1]*k;
   ring(u,v,14,'#101b36',1,true);ring(u,v,10,r.safe?mint:r.back?pink:yellow,1,true)
  }
  const base=g.cut&&g.nextThrow||g.pass?.base||(g.queue>0?g.queue:0);
  if(base)text(base===4?'홈':base+'루',151,293,27,mint);
  c.restore();
  if(g.runnerControl){
   const top=g.cameraCut&&g.cameraCut!=='flight'?177:422;
   const list=g.runners.filter(r=>r.start).sort((a,b)=>a.start-b.start);
   box(28,top,302,54+43*list.length,'#041127e0');
   text(g.flyLive?'포구 전 · 선행 주의':g.waitTag?'주루 선택  '+g.waitTag.toFixed(1)+'초':'태그업 · 주루',179,top+23,25,mint);
   if(g.waitTag)box(28,top+43,302*g.waitTag/2.1,4,yellow);
   for(const [j,r] of list.entries()){
    const y=top+71+j*43;
    const label=g.flyLive?(r.breakEarly?'선행 중':r.back?'귀루 중':'대기'):r.out?(r.appeal?'귀루 아웃':'태그 아웃'):r.safe?(r.tag===4?'홈인':'세이프'):!g.waitTag&&(r.cancelled||!r.cleared)?'귀루 중':r.blocked?'앞 주자 대기':r.go?(r.start===3?'홈 도전':(r.start+1)+'루 도전'):'대기';
    text(key(['','right','up','left'][r.start])+' '+r.start+'루',50,y,25,white,'left');
    text(label,222,y,24,r.out||r.breakEarly&&g.flyLive?pink:r.safe?mint:yellow)
   }
  }
  if(g.missBase&&!g.event&&!g.pick&&g.state==='field'){
   box(594,165,412,61);
   text((g.missBase===4?'홈':g.missBase+'루')+' 송구 빠짐!',800,196,34,yellow)
  }else if(g.callTime&&g.state==='field'&&g.t-g.callTime<.67)text('페어',800,212,50,mint)
 }
 box(1352,27,220,133);
 for(let i=0;i<3;i++){
  text('BSO'[i],1391,55+i*39,27);
  for(let j=0;j<[3,2,2][i];j++)ring(1440+j*40,55+i*39,12,j<[g.b,g.s,g.outs][i]?[mint,yellow,pink][i]:'#364964',1,true);
 }
 if(g.event&&g.state==='field'){
  box(560,104,480,56);text(g.event,800,132,29,g.errors?pink:yellow)
 }
 if(g.state==='ready'||g.state==='charge'){
  const st=g.strategy;
  const desc=side?[st.pitch,st.shift,st.relay]:[st.bat,st.run,st.lead];
  const changed=desc.filter(v=>!['직접','기본','보통','자동'].includes(v));
  if(changed.length||side&&g.loaded.some(Boolean)){
   const msg=side&&g.loaded.some(Boolean)&&g.tried<2?'방향 + '+key('bomb')+' 견제':changed.join(' · ');
   if(msg){box(30,175,388,54);text(msg,224,202,Math.min(25,361/msg.length),yellow)}
  }
 }
 if(!g.award){
  if(g.carry){
   const f=g.carry.holder,n=g.carry.base;
   const gap=Math.hypot(f.x-Physics.bases[n][0],f.y-Physics.bases[n][1]);
   box(1192,176,380,95);
   text(f.name,1382,204,25,mint);
   const action=g.state==='result'&&g.stealPlay?(g.outOnPlay?' 태그 아웃':' 세이프'):
    g.receiving?g.tagRunner?g.state==='result'?' 태그':' 태그 대기':' 터치':'까지 '+gap.toFixed(1)+' m';
   text((n===4?'홈':n+'루')+action,1382,245,24,yellow)
  }else if(g.pass&&!g.pass.homeTag){
   const s=g.pass,d=Math.hypot(s.pocket.x-s.start.x,s.pocket.y-s.start.y);
   const here=g.cut||g.atBag(s),r=here||s.receiver;
   const valid=r&&r!==g.pick&&g.f.includes(r);
   const gap=valid?Math.hypot(s.end[0]-r.x,s.end[1]-r.y):0;
   const title=(g.cut?'중계':s.base===4?'홈':s.base+'루')+(s.released?' 송구  '+Math.round(d*3.6/s.duration)+' km/h':' 송구 준비');
   const state=!valid?'커버 없음':g.receiving?g.tagRunner?g.state==='result'?'태그':'태그 대기':'포구':s.wild?'악송구':here?'대기':'이동 '+gap.toFixed(1)+' m';
   box(1170,176,402,95);text(title,1371,205,25,yellow);
   text((valid?r.name+'  ':'')+state,1371,246,23,valid?white:pink)
  }else if(g.missBase){
   box(1207,176,365,95);
   text(g.pick?'다시 잡음':g.active.player.name+'  추격',1390,205,26,yellow);
   text(g.pick?g.active.name:'공까지 '+Math.hypot(g.active.x-g.ball.x,g.active.y-g.ball.y).toFixed(1)+' m',1390,246,24)
  }else if(g.stealPlay){box(1207,176,365,61);text(g.steal.base===4?'홈 태그':'포수의 송구',1390,205,28,yellow)
  }else if(g.hit&&!g.defenseReview){box(1207,176,365,95);text('타구  '+g.hit.v+' km/h   •   '+g.hit.angle+'°',1390,205,26,yellow);text('거리  '+Math.round(Math.hypot(g.ball.x,g.ball.y))+' m',1390,246,26)}
  else if(g.p&&['pitch','result'].includes(g.state)){box(1240,175,332,57);text(Physics.pitches[g.p.index][0]+'   '+g.p.speed+' km/h',1406,205,27)}
 }
 if(!g.field&&['ready','charge','wind','pitch'].includes(g.state)){
  const p=g.batter,arm=g.pitcher,accent=Game.brands[g.kit][3];
  const x=g.hand>0?1354:246;
  const y=634;
  const compact=coarse.matches;
  const info=compact?(g.hand>0?1323:259):x;
  if(compact&&g.leadBase&&g.state!=='pitch'){
   box(info-207,167,414,96);
   text((g.line[side]+1)+'번 '+p.name+'   '+p.avg+'   '+p.hr+'홈런',info,192,27,accent);
   text('정확 '+p.contact+'   파워 '+p.power+'   주력 '+p.speed,info,237,24,yellow)
  }else if(!compact||g.state!=='pitch'){
   const yy=compact?263:y;
   box(info-210,yy,420,139);box(info-210,yy,8,139,accent);
   head22(c,p,info-192,yy+11,116);
   text((g.line[side]+1)+'번 '+p.name+'  #'+p.no+'  '+(p.hand>0?'우타':'좌타'),info+66,yy+29,24,accent);
   text('타율 '+p.avg+'   ·   홈런 '+p.hr,info+66,yy+71,24);
   text('정확 '+p.contact+'  파워 '+p.power+'  주력 '+p.speed,info+66,yy+111,21,yellow)
  }
  if(g.state==='ready'||g.state==='charge'||g.state==='wind'){
   const py=compact?211:828;
   if(!compact||!g.leadBase&&g.state!=='wind'){
    box(info-210,py-42,420,84);
    head22(c,arm,info-200,py-36,72);text((arm.throwHand>0?'우투  ':'좌투  ')+arm.name+'   '+arm.windup,info+39,py-19,24,Game.brands[arm.club][3]);
    text('포심 '+arm.fast+' km/h   ·   '+(g.practice?'연습':g.entry(arm).pitches+'구   '+(g.fatigue>.4?'구위 저하':'투구 중')),info+39,py+17,20,g.fatigue>.4?pink:white)
   }
  }
 }
 if(burst>0&&!g.cameraCut){
  c.save();c.globalCompositeOperation='lighter';
  const [cx,cy]=g.state==='impact'?pr(g.p.x,0,g.p.h):[800,456];
  for(let i=0;i<64*prefs.particles/100;i++){
   let a=i*2.4,r=(.5-burst)*(600+(i%8)*116),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
   segment(x,y,x+Math.cos(a)*51,y+Math.sin(a)*51,2+i%5,'rgba(255,175,43,'+burst*force*1.5+')')
  }
  c.fillStyle='rgba(255,203,106,'+Math.max(0,burst-.31)*prefs.flash*.018+')';c.fillRect(0,0,1600,900);c.restore();
 }
 if(g.state==='result'||g.state==='change'){
  const change=g.state==='change';
  if(!change){
   const tight=g.gap!==null&&g.gap<.15;
   const failed=g.loosePlay?g.outOnPlay:/아웃|삼진|실패|헛스윙|병살|삼중살|견제사|인필드/.test(g.label);
   const special=g.scored>0||g.stealPlay||g.turns>=2||tight;
   const dy=g.returnPitch?345:g.cameraCut||g.award?98:g.field?209:203;
   const callX=g.returnPitch?(g.hand>0?1324:276):800;
   const title=g.label;
   headline(c,title,callX,dy,g.returnPitch?62:special?84:70,failed?'#ff9881':g.label==='스트라이크'?yellow:mint,g.t,failed?'#d52455':g.label==='스트라이크'?'#fe7d22':'#168cb0');
   const note=g.tagPlay?(g.scored?'+'+g.scored+'점   ':'')+g.last:g.scored?'+'+g.scored+'점    '+g.score[0]+'  :  '+g.score[1]:tight?'접전!   '+g.gap.toFixed(3)+'초 차':g.last;
   if(note){const width=g.returnPitch?390:g.tagPlay?900:538;box(callX-width/2,dy+65,width,50);text(note,callX,dy+90,25,special?yellow:white)}
   return
  }
  const dy=change?374:g.cameraCut?76:g.field?201:220;
  c.save();c.translate(800,dy);let scale=1+.21*Math.sin(Math.PI*Math.min(1,g.t/.21));c.scale(scale,scale);
  c.transform(1,0,-.12,1,0,0);
  const col=g.label==='홈런'||g.label==='파울'||change?yellow:g.label.includes('아웃')||g.label==='삼진'||g.label==='스트라이크'||g.label==='헛스윙'?pink:mint;
  const call=change?g.inning+'회 '+(g.bottom?'말':'초')+(side?'  •  수비':'  •  공격'):g.label;
  c.textAlign='center';c.textBaseline='middle';c.font='1000 68px Arial,"Malgun Gothic"';c.lineJoin='round';
  c.lineWidth=15;c.strokeStyle='#061534';c.strokeText(call,0,6);c.lineWidth=5;c.strokeStyle='#fcffff';c.strokeText(call,0,0);c.fillStyle=col;c.fillText(call,0,0);c.restore();
  box(561,dy+53,478,49);
  text(change?(side?'코스를 조준하고 '+key('fire')+'로 투구':'공이 올 때 원을 맞춰 스윙'):g.last||((g.line[side]+1)+'번 타자'),800,dy+79,25);
 }else if(hint&&prefs.guide&&!g.defenseReview){
  const w=Math.max(650,Math.min(949,hint.length*24));
  if(g.field||g.state==='ready'||g.state==='charge'){
   const hintY=g.field?side&&!g.pick&&!g.pass?791:862:24;
   const hh=g.field?28:21;
   box(800-w/2,hintY-hh,w,hh*2);text(hint,800,hintY,Math.min(g.field?27:24,1480/hint.length),white)
  }
 }
}


// Optional slow-motion viewer. Run the same simulation without changing the
// user's preferences, match progress or other storage.
if(new URLSearchParams(location.search).has('review')){
 const examples=[
  ['땅볼 · 1루 송구',.098,1.15,.151,'fire',0],
  ['좌타 · 헛스윙',0,1,.304,'fire',1],
  ['강타 · 홈런',0,.982,.134,'swap',0],
  ['지켜본 공',0,1,0,'',0],
  ['우타 · 헛스윙',0,1,.304,'fire',0],
  ...[1,2,3,4].flatMap(base=>[false,true].map(empty=>[
   (base===4?'홈':base+'루')+(empty?' · 수비 지연':' · 정상 포구'),base===3?-.095:.098,base===3?1.062:1.15,base===3?.044:.151,'fire',0,base,empty])),
  ['2루 도루 · 성공',0,1,0,'',1,0,false,.41,1],
  ['3루 도루 · 실패',0,1,0,'',5,0,false,.69,2],
  ['역전 만루 홈런',0,.982,.134,'swap',3,0,false,0,3],
  ['주력 99 · 한바람',0,1,0,'',1,0,false,.41,1],
  ['주력 42 · 강태산',0,1,0,'',4,0,false,.41,1],
  ['파워 54 · 한바람',0,1.04,.134,'swap',0],
  ['파워 99 · 강태산',0,1.04,.134,'swap',3],
  ['삼중살 · 3루 → 2루 → 1루',0,1.14,.108,'fire',8,3],
  ['병살 · 2루 → 1루',0,1.14,.108,'fire',8],
  ['희생플라이 · 태그업',0,.97,.108,'fire',1],
  ['스퀴즈 · 3루 주자',0,1.14,.108,'bomb',8,0,false,.32],
  ['더블스틸',0,1,0,'',2,0,false,.31],
  ['홈스틸 · 투구 중 출발',0,1,0,'',1,0,false,.31],
  ['견제사',0,1,0,'',1],
  ['중계 · 홈 송구',0,.97,.145,'fire',8,4],
  ['알까기 · 추격',0,1.14,.108,'fire',8],
  ['악송구 · 백업',0,1.14,.108,'fire',8],
  ['폭투',0,1,0,'',1],
  ['포일',0,1,0,'',1],
  ['낫아웃',0,1,0,'',1],
  ['만루 · 세 주자 동시 태그업',0,.97,.108,'fire',1],
  ['2·3루만 태그업',0,.97,.108,'fire',1],
  ['뜬공 · 귀루 실패 병살',0,.97,.108,'fire',1],
  ['뜬공 · 귀루 실패 삼중살',0,.97,.108,'fire',1],
  ['선행 후 귀루 성공',0,.97,.108,'fire',1],
  ['우타자 · 타격점 따라 이동',-.34,.63,.108,'fire',8],
  ['좌타자 · 타격점 따라 이동',.34,1.37,.108,'fire',1],
  ['수비 시점 · 주자 확인부터 병살까지',0,1.14,.108,'fire',8],
  ['수비 시점 · 외야 추적과 백업',0,.97,.108,'fire',1],
  ['1루수 · 직접 베이스 터치',-.095,1.062,.044,'fire',0],
  ['1루수 → 투수 · 1루 커버',.15,1.094,.044,'fire',0],
  ['1루 커버 누락 · 송구 빠짐과 백업',.098,1.15,.151,'fire',0,1,true],
  ['1루 견제 · 헤드퍼스트 귀루',0,1,0,'',1],
  ['투구 전 · 사인과 타격 준비',0,1.14,.108,'fire',8],
  ['1루 직접 처리 → 홈 태그 병살',-.095,1.062,.044,'fire',0,1],
  ['1루 아웃 → 2루 역병살',.098,1.15,.151,'fire',0,1],
  ['1루 아웃 뒤 3루 주자 득점',.15,1.094,.044,'fire',0,1],
  ['중견수 · 만루 태그업 홈 직송',0,.97,.108,'fire',1],
  ['중견수 · 만루 태그업 홈 중계',0,.97,.108,'fire',1],
  ['중계 중 송구 변경 · 홈 → 3루',-.088,.96,.108,'fire',1],
  ['타석 루틴 · 한바람 · 짧은 스텝',0,1,.108,'fire',0],
  ['타석 루틴 · 강태산 · 넓은 스탠스',0,1,.134,'swap',3],
  ['타석 루틴 · 박이든 · 레그 킥',0,1,.108,'fire',5],
  ['타석 루틴 · 류지환 · 두 번 찍기',0,1,.108,'fire',1],
  ['타석 루틴 · 최도윤 · 좌타',0,1,.108,'fire',6],
  ['타석 루틴 · 정한결 · 우타',0,1,.108,'fire',7],
  ['2루 주자 · 3루 돌아 홈까지',0,.97,.145,'fire',8],
  ['포수 · 높은 포심 포구와 송구',0,1,0,'',0],
  ['포수 · 낮은 스플리터 포구와 송구',0,1,0,'',1],
  ['포수 · 왼쪽 폭투와 2루 송구',0,1,0,'',0],
  ['우타 · 낮은 공 번트',.15,.7,.162,'bomb',0],
  ['좌타 · 높은 공 번트',-.15,1.27,.148,'bomb',1],
  ['강스윙 · 헛스윙과 회복',0,1,.322,'swap',3],
  ['늦은 스윙 · 포수 포구',0,1,.034,'fire',0],
  ['늦은 번트 · 포수 포구',0,1,.034,'bomb',0],
  ['우타 · 높은 공 번트',.15,1.27,.162,'bomb',0],
  ['좌타 · 낮은 공 번트',-.15,.7,.148,'bomb',1],
  ['홈스틸 작전 · 투구 전 출발',0,1,0,'',1],
  ['더블스틸 · 후속 주자 슬라이딩',0,1,0,'',2,0,false,.31],
  ['만루 볼넷 · 밀어내기',0,1,0,'',4],
  ['몸에 맞는 공 · 1·3루',.44,1,0,'',4],
  ['고의사구 · 2루 주자 귀루',0,1,0,'',4],
  ['볼넷과 3루 도루 · 태그 승부',0,1,0,'',4,0,false,.44],
  ['같은 몸쪽 공 · 간격을 둔 우타자',0,1,0,'',4],
  ['좌타자 · 팔에 맞는 공',-.19,1,0,'',1],
  ['우타자 · 앞다리에 맞는 공',.42,1,0,'',0],
  ['같은 몸쪽 공 · 물러선 좌타자',.28,1,0,'',1]
 ];
 const bar=document.querySelector('header');
 document.querySelector('main').style.width='min(100vw, calc((100dvh - 44px)*16/9))';
 bar.innerHTML='<a href="./?v=2.7.9">경기 시작</a><select aria-label="장면" id="scene"></select><button id="prev" aria-label="이전 프레임">◀</button><button id="slow">재생</button><button id="next" aria-label="다음 프레임">▶</button><input id="seek" aria-label="프레임" type="range" min="0" step="1"><output id="frameNo"></output>';
 bar.style.cssText='height:42px;gap:clamp(2px,1vw,12px);padding:3px;font:bold clamp(10px,1.6vw,14px) Arial';
 for(const e of bar.children)e.style.cssText='font-size:inherit;min-width:0;white-space:nowrap;padding:4px;border-radius:3px';
 $('scene').style.cssText+=';max-width:25vw;background:#183559;color:white;border:1px solid #4d759c';
 $('seek').style.cssText+=';width:min(31vw,450px);flex:1 1 auto;accent-color:#5cffcb';
 $('frameNo').style.cssText+=';min-width:6.5em;text-align:center;color:#69ffdc';
 $('menu').hidden=true;
 examples.forEach(([n],i)=>$('scene').add(new Option(n,i)));
 const seek=$('seek');
 let sample,clock=0,playing=false;
 const input={x:0,y:0},opt={...prefs,cinema:true};
 function init(){
  const [,ax,ah,,,hand]=examples[$('scene').selectedIndex];
  const defend=$('scene').selectedIndex>=50&&$('scene').selectedIndex<=52;
  sample=defend?new Game(3,1,()=>{},[8,8],0,true,[1,0],1):new Game(3,1,()=>{},[8,8],0,true);
  sample.phase('wind');sample.p=Physics.pitch(0,0,1);
  const base=examples[$('scene').selectedIndex][6];
  const on=examples[$('scene').selectedIndex][9];
  if(on)sample.loaded=[true,on>=2,on>=3];
  if(on===3)sample.score=[1,4];
  if(base)sample.loaded=[base>=2,base>=3,base>=4];
  sample.line[sample.side]=hand;sample.x=ax;sample.h=ah;sample.setFeet();clock=-1;
  const id=$('scene').selectedIndex;
  if(id>=20){
   sample.clearBases();
   const setup={20:[3,6],21:[0],22:[-1,-1,0],23:[-1,-1,0],24:[0,1],25:[-1,-1,0],26:[3],27:[0],30:[0],31:[0],33:[7,5,0],34:[7,5,0],35:[3],36:[3,6],37:[3],40:[0],45:[0],47:[-1,-1,3],48:[3],49:[-1,-1,7],59:[-1,0]};
   (setup[id]||[]).forEach((slot,k)=>{if(slot>=0)sample.put(k+1,sample.teams[0][slot])});
   if(defend){
    [7,5,0].forEach((slot,k)=>sample.put(k+1,sample.teams[1][slot]));
    sample.strategy.relay=id===50?'직송':'중계'
   }
   if(id>=72&&id<=75){
    sample.b=3;sample.p=Physics.pitch(0,id===73?-sample.hand*.51:.44,1);
    const slots=[[3,2,1],[3,-1,1],[-1,2],[-1,3]][id-72];
    slots.forEach((slot,k)=>{if(slot>=0)sample.put(k+1,sample.teams[0][slot])});
    if(id===74){sample.b=0;sample.phase('ready');sample.p=null}
   }
   if(id===76){
    sample.b=3;sample.p=Physics.pitch(0,-.51,1);
    sample.put(1,sample.teams[0][3]);sample.put(3,sample.teams[0][1])
   }
   if(id===77||id===79)sample.p=Physics.pitch(0,.58,1.46);
   if(id===78)sample.p=Physics.pitch(0,-.51,.58);
   if(id===22)sample.tagChoice='도전';
   if(id>=24&&id<=26)sample.strategy.lead='과감';
   if(id===24||id===71)sample.strategy.run='더블스틸';
   if(id===71){sample.put(1,sample.teams[0][3]);sample.put(2,sample.teams[0][1])}
   if(id===70){
    sample.put(3,sample.teams[0][0]);sample.strategy.run='홈스틸';sample.strategy.lead='과감';sample.phase('ready')
   }
   if(id===59){sample.outs=2;sample.defenseReview=sample.baseReview=true}
   if(id===46||id>=53&&id<59){sample.phase('ready');sample.tried=true}
   if(id===45){sample.strategy.lead='보통';sample.phase('ready');sample.pickoff(1)}
   if(id===26){sample.phase('ready');sample.pickoff(1)}
   // Repeatable adverse rolls for skill drills. Every drill uses the match engine.
   if(id===28||id>=30&&id<=32)sample.rng=()=>0;
   if(id===29){let tested=false;sample.rng=()=>{if(!tested){tested=true;return .99}return 0}}
   if(id===30)sample.p=Physics.pitch(0,.49,.4);
   if(id===63||id===64||id===68||id===69)sample.p=Physics.pitch(0,ax,ah);
   if(id>=60&&id<=62){
    const [type,x,h]=[[0,.48,1.6],[6,-.46,.42],[2,-.49,.39]][id-60];
    const p=sample.pitcher;
    sample.p=Physics.pitch(type,x,h,0,1,{arm:p.throwHand,x:-p.throwHand*.26*p.build,h:1.85*p.tall});
    if(id===62){sample.put(1,sample.teams[0][3]);sample.rng=()=>0}
   }
   if(id===32)sample.s=2;
   if(id===40||id===41){sample.defenseReview=true;sample.phase('ready')}
  }
 }
 function advance(){
  const [,,,rem,action,,base,empty,jump]=examples[$('scene').selectedIndex];
  for(let i=0;i<4;i++){
   if($('scene').selectedIndex===74&&sample.state==='ready'&&sample.t>=.85)sample.grantFirst('고의사구');
   if($('scene').selectedIndex===45&&clock===6&&i===0)sample.press('bomb');
   if(($('scene').selectedIndex===46||$('scene').selectedIndex>=53)&&sample.state==='ready'&&sample.t>=($('scene').selectedIndex===70?1.84:1.22))sample.phase('wind');
   if(sample.defenseReview&&sample.state==='ready'&&sample.t>=1.04)sample.phase('wind');
   if(jump&&sample.state==='wind'&&sample.t>=jump&&!sample.steal)sample.press('bomb');
   if(sample.side&&sample.state==='pitch'&&!sample.swing&&sample.remaining<=.137){
    // The same batter, aim and timing for all three defensive choices.
    sample.swing=1;sample.swingT=sample.t;sample.ax=sample.x;sample.ah=sample.h;sample.cpuLate=.00258
   }
   if(action&&sample.state==='pitch'&&!sample.swing&&sample.remaining<=rem)sample.press(action);
   if($('scene').selectedIndex===52&&sample.cut&&sample.pass?.released&&!sample.redirected){
    sample.press('fire',-1,0);sample.redirected=true
   }
   if(base&&sample.state==='field'&&!sample.setupPlay){
    // Simulate a defender out of position. Run actual throw physics
    // and recovery, with no changes to the live game or its controls.
    sample.setupPlay=true;sample.queue=base;
    if(empty)sample.cover[base]=null;
   }
   const scene=$('scene').selectedIndex;
   if(scene===59&&sample.state==='field'&&!sample.sent&&sample.t>=.37){
    sample.press('fire');sample.sent=true
   }
   if(scene>=35&&scene<=37&&sample.flyLive&&!sample.sent){sample.press('fire');sample.sent=true}
   if(scene===37&&sample.sent&&!sample.recall&&sample.flyLive&&sample.t>.48){sample.press('bomb',1,0);sample.recall=true}
   if(sample.waitTag&&!sample.chosen){
    sample.chosen=true;
    if(scene===33)sample.press('fire');
    if(scene===34){sample.press('fire',-1,0);sample.press('fire',0,1)}
   }
   if(scene===38||scene===39){
    const d=scene===38?1:-1;
    const move=clock<33?1:clock<51?0:clock<71?-1:0;
    sample.step({x:d*move,y:d*move},{...opt,sx:100,sy:100,acc:100,brake:100})
   }else sample.step(input,opt);

  }
  clock++
 }
 function paint(i){
  i=Physics.clamp(i,0,+seek.max);
  if(clock>i)init();
  while(clock<i)advance();
  const prev=[prefs.detail,prefs.cinema];
  try{prefs.detail=false;prefs.cinema=!sample.defenseReview;draw(sample,0)}
  finally{[prefs.detail,prefs.cinema]=prev}
  seek.value=clock;$('frameNo').textContent=(clock+1)+' / '+(Number(seek.max)+1)
 }
 function stop(){cancelAnimationFrame(loopId);playing=false;$('slow').textContent='재생'}
 function choose(){
  stop();init();
  while(clock<1150&&!(sample.state==='result'&&sample.t>=(sample.runners.length===4&&sample.label==='홈런'?2.38:sample.returnPitch?.995:sample.playBase===1&&!sample.picking&&sample.done?1.36:sample.runners.some(r=>r.slide)?.85:.48)))advance();
  seek.max=clock;init();paint(0)
 }
 let then=0,loopId=0;
 function loop(t){
  if(!playing)return;
  if(t-then>=(sample.defenseReview||($('scene').selectedIndex===46||$('scene').selectedIndex>=53)?19:44)){then=t;paint(clock+1)}
  if(clock>=Number(seek.max))stop();else loopId=requestAnimationFrame(loop)
 }
 $('slow').onclick=()=>{
  if(playing)return stop();
  if(clock>=Number(seek.max))paint(0);
  playing=true;$('slow').textContent='정지';loopId=requestAnimationFrame(loop)
 };
 $('scene').onchange=choose;seek.oninput=()=>{stop();paint(+seek.value)};
 $('prev').onclick=()=>{stop();paint(clock-1)};$('next').onclick=()=>{stop();paint(clock+1)};
 addEventListener('keydown',e=>{
  if(e.target===$('scene')||e.altKey||e.ctrlKey||e.metaKey)return;
  const id={ArrowLeft:'prev',ArrowRight:'next',Space:'slow'}[e.code];
  if(id){e.preventDefault();$(id).click()}
 },true);
 const options=new URLSearchParams(location.search);
 const scene=Number(options.get('scene'));
 if(Number.isInteger(scene)&&examples[scene])$('scene').selectedIndex=scene;
 choose();paint(Math.trunc(Number(options.get('frame')))||88);Promise.all([draw.ready,portraits22.decode()]).then(()=>{paint(clock);if(options.get('play')==='1'&&!playing)$('slow').click()},()=>{bar.textContent='선수를 불러오지 못했습니다. 새로고침해 주세요.'})
}
