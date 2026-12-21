// SPDX-License-Identifier: GPL-2.0-only
const assert=require('node:assert/strict');
const w=require('./walk.js');
const heap=new Int32Array(48),ptr=16;
const off=ptr/4;
function frame(grant=()=>true){
 heap.fill(-1);
 let n=w.step(ptr,heap);
 assert(n>=0&&n<=32);
 let ids=heap.slice(off,off+n);
 assert.equal(heap[off-1],-1);assert.equal(heap[off+n],-1);
 assert.equal(new Set(ids).size,n);
 for(let t of ids){
  assert(w.inspect().roads.has(t));
  assert(!w.stop(t));
  if(grant(t,ids))w.permit(t);
 }
 return ids;
}
function grid(side=1){
 w.start(64);
 for(let x=2;x<=28;x++)for(let y=2;y<=28;y++){
  const bits=(x%4===0?5:0)+(y%4===0?10:0),t=64*y+x;
  if(bits)w.street(t,bits,1,side);else w.door(t);
 }
 w.finish();
}
function avenue(side){
 w.start(64);
 for(let x=2;x<20;x++){
  w.street(320+x,10,3,side);
  w.door(384+x);w.door(256+x);
 }
 w.finish();
}
function stress(side){
 w.reset();grid(side);
 const prior=new Map(),types=new Set(),models=new Set(),times=new Map();
 let crossing=0,driving=0,journeys=0;
 for(let day=0;day<6000;day++){
  if(day%470===0){
   let previous=w.inspect().agents.map(a=>[a,a.route,a.x,a.y,a.i]);
   grid(side);
   const scan=w.inspect();
   assert.equal(scan.changes,0);
   for(let [a,r,x,y,i] of previous){
    assert(scan.agents.includes(a));assert.equal(r,a.route);
    assert.equal(x,a.x);assert.equal(y,a.y);assert.equal(i,a.i);
   }
  }
  frame((tile)=>((tile+day)%13!==0));
  const {paint,roads,vehicleLocks,agents,tick}=w.inspect();
  for(let [tile,a] of vehicleLocks){
   assert(w.stop(tile));assert(a.held.has(tile));
   if(!a.car){
    assert([7,11,13,14,15].includes(roads.get(tile).bits));
    crossing++;
   }else driving++;
   let prev=times.get(tile);
   if(!prev||prev.last!==day-1)prev={first:day};
   prev.last=day;times.set(tile,prev);
   assert(day-prev.first<110,'street clearance timeout');
  }
  for(let a of agents){
   let b=prior.get(a);
   if(a.route&&b&&b.route===a.route){
    if(a.car){
     let p=a.route.points[a.i],q=a.route.points[b.i];
     assert(Math.hypot(p.x-q.x,p.y-q.y)<=4,'displaced car');
    }else{
     assert(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<=2,'displaced pedestrian');
    }
   }
   if(b?.route&&!a.route)journeys++;
   prior.set(a,{route:a.route,x:a.x,y:a.y,i:a.i});
  }
  for(let [tile,list] of paint){
   heap.fill(-1);let n=w.draw(tile,ptr,heap);
   assert(n<=12);assert.equal(n*3,list.length);
   assert.equal(heap[off-1],-1);assert.equal(heap[off+n*3],-1);
   let locations=new Set();
   for(let j=off;j<off+n*3;j+=3){
    let x=heap[j],y=heap[j+1],code=heap[j+2];
    assert(x>=0&&x<16&&y>=0&&y<16);
    assert(code>=0&&code<1792);
    let pos=x*16+y;
    assert(!locations.has(pos),'overlapping street users');locations.add(pos);
    if(code>=1024){
     // Parked cars remain visible but do not obstruct the traffic lane.
     if((code-1024)%3!==0)assert(w.stop(tile));
     models.add(Math.floor((code-1024)/24));
    }else types.add(Math.floor(code/128));
   }
   w.draw(tile,ptr,heap);assert.equal(tick,w.inspect().tick);
  }
 }
 assert.equal(types.size,8);assert(models.has(4));assert([...models].some(x=>x>=12&&x<20));assert([...models].some(x=>x>=20));
 assert(crossing>0&&driving>0&&journeys>20);
 console.log('PASS',side?'right':'left','drive, 6000 steps,',journeys,'trips,',types.size,'pedestrian types,',models.size,'car types');
}
stress(0);stress(1);
for(let side of [0,1]){
 w.reset();avenue(side);
 let lanes=0;
 for(let i=0;i<2400;i++){
  frame();
  for(let a of w.inspect().agents)if(a.car&&a.held){
   let route=a.route,p=route.points[a.i];
   if(p.index===0||p.index===route.path.length-1)continue;
   let sw=route.path[1]>route.path[0];
   assert.equal(p.dir,sw?5:1);
   assert.equal(p.y%16,sw===!!side?5:9);lanes++;
  }
 }
 assert(lanes>0);
}
// A single occupied road tile denies the whole private trip. No partial lock
// must stop a real vehicle when even one tile of a route is unsafe.
w.reset();avenue(1);
let denied=0;
for(let i=0;i<900;i++){
 // Each application is atomic even when several routes share the same tick.
 let ids=frame(tile=>!w.inspect().agents.some(a=>a.car&&a.route?.path.at(-1)===tile));
 if(ids.length>1)denied++;
 assert.equal(w.inspect().vehicleLocks.size,0);
}
assert(denied>0);
for(let i=0;i<1200&&!w.inspect().vehicleLocks.size;i++)frame();
assert(w.inspect().vehicleLocks.size>0);
let locked=[...w.inspect().vehicleLocks.keys()];
w.start(64);w.finish();
for(let tile of locked)assert(!w.stop(tile));
assert.equal(w.inspect().agents.length,0);
w.reset();
assert.equal(frame().length,0);
console.log('PASS lane positions, partial clearance, demolition, reset and empty world');

// Two independently populated towns with one long rural connector.
function corridor(side,connected=true){
 w.start(128);
 for(let x=3;x<=87;x++){
  if(!connected&&x===42)continue;
  const town=x<=11?0:x>=79?1:-1;
  w.street(640+x,10,town,side);
  if(town>=0)w.door(768+x);
 }
 w.finish();
}
function cars(){
 const list=[];
 for(const [tile,items] of w.inspect().paint)for(let i=0;i<items.length;i+=3){
  if(items[i+2]>=1024)list.push([tile,items[i],items[i+1],Math.floor((items[i+2]-1024)/24)]);
 }
 return w.inspect().agents.filter(a=>a.car).map(a=>{
  const {x,y}=a.pose;
  const i=list.findIndex(([tile,bx,by,model])=>model===a.type&&tile===Math.floor(y/16)*128+Math.floor(x/16)&&bx===(x&15)&&by===(y&15));
  assert(i>=0,'visible vehicle missing from tile');
  return list.splice(i,1)[0];
 });
}
for(let side of [0,1]){
 w.reset();corridor(side);
 let fleet=w.inspect().agents.filter(a=>a.car);
 assert.equal(fleet.length,6);
 const first=cars();
 for(let j=0;j<250;j++){
  frame(()=>false);
  assert.deepEqual(cars(),first,'parked cars moved without road clearance');
 }
 let previous=first,trips=new Set(),restored=false,departures=0,through=0;
 for(let j=0;j<9000;j++){
  if(j%250===0)corridor(side);
  frame();
  const now=cars(),snapshot=w.inspect();
  for(const a of fleet){
   if(a.route?.via)through++;
   assert((a.held?.size||0)<=10,'a single vehicle monopolised the intercity road');
  }
  assert.equal(now.length,fleet.length,'car disappeared');
  now.forEach(([tile,x,y,type],i)=>{
   let [last,lx,ly,model]=previous[i];
   assert.equal(type,model);
   assert(Math.hypot((tile-last)*16+x-lx,y-ly)<=4,'vehicle teleported across journey boundaries');
   let town=snapshot.roads.get(tile).town;
   if(town>=0&&town!==fleet[i].town)trips.add(fleet[i].seed);
   if(town===-1)departures++;
  });
  previous=now;
  if(!restored&&departures>70){
   let saved=JSON.parse(JSON.stringify(w.save()));
   w.reset();w.load(saved);corridor(side);
   assert.deepEqual(cars(),now,'load changed traffic position or model');
   fleet=w.inspect().agents.filter(a=>a.car);
   restored=true;
  }
 }
 assert(restored&&trips.size>=2,'intercity journeys did not complete');
 assert(through>100,'intercity traffic stopped at every permit boundary');
 console.log('PASS persistent traffic,',side?'right':'left','drive,',trips.size,'distinct intercity vehicles, in-transit save/restore');
 w.reset();corridor(side,false);
 for(let j=0;j<900;j++){
  frame();
  // Outlying stretches are destinations now, but the gap must remain impassable.
  const local=w.inspect().agents.filter(a=>a.car);
  assert(cars().every(([tile],i)=>local[i].town===0?tile<682:tile>682),'car crossed missing road');
 }
}

for(const side of [0,1]){
 w.reset();
 const survey=(spur=0)=>{
  w.start(128);
  for(let x=643;x<=679;x++)w.street(x,x===spur?14:10,0,side);
  if(spur)for(let j=1;j<=14;j++)w.street(spur+j*128,5,-1,side);
  w.finish()
 };
 survey();
 const fleet=w.inspect().agents.filter(a=>a.car),junction=Math.floor(fleet[1].at/16);
 const ids=fleet.map(a=>a.seed);
 assert(!w.dirty());w.draw(junction+128,ptr,heap);assert(w.dirty());
 survey(junction);assert(!w.dirty());
 let far=0,moved=false;
 for(let i=0;i<3200;i++){
  if(i%160===0)survey(junction);
  frame();
  const now=w.inspect().agents.filter(a=>a.car);
  assert.deepEqual(now.map(a=>a.seed),ids);
  if(now[1].at!==fleet[1].previous&&Math.floor(now[1].at/16)!==junction)moved=true;
  for(const a of now)far=Math.max(far,Math.floor(a.pose.y/16)-5);
 }
 assert(moved);assert(far>=8,'new road was ignored: '+far);
 console.log('PASS new T-junction, permanent car identities, outlying road traversed',far);
}

// A freshly built local driveway must not orphan a connected attraction.
w.reset();
for(const link of [false,true,false]){
 w.start(64);
 for(let x=6;x<=17;x++)w.street(12*64+x,x===10&&link?11:10,0);
 w.street(10*64+10,link?6:2,0);w.street(10*64+11,8,0);
 if(link)w.street(11*64+10,5,0);
 w.door(13*64+15);w.door(9*64+10);w.finish();
 const access=w.access(10,10);
 assert(access.has(13*64+15));
 assert.equal(access.has(9*64+10),link);
}
console.log('PASS central road keeps access when disconnected spur is added or removed');

// Cross a bridge longer than the native 32-tile permit queue. A separate
// surface street threads underneath, without becoming a ramp or a shortcut.
for(const side of [0,1])for(const step of [1,128]){
 w.reset();
 const pos=i=>128*9+9+step*i,first=pos(8),last=pos(53),mid=pos(30);
 const survey=(linked=true)=>{
  w.start(128);
  for(let i=0;i<=61;i++)if(i<8||i>53)
   w.street(pos(i),step===1?10:5,i<8?0:1,side,i===7||i===54);
  const perpendicular=step===1?128:1;
  for(let i=-5;i<=5;i++)w.street(mid+i*perpendicular,step===1?5:10,2,side);
  if(linked)w.bridge(last,first,side);
  w.door(pos(59)+perpendicular);w.finish();
 };
 survey(false);assert(!w.access(9,9).has(pos(59)+(step===1?128:1)));
 survey();assert(w.access(9,9).has(pos(59)+(step===1?128:1)));
 assert(w.inspect().roads.get(mid).dest.every(d=>d.town===2));
 for(let i=0;i<130;i++){
  frame(t=>t!==last);
  assert(!w.stop(first),'occupied span granted without far ramp clearance');
 }
 let restored=false,passed=false,seen=new Set(),prev=new Map(),deckFrames=0;
 let lastPose=null,speedSamples=0;
 for(let i=0;i<3500;i++){
  if(i%125===0)survey();
  frame();
  let onDeck=0;
  for(const a of w.inspect().agents){
   if(!a.car||a.town===2)continue;
   const {x,y}=a.pose,t=Math.floor(y/16)*128+Math.floor(x/16);
   const old=prev.get(a.seed);
   if(old)assert(Math.hypot(x-old.x,y-old.y)<=4,'vehicle jumped over bridge edge');
   prev.set(a.seed,{x,y});
   assert.notEqual(Math.floor(a.at/16),first);
   assert.notEqual(Math.floor(a.at/16),last);
   if(t>first&&t<last){
    assert.equal(++onDeck,1,'second vehicle admitted while bridge still occupied');
    assert(w.stop(first)&&w.stop(last));
    if(lastPose&&lastPose.seed===a.seed&&lastPose.epoch===restored&&lastPose.tick===i-1){
     assert.equal(a.pose.dir,lastPose.dir);
     if(lastPose.dir===1||lastPose.dir===7)assert(x<=lastPose.x&&y<=lastPose.y);
     else assert(x>=lastPose.x&&y>=lastPose.y);
     const speed=Math.hypot(x-lastPose.x,y-lastPose.y);
     assert(speed>=1&&speed<=2,'jerk, stall or teleport on bridge');
     speedSamples++;
    }
    lastPose={seed:a.seed,epoch:restored,tick:i,x,y,dir:a.pose.dir};
    assert(w.draw(t,ptr,heap,true)>0,'missing car on deck');
    if(t!==mid)assert(!w.inspect().paint.has(t),'car duplicated below deck');
    else assert.equal(w.draw(t,ptr,heap),(w.inspect().paint.get(t)?.length||0)/3);
    seen.add(a.seed);deckFrames++;
   }
   if(seen.has(a.seed)&&(a.town===0?t>last:t<first))passed=true;
  }
  if(!restored&&deckFrames>130){
   const poses=()=>w.inspect().agents.filter(a=>a.car).map(a=>[a.seed,a.type,a.pose.x,a.pose.y,a.pose.dir]);
   const data=JSON.parse(JSON.stringify(w.save())),previous=poses();
   w.reset();w.load(data);survey();assert.deepEqual(poses(),previous);
   restored=true;
  }
  if(restored&&passed)break;
 }
 assert(restored&&passed,'crossing failed');
 assert(speedSamples>325,'insufficient uninterrupted deck movement');
 assert(!w.dirty(),'rendering known bridge deck requested a redundant map survey');
 console.log('PASS continuous bridge deck, both ramps locked, restore and underpass isolation',side,step);
}

// A one-span bridge with a missing road half at either approach must remain
// disconnected until the native street survey actually supplies that half.
for(const right of [0,1]){
 w.reset();
 const base=64*10+5,first=base+6,last=base+8;
 function scan(leftBits,rightBits){
  w.start(64);
  for(let i=0;i<=14;i++)if(i<6||i>8)w.street(base+i,i===5?leftBits:i===9?rightBits:10,0,right);
  w.bridge(first,last,right);w.door(base+13+64);w.finish();
 }
 for(const [l,r] of [[8,10],[10,2],[8,2],[10,10]]){
  scan(l,r);
  assert.equal(w.access(5,10).has(base+13+64),l===10&&r===10);
 }
 let outbound=false,inbound=false;
 for(let i=0;i<2400;i++){
  frame();
  if(!w.draw(first+1,ptr,heap,true))continue;
  const heading=Math.floor((heap[off+2]-1024)%24/3);
  if(heading===5)outbound=true;
  if(heading===1)inbound=true;
  if(outbound&&inbound)break;
 }
 assert(outbound&&inbound,'local vehicles failed to use short bridge in both directions');
 console.log('PASS half-tile approach checks and short local bridge in both directions',right);
}

// A long bridge may be short in the permit graph. It must not incorrectly
// rank a distant town ahead of a much closer overland destination.
w.reset();
{
 const pos=x=>128*6+x, first=pos(22), last=pos(99);
 let calls=0;
 globalThis.CityBridgeReport=(roads,connected,width)=>{
  assert.equal(width,128);
  for(const t of [first,last]){
   const ramp=roads.get(t);
   assert.equal(ramp.span,t===first?last:first);
   assert(connected(t,ramp.inward));
   assert(connected(t,(ramp.inward+2)&3));
  }
  calls++;
 };
 w.start(128);
 for(let x=4;x<22;x++)w.street(pos(x),10,x<9?0:x>=19?1:-1);
 for(let x=100;x<108;x++)w.street(pos(x),10,2);
 w.bridge(first,last);w.finish();
 delete globalThis.CityBridgeReport;
 assert.equal(calls,1);
 assert.deepEqual(w.inspect().roads.get(pos(21)).dest.map(d=>d.town),[1,0]);
 assert.deepEqual(w.inspect().roads.get(last).dest.map(d=>d.town),[2,1]);
}
console.log('PASS actual bridge lengths used for town routing and complete ramp callback');

// A new attraction cannot be reached across incompatible carriageways.
for(const side of [0,1]){
 const destination=64*11+18;
 for(const bridge of [false,true])for(const change of [true,false]){
  w.start(64);
  for(let x=4;x<=20;x++){
   if(bridge&&x>=11&&x<=13)continue;
   w.street(640+x,10,0,x>=14&&change?1-side:side)
  }
  if(bridge)w.bridge(651,653,side);
  w.door(destination);w.finish();
  assert.equal(w.access(5,10).has(destination),!change)
 }
}
w.reset();w.start(64);
w.street(639,5,0);w.street(575,5,0);
w.door(640);w.door(576);w.finish();
assert.equal(w.inspect().agents.filter(a=>!a.car).length,0,'pedestrians cannot reach the opposite map edge');
console.log('PASS vehicle access matches driving side at bridge ramps and map boundaries');

// Extending the road behind a walker must not reset them to their front door.
for(const side of [0,1]){
 function streetWork(junction){
  w.start(64);
  for(let t=645;t<=651;t++)w.street(t,t===junction?11:10,1,side,true);
  if(junction)w.street(junction-64,4,1,side);
  w.door(709);w.door(715);w.finish()
 }
 w.reset();streetWork();
 const walker=w.inspect().agents.find(a=>!a.car);
 for(let j=0;j<600&&!(walker.route&&walker.i>=7);j++)frame();
 assert(walker.route&&walker.i>=7);
 const pos=[walker.x,walker.y,walker.i],trip=walker.route;
 streetWork(Math.floor(walker.at/16));
 assert(w.inspect().agents.includes(walker),'street extension teleported a pedestrian');
 assert.equal(walker.route,trip);assert.deepEqual([walker.x,walker.y,walker.i],pos);
 for(let j=0;j<600&&walker.route;j++)frame();
 assert.equal(walker.at,trip.target)
}
console.log('PASS pedestrian continues past a new junction behind them');
