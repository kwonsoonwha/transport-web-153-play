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
let bays=new Map(),unknown=new Set(),dirty=false;
let berths=new Set(),restore=null;
let width=0, tick=0, roads, homes, scan, agents, paint, pending, vehicleLocks, cooldown, entries, changes,footLocks;

// Choose the largest connected stretch inside the town centre. A two-tile
// driveway nearer the centre must not steal access from the whole city.
const accessCache=new Map();
// A reciprocal road edge need not carry cars across a change of driving side.
function drivable(tile,d){
 return connected(tile,d)&&roads.get(tile).side===roads.get(hop(tile,d)).side
}
function access(x,y){
 const center=x+y*width;
 if(accessCache.has(center))return accessCache.get(center);
 const result=new Set(),central=new Map(),marked=new Set();
 for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
  const tile=center+i+j*width,d=i*i+j*j;
  if(x+i>=0&&x+i<width&&roads.has(tile))central.set(tile,d);
 }
 let queue=[],nearest=Infinity;
 for(const start of central.keys()){
  if(marked.has(start))continue;
  const nodes=[start];marked.add(start);
  let distance=central.get(start),valid=false;
  for(let i=0;i<nodes.length;i++){
   const tile=nodes[i];distance=min(distance,central.get(tile));
   for(let d=0;d<4;d++){
    if(!drivable(tile,d))continue;
    valid=true;
    const next=hop(tile,d);
    if(central.has(next)&&!marked.has(next)){marked.add(next);nodes.push(next)}
   }
  }
  if(valid&&(nodes.length>queue.length||nodes.length===queue.length&&distance<nearest)){
   queue=nodes;nearest=distance
  }
 }
 const visited=new Set(queue);
 for(let i=0;i<queue.length;i++){
  const tile=queue[i];
  for(let d=0;d<4;d++){
   const next=hop(tile,d);
   if(!roads.get(tile).span&&abs(next%width-tile%width)<=1&&homes.has(next))result.add(next);
   if(!visited.has(next)&&drivable(tile,d)){visited.add(next);queue.push(next)}
  }
 }
 if(accessCache.size>=64)accessCache.clear();
 accessCache.set(center,result);return result
}
function reset(){
 accessCache.clear();
 berths=new Set();restore=null;unknown.clear();dirty=false;
 width=0;tick=0;roads=new Map();homes=new Set();scan=null;
 agents=[];paint=new Map();pending=new Map();vehicleLocks=new Map();cooldown=new Map();
 entries=new Map();bays=new Map();changes=0;footLocks=new Set();
}
reset();
function start(w){
 if(width&&width!==w)reset();
 dirty=false;width=w;scan={roads:new Map(),homes:new Set()};
}
function street(tile,bits,town,side=1,slope=false){
 if(!scan||tile<=0||!(bits&15))return;
 if(scan.roads.has(tile)&&(town<0||scan.roads.get(tile).town>=0))return;
 scan.roads.set(tile,{bits:bits&15,town,side:side?1:0,slope:!!slope});
}
function door(tile){if(scan)scan.homes.add(tile)}
const near=(tile,d)=>tile+dx[d]+width*dy[d];
// Bridge heads form one graph edge. The underlying road keeps its own
// neighbours, reservations and drawing pass, including at grade separations.
const upper=t=>-t-1;
function bridge(a,b,side=1){
 if(!scan||!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<=0||b<=0||a===b)return;
 const x=a%width===b%width?false:floor(a/width)===floor(b/width)?true:null;
 if(x==null)return;
 const dir=x?(a<b?1:3):(a<b?2:0),bits=x?10:5;
 for(const [tile,span,inward] of [[a,b,dir],[b,a,opposite(dir)]]){
  scan.roads.set(tile,{bits,town:-1,side:side?1:0,span,inward});
 }
}
function hop(t,d){
 const r=roads.get(t);
 return r?.inward===d?r.span:near(t,d)
}
function connected(tile,d){
 const r=roads.get(tile);
 if(!r||!bit(r.bits,d))return false;
 const next=hop(tile,d),v=roads.get(next);
 return !!v&&bit(v.bits,opposite(d))&&hop(next,opposite(d))===tile&&
  (r.inward===d||abs(next%width-tile%width)<=1);
}
function doorway(tile,d){
 return roads.has(tile)&&!roads.get(tile).span&&!bit(roads.get(tile).bits,d)&&abs(near(tile,d)%width-tile%width)<=1&&homes.has(near(tile,d));
}
function validTrip(a){
 if(!a.route)return true;
 if(a.car)return validRoadPath(a.route.path);
 // Only remaining pavement edges matter. A junction built behind somebody
 // must not reset them to the front door, even if their old street changed.
 const points=a.route.points;
 for(let i=a.i;i<points.length-1;i++){
  const p=points[i].node,q=points[i+1].node;
  if(!roads.has(tileOf(p))||roads.get(tileOf(p)).span)return false;
  let valid=false;
  follow(p,next=>{if(next===q)valid=true});
  if(!valid)return false
 }
 return true;
}
function validRoadPath(path){
 if(!Array.isArray(path)||path.length<2||path.length>32)return false;
 const r=roads.get(path[0]);
 if(!r||r.span||roads.get(path.at(-1))?.span)return false;
 for(let i=1;i<path.length;i++){
  let from=path[i-1],to=path[i],d=dx.findIndex((_,d)=>hop(from,d)===to);
  if(d<0||!connected(from,d)||roads.get(to).side!==r.side)return false;
 }
 return true;
}
// Multi-source search in units of real road length. Retaining two distinct
// towns at each junction gives the next hop for both outbound and return
// journeys, without doing a map-wide search per car or per frame.
function linkTowns(){
 const queue=[],delayed=new Map();
 let distance=0;
 // A bridge is one permit edge, but pricing it as a single *tile* sends
 // taxis and buses over distant rivers instead of toward nearer towns.
 function offer(tile,town,next){
  let r=roads.get(tile),dest=r.dest??=[];
  if(dest.length===2||dest.some(z=>z.town===town))return;
  dest.push({town,next});queue.push([tile,town]);
 }
 for(const [town,list] of bays)for(const k of list)offer(tileOf(k),town,0);
 let i=0;
 while(i<queue.length||delayed.size){
  const count=queue.length;
  for(;i<count;i++){
   const [tile,town]=queue[i],r=roads.get(tile);
   for(let d=0;d<4;d++)if(connected(tile,d)){
    const v=hop(tile,d),other=roads.get(v);
    if(other.side!==r.side)continue;
    if(v!==r.span){offer(v,town,tile);continue}
    if(other.dest?.some(z=>z.town===town)||other.dest?.length===2)continue;
    const arrival=distance+abs(v-tile)/(dx[d]?1:width);
    if(!delayed.has(arrival))delayed.set(arrival,[]);
    delayed.get(arrival).push([v,town,tile]);
   }
  }
  distance++;
  if(delayed.has(distance)){
   for(const item of delayed.get(distance))offer(...item);
   delayed.delete(distance);
  }
 }
}
function finish(){
 if(!scan)return;
 accessCache.clear();const old=roads;
 roads=scan.roads;homes=scan.homes;scan=null;
 globalThis.CityBridgeReport?.(roads, connected, width);
 entries=new Map();bays=new Map();
 const sizes=new Map();
 for(const [tile,r] of roads){
  unknown.delete(tile);
  const before=old.get(tile);
  r.fresh=old.size&&!before?tick+1500:before?.fresh||0;
  if(r.town<0)continue; // Links carry traffic, but never spawn a town fleet.
  sizes.set(r.town,(sizes.get(r.town)||0)+1);
  // Public kerb stops can serve shops across a side street without a private driveway.
  if(!r.slope&&(r.bits===5||r.bits===10)){
   if(!bays.has(r.town))bays.set(r.town,[]);
   for(let d=0;d<4;d++)if(!bit(r.bits,d)&&(connected(tile,(d+1)&3)||connected(tile,(d+3)&3)))
    bays.get(r.town).push(key(tile,8+d));
  }
  for(let d=0;d<4;d++)if(doorway(tile,d)){
   let list=entries.get(r.town);
   if(!list)entries.set(r.town,list=[]);
   list.push(key(tile,8+d));
  }
 }
 linkTowns();
 // Only demolished/changed paths are discarded. Repeated scans do not
 // restart timers, reseed pedestrians, interrupt a crossing or reset a car.
 agents=agents.filter(a=>{
  if(a.route&&validTrip(a))return true;
  if(a.route){release(a);freePath(a);changes++;return false}
  return a.car?departure(a.at)>=0:doorway(tileOf(a.at),a.at&3);
 });
 berths.clear();
 for(const a of agents)if(a.car){
  berths.add(a.at);
  if(a.route){
   a.route.extension=null;
   berths.add(a.route.target);
   if(a.route.via)berths.add(a.route.via.at);
  }
 }
 if(restore){restoreCars(restore);restore=null}
 const pop=new Map(), cars=new Map(), occupied=new Set(berths);
 for(const a of agents){
  const counts=a.car?cars:pop;
  counts.set(a.town,(counts.get(a.town)||0)+1);
  occupied.add(a.at);
 }
 if(!old.size)tick=0;
 // Distribute the simulation budget among towns instead of exhausting it
 // with the first large city. Give every connected town a share of local traffic.
 const usedSeeds=new Set(agents.filter(a=>a.car).map(a=>a.seed));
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
  if(car){while(usedSeeds.has(seed))seed=(seed+1)>>>0;usedSeeds.add(seed)}
  for(let j=0;j<list.length;j++){
   let k=list[(seed+j)%list.length];
   if(occupied.has(k))continue;
   if(car&&(parkingDirection(k)<0||footLocks.has(k)||footLocks.has(k-4)))continue;
   at=k;break;
  }
  if(at===undefined)continue;
  occupied.add(at);counts.set(town,count+1);
  if(car)berths.add(at);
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
  if(connected(t,side)&&!roads.get(near(t,side))?.span)visit(key(near(t,side),side===d?(side+3)&3:(side+2)&3));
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
  return {x,y,node:k,cross:cross?t:0};
 });
 return {points,tiles,target,locks:path};
}
// Native right-hand traffic uses x=9 moving SE and y=9 moving NE.
// Left-hand traffic mirrors those lanes at 5, as in roadveh_movement.h.
function parkingDirection(k){
 const r=roads.get(tileOf(k)),d=k&3;
 if(!r||r.span||r.slope||![5,10].includes(r.bits)||bit(r.bits,d))return -1;
 return (d+(r.side?1:3))&3;
}
// Street parking is outside the driving lanes. Facing follows the kerb,
// including while waiting for a route or for native traffic to clear.
// After adding a side street an existing car may depart its former bay.
 // This does not authorize parking at any new intersection.
function departure(k){
 const r=roads.get(tileOf(k)),d=k&3;
 if(!r||r.span)return -1;
 const dir=(d+(r.side?1:3))&3;
 return bit(r.bits,dir)||bit(r.bits,opposite(dir))?dir:-1
}
function parked(k){
 const t=tileOf(k),d=k&3;
 return {x:t%width*16+(dx[d]?dx[d]>0?12:3:7),y:floor(t/width)*16+(dy[d]?dy[d]>0?12:3:7),
  dir:(7-2*departure(k))&7};
}
function availableBay(k){
 return !berths.has(k)&&!footLocks.has(k)&&!footLocks.has(k-4);
}
function intercity(a){
 const t=tileOf(a.at),r=roads.get(t);
 if(a.to==null&&r.town<0&&r.dest?.length===1&&a.serial%6!==0)return;
 if(a.to==null&&(r.town<0||a.serial%3===(a.type<12?2:a.type<20?0:1))){
  a.to=r.dest?.find(z=>z.town!==r.town)?.town;
 }
 if(a.to==null)return;
 const path=[t];let option=null,overBridge=false;
 // Each independent permit covers a short, complete stretch and ends on
 // a shoulder, never inside a junction. The destination persists across
 // stretches, even when two towns are hundreds of tiles apart.
 while(path.length<32){
  const u=path.at(-1),next=roads.get(u).dest?.find(z=>z.town===a.to)?.next;
  if(!next)break;
  const v=roads.get(next),d=dx.findIndex((_,j)=>hop(u,j)===next);
  path.push(next);
  if(v.span)overBridge=true;
  if(v.span||v.slope||v.bits!==5&&v.bits!==10)continue;
  const target=key(next,8+((d+(r.side?3:1))&3));
  if(availableBay(target))option={path:path.slice(),target};
  if(option&&(v.town===a.to||overBridge||path.length>=6))break;
 }
 if(!option){a.to=null;return}
 return roadGeometry(a,option.path,option.target);
}
function carTrip(a){
 const t=tileOf(a.at),dir=departure(a.at);
 if(dir<0||footLocks.has(a.at)||footLocks.has(a.at-4))return;
 const link=intercity(a);
 if(link)return link;
 const candidates=[],todo=[{path:[t],dir},{path:[t],dir:opposite(dir)}],side=roads.get(t).side;
 // Reserve a short complete corridor atomically. Cars never wait inside an
 // intersection for downstream space and cannot hold each other in a cycle.
 for(let j=0;j<todo.length&&j<75;j++){
  const item=todo[j],d=item.dir,tiles=item.path,u=tiles.at(-1),v=hop(u,d);
  if(!connected(u,d)||tiles.includes(v)||roads.get(v).side!==side)continue;
  let route=tiles.concat(v),r=roads.get(v);
  let drop=(d+(side?3:1))&3;
  const target=key(v,8+drop);
  if(!r.span&&!r.slope&&(r.town>=0||r.dest?.length)&&[5,10].includes(r.bits)&&!vehicleLocks.has(v)&&availableBay(target)){
   candidates.push({path:route,target,forward:route[1]===near(t,dir)});
  }
  // A T junction just beyond the ramp cannot take a parked vehicle.
  // Search for the first clear shoulder instead of ending on the junction.
  if(route.length>=32)continue;
  if(route.length>=6&&!r.span&&!r.slope&&([5,10].includes(r.bits)||route.length>=10||!route.some(t=>roads.get(t).span)))continue;
  for(let b=0;b<4;b++)if(b!==opposite(d)&&connected(v,b))todo.push({path:route,dir:b});
 }
 if(!candidates.length)return;
 // Prefer longer through trips for buses and building deliveries for trucks.
 const clear=candidates.filter(c=>c.path.every(v=>!vehicleLocks.has(v)&&!pending.has(v)&&!(cooldown.get(v)>tick)));
 const open=clear.length?clear:candidates;
 const newLinks=open.filter(c=>c.path.slice(1).some(v=>roads.get(v).fresh>tick));
 const forward=open.filter(c=>c.forward);
 const onward=newLinks.filter(c=>c.forward);
 const pool=onward.length?onward:newLinks.length?newLinks:forward.length?forward:open;
 const preferred=newLinks.length?[]:pool.filter(c=>a.type>=12&&a.type<20?c.path.length>=4:doorway(tileOf(c.target),c.target&3));
 const choices=preferred.length?preferred:pool;
 const {path,target}=choices[mix(a.seed+17*a.serial)%choices.length];
 return roadGeometry(a,path,target);
}
function roadGeometry(a,path,target){
 const side=roads.get(path[0]).side,origin=parked(a.at),destination=parked(target);
 let points=[],tiles=new Map();
 const exits=path.slice(1).map((v,i)=>dx.findIndex((x,d)=>hop(path[i],d)===v));
 // World X grows to the south-west. For a SW-bound driver, the right
 // kerb lies at low Y. For a NW-bound driver it lies at low X.
 const lateral=d=>(side?[5,5,9,9]:[9,9,5,5])[d];
 for(let i=0;i<path.length;i++){
  let u=path[i],X=(u%width)*16,Y=floor(u/width)*16;
  tiles.set(u,roads.get(u).bits);
  const enter=exits[max(0,i-1)],leave=exits[min(i,exits.length-1)];
  const P=(d,f)=>[X+(dx[d]?7.5+dx[d]*f:lateral(d)),Y+(dy[d]?7.5+dy[d]*f:lateral(d))];
  const turn=i===0&&leave!==departure(a.at);
  const start=i===0?[origin.x,origin.y]:P(enter,-8);
  const end=i===path.length-1?[destination.x,destination.y]:P(leave,8);
  const mid=turn?[origin.x-dx[leave]*5,origin.y-dy[leave]*5]:enter===leave?P(enter,i===0?3:i===path.length-1?-3:0):
    [dx[enter]?X+lateral(leave):X+lateral(enter),dy[enter]?Y+lateral(leave):Y+lateral(enter)];
  const length=turn?18:i===0||i===path.length-1?9:16;
  for(let j=i===0?0:1;j<=length;j++){
   let f=j/length,r=1-f;
   let x=start[0]*r*r+2*mid[0]*r*f+end[0]*f*f;
   let y=start[1]*r*r+2*mid[1]*r*f+end[1]*f*f;
   let angle=Math.atan2((end[1]-mid[1])*f+(mid[1]-start[1])*r,(end[0]-mid[0])*f+(mid[0]-start[0])*r);
   let heading=(round(5-angle*4/Math.PI)+8)%8;
   if(i===0&&j===0)heading=origin.dir;
   if(i===path.length-1&&j===length)heading=destination.dir;
   points.push({x:round(x),y:round(y),dir:heading,index:i});
  }
  // Expand the bridge edge into one world unit per sample, preserving the
  // lane and both ramp locks until the driver has crossed the entire deck.
  if(i+1<path.length&&roads.get(u).span===path[i+1]){
   const first=points.at(-1),distance=abs(path[i+1]-u)/(dx[leave]?1:width);
   for(let j=1;j<=(distance-1)*16;j++)
    points.push({x:first.x+j*dx[leave],y:first.y+j*dy[leave],dir:first.dir,index:i});
  }
 }
 return {points,target,tiles,path,locks:[a.at,a.at-4,target,target-4]};
}
function freePath(a){
 if(a.car)berths.delete(a.route.target);
 if(a.route.via)berths.delete(a.route.via.at);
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
 if(a.car)berths.delete(a.at);
 release(a);freePath(a);a.previous=a.at;a.at=a.route.target;a.route=null;a.serial++;
 a.sleep=a.car?12+mix(a.seed+a.serial)%25:52+mix(a.seed+a.serial)%116;a.queued=0;a.age=0;
 if(a.car){
  berths.add(a.at);
  if(parkingDirection(a.at)<0)a.sleep=0;
  if(roads.get(tileOf(a.at))?.town===a.to)a.to=null;
  if(a.to!=null)a.sleep=1;
 }
}
function request(a,tiles,extension=null){
 if(!extension&&!a.queued)a.queued=tick;
 if(pending.size+tiles.length>32)return;
 for(const tile of tiles)if(vehicleLocks.has(tile)||pending.has(tile)||(cooldown.get(tile)||0)>tick)return;
 const bundle={a,tiles,left:tiles.length,extension};
 for(const tile of tiles)pending.set(tile,bundle);
}
function permit(tile){
 let bundle=pending.get(tile);if(!bundle)return;
 pending.delete(tile);
 if(--bundle.left)return;
 const {a,tiles,extension}=bundle;
 if(!a.route)return;
 if(extension){
  if(!extendJourney(a,extension))return;
  for(const t of tiles)a.held.add(t);
 }else {a.held=new Set(tiles);a.queued=0}
 for(let t of tiles)vehicleLocks.set(t,a);
}
// Request a second stretch before reaching the shoulder. If another car
// or a native truck occupies it, the original deceleration and parking
// curve is still intact. On success splice in the through lane instead.
function lookAhead(a,p){
 const route=a.route,last=route.path.length-1;
 if(a.to==null||p.index<last-2||p.index<= (route.via?.index||0)||p.index>=last||roads.get(route.path[last]).town===a.to)return;
 // The entire span shares its entry index. Only reserve the next
 // stretch when close to the exit, not hundreds of ticks before arrival.
 if(roads.get(route.path[p.index])?.span&&route.points.length-a.i>40)return;
 if(!route.extension||!availableBay(route.extension.target)){
  route.extension=intercity({at:route.target,to:a.to});
 }
 const next=route.extension;
 if(!next||next.path.length+last-(route.via?.index||0)>32)return;
 request(a,next.path.slice(1),next);
}
function extendJourney(a,next){
 const old=a.route,point=old.points[a.i],cut=old.via?.index||0;
 if(!availableBay(next.target)||point.index<=cut||point.index>=old.path.length-1)return false;
 const at=old.via?.at??a.at,path=old.path.slice(cut).concat(next.path.slice(1));
 const joined=roadGeometry({at},path,next.target);
 const i=joined.points.findIndex(p=>p.index===point.index-cut)+a.i-old.points.findIndex(p=>p.index===point.index);
 const same=joined.points[i];
 if(!same||same.x!==point.x||same.y!==point.y||same.dir!==point.dir)return false;
 if(cut){
  berths.delete(a.at);
  footLocks.delete(a.at);footLocks.delete(a.at-4);
 }
 joined.via={at:old.target,index:old.path.length-1-cut};
 joined.locks.push(old.target,old.target-4);
 berths.add(next.target);footLocks.add(next.target);footLocks.add(next.target-4);
 a.at=at;a.route=joined;a.i=i;
 return true;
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
   for(let j=a.i;j>=0;j--){
    if(j<a.i){
     let valid=false;
     follow(points[j+1].node,next=>{if(next===points[j].node)valid=true});
     if(!valid){request(a,[b.cross]);a.moving=false;return}
    }
    back.push({...points[j],cross:j===a.i?0:points[j+1].cross});
   }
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
  if(!a.i&&a.queued&&tick-a.queued>95){freePath(a);a.route=null;a.queued=0;a.sleep=8+mix(a.seed+tick)%16;a.to=null;a.serial++;return}
  request(a,a.i?route.path.slice(max(0,route.points[a.i].index-1)):route.path);return;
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
 lookAhead(a,p);
 // Let native traffic back in once the rear of the car has cleared a tile.
 for(let i=0;i<p.index-1;i++){
  const tile=route.path[i];
  if(a.held.delete(tile)){vehicleLocks.delete(tile);cooldown.set(tile,tick+10)}
 }
}
function rebuild(){
 paint.clear();
 for(const a of agents){
  if(!a.route&&!a.car)continue;
  let x,y,code;
  if(a.car){
   let p=a.route?.points[a.i]||parked(a.at);x=p.x;y=p.y;
   a.pose=p;
   code=1024+a.type*24+p.dir*3+(!a.held||a.age<1||a.dwell?0:1+(a.i&1));
  }else{
   let dir=a.dir||0;
   x=dir===3?Math.ceil(a.x/4):floor(a.x/4);
   y=dir===2?Math.ceil(a.y/4):floor(a.y/4);
   const sub=dir===3?x*4-a.x:dir===2?y*4-a.y:dir===1?a.x-x*4:a.y-y*4;
   let frame=a.moving?floor(a.step/2)%8:0;
   code=(a.type*4+dir)*32+frame*4+sub;
  }
  let t=floor(y/16)*width+floor(x/16);
  const head=a.car&&a.route?a.route.path[a.pose.index]:0;
  const end=head&&roads.get(head)?.span;
  if(end&&end===a.route.path[a.pose.index+1]&&t!==head&&t!==end)t=upper(t);
  if(t>=0&&!roads.has(t))continue;
  let list=paint.get(t);if(!list)paint.set(t,list=[]);
  list.push(x&15,y&15,code);
 }
}
function step(ptr,heap){
 tick++;pending.clear();
 for(let [t,until] of cooldown)if(tick>=until)cooldown.delete(t);
 if(!agents.length)return 0;
 // An in-flight vehicle restored over water gets first refusal on both
 // approaches before any parked vehicle can start a conflicting trip.
 for(const a of agents)if(a.car&&a.route&&a.i&&!a.held){
  request(a,a.route.path.slice(max(0,a.route.points[a.i].index-1)));
 }
 let planned=0;
 for(let j=0;j<agents.length;j++){
  const a=agents[(j+tick)%agents.length];
  if(a.sleep>0){a.sleep--;continue}
  if(!a.route){
   if(planned>=4)continue;planned++;
   let r=a.car?carTrip(a):footTrip(a);
   if(!r){
    // No open berth: wait in place, retaining both the model and address.
    a.sleep=a.car?5+mix(a.seed+tick)%12:50+mix(a.seed+tick)%80;continue
   }
   for(const node of r.locks)footLocks.add(node);
   if(a.car)berths.add(r.target);
   a.route=r;a.dwell=0;a.i=0;a.x=r.points[0].x;a.y=r.points[0].y;a.left=0;a.age=0;
  }
  if(a.car)updateCar(a);else updateFoot(a);
 }
 rebuild();
 let i=ptr>>2;
 for(let tile of pending.keys())heap[i++]=tile;
 return pending.size;
}
function draw(tile,ptr,heap,deck=false){
 if(deck)tile=upper(tile);
 // Visible newly built roads request a survey; ineligible roads must not trigger endless scans.
 if(!deck&&width&&!roads.has(tile)&&!unknown.has(tile)){unknown.add(tile);dirty=true}

 let list=paint.get(tile);if(!list)return 0;
 const n=min(36,list.length);
 for(let i=0;i<n;i++)heap[(ptr>>2)+i]=list[i];
 return n/3;
}
// Only compact route coordinates are saved. Rebuild geometric samples and
// request fresh native clearances after the first road survey on load.
function save(){
 if(restore)return restore;
 return agents.filter(a=>a.car).map(a=>[a.town,a.type,a.seed,a.serial,a.at,a.sleep,a.to??-1,
  a.route?.path||[],a.route?.target||0,a.route?a.i:0,a.age,a.dwell||0,a.left]);
}
function load(records){
 restore=Array.isArray(records)?records.slice(0,512):null;
}
function restoreCars(records){
 for(const record of records){
  if(!Array.isArray(record)||record.length!==13)continue;
  const [town,type,seed,serial,at,sleep,to,path,target,i,age,dwell,left]=record;
  if(![town,type,seed,serial,at,sleep,to,target,i,age,dwell].every(Number.isSafeInteger)||
   !Number.isFinite(left)||left<0||left>=1||type<0||type>=32||town<0||!bays.has(town)||
   serial<0||age<0||sleep<0||sleep>100||departure(at)<0||!availableBay(at))continue;
  const a={town,type,seed,serial,at,sleep,to:to<0?null:to,i,age,dwell,left,
   car:true,pace:type>=12?1.05:1.25,queued:0,route:null};
  berths.add(at);
  if(validRoadPath(path)&&path[0]===tileOf(at)&&path.at(-1)===tileOf(target)&&
    departure(target)>=0&&availableBay(target)){
   const route=roadGeometry(a,path,target);
   if(i>=0&&i<route.points.length){
    a.route=route;
    berths.add(target);
    for(const node of route.locks)footLocks.add(node);
   }
  }
  agents.push(a);
 }
}
const walk={mapWidth:()=>width,ready:()=>width>0,house:tile=>homes.has(tile),access,dirty:()=>dirty,start,street,bridge,door,finish,step,permit,stop,draw,reset,save,load};
if(root.City)root.City.walk=walk;
if(typeof module!=='undefined'&&module.exports)module.exports={...walk,inspect:()=>({agents,roads,paint,tick,vehicleLocks,changes})};
})(globalThis);
