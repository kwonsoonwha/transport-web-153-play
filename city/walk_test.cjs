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
     assert(w.stop(tile));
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
