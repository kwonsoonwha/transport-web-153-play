// Tidebreak | self-contained aircraft audio. No samples, network or autoplay.
(() => {
'use strict';
const limit=(x,l,h)=>Math.min(h,Math.max(l,x)), sin=Math.sin, exp=Math.exp, tau=Math.PI*2;
const rate=24000;
// Bake short reusable clips once on the first user gesture. Split a deterministic
// broadband source into turbulence, exhaust rumble, air and metallic transients.
function buildBank(c){
 const bank=Object.create(null);
 let seed=0x26ef19;
 function make(name,length,fn,seam=0,reflections=false){
  const n=Math.round(rate*length),s=Math.round(seam*rate);
  const buf=bank[name]=c.createBuffer(1,n,rate),out=buf.getChannelData(0);
  let lo=0,mid=0,air=0,dc=0,env=0,peak=1e-5;
  for(let i=0;i<n+s;i++){
   seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
   const rand=seed/2147483648,t=i/rate;
   lo+=.027*(rand-lo);mid+=.146*(rand-mid);air+=.56*(rand-air);
   env+=.0017*(rand-env);
   let x=fn(t,lo*8,(mid-lo)*4,(air-mid)*2,(rand-air)*2,limit(1+env*9,.4,1.65));
   if(!s)x*=Math.min(1,i/18,(n-1-i)/600);
   // Reflected pressure, never a repeating feedback delay.
   if(reflections){
    if(i>1063)x+=out[i-1063]*.141;
    if(i>2727)x+=out[i-2727]*.083;
    if(i>4891)x+=out[i-4891]*.051;
   }
   dc+=.009*(x-dc);x-=dc;
   if(i<n)out[i]=x;
   else{const f=(i-n)/s;out[i-n]=out[i-n]*Math.sqrt(f)+x*Math.sqrt(1-f)}
  }
  for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(out[i]));
  // Gentle saturation keeps transients different without a clipped impulse.
  const trim=1.48/peak;
  for(let i=0;i<n;i++){const x=trim*out[i];out[i]=x/Math.sqrt(1+x*x)}
 }
 make('combustion',3.84,(t,l,m,h,w,a)=>{
  const p=tau*67*t+.16*sin(t*13)+.55*sin(t*4.1);
  return (l*.96+m*.41+h*.042)*a+(.26*sin(p)+.125*sin(p*2.018)+.048*sin(5*p))*(1+.3*sin(t*18))
 },.24);
 make('fan',3.19,(t,l,m,h,w,a)=>{
  const p=tau*427*t+sin(12.6*t)*.31+.47*sin(t*5.7);
  return (m*.72+h*.33+w*.055)*a+.188*sin(p)+.137*sin(2.015*p)+.071*sin(3.08*p)+.039*sin(4.02*p)
 },.19);
 make('air',2.91,(t,l,m,h,w,a)=>(.25*l+.79*m+.87*h+.17*w)*a,.28);
 make('reheat',3.58,(t,l,m,h,w,a)=>(l*1.4+.58*m+.21*h)*a*(1+.17*sin(121*t+.49*sin(73*t))),.16);
 // Two alternating gun reports. The first pulse is the chamber, followed by a
 // brief supersonic crack, breech movement and the low rumbling tail.
 for(let k=0;k<2;k++)make('gun'+k,.25,(t,l,m,h,w,a)=>{
  const e=t-.022;
  return (w*.55+h*.87+m)*exp(-t*173)+(l*.49+m*.53+h*.14)*exp(-t*28)*a+
   .78*sin(tau*((82+9*k)*t+2.22*(1-exp(-t*82))))*exp(-t*47)+
   (e>0?(h*.37+sin(4030*e)*.19)*exp(-e*210):0)
 },0,true);
 make('clasp',.137,(t,l,m,h,w)=>(w*.67+m+h)*exp(-t*168)+(.39*sin(t*2346)+.2*sin(t*4833))*exp(-t*76)+l*.47*exp(-t*42));
 make('rocket',1.53,(t,l,m,h,w,a)=>{
  const rise=1-exp(-t*70),fall=exp(-t*2.94),p=tau*(172*t+49*(1-exp(-t*10)));
  return (l+.33*m)*exp(-t*21)+(l*.96+m*(.33+t)+h*.67*fall+w*.14*fall+.21*sin(p))*a*rise*fall
 },0,true);
 make('blast',2.07,(t,l,m,h,w,a)=>{
  const k=t-.107,q=t-.253;
  return (.77*w+.87*h)*exp(-t*83)+(.85*m+.41*h)*exp(-t*11)+
   .82*sin(tau*(40*t+3.7*(1-exp(-t*21))))*exp(-t*9)+
   l*1.35*a*(1-exp(-t*65))*exp(-t*2.95)+
   (k>0?(.64*m+.18*h+.27*l)*exp(-k*15):0)+(q>0?(l*.51+.34*m)*exp(-q*9):0)
 },0,true);
 make('pass',1.77,(t,l,m,h,w,a)=>{
  const delta=t-.155, distance=Math.sqrt(delta*delta+.047);
  // Integrate frequency along a moving source so pitch bends on both sides of the pass.
  const phase=tau*630*(t-distance*.41);
  const level=.063/(.063+delta*delta);
  return ((.85*l+.73*m+.4*h+.11*w)*a+.27*sin(phase)+.145*sin(phase*2.02))*level*(1-exp(-t*42))+
    (delta>0?(1-exp(-delta*20))*exp(-delta*4)*a*(l+.6*m):0)
 });
 make('wind',.84,(t,l,m,h,w,a)=>(.75*l+m+.82*h+.11*w)*a*Math.pow(sin(Math.PI*t/.84),3));
 make('impact',.37,(t,l,m,h,w)=>((.67*h+.49*w)*exp(-t*61)+(.56*m+.85*l)*exp(-t*17)+
  (.27*sin(t*3040)+.18*sin(t*4831)+.11*sin(t*7103))*exp(-t*41)),0,true);
 make('squelch',.132,(t,l,m,h,w)=>(h+.22*w-.46*m)*exp(-t*24));
 make('acquire',.156,(t,l,m,h,w)=>{
  const p=tau*1060*t+.13*sin(t*65);
  return (sin(p)+.15*sin(2*p)+.066*h)*Math.min(1,t/.008)*exp(-t*17)
 });
 make('alarm',.19,(t,l,m,h,w)=>{
  const p=tau*705*t;return (sin(p)+.24*sin(p*1.98)+.071*h)*Math.min(1,t/.006)*exp(-t*15)
 });
 return bank;
}
const gaps={gun:.044,hit:.065,boom:.041,warning:.83,lock:.21,near:.22,flyby:.15,rage:1};
const groups=['engine','wind','cannon','missile','blast','alerts','flyby'];
const routes={gun:'cannon',launch:'missile',boom:'blast',hit:'blast',hurt:'blast',dead:'blast',
 flyby:'flyby',near:'flyby',evade:'wind'};
class AirSound {
 constructor(){
  this.c=null;this.muted=false;this.active=false;this.voices=0;this.hand=1;
  this.last=Object.create(null);this.lastMix=-1;this.flights=new Set();
  this.previews=new Set();this.mix={};this.configure({})
 }
 configure(cfg={}){
  const m=this.mix;
  for(const k of [...groups,'stereo','volume']){
   const level=Number.isFinite(cfg[k])?cfg[k]:(m[k]??1)*100;
   m[k]=limit(level,0,k==='volume'?100:150)/100
  }
  if(typeof cfg.compress==='boolean')m.compress=cfg.compress;
  if(!this.c||!this.output)return;
  this.applyMix(false)
 }
 applyMix(initial){
  const m=this.mix,t=this.c.currentTime;
  const set=(param,value)=>{
   if(initial)param.value=value;
   else param.setTargetAtTime(value,t,.012)
  };
  for(const k of groups)set(this.channels[k].gain,m[k]);
  for(const k of ['engine','wind'])set(this.loops[k].gain,m[k]);
  // Mid/side width. At zero both channels are the same, at 100% no crossfeed.
  const trim=1/Math.max(1,m.stereo);
  for(const k of this.direct)set(k.gain,(1+m.stereo)*.5*trim);
  for(const k of this.cross)set(k.gain,(1-m.stereo)*.5*trim);
  set(this.limiter.threshold,m.compress?-29:-14);
  set(this.limiter.ratio,m.compress?14:8);
  set(this.limiter.release,m.compress?.25:.159);
  // Output volume sits after the compressor so quiet settings always stay quiet.
  set(this.output.gain,this.muted?0:m.volume*(m.compress?.46:1))
 }
 unlock(){
  if(!this.c){
   const Context=window.AudioContext||window.webkitAudioContext;
   if(!Context)return;
   try{this.c=new Context({latencyHint:'interactive'});this.setup()}
   catch(e){if(this.c)this.c.close().catch(()=>{});this.c=null;return}
  }
  if(this.c.state==='suspended'||this.c.state==='interrupted')this.c.resume().catch(()=>{})
 }
 gain(value,to){
  const a=this.c.createGain();a.gain.value=value;a.connect(to);return a
 }
 pan(side,to){
  if(!this.c.createStereoPanner)return to;
  const p=this.c.createStereoPanner();p.pan.value=limit(side,-1,1);p.connect(to);return p
 }
 setup(){
  const c=this.c;
  this.bank=buildBank(c);
  const limiter=this.limiter=c.createDynamicsCompressor();
  limiter.threshold.value=-14;limiter.knee.value=10;limiter.ratio.value=8;
  limiter.attack.value=.002;limiter.release.value=.159;
  const safe=c.createWaveShaper(),curve=new Float32Array(1025);
  for(let i=0;i<curve.length;i++){
   const x=i/512-1;curve[i]=.945*x/Math.sqrt(1+.34*x*x)
  }
  safe.curve=curve;limiter.connect(safe);
  this.output=this.gain(0,c.destination);safe.connect(this.output);
  const split=c.createChannelSplitter(2),merge=c.createChannelMerger(2);
  merge.connect(limiter);this.direct=[];this.cross=[];
  for(let i=0;i<2;i++){
   const direct=c.createGain(),cross=c.createGain();
   split.connect(direct,i);direct.connect(merge,0,i);this.direct.push(direct);
   split.connect(cross,i);cross.connect(merge,0,1-i);this.cross.push(cross)
  }
  this.master=this.gain(.89,split);
  this.master.channelCount=2;this.master.channelCountMode='explicit';
  this.channels={};
  for(const k of groups)this.channels[k]=this.gain(1,this.master);
  this.bed=this.gain(0,this.master);
  this.jet=this.pan(0,this.bed);this.layers=[];
  this.loops={engine:this.gain(1,this.jet),wind:this.gain(1,this.jet)};
  this.applyMix(true);
  // Separate offsets, slightly different RPM, no duplicated mono motor.
  for(const [name,side,base,vol] of [['combustion',-.43,.978,.173],['combustion',.43,1.008,.173],
    ['fan',-.58,.955,.058],['fan',.58,.99,.058],['air',-.91,.89,.039],['air',.91,.954,.039],
    ['reheat',0,.904,0]]){
   const bus=this.loops[name==='air'?'wind':'engine'];
   const src=c.createBufferSource(),gain=this.gain(vol,this.pan(side,bus));
   src.buffer=this.bank[name];src.loop=true;src.playbackRate.value=base;
   src.connect(gain);src.start(0,Math.random()*src.buffer.duration);
   this.layers.push({name,base,vol,side,rate:src.playbackRate,gain:gain.gain})
  }
 }
 mute(flag){
  this.muted=!!flag;
  if(this.muted)this.stopPreview();
  if(this.c)this.applyMix(false)
 }
 stopPreview(){
  if(!this.c)return;
  const t=this.c.currentTime;
  for(const a of this.previews){
   if(a.env.gain.cancelAndHoldAtTime)a.env.gain.cancelAndHoldAtTime(t);
   else a.env.gain.cancelScheduledValues(t);
   a.env.gain.setTargetAtTime(0,t,.008);
   try{a.source.stop(t+.05)}catch(_){}
  }
  this.previews.clear()
 }
 preview(group){
  this.stopPreview();
  if(!groups.includes(group)||!this.mix[group]||this.muted||!this.mix.volume)return false;
  this.unlock();
  if(!this.c||this.c.state==='closed'||this.voices>=42)return false;
  // Use the regular combat signal path without touching gameplay cooldowns.
  if(group==='engine'||group==='wind'){
   for(const layer of this.layers){
    const {name,vol,side,base}=layer;
    if(name==='reheat'||(name==='air')!==(group==='wind'))continue;
    this.play(group,true,name,vol*(group==='wind'?2:1.2),side,0,base,side,0,base*1.18)
   }
  }else if(group==='cannon'){
   for(let i=0;i<5;i++)this.play(group,true,'gun'+(i%2),.61,i%2?.19:-.19,.085*i)
  }else if(group==='blast')this.event('boom',1.2,15,0,-75,true);
  else if(group==='missile')this.event('launch',2,0,0,0,true);
  else if(group==='flyby')this.event('flyby',142,-11,0,-3,true);
  else this.event('warning',0,0,0,0,true);
  return this.previews.size>0
 }
 update(active,boost=0,bank=0,zone=0,boss=false){
  const c=this.c;if(!c)return;
  const t=c.currentTime;
  if(this.active!==!!active){
   if(active)this.stopPreview();
   this.active=!!active;this.lastMix=-1;
   this.bed.gain.setTargetAtTime(active?1:0,t,active?.115:.017);
   if(!active){
    for(const a of this.flights){
     a.env.gain.setTargetAtTime(0,t,.012);
     try{a.source.stop(t+.066)}catch(_){}
    }
   }
  }
  if(!active||this.muted||t-this.lastMix<.036)return;
  this.lastMix=t;
  const power=limit(boost||0,0,1),roll=limit(bank||0,-1,1),turn=Math.abs(roll);
  if(this.jet.pan)this.jet.pan.setTargetAtTime(-roll*.25,t,.107);
  for(const a of this.layers){
   const wind=a.name==='air',fan=a.name==='fan',after=a.name==='reheat';
   const rpm=1+power*(fan?.39:wind?.44:.21)+.08*turn+.009*Math.sin(t*2.4+a.side);
   const vol=after?power*.164:a.vol*(1+power*(wind?1.38:.36)+turn*(wind?1.42:.21)+
     (wind&&zone===2?.24:0)+.043*Math.sin(t*4+3*a.side));
   a.rate.setTargetAtTime(a.base*rpm,t,fan?.2:.089);
   a.gain.setTargetAtTime(vol,t,after?.08:.095)
  }
 }
 play(group,preview,name,gain,pan=0,delay=0,speed=1,endPan=pan,lowpass=0,endSpeed=speed,finish=false){
  if(this.voices>=42||!gain)return;
  const c=this.c,t=c.currentTime+delay,src=c.createBufferSource();
  src.buffer=this.bank[name];
  const bus=this.channels[group],stereo=this.pan(pan,bus),env=this.gain(gain,stereo);
  src.playbackRate.setValueAtTime(speed,t);
  if(speed!==endSpeed)src.playbackRate.exponentialRampToValueAtTime(endSpeed,t+.72);
  if(stereo.pan&&endPan!==pan){
   stereo.pan.setValueAtTime(limit(pan,-1,1),t);
   stereo.pan.linearRampToValueAtTime(limit(endPan,-1,1),t+(name==='pass'?.42:.6)/speed)
  }
  if(lowpass){
   const filter=c.createBiquadFilter();filter.type='lowpass';
   filter.frequency.value=lowpass;filter.Q.value=-3;src.connect(filter);filter.connect(env)
  }else src.connect(env);
  const entry={source:src,env};
  if(preview){
   this.previews.add(entry);
   if(group==='engine'||group==='wind'){
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(gain,t+.09);
    env.gain.setValueAtTime(gain,t+.98);
    env.gain.linearRampToValueAtTime(0,t+1.33)
   }
  }else if(!finish)this.flights.add(entry);
  this.voices++;
  src.onended=()=>{
   this.voices--;this.flights.delete(entry);this.previews.delete(entry);src.disconnect();env.disconnect();
   if(stereo!==bus)stereo.disconnect()
  };
  src.start(t);
  if(preview&&(group==='engine'||group==='wind'))src.stop(t+1.34)
 }
 event(type,value=0,x=0,y=0,z=0,preview=false){
  const c=this.c;if(!c||this.muted||c.state==='closed')return;
  const t=c.currentTime,prev=this.last[type];
  if(!preview){
   if(prev!==undefined&&t-prev<(gaps[type]||.035)&&!(type==='boom'&&value>1.8))return;
   this.last[type]=t
  }
  const play=this.play.bind(this,routes[type]||'alerts',preview);
  const d=Math.hypot(x,y,z),pan=limit(x/(Math.abs(z)*.38+12),-.96,.96);
  const rand=()=>.94+Math.random()*.12;
  const radio=(n=1,low=false,finish=false)=>{
   play('squelch',.087,0,0,1.12,0,3080,1.12,finish);
   for(let i=0;i<n;i++)play(low?'alarm':'acquire',low?.15:.116,0,.017+i*.127,1,0,3030,1,finish);
   play('squelch',.043,0,.135*n,.73,0,2550,.73,finish)
  };
  switch(type){
   case 'start':play('squelch',.139,0,0,.86);play('clasp',.185,.08,.077,.85);break;
   case 'gun':{
    const side=(this.hand*=-1)*.19;
    play('gun'+(this.hand===1?1:0),.61,side,0,rand());
    break
   }
   case 'launch':{
    const count=limit(value|0,1,4),trim=1/Math.sqrt(count);
    for(let i=0;i<count;i++){
     const side=(i%2?1:-1)*(i<2?.52:.76),delay=.055*i;
     play('clasp',.46*trim,side,delay,rand());
     play('rocket',.85*trim,side,delay+.1,rand()*1.09,side*.16,0,.69)
    }
    break
   }
   case 'boom':{
    const k=limit(value||1,.7,2.6),power=Math.sqrt(k),dist=limit(d/300,0,1),
     delay=.012+.21*dist,pitch=rand()/Math.sqrt(power),cut=9100-7600*dist;
    play('blast',(.91-.43*dist)*power,pan,delay,pitch,pan,cut);
    play('blast',(.24-.10*dist)*power,-pan*.65,delay+.123,pitch*.83,-pan*.65,875);
    if(k>1.6)play('impact',.32,-pan,delay+.335,.59);
    break
   }
   case 'hit':play('impact',.21/(1+d/158),pan,Math.min(.12,d*.00053),rand(),pan,Math.max(1000,6700-d*21));break;
   case 'flyby':{
    const side=x<0?-1:1,near=1/(1+Math.abs(x)/45),pitch=limit((value||130)/142,.78,1.31);
    play('pass',.92*near,side*.94,0,pitch,-.53*side);
    play('wind',.38*near,-side*.4,.27,pitch,side*.66);
    break
   }
   case 'near':play('pass',.36,pan||-.78,0,1.57,pan?-pan:.75);break;
   case 'evade':play('wind',.69,-.88,0,1.17,.93);play('clasp',.22,.45,.085,.75);break;
   case 'hurt':play('impact',.87,pan,0,.69);play('blast',.47,pan,.032,1.17,pan,1860);break;
   case 'lock':radio();break;
   case 'warning':radio(2,true);break;
   case 'counter':radio(2);play('clasp',.19,-.4,.15,1.28);break;
   case 'boss':case 'rage':radio(3,true);break;
   case 'repair':play('clasp',.21,-.43,0,1);play('clasp',.18,.43,.077,.82);break;
   case 'dead':play('blast',.95,0,0,.74,.16,5750,.62,true);break;
   case 'clear':case 'win':radio(2,false,true);break;
  }
 }
}
window.AirSound=AirSound;
})();
