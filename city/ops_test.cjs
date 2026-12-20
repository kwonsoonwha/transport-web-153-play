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
