// SPDX-License-Identifier: GPL-2.0-only
'use strict';
const assert=require('node:assert/strict'),create=require('./angler.js');
let seed=7;
const s=create(()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296));
function until(phase){
 for(let i=0;i<600&&s.phase!==phase;i++)s.tick(.05);
 assert.equal(s.phase,phase,s.message);
}
assert(!s.cast(NaN,330));
s.power=2;assert(s.cast(0,480));assert.equal(s.x,180);assert.equal(s.y,395);
assert(!s.cast(500,300));assert(!s.net());assert(!s.strike());
until('nibble');assert(!s.strike());assert.equal(s.phase,'lost');
s.reset();s.cast(380,280);s.tick(60);assert.equal(s.phase,'lost');
s.drag=2;for(const held of [true,false]){
 s.reset();s.cast(480,300);until('bite');assert(s.strike());assert(!s.net());
 s.tick(9,held);assert.equal(s.phase,'lost');assert.match(s.message,held?/끊어|몸부림/:/느슨/);
}
const species=new Set(),styles=new Set();
for(const night of [false,true]){
 s.reset();s.night=night;s.depth=5;s.spot=0;s.cast(180,395);
 until("wait");s.tick(.08);
 assert(s.wind>0&&s.bottom>=.6&&s.bottom<5&&s.level>0&&s.level<s.bottom);
 const start=s.wind;
 s.tick(.75);assert.notEqual(start,s.wind);
 until('nibble');assert.equal(s.level,s.bottom);
}
for(let i=0;i<648;i++){
 Object.assign(s,{spot:i%4,night:!!(i%8>=4),bait:Math.floor(i/8)%3,
  hook:Math.floor(i/24)%3,line:Math.floor(i/72)%3,sinker:Math.floor(i/216)%3,power:i%3,drag:Math.floor(i/3)%3});
 s.reset();assert.equal(s.spot,i%4);assert.equal(s.length,0);
 assert.equal(s.dip,0);assert.equal(s.elapsed,0);
 s.cast(180+i%600,242+i%154);until('nibble');
 assert(s.biteStyle&&s.level===s.bottom&&s.settled);assert.equal(s.dip,0);assert.doesNotMatch(s.message,/찌/);
 styles.add(s.biteStyle);
 let lo=0,hi=0;
 for(let j=0;j<16;j++){s.tick(.05);lo=Math.min(lo,s.tip);hi=Math.max(hi,s.tip);assert.equal(s.dip,0)}
 assert(hi-lo>0.5);
 until('bite');assert.match(s.message,/챔질/);s.tick(.55);
 assert(s.tip>9&&s.tip<=31);
 assert.equal(s.dip,0);assert(s.strike());
 assert.equal(s.tip,0);
 assert(s.length>0&&s.weight>0);species.add(s.fish);
 let reel=true;
 for(let n=0;n<500&&s.remaining>15;n++){
  assert.equal(s.phase,'fight');if(s.tension>(s.drag?72:46))reel=false;if(s.tension<34)reel=true;
  s.tick(.05,reel);
  assert(s.pull>0&&s.pull<=1&&s.level>=0&&s.level<=s.bottom);
 }
 assert(s.net());assert.equal(s.phase,'landed');assert(!s.net());s.tick(90);assert.equal(s.phase,'landed');
}
assert.equal(species.size,8);assert.equal(styles.size,8);
console.log('PASS angler: 648 setups, 8 species and bite patterns, depth, wind, early/late strike, slack, overload and net');

assert.equal(s.method,0);
// A reel never consults pole settings. A pole never consults reel settings.
for(const mode of [0,1]){
 const a=create(()=>.475),b=create(()=>.475);
 a.method=b.method=mode;
 for(const k of mode?['drag','sinker','power']:['depth','float','poleLength']){
  Object.defineProperty(b,k,{get(){throw Error('cross-rig read '+k)}})
 }
 for(const v of [a,b])v.cast(180,242);
 for(let i=0;i<300;i++){
  if(a.phase==='bite'){assert(a.strike());assert(b.strike())}
  for(const v of [a,b])v.tick(.05,i%10<5);
  for(const k of ['x','y','phase','tension','distance','remaining','level','dip','tip','fish','message'])assert.equal(a[k],b[k]);
 }
}
for(const [method,key,reach] of [[0,'power',[24,42,60]],[1,'poleLength',[4,5.5,7]]]){
 for(let i=0;i<3;i++){
  const a=create(()=>.65);a.method=method;a[key]=i;a.cast(180,242);
  assert(a.distance<=reach[i]);assert(Math.abs(a.distance-reach[i])<3);
  const x=a.x,y=a.y;
  a.reset();a.cast(x,y);assert.equal(x,a.x);assert.equal(y,a.y);
 }
}
s.drag=0;s.reset();s.cast(210,295);until('bite');assert(s.strike());
for(let i=0;i<180&&!s.run;i++)s.tick(.02,true);
assert(s.run);const beforeRun=s.distance;s.tick(.1,true);assert(s.distance>beforeRun);
s.drag=2;s.tick(.04,true);assert(!s.run);
s.reset();assert(!s.run&&s.tip===0&&s.distance===0);
console.log('PASS equipment isolation, repeat cast, live drag, line payout and distance limits');
s.method=1;s.reset();
assert(s.cast(180,242)&&s.shortCast);
assert(Math.abs(Math.hypot((s.x-800)/330,(s.y-352)/96)-1)<1e-9);
s.reset();assert(s.cast(640,330)&&!s.shortCast);
assert.equal(s.x,640);assert.equal(s.y,330);
until('nibble');assert(!s.strike());assert.equal(s.phase,'lost');
for(const held of [true,false]){
 s.reset();s.cast(500,300);until('bite');assert(s.strike());assert(!s.net());
 s.tick(6,held);assert.equal(s.phase,'lost');assert.match(s.message,held?/끊어/:/느슨/);
}
const poleFish=new Set();
for(let i=0;i<648;i++){
 Object.assign(s,{spot:i%4,night:!!(i%8>=4),bait:Math.floor(i/8)%3,
  hook:Math.floor(i/24)%3,line:Math.floor(i/72)%3,float:Math.floor(i/216)%3,depth:.5+i%10*.5});
 s.reset();assert.equal(s.method,1);assert.equal(s.lift,0);assert.equal(s.stamina,1);
 s.poleLength=i%3;s.cast(180+i%520,242+i%154);until('bite');s.tick(.55);assert.equal(s.tip,0);assert(Math.abs(s.dip)>5);assert(s.level===Math.min(s.depth,s.bottom));const lifted=s.dip<0;assert(s.strike());assert.equal(lifted,s.fish==='붕어');
 poleFish.add(s.fish);let raising=true;
 for(let n=0;n<500&&s.remaining>15;n++){
  assert.equal(s.phase,'fight',s.message);assert(!s.message.includes('릴'));
  const before=s.lift,tail=s.tailPhase;
  if(s.tension>70)raising=false;if(s.tension<30)raising=true;
  s.tick(.05,raising);
  assert(raising?s.lift>=before:s.lift<=before);
  assert(s.tailPhase>tail&&s.stamina>=0&&s.stamina<=1&&s.lift>=0&&s.lift<=1);
 }
 assert(s.stamina<.25);assert(s.net());assert.equal(s.phase,'landed');
}
assert.equal(poleFish.size,8);
console.log('PASS fixed-line pole: 648 setups, 8 species, range, spring, fatigue, raising, lowering, slack, overload and net');

// Run the actual dialog handlers, animator and simulation together. Only the
// browser APIs, rendering surface and clock are simulated.
{
 const vm=require('node:vm'),fs=require('node:fs');
 let state,shadow,frame,now=0,stored=null;
 const handlers={},panels=[],fallback=[];
 class Element {
  constructor(tag='div'){
   this.tagName=tag.toUpperCase();this.style={};this.children=[];
   this.classList={toggle(){}};this.hidden=false;this.width=960;
  }
  append(...args){this.children.push(...args)}
  appendChild(el){this.append(el)}
  replaceChildren(){this.children=[]}
  setPointerCapture(){} setAttribute(){} add(){} scrollIntoView(){}
  close(){this.open=false} showModal(){this.open=true} remove(){}
  click(){if(!this.disabled)this.onclick?.({detail:0})}
  getBoundingClientRect(){return {left:0,top:0,width:960,height:480}}
  getContext(){return new Proxy({},{get:()=>()=>{}})}
  attachShadow(){
   const elements={};
   const get=id=>elements[id]??=new Element(id);
   get('book').hidden=get('journal').hidden=true;
   return shadow={getElementById:get,querySelector:get,querySelectorAll:()=>[get('a'),get('b')]}
  }
 }
 const context={
  document:{body:{appendChild(el){panels.push(el)},append(...els){fallback.push(...els)}},createElement:tag=>new Element(tag)},
  window:{addEventListener(k,fn){handlers[k]=fn},removeEventListener(k){delete handlers[k]}},
  localStorage:{getItem(){return stored},setItem(k,v){stored=v}},
  createAngler:()=>state=create(()=>.52),drawLake(){},Option:class{},
  ResizeObserver:class {observe(){}disconnect(){}},
  URLSearchParams,location:{},requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame(){frame=null}
 };
 vm.runInNewContext(fs.readFileSync(require.resolve('./fishing.js'),'utf8'),context);
 const installed={...handlers};
 const enter=()=>context.CityVenueGames.fishing({tile:222,townName:'여울시'}),el=id=>shadow.getElementById(id);
 const event={isPrimary:true,button:0,pointerId:1,clientX:704,clientY:352,preventDefault(){}};
 const down=()=>el('action').onpointerdown(event),up=()=>el('action').onpointerup(event);
 const advance=(n=1)=>{while(n--)frame(now+=50)};
 function catchFish(){
  for(let i=0;state.phase!=='bite'&&i<500;i++)advance();
  assert.equal(state.phase,'bite');down();up();
  assert.equal(state.phase,'fight');
  let held=false;
  for(let i=0;state.remaining>15&&i<900;i++){
   assert.equal(state.phase,'fight',state.message);
   if(!held&&state.tension<42){down();held=true}
   if(held&&state.tension>64){up();held=false}
   advance()
  }
  up();assert(!el('net').disabled);el('net').click();
  assert.equal(state.phase,'landed')
 }
 assert(enter());assert(enter());assert.equal(panels.length,1);
 assert.equal(state.method,1);assert.match(shadow.innerHTML,/id="leave"[^>]*aria-keyshortcuts="Escape">도시로 나가기/);
 assert.match(shadow.innerHTML,/header\{position:sticky;top:0/);
 const key=(type,code)=>{let stopped=0,prevented=0;
  handlers[type]({type,code,stopImmediatePropagation(){stopped++},preventDefault(){prevented++}});
  return [stopped,prevented]
 };
 assert.deepEqual(key('keydown','F1'),[1,0]);assert.equal(state.phase,'ready');
 assert.deepEqual(key('keydown','Space'),[1,1]);assert.deepEqual(key('keyup','Space'),[1,1]);catchFish();
 el('methods').children[0].click();
 assert.equal(state.method,0);
 el('night').click();assert(state.night);
 const power=el('.tools').children[0].children[0];
 power.value=2;power.onchange();
 down();advance(28);assert.match(el('message').textContent,/60.0m/);
 up();assert(Math.abs(state.castDistance-60)<1e-7);
 el('reset').click();
 context.performance={now:()=>now};
 down();now+=1600;advance(1);up();
 assert.equal(state.castDistance,60,'slow frame must not shorten a held cast');
 delete context.performance;
 el('reset').click();down();advance(3);handlers.blur();
 assert.equal(state.phase,'ready');assert(el('launch').hidden);up();
 el('canvas').onpointerdown(event);el('canvas').onpointerup(event);
 assert.equal(state.x,776);const near=state.castDistance;
 const shallow=state.preview(776,352,.25);
 assert.equal(shallow.x,780);assert.equal(shallow.distance,1/3);
 catchFish();assert.equal(JSON.parse(stored).trips.length,2);
 el('leave').click();assert(!panels[0].open);assert(!frame);assert.deepEqual(handlers,installed);
 assert(enter());el('log').click();
 el('journal').children[0].children[1].click();assert.equal(state.method,0);
 down();advance(28);up();assert.equal(state.castDistance,near,'restore near-bank journal coordinates');
 panels.at(-1).oncancel(event);assert(!frame);
 const games=context.CityVenueGames,book=stored;
 let focused=0,toggles=0;
 context.Event=class{constructor(type){this.type=type}};
 context.window.frameElement={dispatchEvent(ev){assert.equal(ev.type,'lakechange');toggles++}};
 context.document.getElementById=id=>id==='canvas'?{focus(){focused++}}:null;
 for(const route of [{tile:222},{tile:222,shortcut:true},{practice:true}]){
  assert(games.fishing(route));assert(games.fishingOpen());
  if(route.practice){
   el('methods').children[0].click();down();advance(3);
   assert(!el('launch').hidden);games.leaveFishing()
  }else if(route.shortcut){
   el('log').click();el('leave').click()
  }else{
   down();up();advance(2);
   assert.deepEqual(key('keydown','Escape'),[1,1])
  }
  assert.equal(games.fishingOpen(),false);assert(!frame);assert(!panels.at(-1).open);
  games.leaveFishing();panels.at(-1).onclose();
  assert.equal(stored,book);assert.equal(context.location.href,undefined);
  assert.deepEqual(handlers,installed);assert.deepEqual(key('keydown','Space'),[0,0]);
 }
 assert.equal(focused,3);assert.equal(toggles,6);
 delete context.window.frameElement;
 console.log('PASS city fishing exits: Escape mid-cast, log, practice, city focus and journal');
 assert(context.CityVenueGames.fishing());el('leave').click();
 assert(context.location.href.includes('town=world_kr'));
 assert.deepEqual(key('keydown','Space'),[0,0]);
 context.location={search:'?returnTab=1'};let closeAttempts=0;
 context.window.close=()=>closeAttempts++;assert(context.CityVenueGames.fishing());el('leave').click();
 assert.equal(closeAttempts,1);assert.equal(context.location.href,undefined);assert.equal(fallback.length,2);
 assert.match(fallback[0].textContent,/기존 도시 게임/);assert.match(fallback[1].href,/town=world_kr/);
 console.log('PASS fishing dialog: two methods, catches, reel range at night, aborted cast, journal reload and return')
}
