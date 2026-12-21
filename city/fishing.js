// SPDX-License-Identifier: GPL-2.0-only
;(()=>{
'use strict';
const spots=['갈대밭','바위섬','잔교','물골'],fish=['붕어','잉어','향어','메기','동자개','피라미','누치','가물치'];
const memory={},storage='city.yeoul.records.1';
let active;
// Installed before SDL binds its global keyboard listeners. While the modal
// owns focus, the space bar operates the rod, never the map pause shortcut.
function routeKey(e){
 if(!active)return;
 e.stopImmediatePropagation();
 if(e.type!=='keypress')active.keys(e)
}
if(typeof window!=='undefined')for(const type of ['keydown','keyup','keypress'])window.addEventListener(type,routeKey,true);
function fishing({townId,tile,townName,practice=false}={}){
 if(active)return true;
 const s=createAngler(),host=document.createElement('dialog'),root=document.createElement('div');
 const methods=['릴낚시 · 원투','들낚시 · 민장대'];
 // Start at the reeds with a short fixed line. The reel has its own launch controls.
 s.method=1;
 if(!host.showModal||!root.attachShadow)return false;
 host.style.cssText='position:fixed;inset:0;box-sizing:border-box;margin:auto;width:100vw;height:100dvh;max-width:none;max-height:none;border:none;background:#0c2026;padding:0;overflow:auto;color:white;';
 host.appendChild(root);const sh=root.attachShadow({mode:'open'});
 sh.innerHTML=`<style>
 *{box-sizing:border-box}section{font:clamp(14px,1vw,22px)/1.45 "Malgun Gothic",sans-serif;letter-spacing:-.025em;min-height:100dvh;background:radial-gradient(ellipse at top,#183f46,#081b21 80%);color:#ecf8f5;padding:0 max(10px,2vw) 12px;display:flex;flex-direction:column;justify-content:center}
 header,footer,.bar,.actions,.tools,.record{display:flex;align-items:center;gap:.55em;flex-wrap:wrap}
 header{justify-content:space-between;padding:.7em 0}strong{font-size:1.3em}small,label{color:#b7d8d6}button,select{font:inherit;color:inherit;border:1px solid #406369;background:#16343c;padding:.48em .85em;border-radius:.58em;cursor:pointer;touch-action:manipulation}
 button:hover,button:focus-visible,select:hover{border-color:#f8d98e}button:disabled,select:disabled{opacity:.6;cursor:default}
 button.selected,#action{background:#ffdb8a;color:#112b31;border-color:transparent;font-weight:800}#action{min-width:9em;font-size:1.12em;user-select:none;touch-action:none}#action:active{background:#fff0c5}
 main{width:min(100%,144dvh);margin:auto}figure{margin:0;position:relative;background:#183b43;border-radius:1em;overflow:hidden;box-shadow:0 8px 26px #0003}
 canvas{display:block!important;width:100%!important;height:auto!important;aspect-ratio:2;touch-action:none;cursor:crosshair}
 .badge{position:absolute;top:1em;left:1em;background:#09212cd9;padding:.5em .85em;border-radius:.5em;pointer-events:none}
 .bar{margin:.7em 0;justify-content:space-between}.tools{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:.65em}label{display:grid;font-size:.92em;gap:.22em}select{width:100%;min-width:0;color:#fff;padding:.45em}
 footer{justify-content:space-between;padding:1em 0}#message{font-weight:700;font-size:1.1em}#status{color:#a5d7cd}#meters{display:flex;gap:.8em;align-items:center}progress{accent-color:#70e3c0;width:8em}progress.hot{accent-color:#ff7859}
 .record{border-top:1px solid #39585c;padding:.7em 0;justify-content:space-between}.record b{color:#ffdd96}
 #book{display:grid;grid-template-columns:repeat(4,1fr);gap:.5em}#book div{padding:.7em;border-radius:.6em;background:#183942}#book span{display:block;color:#b8d7cc}
 [hidden]{display:none!important}@media(max-width:760px){main{width:100%}.tools{grid-template-columns:repeat(3,1fr)}#book{grid-template-columns:repeat(2,1fr)}button{padding:.5em .6em}.bar,.actions{gap:.3em}#action{min-width:7em}.badge{font-size:12px;top:.4em;left:.4em}header strong{font-size:1.1em}footer{padding:.55em 0}.actions{width:100%}.actions button:first-child{flex:1}}
 @media(max-height:520px) and (orientation:landscape){section{display:block}main{width:100%}figure{width:59%;float:left;margin-right:1%}.tools{grid-template-columns:repeat(3,1fr)}footer{display:grid;padding:.25em 0}.actions{gap:.2em}button,select,#action{font-size:13px;padding:.4em}header,.bar{margin:0;padding:.25em 0}.record{clear:both}}
 .tools label{min-width:0}.tools label.specific{color:#ffdd96}#meters #lift{color:#ffdd96}
 #meters #lift.running{color:#ff9574}#action:disabled{cursor:default}
 .record{gap:.55em}.record>span{overflow-wrap:anywhere}footer>div:first-child{min-width:0;flex:1 1 22em}
 #message,#status{word-break:keep-all}#status{font-variant-numeric:tabular-nums;font-size:.94em}
 .badge{max-width:72%;font-variant-numeric:tabular-nums}
 @media(max-width:900px){.tools{grid-template-columns:repeat(3,minmax(0,1fr))}.tools select{font-size:13px;padding:.45em .18em}.tools{gap:.45em}.actions{flex:1 1 auto}.actions #action{flex:1}}
 @media(max-height:520px) and (orientation:landscape){figure{width:54%}.tools select{font-size:12px}footer{font-size:13px}.actions #action{min-width:6em}footer>div:first-child{min-height:5em}}
 @media(max-width:420px){.badge{font-size:11px;max-width:73%}#methods{flex:1}#methods button{flex:auto}.bar{row-gap:.5em}.record{font-size:13px}#message{font-size:1em}footer>div:first-child{min-height:3.3em}}
 #methods,#spots{display:flex;gap:.3em;flex-wrap:wrap}#methods{background:#09242b;border-radius:.65em;padding:3px}
 #methods button:not(.selected){background:transparent;border-color:transparent}#methods button:focus-visible{outline:2px solid #ffdb8a}
 #meters{flex-wrap:wrap;gap:.45em}#meters progress{width:clamp(3.5em,11vw,8em)}
 #launch label{display:flex;gap:1em;align-items:center;color:#ffdb8a}#force{flex:1;accent-color:#ffdb8a}
 @media(max-width:640px){#spots{width:100%}#spots button{flex:1}#methods button,#night{padding:.42em .48em;font-size:.93em}}
 header{position:sticky;top:0;z-index:3;background:#13353d;border-bottom:1px solid #467079;display:grid;grid-template-columns:minmax(0,1fr) auto auto;padding:.4em 0;gap:.4em}
 header strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #leave{border:1px solid #ffe9b4;background:#ffda86;color:#11292f;font-weight:800;min-height:42px;white-space:nowrap}
 #leave:hover,#leave:focus-visible{outline:2px solid white;outline-offset:2px;background:#ffeab9}
 #leave kbd{font:.83em system-ui;border:1px solid #70582c;border-radius:4px;padding:0 .3em;margin-left:.5em}
 @media(max-width:680px){#leave kbd,#place{display:none}header{font-size:13px;gap:.22em}header button{padding:.4em .5em}}
 @media(max-width:365px){header{grid-template-columns:1fr auto}header strong{display:none}}
 @media(max-height:390px){#leave{min-height:34px}header{padding:.18em 0}}
 </style><section><main>
 <header><strong>여울낚시　<small id="place"></small></strong><div><button id="artmode">실사풍</button> <button id="audio">소리 끔</button></div><button id="leave" type="button" aria-keyshortcuts="Escape">도시로 나가기<kbd aria-hidden="true">Esc</kbd></button></header>
 <div class="bar"><div id="spots"></div><div id="methods" role="group" aria-label="낚시 방식"></div><button id="night">낮 · 밤으로 변경</button></div>
 <figure><canvas width="960" height="480" aria-label="물 위를 눌러 채비를 던지세요"></canvas><div class="badge" id="badge"></div></figure>
 <div id="launch" hidden><label>원투 거리 <progress id="force" max="100" aria-label="투척 거리 비율"></progress></label></div>
 <footer><div><div id="message" role="status"></div><div id="status"></div><div id="meters" hidden>장력 <progress max="100" aria-label="장력"></progress> 남은 거리 <progress max="100" aria-label="남은 거리"></progress><span id="lift" hidden></span></div></div>
 <div class="actions"><button id="action"></button><button id="net" hidden>뜰채</button><button id="reset">회수</button></div></footer>
 <div class="tools"></div><div class="record"><span id="score"></span><button id="log">도감 · 낚시 일지</button></div><div id="book" hidden></div><div id="journal" hidden></div>
 <small id="save"></small>
 </main></section>`;
 const $=id=>sh.getElementById(id),canvas=sh.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 const standalone=tile==null&&!practice;
 $('place').textContent=tile==null?'호수 체험':(townName||'')+' '+tile+'번지';
 let scores=memory,local=true;
 try{const v=JSON.parse(localStorage.getItem(storage));if(v&&typeof v==='object'&&!Array.isArray(v))scores=Object.assign(memory,v)}catch{local=false}
 let frame,last=0,elapsed=0,held=false,phase='',sound,muted=true,ended=false,attempts=0,session=0;
 const controls=[],fields={};
 const setText=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v};
 function tone(freq,delay=0,volume=.065,duration=.24){
  if(muted||!sound)return;
  const o=sound.createOscillator(),gain=sound.createGain(),now=sound.currentTime+delay;
  o.frequency.value=freq;gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);o.connect(gain).connect(sound.destination);o.start(now);o.stop(now+duration+.02)
 }
 $('artmode').onclick=()=>{s.pixel=!s.pixel;$('artmode').textContent=s.pixel?'픽셀풍':'실사풍'};
 $('audio').onclick=()=>{if(!window.AudioContext)return;sound??=new AudioContext();sound.resume();muted=!muted;$('audio').textContent=muted?'소리 끔':'소리 켬';tone(524)};
 
 const shared=['bait','line','hook'];
 const rigs=[['power','sinker','drag',...shared],['poleLength','float','depth',...shared]];
 const specs={
  power:['투척력',['근거리 24m','중거리 42m','원거리 60m']],
  sinker:['봉돌',['15g','25g','35g']],
  drag:['드랙',['약하게','보통','강하게']],
  poleLength:['민장대 길이',['2.4m','3.3m','4.2m']],
  float:['찌',['가벼운 찌','표준 찌','무거운 찌']],
  depth:['찌밑 수심',Array.from({length:10},(_,i)=>(i+1)/2+'m')],
  bait:['미끼',['떡밥','지렁이','새우']],
  line:['낚싯줄',['가는 줄','표준 줄','굵은 줄']],
  hook:['바늘',['작은 바늘','중간 바늘','큰 바늘']]
 };
 const choice=(k,v)=>specs[k][1][k==='depth'?v*2-1:v];
 const meters=n=>Number.isFinite(n)?n.toFixed(1)+'m':'—';
 const aims=[[180,270],[567,333]];
 [s.x,s.y]=aims[s.method];
 // The projection used by angler.js is strongly foreshortened beyond 7 metres.
 // Interpolate in metres first, otherwise half-power would land at the bank.
 let launch=null;
 function reelTarget(){
  const {x,y,started,clock}=launch;
  // Input duration must not shrink with the frame-rate limit on fish physics.
  const heldSeconds=clock==null?elapsed-started:Math.max(0,(performance.now()-clock)/1000);
  return s.preview(x,y,.25+.75*Math.min(1,heldSeconds/1.25))
 }
 // Preserve older catches, supplying defaults only for new equipment.
 const previous=Array.isArray(scores.trips)?scores.trips:[];
 scores.trips=[];
 for(const r of previous){
  if(!r||!fish.includes(r.fish)||!Number.isInteger(r.spot)||!spots[r.spot]||typeof r.night!=='boolean'||![r.time,r.x,r.y,r.bottom,r.length,r.weight].every(Number.isFinite))continue;
  const method=r.method===1?1:0,rig=rigs[method];
  const trip={...r,method};
  for(const k of ['poleLength','power','sinker','drag'])if(rig.includes(k)&&trip[k]==null)trip[k]=1;
  if(!rig.every(k=>Number.isFinite(trip[k])&&choice(k,trip[k])))continue;
  for(const k of rigs[1-method])if(!rig.includes(k))delete trip[k];
  scores.trips.push(trip);
  if(scores.trips.length===20)break
 }
 function showBook(){
  const journal=$('journal');journal.replaceChildren();
  journal.textContent=scores.trips.length?'최근 조과 · 최대 20건':'물고기를 잡으면 위치와 채비가 여기에 기록됩니다.';
  for(const r of scores.trips){
   const row=document.createElement('div'),btn=document.createElement('button'),desc=document.createElement('span');
   row.className='record';desc.style.whiteSpace='pre-line';
   desc.textContent=new Date(r.time).toLocaleString('ko-KR')+' · '+r.fish+' '+r.length+'㎝ / '+r.weight+'g · '+spots[r.spot]+' '+(r.night?'밤':'낮')+' · 바닥 '+meters(r.bottom)+(r.castDistance?' · 거리 '+meters(r.castDistance):'')+'\n'+methods[r.method]+' · '+rigs[r.method].map(k=>(['sinker','drag','depth','poleLength'].includes(k)?specs[k][0]+' ':'')+choice(k,r[k])).join(' · ');
   btn.textContent='자리와 채비 적용';btn.disabled=!idle();
   btn.onclick=()=>{
    if(!idle())return;
    for(const k of ['x','y','spot','night','method',...rigs[r.method]])s[k]=r[k];
    aims[s.method]=[s.x,s.y];reset();$('log').click();canvas.scrollIntoView({block:'center'});
    $('status').textContent=methods[r.method]+' 자리와 채비를 불러왔습니다.'
   };
   row.append(desc,btn);journal.append(row)
  }
  let n=0,best=0;$('book').replaceChildren();
  fish.forEach(name=>{const v=scores[name],item=document.createElement('div'),sub=document.createElement('span');item.textContent=name;
   if(v){n+=Number(v.n)||0;best=Math.max(best,+v.cm||0);sub.textContent=v.n+'마리 · 최대 '+v.cm+'㎝ · '+v.g+'g'}else sub.textContent='미발견';
   item.appendChild(sub);$('book').appendChild(item)});
  $('score').textContent='이번 낚시 '+session+'마리 / '+attempts+'회　누적 '+n+'마리　최장 '+best+'㎝';
  $('save').textContent=(local?'이 브라우저에 개인 기록 저장':'기록은 이번 접속 동안만 유지')+(standalone?'':' · 도시 시간은 게임 설정을 따릅니다 · 회사 자금 차감 없음')
 }
 $('log').onclick=()=>{$('journal').hidden=$('book').hidden=!$('book').hidden;$('log').textContent=$('book').hidden?'도감 · 낚시 일지':'기록 닫기';if(!$('book').hidden)$('book').scrollIntoView({block:'nearest'})};
 const idle=()=>!launch&&['ready','landed','lost'].includes(s.phase);
 const reset=()=>{launch=null;held=false;s.reset();phase='';update()};
 spots.forEach((name,i)=>{const el=document.createElement('button');el.textContent=name;el.onclick=()=>{s.spot=i;reset()};$('spots').appendChild(el);controls.push(el)});
 $('night').onclick=()=>{s.night=!s.night;reset()};controls.push($('night'));
 for(const [key,[title,opts]] of Object.entries(specs)){
  const label=document.createElement('label'),sel=document.createElement('select');
  if(!shared.includes(key))label.className='specific';
  label.textContent=title;fields[key]={sel,label};
  opts.forEach((o,i)=>sel.add(new Option(o,key==='depth'?(i+1)/2:i)));
  sel.value=s[key];
  sel.onchange=()=>{
   if(!rigs[s.method].includes(key)||(!idle()&&key!=='drag'))return;
   s[key]=Number(sel.value);
   if(idle())reset();else {update();sel.blur?.()}
  };
  label.appendChild(sel);sh.querySelector('.tools').appendChild(label)
 }
 methods.forEach((name,i)=>{
  const el=document.createElement('button');el.textContent=name;
  el.onclick=()=>{if(idle()&&s.method!==i){s.method=i;[s.x,s.y]=aims[i];reset()}};
  $('methods').appendChild(el);controls.push(el)
 });
 let nextClick=0;
 function update(){
  const p=s.phase,changed=p!==phase;
  if(changed){
   phase=p;held=false;
   if(p==='cast')attempts++;
   if(p==='bite'){
    if(s.method){tone(554);tone(739,.15)}
    else {tone(1480);tone(1976,.055);tone(1480,.13)}
   }
   if(p==='lost')tone(220);
   if(p==='landed'){
    session++;scores.trips.unshift({time:Date.now(),...Object.fromEntries([...rigs[s.method],"castDistance","method","night","spot","x","y","bottom","length","weight","fish"].map(k=>[k,s[k]]))});scores.trips.length=Math.min(scores.trips.length,20);const rec=scores[s.fish]||{n:0,cm:0,g:0};
    scores[s.fish]={n:rec.n+1,cm:Math.max(s.length,rec.cm),g:Math.max(rec.g,s.weight)};
    try{localStorage.setItem(storage,JSON.stringify(scores))}catch{local=false}
    tone(660);tone(880,.12);tone(1320,.25)
   }
   controls.forEach(c=>c.disabled=!idle());
   [...$('methods').children].forEach((c,i)=>{c.classList.toggle('selected',i===s.method);c.setAttribute('aria-pressed',i===s.method)});
   for(const [k,{label,sel}] of Object.entries(fields)){
    label.hidden=!rigs[s.method].includes(k);
    sel.disabled=label.hidden||(!idle()&&k!=='drag');sel.value=s[k]
   }
   $('lift').hidden=false;
   [...$('spots').children].forEach((c,i)=>{c.classList.toggle('selected',i===s.spot);c.setAttribute('aria-pressed',i===s.spot)});
   $('night').textContent=s.night?'밤 · 낮으로 변경':'낮 · 밤으로 변경';
   $('action').disabled=p==='cast';$('reset').hidden=idle();$('net').hidden=p!=='fight';$('meters').hidden=p!=='fight';
   $('launch').hidden=!launch;
   const castLabel=s.method?'민장대 앞치기':'눌렀다 놓아 원투';
   canvas.setAttribute('aria-label',idle()?(s.method?'가까운 물을 눌러 찌 놓기':'던질 방향을 누르고 있다가 놓아 원투'):launch?'놓아서 던지기':p==='fight'?(s.method?'눌러 대 세우기':'눌러 릴 감기'):'물고기가 물면 눌러 챔질');
   $('action').textContent=({ready:castLabel,cast:'던지는 중',wait:'챔질',nibble:'챔질',bite:'지금 챔질!',fight:s.method?'꾹 눌러 대 세우기':'꾹 눌러 릴 감기',landed:castLabel,lost:castLabel})[p];
   $('status').textContent=({ready:s.method?'앞치기 후 찌가 크게 솟거나 잠기면 채세요. 줄 길이는 고정됩니다.':'물 위나 스페이스 키를 길게 누를수록 멀리 던집니다. 초릿대가 휘면 채세요.',cast:'',wait:'',nibble:'',bite:'',fight:'',landed:s.weight+'g · 놓아주었습니다',lost:'채비를 바꾸거나 다시 던지세요'})[p];
   showBook()
  }
  const pole=s.method===1;
  if(launch){
   const {distance,ratio}=reelTarget();
   $('force').value=ratio*100;
   setText('action','놓아서 던지기');
   setText('message','예상 투척 거리 '+meters(distance)+' · 원하는 거리에서 놓으세요.');
   setText('status','최대 거리에서 멈춥니다. 회수를 누르면 취소됩니다.');
   setText('badge',spots[s.spot]+' · 릴 원투 · 봉돌 '+choice('sinker',s.sinker));return
  }
  setText('message',p==='ready'?(pole?'가까운 물을 한 번 눌러 찌를 놓으세요.':'물 위를 누르고 거리를 맞춘 뒤 놓으세요.'):s.message);
  if(p==='fight'){
   const [a,b]=sh.querySelectorAll('#meters progress');a.value=s.tension;b.value=s.remaining;a.classList.toggle('hot',s.tension>72);
   $('net').disabled=s.remaining>15;$('net').classList.toggle('selected',s.remaining<=15);
   $('lift').classList.toggle('running',!pole&&!!s.run);
   if(pole){
    setText('lift','대 높이 '+Math.round(s.lift*100)+'% · 물고기 체력 '+Math.round(s.stamina*100)+'%');
    setText('status','장력 30~70% 유지 · 누르면 세우고 놓으면 낮추기')
   }else{
    setText('lift',s.run?'드랙 작동 · 줄 풀림':held?'릴 감는 중':'드랙 '+choice('drag',s.drag));
    setText('status','거리 '+meters(s.distance)+' · 저항 '+Math.round(s.pull*100)+'% · 드랙 조절 가능');
    if(s.run&&!muted&&elapsed>=nextClick){
     nextClick=elapsed+.12;
     tone(1070,.0,.013,.042);tone(1350,.04,.01,.035)
    }
   }
   setText('action',s.remaining<=15?'뜰채로 건지기':pole?'꾹 눌러 대 세우기':'꾹 눌러 릴 감기');
  }
  if(['wait','nibble','bite'].includes(p)){
   const water='바닥 '+meters(s.bottom)+' · ';
   const signal=pole?'미끼 '+meters(s.level):s.settled?'봉돌 안착':'봉돌 침강 중';
   const cue=p==='bite'?'화면 또는 스페이스 키':s.biteStyle||('바람 '+s.wind.toFixed(1)+'m/s');
   setText('status',water+signal+' · '+cue)
  }
  const range=pole?'최대 '+[4,5.5,7][s.poleLength]+'m':'최대 '+[24,42,60][s.power]+'m';
  const target=idle()?range:meters(s.castDistance);
  setText('badge',p==='fight'?s.fish+' · 장력 '+Math.round(s.tension)+'% · 남은 거리 '+Math.ceil(s.remaining)+'%':spots[s.spot]+' · '+(s.night?'밤':'낮')+' · '+target+' · '+(pole?'민장대 · 찌밑 '+meters(s.depth):'릴 원투 · 봉돌 '+choice('sinker',s.sinker)))
 }
 function use(x,y,input){
  if(launch)return;
  if(idle()){
   if(!Number.isFinite(x)||!Number.isFinite(y))[x,y]=aims[s.method];
   else x=Math.max(180,Math.min(704,x));
   y=Math.min(395,Math.max(s.night?274:253,y));
   aims[s.method]=[x,y];
   s.reset();
   if(!s.method&&input!=null){
    launch={x,y,started:elapsed,clock:globalThis.performance?.now(),input};phase=''
   }else s.cast(x,y)
  }
  else if(s.phase==='fight'){if(s.remaining<=15)s.net();else held=true}
  else s.strike();
  update()
 }
 function release(input){
  held=false;
  if(!launch||input!==launch.input)return;
  const {x,y}=reelTarget();
  launch=null;s.cast(x,y);update()
 }
 function stop(){held=false;if(launch)reset()}
 for(const el of [canvas,$('action')]){
  el.onpointerdown=e=>{if(!e.isPrimary||e.button!==0||launch)return;e.preventDefault();el.setPointerCapture(e.pointerId);
   if(el===canvas&&idle()){
    const b=canvas.getBoundingClientRect(),y=(e.clientY-b.top)*480/b.height;
    if(y<210)return;use((e.clientX-b.left)*960/b.width,y,e.pointerId)
   }else use(undefined,undefined,e.pointerId)
  };
  el.onpointerup=e=>release(e.pointerId);
  el.onlostpointercapture=el.onpointercancel=e=>{if(!launch||launch.input===e.pointerId)stop()};
  el.oncontextmenu=e=>e.preventDefault()
 }
 $('action').onclick=e=>{if(e.detail===0)use()};
 $('reset').onclick=reset;$('net').onclick=()=>{s.net();update()};
 function keys(e){
  if(e.type==='keydown'&&(e.key==='Escape'||e.code==='Escape')){
   e.preventDefault();close();return
  }
  if(e.code==='Space'&&(e.type==='keyup'||sh.activeElement?.tagName!=='SELECT')){
   e.preventDefault();if(e.type==='keyup')release('Space');else if(!e.repeat)use(undefined,undefined,'Space')
  }
 }
 function close(){
  if(ended)return;ended=true;cancelAnimationFrame(frame);sound?.close();observer.disconnect();
  window.removeEventListener('blur',stop);
  held=false;launch=null;active=null;
  if(host.open)host.close();
  host.remove();
  if(!standalone){
   window.frameElement?.dispatchEvent(new Event('lakechange'));
   document.getElementById?.('canvas')?.focus({preventScroll:true});
   return
  }
  const start='./?lang=korean&town=world_kr&v=153hd36';
  if(new URLSearchParams(location.search).get('returnTab')!=='1'){location.href=start;return}
  // A new city would lose the user's place. Close just this practice tab.
  window.close();
  if(!window.closed){
   const message=document.createElement('p'),link=document.createElement('a');
   message.textContent='이 탭을 닫으면 기존 도시 게임으로 돌아갑니다.';
   link.href=start;link.textContent='새 도시 게임 열기';
   document.body.append(message,link)
  }
 }
 host.oncancel=e=>{e.preventDefault();close()};host.onclose=close;$('leave').onclick=close;
 document.body.appendChild(host);host.showModal();active={host,keys,close};
 window.addEventListener('blur',stop);
 const observer=new ResizeObserver(()=>{
  const w=2*Math.ceil(Math.min(7680,Math.max(960,canvas.clientWidth*Math.max(1.5,devicePixelRatio)))/2);
  if(canvas.width!==w){canvas.width=w;canvas.height=w/2}
 });observer.observe(canvas);
 window.frameElement?.dispatchEvent(new Event('lakechange'));
 function animate(now){
  if(ended)return;
  const dt=Math.min(.1,(now-last)/1000);last=now;elapsed+=dt;
  s.tick(dt,held);update();const d=canvas.width/960;ctx.setTransform(d,0,0,d,0,0);
  s.time=elapsed;s.reeling=held&&s.method===0;drawLake(ctx,s);
  const focus=s.method?[s.x,s.y-4]:globalThis.rodTip;
  if(['wait','nibble','bite'].includes(s.phase)&&Array.isArray(focus)&&focus.length>=2&&focus.every(Number.isFinite)){
   const cx=Math.max(34,Math.min(926,focus[0])),cy=Math.max(34,Math.min(446,focus[1]));
   ctx.save();ctx.beginPath();ctx.arc(859,93,68,0,Math.PI*2);ctx.clip();
   ctx.drawImage(canvas,(cx-34)*d,(cy-34)*d,68*d,68*d,791,25,136,136);
   ctx.lineWidth=7;ctx.strokeStyle=s.phase==='bite'?'#ffbd55':'#f0fffae6';ctx.stroke();ctx.restore();
   ctx.save();ctx.fillStyle='#09212ce6';ctx.fillRect(806,155,106,26);ctx.textAlign='center';ctx.font='bold 17px sans-serif';ctx.fillStyle='#f0fffa';ctx.fillText(s.method?'찌':'초릿대',859,174);ctx.restore()
  }frame=requestAnimationFrame(animate)
 }
 update();frame=requestAnimationFrame(animate);return true
}
globalThis.CityVenueGames={...globalThis.CityVenueGames,fishing,fishingOpen:()=>!!active,leaveFishing:()=>active?.close()};
})();
