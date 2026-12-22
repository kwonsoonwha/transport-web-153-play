'use strict';
(()=>{
// Stereo sample bank, synthesized at startup. Notes are scheduled on the audio clock.
const {sin,cos,exp,PI,min,max,pow}=Math,TAU=2*PI,hz=n=>440*pow(2,(n-69)/12);
let ac,main,channels={},room,bank={},timer,playing=false,next=0,step=0,track=-1,cfg,voices=new Set(),previewTimer;
let seed=57319;
const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2147483648-1;
function sample(k,d,fn){
 const rate=32000,b=ac.createBuffer(1,Math.ceil(rate*d),rate),a=b.getChannelData(0);let low=0;
 for(let i=0;i<a.length;i++){
  const t=i/rate,n=noise();low+=.21*(n-low);
  a[i]=Math.tanh(fn(t,n,low))*min(1,t*1300,(d-t)*130)
 }
 bank[k]=b
}
function instruments(){
 sample('kick',.48,(t,n)=>sin(TAU*(49*t+1.36*(1-exp(-123*t))))*1.8*exp(-9*t)+n*.5*exp(-230*t));
 sample('snare',.32,(t,n,l)=>(l*3+n*.42)*exp(-16*t)+sin(TAU*(183*t+.4*(1-exp(-63*t))))*exp(-24*t));
 sample('hat',.21,(t,n,l)=>(n-l+sin(36500*t)*.25)*exp(-43*t));
 sample('wash',1.1,(t,n,l)=>(n-l+sin(29300*t)*.15)*exp(-4*t));
 const a=TAU*220;
 sample('bass',1.2,t=>(sin(a*t+.7*sin(a*t*2)*exp(-14*t))+.38*sin(a*t*.5)+.21*sin(a*t*3))*exp(-2*t));
 sample('lead',1.6,t=>{const p=a*t+.26*sin(32*t);return (sin(p+1.27*exp(-9*t)*sin(p*2))+.37*sin(p*1.005)+.19*sin(p*3))*exp(-1.5*t)});
 sample('glass',2,t=>(sin(a*t+2.4*sin(a*3.01*t)*exp(-6*t))+.27*sin(a*2.01*t))*exp(-2.85*t));
 sample('pad',3,t=>(sin(a*t)+.53*sin(a*.995*t)+.36*sin(a*2.005*t)+.19*sin(a*3*t))*min(1,t*6)*exp(-.98*t));
 sample('guitar',1.1,t=>Math.tanh(3*(sin(a*t+.38*sin(a*t*2))+sin(a*1.498*t)*.55))*exp(-3*t));

 // Each take has its own transient, resonant body and noise recording.
 for(let j=0;j<5;j++){
  const u=1+j*.045;
  sample('slug'+j,.19,(t,n,l)=>{
   const crack=(n-l)*1.35*exp(-108*t),body=sin(TAU*(106*u*t+1.44*(1-exp(-122*t))))*1.7;
   return crack+(body+.33*sin(2870*t)+l*2.8)*exp(-31*t)+.38*sin(1760*u*t)*exp(-64*t)
  });
  sample('snap'+j,.12,(t,n,l)=>((n-l)*.9+sin(6900*t*u)*.22+sin(9730*t)*.12)*exp(-71*t)+sin(1960*u*t)*exp(-34*t)*.24);
  sample('hit'+j,.27,(t,n,l)=>(n-l)*exp(-107*t)+(.4*sin(6300*u*t)+.23*sin(9457*t*u)+.14*sin(12643*t))*exp(-24*t)+l*exp(-41*t));
  sample('blast'+j,1.04,(t,n,l)=>{
   const thud=sin(TAU*(41*u*t+2.9*(1-exp(-88*t))))*1.4;
   return (thud+3.8*l)*exp(-7*t)+n*.78*exp(-26*t)+l*1.6*(.8+.42*sin(52*u*t))*exp(-4.3*t)
  });
  sample('debris'+j,.73,(t,n,l)=>((n-l)*.48+sin(10200*t*u)*.22+sin(6900*t)*.21)*exp(-5*t)*pow(max(0,sin(t*97*u)+sin(t*167)),3)*.36);
 }
 sample('scatter',.46,(t,n,l)=>(l*4.8+n*.91)*exp(-14*t)+sin(553*t+19*(1-exp(-96*t)))*1.81*exp(-18*t));
 sample('slide',.31,(t,n,l)=>(n*.5+l+sin(2600*t+1300*t*t)*.27)*exp(-21*t)+.34*sin(1410*t)*exp(-58*t));
 sample('ion',.4,t=>{const a=TAU*(311*t+27*(1-exp(-23*t)));return sin(a+2.42*sin(2*a)*exp(-24*t))*exp(-12*t)+.43*cos(a*1.503)*exp(-7*t)});
 sample('jet',.58,(t,n,l)=>(3.4*l+.23*n+sin(432*t+1510*t*t)*.5)*exp(-7.2*t)*min(t*52,1));
 sample('launch',.28,t=>sin(528*t+11*(1-exp(-180*t)))*1.32*exp(-19*t));
 sample('shatter',.76,(t,n,l)=>n*exp(-22*t)+(.39*sin(5750*t+3*sin(10060*t))+.24*cos(9050*t)+.19*sin(6100*t))*exp(-9*t));
 sample('charge',.91,(t,n,l)=>((.36*sin(TAU*(90*t+290*t*t))+.31*sin(TAU*(240*t+590*t*t))+.49*l)*t)*(1+.2*sin(56*t)));
 sample('arc',.5,(t,n,l)=>(.85*sin(970*t+14*sin(270*t))+.5*n+2*l)*exp(-9*t));
 sample('pulse',.28,t=>sin(1620*t+18*(1-exp(-63*t)))*exp(-18*t));
 sample('shock',1.4,(t,n,l)=>(sin(211*t+10*(1-exp(-38*t)))+sin(358*t)*.41+2.2*l)*exp(-3.95*t));
 sample('chime',.62,t=>(sin(3000*t)+.48*sin(4510*t)+.3*sin(7200*t))*exp(-9*t));
}
function start(){
 try{
  if(!ac){
   ac=new AudioContext();main=ac.createGain();
   const comp=ac.createDynamicsCompressor();comp.threshold.value=-13;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.18;
   main.connect(comp);comp.connect(ac.destination);
   room=ac.createDelay();room.delayTime.value=.21;const echo=ac.createGain(),lp=ac.createBiquadFilter();
   lp.frequency.value=3500;echo.gain.value=.19;room.connect(lp);lp.connect(echo);echo.connect(main);echo.connect(room);
   for(const k of ['bgm','shot','boom','ui']){let b=channels[k]=ac.createGain();b.connect(main);if(k!=='shot')b.connect(room)}
   instruments();mix(window.prefs)
  }
  if(ac.state==='suspended')ac.resume()
 }catch{}
}
function mix(v){
 cfg=v;if(!ac||!main)return;
 const time=ac.currentTime;
 main.gain.setTargetAtTime(v.mute?0:v.master/100,time,.014);
 for(let k in channels)channels[k].gain.setTargetAtTime(v[k]/100,time,.012)
}
function play(k,ch,vol,rate=1,pan=0,delay=0,dur=0,when=0){
 if(!ac||!bank[k]||voices.size>115)return;
 const s=ac.createBufferSource(),v=ac.createGain(),p=ac.createStereoPanner(),at=(when||ac.currentTime)+delay;
 s.buffer=bank[k];s.playbackRate.value=rate;p.pan.value=max(-1,min(1,pan*(cfg?.stereo??90)/100));
 v.gain.setValueAtTime(vol,at);s.connect(v);v.connect(p);p.connect(channels[ch]);
 if(dur){v.gain.setValueAtTime(vol,at+dur*.76);v.gain.exponentialRampToValueAtTime(.0001,at+dur);s.stopAt=at+dur+.01}
 voices.add(s);s.onended=()=>voices.delete(s);s.start(at);if(dur)s.stop(s.stopAt)
}
const tunes=[
 [146,40,[0,-5,-3,-2],[7,12,14,15,14,10,7,5,3,7,10,12,7,5,3,2]],
 [125,38,[0,3,-2,-5],[12,7,3,5,10,14,17,14,12,10,5,7,3,2,0,7]],
 [157,42,[0,-2,-5,-3],[0,7,10,14,12,10,7,3,5,8,12,15,17,14,12,10]],
 [162,36,[0,0,3,-2],[0,3,5,7,0,10,7,5,3,7,8,7,5,3,2,3]],
 [132,43,[0,-5,3,-2],[15,14,12,7,10,7,5,3,7,10,12,14,17,15,10,12]],
 [143,39,[0,-2,-3,-7],[7,3,5,0,2,5,7,10,12,7,10,15,14,10,7,2]],
 [152,41,[0,3,-5,-2],[12,10,7,5,3,0,2,7,8,10,12,14,10,8,5,7]],
 [169,37,[0,-1,-5,-2],[0,1,7,8,7,1,3,5,7,12,13,12,10,8,7,3]],
 [174,35,[0,-1,3,-2],[0,3,7,12,10,7,6,3,0,7,8,13,12,7,3,1]],
 [164,41,[0,-5,-3,3],[12,10,7,3,7,8,10,12,14,12,7,5,3,7,10,5]]
];
function schedule(){
 if(!playing||!ac)return;
 if(next<ac.currentTime-.03)next=ac.currentTime+.015;
 const [bpm,root,chords,mel]=tunes[track],dt=15/bpm;
 while(next<ac.currentTime+.14){
  let j=step%16,bar=step>>4,h=bar%4,base=root+chords[h],hard=track>=8||track===3,part=bar>>2;
  const hit=(k,v,p=0)=>play(k,'bgm',v,1,p,0,0,next);
  const note=(k,n,v,len,p=0)=>play(k,'bgm',v,hz(n)/220,p,0,len*dt,next);
  if(!j&&h===0)hit('wash',.135,.42);
  if([0,6,8,11].includes(j)||hard&&j===14)hit('kick',.48);
  if(j===4||j===12||h===3&&j>13)hit('snare',.32,-.09);
  if(j%2===0||h===3)hit('hat',j%4?.125:.077,j%4?.37:-.43);
  if([0,3,6,8,10,12,14].includes(j))note('bass',base+(j===10?12:j===14?7:0),.33,j%4===0?2.7:1.8);
  if(!j||j===8&&hard)for(let k of [0,7,15])note(hard?'guitar':'pad',base+12+k,.097,hard?5:15,k===7?.44:-.45);
  if(j%2===0&&j!==6||j===7){
   const n=mel[(Math.floor(j/2)+(bar%2)*8+(part===2?4:0))%16];
   if(part!==1||j%4===0)note(track===4||track===1?'glass':'lead',root+12+n+(part===3&&j>8?12:0),.196,j===4?2.9:1.85,.09);
  }
  if(j%4===3||part===1&&j%2)note('glass',base+24+[0,7,12,3][(j>>2)%4],.092,2.4,j%8<4?-.64:.64);
  next+=dt;step=(step+1)%256
 }
}
function stop(){
 playing=false;last={};clearInterval(timer);clearTimeout(previewTimer);
 for(const s of voices){try{s.stop()}catch{}}voices.clear()
}
function music(i,reset=true){
 start();if(!ac)return;stop();if(reset||track!==i)step=0;
 track=i;playing=true;next=ac.currentTime+.025;schedule();timer=setInterval(schedule,40)
}
let take=0,last={};
function limit(k,dt){
 const now=ac.currentTime;if(now-(last[k]??-9)<dt)return false;
 last[k]=now;return true
}
function weapon(v,p,delay=0){
 const j=(take++*3)%5,rate=1+noise()*.055;
 const add=(k,a,f=1,d=0,x=p)=>play(k,'shot',a,f*rate,x,delay+d);
 if(v===0){
  add('slug'+j,.43);add('snap'+j,.24,1.15,.024,p+.14);
  if(j%2===0)add('hit'+j,.095,1.31,.061,p-.29)
 }else if(v===1){
  add('scatter',.55);add('snap'+j,.39,.9,.008,p-.48);add('snap'+(j+1)%5,.37,1.08,.014,p+.48);
  add('slide',.28,.76,.098)
 }else if(v===2){
  add('ion',.39);add('ion',.17,1.505,.029,p+.34);add('snap'+j,.14,1.45,0,p-.28)
 }else{
  add('launch',.51);add('jet',.52,1.03,.008,p-.29);add('jet',.31,1.17,.08,p+.38);add('slide',.16)
 }
}
function event(k,v=0,x=0){
 if(!ac)return;
 const pan=x*.82,j=(take+2)%5,n=(s,delay=0)=>play('glass','ui',.33,hz(s)/220,pan,delay,.55);
 const fx=(key,gain,rate=1,delay=0,pos=pan)=>play(key,'boom',gain,rate,pos,delay);
 const cue=(key,gain,rate=1,delay=0,pos=pan)=>play(key,'ui',gain,rate,pos,delay);
 if(k==='shot'){weapon(v,pan);return}
 if(k==='spark'&&limit(k,.073))play('hit'+j,'shot',.145,1+noise()*.19,pan);
 if(k==='zap'&&limit(k,.065))play('pulse','shot',.155,.69+noise()*.09,pan);
 if(k==='boom'&&limit(k,.036)){
  const rate=(v<1?1.75:v>1.2?.88:1.29)+noise()*.13;
  fx('blast'+j,.49,rate);fx('debris'+j,.3,rate,.04,pan+.27);
  if(v>1.2)fx('shock',.35,1.28,.052)
 }
 if(['bomb','wreck','collapse','nova'].includes(k)){
  const big=k==='nova'||k==='bomb';
  fx('shock',.77,big?.92:1.18);fx('blast'+j,.73,1.45,0,-.28);fx('blast'+(j+3)%5,.54,.94,.102,.42);
  fx('debris'+j,.51,1.03,.062,-.64);fx('debris'+(j+1)%5,.39,.81,.176,.71);
  if(big){fx('arc',.36,.58);fx('jet',.6,.61,.16,-.4)}
  if(k==='collapse')fx('charge',.57,.83,.19)
 }
 if(k==='break'){fx('shatter',.68);fx('shatter',.29,1.27,.048,pan-.4);fx('arc',.33,.78)}
 if(k==='lock'){
  cue('charge',.59,54/v);
  for(let m=0;m<3;m++)cue('pulse',.35,1.38+m*.18,m*v/216)
 }
 if(k==='dash'||k==='rear'){cue('pulse',.41,.9);cue('pulse',.32,1.17,.1)}
 if(k==='beam'){fx('arc',.73,.78);fx('ion',.25,.66,.044);fx('shock',.24,1.55)}
 if(k==='rage'){fx('charge',.44,1.31);fx('shock',.52);cue('pulse',.42,.8)}
 if(k==='open'){cue('chime',.41,1.45);cue('chime',.24,1.81,.09)}
 if(k==='swap'||k==='up'){
  cue('slide',.34,1.29);n(64+v);n(71+v,.056);if(k==='up'){n(76+v,.13);cue('chime',.16,1.32,.17)}
 }
 if(k==='start'||k==='clear'||k==='dead'||k==='win'){
  const notes={start:[52,59,64,71],clear:[57,61,64,69,76],dead:[60,56,53,48,41],win:[52,56,59,64,68,71,76,83]};
  notes[k].forEach((pitch,j)=>n(pitch,j*.105))
 }
}
function preview(k,i=0){
 start();stop();mix(window.edits||window.prefs);
 if(k==='bgm'){music(i);previewTimer=setTimeout(stop,8000)}
 else if(k==='shot')for(let j=0;j<4;j++)weapon(j,(j-1.5)*.31,j*.48);
 else event(k==='ui'?'up':'bomb',1.5)
}
window.audioRack={start,stop,music,mix,event,preview}
})();
