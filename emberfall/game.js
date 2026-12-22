(()=>{
'use strict';
const $=s=>document.querySelector(s), c=$('canvas').getContext('2d',{alpha:false}),snd=window.ForgeSound,
 names=['잠든 숲','침몰한 궁전','검은 용광로'],lords=['뿔의 군주','심해의 세 머리','잿빛 거신'],pi=Math.PI,
 keys=new Set(),edge=new Set(),pad=$('#pad'),veil=$('#veil'),go=$('#go'),alt=$('#alt'),pause=$('#pause'),sound=$('#sound');
let mode='home',b,t=0,fx=[],shake=0,note='',ttl=0,muted=false,best=0,acc=0,prev=0;
try{best=Number(localStorage.getItem('emberfall.best'))||0;muted=localStorage.getItem('emberfall.mute')==='1'}catch{}
function save(){if(!b||b.score<=best)return;best=b.score;try{localStorage.setItem('emberfall.best',String(best))}catch{}}
function audio(){snd?.mute(muted);sound.textContent=muted?'소리 꺼짐':'소리 켜짐'}
audio();
sound.onclick=()=>{muted=!muted;audio();if(!muted&&mode==='play')snd?.start();try{localStorage.setItem('emberfall.mute',muted?'1':'0')}catch{}sound.blur()};
if(!document.fullscreenEnabled)$('#full').hidden=true;
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}$('#full').blur()};
document.onfullscreenchange=()=>$('#full').textContent=document.fullscreenElement?'화면 복원':'전체 화면';
function reset(){keys.clear();edge.clear();document.querySelectorAll('.held').forEach(el=>el.classList.remove('held'))}
function screen(next){
 reset();mode=next;save();const playing=mode==='play',home=mode==='home',paused=mode==='pause';
 veil.hidden=playing;pad.hidden=!playing;veil.className=home?'home':'';
 pause.disabled=!playing&&!paused;pause.textContent=paused?'계속하기':'일시 정지';if(['clear','win','dead'].includes(next)){if(next==='dead')snd?.event('dead',0,640);setTimeout(()=>{if(mode===next)snd?.pause(true)},1350)}else snd?.pause(!playing);
 if(playing)return;
 let z=b?.zone||0,score=b?.score.toLocaleString()||0;
 const panels={
 home:['고대의 불씨를 찾아','잿불의 맹세','숲과 바다, 불의 세 수호자를 넘어\n꺼져 가는 세계의 마지막 불씨를 되찾으세요.','모험 시작','조작법'],
 help:['전투의 기술','조작법','← → 이동　↓ 숙이기　X 또는 스페이스 점프\n길게 누르면 높이 뜁니다. ↓ + 점프로 발판에서 내려옵니다.\nZ 도끼 공격　길게 누르면 연속 공격, 쉬었다 치면 강타\nC 불꽃 마법　주변 적과 날아오는 탄을 한 번에 쓸어냅니다.\n붉은 병은 체력, 금빛 불꽃은 공격력, 푸른 결정은 마법을 채웁니다.','모험 시작','뒤로'],
 pause:[names[z],'일시 정지','이동 ← →　숙이기 ↓　점프 X　공격 Z　마법 C\n도끼의 힘이 차오르면 더 강하게 벨 수 있습니다.','계속하기','첫 화면'],
 dead:['모험 종료','꺼진 불씨','이번 모험에서 '+score+'점을 얻었습니다.','다시 도전','첫 화면'],
 clear:[lords[z]+' 격파',names[z]+' 돌파','다음 지역은 '+names[z+1]+'입니다.\n체력 42와 마법 한 칸을 회복합니다.','다음 지역','첫 화면'],
 win:['세 수호자를 넘어','되살아난 불꽃','잿빛 세상에 다시 아침이 찾아왔습니다.\n최종 점수 '+score+'점','다시 도전','첫 화면']
 };
 const [k,h,p,a,d]=panels[mode];$('#kicker').textContent=k;$('h1').textContent=h;$('p').textContent=p;go.textContent=a;alt.textContent=d;$('#best').textContent='최고 점수　'+best.toLocaleString()+' 점';
}
function start(){
 if(mode==='play')return;
 snd?.start();
 if(mode!=='pause'){
 b=mode==='clear'?new Battle(b.zone+1,b):new Battle();t=0;fx=[];shake=0;note=(b.zone+1)+'장　'+names[b.zone];ttl=2.3;
 snd?.zone(b.zone)
 }
 const continuing=mode==='pause';screen('play');if(!continuing)snd?.event('start',0,640);go.blur()
}
go.onclick=start;alt.onclick=()=>{screen(mode==='home'?'help':'home');alt.blur()};
pause.onclick=()=>{pause.blur();if(mode==='play')screen('pause');else if(mode==='pause')start()};
addEventListener('blur',()=>{if(mode==='play')screen('pause');reset()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play')screen('pause');snd?.pause(true)}});
addEventListener('pagehide',save);
addEventListener('keydown',e=>{
 const k=e.code;if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(k==='Escape'||k==='KeyP'){if(!e.repeat){if(mode==='help')screen('home');else pause.click()}return}
 if(e.target.closest('button,a')&&['Space','Enter'].includes(k))return;
 if(!['Enter','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyA','KeyD','KeyS','KeyW','Space','KeyX','KeyC','KeyZ'].includes(k))return;
 e.preventDefault();if(mode!=='play'){if(!e.repeat&&k==='Enter')start();return}
 if(!e.repeat){keys.add(k);edge.add(k)}
});
addEventListener('keyup',e=>keys.delete(e.code));
for(const el of pad.querySelectorAll('button')){
 const k=el.dataset.k;el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);keys.add(k);edge.add(k);el.classList.add('held')};
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=()=>{keys.delete(k);el.classList.remove('held')};
 el.oncontextmenu=e=>e.preventDefault()
}
const held=(...ks)=>ks.some(k=>keys.has(k)||edge.has(k));
function step(){
 b.tick(1/60,{x:+held('ArrowRight','KeyD')-held('ArrowLeft','KeyA'),down:held('ArrowDown','KeyS'),jump:held('Space','KeyX','ArrowUp','KeyW'),magic:held('KeyC'),attack:held('KeyZ')});edge.clear();
 t+=1/60;ttl-=1/60;shake*=.82;
 for(const {type,x,y,value} of b.events){
 snd?.event(type==='clear'&&b.zone===2?'win':type,value,x-b.cam);
 const hurt=type==='hurt',kill=type==='kill',magic=type==='magic',pickup=type==='pickup';
 if(type==='hit'||hurt||kill||magic||pickup||type==='jump'){
 const color=hurt?'#ff6851':magic?'#ff9e34':pickup?'#94ffc3':type==='jump'?'#b3d2ab':'#ffd477';
 const n=magic?70:kill?26:10;
 for(let i=0;i<n;i++){
 let r=Math.random()*pi*2,s=magic?7+Math.random()*9:Math.random()*8;
 fx.push({x,y,dx:s*Math.cos(r),dy:s*Math.sin(r)-2,life:1,d:magic?.029:.032+Math.random()*.037,color})
 }
 if(hurt||type==='hit'||pickup)fx.push({x,y:y-54,dx:0,dy:-1.5,life:1,d:.017,color,text:pickup?({power:'도끼 강화',potion:'체력 회복',mana:'마법 충전'})[value]:(hurt?'−':'')+value});
 if(magic)fx.push({x,y,life:1,d:.024,ring:true,dx:0,dy:0});
 if(hurt||magic||kill)shake=magic?9:hurt?7:4
 }
 if(type==='boss'||type==='respawn'||type==='checkpoint'){
 ttl=type==='boss'?1.8:1.2;note=type==='boss'?lords[b.zone]:type==='respawn'?'다시 일어서다':'기점 통과';save()
 }
 }
 for(const f of fx){f.life-=f.d;f.x+=f.dx;f.y+=f.dy;if(!f.text&&!f.ring)f.dy+=.17}
 fx=fx.filter(f=>f.life>0);
 if(b.over){screen(b.over)}
}
function text(s,x,y,size,color='#fff4d3',align='left'){
 c.save();c.font='bold '+size+'px "Malgun Gothic",sans-serif';c.textAlign=align;c.fillStyle=color;c.shadowColor='#030711';c.shadowBlur=5;c.shadowOffsetY=2;c.fillText(s,x,y);c.restore()
}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function bar(x,y,w,h,r,col,n){
 rect(x-2,y-2,w+4,h+4,'#877658');rect(x,y,w,h,'#141621');rect(x,y,w*r,h,col);rect(x,y,w*r,3,'#fff7ca70');
 for(let i=1;i<n;i++)rect(x+w*i/n-1,y,2,h,'#13141e99')
}
function orb(x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');rect(x-r,y-r,r*2,r*2,g)
}
function path(color,...p){
 c.beginPath();c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);c.closePath();c.fillStyle=color;c.fill()
}
function drop(k,x,y){
 const color={mana:'#48c6fc',potion:'#f53829',power:'#ffab13'}[k];y+=Math.sin(t*4+x)*4;
 orb(x,y,39,color);c.save();c.translate(x,y);c.strokeStyle='#fff2b0';c.lineWidth=2;
 if(k==='potion'){
 path('#bf2837',-5,-12,5,-12,5,-7,12,2,8,12,-8,12,-12,2,-5,-7);c.stroke();rect(-6,-15,12,5,'#e2ae63');rect(-7,0,4,7,'#ffab8e')
 }else if(k==='power'){
 path('#ff7611',-5,13,-13,5,-11,-10,-7,-2,1,-22,6,-4,12,-9,12,5,4,13);c.stroke();path('#fff5ac',-5,12,0,-6,6,12)
 }else{path('#359ce0',-12,0,0,-18,12,0,0,18);c.stroke();path('#b6fcff',-9,0,0,-16,3,0,0,10)}
 c.restore()
}
function hud(){
 const p=b.p;
 let g=c.createLinearGradient(0,0,0,140);g.addColorStop(0,'#030914ee');g.addColorStop(1,'#03091400');rect(0,0,1280,140,g);
 text('체력',28,41,21);bar(88,24,286,18,p.hp/p.max,'#cd3531',10);text('× '+b.lives,395,42,23);
 text('위력',28,78,21);bar(88,63,205,13,p.charge,p.charge===1?'#ffdc6e':'#d88833',5);
 for(let i=0;i<3;i++){const x=329+i*33;path(i<b.mana?'#77e4ff':'#203952',x,55,x+10,69,x,83,x-10,69);c.strokeStyle='#a2ddf9';c.stroke()}
 if(p.buff)text('도끼 강화  '+Math.ceil(p.buff)+'초',28,115,20,'#ffda71');
 text((b.zone+1)+'장　'+names[b.zone],640,42,25,'#efdfbf','center');
 bar(510,61,260,5,p.x/b.width,'#ead8bb',4);
 text(b.score.toLocaleString()+' 점',1246,46,32,'#ffdc8e','right');
 if(b.combo>1)text(b.combo+' 연속 타격',1246,85,22,'#ffb94d','right');
 if(ttl>0&&(!b.boss||note!==lords[b.zone])){c.save();c.globalAlpha=Math.min(1,ttl*3);text('─　'+note+'　─',640,170,34,'#ffe1a0','center');c.restore()}
 if(b.boss){text(lords[b.zone],640,110,21,'#ffbaa1','center');bar(395,123,490,11,b.boss.hp/b.boss.max,'#e44838',12)}
 if(getComputedStyle(pad).display==='none') {
 text('← →   이동      ↓   숙이기      X   점프      Z   도끼      C   마법      Esc   정지',640,692,19,'#e3ddd0','center')
 }
}
function paint(){
 if(mode==='home'||mode==='help'){
 drawRealm(c,0,900,t);drawLedge(c,0,0,630,1280,false,t);
 c.save();c.translate(930,631);c.scale(-2.64,2.64);drawFighter(c,{x:0,y:0,kind:'hero',dir:1,charge:1,swing:-1,walk:0},t);c.restore();
 for(let j=1;j<=54;j++){const y=706-(j*91+t*(20+j%19))%600,x=600+(j*137)%665+Math.sin(t+j)*17;orb(x,y,j%6+3,'#ff8427');rect(x,y,2,3,'#ffc569')}
 return
 }
 const z=b.zone,cam=Math.round(b.cam),p=b.p;
 c.save();if(shake>.4)c.translate(Math.sin(116*t)*shake,Math.cos(67*t)*shake*.48);
 drawRealm(c,z,cam,t);
 for(const l of b.ledges)drawLedge(c,z,l.x-cam,l.y,l.w,l.floating,t);
 c.translate(-cam,0);
 for(const d of b.drops)if(d.x>cam-55&&d.x<cam+1335)drop(d.kind,d.x,d.y);
 for(const a of [...b.enemies,p]){
 if(a.x<cam-230||a.x>cam+1510)continue;
 c.save();
 if(!a.air&&a.kind!=='bat'){c.fillStyle='#0007';c.beginPath();c.ellipse(a.x,a.y,a.boss?105:49,9,0,0,2*pi);c.fill()}
 if(a===p&&a.inv>0&&!a.cast)c.globalAlpha=.75+.25*Math.cos(t*33);
 if(a===p&&a.buff)orb(p.x,p.y-77,102,'#ff6717');
 if(a!==p&&!a.dead){
 if(!a.boss&&a.hp<a.max)bar(a.x-35,a.y-a.h-35,70,5,a.hp/a.max,'#f8715f',1);
 if(a.swing>0&&a.swing<.48){orb(a.x+a.dir*43,a.y-a.h*.7,50,'#f83b12');text('!',a.x,a.y-a.h-48,30,'#ffe285','center')}
 }
 drawFighter(c,a,t);c.restore()
 }
 for(const q of b.shots){
 const col=q.kind==='mist'?'#68faff':q.kind==='fire'?'#ff5e17':'#b2e760',r=q.r;
 for(let j=5;j>=0;j--)orb(q.x-q.vx*j*.016,q.y-q.vy*j*.016,r*(2.2-.28*j),col);
 if(q.kind==='root'){for(let j=-1;j<=1;j++){const x=q.x+j*14;path('#f9ee99',x-6,q.y+15,x+Math.sin(t*33+j)*10,q.y-r+j*4,x+6,q.y+15)}}
 else orb(q.x,q.y,r,'#fff9ca')
 }
 for(const f of fx){
 c.save();c.globalAlpha=f.life;
 if(f.text)text(f.text,f.x,f.y,26,f.color,'center');
 else if(f.ring){for(let j=0;j<3;j++){const r=(1-f.life)*850-j*45;if(r>0){c.strokeStyle=j?'#ff6c21':'#ffefa6';c.lineWidth=12*f.life;c.beginPath();c.arc(f.x,f.y,r,0,2*pi);c.stroke()}}}
 else{c.strokeStyle=f.color;c.lineWidth=3*f.life;c.beginPath();c.moveTo(f.x,f.y);c.lineTo(f.x-f.dx*1.7,f.y-f.dy*1.7);c.stroke()}
 c.restore()
 }
 c.restore();if(p.hurt>0)rect(0,0,1280,720,'#f630171e');hud()
}
function loop(now){
 const dt=Math.min(.08,(now-prev)/1000);prev=now;
 if(mode==='play'){
 acc+=dt;while(acc>=1/60&&mode==='play'){step();acc-=1/60}
 }else if(mode==='home'||mode==='help')t+=dt;
 paint();requestAnimationFrame(loop)
}
screen('home');requestAnimationFrame(loop);
})();
