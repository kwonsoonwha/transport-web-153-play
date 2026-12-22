(()=>{
'use strict';
const $=s=>document.querySelector(s), c=$('canvas').getContext('2d',{alpha:false}),snd=window.ForgeSound,
 names=['잠든 숲','침몰한 궁전','검은 용광로','별의 심장부'],lords=['뿔의 군주','심해의 세 머리','잿빛 거신','새벽을 삼킨 별'],pi=Math.PI,
 keys=new Set(),edge=new Set(),pad=$('#pad'),veil=$('#veil'),go=$('#go'),alt=$('#alt'),pause=$('#pause'),sound=$('#sound');
const keyArt=new Image();keyArt.src='oath.jpg?v=110';
const heartArt=new Image();heartArt.src='heart.webp?v=140';
const story=[
 ['“아침 종이 울리기 전에 불을 가져올게.”','“이건 내가 수문에 달아 준 사슬인데…”','사슬 앞에서 도끼에 박힌 용사의 칼날 조각이 빛났다.'],
 ['물에 잠긴 종탑에서 망치 소리가 들린다.','“왕이 내게 맡긴 쇠는 마왕성에서 나왔어.”','사슬 속으로 마을의 불씨가 흐른다.'],
 ['용광로 앞에 왕의 빈 갑옷이 서 있다.','“여기서 쇠를 두드린 건 누구지?”','발밑에서 망치가 세 번 울렸다. 연도 세 번 답했다.'],
 ['“한 번만 더 두드려 줘. 엄마가 여기 있어.”']
];
let freeze=0;
let mode='home',b,t=0,fx=[],shake=0,note='',ttl=0,muted=false,best=0,acc=0,prev=0;
try{best=Number(localStorage.getItem('emberfall.best'))||0;muted=localStorage.getItem('emberfall.mute')==='1'}catch{}
function save(){if(!b||b.score<=best)return;best=b.score;try{localStorage.setItem('emberfall.best',String(best))}catch{}}
function audio(){snd?.mute(muted);sound.textContent=muted?'소리 꺼짐':'소리 켜짐'}
audio();
sound.onclick=()=>{muted=!muted;audio();if(!muted&&mode==='play')snd?.start();try{localStorage.setItem('emberfall.mute',muted?'1':'0')}catch{}sound.blur()};
if(!document.fullscreenEnabled)$('#full').hidden=true;
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}$('#full').blur()};
document.onfullscreenchange=()=>$('#full').textContent=document.fullscreenElement?'화면 복원':'전체 화면';
const pointers=new Map(),touchKeys=new Set(),buttons=[...pad.querySelectorAll('button')],tip=$('#tip');
const attackBtn=pad.querySelector('.axe'),magicBtn=pad.querySelector('.fire'),jumpBtn=pad.querySelector('.jump'),waitRing=magicBtn.querySelector('circle');
let touch=matchMedia('(pointer:coarse)').matches,oldHint='';
const glyph=name=>'<svg class="sign" aria-hidden="true" viewBox="0 0 64 64"><use href="#ic-'+name+'"/></svg>';
const direction={'←':'left','→':'right','↓':'down'};
const keyBadge=k=>'<kbd>'+(direction[k]?glyph(direction[k]):k)+'</kbd>';
document.body.classList.toggle('touch',touch);
function inputMode(v){
 if(touch===v)return;
 touch=v;document.body.classList.toggle('touch',touch);
 if(!guide.hidden)choose(demo)
}
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')inputMode(true)},true);
function reset(){
 keys.clear();edge.clear();pointers.clear();touchKeys.clear();tip.hidden=true;oldHint='';
 for(const el of buttons)el.classList.remove('held','suggest')
}
function track(id,el){
 if(el===undefined)pointers.delete(id);else pointers.set(id,el);
 touchKeys.clear();
 for(const b of buttons){
  const down=[...pointers.values()].includes(b);
  if(down&&!b.classList.contains('held'))edge.add(b.dataset.k);
  if(down)touchKeys.add(b.dataset.k);
  b.classList.toggle('held',down)
 }
}
for(const el of buttons){
 el.onpointerdown=e=>{if(mode!=='play'||e.button!==0)return;e.preventDefault();el.setPointerCapture(e.pointerId);track(e.pointerId,el)};
 el.onpointermove=e=>{
  if(!pointers.has(e.pointerId)||!el.dataset.k.startsWith('Arrow'))return;
  const next=document.elementFromPoint(e.clientX,e.clientY)?.closest('#pad button');
  if(next?.dataset.k.startsWith('Arrow')&&pointers.get(e.pointerId)!==next)track(e.pointerId,next)
 };
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{if(pointers.has(e.pointerId))track(e.pointerId)};
 el.oncontextmenu=e=>e.preventDefault();
 el.onclick=e=>{if(e.detail===0&&mode==='play')edge.add(el.dataset.k)}
}
function density(){
 const pixels=window.devicePixelRatio||1;
 for(const [ctx,w,h] of [[c,1280,720],[d,620,322]]){
  const el=ctx.canvas,box=el.getBoundingClientRect();
  if(!box.width)continue;
  const k=Math.min(2,Math.max(box.width>=940?1.5:1,Math.ceil(box.width*pixels/w*4)/4));
  if(el.width===Math.round(w*k)&&el.height===Math.round(h*k))continue;
  el.width=Math.round(w*k);el.height=Math.round(h*k);
  ctx.setTransform(el.width/w,0,0,el.height/h,0,0);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 }
}
new ResizeObserver(density).observe($('main'));
addEventListener('resize',density);
const guide=$('#guide'),moves=$('#moves'),sample=$('#sample'),d=sample.getContext('2d');
let demo=0,since=0;
const lessons=[
 ['이동',['←','→'],'방향키를 누른 쪽으로 달립니다.','A와 D로도 움직일 수 있습니다.'],
 ['숙이기',['↓'],'높게 날아오는 공격을 피합니다.','아래 방향키를 누른 채 기어갈 수 있습니다.'],
 ['점프',['X'],'길게 누르면 높은 턱을 넘습니다.','짧게 누르면 낮게 뜁니다. 스페이스도 됩니다.'],
 ['내려오기',['↓','X'],'공중 발판 아래로 내려갑니다.','아래 방향키를 누른 채 점프하세요.'],
 ['도끼 베기',['Z'],'앞쪽의 적을 도끼로 벱니다.','길게 누르면 작은 피해를 연속으로 줍니다.'],
 ['강타',['Z'],'도끼날이 빛날 때 한 번 베세요.','방패병의 정면 방어를 뚫을 수 있습니다.'],
 ['불꽃 마법',['C'],'불길로 주변 적을 공격합니다.','푸른 결정 한 칸을 쓰고 적의 탄을 지웁니다.'],
 ['보스 반격',['X','Z'],'연격이 끝날 때까지 피하세요.','초록색 약점 표시가 뜨면 강타로 반격하세요.']
];
function choose(i){
 demo=i;since=performance.now();
 [...moves.children].forEach((it,j)=>it.setAttribute('aria-pressed',j===i));
 const tips=['왼쪽과 오른쪽 버튼 사이로 손가락을 밀어 보세요.','아래 버튼과 이동 버튼을 함께 누르세요.','날개를 짧게 누르면 낮게 뜁니다.','아래 버튼을 누른 채 날개를 누르세요.','도끼를 길게 누르면 연속으로 벱니다.','도끼 테두리가 밝아지면 한 번 눌러 보세요.','푸른 불꽃을 누르면 결정 한 칸을 씁니다.','날개로 뛰어넘고 도끼로 반격하세요.'];
 $('#how').textContent=lessons[i][2];$('#why').textContent=touch?tips[i]:lessons[i][3];
}
lessons.forEach(([label,ks],i)=>{
 const el=document.createElement('button');el.type='button';
 const mark=['right','down','jump','down','axe','axe','fire','axe'][i];
 el.innerHTML='<span>'+glyph(mark)+label+'</span><span>'+ks.map(keyBadge).join(i===3?' + ':i===7?' › ':' ')+'</span>';
 el.setAttribute('aria-label',label);
 el.onclick=()=>choose(i);moves.append(el)
});
function preview(now){
 const f=((now-since)/1000)%2.7,q=f/2.7,first=f<.85,strike=demo===4?(f%.56)/.39:(f-1.16)/.45,cut=[4,5,7].includes(demo)&&strike>=0&&strike<1,
 crouch=demo===1&&f>.42&&f<2,drop=demo===3,magic=demo===6&&f>.72&&f<1.57,jump=demo===2||demo===7,
 flight=jump?Math.max(0,(demo===7?88:102)*(1-((f-.64)/.55)**2)):0,
 x=demo===0?310-180*Math.cos(q*2*pi):demo===7?180:252,
 y=277-flight-(drop?Math.max(0,100-720*Math.max(0,f-.93)**2):0);
 const bg=d.createLinearGradient(0,0,0,322);bg.addColorStop(0,'#111e24');bg.addColorStop(1,'#284145');d.fillStyle=bg;d.fillRect(0,0,620,322);
 for(let j=0;j<9;j++){d.fillStyle='#0b141a69';d.fillRect(j*92-30,0,28,281);d.fillRect(j*92-40,254,48,28)}
 d.fillStyle='#a18b5f';d.fillRect(0,277,620,3);d.fillStyle='#0c1519';d.fillRect(0,280,620,42);
 if(drop){d.fillStyle='#887256';d.fillRect(140,177,220,16);d.fillStyle='#edd5a6';d.fillRect(140,177,220,3)}
 if(demo===1||demo===7){
  const X=demo===1?653-f*317:630-f*683;
  d.fillStyle='#ff9253';d.fillRect(X, demo===1?152:238,64,4);
  d.beginPath();d.arc(X,demo===1?154:240,9,0,pi*2);d.fill();
 }
 if(demo===7)drawFighter(d,{kind:'stag',dir:-1,x:375,y:277,swing:first?f/.85:-1,hurt:f>1.32&&f<1.56?.1:0},now/1000);
 if(magic){seal(d,x,y,1.57-f,now/1000);d.lineWidth=5;d.strokeStyle='#ffc675';d.beginPath();d.arc(x,y-82,(f-.72)*445,0,pi*2);d.stroke()}
 d.save();d.translate(x,y);d.scale(.79,.79);drawFighter(d,{kind:'hero',x:0,y:0,dir:demo===0&&q>.5?-1:1,walk:q*4*pi*2,run:demo===0,air:flight>0||drop&&y>177&&y<277,crouch:crouch||drop&&f>.5&&f<1,swing:cut?strike:-1,charge:demo===4?.2:Math.min(1,f),heavy:demo!==4,cast:magic?1:0},now/1000);d.restore();
}
function hint(action='',msg=''){
 const id=mode==='play'&&action?(touch?'t':'k')+action+msg:'';
 if(id===oldHint)return;
 oldHint=id;tip.hidden=!id;
 jumpBtn.classList.toggle('suggest',!!id&&action==='jump');
 if(!id)return;
 const codes={move:['←','→'],jump:['X'],axe:['Z'],fire:['C'],down:['↓']};
 const badges=(touch||action==='wait')?(action==='move'?glyph('left')+glyph('right'):glyph(action==='wait'?'axe':action)):codes[action].map(keyBadge).join('');
 tip.innerHTML='<span>'+badges+'</span>'+msg
}
function padState(hot){
 if(!touch||mode!=='play')return;
 attackBtn.classList.toggle('ready',hot);
 magicBtn.classList.toggle('spent',!b.mana||b.spellDelay>0);
 waitRing.style.strokeDasharray=b.mana&&b.spellDelay>0?(100*b.spellDelay/2.4)+' 100':'0 100'
}
function screen(next){
 reset();mode=next;save();const playing=mode==='play',home=mode==='home',paused=mode==='pause';
 veil.hidden=playing;pad.hidden=!playing;veil.className=home?'home':paused||mode==='help'?'manual':'';guide.hidden=!veil.classList.contains('manual');if(!guide.hidden){choose(0);density()};
 pause.disabled=!playing&&!paused;pause.textContent=paused?'계속하기':'일시 정지';if(['clear','win','dead'].includes(next)){if(next==='dead')snd?.event('dead',0,640);setTimeout(()=>{if(mode===next)snd?.pause(true)},1350)}else snd?.pause(!playing);
 if(playing)return;
 let z=b?.zone||0,score=b?.score.toLocaleString()||0;
 const panels={
 home:['마왕성이 무너진 지 20년','잿불의 맹세','불꽃 도끼의 용사가 마왕을 쓰러뜨린 뒤\n스무 해 만에 마을의 불이 일제히 꺼졌다.\n대장장이 연은 딸의 손에 작은 망치를 쥐여 주었다.','모험 시작','조작법'],
 help:['','동작을 골라 보세요','','모험 시작','뒤로'],
 pause:['','일시 정지　·　'+names[z],'','계속하기','첫 화면'],
 dead:['모험 종료','꺼진 불씨','이번 모험에서 '+score+'점을 얻었습니다.','다시 도전','첫 화면'],
 clear:[lords[z]+'의 사슬을 끊었다',['숲이 눈을 뜨다','드러난 왕의 길','성 아래의 밤하늘'][z],[
 '뿔의 군주가 고개를 숙이자 뿌리 아래 돌계단이 열렸다.\n“아이야, 네가 벼린 쇠가 어디까지 뻗었는지 보아라.”',
 '물이 갈라지고 왕의 용광로가 모습을 드러냈다.\n그때 사슬을 타고 들려온 세 번의 짧은 울림.\n딸이 대장간 문을 두드리던 소리였다.',
 '거신이 쓰러진 자리에서 낡은 우주선의 문이 열렸다.\n마왕성 아래 잠들었던 배가 사슬을 타고 불을 빨아들이고 있었다.\n“세 번만 더 두드려 줘. 그 소리를 따라갈게.”'
 ][z],['궁전으로','용광로로','심장부로'][z],'첫 화면'],
 win:['아침 종이 울리기 전에','딸의 대답','별의 심장이 멎자 사슬을 따라 불씨가 마을로 돌아갔다.\n연은 남은 쇠로 종을 빚었다. 딸은 작은 망치를 들었다.\n한 번, 두 번, 세 번. 골목마다 아침이 밝았다.\n최종 점수　'+score+'점','다시 도전','첫 화면']
 };
 const [k,h,p,a,d]=panels[mode];$('#kicker').textContent=k;$('h1').textContent=h;$('p').textContent=p;go.textContent=a;alt.textContent=d;$('#best').textContent='최고 점수　'+best.toLocaleString()+' 점';
}
function start(){
 if(mode==='play')return;
 snd?.start();
 if(mode!=='pause'){
 b=mode==='clear'?new Battle(b.zone+1,b):new Battle();t=0;fx=[];shake=0;freeze=0;note=story[b.zone][0];ttl=3.2;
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
 if(!guide.hidden&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyX','KeyZ','KeyC','Space'].includes(k)&&!e.target.closest('#go,#alt,header')){
 e.preventDefault();if(!e.repeat)choose(({ArrowLeft:0,ArrowRight:0,ArrowDown:1,ArrowUp:2,KeyX:2,Space:2,KeyZ:4,KeyC:6})[k]);return}
 if(k==='Escape'||k==='KeyP'){if(!e.repeat){if(mode==='help')screen('home');else pause.click()}return}
 if(e.target.closest('button,a')&&['Space','Enter'].includes(k))return;
 if(!['Enter','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyA','KeyD','KeyS','KeyW','Space','KeyX','KeyC','KeyZ'].includes(k))return;
 e.preventDefault();if(mode!=='play'){if(!e.repeat&&k==='Enter')start();return}
 if(!e.repeat){if(!pointers.size&&e.code!=='Enter'&&!matchMedia('(pointer:coarse)').matches)inputMode(false);keys.add(k);edge.add(k)}
});
addEventListener('keyup',e=>keys.delete(e.code));
const held=(...ks)=>ks.some(k=>keys.has(k)||touchKeys.has(k)||edge.has(k));
function step(){
 if(freeze>0){freeze--;return}
 b.tick(1/60,{x:+held('ArrowRight','KeyD')-held('ArrowLeft','KeyA'),down:held('ArrowDown','KeyS'),jump:held('Space','KeyX','ArrowUp','KeyW'),magic:held('KeyC'),attack:held('KeyZ')});edge.clear();
 t+=1/60;ttl-=1/60;shake*=.82;
 for(const {type,x,y,value} of b.events){
 snd?.event(type==='clear'&&b.zone===3?'win':type,value,x-b.cam);
 if(type==='block')fx.push({x,y:y-65,dx:0,dy:-1,life:1,d:.03,color:'#a7edff',text:'방어'});
 const hurt=type==='hurt',kill=type==='kill',magic=type==='magic',pickup=type==='pickup';
 if(type==='hit'||hurt||kill||magic||pickup||type==='jump'){
 const color=hurt?'#ff6851':magic?'#ff9e34':pickup?'#94ffc3':type==='jump'?'#b3d2ab':'#ffd477';
 const strong=type==='hit'&&b.p.heavy&&b.p.swing>=0&&!b.events.some(e=>e.type==='magic');
 const dir=x>=b.p.x?1:-1;
 if(type==='hit'){
  freeze=Math.max(freeze,strong?5:2);shake=strong?8:2;
  fx.push({x,y,life:1,d:strong?.18:.3,dx:0,dy:0,flash:true,dir,strong})
 }
 if(hurt)freeze=Math.max(freeze,3);
 const n=magic?70:kill?26:strong?23:9;
 for(let i=0;i<n;i++){
 let r=Math.random()*pi*2,s=magic?7+Math.random()*9:Math.random()*8;
 if(type==='hit'){r=dir>0?(Math.random()-.5)*2.2:pi+(Math.random()-.5)*2.2;s*=strong?2.5:1.35}
 fx.push({x,y,dx:s*Math.cos(r),dy:s*Math.sin(r)-2,life:1,d:magic?.029:.032+Math.random()*.037,color})
 }
 if(hurt||strong||pickup)fx.push({x,y:y-54,dx:0,dy:-1.5,life:1,d:.017,color,text:pickup?({power:'도끼 강화',potion:'체력 회복',mana:'마법 충전'})[value]:(hurt?'−':'')+value});
 if(magic)fx.push({x,y,life:1,d:.024,ring:true,dx:0,dy:0});
 if(hurt||magic||kill)shake=Math.max(shake,magic?9:hurt?7:4)
 }
 if(type==='checkpoint'){
 const j=b.route.saves.indexOf(value);
 ttl=2.8;note=j===1||j===b.route.saves.length-2?story[b.zone][j===1?1:2]:'봉화에 불을 붙였다　·　체력 회복';save();continue
 }
 if(type==='boss'||type==='respawn'){
 ttl=type==='boss'?1.8:1.2;note=type==='boss'?lords[b.zone]:type==='respawn'?'다시 일어서다':'';save()
 }
 }
 for(const f of fx){f.life-=f.d;f.x+=f.dx;f.y+=f.dy;if(!f.text&&!f.ring&&!f.flash)f.dy+=.17}
 fx=fx.filter(f=>f.life>0);
 if(b.over){screen(b.over)}
}
function text(s,x,y,size,color='#fff4d3',align='left'){
 c.save();c.font='bold '+size+'px "Malgun Gothic",sans-serif';c.textAlign=align;c.fillStyle=color;c.shadowColor='#030711';c.shadowBlur=5;c.shadowOffsetY=2;c.fillText(s,x,y);c.restore()
}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function bar(x,y,w,h,r,col,n){
 const line=c.createLinearGradient(0,y-2,0,y+h+2);line.addColorStop(0,'#e0b87a');line.addColorStop(.48,'#745433');line.addColorStop(1,'#bda16e');
 rect(x-2,y-2,w+4,h+4,line);rect(x,y,w,h,'#100f15');rect(x,y,w*r,h,col);
 const sheen=c.createLinearGradient(0,y,0,y+h);sheen.addColorStop(0,'#ffefbb80');sheen.addColorStop(.46,'#ffd58418');sheen.addColorStop(.5,'#270c0420');sheen.addColorStop(1,'#18020589');
 rect(x,y,w*r,h,sheen);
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
 path('#bf2837',-5,-12,5,-12,5,-7,12,2,8,12,-8,12,-12,2,-5,-7);c.stroke();rect(-6,-15,12,5,'#e2ae63');rect(-7,0,4,7,'#ffab8e');rect(-4,-18,8,4,'#9b5934');rect(-1,-3,3,11,'#fff3cc');rect(-5,1,11,3,'#fff3cc');orb(-4,-5,5,'#ffb9a0')
 }else if(k==='power'){
 path('#ff7611',-5,13,-13,5,-11,-10,-7,-2,1,-22,6,-4,12,-9,12,5,4,13);c.stroke();path('#fff5ac',-5,12,0,-6,6,12)
 }else{path('#359ce0',-12,0,0,-18,12,0,0,18);c.stroke();path('#b6fcff',-9,0,0,-16,3,0,0,10)}
 c.restore()
}
function panel(x,y,w,h){
 const g=c.createLinearGradient(x,y,x+w,y);
 g.addColorStop(0,'#080f15e3');g.addColorStop(.8,'#101a20c4');g.addColorStop(1,'#0c171d69');
 path(g,x+9,y,x+w,y,x+w-9,y+h,x,y+h);rect(x+9,y,w-10,1,'#e8b865a1');rect(x,y+h,w-9,1,'#b88c5270')
}
function caption(s,y,col='#ffe2a0',size=24){
 size=innerWidth<710?Math.min(33,1100/Math.max(1,s.length)):size;c.font='bold '+size+'px "Malgun Gothic",sans-serif';const w=c.measureText(s).width+74;
 panel(640-w/2,y-size-9,w,size+24);
 text(s,640,y,size,col,'center')
}
function hud(){
 const p=b.p,bo=b.boss,hot=p.charge>=.93,compact=innerWidth<710;
 let g=c.createLinearGradient(0,0,0,120);g.addColorStop(0,'#020711fa');g.addColorStop(1,'#03091400');rect(0,0,1280,120,g);
 panel(20,17,412,84);
 text('체력',38,50,compact?29:21);bar(108,32,218,18,p.hp/p.max,'#cc3827',10);text('× '+b.lives,350,51,compact?29:24);
 text(hot?'강타':'충전',38,85,compact?29:21,hot?'#ffcd6a':'#babbba');bar(108,69,180,11,Math.min(1,p.charge/.93),hot?'#ffd458':'#d88833',1);
 if(hot)orb(288,74,14,'#ffb846');
 for(let i=0;i<3;i++){const x=326+i*31;path(i<b.mana?'#86e7ff':'#203952',x,60,x+9,73,x,86,x-9,73);c.strokeStyle='#a2ddf9';c.stroke();if(i<b.mana){path('#e7fcff',x,61,x-8,73,x,76);path('#2399be',x,76,x+8,73,x,85);orb(x,71,13,'#a6faff')}}
 if(b.spellDelay>0&&b.mana>0)bar(312,91,86,3,1-b.spellDelay/2.4,'#80e6ff',1);
 if(p.buff)text('불꽃 도끼  '+Math.ceil(p.buff)+'초',35,132,21,'#ffda71');
 if(bo){
 text(lords[b.zone],640,43,compact?32:27,'#ffe7be','center');bar(463,59,354,14,bo.hp/bo.max,'#c93329',3);
 if(bo.warning){caption(bo.warning,124,'#ffd3a0',25);rect(513,135,254*bo.telegraph,4,'#ff714c')}
 else if(bo.weak>0){caption(hot?'약점 노출　지금 강타!':'약점 노출',124,'#aaffdd',24);rect(513,134,254*bo.weak/bo.weakMax,4,'#8df1cc')}
 else if(b.zone===3&&b.time<1.38)caption(story[3][0],139);
 }else{
 text((b.zone+1)+'장　'+names[b.zone],640,44,compact?32:27,'#efdfbf','center');
 bar(512,63,256,4,Math.min(1,p.x/Math.max(1,b.arena)),'#ead8bb',1);
 for(const q of b.route.saves){let x=512+256*q/b.arena;path(q<=b.checkpoint?'#ffcf79':'#786044',x,59,x+5,65,x,71,x-5,65)}
 }
 text(b.score.toLocaleString()+' 점',1246,52,compact?37:32,'#ffdc8e','right');
 if(b.combo>1)text(b.combo+' 연속 타격',1246,87,21,'#fff2cc','right');
 if(ttl>0&&!bo&&!b.gate){c.save();c.globalAlpha=Math.min(1,ttl*3);caption(note,touch?143:166,'#ffe2b4',24);c.restore()}
 padState(hot);
 if(mode!=='play'||p.dead){hint();return}
 if(b.zone===0&&p.x<1200&&b.enemies.some(a=>a.guard&&!a.dead&&Math.abs(p.x-a.x)<320))hint(hot?'axe':'wait',hot?'강타로 방패 뚫기':'도끼가 빛날 때 베세요');
 else if(b.gate&&!p.air){
  const xx=Math.max(120,Math.min(1160,b.gate.x-b.cam)),yy=b.gate.y-39+Math.sin(t*4)*3;
  orb(xx,yy,19,'#986326');
  path('#ffe79f',xx-12,yy+6,xx,yy-6,xx+12,yy+6,xx,yy+1);
  if(b.zone===0&&b.gate===b.walls[0])hint('jump','길게 눌러 뛰어넘기');else hint()
 }else if(b.zone===0&&p.x<290&&b.time<5)hint('move','좌우 이동');
 else if(b.zone===0&&p.x<1150&&!b.score&&b.enemies.some(a=>!a.dead&&(a.x-p.x)*p.dir>0&&(a.x-p.x)*p.dir<285))hint(hot?'axe':'wait',hot?'강타':'도끼가 빛날 때 베세요');
 else hint()
}
function beacon(x,y,on){
 c.save();c.translate(x,y);path('#44372f',-13,0,-8,-7,-5,-52,6,-52,9,-7,14,0);rect(-12,-7,24,3,'#917557');rect(-8,-45,16,3,'#b48248');
 path('#c79965',-18,-62,-10,-54,11,-54,18,-62,11,-47,-11,-47);
 for(const d of [-1,1]){
  path('#ac7341',d*8,-8,d*6,-43,d*3,-46,d*5,-10);path('#fdd793',d*12,-52,d*18,-62,d*11,-56,d*5,-55);
  rect(d*10-1,-5,2,2,'#ffdf96')
 }
 path(on?'#ffe07b':'#806354',0,-40,4,-30,0,-19,-4,-30);rect(-13,-50,26,1,'#ffe5a2');
 if(on){
  for(let j=0;j<9;j++){const s=(j*.618+t*1.28)%1;rect(11*Math.sin(s*6+j),-66-52*s,1.85*(1-s),3,'#ffdb73')}
  orb(0,-71,60,'#f26d1a');for(let j=0;j<6;j++){const dx=7*Math.sin(j*15+t*7),u=(j/6+t*1.25)%1;path(j%2?'#ffe597':'#ff9926',-10+u*10,-55,10-u*10,-55,dx,-60-u*37)}
 }c.restore()
}
// The seal is drawn behind the caster to keep the pose and attack tells visible.
function seal(ctx,x,y,life,time){
 const q=Math.min(1,life/.87),r=126-42*q*q;
 ctx.save();ctx.translate(x,y-81);ctx.globalCompositeOperation='lighter';
 ctx.globalAlpha*=Math.min(1,q*2.3,(1-q)*11);
 ctx.rotate(time*.63);
 for(const radius of [r,r-4,r-21,r*.57]){
  ctx.beginPath();ctx.arc(0,0,radius,0,pi*2);ctx.lineWidth=radius===r?2:1;
  ctx.strokeStyle=radius===r?'#ffb04adb':'#ff561e9d';ctx.stroke()
 }
 for(let i=0;i<24;i++){
  ctx.rotate(pi/12);
  ctx.beginPath();ctx.moveTo(-4,-r+11);ctx.lineTo(0,-r+(i%3?6:-11));
  ctx.lineTo(4,-r+11);ctx.lineTo(0,-r+19);ctx.closePath();
  ctx.strokeStyle='#ffb358';ctx.lineWidth=1.25;ctx.stroke();
  if(i%3===0){
   ctx.fillStyle='#ff783ea0';ctx.fill();
   ctx.beginPath();ctx.moveTo(0,20-r);ctx.lineTo((r-20)*.707,(r-20)*.707);
   ctx.strokeStyle='#fc762b73';ctx.stroke()
  }
 }
 ctx.restore()
}
function projectile(q){
 const frost=q.kind==='mist',r=q.r,col=frost?'#64ebff':'#ff631c';
 c.save();c.translate(q.x,q.y);c.rotate(Math.atan2(q.vy,q.vx));
 orb(0,0,r*2.8,col);
 for(let i=0;i<6;i++){
  const side=i%2?1:-1,y=r*side*(.32+i*.107),tail=-r*(2.3+.23*i+.38*Math.sin(14*t+i));
  c.beginPath();c.moveTo(r*.62,0);c.quadraticCurveTo(-r*.1,y*1.72,tail,y*Math.sin(9*t+i));
  c.quadraticCurveTo(-r,y*.48,0,0);
  c.fillStyle=i%3?(frost?'#62e7ff9a':'#ff591dad'):'#fffdc0c7';c.fill()
 }
 if(frost){
  path('#efffff',-r*1.5,0,0,-r,r,0,0,r);path('#60a4e8',-r*1.5,0,r,0,0,r);
  path('#d0feff',-r*.7,0,0,-r*.6,r,0,0,r*.4)
 }else{
  orb(0,0,r*1.45,'#fff189');orb(0,0,r*.85,'#fffdd5');
  for(let j=0;j<7;j++){const f=(t*3+j*.23)%1;rect(-f*4*r,Math.sin(j*81)*r*1.34,5-4*f,1.6,'#ffea9e')}
 }
 c.restore()
}

function flash(f){
 c.save();c.translate(f.x,f.y);c.scale(f.dir,1);c.globalCompositeOperation='lighter';
 const r=f.strong?112:57;orb(0,0,r*.68,f.strong?'#ffa436':'#f6b452');
 c.rotate(f.strong?.64:-.45);path('#ffda76',-r*.53,0,0,-4,r,0,0,4);path('#fffad2',-3,0,0,-r*.48,4,0,0,r*.39);
 c.restore()
}
function orbit(r,color,w,start=0,arc=2*pi){
 c.beginPath();c.arc(0,0,r,start,start+arc);c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function chamber(){
 if(heartArt.naturalWidth)c.drawImage(heartArt,0,0,1280,720);
 else drawRealm(c,1,0,t,1);
 c.save();c.translate(641,233);c.rotate(t*.095);
 for(let i=0;i<96;i++){
  c.rotate(pi/48);
  rect(-.8,183,1.6,i%4?4:11,i%4?'#ffdd9e60':'#ffdd9ebe');
  if(i%12===0)path('#ffe5ab',0,174,3,181,0,188,-3,181)
 }
 c.restore();
 for(let i=0;i<58;i++){
  const x=(i*791+t*(5+i%17))%1280,y=594-(i*i*71+t*(12+i%21))%400;
  const a=.48+.38*Math.sin(t*2+i);c.globalAlpha=a;
  orb(x,y,7,'#51d5ff');rect(x,y,1.8,1.8,'#eeffff')
 }
 c.globalAlpha=1
}
function heart(a){
 const weak=a.weak>0,hot=a.telegraph,gem=weak?'#62ffbd':a.hurt?'#fffad5':hot?'#ff6131':'#69dcff';
 const open=weak?1:hot*.56,spin=t*.52+Math.sin(t*1.8)*.22;
 c.save();c.translate(a.x,a.y-123+Math.sin(t*3)*7);c.globalAlpha*=1-a.dead;
 c.rotate(a.dead*5);c.scale(1-a.dead*.8,1-a.dead*.8);
 orb(0,0,152,gem);
 c.save();c.rotate(-spin);
 for(let i=0;i<3;i++){
  c.rotate(pi*2/3);
  orbit(96,'#131524',9,.08,1.89);orbit(96,'#cc9252',5,.08,1.89);
  orbit(98,'#ffe5a5',1,.08,1.89);
  path('#ffdc8c',96,-11,104,1,96,13,88,1);orb(96,1,10,gem)
 }
 c.restore();
 c.beginPath();c.arc(0,0,71,0,2*pi);c.fillStyle='#091524';c.fill();
 orbit(65,'#a96836',6);orbit(68,'#fff0af',1.5);orbit(55,gem,1);
 c.save();c.rotate(spin);
 const brass=c.createLinearGradient(-22,-65,19,-65),steel=c.createLinearGradient(-14,-60,13,-60);
 ['#542d1c','#ce843f','#fff6b8','#a35e2b','#582816','#dda267','#5d301a'].forEach((col,i)=>brass.addColorStop(i/6,col));
 ['#0b1122','#405974','#7fa5b8','#193956','#0a1020'].forEach((col,i)=>steel.addColorStop(i/4,col));
 for(let i=0;i<12;i++){
  c.rotate(pi/6);c.save();c.translate(0,-open*18);
  const tip=(i%3===0?117:91)-open*13;
  path('#100f1a',-25,-59,-16,-84,2,-tip-3,22,-72,12,-42,-9,-34);
  path(brass,-23,-59,-15,-81,2,-tip,19,-70,11,-44,-8,-37);
  path('#f2cc80',-23,-59,-15,-81,2,-tip,-6,-72,-8,-37);
  path('#fff4cb',-23,-59,-15,-81,2,-tip,-12,-79);
  path(steel,-17,-61,-4,-78,13,-69,8,-49,-8,-41);
  path('#36617b',-17,-61,-4,-78,-7,-56,-8,-41);
  path(gem,-9,-60,-3,-70,1,-61,-5,-50);
  path('#ffdc8a',-11,-79,-5,-83,1,-tip+3,-3,-82);
  path('#db9844',-9,-60,-3,-70,-5,-60,-5,-50);
  for(let y of [-67,-61,-55]){
   rect(5,y,3,3,'#3c2012');rect(5,y,2.4,2,'#ffc472');rect(5,y,1,1,'#ffecb9')
  }
  path('#ffdfa0',-9,-44,8,-51,-9,-42);
  c.restore()
 }
 c.restore();
 const r=29+open*15+Math.sin(t*7)*2;
 orbit(r+4,'#201925',7);orbit(r+4,'#fbd98b',2);
 orb(0,0,2*r,gem);
 c.save();c.rotate(-spin*1.4);
 for(let i=0;i<8;i++){
  c.rotate(pi/4);
  path(i%2?gem:'#fff9cc',0,0,r,0,.707*r,.707*r);
  path(i%2?'#13456899':'#ffffff75',r*.6,0,r,0,.707*r,.707*r,r*.42,r*.42)
 }
 c.restore();
 path('#100e22',0,-r*.76,r*.29,0,0,r*.76,-r*.29,0);
 orb(0,0,r*.49,gem);rect(-1,-r*.32,2,r*.64,'#fff');
 if(a.mode===0&&a.swing>.32&&a.swing<.62){
  c.scale(a.dir,1);orbit(191,'#ff8f4877',23,-1.3,(a.swing-.32)*9);
  orbit(198,'#fff2c6',3,-1.3,(a.swing-.32)*9)
 }
 c.restore()
}
function paint(){
 if(mode==='home'||mode==='help'){
 if(keyArt.naturalWidth)c.drawImage(keyArt,0,0,1280,720);else drawRealm(c,0,900,t,0);
 for(let j=1;j<=54;j++){const y=706-(j*91+t*(20+j%19))%600,x=600+(j*137)%665+Math.sin(t+j)*17;orb(x,y,j%6+3,'#ff8427');rect(x,y,2,3,'#ffc569')}
 return
 }
 if(mode==='win'){
 drawRealm(c,0,0,t,0);
 const g=c.createLinearGradient(0,0,0,720);g.addColorStop(0,'#eeab6660');g.addColorStop(1,'#ffc65410');rect(0,0,1280,720,g);
 orb(961,240,390,'#ffba5c');drawLedge(c,0,0,630,1280,false,t);
 for(let j=0;j<9;j++)beacon(100+j*135,630,true);return
 }
 const z=b.zone,cam=Math.round(b.cam),p=b.p;
 c.save();if(shake>.4){c.translate(640,360);c.scale(1+shake*.002,1+shake*.002);c.translate(-640+Math.sin(116*t)*shake,-360+Math.cos(67*t)*shake*.48)}
 if(z===3)chamber();else drawRealm(c,z,cam,t,cam/b.arena);
 for(const l of b.ledges)drawLedge(c,z===3?1:z,l.x-cam,l.y,l.w,l.floating,t);
 c.translate(-cam,0);
 for(const x of b.route.saves)if(x>cam-70&&x<cam+1350)beacon(x,b.ground(x),x<=b.checkpoint);
 const boss=b.boss;
 if(boss?.warning&&boss.mode===4){
  for(let j=-boss.phase;j<=boss.phase;j++){
   const x=boss.aim+j*118;orb(x,585,46,'#ff4325');rect(x-28,592,56,4,'#ffb65e');rect(x-1,340,2,250,'#ff774c8c')
   if(z===3){rect(x+58,290,2,300,'#9cdcffb0');rect(x+36,592,46,4,'#9cdcff')}
  }
 }
 if(boss?.weak>0)orb(boss.x,boss.y-115,125,'#2bddb2');
 for(const d of b.drops)if(d.x>cam-55&&d.x<cam+1335)drop(d.kind,d.x,d.y);
 for(const a of [...b.enemies,p]){
 if(a.x<cam-230||a.x>cam+1510)continue;
 c.save();
 if(!a.air&&a.kind!=='bat'){
  c.save();c.translate(a.x,a.y+1);c.scale(a.boss?2:1,.19);
  const shadow=c.createRadialGradient(0,0,4,0,0,52);
  shadow.addColorStop(0,'#030511f2');shadow.addColorStop(.53,'#030512b0');shadow.addColorStop(1,'#02041700');
  rect(-52,-52,104,104,shadow);c.restore()
 }
 if(a===p&&a.inv>0&&!a.cast)c.globalAlpha=.75+.25*Math.cos(t*33);
 if(a===p&&a.cast>0)seal(c,p.x,p.y,p.cast,t);
 if(a===p&&a.buff)orb(p.x,p.y-77,102,'#ff6717');
 if(a!==p&&!a.dead){
 if(!a.boss&&a.hp<a.max)bar(a.x-35,a.y-a.h-35,70,5,a.hp/a.max,'#f8715f',1);
 if(!a.boss&&a.swing>0&&a.swing<.48){orb(a.x+a.dir*43,a.y-a.h*.7,50,'#f83b12');text('!',a.x,a.y-a.h-48,30,'#ffe285','center')}
 }
 if(a.kind==='heart')heart(a);else drawFighter(c,a,t);c.restore()
 }
 for(const q of b.shots){
 if(q.kind!=='root'){projectile(q);continue}
 const col='#b2e760',r=q.r;
 for(let j=5;j>=0;j--)orb(q.x-q.vx*j*.016,q.y-q.vy*j*.016,r*(2.2-.28*j),col);
 for(let j=-1;j<=1;j++){const x=q.x+j*14;path('#f9ee99',x-6,q.y+15,x+Math.sin(t*33+j)*10,q.y-r+j*4,x+6,q.y+15)}
 }
 for(const f of fx){
 c.save();c.globalAlpha=f.life;
 if(f.flash)flash(f);else if(f.text)text(f.text,f.x,f.y,26,f.color,'center');
 else if(f.ring){
 c.globalCompositeOperation='lighter';const r=(1-f.life)*850;const g=c.createRadialGradient(f.x,f.y,0,f.x,f.y,r+1);
 g.addColorStop(0,'#ef3f1000');g.addColorStop(.77,'#ff410c06');g.addColorStop(.95,'#ff4d1552');g.addColorStop(1,'#ff962408');
 rect(f.x-r,f.y-r,r*2,r*2,g);
 for(let j=0;j<60;j++){
  const a=j*pi/30+t*(j%2?1:-1)*.36,v=r*(.86+.14*Math.cos(j*49+t*13));
  c.strokeStyle=j%3?'#ff811e':'#fff4b1';c.lineWidth=1+(j%6)*f.life;
  c.beginPath();c.arc(f.x,f.y,v,a,a+.05+j%4*.024);c.stroke()
 }
 }
 else{c.strokeStyle=f.color;c.lineWidth=3*f.life;c.beginPath();c.moveTo(f.x,f.y);c.lineTo(f.x-f.dx*1.7,f.y-f.dy*1.7);c.stroke()}
 c.restore()
 }
 c.restore();if(p.hurt>0)rect(0,0,1280,720,'#f630171e');hud()
}
function loop(now){
 const dt=Math.min(.08,(now-prev)/1000);prev=now;
 if(mode==='play'){
 acc+=dt;while(acc>=1/60&&mode==='play'){step();acc-=1/60}
 }else if(mode==='home'||mode==='help'||mode==='win')t+=dt;
 paint();if(!guide.hidden)preview(now);requestAnimationFrame(loop)
}
density();screen('home');requestAnimationFrame(loop);
})();
