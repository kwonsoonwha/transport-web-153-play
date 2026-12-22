'use strict';
// Web Audio. The park recording atlas has six short impacts, a crowd bed and a roar.
const audioRack=(()=>{
 const broadcast=fetch('booth.mp3?v=130').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
 let boothReady,voice,voiceEnd=0,serial=0;
 const atlas=fetch('ballpark.mp3').then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).catch(()=>null);
 let ac,bus={},master,mixState,duck,wet,sample,ready,clock,stopAt,next,tick,theme,kit={},bed=null,gen=0,previous={};
 const playing=new Set(),groups=['bgm','shot','boom','crowd','ui','voice'];
 function now(){return ac.currentTime}
 function start(){
  if(ac){if(ac.state==='suspended'&&!ac.startRendering)ac.resume();return ready}
  ac=new AudioContext({latencyHint:'interactive'});
  const limiter=ac.createDynamicsCompressor();
  Object.assign(limiter.threshold,{value:-9});limiter.ratio.value=5;limiter.knee.value=7;limiter.attack.value=.002;limiter.release.value=.19;
  master=ac.createGain();master.connect(limiter).connect(ac.destination);
  duck=ac.createGain();
  for(const k of groups){bus[k]=ac.createGain();bus[k].connect(k==='bgm'?duck:master)}
  duck.connect(master);mix(mixState||prefs);
  const ir=ac.createBuffer(2,Math.ceil(ac.sampleRate*1.26),ac.sampleRate);
  for(let ch=0;ch<2;ch++){
   let a=ir.getChannelData(ch);
   for(let i=0;i<a.length;i++){let t=i/ac.sampleRate;if(t>.049)a[i]=(Math.random()*2-1)*Math.exp(-t*4.9)*.13}
   for(let [t,v] of [[.065,2.8],[.128,1.75],[.246,.96],[.323,.62]])a[Math.floor((t+ch*.013)*ac.sampleRate)]=v
  }
  wet=ac.createConvolver();wet.buffer=ir;wet.connect(master);
  for(const k of ['shot','boom','ui','bgm']){
   const echo=ac.createGain();echo.gain.value={shot:.45,boom:.31,ui:.16,bgm:.13}[k];bus[k].connect(echo).connect(wet)
  }
  boothReady=broadcast.then(data=>data&&ac.decodeAudioData(data)).catch(()=>null);
  prepare();ready=atlas.then(d=>d?ac.decodeAudioData(d):null).then(b=>{sample=b}).catch(()=>{sample=null});
  return ready
 }
 function mix(m){
  mixState=m;if(!ac)return;
  master.gain.setTargetAtTime(m.mute?0:m.master/100,now(),.012);
  for(let k of groups)bus[k].gain.setTargetAtTime((m[k]??60)/100,now(),.012)
 }
 function synth(length,fn){
  const rate=32000,b=ac.createBuffer(1,Math.round(rate*length),rate),a=b.getChannelData(0);
  for(let i=0;i<a.length;i++)a[i]=fn(i/rate,i,a)*Math.min(1,i/52,(a.length-i)/280);
  return b
 }
 const sin=t=>Math.sin(t*Math.PI*2),exp=Math.exp,rnd=()=>2*Math.random()-1;
 function prepare(){
  // A short, moving tonal layer reinforces the air rush and the bat transient.
  let grain=0,bass=0;
  kit.gravel=synth(.54,t=>{const v=t/.54;grain+=(rnd()-grain)*(.42-.28*v);bass+=(grain-bass)*.055;return (grain-bass)*Math.min(1,t*26)*(1-v)**1.35*(1.3+.28*sin(19*t)+.2*sin(34*t))});
  kit.flight=[0,1,2,3].map(i=>synth(.34,t=>{
   let p=t/.34,phase=[642,521,364,472][i]*t+[573,-228,713,-148][i]*t*t;
   return Math.sin(Math.PI*p)**2*(.51*sin(phase+.13*sin(8*t))+.13*sin(phase*2.016))
  }));
  kit.ring=synth(.41,t=>(sin(924*t)+.64*sin(2117*t)+.31*sin(3118*t)+.16*sin(4250*t))*exp(-t*18)*.55);
  kit.snap=synth(.105,t=>(.55*rnd()+sin(225*t+.2*sin(182*t)))*exp(-40*t));
  kit.kick=synth(.49,t=>Math.tanh((sin(53*t+2.3*(1-exp(-t*48)))+.26*rnd()*exp(-t*170))*1.9)*exp(-t*8.8));
  let lo=0,mid=0;
  kit.snare=synth(.34,t=>{let r=rnd();lo+=.45*(r-lo);mid+=.15*(lo-mid);return ((lo-mid)*1.65+(sin(184*t+.31*(1-exp(-110*t)))+.42*sin(327*t))*exp(-t*21))*.76*exp(-t*11)});
  kit.hat=synth(.195,t=>{let r=rnd();lo+=.65*(r-lo);return (r-lo)*exp(-t*29)});
  kit.crash=synth(1.9,t=>{let r=rnd();lo+=.54*(r-lo);return (r-lo+sin(6135*t)*.08+sin(3992*t)*.07)*exp(-t*2.55)});
  kit.swoop=synth(.31,t=>{let v=exp(-((t-.14)**2)*232);lo+=(rnd()-lo)*(.018+.18*v);mid+=(lo-mid)*.067;return (lo-mid)*v*2.26});
  kit.thump=synth(.32,t=>(sin(89*t+.63*(1-exp(-t*54)))+.25*rnd()*exp(-t*98))*exp(-20*t));
  kit.wall=synth(.54,t=>{lo+=(rnd()-lo)*.034;return (lo*2.4+sin(108*t)*.33+sin(76*t)*.32)*exp(-10*t)});
  kit.bounce=synth(.18,t=>{lo+=(rnd()-lo)*.29;return (sin(157*t+.87*(1-exp(-t*142)))*.71+lo)*exp(-t*47)});
  kit.whiff=synth(.36,t=>{
   const p=155*t+14*(1-exp(-t*19))+.92*sin(t*11)*exp(-t*5);
   return (sin(p)+.24*sin(2*p)+.16*sin(3.01*p))*Math.min(1,t*87)*exp(-t*8.1)
  });
  kit.wood=synth(.24,t=>(.52*sin(483*t)+.49*sin(1124*t)+.29*sin(2384*t)+rnd()*exp(-t*187))*exp(-t*56));
  kit.bass=synth(.94,t=>Math.tanh((sin(82.407*t)+.36*sin(164.81*t)+.28*sin(247.2*t)*exp(-t*4)+.14*sin(411.9*t))*1.45)*exp(-t*3.8));
  // Plucked steel string and two slightly detuned brass voices, based on A3.
  let pluck=Array.from({length:145},()=>rnd());
  kit.guitar=synth(1.56,(t,i)=>{let j=i%145;pluck[j]=.497*(pluck[j]+pluck[(j+1)%145]);return Math.tanh(pluck[j]*3.2+sin(220*t)*.22)*exp(-t*1.87)});
  kit.brass=synth(1.21,t=>{
   let env=Math.min(1,t*32)*exp(-t*1.92),a=220*t-.078*(1-exp(-t*82))+.035*sin(t*5);
   let y=0;for(let i=1;i<11;i++)y+=(sin(i*a)+sin(i*(a*1.005+.04)))*[0,.35,.32,.21,.17,.116,.097,.05,.028,.026,.015][i]*exp(-t*i*.41);
   return Math.tanh(y)*env
  });
  kit.organ=synth(1.5,t=>(sin(220*t)*.46+sin(440*t)*.27+sin(660*t)*.16+sin(110*t)*.13+sin(882*t)*.08)*exp(-t*.99))
 }
 function play(k,b,at,vol,rate=1,pan=0,length,offset=0,repeat=false,fade=.002){
  if(!b||!ac)return;
  const s=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner();
  s.buffer=b;s.playbackRate.value=rate;p.pan.value=pan*mixState.stereo/100;
  let duration=length||((b.duration-offset)/rate);
  s.connect(g).connect(p).connect(bus[k]);g.gain.value=0;
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+fade);
  if(repeat){s.loop=true;s.loopStart=offset;s.loopEnd=offset+length}
  else{
   const end=at+duration;
   g.gain.setValueAtTime(vol,Math.max(at+fade,end-Math.min(.052,duration*.32)));g.gain.linearRampToValueAtTime(0,end);s.stopAt=end
  }
  s.onended=()=>playing.delete(s);playing.add(s);s.start(at,offset);if(!repeat)s.stop(s.stopAt);return s
 }
 function variant(key){
  const v=((previous[key]??-1)+1+(Math.random()<.46?1:0))%3;previous[key]=v;return v
 }
 function pop(k,i,t,v,rate,pan){
  if(sample)play(k,sample,t,v,rate,pan,.46/rate,.5*i+.023);
  else play(k,i<3?kit.wood:kit.bounce,t,v,rate,pan)
 }
 function crowd(t,vol,len){
  if(!sample)return;
  play('crowd',sample,t,vol,1.01,-.65,len,11.17,false,.17);
  play('crowd',sample,t+.053,vol*.9,.94,.65,len,12.15,false,.23)
 }
 function pitch(midi,ref=57){return 2**((midi-ref)/12)}
 function riff(notes,t,beat=.119,v=.24){
  notes.forEach((n,i)=>{if(n)play('ui',kit.brass,t+i*beat,v,pitch(n),.13,i===notes.length-1?.49:beat*.98)})
 }
 function fx(name,q=.7,pan=0){
  if(!ac)return;
  const t=now(),r=1+.046*rnd();
  if(name==='crack'||name==='foul'||name==='bunt'){
   const bunt=name==='bunt',foul=name==='foul',power=bunt?.24:foul?.49:.59+.58*q;
   pop('shot',variant('bat'),t,2.12*power,r*(bunt?.78:foul?1.16:1.08-.13*q),pan);
   play('shot',kit.thump,t+.002,.62*power,bunt?1.6:.93,pan);
   play('shot',kit.wood,t+.003,.81*power,r,pan);
   if(!bunt){
    play('shot',kit.ring,t+.008,foul?.31:.17+.41*q,r*(foul?1.4:.96),pan);
    if(q>.76)play('shot',kit.ring,t+.096,.115,r*.95,-pan);
   }
   if(!bunt&&!foul&&q>.71){pop('shot',1,t+.124,.17,.92,-.78);crowd(t+.21,.33,1.51)}
   duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(.36,t);duck.gain.linearRampToValueAtTime(1,t+.87)
  }else if(name==='bodyHit'){
   play('boom',kit.thump,t,.74*q,.91*r,pan);
   play('boom',kit.hat,t+.013,.21*q,.5*r,pan,.12);
   crowd(t+.107,.28,.85)
  }else if(name==='tossCatch'){
   play('boom',kit.snap,t,.19*q,1.22*r,pan);
   play('boom',kit.thump,t+.013,.24*q,1.55*r,pan)
  }else if(name==='slide'){
   play('boom',kit.gravel,t,.83*q,.92*r,pan);play('boom',kit.thump,t+.056,.33*q,.85,pan);
   for(let j=0;j<6;j++)play('boom',kit.hat,t+.05+j*.052,.105*(1-j*.13),1.26-.13*j,pan*.85);
   crowd(t+.075,.24*q,.82)
  }else if(name==='bagStep'){
   play('boom',kit.thump,t,.59*q,1.14*r,pan);play('boom',kit.snap,t+.008,.23*q,.8*r,pan)
  }else if(name==='mitt'||name==='catch'){
   let i=variant('mitt');pop('boom',3+i,t,i===2?.52:1.17,r*(name==='catch'?.9:1.03),pan);
   play('boom',kit.thump,t+.003,.47,1.41*r,pan);play('boom',kit.snap,t+.009,.34,name==='mitt'?.94:1.26,pan)
  }else if(name==='throw'||name==='pitch'||name==='swish'){
   let swing=name==='swish';play('shot',kit.swoop,t,swing?.65:.36,r*(swing?1.39:name==='throw'?1.19:.86),swing?-.32:pan)
   if(name==='pitch'){
    const i=Number.isInteger(q)?q:0;
    play('shot',kit.snap,t,.26,1.24,.15);
    play('shot',kit.flight[i%4],t+.119,.26,r*(i>=4?1+(i-6)*.041:1),pan);
    duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(.64,t);duck.gain.linearRampToValueAtTime(1,t+.91)
   }
   if(name==='throw'){play('shot',kit.snap,t,.41,1.38,pan);play('shot',kit.flight[0],t+.06,.235,1.17,pan);crowd(t,.29,1.35)}
  }else if(name==='break'){
   play('shot',kit.swoop,t,.44,q?1.8:.86,-.44);riff(q?[64,71]:[55,49],t,.073,.22)
  }else if(name==='steal'){
   crowd(t,.44,2.73);for(let j=0;j<7;j++)play('boom',kit.thump,t+j*.147,.20+j*.027,1+j*.03,-.25+.078*j)
  }else if(name==='whiff'){
   play('shot',kit.whiff,t+.027,.225,r*(.95+.07*variant('whiff')),pan);
   play('shot',kit.ring,t+.147,.08,1.65*r,-pan,.24);
   play('shot',kit.ring,t+.23,.065,2*r,pan,.195)
  }else if(name==='ball'){
   play('ui',kit.organ,t,.26,pitch(57),.24,.174);play('ui',kit.organ,t+.107,.18,pitch(52),-.24,.24)
  }else if(name==='foulCall'){
   riff([64,61,57],t,.074,.23);crowd(t,.17,.73)
  }else if(name==='wall'){play('boom',kit.wall,t,1,r,pan);play('boom',kit.thump,t+.04,.51,.77,pan)}
  else if(name==='bounce'){play('boom',kit.bounce,t,.38*q,.8+r*.22,pan);play('boom',kit.hat,t+.007,.2*q,.53,pan)}
  else if(name==='homer'){crowd(t,.66,4.2);riff([60,64,67,72,0,67,72,76],t+.06,.132,.42);play('ui',kit.crash,t,.32);for(let j=0;j<5;j++){play('boom',kit.thump,t+.21+j*.42,.37,.71+r*.06*j,j%2?.55:-.55);play('boom',kit.snap,t+.245+j*.42,.23,.73+r*.15*j,j%2?.55:-.55)}}
  else if(name==='cheer'){crowd(t,.52,2.12);riff([60,67,72],t+.097,.086,.31)}
  else if(name==='out'){riff([55,50,43],t+.073,.102,.33);play('ui',kit.snare,t+.081,.18);crowd(t,.23,.87)}
  else if(name==='strike'){play('ui',kit.organ,t+.06,.26,pitch(65),0,.14);play('ui',kit.organ,t+.171,.24,pitch(58),0,.18)}
  else{play('ui',kit.guitar,t,.27,1.5,0,.16);play('ui',kit.organ,t+.044,.21,2,0,.149)}
 }
 function beat(i,t,unit){
  const j=i%16,bar=Math.floor(i/16)%16;
  const root=(theme?[38,38,34,36,38,41,36,33]:[36,31,33,29,36,40,29,31])[bar%8];
  const minor=theme?[0,1,4,7].includes(bar%8):[2,5].includes(bar%8);
  const chord=[root+12,root+12+(minor?3:4),root+19,root+24];
  const hit=(name,v,r=1,pan=0,len)=>play('bgm',kit[name],t,v,r,pan,len);
  if([0,6,8,11].includes(j))hit('kick',.29);
  if(j===4||j===12||bar%4===3&&j>=14)hit('snare',.235,.96+.03*rnd(),-.12);
  if(!(j%2))hit('hat',j%4?.15:.088,1+.08*rnd(),.52);
  if(!j&&bar%4===0)hit('crash',.15,.89,-.46);
  if([0,3,6,8,10,14].includes(j))hit('bass',.162,pitch(root+(j===10?7:j===14?12:0),40),0,unit*2.25);
  if([0,2,6,9,12,14].includes(j))hit('guitar',.12,pitch(chord[(j/2|0)%4]),-.54,unit*2.83);
  if([2,6,10,14].includes(j))for(let n of chord.slice(0,3))hit('organ',.059,pitch(n+12),.38,unit*1.66);
  if(bar%4===0||bar%4===2||bar===15){
   let index=(theme?[3,-1,2,-1,1,2,0,-1]:[0,-1,1,2,-1,3,2,-1])[j/2];
   if(index>=0)hit('brass',.117,pitch(chord[index]+(bar>=8?7:0)),.14,unit*2.54)
  }
 }
 function say(key,urgent=false){
  if(!key||!ac||!boothLines[key])return;
  const id=gen,order=++serial;
  boothReady.then(buffer=>{
   if(!buffer||gen!==id||order!==serial||!mixState.voice||mixState.mute)return;
   const t=now();
   if(!urgent&&voiceEnd>t+.24)return;
   const lineup=typeof game==='undefined'?null:game?.order;
   if(lineup&&lineup.join()!=='0,1'){
    if(key==='offense')return;
    if(key==='win'&&lineup[0]!==0)key='end'
   }
   const lines=lineup&&lineup.join()!=='0,1'&&['intro','defense'].includes(key)?boothLines[key].slice(1):boothLines[key],i=previous[key]===undefined?Math.floor(Math.random()*lines.length):(previous[key]+1)%lines.length;
   const [offset,len]=lines[previous[key]=i],rate=key==='intro'||key==='change'?1.04:1.105;
   const at=Math.max(t,Math.min(t+(urgent?.15:.25),voiceEnd+.023));
   if(voice&&voiceEnd>at)try{voice.stop(at)}catch{}
   voiceEnd=at+len/rate;
   voice=play('voice',buffer,at,1.21,rate,0,len/rate,offset);
   duck.gain.cancelScheduledValues(t);duck.gain.setTargetAtTime(.34,t,.032);duck.gain.setTargetAtTime(1,voiceEnd,.092)
  })
 }
 function stop(){
  voice=null;voiceEnd=0;
  if(duck){duck.gain.cancelScheduledValues(now());duck.gain.setValueAtTime(1,now())}
  clearInterval(clock);clearTimeout(stopAt);gen++;bed=null;
  for(let s of playing)try{s.stop()}catch{}playing.clear()
 }
 function music(i,preview=false){
  start();stop();theme=i;next=now()+.043;tick=0;
  const id=gen,unit=60/(i?122:112)/4;
  if(!preview)ready.then(()=>{if(sample&&id===gen)bed=play('crowd',sample,now(),.175,1,0,7.63,3.146,true,.64)});
  function pump(){
   if(next<now()-.1)next=now()+.01;
   while(next<now()+.148){beat(tick++,next,unit);next+=unit}
  }
  pump();clock=setInterval(pump,48)
 }
 function preview(k,i){
  start();stop();let id=gen;
  if(k==='voice'){say('intro',true);return}
  if(k==='bgm'){music(i,true);stopAt=setTimeout(stop,8000)}
  else ready.then(()=>{if(gen!==id)return;if(k==='crowd')crowd(now(),.84,2);else if(k==='ui')riff([55,50,43],now(),.102,.33);else fx(k==='shot'?'crack':'mitt',.66)})
 }
 return {start,stop,mix,music,preview,fx,say}
})();
