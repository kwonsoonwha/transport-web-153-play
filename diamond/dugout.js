'use strict';
// Match management lives in the same roster dialog before and during play.
const Dugout=(()=>{
 const $=id=>document.getElementById(id),historyKey='diamond.career.1';
 const choices={
  bat:['타격','기본','밀어치기','당겨치기','커트','어퍼스윙','다운스윙','1루 번트','3루 번트','희생번트','푸시번트'],
  run:['주루','직접','히트앤런','더블스틸','홈스틸','스퀴즈'],
  lead:['리드','보통','짧게','과감'],
  pitch:['투법','기본','전력투구','퀵모션','피치아웃'],
  shift:['수비 위치','기본','전진','장타 경계','당겨치기 시프트','번트 경계'],
  relay:['송구','자동','중계','직송']
 };
 const plan=Object.fromEntries(Object.entries(choices).map(([k,v])=>[k,v[1]]));
 let page=0,resume=false,team=0;
 function read(){
  try{return JSON.parse(localStorage.getItem(historyKey))||{}}catch{return {}}
 }
 function save(g){
  if(!g||g.state!=='end'||g.practice||g.saved)return;
  const data=read();
  for(const [name,row] of Object.entries(g.book)){
   if(!g.used.has(name))continue;
   const total=data[name]??={games:0};total.games++;
   for(const [k,v] of Object.entries(row))if(k!=='team')total[k]=(total[k]||0)+v
  }
  try{localStorage.setItem(historyKey,JSON.stringify(data));g.saved=true}catch{g.saveError=true}
 }
 function open(i,idx=0){
  if($('options').open||$('roster').open)return;
  resume=!!game&&!paused;if(resume)pause(true);
  clearInput();page=i;showClub(idx);$('roster').showModal();$('roster').scrollTop=0
 }
 $('roster').addEventListener('close',()=>{if(resume&&game&&game.state!=='end')pause(false);resume=false});
 function btn(label,fn){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b
 }
 function node(tag,root,txt,css=''){
  const n=document.createElement(tag);n.className=css;n.textContent=txt;root.append(n);return n
 }
 function choice(root,label,items,value,fn){
  const l=node('label',root,label),s=node('select',l,'');s.setAttribute('aria-label',label);
  for(const [id,txt] of items)s.add(new Option(txt,id));
  s.value=value;s.onchange=()=>fn(s.value);return s
 }
 function tactics(root){
  const state=game?.strategy||plan;
  const grid=node('div',root,'','grid19');
  for(const [k,[label,...items]] of Object.entries(choices)){
   const s=choice(grid,label,items.map(v=>[v,v]),state[k],v=>{
    state[k]=v;if(game?.state==='ready')game.positionField()
   });s.id='plan-'+k
  }
  const actions=node('div',root,'','swap19');
  if(game&&(game.side||game.practice)){
   const type=choice(actions,'구종',Physics.pitches.map(([name],i)=>[i,name]),game.type,v=>game.type=Number(v));
   type.disabled=!['ready','change'].includes(game.state);
   if(game.side&&game.state==='ready')actions.append(btn('고의사구',()=>{
    game.grantFirst('고의사구');$('roster').close()
   }))
  }
  actions.append(btn('기본 작전 복원',()=>{
   for(const [k,items] of Object.entries(choices))state[k]=items[1];
   if(game){game.buntMode='기본 번트';game.paceMode=game.breakMode=0}
   if(game?.state==='ready')game.positionField();render(team)
  }));
  const g=node('div',root,'','guide19');
  const fire=keyName('fire'),alt=keyName('swap'),c=keyName('bomb');
  for(const [label,body] of [
   ['타격',fire+' 스윙 · '+alt+' 강타 · '+c+' 번트. 번트 작전은 공이 날아올 때 번트 키로 실행합니다.'],
   ['타법',keyName('pace')+' 밀어치기·당겨치기·어퍼스윙·다운스윙·커트, '+keyName('spin')+' 1루·3루·희생·푸시 번트를 선택합니다.'],
   ['도루','무릎을 들 때 '+c+'로 직접 출발합니다. 과감한 리드는 견제 위험이 높습니다. 견제 시 '+alt+'로 귀루하세요.'],
   ['작전 주루','히트앤런은 주자가 먼저 뛰면 직접 칩니다. 1·2루에서 더블스틸, 3루에서 홈스틸이나 스퀴즈를 고르면 자동 출발합니다. 스퀴즈는 직접 번트하세요.'],
   ['진루',fire+' 추가 진루 · '+alt+' 다음 베이스 정지 · '+c+' 비강제 주자 귀루.'],
   ['타격점','좌우로 타석 안에서 발을 옮기고, 위아래로 높이를 맞춥니다. 스윙이나 번트를 시작하면 타격점은 고정됩니다.'],
   ['뜬공',fire+'로 일찍 출발하면 잡혔을 때 귀루 전에 원래 베이스로 송구가 와서 아웃될 수 있습니다. '+c+'로 돌아오세요.'],
   ['태그업','포구 후 '+fire+' 진루 · '+alt+' 대기 · '+c+' 귀루. → 1루, ↑ 2루, ← 3루 주자를 방향과 함께 조작합니다. 방향을 놓으면 전체에 적용됩니다.'],
   ['투구',alt+' 구종 · '+fire+' 시작 후 노란 칸에서 한 번 더. 전력투구는 체력을 두 배 쓰며 퀵모션은 구속이 줄어듭니다. 피치아웃은 한 번만 적용됩니다.'],
   ['구속·변화',keyName('pace')+' 기본·강속·완급·저속, '+keyName('spin')+' 변화량 조절. 강속과 큰 변화는 제구가 어려워집니다.'],
   ['베이스 커버',keyName('cover')+' 투구 전 수비 위치 변경. 타구 처리 전 방향 + '+keyName('cover')+'로 해당 베이스에 추가 야수를 보냅니다.'],
   ['견제','투구 전 방향 + '+c+'로 견제합니다. → 1루 · ↑ 2루 · ← 3루. 타석당 2회까지 가능합니다.'],
   ['수비',alt+' 다이빙 · '+c+' 수비수 교대 · 방향 + '+fire+' 송구 · ↓ 홈. 포스 아웃 후 다음 송구는 자동 연결하며 방향 + '+fire+'로 미리 지정할 수 있습니다.'],
   ['교체','투구 준비 또는 공수 교대 중에 교체할 수 있습니다. 한 번 물러난 선수는 다시 출전할 수 없습니다.']
  ]){node('b',g,label);node('span',g,body)}
  node('p',root,'선택한 작전은 바꿀 때까지 유지됩니다. 이미 시작한 투구와 수비 위치는 다음 공부터 바뀝니다.','foot19')
 }
 function subs(root){
  if(!game||game.practice){node('p',root,'정규 경기에서 투구 전이나 공수 교대 중에 내 팀 선수를 교체할 수 있습니다.');return}
  if(!game.canSub){node('p',root,game.state==='end'?'경기가 끝났습니다.':'현재 플레이가 끝나면 투구 준비 중에 작전 버튼을 눌러 주세요.');return}
  const slots=game.side?[['투수','투수 교체 · '+game.pitcher.name]]:[['타자','대타 · '+game.batter.name]];
  if(!game.side)game.bags.forEach((p,i)=>{if(p)slots.push([String(i+1),(i+1)+'루 대주자 · '+p.name])});
  const box=node('div',root,'','swap19');
  const role=choice(box,'교체 대상',slots,slots[0][0],()=>{});role.id='subRole';
  const list=game.reserves.filter(p=>!!p.fast===!!game.side);
  if(!list.length){node('p',root,'교체할 수 있는 선수가 없습니다.');return}
  node('p',root,'출전한 선수는 교체 후 재출전할 수 없습니다. 투수 타순에 대타·대주자를 쓰면 공수 교대 시 남은 투수 한 명이 자동 등판합니다.','foot19');
  for(const p of list){
   const row=node('div',root,'','bench19');
   node('b',row,p.name).prepend(face22(p));
   node('span',row,p.fast?'포심 '+p.fast+'  ·  제구 '+p.control+'  ·  변화 '+p.spin+'  ·  체력 '+p.stamina:
     '정확 '+p.contact+'  ·  파워 '+p.power+'  ·  주력 '+p.speed+'  ·  도루 '+p.stealing+'  ·  수비 '+p.glove);
   row.append(btn('기용',()=>{
    if(game.substitute(role.value,p.name)){showClub(0);draw(game,0)}
    else $('subMsg').textContent='다음 수비에 등판할 예비 투수가 필요합니다.'
   }))
  }
  node('p',root,game.note,'foot19').id='subMsg'
 }
 function table(root,head,rows){
  const wrap=node('div',root,'','scroll19'),table=node('table',wrap,'');
  const tr=table.createTHead().insertRow();
  head.forEach(x=>node('th',tr,x));
  const tbody=table.createTBody();for(const row of rows){const t=tbody.insertRow();for(const v of row)t.insertCell().textContent=v}
 }
 function stats(root,career){
  const data=career?read():game?.book;
  if(!data||!career&&game.practice){node('p',root,'경기를 시작하면 선수별 기록이 여기에 표시됩니다.');return}
  const rows=Game.clubs[order[team]].filter(p=>data[p.name]&&(career||game.used.has(p.name))).map(p=>[p.name,data[p.name]]);
  if(!rows.length){node('p',root,'아직 완료한 경기가 없습니다. 경기 종료 시 이 브라우저에 자동으로 합산됩니다.');return}
  const cols={games:'경기',ab:'타수',h:'안타',hr:'홈런',r:'득점',rbi:'타점',bb:'볼넷',k:'삼진',sb:'도루',cs:'도실',sf:'희비',sh:'희번',e:'실책'};
  if(!career)delete cols.games;
  table(root,['선수','타율',...Object.values(cols)],rows.map(([n,r])=>[n,r.ab?(r.h/r.ab).toFixed(3).replace(/^0/,''):'—',...Object.keys(cols).map(k=>r[k]||0)]));
  table(root,['선수','투구','탈삼진','견제사','폭투','포일','직접 아웃','병살 참여'],rows.filter(([,r])=>r.pitches||r.po||r.pb||r.pk||r.dp).map(([n,r])=>[n,r.pitches,r.so,r.pk,r.wp,r.pb,r.po,r.dp]));
  node('p',root,career?'이 브라우저에서 끝까지 플레이한 경기의 합계입니다.':'도실은 도루 실패, 희비는 희생플라이, 희번은 희생번트입니다.','foot19');
  if(!career)for(const line of game.log.slice(0,12))node('div',root,line,'log19')
 }
 function render(t){
  team=t;
  const root=$('extra19');root.replaceChildren();root.hidden=!page;
  $('clubBase').hidden=!!page;
  for(const id of ['busan','seoul'])$(id).hidden=[1,2].includes(page);
  const names=['선수 명단','작전','선수 교체','경기 기록','누적 기록','상세 능력'];
  $('nav19').replaceChildren(...names.map((label,i)=>{
   const b=btn(label,()=>{page=i;render(team);$('roster').scrollTop=0});b.setAttribute('aria-pressed',String(page===i));return b
  }));
  if(page===1)tactics(root);
  if(page===2)subs(root);
  if(page===3||page===4)stats(root,page===4);
  if(page===5){
   const all=game?game.cards[team]:Game.clubs[order[team]];
   table(root,['선수','키 · 체중','타격 / 투구 폼','컨디션','도루','송구 정확','기본 실책률','수비','어깨'],all.map(p=>[p.name,p.height+'cm · '+p.mass+'kg',p.fast?(p.throwHand>0?'우투 ':'좌투 ')+p.windup:p.style,p.form===undefined?'—':p.form>0?'+'+p.form:p.form,p.stealing,p.accuracy,((p.error??(.55+(100-p.glove)*.083))).toFixed(1)+'%',p.glove,p.arm]));
   root.querySelectorAll('tbody tr').forEach((row,i)=>row.cells[0].prepend(face22(all[i])));
   node('p',root,'경기 시작 시 컨디션이 −3에서 +3까지 정해집니다. 빠른 타구와 다이빙 포구는 실책 위험이 커집니다.','foot19')
  }
 }
 return {open,render,save,plan}
})();

