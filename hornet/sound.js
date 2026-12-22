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
 sample('v0',.16,(t,n,l)=>((l*2.6+n*.52)*exp(-45*t)+sin(780*t+14*(1-exp(-185*t)))*1.21*exp(-29*t)+sin(8630*t)*exp(-163*t)*.65));
 sample('v1',.31,(t,n,l)=>(l*3.8+n*.5)*exp(-18*t)+sin(460*t+15*(1-exp(-180*t)))*1.4*exp(-17*t));
 sample('v2',.34,t=>sin(1700*t+32*(1-exp(-93*t))+1.6*sin(5000*t)*exp(-22*t))*exp(-14*t));
 sample('v3',.42,(t,n,l)=>l*3*exp(-10*t)+sin(620*t+1790*t*t)*exp(-15*t));
 sample('blast',1.28,(t,n,l)=>((l*3+n*.46)*exp(-5.7*t)+sin(239*t+24*(1-exp(-54*t)))*exp(-6.6*t)+l*2*sin(59*t)*exp(-4.9*t)));
 sample('crack',.5,(t,n,l)=>n*exp(-18*t)+sin(4200*t+4*sin(9200*t))*exp(-10*t));
 sample('ping',.15,t=>sin(600*t+23*(1-exp(-110*t)))*exp(-24*t));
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
 playing=false;clearInterval(timer);clearTimeout(previewTimer);
 for(const s of voices){try{s.stop()}catch{}}voices.clear()
}
function music(i,reset=true){
 start();if(!ac)return;stop();if(reset||track!==i)step=0;
 track=i;playing=true;next=ac.currentTime+.025;schedule();timer=setInterval(schedule,40)
}
function event(k,v=0,x=0){
 const pan=x*.82,n=(s,delay=0)=>play('glass','ui',.33,hz(s)/220,pan,delay,.55);
 if(k==='shot')play('v'+v,'shot',.35,.96+noise()*.05,pan);
 if(k==='zap')play('ping','shot',.18,.9,pan);
 if(k==='boom'){play('blast','boom',v>1?.83:.56,1.18/max(.7,v)+noise()*.07,pan);if(v>1)play('blast','boom',.46,1.2,-pan,.12)}
 if(k==='break')play('crack','boom',.62,1,pan);
 if(k==='swap'||k==='up'){n(69);n(76,.064);if(k==='up')n(83,.15)}
 if(k==='start'||k==='clear'||k==='dead'||k==='win'){
  const notes={start:[52,59,64,71],clear:[57,61,64,69,76],dead:[60,56,53,48,41],win:[52,56,59,64,68,71,76,83]};
  notes[k].forEach((pitch,j)=>n(pitch,j*.105))
 }
}
function preview(k,i=0){
 start();stop();mix(window.edits||window.prefs);
 if(k==='bgm'){music(i);previewTimer=setTimeout(stop,8000)}
 else if(k==='shot')for(let j=0;j<4;j++)play('v'+j,'shot',.4,1,(j-1.5)*.44,j*.32);
 else event(k==='ui'?'up':'boom',1.5)
}
window.audioRack={start,stop,music,mix,event,preview}
})();
