// SPDX-License-Identifier: GPL-2.0-only
;(()=>{
'use strict';
const spots=['갈대밭','바위섬','잔교','물골'],fish=['붕어','잉어','향어','메기','동자개','피라미','누치','가물치'];
const memory={},storage='city.yeoul.records.1';
let active;
function fishing({townId,tile,townName,shortcut}={}){
 if(active)return true;
 const s=createAngler(),host=document.createElement('dialog'),root=document.createElement('div');
 const methods=['릴낚시','들낚시 · 민장대'];
 s.method=0;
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
 .bar{margin:.7em 0;justify-content:space-between}.tools{display:grid;grid-template-columns:repeat(5,1fr);gap:.65em}label{display:grid;font-size:.92em;gap:.22em}select{width:100%;min-width:0;color:#fff;padding:.45em}
 footer{justify-content:space-between;padding:1em 0}#message{font-weight:700;font-size:1.1em}#status{color:#a5d7cd}#meters{display:flex;gap:.8em;align-items:center}progress{accent-color:#70e3c0;width:8em}progress.hot{accent-color:#ff7859}
 .record{border-top:1px solid #39585c;padding:.7em 0;justify-content:space-between}.record b{color:#ffdd96}
 #book{display:grid;grid-template-columns:repeat(4,1fr);gap:.5em}#book div{padding:.7em;border-radius:.6em;background:#183942}#book span{display:block;color:#b8d7cc}
 [hidden]{display:none!important}@media(max-width:760px){main{width:100%}.tools{grid-template-columns:repeat(3,1fr)}#book{grid-template-columns:repeat(2,1fr)}button{padding:.5em .6em}.bar,.actions{gap:.3em}#action{min-width:7em}.badge{font-size:12px;top:.4em;left:.4em}header strong{font-size:1.1em}footer{padding:.55em 0}.actions{width:100%}.actions button:first-child{flex:1}}
 @media(max-height:520px) and (orientation:landscape){section{display:block}main{width:100%}figure{width:59%;float:left;margin-right:1%}.tools{grid-template-columns:repeat(3,1fr)}footer{display:grid;padding:.25em 0}.actions{gap:.2em}button,select,#action{font-size:13px;padding:.4em}header,.bar{margin:0;padding:.25em 0}.record{clear:both}}
 #methods,#spots{display:flex;gap:.3em;flex-wrap:wrap}#methods{background:#09242b;border-radius:.65em;padding:3px}
 #methods button:not(.selected){background:transparent;border-color:transparent}#methods button:focus-visible{outline:2px solid #ffdb8a}
 #meters{flex-wrap:wrap;gap:.45em}#meters progress{width:clamp(3.5em,11vw,8em)}
 @media(max-width:640px){#spots{width:100%}#spots button{flex:1}#methods button,#night{padding:.42em .48em;font-size:.93em}}
 </style><section><main>
 <header><strong>여울낚시　<small id="place"></small></strong><div><button id="artmode">실사풍</button> <button id="audio">소리 끔</button> <button id="leave">건물 관리</button></div></header>
 <div class="bar"><div id="spots"></div><div id="methods" role="group" aria-label="낚시 방식"></div><button id="night">낮 · 밤으로 변경</button></div>
 <figure><canvas width="960" height="480" aria-label="물 위를 눌러 낚싯대를 던지세요"></canvas><div class="badge" id="badge"></div></figure>
 <footer><div><div id="message" role="status"></div><div id="status"></div><div id="meters" hidden>장력 <progress max="100" aria-label="장력"></progress> 남은 거리 <progress max="100" aria-label="남은 거리"></progress><span id="lift" hidden></span></div></div>
 <div class="actions"><button id="action"></button><button id="net" hidden>뜰채</button><button id="reset">회수</button></div></footer>
 <div class="tools"></div><div class="record"><span id="score"></span><button id="log">도감 · 낚시 일지</button></div><div id="book" hidden></div><div id="journal" hidden></div>
 <small id="save"></small>
 </main></section>`;
 const $=id=>sh.getElementById(id),canvas=sh.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 const standalone=tile==null;
 $('place').textContent=standalone?'호수 체험':(townName||'')+' '+tile+'번지';
 if(standalone||shortcut)$('leave').textContent='도시 게임으로';
 let scores=memory,local=true;
 try{const v=JSON.parse(localStorage.getItem(storage));if(v&&typeof v==='object'&&!Array.isArray(v))scores=Object.assign(memory,v)}catch{local=false}
 let frame,last=0,elapsed=0,held=false,phase='',sound,muted=true,ended=false,attempts=0,session=0;
 const controls=[];
 function tone(freq,delay=0){
  if(muted||!sound)return;
  const o=sound.createOscillator(),gain=sound.createGain(),now=sound.currentTime+delay;
  o.frequency.value=freq;gain.gain.setValueAtTime(.065,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.24);o.connect(gain).connect(sound.destination);o.start(now);o.stop(now+.26)
 }
 $('artmode').onclick=()=>{s.pixel=!s.pixel;$('artmode').textContent=s.pixel?'픽셀풍':'실사풍'};
 $('audio').onclick=()=>{if(!window.AudioContext)return;sound??=new AudioContext();sound.resume();muted=!muted;$('audio').textContent=muted?'소리 끔':'소리 켬';tone(524)};
 
 const rig=['bait','line','hook','float','depth'];
 scores.trips=Array.isArray(scores.trips)?scores.trips.filter(r=>r&&fish.includes(r.fish)&&Number.isInteger(r.spot)&&spots[r.spot]&&typeof r.night==='boolean'&&[r.time,r.x,r.y,r.bottom,r.length,r.weight].every(Number.isFinite)&&rig.every((k,i)=>i===4?r[k]>=.5&&r[k]<=5&&Number.isInteger(2*r[k]):Number.isInteger(r[k])&&r[k]>=0&&r[k]<3)).slice(0,20):[];
 // HD28 records predate method selection and were caught with a reel.
 for(const r of scores.trips)r.method=r.method===1?1:0;
 function showBook(){
  const journal=$('journal');journal.replaceChildren();
  journal.textContent=scores.trips.length?'최근 조과 · 최대 20건':'물고기를 잡으면 위치와 채비가 여기에 기록됩니다.';
  for(const r of scores.trips){
   const row=document.createElement('div'),btn=document.createElement('button'),desc=document.createElement('span');
   row.className='record';desc.style.whiteSpace='pre-line';
   desc.textContent=new Date(r.time).toLocaleString('ko-KR')+' · '+r.fish+' '+r.length+'㎝ / '+r.weight+'g · '+spots[r.spot]+' '+(r.night?'밤':'낮')+' · 바닥 '+r.bottom.toFixed(1)+'m'+'\n'+methods[r.method]+' · '+rig.map((k,i)=>controls[5+i].options[i===4?r.depth*2-1:r[k]].text).join(' · ');
   btn.textContent='자리와 채비 적용';btn.disabled=!idle();
   btn.onclick=()=>{if(!idle())return;for(const k of ['x','y','spot','night','method',...rig])s[k]=r[k];rig.forEach((k,i)=>controls[5+i].value=s[k]);reset();$('log').click();canvas.scrollIntoView({block:'center'});$('status').textContent=methods[r.method]+' 자리와 채비를 불러왔습니다. 던지기를 누르세요.'};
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
 const idle=()=>['ready','landed','lost'].includes(s.phase);
 const reset=()=>{held=false;s.reset();phase='';update()};
 spots.forEach((name,i)=>{const el=document.createElement('button');el.textContent=name;el.onclick=()=>{s.spot=i;reset()};$('spots').appendChild(el);controls.push(el)});
 $('night').onclick=()=>{s.night=!s.night;reset()};controls.push($('night'));
 for(const [key,title,opts] of [['bait','미끼',['떡밥','지렁이','새우']],['line','낚싯줄',['가는 줄','표준 줄','굵은 줄']],['hook','바늘',['작은 바늘','중간 바늘','큰 바늘']],['float','찌',['가벼운 찌','표준 찌','무거운 찌']],['depth','수심',Array.from({length:10},(_,i)=>(i+1)/2+'미터')]]){
  const label=document.createElement('label'),sel=document.createElement('select');label.textContent=title;
  opts.forEach((o,i)=>sel.add(new Option(o,key==='depth'?(i+1)/2:i)));sel.value=s[key];sel.onchange=()=>{s[key]=Number(sel.value);reset()};controls.push(sel);label.appendChild(sel);sh.querySelector('.tools').appendChild(label)
 }
 methods.forEach((name,i)=>{
  const el=document.createElement('button');el.textContent=name;
  el.onclick=()=>{if(idle()&&s.method!==i){s.method=i;reset()}};
  $('methods').appendChild(el);controls.push(el)
 });
 function update(){
  const p=s.phase,changed=p!==phase;
  if(changed){
   phase=p;held=false;
   if(p==='cast')attempts++;
   if(p==='bite'){tone(880);tone(1120,.12)}
   if(p==='lost')tone(220);
   if(p==='landed'){
    session++;scores.trips.unshift({time:Date.now(),...Object.fromEntries([...rig,"method","night","spot","x","y","bottom","length","weight","fish"].map(k=>[k,s[k]]))});scores.trips.length=Math.min(scores.trips.length,20);const rec=scores[s.fish]||{n:0,cm:0,g:0};
    scores[s.fish]={n:rec.n+1,cm:Math.max(s.length,rec.cm),g:Math.max(rec.g,s.weight)};
    try{localStorage.setItem(storage,JSON.stringify(scores))}catch{local=false}
    tone(660);tone(880,.12);tone(1320,.25)
   }
   controls.forEach(c=>c.disabled=!idle());
   [...$('methods').children].forEach((c,i)=>{c.classList.toggle('selected',i===s.method);c.setAttribute('aria-pressed',i===s.method)});
   $('lift').hidden=s.method!==1;
   [...$('spots').children].forEach((c,i)=>{c.classList.toggle('selected',i===s.spot);c.setAttribute('aria-pressed',i===s.spot)});
   $('night').textContent=s.night?'밤 · 낮으로 변경':'낮 · 밤으로 변경';
   $('action').disabled=p==='cast';$('reset').hidden=idle();$('net').hidden=p!=='fight';$('meters').hidden=p!=='fight';
   $('action').textContent=({ready:'던지기',cast:'던지는 중',wait:'챔질',nibble:'챔질',bite:'지금 챔질!',fight:s.method?'꾹 눌러 대 세우기':'꾹 눌러 감기',landed:'다시 던지기',lost:'다시 던지기'})[p];
   $('status').textContent=({ready:s.method?'릴 없이 가까운 곳에 던집니다. 챔질 후 누르면 대를 세우고 놓으면 낮춥니다.':'물 위를 눌러 위치 선택 · 위쪽은 깊은 물',cast:'',wait:'찌의 움직임을 살피세요',nibble:'아직 기다리세요',bite:'화면을 누르거나 스페이스 키',fight:'',landed:s.weight+'g · 놓아주었습니다',lost:'채비를 바꾸거나 다시 던지세요'})[p];
   showBook()
  }
  if($('message').textContent!==s.message)$('message').textContent=s.message;
  if(p==='fight'){
   const [a,b]=sh.querySelectorAll('progress');a.value=s.tension;b.value=s.remaining;a.classList.toggle('hot',s.tension>72);
   $('net').disabled=s.remaining>15;$('net').classList.toggle('selected',s.remaining<=15);
   if(s.method){
    const height='대 높이 '+Math.round((s.lift||0)*100)+'%';
    if($('lift').textContent!==height)$('lift').textContent=height
   }
   const action=s.remaining<=15?'뜰채로 건지기':s.method?'꾹 눌러 대 세우기':'꾹 눌러 감기';
   if($('action').textContent!==action)$('action').textContent=action;
  }
  if(['wait','nibble','bite','fight'].includes(p)){
   const status=p==='fight'?'저항 '+Math.round(s.pull*100)+'% · '+(s.remaining<=15?'뜰채를 쓰세요':s.method?'누르면 대 세우기 · 놓으면 낮추기':s.tension>72?'줄을 풀어 주세요':'눌러서 감기'):'바닥 '+s.bottom.toFixed(1)+'m · 미끼 '+s.level.toFixed(1)+'m · 바람 '+s.wind.toFixed(1)+'m/s'+(s.biteStyle?' · '+s.biteStyle:'');
   if($('status').textContent!==status)$('status').textContent=status
  }
  const hint=p==='fight'?s.fish+' · 장력 '+Math.round(s.tension)+'% · 남은 거리 '+Math.ceil(s.remaining)+'%':spots[s.spot]+' · '+(s.night?'밤':'낮')+' · '+['떡밥','지렁이','새우'][s.bait]+' · '+s.depth+'미터';
  if($('badge').textContent!==hint)$('badge').textContent=hint
 }
 function use(x=s.x,y=s.y){
  if(idle()){s.reset();s.cast(Math.min(704,x),Math.max(s.night?274:253,y))}
  else if(s.phase==='fight'){if(s.remaining<=15)s.net();else held=true}
  else s.strike();
  update()
 }
 const stop=()=>{held=false};
 for(const el of [canvas,$('action')]){
  el.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();el.setPointerCapture(e.pointerId);
   if(el===canvas&&idle()){
    const b=canvas.getBoundingClientRect(),y=(e.clientY-b.top)*480/b.height;
    if(y<210)return;use((e.clientX-b.left)*960/b.width,y)
   }else use()
  };
  el.onlostpointercapture=el.onpointerup=el.onpointercancel=stop;
  el.oncontextmenu=e=>e.preventDefault()
 }
 $('action').onclick=e=>{if(e.detail===0)use()};
 $('reset').onclick=reset;$('net').onclick=()=>{s.net();update()};
 function keys(e){
  if(e.code==='Space'&&sh.activeElement?.tagName!=='SELECT'){
   e.preventDefault();e.stopImmediatePropagation();if(e.type==='keyup')stop();else if(!e.repeat)use()
  }
 }
 function close(){
  if(ended)return;ended=true;cancelAnimationFrame(frame);sound?.close();observer.disconnect();
  window.removeEventListener('blur',stop);for(const k of ['keydown','keyup'])window.removeEventListener(k,keys,true);
  host.close();host.remove();active=null;if(standalone)location.href='./?lang=korean&town=world_kr&v=153hd28'
 }
 host.oncancel=e=>{e.preventDefault();close()};$('leave').onclick=close;
 document.body.appendChild(host);host.showModal();active=host;
 window.addEventListener('blur',stop);for(const k of ['keydown','keyup'])window.addEventListener(k,keys,true);
 const observer=new ResizeObserver(()=>{
  const w=2*Math.ceil(Math.min(7680,Math.max(960,canvas.clientWidth*Math.max(1.5,devicePixelRatio)))/2);
  if(canvas.width!==w){canvas.width=w;canvas.height=w/2}
 });observer.observe(canvas);
 function animate(now){
  if(ended)return;
  const dt=Math.min(.1,(now-last)/1000);last=now;elapsed+=dt;
  s.tick(dt,held);update();const d=canvas.width/960;ctx.setTransform(d,0,0,d,0,0);
  s.time=elapsed;s.reeling=held&&s.method===0;drawLake(ctx,s);
  if(['wait','nibble','bite'].includes(s.phase)){
   ctx.save();ctx.beginPath();ctx.arc(859,93,68,0,Math.PI*2);ctx.clip();
   ctx.drawImage(canvas,(s.x-34)*d,(s.y-38)*d,68*d,68*d,791,25,136,136);
   ctx.lineWidth=7;ctx.strokeStyle=s.phase==='bite'?'#ffbd55':'#f0fffae6';ctx.stroke();ctx.restore()
  }frame=requestAnimationFrame(animate)
 }
 update();frame=requestAnimationFrame(animate);return true
}
globalThis.CityVenueGames={...globalThis.CityVenueGames,fishing};
})();
