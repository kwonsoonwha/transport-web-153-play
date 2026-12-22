'use strict';
(()=>{
const $=s=>document.querySelector(s),storage='diamond.settings.2',base={
 keys:{left:['ArrowLeft','KeyA'],right:['ArrowRight','KeyD'],up:['ArrowUp','KeyW'],down:['ArrowDown','KeyS'],fire:['KeyZ','Space'],swap:['KeyX',''],bomb:['KeyC',''],pace:['KeyQ',''],spin:['KeyE',''],cover:['KeyR',''],dugout:['KeyV',''] ,pause:['Escape','KeyP']},
 sx:100,sy:100,acc:100,brake:100,deadzone:19,size:100,opacity:86,auto:false,
 voice:86,detail:false,cinema:true,master:78,bgm:75,shot:55,boom:77,crowd:69,ui:76,stereo:88,mute:false,
 uhdVersion:1,quality:4,shake:55,particles:85,flash:70,guide:true
};
const titles=['키 설정','감도 · 터치','사운드','화면 효과'];
const fields=[[],[
 ['sx','가로 조준 속도',60,150],['sy','세로 조준 속도',60,150],['acc','가속 반응',40,180],['brake','제동 반응',40,180],
 ['deadzone','스틱 무반응 범위',4,42],['size','터치 버튼 크기',75,115],['opacity','터치 버튼 불투명도',25,100]
],[
 ['mute','전체 음소거'],['master','전체 음량',0,100],['bgm','배경 음악',0,100],['voice','한국어 해설',0,100],['shot','타격 · 투구',0,100],['boom','포구 · 충돌',0,100],['crowd','관중 · 응원',0,100],['ui','판정 · 알림',0,100],['stereo','좌우 공간감',0,100]
],[
 ['quality','렌더링 해상도',1,4],['shake','화면 흔들림',0,100],['flash','섬광 강도',0,100],['particles','입자 밀도',0,100],['detail','손 · 글러브 확대창'],['cinema','타격 후 수비 확대 중계'],['guide','조작 안내']
]];
const actions={left:'왼쪽',right:'오른쪽',up:'위',down:'아래',fire:'스윙 · 투구',swap:'강타 · 구종',bomb:'번트 · 도루 · 견제 · 교대',pace:'구속 · 타법',spin:'변화량 · 번트 종류',cover:'수비 위치 · 추가 커버',dugout:'작전 · 선수 교체',pause:'일시 정지'};
const copy=x=>JSON.parse(JSON.stringify(x));
window.prefs=copy(base);
try{
 const s=JSON.parse(localStorage.getItem(storage));
 if(s){
  for(let [k,l,min,max] of fields.flat())if(typeof s[k]===typeof base[k]&&(min===undefined||s[k]>=min&&s[k]<=max))prefs[k]=s[k];
  if(!s.uhdVersion&&s.quality===3)prefs.quality=4;
  if(s.keys&&!s.keys.dugout){
   const taken=Object.values(s.keys).flat();
   s.keys.dugout=[['KeyV','KeyB','KeyG','KeyM','KeyQ','KeyT','KeyR','KeyU','Digit9','Digit7','Digit8','Digit0','Digit6','Digit5','Digit4','Digit3','Digit2'].find(k=>!taken.includes(k)),'']
  }
  for(const a of ['pace','spin','cover'])if(s.keys&&!s.keys[a]){
   const occupied=Object.values(s.keys).flat();
   s.keys[a]=[[base.keys[a][0],...'QERFGTBYUJKLNM1234567890'.split('').map(ch=>/\d/.test(ch)?'Digit'+ch:'Key'+ch)].find(k=>!occupied.includes(k)),'']
  }
  if(Object.keys(actions).every(k=>Array.isArray(s.keys[k])&&s.keys[k][0]&&s.keys[k].length===2&&s.keys[k].every(v=>typeof v==='string'&&/^[a-zA-Z0-9]*$/.test(v))))prefs.keys=s.keys
 }else prefs.mute=localStorage.getItem('diamond.mute')==='1'
}catch{}
const modal=$('#options'),body=$('#rows'),msg=$('#status'),tabs=$('#tabs');
let tab=0,capture=null,edit,theme=0;
const name=k=>({ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Escape:'Esc',Space:'Space',ShiftLeft:'L Shift',ShiftRight:'R Shift','':'—'})[k]||k.replace(/^Key|^Digit/,'');
window.keyName=k=>name(prefs.keys[k][0]);
function style(){


 $('#pad').style.opacity=prefs.opacity/100;
 for(const b of document.querySelectorAll('#pad button,#stick'))b.style.scale=prefs.size/100;
 $('#audio').textContent=prefs.mute?'소리 꺼짐':'소리 켜짐';
 audioRack.mix(prefs)
}
function persist(){
 try{localStorage.setItem(storage,JSON.stringify(prefs));return true}catch{return false}
}
function value(k){return k==='quality'?['','960 × 540','1440 × 810','1920 × 1080','3840 × 2160'][edit[k]]:edit[k]+'%'}
function row(...els){let r=document.createElement('div');r.className='line';for(let e of els)r.append(e);body.append(r);return r}
function btn(label,fn){let b=document.createElement('button');b.textContent=label;b.onclick=fn;return b}
function render(){
 capture=null;msg.textContent='';body.replaceChildren();
 [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',tab===i));
 const tips=['변경할 칸을 누르고 키를 입력하세요. Esc로 취소하고 Delete로 보조 키를 비웁니다.','가속과 제동 값이 높을수록 빠르게 반응합니다.','음량을 조정한 뒤 들어 보세요. 음악은 8초 동안 재생됩니다.','해상도와 효과를 낮추면 기기 부담이 줄어듭니다.'];
 $('#hint').textContent=tips[tab];
 if(!tab){
  row('동작','기본 키','보조 키').classList.add('headrow');
  for(let [key,title] of Object.entries(actions)){
   const buttons=edit.keys[key].map((code,i)=>{
    const b=btn(name(code),()=>{
     if(capture)capture.b.textContent=name(edit.keys[capture.key][capture.i]);
     capture={key,i,b};b.textContent='입력 대기';msg.textContent=title+'에 사용할 키를 누르세요.'
    });b.setAttribute('aria-label',title+(i?' 보조 키':' 기본 키'));b.dataset.bind=key+i;return b
   });row(title,...buttons)
  }
 }else for(let [k,label,min,max] of fields[tab]){
  let el=document.createElement('input');el.id='opt-'+k;el.setAttribute('aria-label',label);
  let out=document.createElement('output');
  if(min===undefined){el.type='checkbox';el.checked=edit[k];out.textContent=edit[k]?'켬':'끔'}
  else{el.type='range';el.min=min;el.max=max;el.value=edit[k];out.textContent=value(k)}
  el.oninput=()=>{
   edit[k]=min===undefined?el.checked:Number(el.value);
   out.textContent=min===undefined?(edit[k]?'켬':'끔'):value(k);
   if(tab===2)audioRack.mix(edit)
  };
  row(label,el,out)
 }
 if(tab===2){
  const wrap=document.createElement('div');wrap.className='samples';
  const sel=document.createElement('select');sel.setAttribute('aria-label','음악 선택');
  ['타석','수비'].forEach((s,i)=>sel.add(new Option(s,i)));sel.value=theme;
  sel.onchange=()=>{theme=+sel.value};wrap.append(sel);
  for(const [k,label] of [['bgm','음악'],['shot','타격'],['boom','포구'],['crowd','관중'],['ui','알림'],['voice','해설'],['stop','정지']])wrap.append(btn(label,()=>{
   if(k==='stop'){audioRack.stop();msg.textContent='';return}
   audioRack.preview(k,theme);msg.textContent=edit.mute||!edit.master||!edit[k]?'음소거 또는 음량을 확인하세요.':label+' 미리 듣기'
  }));
  body.prepend(wrap)
 }
 body.scrollTop=0
}
titles.forEach((s,i)=>tabs.append(btn(s,()=>{tab=i;audioRack.stop();render()})));
addEventListener('keydown',e=>{
 if(!modal.open)return;
 e.stopImmediatePropagation();
 if(!capture){if(e.key==='Escape'){e.preventDefault();close(false)}return}
 e.preventDefault();if(e.repeat)return;
 const {b,key,i}=capture,k=e.code;
 if(k==='Escape'){render();return}
 if(i&&(k==='Delete'||k==='Backspace')){edit.keys[key][i]='';render();return}
 if(!/^(Key[A-Z]|Digit[0-9]|Arrow(Left|Right|Up|Down)|Numpad\d|Space|ShiftLeft|ShiftRight|Comma|Period|Slash|BracketLeft|BracketRight)$/.test(k)||e.ctrlKey||e.metaKey||e.altKey){msg.textContent='다른 키를 선택하세요. 시스템 단축키는 사용할 수 없습니다.';return}
 for(const a in actions)if(edit.keys[a].some((v,n)=>v===k&&(a!==key||n!==i))){msg.textContent=name(k)+' 키는 '+actions[a]+'에 사용 중입니다.';return}
 edit.keys[key][i]=k;render();msg.textContent=actions[key]+' 키를 변경했습니다.'
},true);
function close(apply){
 audioRack.stop();
 if(apply){
  window.prefs=copy(edit);
  if(!persist()){msg.textContent='이 브라우저에서 저장할 수 없습니다. 이번 실행에만 적용됩니다.';style();return}
 }
 modal.close();window.edits=null;style();window.afterSettings?.()
}
$('#settings').onclick=()=>{
 window.beforeSettings?.();$('#settings').blur();window.edits=edit=copy(prefs);render();modal.showModal()
};
$('#reset').onclick=()=>{edit=window.edits=copy(base);audioRack.stop();render();msg.textContent='전체 기본값을 불러왔습니다. 적용을 누르면 저장됩니다.'};
$('#apply').onclick=()=>close(true);$('#cancel').onclick=()=>close(false);
modal.oncancel=e=>{e.preventDefault();close(false)};
$('#audio').onclick=e=>{prefs.mute=!prefs.mute;style();persist();e.target.blur()};
style()
})();
