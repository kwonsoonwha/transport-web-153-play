// SPDX-License-Identifier: GPL-2.0-only
const assert=require('node:assert/strict'),e=require('./city.js'),C=e.City;
function open(){
 C.reset(false); C.player(0);
 if(C.rows(0,0).includes('경쟁 모드')){C.click(0,0,0,10);C.rows(0,0);C.click(0,0,0,10)}
 C.start();C.reset(true);C.company(0,180000,0,0,'새길',3000);C.company(1,10000,0,0,'다른회사',0);
 C.town(0,5,5,30000,'대구');C.day(0,false);return e.model()
}
function save(){const b=Buffer.alloc(C.prepare());C.copy(b,0);return b.toString()}
function act(label,id=0){
 const lines=C.rows(3,id).split('\n');assert(lines.length<=C.height(3));
 for(const [r,row] of lines.entries()){
  const items=row.split('|'),i=items.indexOf('+'+label);
  if(i>=0){C.click(3,id,r,Math.floor(10000*(i+.5)/items.length));return}
 }
 assert.fail(label+' missing in '+lines)
}
let s=open();
assert.match(C.rows(3,0),/대출 3,000/);act('주식시장');assert(C.exchangeRequested());
act('배당',1);assert.doesNotMatch(C.rows(3,1),/＋ 5%/);
act('배당');act('＋ 5%');act('배당성향 5%');act('취소');assert(!s.listings[0].office);
act('＋ 5%');act('배당성향 10%');act('확정');assert.equal(s.listings[0].office.policy,10);
assert.match(e.bid(s.towns[0],0,0),/잔금/);C.day(1,false);
for(let i=1;i<=11;i++)C.day(i*30,true);
let x=s.listings[0];assert.equal(x.office.months.length,11);assert(!x.payout);
act('사업');act('이전 달');assert.match(C.rows(3,0),/10개월차/);
assert(C.load(save()));s=e.model();x=s.listings[0];
C.day(360,true);const b=x.office;
assert.equal(b.months.length,12);assert(b.months.every(v=>v.net===v.rent-v.tax&&v.tax>0));
assert.equal(b.last.year,b.months.reduce((n,v)=>n+v.net,0));
assert.equal(b.last.perShare,Math.floor(b.last.year*.1/x.issued));assert(b.last.perShare>0);
const cash=s.people.personal.cash;C.day(364,false);assert.equal(s.people.personal.cash,cash);
assert(C.load(save()));C.day(365,false);C.day(366,false);
assert.equal(e.model().people.personal.cash,cash+x.holders.personal*b.last.perShare);
s=open();act('배당');act('＋ 5%');act('배당성향 5%');s.listings[0].controller='1';act('확정');
assert(!s.listings[0].office);assert.match(C.rows(3,0),/권한 없음/);
console.log('PASS headquarters, selected issuer, dividend schedule, settled tax, payment after reload, authority check');
s=open();assert.match(C.rows(3,0),/개인 52\.0%/);
for(let i=1;i<=15;i++){
 C.town(0,5,5,30000+i,'대구');
 C.deliver(5,0,20+i,1,5,5);
 C.day(30*i,true)
}
assert(C.load(save()));s=e.model();
assert.equal(s.state.history.length,12);
assert.deepEqual(s.state.history.at(-1),[15,s.towns[0].council.share,s.state.spend,s.state.cash]);
const month=s.towns[0].council.history;
assert.equal(month.length,12);assert.equal(month[0][7],30015);assert.equal(month[0][9],35);
assert.equal(month.at(-1)[0],4);
C.civic.begin();C.civic.claim(0,55,0);C.civic.claim(0,56,0);C.civic.claim(0,57,2);C.civic.end();
const bytes=new Uint8Array(160*512),ints=new Int32Array(bytes.buffer);
for(const [tile,titles] of [[55,['월 세입','주민 수']],[56,['국고 수입','도시 교부금']],[57,['도시 교통 점수','도시 우편량']]]){
 assert(C.civic.open(tile));const n=C.property(0,570,352,ints,bytes);
 const labels=Array.from({length:n},(_,i)=>{
  const p=i*160+28;return Buffer.from(bytes.subarray(p,bytes.indexOf(0,p))).toString()
 });
 for(const title of titles)assert(labels.some(v=>v.startsWith(title)&&!v.includes('집계 전')))
}
console.log('PASS dashboard, 12 months of municipal, national and port-area figures survive reload');

// Exercise new-company ownership from the native property window.
require('./industry.js');require('./business.js');require('./bank.js');
function panelRows(){
 const n=C.property(0,855,528,ints,bytes);
 return Array.from({length:n},(_,i)=>{
  const p=i*160+28,[x,y,w,h]=ints.slice(i*40,i*40+4);
  return {x,y,w,h,label:Buffer.from(bytes.subarray(p,bytes.indexOf(0,p))).toString()}
 })
}
function propertyAction(...items){
 for(const label of items){
  const lines=panelRows(),hit=lines.find(c=>c.label.startsWith(label));
  assert(hit,label+' unavailable in '+lines.map(c=>c.label).filter(Boolean));
  C.click(11,0,hit.x+(hit.w>>1),hit.y+(hit.h>>1))
 }
}
s=open();
for(let i=0;i<4;i++)C.site(0,5+i,5,5+i);
const town=s.towns[0],account=s.companies[0],initial=account.cash;
assert(C.openAsset(96,0));propertyAction('건물 매입');s.listings[0].controller='1';propertyAction('확정');
assert.equal(town.lots[96].owner,'public','former manager should not buy a lot');
assert.equal(account.cash,initial);
s.listings[0].controller='personal';
propertyAction('건물 매입','확정','생산·연구','공장','공장 개설 검토');
const beforeFactory=account.cash;
s.listings[0].controller='1';propertyAction('확정');
assert(!town.lots[96].industry);assert.equal(account.cash,beforeFactory);
s.listings[0].controller='personal';
propertyAction('공장 개설 검토','확정');assert.equal(town.lots[96].industry.kind,4);
C.day(30,true);assert(town.lots[96].industry.made>0);
assert(C.openAsset(5,0));propertyAction('아파트 매입 ·','아파트 매입 제안','확정');
assert.equal(s.pending.length,1);const beforeClosing=account.cash;
s.listings[0].controller='1';C.day(31,false);
assert.equal(town.home.owner,'public');assert.equal(s.pending.length,0);assert.equal(account.cash,beforeClosing);
assert.equal(e.frozen(0),0);
console.log('PASS ownership rechecks before lot purchase, factory opening and apartment settlement');

s=open();
for(let i=0;i<4;i++)C.site(0,5+i,5,5+i);
const station=s.towns[0].media[0];
assert(C.openAsset(6,0));
propertyAction('광고 · 매체 실적','광고 1만 회 · 선납');
station.next=station.price+1000;
C.day(1,true);
const oldCash=s.companies[0].cash;
propertyAction('확정');
assert(!station.ad,'new charge requires a new quote');
assert.equal(s.companies[0].cash,oldCash);
assert(panelRows().some(c=>c.label.includes('광고 단가 변경')));
propertyAction('광고 1만 회 · 선납','확정');
assert.equal(station.ad.paid,station.price*10);
assert.equal(s.companies[0].cash,oldCash-station.ad.paid);
assert(C.load(save()));s=e.model();C.day(2,true);
assert(!s.towns[0].media[0].ad);
console.log('PASS advertising quote rollover, exact prepayment and settlement after reload');

// The map renderer already supplies the Korean age suffix.
const art=require('./modern.js');
for(const age of [0,1,24]){
 s=open();C.modern={...art,description:()=>art.homes[age%24]+' · 단독주택 · '+age+'년',preview:()=>176*4};
 C.openAsset(95,0);
 const title=panelRows().find(c=>c.label.includes('95번지')).label;
 assert(title.endsWith(age+'년')&&!title.includes('년년'),title);
 propertyAction('건물 매입','확정');
 const a=s.towns[0].lots[95],wallet=s.companies[0];
 for(const condition of [40,80,90,99]){
  a.condition=condition;
  const cost=wallet.cash,target=Math.min(100,condition+20);
  propertyAction('수리 '+condition+'% → '+target+'%','취소');
  assert.equal(a.condition,condition);assert.equal(wallet.cash,cost);
  propertyAction('수리 '+condition+'% → '+target+'%','확정');
  assert.equal(a.condition,target);assert.equal(wallet.cash,cost-120000);
 }
 const cost=wallet.cash;
 propertyAction('상태 100% · 수리 불필요');
 assert(!panelRows().some(c=>c.label==='확정'));assert.equal(wallet.cash,cost);
 a.condition=90;
 propertyAction('수리 90%');a.condition=91;propertyAction('확정');
 assert.equal(wallet.cash,cost);assert.equal(a.condition,91);
}
C.modern=art;
s=open();C.site(0,5,5,5);
assert(C.openAsset(5,0));
propertyAction('아파트 매입 ·','아파트 매입 제안','확정');C.day(1,false);
const unit=s.towns[0].home.units[30];
propertyAction('수리 95%','확정');
assert.equal(unit.repair,1);C.day(30,true);assert.equal(unit.condition,100);
const afterUnitRepair=s.companies[0].cash;
propertyAction('수리 불필요');
assert(!panelRows().some(c=>c.label==='확정'));assert.equal(s.companies[0].cash,afterUnitRepair);
console.log('PASS building ages, bounded maintenance, stale quotes and single apartment repair');

// Walk each distinct building type exposed by the map's design catalog.
// Use the native panel buffer and hit targets with the catalog's original names.
let rented=0,managed=0,municipal=0;
const catalog=new Map();
for(const [first,types] of [[176,art.homes],[296,art.venues],[8,art.specials],[30,art.tourist]]){
 types.forEach((name,i)=>{if(name!=='관광특구')catalog.set(name,first+i)})
}
for(const [name,design] of catalog){
 s=open();C.modern={...art,description:()=>name+' · 3년',preview:()=>design*4};
 const tile=990,privateCash=s.people.personal.cash;
 assert(C.openAsset(tile,0));const first=panelRows(),lot=s.towns[0].lots[tile];
 assert(!first.some(c=>/년년|undefined|NaN/.test(c.label)),name);
 if(first.some(c=>c.label.includes('공공시설'))){
  assert(!first.some(c=>c.label.includes('매입')||c.label.includes('인수')),name);
  propertyAction('지도 중심 이동');assert.equal(C.focus(),tile);municipal++;
 }else if(globalThis.CityBusiness.is(name)||globalThis.CityBank.is(name)){
  propertyAction('사업체 인수','취소');assert.equal(lot.owner,'public',name);
  propertyAction('사업체 인수','확정');assert.equal(lot.owner,0,name);
  if(lot.bank){
   const rate=lot.bank.loanRate;
   propertyAction('＋ 대출');assert.equal(lot.bank.loanRate,rate+.25,name);
  }else{
   assert.equal(lot.business.name,name);propertyAction('고급');assert.equal(lot.business.service,2,name)
  }
  C.day(30,true);C.day(60,true);
  assert.equal(lot.history.length,2,name);
  assert(Number.isSafeInteger(lot.net),name);
  propertyAction('월별 실적','손익 요약','사업체 매각','취소');assert.equal(lot.owner,0,name);
  propertyAction('사업체 매각','확정');assert.equal(lot.owner,'public',name);managed++;
 }else{
  assert(first.some(c=>c.label.includes('3년')),name);
  propertyAction('관심 건물 등록','건물 매입','확정','집중 관리','월세 − 1');
  assert(lot.star&&lot.owner===0&&lot.care===2,name);C.day(30,true);
  assert(lot.net>0&&lot.lease>0,name);propertyAction('수리 91%','확정','매각','확정');
  assert.equal(lot.owner,'public',name);assert.equal(lot.condition,100);rented++;
 }
 assert.equal(s.people.personal.cash,privateCash,name);
}
C.modern=art;
console.log('PASS native property actions for '+rented+' rentals, '+managed+' businesses and '+municipal+' protected public facilities');
