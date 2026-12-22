'use strict';
(()=>{
const $=s=>document.querySelector(s),ctx=$('#pixels').getContext('2d'),ui=$('#hud').getContext('2d'),veil=$('#overlay'),pad=$('#pad'),start=$('#start'),alt=$('#alt'),pause=$('#pause'),key=new Set(),taps=new Set(),held=new Map(),stick=$('#stick');
const fmt=n=>Math.floor(n).toString().padStart(7,'0'),{sin,cos,abs,min,max,PI}=Math;
let state='home',g,prev=0,acc=0,best=0,muted=false,audio,master,fx=[],credits=2,touch=matchMedia('(pointer:coarse)').matches,joy=null,jx=0,jy=0;
try{best=Number(localStorage.getItem('hornet.best'))||0;muted=localStorage.getItem('hornet.mute')==='1'}catch{}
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
function soundUI(){$('#audio').textContent=muted?'소리 꺼짐':'소리 켜짐';if(master)master.gain.value=muted?0:.45}
function enable(){
 try{if(!audio){audio=new AudioContext();master=audio.createGain();master.connect(audio.destination);soundUI()}if(audio.state==='suspended')audio.resume()}catch{}
}
function tone(f,to,d,v=.07,type='square',lag=0){
 if(!audio||muted)return;
 const a=audio.currentTime+lag,o=audio.createOscillator(),n=audio.createGain();o.type=type;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(to,a+d);n.gain.value=v;n.gain.exponentialRampToValueAtTime(.0001,a+d);
 o.connect(n);n.connect(master);o.start(a);o.stop(a+d+.01)
}
function music(){
 if(g.frame%8)return;
 let i=Math.floor(g.frame/8),r=[110,131,98,123][g.z]*(g.boss?1.12:1);
 r*=[1,1,.794,.89][(i>>4)%4];
 tone(r*(i%4===2?2:1),r*.98,.19,.068,'triangle');
 if(i%4===0)tone(150,31,.15,.13,'sine');
 if(i%4===2)tone(840,56,.1,.035,'sawtooth');
 if(i%2||g.boss){let v=r*[2,3,4,4.756,3,2,5.34,4,3,4.756,6,4.756,3,4,3,2][i%16];tone(v,v,.117,.022)}
}
function flash(e){
 const {kind,x,y,v}=e;
 if(kind==='shot'){tone([570,310,1120,260][v],85,.12,.045,v===2?'sine':'square');return}
 if(kind==='up'||kind==='swap'){tone(540,1100,.14);tone(880,1760,.22,.06,'square',.08);return}
 if(kind==='zap'){tone(344,143,.16,.035);return}
 if(kind==='boss'){tone(100,48,1,.14,'sawtooth');return}
 let boom=kind==='boom',scale=boom?v:1;
 if(boom||kind==='break'){tone(138,23,.42*scale,.16,'sawtooth');tone(60,28,.4,.23,'sine');fx.push({x,y,r:18*scale,life:24,vx:0,vy:0})}
 for(let j=0;j<(boom?19*scale:kind==='spark'?4:23);j++){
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
 if(play)return;
 const z=g?.z||0;
 let guide=touch?'왼쪽 스틱으로 걷거나 날아오르세요.\n오른쪽 탄환은 연사, 두 화살표는 무기 전환, 별은 폭탄입니다.':'방향키로 이동하고 ↑로 이륙합니다. 손을 떼면 공중에 멈춥니다.\nZ  연사　　 X  무기 전환　　 C  폭탄　　 Esc  일시 정지';
 let help=guide+'\nS  산탄　　 L  광선　　 H  유도탄　　 +  보호막　　 B  폭탄\n분홍 탄은 쏴서 없애고 붉은 탄은 피하세요.\n제한 시간 안에 오른쪽으로 돌파하면 보스전이 시작됩니다.';
 let panels={
  home:['호넷 드라이브','','기계 벌집에 갇힌 마지막 도시.\n여왕의 신호를 끊고 하늘을 되찾아라.','출격  ▶','조작법'],
  help:['PILOT MANUAL','비행 훈련',help,'출격  ▶','뒤로'],
  pause:['SECTOR 0'+(z+1)+'　/　'+areas[z][0],'일시 정지',help,'계속하기','첫 화면'],
  clear:['SECTOR 0'+(z+1)+'　/　CLEAR',areas[z][1]+' 격파','남은 시간 보너스  +'+Math.ceil(g?.clock||0)*100+'점\n다음 작전　'+(areas[z+1]?.[0]||'귀환')+'　·　예비 기체와 폭탄 보충','다음 구역','첫 화면'],
  dead:['GAME OVER','기체 파손','점수　'+fmt(g?.score||0)+'\n'+(credits?'이어하기 '+credits+'회 남음　·　현재 구역 처음부터 재출격':'모든 기체를 잃었습니다.'),credits?'이어하기':'다시 출격','첫 화면'],
  win:['ALL SECTORS CLEAR','다시 열린 하늘','여왕의 신호가 끊겼다. 멈춰 있던 도시의 날개가 다시 돈다.\n최종 점수　'+fmt(g?.score||0),'다시 출격','첫 화면']
 };
 const [k,h,p,a,b]=panels[mode];veil.className=home?'home':'';$('#logo').hidden=!home;$('h1').hidden=home;
 $('#kicker').textContent=k;$('h1').textContent=h;$('p').textContent=p;start.textContent=a;alt.textContent=b;$('#best').textContent='HI-SCORE　'+fmt(best)
}
function go(){
 if(state==='play')return;
 enable();
 if(state!=='pause'){
  if(state==='clear')g=new Flight(g.z+1,g);
  else if(state==='dead'&&credits){credits--;const z=g.z,s=g.score;g=new Flight(z);g.score=s}
  else{credits=2;g=new Flight()}
  fx=[];tone(260,1040,.34,.09);
 }
 start.blur();acc=0;screen('play')
}
start.onclick=go;alt.onclick=()=>{alt.blur();screen(state==='home'?'help':'home')};
pause.onclick=()=>{pause.blur();if(state==='pause')go();else if(state==='play')screen('pause')};
soundUI();$('#audio').onclick=e=>{muted=!muted;enable();soundUI();e.target.blur();try{localStorage.setItem('hornet.mute',muted?'1':'0')}catch{}};
$('#full').hidden=!document.fullscreenEnabled;
$('#full').onclick=async e=>{e.target.blur();try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
document.onfullscreenchange=()=>$('#full').textContent=document.fullscreenElement?'화면 복원':'전체 화면';
addEventListener('blur',()=>{if(state==='play')screen('pause')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')screen('pause')});
addEventListener('pagehide',score);
const bindings={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyS:'down',KeyW:'up',KeyZ:'fire',Space:'fire',KeyX:'swap',KeyC:'bomb'};
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(['Escape','KeyP'].includes(e.code)){if(!e.repeat){if(state==='help')screen('home');else pause.click()}return}
 if(e.target.closest('button,a')&&['Enter','Space'].includes(e.code))return;
 if(e.code==='Enter'){if(!e.repeat)go();return}
 const k=bindings[e.code];if(!k)return;e.preventDefault();if(state!=='play')return;
 if(!e.repeat){key.add(k);taps.add(k)}
});
addEventListener('keyup',e=>key.delete(bindings[e.code]));
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch){touch=true;document.body.classList.add('touch');if(state!=='play')screen(state)}},true);
function drag(e){
 if(joy!==e.pointerId)return;
 const b=stick.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5,d=max(Math.hypot(x,y),.25);
 jx=abs(x/d)>.38?Math.sign(x):0;jy=abs(y/d)>.38?Math.sign(y):0;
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
const on=k=>key.has(k)||taps.has(k)||[...held.values()].includes(k);
function step(){
 g.tick({x:jx||(+on('right')-on('left')),y:jy||(+on('down')-on('up')),fire:on('fire'),swap:on('swap'),bomb:on('bomb')});
 taps.clear();music();
 for(const q of fx){q.x+=q.vx;q.y+=q.vy;q.life--}
 fx=fx.filter(q=>q.life>0);g.events.forEach(flash);
 if(g.end){screen(g.end);for(let i=0;i<6;i++)tone(242*2**((g.end==='dead'?-1:1)*i/5),220,.27,.082,'square',i*.115)}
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
 txt('ACT 0'+(z+1),500,35,24,'#ffe098','center');
 for(let j=0;j<4;j++){
  const x=598+j*42,own=g.levels[j],hot=p.gun===j;
  rect(x,9,36,36,hot?colors[j]:'#191e36');rect(x+2,11,32,32,hot?'#352539':'#0c1022');
  txt('VSLH'[j],x+18,35,24,own?colors[j]:'#52516e','center');
  for(let i=0;i<own;i++)rect(x+6+i*9,39,7,2,colors[j])
 }
 txt(guns[p.gun],771,34,21,colors[p.gun]);txt('TIME',899,34,21,'#ffcf5d');txt(String(max(0,Math.ceil(g.clock))).padStart(2,'0'),1004,38,31,g.clock<9?'#ff5851':'#fff','right');
 if(g.boss){
  rect(220,62,584,14,'#0a0e1a');rect(223,65,578*max(0,g.boss.hp/g.boss.max),8,'#ff4354')
 }else{rect(0,54,1024*min(1,g.p.x/(g.maxCam+192)),3,'#ffd452')}
 let msg=p.dead?(g.clock<=0?'시간 초과':'기체 파손'):g.won?'격파 성공':g.ttl?g.tip:g.intro?g.area[0]:'';
 if(msg){const w=max(194,msg.length*24+50);rect(512-w/2,89,w,42,'#060918dd');txt(msg,512,118,23,'#fff4b7','center')}
 if(!touch&&g.frame<340&&z===0&&!p.dead){rect(205,521,614,38,'#050614df');txt('↑ 이륙　 ↓ 착륙　 Z 연사　 X 무기 전환　 C 폭탄',512,548,20,'#ffeac4','center')}
}
function loop(now){
 let dt=min(85,now-prev);prev=now;
 if(state==='play'){
  acc+=dt;while(acc>=1000/60&&state==='play'){acc-=1000/60;step()}
  ctx.fillStyle='#0c0618';ctx.fillRect(0,0,512,288);paintGame(ctx,g,fx);hud()
 }
 requestAnimationFrame(loop)
}
screen('home');requestAnimationFrame(loop);
})();
