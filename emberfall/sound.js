// Emberfall · original modal score and synthesized battle Foley.
(()=>{
'use strict';
const {PI,sin,exp,pow,min,max,floor,abs,sqrt}=Math, turn=PI*2,rate=24000;
const cap=(x,l,h)=>max(l,min(h,x));
let c,out,score,dry,send,noiseSeed=789631,region=0,muted=false,paused=false,danger=false,bed=null;
const clips={},voices=new Set(),last=new Map(),tracks=[];
function noise(){noiseSeed=(Math.imul(noiseSeed,1664525)+1013904223)>>>0;return noiseSeed/2147483648-1}
function sample(name,duration,fn){
 const n=floor(rate*duration),b=clips[name]=c.createBuffer(1,n,rate),a=b.getChannelData(0);
 let slow=0,mid=0,dc=0,peak=.0001;
 for(let i=0;i<n;i++){
  const u=noise(),t=i/rate;slow+=.046*(u-slow);mid+=.39*(u-mid);
  const v=fn(t,slow*7,(mid-slow)*2.6,(u-mid)*1.72);
  dc+=.004*(v-dc);a[i]=(v-dc)*min(1,i/23,(n-i)/390);peak=max(peak,abs(a[i]))
 }
 for(let i=0;i<n;i++){const v=a[i]*1.74/peak;a[i]=v/sqrt(1+v*v)}
}
function forge(){
 sample('impact',.72,(t,l,m,h)=>1.6*sin(turn*(51*t+2.5*(1-exp(-t*75))))*exp(-12*t)
    +(l*.86+m*.46)*exp(-t*17)+(.69*h+1.25*m)*exp(-t*185)
    +.35*sin(1832*t)*exp(-15*t)+.22*sin(3202*t)*exp(-8*t));
 sample('air',.41,(t,l,m,h)=>{
  const a=(t-.15)*12;
  return (l*.65+m*(.65+t)+h*.28+.24*sin(turn*(715*t-601*t*t)))*exp(-a*a)
 });
 sample('cloth',.29,(t,l,m,h)=>((l+.31*m)*(.74+.26*sin(124*t))+.23*h)*exp(-t*12));
 sample('clash',.91,(t,l,m,h)=>{
  const x=t-.034;
  return (.58*m+.95*h)*exp(-t*112)+(.26*sin(3621*t)+.19*sin(5847*t)+.17*sin(9140*t))*exp(-t*8.1)
    +.16*sin(14101*t)*exp(-t*17)+(x>0?(.6*m+.44*h)*exp(-x*54):0)
 });
 sample('strike',.49,(t,l,m,h)=>((.7*h+m)*exp(-t*72)+l*exp(-t*14)+
   1.21*sin(turn*(63*t+3.1*(1-exp(-t*65))))*exp(-t*19)));
 sample('drum',1,(t,l,m,h)=>(1.36*sin(turn*(49*t+1.42*(1-exp(-t*91))))+.34*sin(561*t))*exp(-t*5.5)+
   l*.42*exp(-t*11)+(.42*m+.19*h)*exp(-t*84));
 sample('cinder',1.52,(t,l,m,h)=>(l*.95+m*.28+h*.06)*(1+.3*sin(34*t))*exp(-t*2.9)+
   (h*.75+m)*pow(max(0,sin(t*51)*sin(t*183)),7)*exp(-t*2));
 sample('roar',1.65,(t,l,m,h)=>{
  const a=turn*(40*t+24*(1-exp(-t*2.3))+.23*sin(41*t));
  return (sin(a)+.66*sin(2.01*a)+.38*sin(a*5.16)+l*.82+m*.25)*min(1,t*9)*exp(-t*2.4)
 });
 sample('rift',1.65,(t,l,m,h)=>{
  const a=turn*(147*t+89*t*t);
  return (l*.53+m*.42+h*.19+sin(a)*.45+sin(a*1.51)*.25)*(1+.35*sin(t*22))*exp(-t*2.26)
 });
 sample('bell',1.86,(t,l,m,h)=>{
  const a=t*turn*440;
  return .8*sin(a)*exp(-t*2.25)+.32*sin(a*2.007)*exp(-t*4.56)+.36*sin(a*2.816)*exp(-t*5.2)+.15*h*exp(-80*t)
 });
 sample('bow',3.65,(t,l,m)=>{
  const a=turn*(110*t+.012*sin(t*26)+.028*sin(t*7));
  return (sin(a)+.46*sin(2*a)+.27*sin(3.005*a)+.17*sin(4.98*a)+.09*m+.08*l)*min(1,t*4.7)*exp(-t*.94)
 });
}
// Render four bars of strings, hammered bells and hide drums into a seamless stereo loop.
const chords=[[0,-5,-2,-7],[0,3,-5,-2],[0,1,-2,-5]];
const motifs=[[12,19,15,14,10,17,12,19],[19,22,20,15,17,12,10,14],[12,13,19,15,10,13,17,10]];
function music(z,boss){
 const ix=z+(boss?3:0);if(tracks[ix])return tracks[ix];
 const beat=60/([78,84,96][z]+(boss?22:0)),frames=Math.round(beat*16*rate),buffer=c.createBuffer(2,frames,rate);
 const L=buffer.getChannelData(0),R=buffer.getChannelData(1),root=[110,98,103.826][z];
 function put(name,time,speed,gain,pan){
  const a=clips[name].getChannelData(0),start=Math.round(time*beat*rate);
  const left=gain*sqrt(.5-pan*.5),right=gain*sqrt(.5+pan*.5);
  for(let i=0,j=0;j<a.length-1;i++,j+=speed){
   const pos=floor(j),v=a[pos]+(j-pos)*(a[pos+1]-a[pos]),q=(start+i)%frames;
   L[q]+=v*left;R[q]+=v*right
  }
 }
 for(let bar=0;bar<4;bar++){
  const base=bar*4,rootTone=root*pow(2,chords[z][bar]/12);
  put('bow',base,rootTone/110,.13,-.38);put('bow',base+.037,rootTone/109.4,.093,.42);
  put('bow',base+1.6,rootTone*1.5/110,.075,.34);
  put('drum',base,.91+.045*z,.245,0);put('drum',base+2.5,1.3,.135,-.25);
  put('cloth',base+3.5,1.25,.085,.51);
  if(boss||z===2){put('drum',base+1.5,1.66,.152,.34);put('drum',base+3,1.13,.15,-.15)}
  if(boss){put('clash',base+2,.62,.07,-.5);put('drum',base+3.75,1.59,.12,.52)}
  for(let j=0;j<2;j++){
   const n=motifs[z][bar*2+j],f=root*pow(2,n/12);
   put('bow',base+2*j,f/110,.08,j?.28:-.32);
   put('bell',base+2*j+.012,f/220,.077,j?-.32:.3);
   if(j)put('bell',base+3.52,f*1.5/220,.035,-.54)
  }
 }
 return tracks[ix]=buffer
}
function gain(to,amount){const node=c.createGain();node.gain.value=amount;node.connect(to);return node}
function volume(){if(c)out.gain.setTargetAtTime(muted||paused?0:.84,c.currentTime,.011)}
function changeBed(){
 if(!c||muted||paused)return;
 const ix=region+(danger?3:0);
 if(bed&&bed.ix===ix)return;
 const src=c.createBufferSource();src.buffer=music(region,danger);src.loop=true;
 const g=gain(score,0),now=c.currentTime;
 if(bed){
  bed.g.gain.setTargetAtTime(0,now,.11);bed.src.stop(now+.7)
 }
 g.gain.setTargetAtTime(1,now,.26);src.connect(g);src.onended=()=>{src.disconnect();g.disconnect()};
 src.start(now);bed={src,g,ix}
}
function init(){
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;
 c=new C({latencyHint:'interactive'});
 const limiter=c.createDynamicsCompressor();limiter.threshold.value=-10;limiter.ratio.value=9;limiter.attack.value=.002;limiter.release.value=.16;
 const safe=c.createWaveShaper(),curve=new Float32Array(1025);
 for(let i=0;i<curve.length;i++){const v=i/512-1;curve[i]=v*.95/sqrt(1+v*v*.32)}
 safe.curve=curve;safe.connect(c.destination);limiter.connect(safe);
 out=gain(limiter,0);dry=gain(out,1);score=gain(out,.75);
 const low=c.createBiquadFilter();low.type='lowpass';low.frequency.value=2900;
 send=gain(low,.19);const echo=c.createDelay(.5);echo.delayTime.value=.147;low.connect(echo);echo.connect(out);
 const late=c.createDelay(.5);late.delayTime.value=.114;echo.connect(late);late.connect(gain(out,.53));
 forge();return true
}
function start(){
 try{
  if(!c&&!init())return;
  if(c.state==='suspended'||c.state==='interrupted')c.resume().catch(()=>{});
  volume();changeBed()
 }catch{}
}
function pause(flag){
 paused=!!flag;volume();
 if(!c)return;
 if(paused){for(let src of voices){try{src.stop(c.currentTime+.06)}catch{}}last.clear()}
 else changeBed()
}
function mute(flag){muted=!!flag;volume();if(!muted)changeBed()}
function zone(z){region=cap(z|0,0,2);danger=false;changeBed()}
function event(type,value,x=640){
 if(type==='boss'||type==='start'){
  danger=type==='boss';changeBed()
 }
 if(!c||muted||paused)return;
 const now=c.currentTime,pan=Number.isFinite(x)?cap((x-640)/730,-.88,.88):0;
 if(now-(last.get(type)??-9)<(type==='hit'?.044:.025))return;
 last.set(type,now);
 const jitter=.938+Math.random()*.124;
 function play(name,g,s=1,d=0,p=pan){
  if(voices.size>=36)return;
  const src=c.createBufferSource(),env=gain(dry,g),pos=c.createStereoPanner?c.createStereoPanner():null;
  src.buffer=clips[name];src.playbackRate.value=s;
  if(pos){pos.pan.value=p;src.connect(pos);pos.connect(env)}else src.connect(env);
  env.connect(send);voices.add(src);
  src.onended=()=>{voices.delete(src);src.disconnect();env.disconnect();if(pos)pos.disconnect()};
  src.start(now+d)
 }
 const rings=(base,notes,vol,gap)=>notes.forEach((n,i)=>play('bell',vol,base*pow(2,n/12),gap*i,pan*.55));
 switch(type){
  case 'start':play('drum',.5,.9);rings(.75,[0,7],.16,.14);break;
  case 'swing':{
   const heavy=cap((+value||40)/80,0,1);
   play('air',.33+.29*heavy,jitter*(1.29-.37*heavy));play('cloth',.24,jitter,.012);
   if(heavy>.75)play('cinder',.094,1.53,.077);break
  }
  case 'jump':play('cloth',.34,1.16*jitter);play('air',.135,1.64*jitter,.016);break;
  case 'magic':play('rift',.54,.83);play('drum',.56,.67,.09);play('cinder',.34,1.14,.14);rings(.75,[0,7,12,15],.2,.081);break;
  case 'hit':
    if(value>=58){play('impact',1.05,jitter*.89);play('clash',.48,jitter*.71,.038);play('cinder',.18,1.65,.05)}
    else{play('strike',.65,jitter*1.12);play('clash',.32,jitter*1.3,.018)}break;
  case 'weak':rings(1.06,[0,7,12],.11,.08);break;
  case 'hurt':play('strike',.73,.73*jitter);play('clash',.42,.54*jitter,.035);play('roar',.23,1.72,.017);break;
  case 'kill':play('drum',.42,.85);play('cinder',.36,1.26*jitter);play('cloth',.25,.8,.19);break;
  case 'pickup':rings(value==='mana'?1.33:value==='potion'?1:.75,value==='power'?[0,7,12]:[0,5],.22,.096);break;
  case 'boss':play('roar',.75,.77+.095*region);play('drum',.52,.68,.04);play('cinder',.24,.8,.16);break;
  case 'checkpoint':rings(.75,[0,7,12],.18,.16);break;
  case 'respawn':play('rift',.28,1.44);rings(.5,[0,7,15],.21,.118);break;
  case 'cast':play('air',.26,1.22*jitter);play(region===0?'cinder':region===1?'rift':'clash',.32,.96*jitter,.04);break;
  case 'dead':play('roar',.42,.52);play('drum',.54,.68);rings(.5,[3,0,-5],.21,.33);break;
  case 'win':case 'clear':
   play('drum',.55,.82);rings(.75,type==='win'?[0,4,7,12,16,19]:[0,3,7,12],.23,.172);break
 }
}
window.ForgeSound=Object.freeze({start,mute,zone,pause,event})
})();
