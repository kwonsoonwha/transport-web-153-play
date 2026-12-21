// GPL-2.0-only
'use strict';
const assert=require('node:assert/strict'),B=require('./business.js');
const names='카지노 목욕탕 동물원 PC방 당구장 수족관 워터파크 식물원 전망대 케이블카 볼링장 노래방 서점 캠핑장 미니골프장 낚시터 오락실'.split(' ');
const t={pop:1800,traffic:25,brand:5};
const fixed=new Set();
function checkCasino(q){
 for(const key of ['handle','payout','main','extra','revenue','cost','net'])assert(Number.isSafeInteger(q[key]),key);
 if(q.units){
  assert(q.handle>0&&q.payout>0&&q.extra>0);
 }else{
  for(const key of ['handle','payout','main','extra','revenue','variable'])assert.equal(q[key],0,key);
 }
 assert.equal(q.main,q.handle-q.payout);
 assert.equal(q.revenue,q.main+q.extra);
 assert.equal(q.cost,q.fixed+q.variable);
 assert.equal(q.net,q.revenue-q.cost);
 assert(q.value>=75000*1000);
}
for(const name of names){
 const a={tile:47,condition:95,tourism:true};
 const b=B.init(t,a,name+' · 2년');
 assert.equal(b.name,name);
 assert(b.costLabel&&b.fixedLabel&&b.extraLabel&&b.priceLabel);
 fixed.add(b.fixedLabel);
 const q=B.quote(t,a);
 if(name==='카지노')checkCasino(q);
 assert.equal(q.units,0);assert.equal(q.revenue,0);assert.equal(q.variable,0);
 assert.equal(q.net,-q.fixed);assert(q.fixed>0);
 a.connected=true;
 const open=B.quote(t,a);
 assert(open.revenue>0);assert(open.variable>0);
 if(name==='카지노'){
  checkCasino(open);
  const busy=B.quote({...t,pop:65000,traffic:350},a);
  assert(busy.handle>open.handle);
  assert(busy.value>open.value);
  const hotel={condition:a.condition};B.init(t,hotel,'호텔');
  assert(open.value>B.quote(t,hotel).value);
 }
 b.price=b.maxPrice;
 assert(B.quote(t,a).units<open.units);
 assert.equal(B.quote(t,a).value,open.value);
 b.price=open.price;
 let sum=0;
 for(let i=0;i<120;i++){
  const next=B.quote(t,a);
  assert.equal(B.month(t,a),next.net);
  if(name==='카지노'){
   checkCasino(next);checkCasino(b);
   assert.equal(b.handle,next.handle);assert.equal(b.payout,next.payout);
  }else{
   assert.equal(b.revenue,b.price*b.units+b.extra);
   assert.equal(b.net,b.price*b.units+b.extra-b.fixed-b.variable);
  }
  assert(Number.isSafeInteger(b.net)&&b.units<=b.capacity&&b.units>=0);
  sum+=b.net;
 }
 assert(sum>0,name);
 const reload=JSON.parse(JSON.stringify(a));
 assert.deepEqual(B.quote(t,a),B.quote(t,reload));
 a.connected=false;
 B.month(t,a);
 if(name==='카지노')checkCasino(b);
 assert.equal(b.net,-b.fixed);assert.equal(b.units,0);
}
assert.equal(fixed.size,names.length);
{
 const old={tile:29,condition:20,connected:true,business:{
  name:'카지노',unitLabel:'입장객 수',priceLabel:'입장료',costLabel:'공연·접객',fixedLabel:'공연장·보안',
  extraLabel:'식음료 판매',summary:'입장료 및 식음료 판매',capacity:1380,price:460,step:23,
  minPrice:299,maxPrice:690,service:2,months:19
 }};
 const b=B.init(t,old,'카지노');
 assert(![b.unitLabel,b.priceLabel,b.summary].join(' ').includes('입장료'));
 assert.equal(b.service,2);assert.equal(b.months,19);
 const start=B.quote(t,old);checkCasino(start);
 assert.equal(B.month(t,old),start.net);assert.equal(old.business.months,20);
 checkCasino(old.business);
 const reload=JSON.parse(JSON.stringify(old));
 B.init(t,reload,'카지노');
 assert.deepEqual(B.quote(t,reload),B.quote(t,old));
 assert.equal(B.month(t,reload),B.month(t,old));
 console.log('PASS casino valuation, gross gaming revenue, closure, monthly accounting and legacy save');
}
for(const name of ['제과점','호텔','카페']){
 const a={};B.init(t,a,name);assert(B.quote(t,a).revenue>0);
 a.tourism=true;B.month(t,a);assert.equal(a.business.net,-a.business.fixed);
}
function demand(name,month,condition=95,tile=23){
 const town={...t,history:[[month]]},a={tile,condition,connected:true,needsRoad:true};
 B.init(town,a,name);
 return B.quote(town,a).units;
}
assert(demand('낚시터',3)>demand('낚시터',0));
assert(demand('낚시터',9)>demand('낚시터',6));
assert(demand('오락실',7)>demand('오락실',8));
assert(demand('오락실',8)>demand('오락실',8,60));
for(const n of ['낚시터','오락실'])assert.equal(demand(n,3),demand(n,15,95,39));
console.log('PASS '+names.length+' venues, 120 months each, pricing, seasonal demand, closures, restore, legacy venues');

// Compare identical venues in different catchments; avoid relying on a single calendar month.
function annual(name,pop,traffic){
 const a={condition:90,tile:47},t={pop,traffic};B.init(t,a,name);
 let result=0;for(let i=0;i<12;i++)result+=B.month(t,a);return result
}
assert.equal(B.names.length,44);
for(const name of B.names){
 const rural=annual(name,100,0),town=annual(name,2291,0),busy=annual(name,2291,70);
 assert(rural<0&&town>rural&&busy>town,name);
 const a={tile:41,condition:90,owner:0},t={pop:2291,traffic:25,lots:{41:a}};
 B.init(t,a,name);
 const single=B.quote(t,a),other=t.lots[42]={tile:42,condition:90,owner:'public'};
 B.init(t,other,name);assert.deepEqual(B.quote(t,a),single);
 other.owner=0;assert(B.quote(t,a).units<single.units,name);
 other.work=2;assert.deepEqual(B.quote(t,a),single);
 a.condition=50;assert(B.quote(t,a).upkeep>single.upkeep,name)
}
console.log('PASS 44 businesses: population, traffic, upkeep, competition and inactive previews');

// Drive construction and sale from the same panel hit targets as the native game.
const e=require('./city.js'),C=e.City;
const mem=new ArrayBuffer(512*160),bytes=new Uint8Array(mem),ints=new Int32Array(mem);
function tap(text){
 const n=C.property(0,855,528,ints,bytes),labels=[];
 for(let i=0;i<n;i++){
  const [x,y,w,h]=ints.slice(i*40,i*40+4),p=i*160+28;
  const name=Buffer.from(bytes.subarray(p,bytes.indexOf(0,p))).toString('utf8');
  if(name.startsWith(text))return C.click(11,0,x+(w>>1),y+(h>>1));
  labels.push(name)
 }
 assert.fail(text+' '+labels.join(','))
}
function openTown(){
 C.reset(false);C.player(0);C.start();C.reset(true);
 C.company(0,100000,0,0,'도시회사',100000);C.town(0,5,5,2291,'서울');
 for(let i=0;i<12;i++)C.site(0,i+5,i+5,5);
 C.civic.end();C.day(0,false);C.walk={ready:()=>false,access:()=>new Set([98]),reset(){}};
}
function build(name){
 C.openAsset(98,0);tap('건설 ·');
 if('카지노 목욕탕 PC방 당구장 볼링장 노래방 서점 오락실'.split(' ').includes(name))tap('여가 ·');
 if('동물원 수족관 워터파크 식물원 전망대 케이블카 캠핑장 미니골프장 낚시터'.split(' ').includes(name))tap('관광시설 ·');
 tap(name);tap('착공 검토');tap('확정');
 const s=e.model(),a=s.towns[0].lots[98],duration=a.work;assert(duration>0,name);
 for(let i=0;i<duration;i++)C.day(s.date+30,true);
 assert.equal(a.work,0);assert.equal(a.history.length,0);return a
}
function restore(){
 const b=Buffer.alloc(C.prepare());C.copy(b,0);assert(C.load(b.toString()));C.openAsset(98,0)
}
function sell(name){
 if(['주택','연립주택'].includes(name)){tap('임대 · 수리');tap('매각 ')}
 else tap('사업체 매각');
 tap('확정');assert.equal(e.model().towns[0].lots[98].owner,'public')
}
const projects='카페 식당 제과점 여관 호텔 영화관 사우나 백화점 주유소 주택 연립주택 공연장 카지노 목욕탕 동물원 PC방 당구장 수족관 워터파크 식물원 전망대 케이블카 볼링장 노래방 서점 캠핑장 미니골프장 낚시터 오락실'.split(' ');
for(const name of projects){
 openTown();const a=build(name),basis=a.lotBasis;
 assert.equal(100000000-e.model().companies[0].cash,basis,name);
 restore();sell(name);
 const proceeds=e.model().companies[0].cash-100000000+basis;
 assert(proceeds>0&&proceeds<=Math.floor(.98*basis),name);
 if(name==='호텔'||name==='백화점')console.log(name,basis/1000,proceeds/1000)
}
openTown();build('카페');build('호텔');restore();sell('호텔');
assert(e.model().companies[0].cash<100000000);
console.log('PASS 29 projects: completion, save, resale fee, redevelopment and acquisition basis');
openTown();const legacy=build('호텔');delete legacy.lotBasis;delete legacy.basisMonth;restore();sell('호텔');
assert(e.model().companies[0].cash<100000000);
openTown();const hotel=build('호텔');
for(let j=0;j<12;j++){
 C.town(0,5,5,30000,'서울');C.day(e.model().date+30,true)
}
const owned=e.model().companies[0].cash;
restore();sell('호텔');assert(e.model().companies[0].cash-owned>hotel.lotBasis);
console.log('PASS legacy construction and profitable operation unlocking resale premium');
