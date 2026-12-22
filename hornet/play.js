'use strict';
(()=>{
const $=s=>document.querySelector(s),ctx=$('#pixels').getContext('2d'),ui=$('#hud').getContext('2d'),veil=$('#overlay'),pad=$('#pad'),start=$('#start'),alt=$('#alt'),pause=$('#pause'),key=new Set(),taps=new Set(),held=new Map(),stick=$('#stick');
const fmt=n=>Math.floor(n).toString().padStart(7,'0'),{sin,cos,abs,min,max,PI}=Math;
let state='home',g,prev=0,acc=0,best=0,unlocked=0,fx=[],credits=2,touch=matchMedia('(pointer:coarse)').matches,joy=null,jx=0,jy=0;
try{best=Number(localStorage.getItem('hornet.best'))||0;unlocked=Math.min(47,Number(localStorage.getItem('hornet.unlocked'))||0)}catch{}
ui.scale(1.5,1.5);document.body.classList.toggle('touch',touch);
function logo(){
 const c=$('#logo').getContext('2d'),glyphs={
 H:'11 11 11 1f 11 11 11',O:'0e 11 11 11 11 11 0e',R:'1e 11 11 1e 14 12 11',N:'11 19 19 15 13 13 11',E:'1f 10 10 1e 10 10 1f',T:'1f 04 04 04 04 04 04',D:'1e 11 11 11 11 11 1e',I:'1f 04 04 04 04 04 1f',V:'11 11 11 11 11 0a 04'};
 for(const [j,word] of ['HORNET','DRIVE'].entries()){
  c.save();c.translate(j?89:58,j?208:16);c.transform(1,0,-.19,1,0,0);
  const p=new Path2D();
  [...word].forEach((l,i)=>glyphs[l].split(' ').forEach((n,y)=>{
   for(let x=0;x<5;x++)if(parseInt(n,16)&16>>x)p.rect((i*6+x)*(j?27:24),y*24,j?28:25,25)
  }));
  c.lineJoin='round';c.lineWidth=24;c.strokeStyle='#080713';c.stroke(p);
  c.save();c.translate(0,14);c.lineWidth=14;c.strokeStyle=j?'#892511':'#1b4387';c.stroke(p);c.restore();
  c.lineWidth=12;c.strokeStyle='#141123';c.stroke(p);c.lineWidth=5;c.strokeStyle='#fff9be';c.stroke(p);
  const gr=c.createLinearGradient(0,0,0,172);
  (j?['#fffbd0','#ffcf36','#ffaf14','#ff7518','#f14217','#ffb829']:['#ffffff','#b2fbff','#60c6ff','#3384c9','#87e1ff','#efffff']).forEach((f,i)=>gr.addColorStop([0,.32,.48,.51,.82,1][i],f));c.fillStyle=gr;c.fill(p);c.restore()
 }
}
logo();
function flash(e){
 const {kind,x,y,v}=e;
 audioRack.event(kind,v,(x-g.cam-256)/256);
 if(['shot','up','swap','zap','boss'].includes(kind))return;
 let boom=kind==='boom',scale=boom?v:1;
 if(boom||kind==='break'){fx.push({x,y,r:18*scale,life:24,vx:0,vy:0})}
 for(let j=0;j<(boom?19*scale:kind==='spark'?4:23)*prefs.particles/100;j++){
  const a=Math.random()*PI*2,s=.6+Math.random()*2.6;
  fx.push({x,y,vx:cos(a)*s,vy:sin(a)*s,w:boom?1+Math.random()*4:2,life:boom?10+Math.random()*19:12,col:kind==='break'?'#71ffff':['#ff3e24','#ffb11e','#fffabc'][j%3]})
 }
}
function score(){
 if(g&&g.score>best){best=g.score;try{localStorage.setItem('hornet.best',best)}catch{}}
}
function clearInputs(){
 key.clear();held.clear();taps.clear();joy=null;jx=jy=0;$('#knob').style.transform='none';
 for(const b of pad.querySelectorAll('button'))b.classList.remove('held')
}
function screen(mode){
 state=mode;clearInputs();score();
 const play=mode==='play',home=mode==='home';veil.hidden=play;pad.hidden=!play;pause.disabled=!play&&mode!=='pause';pause.textContent=mode==='pause'?'계속하기':'일시 정지';
 $('#stages').hidden=!home;
 if(play)return;
 audioRack.stop();
 const z=g?.z||0;
 let guide=touch?'왼쪽 스틱으로 걷거나 날아오르세요.\n오른쪽 탄환은 연사, 두 화살표는 무기 전환, 별은 폭탄입니다.':[keyName('left'),keyName('right'),keyName('up'),keyName('down')].join(' ')+'  이동 · 비행　 '+keyName('fire')+' 연사　 '+keyName('swap')+' 교체　 '+keyName('bomb')+' 폭탄　 '+keyName('pause')+' 정지';
 let help=guide+'\nS 산탄　 L 광선　 H 유도탄　 + 보호막　 B 폭탄\n분홍 탄은 쏴서 없애고 붉은 탄은 피하세요.\n오른쪽 출구로 돌파하세요. 구역마다 보스와 라이벌이 기다립니다.';
 const id=String(z+1).padStart(2,'0');
 let panels={
  home:['호넷 드라이브','','8개 구역　·　48개 작전\n여왕의 신호를 끊고 하늘을 되찾아라.','출격  ▶','조작법'],
  help:['PILOT MANUAL','비행 훈련',help,'출격  ▶','뒤로'],
  pause:['ACT '+id+'　/　'+areas[z][0],'일시 정지',help,'계속하기','첫 화면'],
  clear:['ACT '+id+'　/　CLEAR',areas[z][1]+(g?.boss?' 격파':' 돌파'),'남은 시간 보너스  +'+Math.ceil(g?.clock||0)*100+'점\n다음 작전　'+(areas[z+1]?.[0]||'귀환')+'　·　예비 기체와 폭탄 보충','다음 작전','첫 화면'],
  dead:['GAME OVER','기체 파손','점수　'+fmt(g?.score||0)+'\n'+(credits?'이어하기 '+credits+'회 남음　·　현재 작전 처음부터 재출격':'모든 기체를 잃었습니다.'),credits?'이어하기':'다시 출격','첫 화면'],
  win:['ALL SECTORS CLEAR','다시 열린 하늘','여왕의 신호가 끊겼다. 멈춰 있던 도시의 날개가 다시 돈다.\n최종 점수　'+fmt(g?.score||0),'다시 출격','첫 화면']
 };
 const [k,h,p,a,b]=panels[mode];veil.className=home?'home':'';$('#logo').hidden=!home;$('h1').hidden=home;
 $('#kicker').textContent=k;$('h1').textContent=h;$('p').textContent=p;start.textContent=a;alt.textContent=b;$('#best').textContent='HI-SCORE　'+fmt(best)
}
function go(){
 if(state==='play')return;
 audioRack.start();
 if(state!=='pause'){
  if(state==='clear')g=new Flight(g.z+1,g);
  else if(state==='dead'&&credits){credits--;const z=g.z,s=g.score;g=new Flight(z);g.score=s}
  else{credits=2;g=new Flight()}
  fx=[];unlocked=max(unlocked,g.z);try{localStorage.setItem('hornet.unlocked',unlocked)}catch{}
 }
 audioRack.music(g.duel?9:g.boss?8:g.region,state!=='pause');if(state!=='pause')audioRack.event('start');
 start.blur();acc=0;screen('play')
}
start.onclick=go;alt.onclick=()=>{alt.blur();screen(state==='home'?'help':'home')};
pause.onclick=()=>{pause.blur();if(state==='pause')go();else if(state==='play')screen('pause')};
window.beforeSettings=()=>{if(state==='play')screen('pause');clearInputs()};
window.afterSettings=()=>screen(state);
const pick=$('#selectStage');
$('#back').onclick=()=>pick.close();
$('#stages').onclick=()=>{
 const grid=$('#chapters');grid.replaceChildren();
 sectors.forEach((s,j)=>{
  const b=document.createElement('b');b.textContent='0'+(j+1)+'　'+s[0];grid.append(b);
  for(let n=0;n<6;n++){
   let z=j*6+n,e=document.createElement('button');e.textContent=String(z+1).padStart(2,'0');e.title=areas[z][0];e.disabled=z>unlocked;
   e.onclick=()=>{pick.close();credits=2;g=new Flight(z);fx=[];state='pause';go()};grid.append(e)
  }
 });
 pick.showModal()
};
$('#full').hidden=!document.fullscreenEnabled;
$('#full').onclick=async e=>{e.target.blur();try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
document.onfullscreenchange=()=>$('#full').textContent=document.fullscreenElement?'화면 복원':'전체 화면';
addEventListener('blur',()=>{if(state==='play')screen('pause')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')screen('pause')});
addEventListener('pagehide',score);
const action=k=>Object.keys(prefs.keys).find(a=>prefs.keys[a].includes(k));
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||pick.open||$('#options').open)return;
 if(e.target.closest('button,a')&&['Enter','Space'].includes(e.code))return;
 if(e.code==='Enter'){if(!e.repeat)go();return}
 const k=action(e.code);
 if(e.code==='Escape'||k==='pause'){if(!e.repeat){if(state==='help')screen('home');else pause.click()}return}
 if(!k)return;e.preventDefault();if(state!=='play')return;
 if(!e.repeat){key.add(e.code);taps.add(k)}
});
addEventListener('keyup',e=>key.delete(e.code));
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch){touch=true;document.body.classList.add('touch');if(state!=='play')screen(state)}},true);
function drag(e){
 if(joy!==e.pointerId)return;
 const b=stick.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5,d=max(Math.hypot(x,y),.25);
 const active=Math.hypot(x,y)*2>=prefs.deadzone/100;
 jx=active&&abs(x/d)>.25?Math.sign(x):0;jy=active&&abs(y/d)>.25?Math.sign(y):0;
 $('#knob').style.transform='translate('+x/d*60+'%,'+y/d*60+'%)'
}
stick.onpointerdown=e=>{joy=e.pointerId;stick.setPointerCapture(joy);drag(e)};stick.onpointermove=drag;
stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{if(joy===e.pointerId){jx=jy=0;joy=null;$('#knob').style.transform='none'}};
for(const b of pad.querySelectorAll('button')){
 const k=b.className;
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.set(e.pointerId,k);taps.add(k);b.classList.add('held')};
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{held.delete(e.pointerId);b.classList.remove('held')};
 b.oncontextmenu=e=>e.preventDefault()
}
const on=k=>prefs.keys[k].some(code=>key.has(code))||taps.has(k)||[...held.values()].includes(k);
function step(){
 g.tick({x:jx||(+on('right')-on('left')),y:jy||(+on('down')-on('up')),fire:prefs.auto||on('fire'),swap:on('swap'),bomb:on('bomb')});
 taps.clear();
 for(const q of fx){q.x+=q.vx;q.y+=q.vy;q.life--}
 fx=fx.filter(q=>q.life>0);g.events.forEach(flash);
 if(g.end){
  if(g.end==='clear'){unlocked=max(g.z+1,unlocked);try{localStorage.setItem('hornet.unlocked',unlocked)}catch{}}
  screen(g.end);audioRack.event(g.end)
 }
}
function txt(s,x,y,size,col='#ffedbd',align='left'){
 ui.fillStyle=col;ui.font='bold '+size+'px "Consolas","Malgun Gothic",monospace';ui.textAlign=align;ui.fillText(s,x,y)
}
function rect(x,y,w,h,f){ui.fillStyle=f;ui.fillRect(x,y,w,h)}
function hud(){
 const p=g.p,z=g.z;
 ui.clearRect(0,0,1024,576);
 rect(0,0,1024,54,'#060715f7');rect(0,54,1024,2,'#905835');
 txt('1P',15,35,24,'#ff9e31');txt(fmt(g.score),52,36,28,'#fff');
 txt('◆ ×'+g.lives,185,34,23,'#ffbf35');
 for(let i=0;i<2;i++){rect(265+i*23,19,19,16,'#214864');if(i<p.shield)rect(266+i*23,20,17,14,'#50f6fa')}
 txt('B ×'+g.bombs,325,35,22,'#ff8485');
 txt('ACT '+String(z+1).padStart(2,'0'),500,35,24,'#ffe098','center');
 for(let j=0;j<4;j++){
  const x=598+j*42,own=g.levels[j],hot=p.gun===j;
  rect(x,9,36,36,hot?colors[j]:'#191e36');rect(x+2,11,32,32,hot?'#352539':'#0c1022');
  txt('VSLH'[j],x+18,35,24,own?colors[j]:'#52516e','center');
  for(let i=0;i<own;i++)rect(x+6+i*9,39,7,2,colors[j])
 }
 txt(guns[p.gun],771,34,21,colors[p.gun]);txt('TIME',899,34,21,'#ffcf5d');txt(String(max(0,Math.ceil(g.clock))).padStart(2,'0'),1004,38,31,g.clock<9?'#ff5851':'#fff','right');
 if(g.boss){
  rect(220,62,584,14,'#0a0e1a');rect(223,65,578*max(0,g.boss.hp/g.boss.max),8,'#ff4354')
 }else{rect(0,54,1024*min(1,g.p.x/(g.width-42)),3,'#ffd452')}
 let msg=p.dead?(g.clock<=0?'시간 초과':'기체 파손'):g.won?(g.boss?'격파 성공':'돌파 성공'):g.ttl?g.tip:g.intro?g.area[0]:'';
 if(msg){const w=max(194,msg.length*24+50);rect(512-w/2,89,w,42,'#060918dd');txt(msg,512,118,23,'#fff4b7','center')}
 if(prefs.guide&&!touch&&g.frame<340&&z===0&&!p.dead){rect(205,521,614,38,'#050614df');txt(keyName('up')+' 이륙　 '+keyName('down')+' 착륙　 '+keyName('fire')+' 연사　 '+keyName('swap')+' 교체　 '+keyName('bomb')+' 폭탄',512,548,20,'#ffeac4','center')}
}
function loop(now){
 let dt=min(85,now-prev);prev=now;
 if(state==='play'){
  acc+=dt;while(acc>=1000/60&&state==='play'){acc-=1000/60;step()}
  ctx.setTransform(prefs.quality,0,0,prefs.quality,0,0);ctx.fillStyle='#0c0618';ctx.fillRect(0,0,512,288);paintGame(ctx,g,fx);hud()
 }
 requestAnimationFrame(loop)
}
screen('home');requestAnimationFrame(loop);
})();
