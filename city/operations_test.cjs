// SPDX-License-Identifier: GPL-2.0-only
// Exercise production and retail with the actual building window's hit targets.
'use strict';
const assert=require('node:assert/strict');
require('./business.js');require('./bank.js');require('./industry.js');
const E=require('./city.js'),C=E.City,model=E.model;
const mem=new ArrayBuffer(512*160),bytes=new Uint8Array(mem),ints=new Int32Array(mem);
const lot=id=>model().towns[0].lots[id];
const advance=()=>C.day(model().date+30,true);
function start(){
 C.reset(false);C.player(0);C.start();C.reset(true);
 C.company(0,100000,0,0,'새길',100000);C.town(0,5,5,2291,'서울');
 for(let i=0;i<12;i++)C.site(0,i+5,i+5,5);
 C.civic.end();C.day(0,false);
}
function reopen(id){
 const data=Buffer.alloc(C.prepare());C.copy(data,0);
 assert(C.load(data.toString()));C.player(0);assert(C.openAsset(id,0))
}
function panel(w=855,h=528){
 const n=C.property(0,w,h,ints,bytes);
 return Array.from({length:n},(_,i)=>{
  const [x,y,width,height]=ints.slice(40*i,40*i+4),p=i*160+28;
  return {x:x+(width>>1),y:y+(height>>1),label:Buffer.from(bytes.subarray(p,bytes.indexOf(0,p))).toString()}
 })
}
function act(...names){
 for(const name of names){
  const cells=panel(),c=cells.find(c=>c.label.startsWith(name));
  assert(c,name+' missing: '+cells.map(c=>c.label).filter(Boolean).join(' / '));C.click(11,0,c.x,c.y)
 }
}
function own(id,name){
 C.openAsset(id,0);
 act('건물 매입','확정','생산·연구',name,name+' 개설 검토','취소');
 assert(!lot(id).industry);act(name+' 개설 검토','확정');
 assert(lot(id).industry);
}
function production(src,factory,lab,k=1){
 start();
 own(src,['농장','광산','벌목장','유정'][k]);
 act('생산·판매 설정','외부 시장 판매','운영 현황으로');
 own(factory,'공장');
 act('생산·판매 설정',['밀가루','강판','합판','합성수지'][k],'부족분 외부 매입','운영 현황으로');
 own(lab,'연구소');
 const result=[];
 for(let m=0;m<6;m++){
  if(m===2)reopen(factory);
  advance();
  const a=lot(factory),f=a.industry;
  result.push([f.inhouse,f.imports,a.net]);
  assert(f.inhouse<=20&&f.imports===0&&lot(src).industry.stock>=0)
 }
 return result
}
function retail(change){
 start();C.openAsset(110,0);
 act('건설 ·','백화점','착공 검토','취소');
 assert(!lot(110).work);
 act('착공 검토','확정');while(lot(110).work)advance();
 reopen(110);act('상품 직접 운영','커피','지역 도매','확정');advance();
 const initial={...lot(110).shop[0]};
 act('구매 중지');
 if(change)act('공급처 변경','전문 공급');
 reopen(110);advance();
 const l=lot(110).shop[0];assert.equal(l.bought,0);
 assert.equal(l.stock+l.sold,initial.stock);
 assert.equal(l.stockCost,initial.stockCost-l.receipts+l.gross);
 const result={demand:l.demand,sold:l.sold,gross:l.gross};
 assert.equal(l.stockQuality,70);
 const carry=l.stock;
 act('구매 재개');advance();
 assert(l.bought>0);
 assert.equal(l.stockQuality,(carry*70+l.bought*(change?92:70))/(carry+l.bought));
 const before=l.stockQuality;
 reopen(110);assert.equal(lot(110).shop[0].stockQuality,before);
 return result
}
start();C.openAsset(110,0);
act('건설 ·','카페','착공 검토','확정','지도 중심 이동');
assert.equal(C.focus(),110);
assert(panel().some(c=>c.label.includes('지도 중심을 옮겼습니다')));
while(lot(110).work)advance();
advance();reopen(110);
const cafeMonths=lot(110).business.months;
act('생산·연구');
assert(panel().some(c=>c.label.includes('카페 영업이 중단')));
act('광산','광산 개설 검토','확정');advance();reopen(110);
assert.equal(lot(110).business.months,cafeMonths);
act('생산·판매 설정','사업 종료 안내','사업 종료 후 카페 영업 재개','취소');
assert(lot(110).industry);
act('사업 종료 후 카페 영업 재개','확정');advance();
assert.equal(lot(110).business.months,cafeMonths+1);
// A takeover revokes indirect trading rights, never the player's direct holdings.
start();
for(let i=0;i<3;i++){model().nextStart=0;E.exchangeInit()}
{
 const {listings}=model(),parent=listings[0],sub=listings.issuer0,direct=listings.issuer1,buyer=listings.issuer2;
 function majority(x,id){x.holders={[id]:6000,public:4000};E.control(x)}
 majority(sub,0);majority(direct,'personal');
 assert(!E.rivals().includes(sub)&&!E.rivals().includes(direct));
 assert.match(E.order(buyer,sub.id,true,1,buyer.price),/^주문 접수/);
 assert.match(E.order(buyer,direct.id,true,1,buyer.price),/^주문 접수/);
 assert.equal(model().orders.length,2);
 majority(parent,buyer.id);
 assert(E.rivals().includes(sub),'a lost parent cannot be used to manage its subsidiary');
 assert(!E.rivals().includes(direct));
 assert.deepEqual(model().orders.map(o=>o.id),[direct.id]);
 majority(parent,'personal');
 assert(!E.rivals().includes(sub));
 assert.deepEqual(model().orders.map(o=>o.id),[direct.id]);
}
const first=production(90,100,110),reverse=production(110,100,90);
const original=retail(false),switched=retail(true);
console.log('First month factory, reversed lot order',first[0],reverse[0]);
console.log('Sales, same inventory without delivery',original,switched);
assert.deepEqual(first,reverse);
assert.deepEqual(original,switched);
for(const k of [0,2,3]){
 const a=production(90,100,110,k),b=production(110,100,90,k);assert.deepEqual(a,b);
 // An oil well can supply 18 batches, less than a factory's 20-batch limit.
 assert.equal(a[k===0?2:0][0],k===3?18:20);
 if(k===0)assert.equal(a[3][2]-a[2][2],4000);
}
console.log('PASS domestic production, research, construction cancellation, retail quality, pause and reload');

// An apartment and TV station disappear during a town rebuild. Their new
// locations must not orphan existing occupants or overwrite a paid lot.
start();
C.walk=require('./walk.js');
function rescan(ids){
 C.scan();C.walk.start(64);C.town(0,5,5,2291,'서울');
 for(const tile of ids){C.site(0,tile,tile%64,Math.floor(tile/64));C.walk.door(tile)}
 C.walk.finish();C.civic.begin();C.civic.end()
}
const city=model().towns[0];
C.openAsset(90,0);act('건물 매입','확정');const paid=lot(90);
const oldHome=city.home,oldTV=city.media[0];
rescan([7,8,90,91,92,93,94,95,96]);
assert.equal(C.art(5,0),0);assert.equal(C.art(6,0),0);
assert.equal(C.art(7,0),3);assert.equal(C.art(8,0),4);
assert.equal(C.art(90,0),0);assert.equal(lot(90),paid);assert.equal(paid.owner,0);
assert.equal(city.home,oldHome);assert.equal(city.media[0],oldTV);
const [home,tv]=city.sites;assert.equal(C.art(home.tile,0),1);assert.equal(C.art(tv.tile,0),2);
reopen(tv.tile);assert(panel().some(c=>c.label.includes('텔레비전')));
rescan([7,8,90,92,91,95,94,93,96]);assert.equal(C.art(tv.tile,0),2);assert.equal(C.art(home.tile,0),1);
console.log('PASS replacement apartment and media sites, paid property and reload');
function mediaYear(pop,duplicate=false){
 start();const t=model().towns[0];C.town(0,5,5,pop,'서울');
 if(duplicate){
  // Compare only local inventory. A separately prepaid AI campaign can
  // legitimately earn more than the area's local advertising pool.
  model().nextStart=100000;t.startups={1:structuredClone(t.media[1])}
 }
 for(let i=1;i<=24;i++){
  advance();
  for(const m of t.media){
   assert.equal(m.ads+m.subscriptions,m.sales);assert.equal(m.sales-m.expense,m.profit);
   assert(m.space>=m.local&&m.local>=0);assert(m.reach<=pop);
   if(m.j===2)assert(m.subscriptions<=85*m.distributed&&m.distributed<=pop*.6);
  }
  const localRadio=[t.media[1],...Object.values(t.startups||{})];
  const localSpend=localRadio.reduce((n,m)=>n+Math.round(m.local*m.history.at(-1)[2]/1000),0);
  assert(localSpend<=Math.ceil(.32*400*pop/(1+pop/3500)));
  if(duplicate){
   const a=t.media[1],b=t.startups[1];
   assert.equal(a.ads,b.ads);assert(a.ads+b.ads<=Math.ceil(.32*400*pop/(1+pop/3500)));
  }
 }
 return t.media.map(m=>m.history.slice(-12).reduce((n,row)=>n+row[3],0))
}
const small=mediaYear(500),mid=mediaYear(2291),large=mediaYear(30000),split=mediaYear(2291,true);
for(let i=0;i<3;i++){
 assert(small[i]<0&&mid[i]>0&&large[i]>mid[i]);
 assert(large[i]<[25000,12000,15000][i]*1000*.3);
}
assert(split[1]<mid[1]);
console.log('PASS media market, circulation, ad competition and total sales',small,mid,large);
