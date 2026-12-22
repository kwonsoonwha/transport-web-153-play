'use strict';
(()=>{
const $=id=>document.getElementById(id),storage='tidebreak.controls.v1';
const actions={ArrowLeft:'왼쪽',ArrowRight:'오른쪽',ArrowUp:'상승',ArrowDown:'하강',KeyZ:'기관포',Space:'기관포 보조',KeyX:'미사일',KeyC:'회피',ShiftLeft:'가속',KeyP:'일시 정지',KeyO:'게임 설정',KeyM:'음소거',KeyT:'자동 사격',KeyH:'계기 표시'};
const names={ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Space:'스페이스',ShiftLeft:'Shift',Comma:',',Period:'.',Slash:'/',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Backslash:'\\',Backquote:'`'};
const display=k=>names[k]||k.replace(/^Key|^Digit/,'').replace('Numpad','숫자 ');
const norm=k=>k==='ShiftRight'?'ShiftLeft':k;
const allowed=k=>typeof k==='string'&&(Object.hasOwn(names,k)||/^(Key[A-Z]|Digit[0-9]|Numpad[0-9])$/.test(k));
const buttons={KeyZ:'기관포',KeyX:'미사일',KeyC:'회피',ShiftLeft:'가속',none:'사용 안 함'};
const modes={follow:'커서 따라가기',stick:'중앙 기준 조종',drag:'왼쪽 버튼 드래그',off:'마우스 조종 끄기'};
const ranges={sx:['가로 감도',20,250,100],sy:['세로 감도',20,250,100],dead:['중앙 무반응 범위',0,30,3],ease:['추적 반응 속도',25,200,100],curve:['반응 곡선',50,200,100],turn:['최대 조종 강도',20,100,100],ramp:['최대 입력까지',0,500,0],tx:['가로 감도',20,250,100],ty:['세로 감도',20,250,100],td:['무반응 범위',0,30,2]};
const sound=['engine','wind','cannon','missile','blast','alerts','flyby'];
const image=['brightness','contrast','saturation'], effects=['bloom','vignette','grain','streaks'];
const groups=[
 ['mode','sx','sy','dead','ease','curve','reverse','buttons'],
 ['keys','alt','turn','ramp','pitchPower','brake'],
 ['tx','ty','td','treverse','auto','leftHand','touchSize'],
 ['volume',...sound,'stereo','compress','silence'],
 ['resolution','fps','meter','postfx',...image,...effects],
 ['fov','shake','tilt','zoom','flash','aimSize','aimColor','tapes','distances','hints']
];
Object.assign(ranges,{
 volume:['전체 음량',0,100,100],stereo:['좌우 공간감',0,150,100],
 resolution:['렌더링 해상도',50,150,100],brightness:['밝기',50,150,100],contrast:['대비',50,150,100],saturation:['채도',50,150,100],
 fov:['시야각 보정',-8,20,0],shake:['화면 흔들림',0,100,100],tilt:['수평선 기울기',0,100,100],zoom:['가속·발사 시 줌 변화',0,100,100],
 flash:['피격 시 붉은 효과',0,100,100],aimSize:['조준선 크기',60,180,100],
 pitchPower:['상하 조종 강도',20,100,100],brake:['키를 뗀 뒤 감속 시간',0,500,0],touchSize:['버튼 크기',85,125,100]
});
ranges.turn[0]='좌우 조종 강도';ranges.ramp[0]='최대 입력까지 걸리는 시간';
sound.forEach((k,i)=>ranges[k]=[['엔진','바람','기관포','미사일','폭발·피격','경보·조준','적기 통과'][i],0,150,100]);
effects.forEach((k,i)=>ranges[k]=[['빛 번짐','가장자리 음영','필름 입자','속도 흐림'][i],0,150,100]);
const colors={white:'기본 흰색',cyan:'하늘색',lime:'연두색',amber:'주황색',pink:'분홍색'};
const entries=Object.keys(actions),defaults=()=>({
 mode:'follow',reverse:false,treverse:false,auto:true,alt:{},leftHand:false,
 fps:'0',postfx:true,compress:false,silence:false,aimColor:'white',tapes:true,distances:true,hints:true,meter:false,
 keys:Object.fromEntries(entries.map(k=>[k,k])),
 buttons:['KeyZ','KeyX','KeyC'],...Object.fromEntries(Object.entries(ranges).map(([k,r])=>[k,r[3]]))
});
function read(){
 const d=defaults();
 try{
  let o=JSON.parse(localStorage.getItem(storage));if(!o)return d;
  const used=new Set();
  // Preserve existing custom mappings before assigning defaults to new actions.
  for(let k of entries)if(allowed(o.keys?.[k])&&!used.has(o.keys[k])){
   d.keys[k]=o.keys[k];used.add(o.keys[k])
  }else d.keys[k]=null;
  for(let k of entries)if(!d.keys[k]){
   d.keys[k]=[k,...entries,...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(c=>'Key'+c)].find(code=>!used.has(code));
   used.add(d.keys[k])
  }
  for(let k of entries)if(allowed(o.alt?.[k])&&!used.has(o.alt[k])){d.alt[k]=o.alt[k];used.add(d.alt[k])}
  if(o.brake===undefined&&Number.isInteger(o.ramp))d.brake=Math.min(500,Math.max(0,o.ramp));
  if(o.pitchPower===undefined&&Number.isInteger(o.turn))d.pitchPower=Math.max(20,Math.min(100,o.turn));
  if(typeof o.mode==='string'&&Object.hasOwn(modes,o.mode))d.mode=o.mode;
  if(typeof o.aimColor==='string'&&Object.hasOwn(colors,o.aimColor))d.aimColor=o.aimColor;
  if(['0','30','45','60','90','120','144'].includes(o.fps))d.fps=o.fps;
  for(let k of Object.keys(d))if(typeof d[k]==='boolean'&&typeof o[k]==='boolean')d[k]=o[k];
  if(Array.isArray(o.buttons)&&o.buttons.length===3&&o.buttons.every(v=>typeof v==='string'&&Object.hasOwn(buttons,v))&&new Set(o.buttons.filter(v=>v!=='none')).size===o.buttons.filter(v=>v!=='none').length)d.buttons=o.buttons;
  for(let [k,[,min,max]] of Object.entries(ranges))if(Number.isInteger(o[k])&&o[k]>=min&&o[k]<=max)d[k]=o[k]
 }catch{}
 return d
}
class FlightControls{
 constructor(hooks={}){
  this.hooks=hooks;this.cfg=read();this.active=false;this.tab=3;
  const modal=$('prefs'),peek=$('peek');
  this.tabs=[];
  for(const b of modal.querySelectorAll('.prefTabs button')){
   const i=Number(b.dataset.page);this.tabs[i]=b;
   b.onclick=()=>{this.hooks.stop?.();this.tab=i;this.render();b.focus()}
  }
  this.unpeek=()=>{modal.classList.remove('peek');document.body.classList.remove('viewScene')};
  const view=()=>{modal.classList.add('peek');document.body.classList.add('viewScene')};
  peek.onpointerdown=e=>{peek.setPointerCapture(e.pointerId);view()};
  peek.onpointercancel=peek.onpointerup=peek.onlostpointercapture=peek.onblur=this.unpeek;
  peek.onkeydown=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();view()}};
  peek.onkeyup=this.unpeek;
  window.addEventListener('blur',()=>{this.unpeek();this.hooks.stop?.()});
  $('prefReset').onclick=()=>{
   const base=defaults();for(const k of groups[this.tab])this.draft[k]=base[k];
   this.hooks.stop?.();this.render();this.live();this.note('이 탭만 초기화했습니다. 저장을 누르면 적용됩니다.')
  };
  $('prefClose').onclick=$('prefCancel').onclick=()=>this.close(false);
  $('prefSave').onclick=()=>this.close(true);
  modal.oncancel=e=>{e.preventDefault();if(this.capture)this.cancelCapture();else this.close(false)};
  modal.addEventListener('keydown',e=>{
   if(!this.capture)return;
   e.stopPropagation();
   if(e.code==='Tab'){this.cancelCapture();return}
   e.preventDefault();if(e.repeat)return;
   if(e.code==='Escape'){this.cancelCapture();return}
   const code=norm(e.code),k=this.capture,col=this.column,d=this.draft;
   if(col==='alt'&&['Delete','Backspace'].includes(code)){
    delete d.alt[k];this.capture=null;this.keyLabels();this.note('보조 키를 해제했습니다.');return
   }
   if(!allowed(code)||e.altKey||e.metaKey||e.ctrlKey){this.note('문자, 숫자, 기호, 방향키, 스페이스 또는 Shift를 눌러 주세요.');return}
   const other=entries.find(a=>d.keys[a]===code||d.alt[a]===code);
   const otherCol=other&&d.keys[other]===code?'keys':'alt',old=d[col][k];
   if(other&&otherCol==='keys'&&!old){this.note(actions[other]+' 기본 키입니다. 비어 있는 다른 키를 눌러 주세요.');return}
   if(other){if(old)d[otherCol][other]=old;else delete d[otherCol][other]}
   d[col][k]=code;this.capture=null;this.keyLabels();
   this.note(other&&other!==k?actions[k]+' 키와 '+actions[other]+' 키를 맞바꿨습니다.':actions[k]+' 키를 '+display(code)+'로 지정했습니다.')
  });
  modal.addEventListener('pointerdown',e=>{if(this.capture&&!e.target.closest('[data-action]'))this.cancelCapture()})
 }
 live(){if(this.active)this.hooks.live?.(this.draft)}
 key(code){return entries.find(k=>this.cfg.keys[k]===norm(code)||(code&&this.cfg.alt[k]===norm(code)))}
 label(k){return display(this.cfg.keys[k])}
 summary(){
  const d=this.cfg,b=['왼쪽','오른쪽','가운데'],keys=k=>this.label(k)+(d.alt[k]?' / '+display(d.alt[k]):'');
  const map=k=>{let j=d.buttons.indexOf(k);return keys(k)+(j<0?'':' · 마우스 '+b[j])};
  let arrows=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].map(keys).join(' ');
  return {axes:arrows,gun:map('KeyZ'),rocket:map('KeyX'),roll:map('KeyC'),boost:map('ShiftLeft'),pause:'Esc · '+keys('KeyP')}
 }
 help(){
  const a=this.summary(),d=this.cfg;
  let rows=[['조종',a.axes+' · '+modes[d.mode]],['기관포',a.gun+' · '+this.label('Space')],['추적 미사일',a.rocket],['회피 기동',a.roll],['가속',a.boost+' · 재장전 가속'],['일시 정지',a.pause],['게임 설정',this.label('KeyO')],['자동 사격',this.label('KeyT')+' · 켜기 / 끄기'],['소리 · 계기',this.label('KeyM')+' · '+this.label('KeyH')],['터치',d.auto?'끌어서 조종과 자동 사격':'끌어서 조종 · 기관포로 사격']];
  return '<dl>'+rows.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl><p>초록 표적에 미사일을 발사하세요. 최대 4대를 동시에 공격합니다. 적탄이 닿기 직전에 회피하면 최대 2발을 보충하고 1.3초간 조준 범위가 넓어집니다.</p>'
 }
 pause(){
  const a=this.summary();
  return '<dl><dt>조종</dt><dd>'+a.axes+' · '+modes[this.cfg.mode]+'</dd><dt>기관포</dt><dd>'+a.gun+'</dd><dt>미사일</dt><dd>'+a.rocket+'</dd><dt>회피</dt><dd>'+a.roll+'</dd><dt>가속</dt><dd>'+a.boost+'</dd><dt>계속</dt><dd>'+a.pause+'</dd></dl>'
 }
 open(done){
  if(this.active)return;
  this.done=done;this.active=true;this.draft=JSON.parse(JSON.stringify(this.cfg));
  this.render();$('prefs').showModal();this.tabs[this.tab].focus()
 }
 close(save){
  this.unpeek();this.hooks.stop?.();
  if(save){
   this.cfg=this.draft;
   try{localStorage.setItem(storage,JSON.stringify(this.cfg))}
   catch{if(!this.temporary){this.temporary=true;this.note('저장이 차단되어 이번 실행에만 적용됩니다. 닫기를 눌러 주세요.');return}}
  }
  this.capture=null;this.active=false;$('prefs').close();this.done(save)
 }
 note(t){$('prefNote').textContent=t}
 cancelCapture(){this.capture=null;this.keyLabels();this.note('키 변경을 취소했습니다.')}
 keyLabels(){
  for(const b of $('prefPane').querySelectorAll('[data-action]')){
   const k=b.dataset.action,col=b.dataset.column,waiting=k===this.capture&&col===this.column;
   b.setAttribute('aria-pressed',String(waiting));
   b.setAttribute('aria-label',actions[k]+(col==='alt'?' 보조 키 ':' 기본 키 ')+(waiting?'입력 대기':this.draft[col][k]?display(this.draft[col][k]):'추가'));
   b.querySelector('kbd').textContent=waiting?'키 입력':(this.draft[col][k]?display(this.draft[col][k]):'추가')
  }
 }
 render(){
  const d=this.draft,p=$('prefPane');p.replaceChildren();this.capture=null;
  $('peek').hidden=this.tab<4;const live=()=>this.live();
  this.tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===this.tab)));
  const el=(type,parent,text='')=>{const e=document.createElement(type);parent.append(e);e.textContent=text;return e};
  function row(title,choice){
   let r=el('label',p);r.className='prefRow'+(choice?' choice':'');el('span',r,title);return r
  }
  function choose(title,options,value,change){
   let s=el('select',row(title,true));
   for(const [k,v] of Object.entries(options))el('option',s,v).value=k;
   s.setAttribute('aria-label',title);s.value=value;s.onchange=()=>{change(s.value);live()};return s
  }
  function toggle(k,name){
   let i=el('input',row(name,true));i.type='checkbox';i.checked=d[k];i.onchange=()=>{d[k]=i.checked;live()};return i
  }
  function slide(k,listen){
   const [title,min,max]=ranges[k],r=row(title,false),i=el('input',r),out=el('output',r);
   i.type='range';i.min=min;i.max=max;i.value=d[k];i.step=k==='ramp'||k==='brake'?10:1;i.setAttribute('aria-label',title);
   const unit=k==='ramp'||k==='brake'?' ms':k==='fov'?'°':'%';
   const show=()=>{out.value=d[k]+unit;i.setAttribute('aria-valuetext',out.value)};
   i.oninput=()=>{d[k]=Number(i.value);show();live()};
   show();
   if(listen){
    let line=el('div',p);line.className='soundRow';line.append(r);
    let b=el('button',line,'듣기');b.setAttribute('aria-label',title+' 미리 듣기');b.onclick=()=>listen(k)
   }
   return i
  }
  const section=t=>{let a=el('h3',p,t);a.className='smallHead';return a};
  function preset(items){
   const bar=el('div',p);bar.className='adjustPresets';
   for(const [title,values] of Object.entries(items)){
    let b=el('button',bar,title);
    b.onclick=()=>{Object.assign(d,values);live();refresh();b.blur()}
   }
  }
  const refresh=()=>this.render();
  if(this.tab===0){
   choose('조종 방식',modes,d.mode,v=>{d.mode=v;this.render();p.querySelector('select').focus()});
   this.note(({follow:'클릭 없이 이동하세요. 커서를 멈추면 기체도 목표 위치에서 멈춥니다.',stick:'커서를 중앙에서 멀리 움직일수록 빠르게 이동합니다. 중앙으로 돌아오면 멈춥니다.',drag:'왼쪽 버튼을 누른 지점이 기준입니다. 버튼에 지정한 동작도 함께 실행됩니다.',off:'방향은 키보드로 조종합니다. 마우스 버튼은 그대로 사용할 수 있습니다.'})[d.mode]);
   if(d.mode!=='off'){
    slide('sx');slide('sy');slide('dead');if(d.mode==='follow')slide('ease');slide('curve');
    el('p',p,'반응 곡선이 100%보다 낮으면 중앙 근처에서 더 민감하고, 높으면 더 부드럽습니다.');
    toggle('reverse','상하 반전')
   }
   const selects=['왼쪽 버튼','오른쪽 버튼','가운데 버튼'].map((title,i)=>choose(title,buttons,d.buttons[i],v=>{
    const old=d.buttons.indexOf(v);
    if(old!==-1&&v!=='none'&&old!==i){
     d.buttons[old]=d.buttons[i];selects[old].value=d.buttons[old];this.note('같은 기능이 지정된 두 버튼의 동작을 맞바꿨습니다.')
    }
    d.buttons[i]=v
   }))
  }else if(this.tab===1){
   const presets=el('div',p);presets.className='prefShortcuts';
   el('span',presets,'방향 키 배치');
   for(let [title,group] of [['방향키',entries.slice(0,4)],['W A S D',['KeyA','KeyD','KeyW','KeyS']]]){
    const b=el('button',presets,title);
    b.onclick=()=>{
     this.capture=null;
     group.forEach((code,i)=>{
      const k=entries[i],other=entries.find(a=>d.keys[a]===code),alt=entries.find(a=>d.alt[a]===code);
      if(other)d.keys[other]=d.keys[k];if(alt)d.alt[alt]=d.keys[k];
      d.keys[k]=code
     });
     this.keyLabels();this.note('방향을 '+title+'로 지정했습니다. 다른 동작과 겹치는 키는 맞바꿨습니다.')
    }
   }
   let box=el('div',p);box.className='bindingTable';
   for(const t of ['동작','기본 키','보조 키'])el('small',box,t);
   for(const k of entries){
    el('span',box,actions[k]);
    for(const col of ['keys','alt']){
     const b=el('button',box);b.dataset.action=k;b.dataset.column=col;
     b.setAttribute('aria-label',actions[k]+(col==='alt'?' 보조 키':' 기본 키'));el('kbd',b);
     b.onclick=()=>{
      if(this.capture===k&&this.column===col){this.cancelCapture();return}
      this.capture=k;this.column=col;this.keyLabels();this.note(actions[k]+'에 사용할 키를 누르세요. Esc 취소'+(col==='alt'?' · Delete 해제':''))
     }
    }
   }
   this.keyLabels();section('방향키 반응');for(let k of ['turn','pitchPower','ramp','brake'])slide(k);
   this.note('바꿀 칸을 선택한 뒤 키를 누르세요. 보조 키는 Delete로 해제합니다.')
  }else if(this.tab===2){
   slide('tx');slide('ty');slide('td');toggle('treverse','상하 반전');toggle('auto','드래그 중 자동 사격');
   slide('touchSize');toggle('leftHand','조작 버튼 왼쪽에 배치');
   this.note('자동 사격을 끄면 화면에 기관포 버튼이 추가됩니다.')
  }else if(this.tab===3){
   preset({'균형':{...Object.fromEntries(sound.map(k=>[k,100])),stereo:100,compress:false},'경보 강조':{engine:55,wind:55,cannon:68,blast:70,flyby:80,missile:85,alerts:120,stereo:100,compress:true},'저소음':{engine:45,wind:40,blast:50,cannon:45,missile:55,flyby:50,alerts:82,compress:true,stereo:70}});
   slide('volume');toggle('silence','전체 음소거');
   const listen=k=>{
    this.hooks.stop?.();
    if(d.silence||!d.volume||!d[k]){this.note('음소거를 해제하고 전체 음량과 해당 소리를 높여 주세요.');return}
    live();this.note(this.hooks.preview?.(k)?ranges[k][0]+' 미리 듣기 · '+d[k]+'%':'소리를 재생할 수 없습니다.')
   };
   section('소리별 음량');sound.forEach(k=>slide(k,listen));
   section('공간감과 음량 차이');slide('stereo');toggle('compress','야간 모드');
   el('p',p,'좌우 공간감을 0으로 낮추면 중앙에서 들립니다. 야간 모드는 큰 소리와 작은 소리의 차이를 줄입니다.');
   this.note('듣기로 소리를 확인하세요. 음량 변경은 즉시 들리며 취소하면 되돌아갑니다.')
  }else if(this.tab===4){
   preset({'성능 우선':{resolution:70,postfx:false,fps:'60'},'균형':{resolution:100,postfx:true,fps:'0',bloom:100,vignette:100,grain:100,streaks:100},'고화질':{resolution:135,postfx:true,fps:'0',bloom:105,vignette:72,grain:45,streaks:90}});
   slide('resolution');
   choose('초당 프레임 제한',{'0':'제한 없음','30':'30','45':'45','60':'60','90':'90','120':'120','144':'144'},d.fps,v=>d.fps=v);
   toggle('meter','초당 프레임 수 표시');
   section('색상');image.forEach(k=>slide(k));
   section('화면 효과');
   const fx=toggle('postfx','후처리 효과'),rows=effects.map(k=>slide(k));
   const update=()=>{fx.disabled=this.hooks.noPass;if(fx.disabled)fx.checked=false;for(const i of rows)i.disabled=!fx.checked};
   fx.addEventListener('change',update);update();
   this.note(fx.disabled?'이 기기에서는 후처리 효과를 지원하지 않습니다.':'상단 버튼을 누르고 있으면 장면을 볼 수 있습니다. 해상도는 기기에 따라 제한됩니다.')
  }else{
   preset({'기본 시점':{fov:0,shake:100,tilt:100,zoom:100,flash:100},'흔들림 최소':{fov:4,shake:0,tilt:0,zoom:0,flash:15}});
   for(let k of ['fov','shake','tilt','zoom','flash'])slide(k);
   section('비행 정보');slide('aimSize');
   choose('조준선 색상',colors,d.aimColor,v=>d.aimColor=v);
   toggle('tapes','속도·고도 계기');toggle('distances','조준한 표적 거리');toggle('hints','초반 조작 안내');
   this.note('시점과 조준선은 비행 중 적용됩니다. 일시 정지 후 이곳에서 미리 볼 수 있습니다.')
  }
  p.scrollTop=0
 }
}
window.FlightControls=FlightControls
})();
