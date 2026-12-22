'use strict';
(()=>{
const $=id=>document.getElementById(id),storage='tidebreak.controls.v1';
const actions={ArrowLeft:'왼쪽',ArrowRight:'오른쪽',ArrowUp:'상승',ArrowDown:'하강',KeyZ:'기관포',Space:'기관포 보조',KeyX:'미사일',KeyC:'회피',ShiftLeft:'가속',KeyP:'일시 정지'};
const names={ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Space:'스페이스',ShiftLeft:'Shift',Comma:',',Period:'.',Slash:'/',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Backslash:'\\',Backquote:'`'};
const display=k=>names[k]||k.replace(/^Key|^Digit/,'').replace('Numpad','숫자 ');
const norm=k=>k==='ShiftRight'?'ShiftLeft':k;
const allowed=k=>typeof k==='string'&&(Object.hasOwn(names,k)||/^(Key[A-Z]|Digit[0-9]|Numpad[0-9])$/.test(k));
const buttons={KeyZ:'기관포',KeyX:'미사일',KeyC:'회피',ShiftLeft:'가속',none:'사용 안 함'};
const modes={follow:'커서 따라가기',stick:'중앙 기준 조종',drag:'왼쪽 버튼 드래그',off:'마우스 조종 끄기'};
const ranges={sx:['가로 감도',20,250,100],sy:['세로 감도',20,250,100],dead:['중앙 무반응 범위',0,30,3],ease:['추적 반응 속도',25,200,100],curve:['반응 곡선',50,200,100],turn:['최대 조종 강도',20,100,100],ramp:['최대 입력까지',0,500,0],tx:['가로 감도',20,250,100],ty:['세로 감도',20,250,100],td:['무반응 범위',0,30,2]};
const entries=Object.keys(actions),defaults=()=>({
 mode:'follow',reverse:false,treverse:false,auto:true,
 keys:Object.fromEntries(entries.map(k=>[k,k])),
 buttons:['KeyZ','KeyX','KeyC'],...Object.fromEntries(Object.entries(ranges).map(([k,r])=>[k,r[3]]))
});
function read(){
 const d=defaults();
 try{
  let o=JSON.parse(localStorage.getItem(storage));if(!o)return d;
  if(entries.every(k=>allowed(o.keys?.[k]))&&new Set(entries.map(k=>o.keys[k])).size===entries.length)
   for(const k of entries)d.keys[k]=o.keys[k];
  if(Object.hasOwn(modes,o.mode))d.mode=o.mode;
  for(let k of ['reverse','treverse','auto'])if(typeof o[k]==='boolean')d[k]=o[k];
  if(Array.isArray(o.buttons)&&o.buttons.length===3&&o.buttons.every(v=>Object.hasOwn(buttons,v))&&new Set(o.buttons.filter(v=>v!=='none')).size===o.buttons.filter(v=>v!=='none').length)d.buttons=o.buttons;
  for(let [k,[,min,max]] of Object.entries(ranges))if(Number.isInteger(o[k])&&o[k]>=min&&o[k]<=max)d[k]=o[k]
 }catch{}
 return d
}
class FlightControls{
 constructor(){
  this.cfg=read();this.active=false;this.tab=matchMedia('(pointer:coarse)').matches?2:0;
  const modal=$('prefs');
  this.tabs=Array.from(modal.querySelectorAll('.prefTabs button'));
  this.tabs.forEach((b,i)=>b.onclick=()=>{this.tab=i;this.render();b.focus()});
  $('prefReset').onclick=()=>{this.draft=defaults();this.render();this.note('모든 조작을 기본값으로 되돌렸습니다. 저장을 누르면 적용됩니다.')};
  $('prefClose').onclick=$('prefCancel').onclick=()=>this.close(false);
  $('prefSave').onclick=()=>this.close(true);
  modal.oncancel=e=>{e.preventDefault();if(this.capture)this.cancelCapture();else this.close(false)};
  modal.addEventListener('keydown',e=>{
   if(!this.capture)return;
   e.stopPropagation();
   if(e.code==='Tab'){this.cancelCapture();return}
   e.preventDefault();if(e.repeat)return;
   if(e.code==='Escape'){this.cancelCapture();return}
   const code=norm(e.code);
   if(!allowed(code)||e.altKey||e.metaKey||e.ctrlKey){this.note('문자, 숫자, 기호, 방향키, 스페이스 또는 Shift를 눌러 주세요.');return}
   const k=this.capture,keys=this.draft.keys,other=entries.find(a=>keys[a]===code);
   const swap=other&&other!==k;
   if(swap)keys[other]=keys[k];
   keys[k]=code;this.capture=null;this.keyLabels();
   this.note(swap?actions[k]+' 키와 '+actions[other]+' 키를 맞바꿨습니다.':actions[k]+' 키를 '+display(code)+'로 지정했습니다.')
  });
  modal.addEventListener('pointerdown',e=>{if(this.capture&&!e.target.closest('[data-action]'))this.cancelCapture()})
 }
 key(code){return entries.find(k=>this.cfg.keys[k]===norm(code))}
 label(k){return display(this.cfg.keys[k])}
 summary(){
  const d=this.cfg,b=['왼쪽','오른쪽','가운데'],keys=k=>this.label(k);
  const map=k=>{let j=d.buttons.indexOf(k);return keys(k)+(j<0?'':' · 마우스 '+b[j])};
  let arrows=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].map(keys).join(' ');
  return {axes:arrows,gun:map('KeyZ'),rocket:map('KeyX'),roll:map('KeyC'),boost:map('ShiftLeft'),pause:'Esc · '+keys('KeyP')}
 }
 help(){
  const a=this.summary(),d=this.cfg;
  let rows=[['조종',a.axes+' · '+modes[d.mode]],['기관포',a.gun+' · '+this.label('Space')],['추적 미사일',a.rocket],['회피 기동',a.roll],['가속',a.boost+' · 재장전 가속'],['일시 정지',a.pause],['터치',d.auto?'끌어서 조종과 자동 사격':'끌어서 조종 · 기관포로 사격']];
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
  if(save){
   this.cfg=this.draft;
   try{localStorage.setItem(storage,JSON.stringify(this.cfg))}
   catch{if(!this.temporary){this.temporary=true;this.note('저장 공간이 차단되어 이번 실행에만 적용됩니다. 닫기를 눌러 주세요.');return}}
  }
  this.capture=null;this.active=false;$('prefs').close();this.done()
 }
 note(t){$('prefNote').textContent=t}
 cancelCapture(){this.capture=null;this.keyLabels();this.note('키 변경을 취소했습니다.')}
 keyLabels(){
  for(const b of $('prefPane').querySelectorAll('[data-action]')){
   const k=b.dataset.action,waiting=k===this.capture;
   b.setAttribute('aria-pressed',String(waiting));
   b.querySelector('kbd').textContent=waiting?'키 입력':display(this.draft.keys[k])
  }
 }
 render(){
  const d=this.draft,p=$('prefPane');p.replaceChildren();this.capture=null;
  this.tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===this.tab)));
  const el=(type,parent,text='')=>{const e=document.createElement(type);parent.append(e);e.textContent=text;return e};
  function row(title,choice){
   let r=el('label',p);r.className='prefRow'+(choice?' choice':'');el('span',r,title);return r
  }
  function choose(title,options,value,change){
   let s=el('select',row(title,true));
   for(const [k,v] of Object.entries(options))el('option',s,v).value=k;
   s.setAttribute('aria-label',title);s.value=value;s.onchange=()=>change(s.value);return s
  }
  function toggle(k,name){
   let i=el('input',row(name,true));i.type='checkbox';i.checked=d[k];i.onchange=()=>d[k]=i.checked
  }
  function slide(k){
   const [title,min,max]=ranges[k],r=row(title,false),i=el('input',r),out=el('output',r);
   i.type='range';i.min=min;i.max=max;i.value=d[k];i.step=k==='ramp'?10:1;i.setAttribute('aria-label',title);
   i.oninput=()=>{d[k]=Number(i.value);out.value=d[k]+(k==='ramp'?' ms':'%');i.setAttribute('aria-valuetext',out.value)};
   i.oninput()
  }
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
      const k=entries[i],other=entries.find(a=>d.keys[a]===code);
      if(other)d.keys[other]=d.keys[k];
      d.keys[k]=code
     });
     this.keyLabels();this.note('방향을 '+title+'로 지정했습니다. 다른 동작과 겹치는 키는 맞바꿨습니다.')
    }
   }
   let box=el('div',p);box.className='prefKeys';
   for(const k of entries){
    const b=el('button',box);b.dataset.action=k;el('span',b,actions[k]);el('kbd',b);
    b.onclick=()=>{
     if(this.capture===k){this.cancelCapture();return}
     this.capture=k;this.keyLabels();this.note(actions[k]+'에 사용할 키를 누르세요. Esc로 취소합니다.')
    }
   }
   this.keyLabels();slide('turn');slide('ramp');
   el('p',p,'최대 입력까지 걸리는 시간이 길수록 방향을 바꿀 때 천천히 반응합니다.');
   this.note('동작을 선택하고 새 키를 누르세요. 이미 사용 중이면 두 키를 맞바꿉니다.')
  }else{
   slide('tx');slide('ty');slide('td');toggle('treverse','상하 반전');toggle('auto','드래그 중 자동 사격');
   this.note('자동 사격을 끄면 화면에 기관포 버튼이 추가됩니다.')
  }
  p.scrollTop=0
 }
}
window.FlightControls=FlightControls
})();
