// SPDX-License-Identifier: GPL-2.0-only
// Verify the actual native exchange paint buffer and hit targets without a browser.
// Cell collision tests cover allocated rectangles, not font rasterization.
require('./business.js');require('./bank.js');require('./industry.js');
const assert=require('node:assert/strict'),e=require('./city.js'),C=e.City;
function init(count=8){
 C.reset(false);C.player(0);C.start();C.reset(true);
 C.company(0,80000,0,0,'새길운송',0);C.town(0,5,5,30000,'대구');
 for(let i=0;i<40;i++)C.site(0,200+i,10+i,10);C.civic.end();C.day(0,false);
 const world=e.model();world.startDate=-1000;world.target=Math.max(count,5);
 for(let j=0;j<count;j++){world.nextStart=0;e.exchangeInit()}
 return world
}
function collides(a,b){return a.x < b.x+b.w && b.x < a.x+a.w && a.y < b.y+b.h && b.y < a.y+a.h}
function overlaps(cells){
 const problems=[];
 for(const [i,a] of cells.entries()){
  if(!a.run&&!a.label)continue;
  for(const b of cells.slice(i+1)){
   if((a.run&&b.run||a.label&&b.label)&&collides(a,b))problems.push([a.label,b.label,a.x,a.y,b.x,b.y])
  }
 }
 return problems
}
const mem=new ArrayBuffer(512*160),bytes=new Uint8Array(mem),ints=new Int32Array(mem);
const decode=new TextDecoder('utf-8',{fatal:true});
let frames=0,peak=0,railClicks=0;
const railLabels=['주식시장','종합 분석','회사 보고서','상세 거래','미체결','체결·배당','보유 손익','시장 소식','배당','경영권','인수·합병'];
const menuName=c=>c.label.replace(/^미체결 \d+$/,'미체결');
const sizes=[[300,210],[560,330],[730,436],[1095,654],[1460,872]];
function desk(w,h){
 const boundary=Math.round(w*104/730);
 const sidebar=cells=>cells.filter(c=>c.run&&c.x<boundary).sort((a,b)=>a.y-b.y);
 let original;
 function paint(){
  const n=C.paint(0,w,h,ints,bytes),cells=e.layout(w,h);
  assert(n>1&&n<=512&&n===cells.length,'native paint overflow');
  frames++;peak=Math.max(peak,n);
  for(const [i,c] of cells.entries()){
   const [x,y,width,height,bg]=ints.subarray(i*40,i*40+5);
   assert.deepEqual([x,y,width,height,bg],[c.x,c.y,c.w,c.h,c.bg]);
   const p=i*160+28,end=bytes.indexOf(0,p);
   assert(end>=p&&end<=p+131);
   assert.equal(decode.decode(bytes.subarray(p,end)),c.label,'native label truncated');
   const right=bg===90?width:x+width,bottom=bg===90?height:y+height;
   assert(x>=0&&y>=0&&x<=w&&y<=h&&right>=0&&bottom>=0&&right<=w&&bottom<=h,JSON.stringify(c));
   if(c.label||c.run)assert(width>0&&height>0,'empty control '+c.label)
  }
  assert.deepEqual(overlaps(cells),[],w+'×'+h+' overlapping labels or buttons');
  const rail=sidebar(cells);
  assert.deepEqual(rail.map(menuName),railLabels,'complete left menu, independent of content');
  const geometry=rail.map(c=>[c.x,c.y,c.w,c.h]);
  original??=geometry;
  assert.deepEqual(geometry,original,'left menu must never move or resize');
  assert(rail.every(c=>c.x===rail[0].x&&c.x+c.w<=boundary));
  assert.equal(rail.filter(c=>c.bg===1).length,1,'one selected menu');
  for(const c of cells)if(c.label&&!rail.includes(c)&&!/^HD\d+$/.test(c.label))
   assert(c.x>=boundary,'content escaped into the menu: '+c.label);
  return cells
 }
 function navigate(label){
  const i=railLabels.indexOf(label);assert(i>=0,label);
  const c=sidebar(paint())[i];
  C.click(10,0,c.x+(c.w>>1),c.y+(c.h>>1));railClicks++;
  const after=paint();
  assert.equal(sidebar(after)[i].bg,1,'one click must select '+label);
  return after.filter(c=>c.x>=boundary)
 }
 function press(pattern){
  const cells=paint();
  const cell=cells.find(z=>z.run&&(typeof pattern==='string'?z.label===pattern:pattern.test(z.label)));
  assert(cell,'button not found: '+pattern);
  C.click(10,0,cell.x+(cell.w>>1),cell.y+(cell.h>>1))
 }
 function select(name){
  const cells=paint(),tag=cells.find(z=>z.label===name);
  assert(tag,'missing listing '+name);
  const x=tag.x+(tag.w>>1),y=tag.y+(tag.h>>1);
  assert(cells.some(c=>c.run&&x>=c.x&&y>=c.y&&x<c.x+c.w&&y<c.y+c.h),'unreachable '+name);
  C.click(10,0,x,y)
 }
 return {paint,press,select,navigate}
}
// The same screen must expose the quote, financials, position and order desk.
// For each header verify the paired value, not just a matching string elsewhere.
function overview(cells,w){
 const quote=cells.find(c=>c.label==='회사명'),cap=cells.find(c=>c.label==='시가총액');
 const desk=cells.find(c=>c.label.includes('시장가 주문'));
 assert(quote&&cap&&desk&&quote.x<cap.x&&cap.x+cap.w<=desk.x,'three columns required');
 const facts=['회사 현금','사업장 월매출','도시사업 월순익','부채·예수금','추정 순자산','시가총액'];
 for(const key of facts){
  const h=cells.find(c=>c.label===key);
  assert(h&&cells.some(c=>c.x===h.x&&c.y===h.y+h.h&&c.label),key+' needs a value');
 }
 for(const key of ['가용액','보유 수량','내 지분','평균 단가','평가 손익','배당률']){
  const h=cells.find(c=>c.label===key&&c.x>=desk.x);
  assert(h&&cells.some(c=>c.x===h.x+h.w&&c.y===h.y&&c.label),key+' needs an order-side value');
 }
 assert(cells.some(c=>c.run&&c.label==='30일'),'chart period missing');
 for(const side of ['매수','매도'])assert(cells.some(c=>c.x>=desk.x&&c.x+c.w<=w&&c.label.startsWith(side)),side);
}
// Click the same physical targets on every page, without returning home.
for(const dims of sizes){
 const world=init(),{navigate,press,select,paint}=desk(...dims);
 const stock=world.listings.issuer0;
 select(stock.name);select('회사');
 for(const label of [...railLabels,...railLabels.slice(0,-1).reverse()]){
  const content=navigate(label);
  assert(content.some(c=>c.label.includes(stock.name)),label+' lost selected issuer');
  if(label==='주식시장')assert(content.some(c=>c.label==='투자자 선택'));
  if(label==='체결·배당'||label==='미체결')assert(!content.some(c=>!c.label&&(c.bg===0||c.bg===6)),'empty log row has a visible fill');
  if(label==='종합 분석')assert(content.some(c=>c.label==='회사 개요'));
  if(label==='회사 보고서')assert(content.some(c=>c.label==='주가 차트'));
  if(label==='상세 거래')assert(content.some(c=>c.label==='주주 구성'));
  if(label==='배당')assert(content.some(c=>c.label.includes('주당 배당')));
  if(label==='경영권')assert(content.some(c=>c.label.includes('지배 주주')));
  if(label==='인수·합병')assert(content.some(c=>c.label==='현금 지급'));
 }
 // Sidebar shortcuts also work during order review and in an empty filter.
 press('1%');press('＋');press('매수');assert(paint().some(c=>c.label==='확정'));
 navigate('시장 소식');assert(!paint().some(c=>c.label==='확정'));
 assert.equal(world.orders.length,0);assert.equal(e.frozen(0),0);
 navigate('종합 분석');press('관심');assert(paint().some(c=>c.label==='전체 종목 보기'));
 navigate('주식시장');navigate('종합 분석');press('주가 비교');
 navigate('회사 보고서');navigate('상세 거래');press('지분율');
 navigate('주식시장');assert(paint().some(c=>c.label==='투자자 선택'));
}
for(const dims of sizes){
 const {paint,press,select}=desk(...dims);
 let s=init(0);
 assert.equal(Object.keys(s.listings).length,1);
 assert(!paint().some(c=>c.label==='한결주택'));
 s=init(20);
 assert.equal(Object.keys(s.listings).length,21);
 press('종합 분석');
 const first=paint();overview(first,dims[0]);
 const names=Object.values(s.listings).map(x=>x.name??s.companies[x.id]?.name);
 const quoteX=first.find(c=>c.label==='회사명').x;
 assert(first.filter(c=>names.includes(c.label)&&c.x===quoteX).length>=9,'nine visible listings');
 press('다음');overview(paint(),dims[0]);press('이전');
 select('한결주택');
 const stock=s.listings.issuer0;
 const initial=s.people.personal.cash,corp=s.companies[0].cash;
 overview(paint(),dims[0]);press('회사 개요');overview(paint(),dims[0]);press('주가 차트');
 press(/^매수\s/);press('취소');
 assert.equal(s.orders.length,0);assert.equal(e.frozen('personal'),0);
 press(/^매수\s/);press('확정');
 assert.equal(s.orders.length,1);
 assert.equal(s.orders[0].stock,stock.id);assert.equal(s.orders[0].id,'personal');
 assert(e.frozen('personal')>0);assert.equal(e.frozen(0),0);
 C.day(1,false);assert.equal(stock.holders.personal,10);assert(s.people.personal.cash<initial);
 assert.equal(s.companies[0].cash,corp);
 const cash=s.people.personal.cash;
 press('회사');press(/^매수\s/);press('확정');
 assert(e.frozen(0)>0);assert.equal(e.frozen('personal'),0);
 C.day(2,false);assert.equal(stock.holders[0],10);assert.equal(s.people.personal.cash,cash);
 press('개인');overview(paint(),dims[0]);press('전량');press(/^매도\s/);press('확정');
 C.day(3,false);assert.equal(stock.holders.personal,0);assert.equal(stock.holders[0],10);
 C.day(30,true);paint();press('상세 거래');paint();press('간편 거래');
 assert(paint().some(c=>c.label==='매수'),'간편 거래 must reopen the exchange');
 press('종합 분석');
 overview(paint(),dims[0]);
 // A late-game chart must leave enough native cells for the order controls.
 for(const x of Object.values(s.listings)){
  x.history=Array.from({length:365},(_,i)=>[s.date-364+i,x.price+(i%9)*100,42]);
  if(x.sector)x.annual=Array.from({length:12},(_,i)=>(i-6)*20000);
 }
 for(const l of ['1년','주가 비교','손익 비교','시세 복귀']){
  press(l);overview(paint(),dims[0]);
  assert(paint().some(z=>/^매수/.test(z.label)),'order controls lost under long chart')
 }
}
for(const dims of sizes){
 const world=init(),{paint,press,select}=desk(...dims);
 // HD32 keeps the selected stock, financials, owners, cash and orders visible together.
 function table(cells,who){
  const names=['회사명','현재가','등락률','PER','내 지분','평가액'];
  const first=cells.find(c=>c.label===names[0]);assert(first,'company table missing');
  const heads=names.map(t=>{
   const header=cells.find(c=>c.label===t&&c.y===first.y);assert(header,t);return header
  });
  assert(heads.every((c,i)=>!i||c.x>heads[i-1].x),'ordered market columns');
  const under=(h,c)=>c.x+c.w/2>=h.x&&c.x+c.w/2<h.x+h.w;
  const prices=new Set(),rows=new Set();
  for(const a of Object.values(world.listings)){
   const label=a.name??world.companies[a.id]?.name;
   const name=cells.find(c=>c.label===label&&under(first,c)&&c.y>first.y);
   if(!name)continue;
   assert(!rows.has(name.y),'one issuer per row');rows.add(name.y);
   const row=heads.map(h=>{
    const v=cells.find(c=>c.label&&under(h,c)&&c.y===name.y);
    assert(v,label+' missing '+h.label);return v.label
   });
   const number=t=>Number(t.replaceAll(',','').replace('%',''));
   const qty=a.holders[who]||0;
   assert.equal(number(row[1]),a.price/1000,label+' price');prices.add(row[1]);
   assert.equal(number(row[4]),qty*100/a.issued,label+' owned percentage');
   assert.equal(number(row[5]),qty*a.price/1000,label+' stock value');
  }
  assert.equal(rows.size,5,'five visible stock rows');
  assert(prices.size>=3,'distinct quotes for simultaneous comparison')
 }
 function exchange(){
  const cells=paint();
  const need=t=>{const c=cells.find(z=>z.label===t);assert(c,'missing '+t);return c};
  const nav=['종합 분석','상세 거래','체결·배당','시장 소식'].map(need);
  assert(nav.every(c=>c.run&&c.x===nav[0].x)&&new Set(nav.map(c=>c.y)).size===nav.length,'fixed menu');
  const firms=Object.values(world.listings).filter(x=>x.sector&&cells.some(c=>c.label===x.name));
  assert(firms.length>=4,'multiple stocks must be visible for comparison');
  const quote=need(firms[0].name),metrics=need('주당순자산'),holders=need('주주명'),graph=need('주가 추이'),accounts=need('투자자 선택');
  assert(quote.x<metrics.x&&holders.x<graph.x&&quote.y<holders.y&&holders.y<accounts.y);
  need('주가수익비율');
  for(const key of ['개인','회사','30일','30개월','30년','매수','매도','최대'])need(key);
  assert(need('매수').x>accounts.x&&need('매도').x>accounts.x);
  return cells
 }
 const pending=n=>assert(paint().some(c=>c.run&&c.label==='미체결 '+n),'unreachable pending count '+n);
 const stock=world.listings.issuer0;
 const initial=exchange();table(initial,'personal');
 // Buy using a company account, changing one control only. Never sell a phantom holding.
 select(stock.name);select('회사');
 assert.notDeepEqual(exchange().map(c=>c.label),initial.map(c=>c.label));
 for(const t of ['30개월','30년','30일']){press(t);exchange()}
 press('1%');press('＋');press('매수');table(paint(),0);press('취소');
 assert.equal(world.orders.length,0);assert.equal(e.frozen(0),0);pending(0);
 select(stock.name);press('1%');press('＋');press('매수');press('확정');
 assert.equal(world.orders.length,1);assert.equal(world.orders[0].id,0);
 assert.equal(world.orders[0].stock,stock.id);assert.equal(world.orders[0].left,100);pending(1);
 C.day(1,false);pending(0);assert.equal(stock.holders[0],100);
 assert(!paint().some(c=>c.label.includes('주문 접수 100주')),'stale acceptance after settlement');
 table(paint(),0);press('전량');press('매도');table(paint(),0);press('확정');
 assert.equal(world.orders[0].left,100);assert.equal(world.orders[0].buy,false);pending(1);
 C.day(2,false);pending(0);assert.equal(stock.holders[0],0);
 select(stock.name);press('0.1%');press('＋');press('매수');press('확정');
 assert.equal(world.orders[0].left,10);pending(1);press('미체결 1');
 press(/한결주택.*매수.*10주.*취소/);
 assert.equal(world.orders.length,0);assert.equal(e.frozen(0),0);
 press('간편 거래');exchange();pending(0);
}
// Start where a new player actually lands, before the first rival goes public.
for(const dims of sizes){
 const world=init(0),stock=world.listings[0];
 const {paint,press,select}=desk(...dims);
 select('회사');press('신주 발행');press('과반 유지');press('발행 검토');press('확정');
 assert.equal(stock.issued,10399);
 select('개인');
 const labels=paint().map(c=>c.label);
 assert(labels.includes('50.005%')&&labels.includes('49.995%'));
 assert(!labels.includes('50.00%'));
 assert.equal(stock.controller,'personal')
}
for(const dims of sizes){
 const {paint,press,select}=desk(...dims);
 const world=init(0),stock=world.listings[0],company=world.companies[0],before=company.cash;
 const personal=world.people.personal.cash;
 select('회사');press('신주 발행');
 assert(paint().some(c=>c.label==='196주'));
 press('과반 유지');assert(paint().some(c=>c.label==='399주'));
 assert(paint().some(c=>c.label.includes('50.005%')));
 press('발행 검토');assert(!paint().some(c=>c.label.includes('과반 상실')));press('취소');
 press('−');press('최대');press('발행 검토');
 assert(paint().some(c=>c.label.includes('과반 상실')));
 assert(paint().some(c=>c.label.includes('회사 순유입')));
 press('취소');assert.equal(company.cash,before);assert.equal(stock.issued,10000);
 press('뒤로');press('신주 발행');press('발행 검토');stock.price=8900;
 press('다시 검토');assert.equal(company.cash,before);assert.equal(stock.issued,10000);
 stock.price=10000;press('뒤로');press('신주 발행');press('최대');press('발행 검토');press('확정');
 assert.equal(stock.issued,12000);assert.equal(company.cash,before+17820000);
 assert.equal(world.people.personal.cash,personal);
 press('신주 발행');assert(paint().some(c=>c.label.includes('30일 후 재발행')));
 assert(!paint().some(c=>c.run&&c.label==='발행 검토'));
 const b=Buffer.alloc(C.prepare());C.copy(b,0);assert(C.load(b.toString()));
 assert.equal(e.issueLimit(e.model().listings[0],9000),0)
}
// Click the account row first, and use only the home order controls.
for(const dims of sizes){
 const {paint,press,select}=desk(...dims);
 const world=init(0),stock=world.listings[0],company=world.companies[0];
 const privateCash=world.people.personal.cash,corp=company.cash,market=world.people.public.cash;
 const issued=stock.issued,float=stock.holders.public,privateShares=stock.holders.personal;
 select('회사');
 assert(paint().some(c=>c.label==='자사주 매입'),'first issuer must offer a company buyback');
 press('1%');press('＋');press('자사주 매입');press('취소');
 assert.equal(company.cash,corp);assert.equal(stock.issued,issued);assert.equal(e.frozen(0),0);
 // Switching to personal trading cannot reuse an old buyback quantity.
 select('개인');assert(!paint().some(c=>c.label==='자사주 매입'||(c.label==='매수'&&c.run)));
 select('회사');press('1%');press('＋');press('자사주 매입');press('확정');
 const spent=100*stock.price;
 assert.equal(stock.issued,issued-100);assert.equal(stock.holders.public,float-100);
 assert.equal(stock.holders.personal,privateShares);assert.equal(stock.holders[0]||0,0);
 assert.equal(company.cash,corp-spent);assert.equal(world.people.public.cash,market+spent);
 assert.equal(world.people.personal.cash,privateCash);assert.equal(world.orders.length,0);
 assert.equal(C.charge(0),spent/1000,'native company must be charged exactly once');
 assert.equal(C.charge(0),0);
 // No silent repricing of a previously reviewed retirement.
 press('＋');press('자사주 매입');stock.price+=10;
 assert(!paint().some(c=>c.label==='확정'&&c.run),'stale buyback must be reviewed again');
 assert.equal(company.cash,corp-spent);assert.equal(stock.issued,issued-100);
}
for(const dims of sizes){
 const world=init(0),stock=world.listings[0],company=world.companies[0];
 const {paint,press,select,navigate}=desk(...dims);
 select('회사');
 for(const label of ['종합 분석','회사 보고서','상세 거래']){
  navigate(label);
  const cash=company.cash,issued=stock.issued;
  press('＋');press('자사주 매입');
  assert(paint().some(c=>c.label.includes('소각')),'must disclose retirement before confirmation');
  press('취소');assert.equal(company.cash,cash);assert.equal(stock.issued,issued);
  press('자사주 매입');press('확정');
  assert(stock.issued<issued);assert.equal(company.cash,cash-(issued-stock.issued)*stock.price);
 }
}
{
 const world=init(0),stock=world.listings[0],company=world.companies[0];
 const {paint,press,select}=desk(730,436);
 C.company(0,stock.price/1000,0,0,'새길운송',0);
 select('회사');press('최대');press('자사주 매입');press('확정');
 assert.equal(company.cash,0);assert.equal(stock.issued,9999);
 assert.equal(stock.holders.public,4799);
 assert(!paint().some(c=>c.label==='자사주 매입'&&c.run),'zero cash cannot fund another retirement');
}
for(const dims of sizes){
 const {paint,press,select}=desk(...dims);
 const world=init(1),rival=world.listings.issuer0,company=world.companies[0];
 const personal=world.people.personal.cash;
 // A budget for exactly one share must work even when the default increment is 1%.
 const limit=Math.floor(rival.price*115/1000)*10;
 const budget=Math.ceil((limit+e.fee(limit))/1000);
 C.company(0,budget,0,0,'새길운송',0);
 select('회사');select(rival.name);press('＋');press('매수');press('확정');
 assert.deepEqual(world.orders.map(o=>[o.id,o.stock,o.left]),[[0,rival.id,1]]);
 assert.equal(e.frozen(0),limit+e.fee(limit));assert.equal(e.frozen('personal'),0);
 C.day(1,false);assert.equal(rival.holders[0],1);assert.equal(e.frozen(0),0);
 assert(company.cash>=0&&company.cash<budget*1000);assert.equal(world.people.personal.cash,personal);
 assert(!paint().some(c=>c.label==='매수'&&c.run),'company cannot spend personal cash');
}
for(const dims of sizes){
 const {press,select}=desk(...dims);
 const world=init(1),rival=world.listings.issuer0;
 select(rival.name);press('0.1%');press('＋');press('매수');press('확정');
 const reserve=e.frozen('personal');assert(reserve>0);
 select('회사');press('0.1%');press('＋');press('매수');press('확정');
 assert.deepEqual(world.orders.map(o=>[o.id,o.stock,o.left]),[['personal',rival.id,10],[0,rival.id,10]]);
 assert.equal(e.frozen('personal'),reserve);assert.equal(e.frozen(0),reserve);
 C.day(1,false);assert.equal(rival.holders.personal,10);assert.equal(rival.holders[0],10);
 assert.equal(e.frozen('personal'),0);assert.equal(e.frozen(0),0);
}
console.log('PASS native stock market · 5 sizes · '+frames+' screens · '+railClicks+' sidebar clicks · max '+peak+'/512 cells · personal/company trades, retirement and cancellation');
