require('./business.js');require('./bank.js');
// GPL-2.0-only. Run with Node 22+
require('./industry.js');
const assert=require("node:assert/strict"),e=require('./city.js'),C=e.City;
function init(mode=1,established=true){
 C.reset(false);C.player(0);
 for(let i=0;i<3;i++){
   C.rows(0,0);
   if(C.rows(0,0).includes(['사용 안 함','표준','경쟁 모드'][mode]))break;
   C.click(0,0,0,10)
 }
 C.start();C.reset(true);assert.equal(C.active(),mode!==0);if(!mode)return;
 C.company(0,80000,0,0,'새길',0);C.town(0,5,5,30000,'대구');for(let i=0;i<4;i++)C.site(0,i+5,5,5+i);
 for(let i=0;i<24;i++)C.site(0,200+i,10+i,10);C.civic.end();
 C.day(0,false);
 // Most regression tests exercise an established market, independently of the launch calendar.
 if(established){const world=e.model();world.startDate=-1000;for(let j=0;j<world.target;j++){world.nextStart=0;e.exchangeInit()}world.nextStart=0}
 return e.model()
}
function save(){let buf=Buffer.alloc(C.prepare());C.copy(buf,0);return buf.toString()}
init(0);assert(!C.prepare());assert.equal(C.art(5,0),0);
let s=init(),t=s.towns[0],h=t.home;
assert.equal(C.art(5,0),1);assert.equal(C.art(5,1),0);
assert(e.quote(h,40000000).why);assert.equal(e.quote(h,36000000).hold,61200000);
assert.equal(e.bid(t,0,36000000),'다음 경제일 잔금');assert.equal(C.hold(0),61200);C.day(1,false);assert.equal(C.charge(0),60000);assert.equal(C.hold(0),1200);assert.equal(C.charge(0),0);
let total=0;for(let m=1;m<=12;m++){C.day(m*30,true);total-=C.charge(0);let before=save();C.day(m*30,true);assert.equal(before,save())}
assert.equal(h.loan,32400000);assert.equal(h.interest,1717500);assert.equal(h.acc,5482500);
assert.deepEqual(e.sale(h,112000000),{cash:72480000,gain:8880000,total:14362500});
assert.equal(e.sale(h,90000000).total,-7417500);
assert.equal(e.sale(h,112000000,20000).gain,8880000);
let snap=save();for(let j=0;j<3;j++){assert.equal(C.load(snap),1);assert.equal(save(),snap)}
assert.equal(C.load('{"version":8}'),0);assert.equal(save(),snap);
assert.equal(C.load('{'),0);assert.equal(save(),snap);
s=init();t=s.towns[0];h=t.home;h.rate=33000;C.day(2,true);assert.equal(e.rent(h),924000);
s=init();t=s.towns[0];h=t.home;e.bid(t,0,36000000);C.day(1,false);h.units[30].open=true;C.day(2,true);assert.equal(e.rent(h),930000);assert.equal(h.deposit,6200000);
s=init();let x=s.listings[0];e.order(x,'personal',true,100,10000);e.order(x,'public',false,40,10000);e.match(x);
assert.equal(s.people.personal.cash,1599200);assert.equal(e.frozen('personal'),601200);assert.equal(s.orders[0].left,60);
s.orders=[];assert.equal(e.available('personal'),1599200);
s=init(2);x=s.listings[0];e.issue(x,2000,9000);assert.equal(x.issued,12000);assert.equal(s.companies[0].cash,97820000);assert.equal(x.controller,null);
{
 const world=init(2),issuer=world.listings[0];
 assert.equal(issuer.price,10000);
 const limit=e.issueLimit(issuer,9000);
 assert(Number.isSafeInteger(limit)&&limit>=2000);
 assert(limit>e.issueLimit(issuer,9900),'discount should increase subscriptions');
 function rejected(n,p){
  const before=save();
  e.issue(issuer,n,p);
  assert.equal(save(),before,'rejected issue must not mutate balances or ownership: '+n+' @ '+p);
 }
 for(const [n,p] of [[100,10000],[100,10100],[limit+1,9000],[-1,9000],[0,9000],[100,-9000],[100,0]])rejected(n,p);
 issuer.listed=false;rejected(100,9000);issuer.listed=true;
 const firm=world.companies[0],pool=world.people.public,player=world.people.personal;
 const opening=[firm.cash,pool.cash,player.cash,issuer.holders.public,issuer.holders.personal];
 e.issue(issuer,1000,9000);
 assert.equal(issuer.issued,11000);
 assert.equal(firm.cash,opening[0]+8910000);
 assert.equal(pool.cash,opening[1]-9000000);
 assert.equal(player.cash,opening[2]);
 assert.equal(issuer.holders.public,opening[3]+1000);
 assert.equal(issuer.holders.personal,opening[4]);
 assert(e.issueLimit(issuer,9000)<limit,'a recent issue should reduce remaining demand');
 console.log('PASS issuance limits, pricing, listing status, cash and ownership');
}
s=init();C.station(3,0,5,5);C.day(1,true);assert.equal(s.towns[0].traffic,0);C.deliver(3,0,40,0,5,5);C.day(2,true);assert(s.towns[0].traffic>0);
for(let k=1;k<10;k++){let before=save();C.rows(k,k===5?3:0);assert.equal(before,save())}
let m=s.towns[0].media[2];e.tradeMedia(m,0);let prev=m.quality;m.budget=240000;m.next=10000;e.campaign(m,0);C.day(3,true);assert(m.quality>prev);assert.equal(m.price,10000);assert.equal(m.ad,null);
assert.equal(e.commute(4,15,2,.8).toFixed(2),'59.27');
assert.equal((e.commute(4,15,2,.8)/3).toFixed(2),'19.76');
C.scan();C.day(4,true);assert(!s.stations[3]);
s=init();t=s.towns[0];h=t.home;e.bid(t,0,0);C.day(1,false);assert.equal(h.owner,'public');
C.company(0,180000,0,0,'새길',0);e.bid(t,0,0);C.day(2,false);assert.equal(h.owner,0);
e.terms(h);e.terms(h);h.term=6;h.units[30].open=true;C.day(3,true);assert.equal(h.units[30].rent,0);assert.equal(h.deposit,8000000);
for(let j=4;j<=9;j++)C.day(j,true);assert.equal(h.deposit,6000000);assert.equal(e.rent(h),900000);
let basis=h.basis;e.parcel(t,0,30);assert.equal(h.land+h.units[30].land,10000);assert.equal(h.basis+h.units[30].basis,basis);assert.match(e.sell(t,0,90000000),/없음/);
s=init();t=s.towns[0];assert(!e.listedMedia(t.media[0]));assert.match(e.tradeMedia(t.media[0],0),/매물/);assert(!C.rows(9,0).includes('설립'));C.day(1,true);assert(e.listedMedia(t.media[0]));assert.equal(C.load(save()),1);assert.match(C.rows(4,0),/TV/);
s=init();x=s.listings[0];assert.match(e.propose(x,'personal',100,10000),/접수/);assert.equal(e.frozen('personal'),1002000);
C.day(5,false);assert.equal(x.holders.personal,5300);assert.equal(e.frozen('personal'),0);
for(let kind of ['분할','병합','소각']){e.corporate(x,kind);assert.equal(x.issued,x.holders.personal+x.holders.public)}
assert.equal(x.issued,9900);assert.equal(e.order(x,'personal',true,500,10000),'가용 자금 부족');
for(let n of [4999,5000,5001,5000,4999]){x.holders.personal=n;x.holders.public=10000-n;x.issued=10000;if(n===4999)x.controller=null;e.control(x);assert(n===5000||!!x.controller===(n>5000))}
s=init();x=s.listings[0];e.order(x,'personal',true,50,0);e.match(x);assert.equal(e.frozen('personal'),0);
s=init();t=s.towns[0];C.deliver(1,0,429,1,5,6);C.day(31,true);
assert.equal(t.media[2].distributed,600);assert(t.media[2].reach<=900);
t.startups={1:{...structuredClone(t.media[1]),wait:2,owner:0}};for(let i=2;i<8;i++)C.day(31*i,true);
assert(t.media[1].reach+t.startups[1].reach<=t.pop);
assert.equal(t.media[1].reach,t.media[1].groups.reduce((a,b)=>a+b));
s=init();for(let i=1;i<125;i++){C.town(i,i,i,20000,'도시'+i);if(i<8)C.company(i,100000,1,0,'AI'+i,0)}
let ms=[];for(let i=1;i<=3600;i++){
 let st=performance.now();C.day(i,i%30===0);
 if(i%30===0){ms.push(performance.now()-st);for(let stock of Object.values(s.listings))assert.equal(Object.values(stock.holders).reduce((x,y)=>x+y,0),stock.issued)}
}
assert.equal(s.month,120);let sz=C.prepare();assert(sz<20000000);console.log('PASS: cash, lending, contracts, offers, shares, media, transport, restore, 120 months, 5000 units. bytes',sz,'model p95 ms',ms.sort((a,b)=>a-b)[113]);

// Exchange integration, including native paint buffer and hit targets.
const mem=new ArrayBuffer(512*160),bytes=new Uint8Array(mem),ints=new Int32Array(mem);
function screen(){
 const n=C.paint(0,1095,654,ints,bytes);assert(n>1&&n<512);
 return Array.from({length:n},(_,i)=>{const [x,y,w,h,bg]=ints.slice(40*i,40*i+5);
 const p=160*i+28;
 assert(x>=0&&y>=0&&(bg===90||x+w<=1095&&y+h<=654));
 return {x,y,w,h,label:Buffer.from(bytes.subarray(p,bytes.indexOf(0,p))).toString('utf8')}})
}
function press(name){let v=screen().find(c=>c.label===name);assert(v,'missing '+name);C.click(10,0,v.x+Math.floor(v.w/2),v.y+Math.floor(v.h/2))}
function stock(t,n,owner=0){let z=t.listings.issuer0;z.holders.public-=n;z.holders[owner]=n;z.basis[owner]=n*z.price;e.control(z);return z}
s=init(2);assert.equal(e.rivals().length,8);
let companyBalance=s.companies[0].cash,personalBalance=s.people.personal.cash;
press('상세 거래');press('한결주택');press('매수');press('확정');assert(e.frozen('personal')>0);assert.equal(e.frozen(0),0);
C.day(1,false);x=s.listings.issuer0;assert.equal(x.holders.personal,10);assert.equal(s.companies[0].cash,companyBalance);
let personalNow=s.people.personal.cash;assert(personalNow<personalBalance);
press('회사');press('매수');press('확정');C.day(2,false);assert.equal(s.people.personal.cash,personalNow);assert.equal(x.holders[0],10);
assert.equal(C.charge(0),Math.ceil((companyBalance-s.companies[0].cash)/1000));
press('개인');press('전량 10');press('매도');press('확정');C.day(3,false);assert.equal(x.holders.personal,0);assert.equal(x.holders[0],10);
e.dividend(x,100);let beforePay=s.companies[0].cash,savePay=save();C.day(8,false);assert.equal(s.companies[0].cash,beforePay+1000);let afterPay=save();C.load(savePay);C.day(8,false);assert.equal(save(),afterPay);
s=init(2);x=stock(s,5000);assert.equal(x.controller,null);x.holders[0]++;x.holders.public--;e.control(x);assert.equal(x.controller,'0');x.holders[0]--;x.holders.public++;e.control(x);assert.equal(x.controller,'0');x.holders[0]--;x.holders.public++;e.control(x);assert.equal(x.controller,null);
s=init(2);x=stock(s,4500);x.holders.personal=3000;x.holders.public-=3000;e.control(x);assert(e.mergerQuote(x,0,false).why);assert.equal(x.controller,null);
s=init(2);x=stock(s,7499);assert(e.mergerQuote(x,0,false).why);x.holders[0]++;x.holders.public--;e.control(x);
t=s.towns[0];t.media[2].owner=x.id;let bid0=e.mergerQuote(x,0,false);assert(!bid0.why);let cash0=s.companies[0].cash+s.people[x.id].cash-bid0.cash;
assert.match(e.combine(x,0,bid0),/합병 완료/);assert.equal(s.companies[0].cash,cash0);assert(!s.listings[x.id]);assert.equal(t.media[2].owner,0);assert.equal(e.rivals().length,8);
s=init(2);x=stock(s,7500);x.price=12000;let stockOffer=e.mergerQuote(x,0,true);assert.equal(stockOffer.issue,3000);
e.combine(x,0,stockOffer);assert.equal(s.listings[0].issued,13000);assert.equal(s.listings[0].controller,null);
s=init(2);x=s.listings.issuer3;press('상세 거래');press('회사');press('온누리전파');press('75%까지');press('＋1%');press('공개매수');press('확정');assert(x.tender);C.day(5,false);assert.equal(x.controller,'0');press('경영권');press('＋ 5%');press('적용');assert.equal(x.policy,40);
s=init(2);x=s.listings.issuer1;s.people[x.id].cash=-1000000000;s.people[x.id].bankrupt=5;
e.order(x,'personal',true,2,Math.floor(x.price*.9/10)*10);C.day(1,true);assert(!s.listings[x.id]);assert(s.listings.issuer8);assert(!s.orders.some(o=>o.stock===x.id));assert.equal(e.rivals().length,8);assert.equal(e.frozen('personal'),0);
for(let goal of [5,20]){
 for(let j=0;j<20;j++){C.rows(0,0);C.click(0,0,0,goal===5?3000:9000)}
 s=init(2);assert.equal(e.rivals().length,goal);for(let i=1;i<=48;i++){C.day(i,true);assert(e.rivals().length>=5&&e.rivals().length<=20);for(let a of Object.values(s.listings))assert.equal(a.issued,Object.values(a.holders).reduce((a,b)=>a+b,0))}
}
console.log('PASS: market paint, personal/company cash, dividends, 50/75%, merger, policy, liquidation and 5–20 rivals');

// After a split, an issued dividend remains attached to the shareholder of record.
s=init(2);x=s.listings[0];personalNow=s.people.personal.cash;e.dividend(x,100);e.corporate(x,'분할');C.day(5,false);assert.equal(s.people.personal.cash-personalNow,520000);
assert.equal(s.paid.personal,520000);C.day(5,false);assert.equal(s.paid.personal,520000);
s=init(2);x=s.listings.issuer0;let sibling=s.listings.issuer1;
for(let q of [x,sibling]){q.holders[0]=7500;q.holders.public-=7500;e.control(q)}
assert.match(e.mergerQuote(sibling,x.id,true).why,/시가총액/);
let plan=e.mergerQuote(x,sibling.id,true);assert.equal(plan.why,'');
e.combine(x,sibling.id,plan);assert.equal(sibling.issued,Object.values(sibling.holders).reduce((a,b)=>a+b,0));assert(!s.listings[x.id]);
s=init(2);x=stock(s,7500);plan=e.mergerQuote(x,0,false);x.price+=10;
let start=save();assert.match(e.combine(x,0,plan),/변경/);assert.equal(save(),start);
s=init(2);x=s.listings.issuer0;let previous=s.people.personal.cash;assert.match(e.order(x,'personal',true,1000,x.price),/부족/);assert.equal(s.people.personal.cash,previous);assert.equal(s.companies[0].cash,80000000);
for(let i=1;i<=12;i++)C.day(i*30,true);
assert(x.payout>0);assert(s.dividends.some(d=>d.from===x.id));console.log('PASS: annual payout, parent dilution, stale quote rejection, cash limits');

// Native viewport hit testing and contextual business actions.
function propertyRows(){
 const n=C.property(0,855,528,ints,bytes);
 return Array.from({length:n},(_,i)=>{
  let [x,y,w,h]=ints.slice(i*40,i*40+4),p=i*160+28;
  assert(x>=0&&y>=0&&(ints[i*40+4]===90?w<855&&h<528:x+w<=855&&y+h<=528));
  return {x,y,w,h,label:Buffer.from(bytes.subarray(p,bytes.indexOf(0,p))).toString('utf8')}
 })
}
function act(label){
 let row=propertyRows().find(v=>v.label.startsWith(label));
 assert(row,'no action '+label+' '+propertyRows().map(v=>v.label).slice(-9));
 C.click(11,0,row.x+Math.floor(row.w/2),row.y+Math.floor(row.h/2))
}
s=init(2);t=s.towns[0];C.images=Array.from({length:4},()=>new Uint8Array(256*384*5));
C.anchor(5,500,400);C.anchor(6,500,430);
C.images[0][(256*100+128)*5+3]=255;assert.equal(C.findAsset(500,180,2),5);
C.images[1][(256*70+128)*5+3]=255;assert.equal(C.findAsset(500,180,2),6);
assert.equal(C.findAsset(500,181,2),2);assert.equal(C.openAsset(5,2),0);
assert(C.openAsset(5,0));assert(!propertyRows().some(r=>r.label.includes('방송국')));act('아파트 매입 ·');act('아파트 매입 제안');act('취소');assert.equal(s.pending.length,0);
act('아파트 매입 제안');act('확정');C.day(1,false);assert.equal(t.home.owner,0);
assert.equal(propertyRows().filter(v=>/^[1-4][0-1][0-9] /.test(v.label)).length,40);act('402 공실');act('입주자 모집');C.day(2,true);assert.equal(t.home.units[31].rent,30000);
act('건물 설명으로');act('소유 회사 주식시장');assert(C.exchangeRequested());
for(let i=0;i<3;i++){
 s=init(2);t=s.towns[0];assert(C.openAsset(6+i,0));assert(!propertyRows().some(v=>v.label.startsWith('매체 인수')));for(let j=1;j<=1+4*i;j++)C.day(j,true);assert(e.listedMedia(t.media[i]));act('매체 인수 ·');act('매체 인수 ');act('확정');assert.equal(t.media[i].owner,0);
 act('＋ 30');assert.equal(t.media[i].budget,150000);
 if(i===2){act('＋ 100부');assert.equal(t.media[i].print,1100)}
 act('자사 광고');act('확정');assert(t.media[i].ad);
 C.day(12,true);assert(t.media[i].ad?.id!==0);assert(s.events.some(v=>v[1].includes('회 제공')));
 let copy=save();assert(C.load(copy));assert(C.openAsset(6+i,0));assert(propertyRows().some(c=>c.label.includes('내 회사')))
}
assert(C.openAsset(98,0));assert(!propertyRows().some(r=>/방송국|주식시장|인쇄소|아파트/.test(r.label)));act('지도 중심 이동');assert.equal(C.focus(),98);
console.log('PASS: visible pixels, overlapping roofs, all 40 apartments, lease, buy, media edits, advertising, restore, navigation');
for(let j=0;j<20;j++){C.rows(0,0);C.click(0,0,0,9000)}
s=init(2);s.towns[0].home.owner='issuer19';
assert(C.openAsset(5,0));act('소유 회사 주식시장');assert(C.exchangeRequested());
press('종합 분석');
assert(screen().some(row=>row.label==='3/3'||row.label.includes('3 / 3쪽')));
assert(screen().some(row=>row.label.includes(s.listings.issuer19.name)));
console.log('PASS: building owner on third market page');

s=init(2);t=s.towns[0];
assert(C.openAsset(98,0));act('관심 건물 등록');
act('건물 매입');act('취소');assert.equal(t.lots[98].owner,'public');
let before=s.companies[0].cash,priv=s.people.personal.cash;
act('건물 매입');act('확정');assert.equal(t.lots[98].owner,0);assert(s.companies[0].cash<before);
act('월세 − 1');act('집중 관리');act('자동 모집');C.day(1,true);assert.equal(t.lots[98].net,-6000);
act('자동 모집');C.day(2,true);assert.equal(t.lots[98].lease,11);assert(t.lots[98].net>0);
assert(C.openAsset(99,0));propertyRows();assert.equal(t.lots[99].owner,'public');assert.equal(t.lots[99].care,1);
assert.equal(t.lots[98].star,true);assert.notEqual(t.lots[99].star,true);
assert(C.load(save()));t=e.model().towns[0];assert(C.openAsset(98,0));assert.equal(t.lots[98].care,2);
act('임대 · 수리');act('수리');act('확정');assert.equal(t.lots[98].condition,100);
act('매각');act('확정');assert.equal(t.lots[98].owner,'public');assert.equal(e.model().people.personal.cash,priv);
assert(C.openAsset(99,0));e.model().companies[0].cash=0;act('건물 매입');act('확정');assert.equal(t.lots[99].owner,'public');
console.log('PASS: separate lot selection, bookmarks, buy, rent, care, restore, sale, insufficient funds');

s=init(2);t=s.towns[0];C.town(1,25,25,200,'강릉');
C.civic.begin();C.civic.claim(0,55,0);C.civic.claim(0,56,0);C.civic.claim(0,57,2);C.civic.claim(1,88,0);C.civic.end();
assert.equal(s.state.capital,0);assert.equal(t.council.hall,55);assert.equal(s.towns[1].council.hall,88);
assert(C.civic.open(55));let cashBefore=s.companies[0].cash;
assert(!propertyRows().some(r=>/^(세율|주택 공급$|균형 개발$|도로와 기반시설$|회사 자금으로)/.test(r.label)));
function cityButton(label){
 const rows=C.rows(6,0).split('\n').map(l=>l.split('|'));
 for(let [j,r] of rows.entries())for(let [i,v] of r.entries())if(v.startsWith('+'+label)){C.click(6,0,j,Math.floor((i+.5)*10000/r.length));return}
 throw Error(JSON.stringify(rows))
}
cityButton('대구 기부');cityButton('취소');assert.equal(t.council.cash,0);
cityButton('기부액');cityButton('기부액');cityButton('대구 기부');cityButton('확정');
assert.equal(t.council.cash,5000*1000);assert.equal(s.companies[0].cash,cashBefore-5000*1000);
t.council.rate=25;t.council.policy=3;C.day(3,true);assert(C.civic.boost(0)>0);assert.equal(t.council.rate,3);assert.equal(C.civic.boost(1),0);
assert.equal(t.council.cash,5000*1000+t.council.tax-t.council.share+t.council.grant-t.council.spent);
assert(C.civic.open(55));
const cashH=s.companies[0].cash,budgetH=t.council.cash;
act('시청에 기부하기');act('취소');assert.equal(s.companies[0].cash,cashH);
act('기부액');act('시청에 기부하기');act('확정');
assert.equal(t.council.cash,budgetH+1000000);assert.equal(s.companies[0].cash,cashH-1000000);
assert.equal(t.council.gift,1000000);
assert(C.civic.open(56));assert(!propertyRows().some(r=>/^(항만 도시|주택 우선|균형 발전)$/.test(r.label)));
assert(C.civic.open(57));act('이 해안');act('확정');assert.equal(C.civic.request(),57);
let funds=t.council.cash;assert(C.load(save()));assert.equal(e.model().towns[0].council.cash,funds);
console.log('PASS: separated building screens, city halls, donation confirmation, tax, growth, treasury balances, capital, waterfront permit');

s=init(2);x=s.listings.issuer0;press('상세 거래');press('회사');press('한결주택');press('지분율');press('5%');press('매수');press('확정');
C.day(1,false);assert.equal(x.holders[0],500);assert(x.price>s.fills[0].p);assert(screen().some(v=>v.label.includes('보유 500주 (5.0%)')));
press('매도');press('확정');C.day(2,false);assert.equal(x.holders[0],0);assert(x.price<s.fills[0].p);
for(let j=1;j<=36;j++)C.day(j*30,true);
assert.equal(x.yearEnds.length,3);assert.equal(x.monthEnds.length,30);press('30개월');press('30년');
s=init(2);t=s.towns[0];C.openAsset(98,0);act('건설 ·');act('호텔');act('착공 검토');act('취소');assert.equal(t.lots[98].owner,'public');
act('착공 검토');act('확정');assert.equal(t.lots[98].work,8);assert.equal(C.rebuilt(98,0),4);
C.day(1,true);assert.equal(t.lots[98].net,0);assert(C.load(save()));t=e.model().towns[0];
for(let j=2;j<=8;j++)C.day(j*30,true);assert.equal(C.rebuilt(98,0),300);
C.day(270,true);assert(t.lots[98].net>0);assert.equal(t.lots[98].business.name,'호텔');assert.equal(t.lots[98].lease,0);C.openAsset(98,0);act('건설 ·');act('착공 검토');act('취소');assert.equal(t.lots[98].business.name,'호텔');
console.log('PASS 5% trade, market impact, closing prices, reconstruction, hotel operations and save/load')

s=init(2);t=s.towns[0];C.openAsset(111,0);act('건설 ·');act('백화점');act('착공 검토');act('확정');
for(let j=1;j<=10;j++)C.day(j*30,true);
C.openAsset(111,0);act('상품 직접 운영');act('카메라');act('지역 도매');act('확정');act('가격 ＋');
C.day(330,true);let product=t.lots[111].shop[0];assert(product.sold>0);assert.equal(product.stock+product.sold,product.bought);
assert(C.load(save()));C.openAsset(111,0);act('상품 추가');act('커피');act('전문 공급');act('확정');assert.equal(e.model().towns[0].lots[111].shop.length,2);
console.log('PASS retail stock, replenishment, sales, price and second product')

act('구매 중지');C.day(360,true);assert.equal(e.model().towns[0].lots[111].shop[1].bought,0);
act('공급처 변경');act('지역 도매');assert.equal(e.model().towns[0].lots[111].shop[1].vendor,0);
s=init(2);press('상세 거래');press('회사');press('한결주택');press('과반까지');press('매수');assert(screen().some(r=>r.label.includes('예약 후 가용')));press('취소');press('체결·배당');press('주주 구성');
assert(screen().some(r=>r.label.includes('주당순자산')));assert(screen().some(r=>r.label.includes('일반 주주')));
console.log('PASS supplier switch, stop purchases, stake preview and tabs')

s=init(1);t=s.towns[0];const tv=t.media[0];
assert(!C.rows(4,0).includes('+인수'));assert.match(e.tradeMedia(tv,0),/매물/);
C.day(1,true);assert.match(C.rows(9,0),/다음 매물/);
const offer=tv.listing;assert(offer);assert(C.load(save()));s=e.model();t=s.towns[0];
assert(e.listedMedia(t.media[0]));assert.match(e.tradeMedia(t.media[0],0,offer),/매물/);
for(let j=2;j<=4;j++)C.day(j,true);
assert(!e.listedMedia(t.media[0]));assert.match(e.tradeMedia(t.media[0],0),/매물/);
C.day(5,true);assert.match(e.tradeMedia(t.media[1],0),/완료/);
C.openAsset(7,0);act('편성 ·');act('매물 등록 ·');act('확정');assert(e.listedMedia(t.media[1]));
act('매물 등록 취소');act('확정');assert(!e.listedMedia(t.media[1]));
C.openAsset(99,0);act('건물 매입');act('확정');act('생산·연구');act('광산');act('광산 개설 검토');act('확정');
C.day(6,true);assert(t.lots[99].industry.made>0);assert(C.load(save()));C.openAsset(99,0);
assert(propertyRows().some(v=>v.label.includes('철광석')));
console.log('PASS listing expiry, stale quotes, seller withdrawal, active mine after reload')

s=init(2);t=s.towns[0];for(let day=1;day<=14;day++)C.day(day*30,true)
for(const tile of [5,6,7,8,99]){
 assert(C.openAsset(tile,0));const cells=propertyRows();
 assert(cells.length<512);assert(cells.filter(c=>!c.label&&c.w>2&&c.w<36).length>=20);
}
press('상세 거래');press('투자 지표 보기');press('계좌별 평가');assert(screen().some(v=>v.label==='수익률'));
console.log('PASS 12-month building charts and account comparison')

s=init(2);C.day(30,true);C.day(60,true);const entry=C.rows(3,0).split('\n').findIndex(r=>r.includes('12개월 그래프'));assert(entry>0);
C.click(3,0,entry,500);assert(C.exchangeRequested());assert(screen().some(r=>r.label.startsWith('도시사업 세후 순현금')));
press('30일');assert(screen().some(r=>r.label.startsWith('기간 등락')));
console.log('PASS headquarters cash flow and share chart switching')

s=init(2);assert(e.rivals().every(x=>x.branch&&s.towns[x.branch.town].lots[x.branch.tile].owner===x.id));
assert.equal(new Set(e.rivals().map(x=>x.branch.tile)).size,e.rivals().length);
const action18=l=>{const v=screen().find(c=>c.label.startsWith(l));assert(v,l);C.click(10,0,v.x+4,v.y+4)};
press('종합 분석');press('해솔유통');press('회사 개요');x=s.listings.issuer7;
action18('대구 '+x.branch.tile);assert.equal(C.focus(),x.branch.tile);
action18('매수 ');press('확정');C.day(1,false);assert.equal(x.holders.personal,10);
press('전량');action18('매도 ');press('확정');C.day(2,false);assert.equal(x.holders.personal,0);
C.day(30,true);assert(s.towns[0].lots[x.branch.tile].shop.some(z=>z.sold>0));
C.openAsset(x.branch.tile,0);act('소유 회사 주식시장');assert(C.exchangeRequested());
const missing=x.branch.tile;
C.scan();C.town(0,5,5,30000,'대구');for(let i=0;i<4;i++)C.site(0,i+5,5,5+i);
for(let i=200;i<224;i++)if(i!==missing)C.site(0,i,10,10);C.civic.end();
assert.notEqual(x.branch.tile,missing);assert(!s.towns[0].lots[missing]);
C.scan();C.town(0,5,5,30000,'대구');C.civic.end();
assert(!screen().some(z=>z.label==='한결주택'));
console.log('PASS compact exchange, location, sales, asset link, relocation and no vacant listings')

s=init(2,false);s.target=8;
assert.deepEqual(Object.keys(s.listings),['0']);
C.day(6,false);assert.equal(e.rivals().length,0);
C.day(7,false);assert.equal(e.rivals().length,1);
assert(s.listings.issuer0.listed&&s.listings.issuer0.branch&&s.listings.issuer0.founded===7&&s.listings.issuer0.profit===0);
C.day(13,false);assert.equal(e.rivals().length,1);
C.day(14,false);assert.equal(e.rivals().length,2);
C.company(1,80000,1,0,'Bus',0);
assert(s.listings[1].listed&&s.listings[1].founded===14);
assert.equal(e.rivals().length,3);
console.log('PASS staggered incorporation and immediate listing without earnings');

C.company(1,80000,1,0,'Bus',0);
assert.equal(s.tape.filter(z=>z[1]===1&&z[2].includes('Bus')).length,1);
assert(s.tape.some(z=>z[1]==='issuer0'&&z[2].includes('한결주택')&&z[2].includes('상장가')));
console.log('PASS IPO headlines and duplicate suppression');

for(const [kind,art] of [['카페',304],['은행',315],['저축 은행',15],['영화관',297],['식당',298]]){
 s=init(2);t=s.towns[0];
 C.modern={reset(){},description:()=>kind+' · 3년',preview:()=>art*4};
 C.openAsset(950,0);
 const view=()=>propertyRows().map(z=>z.label).join(' ');
 assert(!view().includes('월세'));act('사업체 인수');act('확정');
 const a=t.lots[950];assert.equal(a.owner,0);assert.equal(C.rebuilt(950,0),art);
 const b=a.business||a.bank;
 if(a.bank){assert(view().includes('대손 비용'));const old=b.depositRate;act('＋');assert.equal(b.depositRate,old+.25)}
 else{const old=b.price;act('＋');assert(b.price>old);act('고급');assert.equal(b.service,2)}
 C.day(30,true);assert(!a.lease);assert.equal(a.net,a.bank?b.dividend:b.revenue-b.variable-b.fixed);assert(b.cost>0);
 assert(C.load(save()));C.openAsset(950,0);assert(!view().includes('월세'));
 act('사업체 매각');act('확정');assert.equal(e.model().towns[0].lots[950].owner,'public');
 delete C.modern
}
console.log('PASS operating venues, both banks, controls, sale, restore');

s=init(2,false);t=s.towns[0];const walk=require('./walk.js');C.walk=walk;
function survey23(joined){
 C.scan();C.town(0,5,5,30000,'대구');
 walk.start(64);
 for(let x=5;x<=15;x++){C.site(0,6*64+x,x,6);walk.door(6*64+x)}
 for(let x=5;x<=15;x++)if(x!==12||joined)walk.street(5*64+x,10,0,1);
 walk.finish();C.civic.begin();C.civic.end()
}
survey23(false);
const all23=()=>Object.values(t.lots);
let park23=all23().find(a=>a.tourism),casino23=all23().find(a=>a.built===12);
assert(park23&&!park23.connected&&casino23);assert.equal(C.rebuilt(park23.tile,0),45);
C.openAsset(park23.tile,0);act('개발 비용');act('착공 검토');assert(!propertyRows().some(v=>v.label==='확정'));
survey23(true);assert(park23.connected);act('동물원');act('착공 검토');act('확정');
assert.equal(park23.work,8);
for(let i=1;i<=9;i++)C.day(i*30,true);
assert.equal(C.rebuilt(park23.tile,0),32);assert(park23.business.revenue>0);
survey23(false);C.day(300,true);assert.equal(park23.business.revenue,0);assert(park23.net<0);
C.openAsset(987,0);act('건설 ·');act('여가 ·');act('카지노');act('착공 검토');
assert(propertyRows().some(v=>v.label.includes('도시당 카지노')));assert(!propertyRows().some(v=>v.label==='확정'));
assert(C.load(save()));s=e.model();t=s.towns[0];survey23(true);C.day(330,true);assert(t.lots[park23.tile].business.revenue>0);assert.equal(all23().filter(a=>a.built===12).length,1);
console.log('PASS tourism zoning, disconnected spur, road link, zoo construction, closures, reload, casino cap');

// Simulate the town replacing the house underneath a paid zoo.
const oldZone=t.lots[park23.tile],oldAddress=oldZone.tile;
C.scan();C.town(0,5,5,30000,'대구');walk.start(64);
for(let j=5;j<=16;j++){
 walk.street(5*64+j,10,0);
 if(6*64+j===oldAddress)continue;
 C.site(0,6*64+j,j,6);walk.door(6*64+j)
}
walk.finish();C.civic.begin();C.civic.end();
assert.notEqual(oldZone.tile,oldAddress);assert(!t.lots[oldAddress]);
assert.equal(t.lots[oldZone.tile],oldZone);assert.equal(oldZone.owner,0);
assert(oldZone.connected);assert.equal(oldZone.business.name,'동물원');
assert.equal(all23().filter(a=>a.tourism).length,1);
assert.equal(all23().filter(a=>a.built===12).length,1);
console.log('PASS town redevelopment preserves paid attraction, owner and single casino');

s=init(2,false);t=s.towns[0];C.modern={reset(){},description:()=>'은행 · 2년',preview:()=>1260};
C.openAsset(920,0);let card24=propertyRows();assert(card24.some(z=>z.label==='예상 손익'));assert(!card24.some(z=>z.label==='월말부터 표시'));
act('사업체 인수');s.listings[0].controller='issuer5';act('확정');assert.equal(t.lots[920].owner,'public');
s.listings[0].controller='personal';act('사업체 인수');act('확정');C.day(30,true);
assert(propertyRows().some(z=>z.label==='지난달 손익'));act('월별 실적');act('손익 요약');
delete C.modern;
console.log('PASS no empty earnings before launch, operating dashboard, authority recheck and trends');

// Population order belongs to the UI only. Keep the selected town stable through a change in rank.
s=init(2,false);
C.town(92,10,10,55000,'서울');C.town(5,8,8,40000,'부산');C.town(21,20,20,40000,'인천');
for(const k of [4,6,9])assert(C.rows(k,0).startsWith('+1위 서울 >|'));
assert(C.rows(6,0).includes('인구 55,000명'));
cityButton('1위 서울');assert(C.rows(6,0).startsWith('+2위 부산 >|'));
cityButton('2위 부산');assert(C.rows(6,0).startsWith('+3위 인천 >|'));
cityButton('이전 도시');assert(C.rows(6,0).startsWith('+2위 부산 >|'));
C.town(0,5,5,65000,'대구');
assert(C.rows(6,0).startsWith('+3위 부산 >|'));
for(const k of [4,9])assert(C.rows(k,0).startsWith('+2위 서울 >|'));
cityButton('인구 1위');assert(C.rows(6,0).startsWith('+1위 대구 >|'));
cityButton('이전 도시');assert(C.rows(6,0).startsWith('+4위 인천 >|'));
cityButton('4위 인천');assert(C.rows(6,0).startsWith('+1위 대구 >|'));
cityButton('대구 기부');C.town(92,10,10,75000,'서울');cityButton('확정');
assert.equal(s.towns[0].council.cash,500000);assert.equal(s.towns[92].council.cash,0);
assert(C.load(save()));assert(C.rows(6,0).startsWith('+1위 서울 >|'));
assert.deepEqual(Object.values(e.model().towns).map(r=>[r.id,r.name]),[[0,'대구'],[5,'부산'],[21,'인천'],[92,'서울']]);
console.log('PASS population order, ties, selection after growth, donation identity and save/load');

{
 const model=e.model(),target=model.towns[92],tile=7751;
 target.lots={};C.site(92,7777,10,10);
 const places=()=>C.rows(6,0).split('\n')[2];
 assert(places().includes('+낚시터 짓기'));
 cityButton('낚시터 짓기');assert.equal(C.focus(),7777);
 assert(C.rows(6,0).includes('관광시설 → 낚시터'));
 const lake=target.lots[tile]={tile,built:27,owner:'public',business:{name:'낚시터'},needsRoad:true,connected:false};
 const original=globalThis.CityVenueGames,calls=[];
 globalThis.CityVenueGames={fishing(info){calls.push(info);return true}};
 try{
  assert(places().includes('+낚시터 위치|+도로 연결 필요'));
  cityButton('도로 연결 필요');assert.equal(C.focus(),tile);assert.equal(calls.length,0);
  lake.connected=true;cityButton('낚시터 위치');assert.equal(C.focus(),tile);assert.equal(calls.length,0);
  cityButton('낚시 시작');assert.deepEqual(calls,[{townId:92,tile,townName:'서울'}]);
  assert.equal(C.focus(),tile);
 }finally{if(original===undefined)delete globalThis.CityVenueGames;else globalThis.CityVenueGames=original}
 console.log('PASS city fishing location, road gate, build guide and direct start for selected town');
}

// Use the road graph, not a mocked access flag, to create fishing venues in two towns.
{
 const model=init(2,false),roads=require('./walk.js'),oldWalk=C.walk,oldGames=globalThis.CityVenueGames;
 const towns=[[0,5,30000,'대구'],[7,24,65000,'서울'],[2,43,90000,'부산']];
 const house=(y,x)=>(y+1)*64+x;
 for(const [id,y,pop,name] of towns)C.town(id,5,y,pop,name);
 const privateLot={tile:house(5,5),owner:0,built:4},work={tile:house(5,6),owner:0,project:3,work:2};
 const buildingLake={tile:house(43,12),owner:0,project:27,work:3,needsRoad:true,connected:true};
 model.towns[0].lots={[privateLot.tile]:privateLot,[work.tile]:work};
 model.towns[2].lots={[buildingLake.tile]:buildingLake};
 const lakes=id=>Object.values(model.towns[id].lots||{}).filter(a=>a.built===27);
 const survey=()=>{
  C.scan();roads.start(64);
  for(const [id,y,pop,name] of towns){
   C.town(id,5,y,pop,name);
   for(let x=5;x<23;x++){
    const tile=house(y,x);C.site(id,tile,x,y+1);roads.door(tile);roads.street(y*64+x,10,0,1);
   }
  }
  roads.finish();C.civic.begin();C.civic.end();
 };
 try{
  C.walk=roads;survey();
  const first=[lakes(0)[0],lakes(7)[0]];
  for(let pass=0;pass<3;pass++){
   survey();
   for(const [i,id] of [0,7].entries()){
    assert.equal(lakes(id).length,1);
    const a=lakes(id)[0];assert.equal(a,first[i]);assert(a.connected&&a.needsRoad);
    assert.equal(a.business.name,'낚시터');assert.equal(C.rebuilt(a.tile,id),46);
   }
   assert.equal(lakes(2).length,0);assert.equal(model.towns[2].lots[buildingLake.tile],buildingLake);
   assert.equal(buildingLake.work,3);assert.equal(buildingLake.project,27);
   assert.equal(model.towns[0].lots[privateLot.tile],privateLot);assert.equal(privateLot.built,4);
   assert.equal(model.towns[0].lots[work.tile],work);assert.equal(work.work,2);
   assert.equal(privateLot.owner,0);assert.equal(work.owner,0);
  }
  const launches=[];globalThis.CityVenueGames={fishing(info){launches.push(info);return true}};
  assert(C.goFishing());assert.equal(C.focus(),first[1].tile);
  assert.deepEqual(launches,[{townId:7,tile:first[1].tile,townName:'서울',shortcut:true}]);
  first[1].connected=false;assert(C.goFishing());assert.equal(launches[1].townId,0);
  first[0].connected=false;assert.equal(C.goFishing(),false);assert.equal(launches.length,2);
 }finally{
  C.walk=oldWalk;
  if(oldGames===undefined)delete globalThis.CityVenueGames;else globalThis.CityVenueGames=oldGames;
 }
 console.log('PASS fishing zoning, protected construction, repeated surveys, largest connected town shortcut');
}
