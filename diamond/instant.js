'use strict';
// Record the positions and calls the match actually produced. No new
// pitches, random rolls, score writes or input processing during playback.
const InstantReplay=(()=>{
 let current=[],previous=[],effects=[],mode='',frames=[],cursor=-1,playing=false,clock=0,lastTick=0,raf=0;
 const id=n=>document.getElementById(n);
 const maxFrames=1200;
 let recording=typeof structuredClone==='function';
 const controls=id('filmBar');
 const slider=id('filmSeek');
 const active=()=>frames.length>0;
 function reset(){
  current=[];previous=[];effects=[];mode='';frames=[];cursor=-1;
  cancelAnimationFrame(raf);playing=false
 }
 function sound(name,q,pan){
  if(!active()&&effects.length<15)effects.push([name,q,pan])
 }
 function capture(g,energy,kick){
  if(!recording){effects=[];return}
  const state=g.state;
  if(state==='change'||state==='end'||state==='ready'&&mode!=='ready'){
   if(mode==='result'&&current.length)previous=current;
   current=[];mode=state
  }
  if(state==='change'||state==='end'){effects=[];return}
  const prior=current.at(-1);
  if(mode===state&&prior&&!effects.length&&g.time-prior.time<.015)return;
  mode=state;
  // One graph per sample, so a player on the bag is the very same
  // object as the receiver, pivot and active fielder in that sample.
  const {fx,rng,fore,book,log,used,cards,sequence,...visible}=g;
  const arm=g.pitcher;
  visible.book={[arm.name]:book[arm.name]};
  let snap;
  try{snap=Object.setPrototypeOf(structuredClone(visible),Game.prototype)}
  catch(e){
   // Recording is optional. Keep the match playable on unsupported devices.
   recording=false;current=[];effects=[];console.warn('다시보기 기록 중지',e);return
  }
  current.push({time:g.time,state:snap,energy,kick,events:effects});effects=[];
  if(current.length>maxFrames)current.shift();
  if(state==='ready'&&current.length>45)current.shift()
 }
 function menu(){
  const live=current.length>1&&!['ready','charge'].includes(mode);
  id('showPlay').hidden=!live&&!previous.length;
  id('showPlay').textContent=live&&mode!=='result'?'▶ 지금 장면':'▶ 직전 플레이'
 }
 function drawAt(i,withFx=false){
  const index=Math.max(0,Math.min(frames.length-1,i)),rec=frames[index];
  if(!rec)return;
  const old=burst,power=force;
  try{
   burst=rec.energy;force=rec.kick;
   draw(rec.state,0);
  }finally{burst=old;force=power}
  if(withFx)for(let j=cursor+1;j<=index;j++)for(const event of frames[j].events)audioRack.fx(...event);
  cursor=index;slider.value=cursor;
  const stamp=rec.time-frames[0].time;
  id('filmTime').textContent=stamp.toFixed(2)+'초';
  id('filmCall').textContent=rec.state.state==='result'?rec.state.label:
    rec.state.state==='recoil'?'몸에 맞는 공':rec.state.award?rec.state.award:rec.state.picking?'견제':rec.state.stealPlay?'도루':rec.state.pass?'송구':rec.state.field?'수비':
    rec.state.state==='impact'?'타격':rec.state.state==='receive'?'포구':'투구'
 }
 function stop(){
  cancelAnimationFrame(raf);playing=false;
  id('filmPlay').textContent='▶';id('filmPlay').setAttribute('aria-label','재생')
 }
 function tick(now){
  if(!playing||!active())return;
  clock+=Math.min(110,now-lastTick)*.001*Number(id('filmRate').value);lastTick=now;
  let i=cursor;
  while(i<frames.length-1&&frames[i+1].time<=clock)i++;
  if(i!==cursor)drawAt(i,true);
  if(i===frames.length-1)return stop();
  raf=requestAnimationFrame(tick)
 }
 function toggle(){
  if(playing){stop();return}
  if(cursor===frames.length-1)drawAt(0);
  clock=frames[cursor].time;lastTick=performance.now();playing=true;
  id('filmPlay').textContent='Ⅱ';id('filmPlay').setAttribute('aria-label','정지');
  raf=requestAnimationFrame(tick)
 }
 function seek(i){stop();audioRack.stop();drawAt(i)}
 function open(){
  if(!game||!paused||active())return;
  frames=current.length>1&&!['ready','charge'].includes(mode)?current:previous;
  if(!frames.length)return;
  id('pausePanel').hidden=true;document.querySelector('header').hidden=true;
  controls.hidden=false;slider.max=frames.length-1;cursor=-1;
  clearInput();drawAt(0);toggle();id('filmPlay').focus()
 }
 function close(){
  if(!active())return;
  stop();frames=[];cursor=-1;controls.hidden=true;document.querySelector('header').hidden=false;
  clearInput();draw(game,0);pause(true);id('showPlay').focus()
 }
 slider.oninput=()=>seek(+slider.value);
 id('filmPrev').onclick=()=>seek(cursor-1);id('filmNext').onclick=()=>seek(cursor+1);
 id('filmPlay').onclick=toggle;id('filmClose').onclick=close;id('showPlay').onclick=open;
 addEventListener('keydown',e=>{
  if(!active())return;
  e.stopImmediatePropagation();
  if(e.code==='Escape'){e.preventDefault();close();return}
  if(e.target===id('filmRate')||e.code==='Tab')return;
  if(['ArrowLeft','ArrowRight','Space'].includes(e.code)){
   e.preventDefault();
   if(e.code==='Space'){if(!e.repeat)toggle()}else seek(cursor+(e.code==='ArrowLeft'?-1:1))
  }
 },true);
 addEventListener('blur',()=>{if(active())stop()});
 return {capture,reset,menu,sound,active};
})();

