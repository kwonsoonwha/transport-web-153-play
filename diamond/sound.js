'use strict';
const audioRack=(()=>{
 let ac,bus={},mixing,noise,timer,end,master,step;
 function start(){
  if(ac){if(ac.state==='suspended')ac.resume();return}
  ac=new AudioContext();master=ac.createGain();
  const limiter=ac.createDynamicsCompressor();master.connect(limiter);limiter.connect(ac.destination);
  for(const k of ['bgm','shot','boom','ui']){bus[k]=ac.createGain();bus[k].connect(master)}
  noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=noise.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  mix(mixing||prefs);
 }
 function mix(m){mixing=m;if(!ac)return;master.gain.setTargetAtTime(m.mute?0:m.master/100,ac.currentTime,.01);for(let k in bus)bus[k].gain.setTargetAtTime(m[k]/100,ac.currentTime,.02)}
 function note(k,h,to,len,amp,delay=0,shape='sine',pan=0,attack=.003){
  const t=ac.currentTime+delay,g=ac.createGain(),sp=ac.createStereoPanner(),n=shape==='noise';
  const s=n?ac.createBufferSource():ac.createOscillator();let f;
  if(n){s.buffer=noise;f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=.72;s.connect(f);f.connect(g)}
  else{s.type=shape;f=s;s.connect(g)}
  f.frequency.setValueAtTime(h,t);f.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(amp,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  sp.pan.value=pan*mixing.stereo/100;g.connect(sp);sp.connect(bus[k]);s.start(t,n?Math.random()*.2:0);s.stop(t+len+.01)
 }
 function fx(k,q=.7){
  if(!ac)return;const jitter=.95+Math.random()*.1;
  if(k==='crack'){
   note('shot',4300,950,.14,.97);note('shot',290*jitter,103,.23,1);
   note('shot',3800,610,.17,1.3,0,'noise');note('shot',934*jitter,688,.18,.39,0,'triangle');
   for(let i of [-1,1])note('shot',1900,420,.38,.25*q,.115+i*.022,'noise',i);
   if(q>.76)fx('cheer');
  }else if(k==='pitch'||k==='swish')note('shot',k==='pitch'?480:980,4400,.23,.38,0,'noise',-.34,.078);
  else if(['mitt','bounce','wall'].includes(k)){
   let a=k==='bounce'?.32:1;note('boom',226*jitter,60,.21,.79*a);note('boom',1900,210,.19,a,0,'noise',.37);
  }else if(k==='cheer'){
   for(let j of [-1,1]){note('boom',480,950,2.46,.45,.05,'noise',j,.37);note('boom',1470,2100,1.72,.16,.12,'noise',j,.33)}
   for(let i=0;i<4;i++)note('ui',[392,523,659,784][i],780,.48,.1,.12*i,'triangle')
  }else if(k==='out'){note('ui',370,363,.2,.22,0,'triangle');note('ui',261,190,.44,.21,.15,'triangle')}
  else note('ui',580,910,.19,.17)
 }
 function stop(){clearInterval(timer);clearTimeout(end)}
 function music(theme){
  start();stop();step=0;
  function beat(){
   let i=step++%32,root=(theme?[110,130.8,146.8,98]:[130.8,98,110,87.3])[i>>3],r=[1,1.5,2,2.5,3,2,1.5,1.125][(i+2*(i>>3))%8];
   if(!(i%2)){note('bgm',root,root,.33,.135,0,'triangle');note('bgm',2*r*root,2*r*root,.26,.066,0,'triangle',i%4?-.5:.5)}
   if(i%4===0)note('bgm',130,40,.19,.15);if(i%4===2)note('bgm',2600,590,.18,.1,0,'noise');
   note('bgm',7900,5600,.07,.051,0,'noise',.56)
  }
  beat();timer=setInterval(beat,theme?132:149)
 }
 function preview(k,i){start();stop();if(k==='bgm'){music(i);end=setTimeout(stop,8000)}else fx(k==='shot'?'crack':k==='boom'?'mitt':'select')}
 return {mix,fx,stop,music,preview,start}
})();

