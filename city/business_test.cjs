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
