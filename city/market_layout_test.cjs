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
let frames=0,peak=0;
function desk(w,h){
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
  return cells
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
 return {paint,press,select}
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
for(const dims of [[300,210],[560,330],[730,436],[1095,654],[1460,872]]){
 const {paint,press,select}=desk(...dims);
 let s=init(0);
 assert.equal(Object.keys(s.listings).length,1);
 assert(!paint().some(c=>c.label==='한결주택'));
 s=init(20);
 assert.equal(Object.keys(s.listings).length,21);
 press('종합 분석');
 const first=paint();overview(first,dims[0]);
 const names=Object.values(s.listings).map(x=>x.name??s.companies[x.id]?.name);
 assert(first.filter(c=>names.includes(c.label)&&c.x<dims[0]*.3).length>=9,'nine visible listings');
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
 if(paint().some(c=>c.run&&c.label==='종합 분석'))press('종합 분석');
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
for(const dims of [[300,210],[560,330],[730,436],[1095,654],[1460,872]]){
 const world=init(),{paint,press,select}=desk(...dims);
 // HD31 keeps the same issuer strip and left navigation on all four pages.
 function page(...labels){
  const cells=paint(),nav=['회사 개요','주주 현황','주가 차트','주식 거래'].map(t=>{
   const item=cells.find(c=>c.run&&c.label===t);assert(item,t);return item
  });
  assert(nav.every(c=>c.x===nav[0].x)&&new Set(nav.map(c=>c.y)).size===4,'vertical navigation');
  for(const t of labels)assert(cells.some(c=>c.label===t&&c.x>=nav[0].x+nav[0].w),t);
  return cells
 }
 page('주당순자산','주가 추이','주가수익비율');
 const target=/한결주택/,visible=()=>paint().some(c=>c.run&&target.test(c.label));
 for(let i=1;i<Math.ceil(Object.keys(world.listings).length/5)&&!visible();i++)press('다음');
 const issuer=paint().find(c=>c.run&&target.test(c.label));
 assert(issuer&&issuer.y<paint().find(c=>c.label==='주당순자산').y,'issuer selector above panel');
 press(target);press('더보기');page('회사 보고서','시장 소식');press('주주 현황');page('주주명');
 press('주가 차트');page('30개월','30년','30일');
 for(const t of ['30개월','30년','30일'])press(t);
 press('회사 개요');page('주당순자산','주가 추이','주가수익비율');
 press('주식 거래');page('투자자 선택','매수','매도');select('회사');
 press('5%');press('＋');
 assert(paint().some(c=>c.label==='6.00%'));
 press('−');press('매수');press('취소');assert.equal(world.orders.length,0);
 press('매수');press('확정');assert.equal(world.orders.length,1);assert.equal(world.orders[0].id,0);
 assert.equal(world.orders[0].stock,world.listings.issuer0.id);
 C.day(1,false);paint()
}
console.log('PASS native stock market · 5 sizes · '+frames+' screens · max '+peak+'/512 cells · personal/company trades and cancellation');
