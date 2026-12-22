// Flight audio graph and original score, synthesized locally without audio files.
(() => {
'use strict';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const floor=.0001;
const basslines=[
  [0,0,7,0,3,3,10,7,-2,-2,5,7,5,3,0,-5],
  [0,7,0,12,3,10,3,7,-5,2,-5,2,-2,5,7,5],
  [0,12,7,3,0,-5,7,-2,0,12,7,3,-5,7,-2,-2],
  [0,0,12,7,0,0,3,2,-2,-2,10,5,-5,-5,-1,-1]
];
const tune=(root,n)=>root*Math.pow(2,n/12);
class AirSound {
  constructor(){
    this.c=null;this.muted=false;this.last=Object.create(null);
    this.next=0;this.step=0;this.active=false;this.voices=0;this.hand=1;
  }
  unlock(){
    if(!this.c){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      try{this.c=new Context({latencyHint:'interactive'});this.setup()}
      catch(_){if(this.c)this.c.close().catch(()=>{});this.c=null;return}
    }
    if(this.c.state==='suspended'||this.c.state==='interrupted')this.c.resume().catch(()=>{});
  }
  gain(g,dest){
    const a=this.c.createGain();a.gain.value=g;a.connect(dest);return a;
  }
  pan(x,dest){
    if(!this.c.createStereoPanner)return dest;
    const p=this.c.createStereoPanner();p.pan.value=x;p.connect(dest);return p;
  }
  setup(){
    const c=this.c;
    const limiter=c.createDynamicsCompressor();limiter.threshold.value=-15;limiter.knee.value=15;
    limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.155;
    limiter.connect(c.destination);
    this.master=this.gain(this.muted?0:.79,limiter);
    this.sfx=this.gain(.92,this.master);
    this.bed=this.gain(0,this.master);
    this.music=this.gain(.68,this.bed);
    this.fan=this.pan(0,this.bed);
    this.buff=c.createBuffer(1,Math.floor(c.sampleRate*2.4),c.sampleRate);
    const data=this.buff.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    this.layers=[];
    for(const [hz,vol,side,q] of [[125,.14,-.54,.84],[183,.11,.56,1.14],[740,.036,0,.47]]){
      const n=c.createBufferSource(),filter=c.createBiquadFilter();
      n.buffer=this.buff;n.loop=true;filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
      n.connect(filter);const level=this.gain(vol,this.pan(side,this.fan));filter.connect(level);
      n.start(0,Math.random()*1.9);
      this.layers.push({freq:filter.frequency,hz,level:level.gain,vol});
    }
    for(const [hz,vol,side] of [[48,.035,-.4],[49.4,.033,.4],[179,.011,-.24],[365,.005,.28]]){
      const osc=c.createOscillator();osc.type='sine';osc.frequency.value=hz;
      const level=this.gain(vol,this.pan(side,this.fan));osc.connect(level);osc.start();
      this.layers.push({freq:osc.frequency,hz,level:level.gain,vol});
    }
  }
  mute(flag){
    this.muted=!!flag;
    if(this.c)this.master.gain.setTargetAtTime(this.muted?0:.79,this.c.currentTime,.012);
  }
  // Each one-shot has a soft start and exponential release. Noise sweeps use Hz too.
  voice(kind,from,to,seconds,volume,at,pan=0,attack=.003,bus=this.sfx){
    if(this.voices>=38||volume<=0)return;
    const c=this.c,source=kind==='noise'?c.createBufferSource():c.createOscillator();
    const env=this.gain(floor,pan?this.pan(clamp(pan,-1,1),bus):bus);
    let f;
    if(kind==='noise'){
      source.buffer=this.buff;
      const filter=c.createBiquadFilter();filter.type='bandpass';filter.Q.value=.81;
      source.connect(filter);filter.connect(env);f=filter.frequency;
    }else{
      source.type=kind;source.connect(env);f=source.frequency;
    }
    f.setValueAtTime(from,at);f.exponentialRampToValueAtTime(to,at+seconds);
    env.gain.setValueAtTime(floor,at);env.gain.linearRampToValueAtTime(volume,at+attack);
    env.gain.exponentialRampToValueAtTime(floor,at+seconds);
    this.voices++;
    source.onended=()=>{this.voices--;source.disconnect();env.disconnect()};
    if(kind==='noise')source.start(at,Math.random()*.5);else source.start(at);
    source.stop(at+seconds+.006);
  }
  update(active,boost=0,bank=0,zone=0,boss=false){
    const c=this.c;if(!c||c.state!=='running')return;
    const now=c.currentTime;
    if(!!active!==this.active){
      this.active=!!active;this.bed.gain.setTargetAtTime(active?1:0,now,.045);
      this.next=now+.03;this.step=0;this.lastMix=-1;
    }
    if(!active||this.muted)return;
    const b=clamp(boost||0,0,1),turn=clamp(bank||0,-1,1),power=Math.abs(turn);
    if(now-this.lastMix>.045){
      this.lastMix=now;
      const spool=1+.66*b+.13*power+.017*Math.sin(now*2.3);
      if(this.fan.pan)this.fan.pan.setTargetAtTime(-turn*.49,now,.086);
      for(const a of this.layers){
        a.freq.setTargetAtTime(a.hz*spool,now,.103);
        a.level.setTargetAtTime(a.vol*(1+.53*b+.3*power),now,.073);
      }
    }
    const track=boss?3:clamp(zone|0,0,2),rate=30/[119,126,132,146][track];
    if(this.next<now-.05)this.next=now+.013;
    while(this.next<now+.1){
      const i=this.step++%32,t=this.next,root=[55,49,51.913,46.249][track];
      this.next+=rate;
      const key=basslines[track][i%16],f=tune(root,key);
      const note=(kind,f,end,duration,gain,pan=0,delay=0)=>this.voice(kind,f,end,duration,gain,t+delay,pan,.005,this.music);
      if(i%2===0||boss||i%8===7)note('triangle',f,f*.998,rate*1.48,.083);
      if(i%4===0||i%8===5||boss&&i%8===3)note('sine',138,39,.205,.155);
      if(i%4===2){note('noise',2100,380,.185,.065,-.16);note('triangle',194,118,.145,.045)}
      if(i%2===1)note('noise',8100,4900,.064,.026,.31);
      if(i%4===1||boss&&i%4===3){
        const top=tune(root,(i<16?24:31)+[0,3,7,5][i>>3]);
        note('triangle',top,top,.26,.026,.28);
        note('sine',top*2,top*2,.23,.01,-.25,rate*.5);
      }
    }
  }
  event(type,value=0){
    const c=this.c;if(!c||this.muted||c.state==='closed')return;
    const t=c.currentTime;
    const gap={gun:.051,hit:.069,boom:.109,warning:.91,lock:.23,kill:.17,near:.29,rage:1}[type]||.035;
    if(this.last[type]!==undefined&&t-this.last[type]<gap&&!(type==='boom'&&value>=2))return;
    this.last[type]=t;
    const voice=(kind,f,end,len,vol,delay=0,x=0,attack=.003)=>this.voice(kind,f,end,len,vol,t+delay,x,attack);
    const tone=(f,v,l,d=0,p=0)=>voice('sine',f,f*.999,l,v,d,p,.006);
    const radio=(notes,root,span=.096,vol=.086)=>{
      voice('noise',2950,1120,.087,.055);
      notes.forEach((n,i)=>{const f=tune(root,n),at=.016+span*i;
        tone(f,vol,.235,at);tone(f*2,vol*.23,.147,at+.003,.16);
      });
    };
    switch(type){
      case 'start':radio([0,7,12],330);break;
      case 'gun':{
        const x=(this.hand*=-1)*.28;
        voice('noise',2830,343,.09,.142,0,x,.001);
        voice('triangle',239,62,.104,.138,0,x,.002);
        voice('noise',4900,1170,.049,.052,.025,-x);break;
      }
      case 'launch':{
        const count=clamp(value|0,1,4);
        for(let i=0;i<count;i++){
          const x=i%2?-.55:.55,delay=i*.057;
          voice('noise',417,3850,.53,.24,delay,x,.026);
          voice('sine',605,109,.57,.061,delay+.018,x,.022);
          voice('triangle',154,41,.22,.172,delay,x);
        }
        break;
      }
      case 'hit':voice('noise',4850,1160,.085,.065);voice('sine',1124,650,.065,.031);break;
      case 'kill':tone(value>=1000?1320:990,.05,.135,.064);break;
      case 'lock':tone(1210,.072,.085);tone(1815,.052,.107,.066);break;
      case 'warning':voice('triangle',705,440,.143,.098);voice('triangle',705,440,.146,.143,.147);break;
      case 'boom':{
        const k=clamp(value||1,.7,2.6),scale=Math.sqrt(k),x=Math.random()*.9-.45;
        voice('noise',2160,132,.7*scale,.38,0,x);
        voice('sine',153,33,.64*scale,.305,.006,x,.007);
        voice('noise',282,66,.97*scale,.51,.045,-x,.035);
        voice('noise',5680,410,.41*scale,.16,.08,x);
        if(k>1.8){voice('triangle',98,36,1.34,.22,.22);voice('noise',1221,120,1.42,.41,.23,-x)}
        break;
      }
      case 'near':voice('noise',2950,155,.357,.18,0,-.61,.049);voice('noise',1167,185,.31,.14,.068,.59,.05);break;
      case 'evade':
        voice('noise',213,2310,.61,.21,0,-.63,.17);
        voice('noise',2010,248,.59,.17,.29,.61,.094);
        voice('sine',476,132,.48,.043,.081,.24,.147);break;
      case 'hurt':
        voice('noise',1340,149,.48,.36);voice('triangle',247,53,.44,.244);
        tone(329,.102,.18,.075);tone(246,.085,.22,.234);break;
      case 'repair':radio([7,12,16],392,.066,.068);break;
      case 'boss':case 'rage':
        radio([0,-1,-7],type==='boss'?370:493,.142,.134);
        voice('triangle',91,48,1.02,.19,.118);break;
      case 'dead':radio([3,0,-2,-7],247,.201,.137);break;
      case 'clear':radio([0,7,12,15,19],277,.112,.117);break;
      case 'win':radio([0,4,7,12,16,19,24],294,.14,.129);break;
    }
  }
}
window.AirSound=AirSound;
})();
