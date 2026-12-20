// SPDX-License-Identifier: GPL-2.0-only
// Street users are simulated in world space. Drawing and viewport visibility
// never update positions. The native traffic controller approves reservations.
(function (root) {
'use strict';
const {floor, abs, min, max, imul, round} = Math;
// RoadBits order: NW (-y), SW (+x), SE (+y), NE (-x).
const dx=[0,1,0,-1], dy=[-1,0,1,0], degree=[0,1,1,2,1,2,2,3,1,2,2,3,2,3,3,4];
const opposite=i=>(i+2)&3;
const key=(tile,point)=>tile*16+point;
const tileOf=k=>floor(k/16);
const bit=(b,i)=>(b&(1<<i))!==0;
function mix(n){
 n=imul(n^(n>>>16),0x7feb352d);
 n=imul(n^(n>>>15),0x846ca68b);
 return (n^(n>>>16))>>>0;
}
let bays=new Map();
let width=0, tick=0, roads, homes, scan, agents, paint, pending, vehicleLocks, cooldown, entries, changes,footLocks;
function reset(){
 width=0;tick=0;roads=new Map();homes=new Set();scan=null;
 agents=[];paint=new Map();pending=new Map();vehicleLocks=new Map();cooldown=new Map();
 entries=new Map();bays=new Map();changes=0;footLocks=new Set();
}
reset();
function start(w){
 if(width!==w)reset();
 width=w;scan={roads:new Map(),homes:new Set()};
}
function street(tile,bits,town,side=1){
 if(!scan||tile<=0||!(bits&15)||scan.roads.has(tile))return;
 scan.roads.set(tile,{bits:bits&15,town,side:side?1:0});
}
function door(tile){if(scan)scan.homes.add(tile)}
const near=(tile,d)=>tile+dx[d]+width*dy[d];
function connected(tile,d){
 return bit(roads.get(tile)?.bits||0,d)&&bit(roads.get(near(tile,d))?.bits||0,opposite(d));
}
function doorway(tile,d){
 return roads.has(tile)&&!bit(roads.get(tile).bits,d)&&homes.has(near(tile,d));
}
function validTrip(a){
 if(!a.route)return true;
 for(const [tile,bits] of a.route.tiles)if(roads.get(tile)?.bits!==bits)return false;
 return true;
}
function finish(){
 if(!scan)return;
 const old=roads;
 roads=scan.roads;homes=scan.homes;scan=null;
 entries=new Map();bays=new Map();
 const sizes=new Map();
 for(const [tile,r] of roads){
  sizes.set(r.town,(sizes.get(r.town)||0)+1);
  // Public kerb stops can serve shops across a side street without a private driveway.
  if(r.bits===5||r.bits===10){
   if(!bays.has(r.town))bays.set(r.town,[]);
   for(let d=0;d<4;d++)if(!bit(r.bits,d)&&connected(tile,(d+(r.side?1:3))&3))
    bays.get(r.town).push(key(tile,8+d));
  }
  for(let d=0;d<4;d++)if(doorway(tile,d)){
   let list=entries.get(r.town);
   if(!list)entries.set(r.town,list=[]);
   list.push(key(tile,8+d));
  }
 }
 // Only demolished/changed paths are discarded. Repeated scans do not
 // restart timers, reseed pedestrians, interrupt a crossing or reset a car.
 agents=agents.filter(a=>{
  if(a.route&&validTrip(a))return true;
  if(a.route){release(a);freePath(a);changes++;return false}
  return a.car?parkingDirection(a.at)>=0:doorway(tileOf(a.at),a.at&3);
 });
 const pop=new Map(), cars=new Map(), occupied=new Set();
 for(const a of agents){
  const counts=a.car?cars:pop;
  counts.set(a.town,(counts.get(a.town)||0)+1);
  occupied.add(a.at);
 }
 if(!old.size)tick=0;
 // Distribute the simulation budget among towns instead of exhausting it
 // with the first large city. Give every connected town a share of local traffic.
 const towns=[...new Set([...entries.keys(),...bays.keys()])].sort((x,y)=>mix(x)-mix(y));
 for(let n=0;n<20&&agents.length<512;n++)for(const town of towns){
  if(agents.length>=512)break;
  const car=n%2===0;
  const list=(car?bays:entries).get(town)||[],size=sizes.get(town);
  if(list.length<2)continue;

  const counts=car?cars:pop;
  const limit=car?min(10,2+Math.ceil(size/9),Math.ceil(list.length/2)):min(8,Math.ceil(size/8),Math.ceil(list.length/3));
  let count=counts.get(town)||0;
  if(count>=limit)continue;
  let seed=mix(31+town*73+count*101+(car?179:0)),at;
  for(let j=0;j<list.length;j++){
   let k=list[(seed+j)%list.length];
   if(occupied.has(k))continue;
   if(car&&parkingDirection(k)<0)continue;
   at=k;break;
  }
  if(at===undefined)continue;
  occupied.add(at);counts.set(town,count+1);
  const fleet=[4,12+town%3,20+town%2,mix(town)%12,30,4,12+mix(town)%8,20+mix(town)%12,5,8];
  let type=car?fleet[count]: (mix(town+17)+5*count)%8;
  agents.push({town,car,at,type,seed,serial:0,route:null,age:0,queued:0,
   sleep:car?seed%12:seed%58,pace:car?(type>=12 ? 1.05 : 1.25):[1.12,1,.84,.9,1.15,1.08,.75,.83][type],
   pad:car?0:4+4*(seed%2),step:0,left:0});
 }
 rebuild();
}
// Each street tile contains four pavement corners, four side midpoints and
// up to four gates. Only a marked junction permits crossing a traffic lane.
function follow(node,visit){
 const t=tileOf(node),p=node&15,d=p&3,r=roads.get(t);
 if(!r)return;
 if(p>=8){visit(key(t,4+d));return}
 if(p>=4){
  visit(key(t,d));visit(key(t,(d+1)&3));
  if(doorway(t,d))visit(key(t,d+8));
  return;
 }
 for(const side of [d,(d+3)&3]){
  if(!bit(r.bits,side)){visit(key(t,4+side));continue}
  if(degree[r.bits]>=3)visit(key(t,side===d?(d+1)&3:(d+3)&3));
  if(connected(t,side))visit(key(near(t,side),side===d?(side+3)&3:(side+2)&3));
 }
}
function coords(node,pad){
 let t=tileOf(node),p=node&15,d=p&3;
 let x=t%width*64,y=floor(t/width)*64;
 if(p<4)return [x+(d===1||d===2?64-pad:pad),y+(d>=2?64-pad:pad)];
 let out=p<8?32-pad:31;
 return [x+32+out*dx[d],y+32+out*dy[d]];
}
function footTrip(a){
 if(footLocks.has(a.at))return;
 const queue=[a.at],back=new Map([[a.at,-1]]),depth=new Map([[a.at,0]]);
 const destinations=[];
 const source=near(tileOf(a.at),a.at&3);
 for(let i=0;i<queue.length&&i<220;i++){
  let p=queue[i],distance=depth.get(p);
  if((p&15)>=8&&near(tileOf(p),p&3)!==source){destinations.push(p);continue}
  if(distance>=30)continue;
  follow(p,q=>{if(!back.has(q)&&!footLocks.has(q)){back.set(q,p);depth.set(q,distance+1);queue.push(q)}});
 }
 if(!destinations.length)return;
 let target=destinations[mix(a.seed+13*a.serial)%destinations.length];
 if(destinations.length>1&&target===a.previous)target=destinations[(destinations.indexOf(target)+1)%destinations.length];
 const path=[];
 for(let k=target;k!==-1;k=back.get(k))path.push(k);
 path.reverse();
 const tiles=new Map(),points=path.map((k,j)=>{
  let t=tileOf(k),prev=path[j-1];tiles.set(t,roads.get(t).bits);
  const [x,y]=coords(k,a.pad);
  const cross=j>0&&tileOf(prev)===t&&(prev&15)<4&&(k&15)<4;
  return {x,y,cross:cross?t:0};
 });
 return {points,tiles,target,locks:path};
}
// Native right-hand traffic uses x=9 moving SE and y=9 moving NE.
// Left-hand traffic mirrors those lanes at 5, as in roadveh_movement.h.
function parkingDirection(k){
 const r=roads.get(tileOf(k)),d=k&3;
 if(!r||![5,10].includes(r.bits)||bit(r.bits,d))return -1;
 return (d+(r.side?1:3))&3;
}
function carTrip(a){
 const t=tileOf(a.at),dir=parkingDirection(a.at);
 if(dir<0||footLocks.has(a.at)||footLocks.has(a.at-4))return;
 const candidates=[],todo=[{path:[t],dir}],side=roads.get(t).side;
 // Reserve a short complete corridor atomically. Cars never wait inside an
 // intersection for downstream space and cannot hold each other in a cycle.
 for(let j=0;j<todo.length&&j<75;j++){
  const item=todo[j],d=item.dir,tiles=item.path,u=tiles.at(-1),v=near(u,d);
  if(!connected(u,d)||tiles.includes(v)||roads.get(v).side!==side)continue;
  let route=tiles.concat(v),r=roads.get(v);
  let drop=(d+(side?3:1))&3;
  if(route.length>=2&&[5,10].includes(r.bits)&&!vehicleLocks.has(v)&&
    !footLocks.has(key(v,8+drop))&&!footLocks.has(key(v,4+drop))){
   candidates.push({path:route,target:key(v,8+drop)});
  }
  if(route.length>=6)continue;
  for(let b=0;b<4;b++)if(b!==opposite(d)&&connected(v,b))todo.push({path:route,dir:b});
 }
 if(!candidates.length)return;
 // Prefer longer through trips for buses and building deliveries for trucks.
 const preferred=candidates.filter(c=>a.type>=12&&a.type<20?c.path.length>=4:doorway(tileOf(c.target),c.target&3));
 const choices=preferred.length?preferred:candidates;
 const {path,target}=choices[mix(a.seed+17*a.serial)%choices.length];
 let points=[],tiles=new Map();
 const exits=path.slice(1).map((v,i)=>dx.findIndex((x,d)=>near(path[i],d)===v));
 // World X grows to the south-west. For a SW-bound driver, the right
 // kerb lies at low Y. For a NW-bound driver it lies at low X.
 const lateral=d=>(side?[5,5,9,9]:[9,9,5,5])[d];
 for(let i=0;i<path.length;i++){
  let u=path[i],X=(u%width)*16,Y=floor(u/width)*16;
  tiles.set(u,roads.get(u).bits);
  const enter=exits[max(0,i-1)],leave=exits[min(i,exits.length-1)];
  const P=(d,f)=>[X+(dx[d]?7.5+dx[d]*f:lateral(d)),Y+(dy[d]?7.5+dy[d]*f:lateral(d))];
  const start=i===0?[X+7.5+dx[a.at&3]*6.5,Y+7.5+dy[a.at&3]*6.5]:P(enter,-8);
  const end=i===path.length-1?[X+7.5+dx[target&3]*6.5,Y+7.5+dy[target&3]*6.5]:P(leave,8);
  const mid=enter===leave?P(enter,i===0?3:i===path.length-1?-3:0):
    [dx[enter]?X+lateral(leave):X+lateral(enter),dy[enter]?Y+lateral(leave):Y+lateral(enter)];
  const length=i===0||i===path.length-1?8:16;
  for(let j=i===0?0:1;j<=length;j++){
   let f=j/length,r=1-f;
   let x=start[0]*r*r+2*mid[0]*r*f+end[0]*f*f;
   let y=start[1]*r*r+2*mid[1]*r*f+end[1]*f*f;
   let angle=Math.atan2((end[1]-mid[1])*f+(mid[1]-start[1])*r,(end[0]-mid[0])*f+(mid[0]-start[0])*r);
   points.push({x:round(x),y:round(y),dir:(round(5-angle*4/Math.PI)+8)%8,index:i});
  }
 }
 return {points,target,tiles,path,locks:[a.at,a.at-4,target,target-4]};
}
function freePath(a){
 for(const node of a.route.locks)footLocks.delete(node);
}
function release(a){
 if(!a.held)return;
 for(const tile of a.held)if(vehicleLocks.get(tile)===a){
  vehicleLocks.delete(tile);cooldown.set(tile,tick+12);
 }
 a.held=null;
}
function arrive(a){
 release(a);freePath(a);a.previous=a.at;a.at=a.route.target;a.route=null;a.serial++;
 a.sleep=a.car?12+mix(a.seed+a.serial)%25:52+mix(a.seed+a.serial)%116;a.queued=0;a.age=0;
}
function request(a,tiles){
 if(!a.queued)a.queued=tick;
 if(pending.size+tiles.length>32)return;
 for(const tile of tiles)if(vehicleLocks.has(tile)||pending.has(tile)||(cooldown.get(tile)||0)>tick)return;
 const bundle={a,tiles,left:tiles.length};
 for(const tile of tiles)pending.set(tile,bundle);
}
function permit(tile){
 let bundle=pending.get(tile);if(!bundle)return;
 pending.delete(tile);
 if(--bundle.left)return;
 const {a,tiles}=bundle;
 if(!a.route)return;
 a.held=new Set(tiles);a.queued=0;
 for(let t of tiles)vehicleLocks.set(t,a);
}
function stop(tile){return vehicleLocks.has(tile)}
function updateFoot(a){
 const points=a.route.points,b=points[a.i+1];
 if(!b){arrive(a);return}
 if(b.cross&&!a.held){
  // A continuous traffic stream may close a crossing. Turn back along the
  // actual path to the last entrance rather than jumping to another road.
  if(a.queued&&tick-a.queued>165&&a.route.target!==a.at){
   const back=[];
   for(let j=a.i;j>=0;j--)back.push({...points[j],cross:j===a.i?0:points[j+1].cross});
   a.route.points=back;a.i=0;a.queued=0;a.route.target=a.at;
   return;
  }
  request(a,[b.cross]);a.moving=false;return;
 }
 let x=Math.sign(b.x-a.x),y=Math.sign(b.y-a.y);
 a.dir=x>0?1:x<0?3:y>0?0:2;
 a.left+=a.pace;
 const amount=min(floor(a.left),abs(b.x-a.x)+abs(b.y-a.y));
 a.left-=floor(a.left);
 a.moving=true;
 a.x+=amount*x;a.y+=amount*y;a.step+=amount;
 if(a.x===b.x&&a.y===b.y){
  a.i++;if(b.cross)release(a);
  if(a.i===points.length-1)arrive(a);
 }
}
function updateCar(a){
 const route=a.route;
 if(!a.held){
  if(a.queued&&tick-a.queued>95){freePath(a);a.route=null;a.queued=0;a.sleep=40;a.serial++;return}
  request(a,route.path);return;
 }
 let p=route.points[a.i];
 if(!p){arrive(a);return}
 a.age++;
 const remaining=route.points.length-a.i;
 if(remaining===1 && a.type>=12 && (a.dwell=(a.dwell||0)+1)<=8)return;
 const speed=min(a.pace,.37+a.age*.12,.31+remaining*.1);
 a.left+=speed;
 a.i+=floor(a.left);a.left-=floor(a.left);
 if(a.i>=route.points.length){arrive(a);return}
 p=route.points[a.i];
 // Let native traffic back in once the rear of the car has cleared a tile.
 for(let i=0;i<p.index-1;i++){
  const tile=route.path[i];
  if(a.held.delete(tile)){vehicleLocks.delete(tile);cooldown.set(tile,tick+10)}
 }
}
function rebuild(){
 paint.clear();
 for(const a of agents){
  if(!a.route)continue;
  let x,y,code;
  if(a.car){
   if(!a.held)continue;
   let p=a.route.points[a.i];x=p.x;y=p.y;
   code=1024+a.type*24+p.dir*3+(a.age<1||a.dwell?0:1+(a.i&1));
  }else{
   let dir=a.dir||0;
   x=dir===3?Math.ceil(a.x/4):floor(a.x/4);
   y=dir===2?Math.ceil(a.y/4):floor(a.y/4);
   const sub=dir===3?x*4-a.x:dir===2?y*4-a.y:dir===1?a.x-x*4:a.y-y*4;
   let frame=a.moving?floor(a.step/2)%8:0;
   code=(a.type*4+dir)*32+frame*4+sub;
  }
  let t=floor(y/16)*width+floor(x/16);
  if(!roads.has(t))continue;
  let list=paint.get(t);if(!list)paint.set(t,list=[]);
  list.push(x&15,y&15,code);
 }
}
function step(ptr,heap){
 tick++;pending.clear();
 for(let [t,until] of cooldown)if(tick>=until)cooldown.delete(t);
 if(!agents.length)return 0;
 let planned=0;
 for(let j=0;j<agents.length;j++){
  const a=agents[(j+tick)%agents.length];
  if(a.sleep>0){a.sleep--;continue}
  if(!a.route){
   if(planned>=4)continue;planned++;
   let r=a.car?carTrip(a):footTrip(a);
   if(!r){
    // A car parked at the end of a one-way itinerary stays at that address.
    // A later trip may originate at another driveway with a different driver.
    if(a.car){
     const list=bays.get(a.town)||[],seed=mix(a.seed+tick);
     for(let i=0;i<list.length;i++){
      let at=list[(seed+i)%list.length];
      if(at===a.at||parkingDirection(at)<0||footLocks.has(at))continue;
      if(!carTrip({...a,at}))continue;
      a.at=at;a.seed=seed;break;
     }
    }
    a.sleep=a.car?5+mix(a.seed+tick)%12:50+mix(a.seed+tick)%80;continue
   }
   for(const node of r.locks)footLocks.add(node);
   a.route=r;a.dwell=0;a.i=0;a.x=r.points[0].x;a.y=r.points[0].y;a.left=0;a.age=0;
  }
  if(a.car)updateCar(a);else updateFoot(a);
 }
 rebuild();
 let i=ptr>>2;
 for(let tile of pending.keys())heap[i++]=tile;
 return pending.size;
}
function draw(tile,ptr,heap){
 let list=paint.get(tile);if(!list)return 0;
 const n=min(36,list.length);
 for(let i=0;i<n;i++)heap[(ptr>>2)+i]=list[i];
 return n/3;
}
const walk={start,street,door,finish,step,permit,stop,draw,reset};
if(root.City)root.City.walk=walk;
if(typeof module!=='undefined'&&module.exports)module.exports={...walk,inspect:()=>({agents,roads,paint,tick,vehicleLocks,changes})};
})(globalThis);
