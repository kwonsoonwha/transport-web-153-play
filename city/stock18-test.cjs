// SPDX-License-Identifier: GPL-2.0-only
// Run with node stock18-test.cjs. The exchange API is independent of screen layout.
const assert = require('node:assert/strict');
const engine = require('./city.js');
const {City: game, order, match, fee, frozen, available, model} = engine;
const personal = 'personal', company = 0;
function init() {
  game.reset(false);
  game.player(company);
  game.start();
  game.reset(true);
  game.company(company, 80000, 0, 0, '테스트운송', 0);
  game.town(0, 5, 5, 30000, '대구');
  for(let tile=1;tile<=15;tile++)game.site(0,tile,1,1);
  game.civic.end();game.day(0, false);
  model().nextStart=0;engine.exchangeInit();
  assert.equal(model().mode, 2);
}
function reload() {
  const bytes = Buffer.alloc(game.prepare());
  game.copy(bytes, 0);
  assert(game.load(bytes.toString()));
}
const stock = () => model().listings.issuer0;
const cash = id => (id === company ? model().companies[company] : model().people[id]).cash;
const total = x => Object.values(x.holders).reduce((a, b) => a+b, 0);
const post = (id, buy, n, price) => assert.match(order(stock(), id, buy, n, price), /^주문 접수/);
const cost = value => value + fee(value);

// Partially fill at a known price. Fees on the remainder must not be rounded twice.
init();
const p = 12010;
const initialPrivate = cash(personal), initialCompany = cash(company);
post(personal, true, 23, p);
assert.equal(frozen(personal), cost(23*p));
assert.equal(frozen(company), 0);
post('public', false, 7, p);
match(stock());
assert.equal(stock().holders.personal, 7);
assert.equal(frozen(personal), cost(23*p) - cost(7*p));
assert.equal(available(personal), initialPrivate - cost(23*p));
reload();
post('public', false, 16, p);
match(stock());
assert.equal(frozen(personal), 0);
assert.equal(stock().basis.personal, cost(23*p));
assert.equal(cash(personal), initialPrivate - cost(23*p));
assert.equal(cash(company), initialCompany);
assert.equal(total(stock()), stock().issued);

// Company account buys the same issuer. Selling private shares does not touch it.
post(company, true, 100, p);
post('public', false, 100, p);
match(stock());
assert.equal(cash(company), initialCompany - cost(100*p));
assert.equal(stock().basis[company], cost(100*p));
assert.equal(stock().holders[company], 100);
assert.equal(cash(personal), initialPrivate - cost(23*p));
assert.equal(game.charge(company), Math.ceil(cost(100*p)/1000));
assert.equal(Math.abs(game.charge(company)), 0); // Rounded carry may produce -0.
assert.match(order(stock(), personal, true, 10000, p), /부족/);
post(personal, false, 23, p+1000);
assert.match(order(stock(), personal, false, 1, p), /부족/);
post('public', true, 23, p+1000);
match(stock());
const gross = 23*(p+1000), gain = gross-fee(gross)-cost(23*p);
assert.equal(cash(personal), initialPrivate+gain);
assert.equal(model().realized.personal, gain);
assert.equal(stock().basis.personal, 0);
assert.equal(stock().holders.personal, 0);
assert.equal(stock().holders[company], 100);
assert.equal(cash(company), initialCompany-cost(100*p));
assert.equal(total(stock()), stock().issued);

// Shareholders at the record date keep the payout after selling and reloading.
assert.match(engine.dividend(stock(), 100), /5일/);
post(company, false, 100, p);
post('public', true, 100, p);
match(stock());
assert.equal(stock().holders[company], 0);
const afterSale = cash(company);
reload();
game.day(4, false);
assert.equal(cash(company), afterSale);
game.day(5, false);
assert.equal(cash(company), afterSale+100*100);
reload();
game.day(6, false);
assert.equal(cash(company), afterSale+100*100);
assert.equal(cash(personal), initialPrivate+gain);

// Treasury repurchase retires only public shares and releases outstanding reserves.
init();
const own = model().listings[company];
const oldPrice = own.price, oldPublic = own.holders.public, oldCount = own.issued;
const publicCash = cash('public'), privateCount = own.holders.personal;
assert.match(order(own, company, true, 1, oldPrice), /불가/);
assert.match(order(own, personal, true, 1, oldPrice), /접수/);
assert(frozen(personal)>0);
assert.match(engine.corporate(own, '소각'), /완료/);
assert.equal(frozen(personal), 0);
assert.equal(own.holders.personal, privateCount);
assert.equal(own.holders.public, oldPublic-100);
assert.equal(own.issued, oldCount-100);
assert.equal(total(own), own.issued);
assert.equal(cash('public'), publicCash+100*oldPrice);
assert.equal(cash(company), initialCompany-100*oldPrice);
assert.equal(cash(personal), initialPrivate);
console.log('PASS stock accounts, partial fees, sell limits, gains, record-date dividends, treasury retirement and reload');

// Stock dashboard actions use the same callbacks as native hit testing.
init();
const view=()=>engine.layout(730,436);
const item=text=>view().find(z=>z.label===text);
const press=text=>{const v=item(text);assert(v?.run,text);return v.run()};
press('종합 분석');
const dualCash=()=>{
 const labels=view();
 for(const [header,amount] of [['개인 가용액','2,000'],['회사 가용액','80,000']]){
  const tag=labels.find(z=>z.label===header);
  assert(tag&&labels.some(v=>v.x===tag.x&&v.y===tag.y+tag.h&&v.label===amount),header);
 }
};
dualCash();
const fact=key=>{
 const cells=view(),tag=cells.find(z=>z.label===key);
 assert(tag,key);
 return cells.find(v=>v.x===tag.x&&v.y===tag.y+tag.h)?.label;
};
press('회사 개요');
assert.equal(fact('회사 현금'),'80,000');
assert.equal(fact('시가총액'),'10.0만');
assert.equal(fact('도시사업 월순익'),'미집계');
assert.equal(fact('사업장 월매출'),'미집계');
model().companies[company].loan=1234;
assert.equal(fact('부채·예수금'),'1,234');
assert.equal(fact('추정 순자산'),'78,766');
model().companies[company].loan=0;
const chooseLine=label=>{
 const cells=view(),header=cells.find(z=>z.label.startsWith('회사명'));
 assert(header,'issuer column is missing');
 const tag=cells.find(z=>z.label===label&&z.x===header.x&&z.y>=header.y+header.h);
 assert(tag,label);
 const row=cells.find(z=>z.run&&z.y===tag.y&&z.x<=tag.x&&z.x+z.w>=tag.x+tag.w);
 assert(row,'unreachable listing '+label);
 row.run()
};
const branch=model().towns[stock().branch.town].lots[stock().branch.tile];
branch.history.unshift([model().month,135000,65000,70000,0]);
stock().annual.push(61000);
chooseLine(stock().name);
assert.equal(fact('사업장 월매출'),'135');
assert.equal(fact('도시사업 월순익'),'61');
branch.history.shift();stock().annual.pop();
chooseLine('테스트운송');
press('주가 차트');
press('5% 예상 5,010');
assert(item('500주')&&item('매도  4,990'));
assert(view().some(z=>z.label.includes('필요 예약금 5,761.5')));
assert.equal(model().orders.length,0);
press('회사');
dualCash();
assert(!view().some(z=>z.run&&/^매[수도]( |$)/.test(z.label)),'ordinary self-trade must stay disabled');
assert(item('자사주 매입')||view().some(z=>z.label.includes('자사주 매입')));
press('최대');press('자사주 매입');assert(item('확정'));press('취소');
assert.equal(model().orders.length,0);dualCash();
press('개인');
const buyPreview=()=>view().find(v=>v.label.startsWith('매수  ')).run();
buyPreview();
assert(view().some(z=>z.label.includes('개인 계좌')&&z.label.includes('시장가 매수 10주')));
assert(item('예상 결제 100.2  ·  수수료 0.2 포함'));
assert(item('지분 52.00% → 52.10%  ·  예상 가용액 1,899.8'));
assert(item('예약금 115.23  ·  예약 후 가용액 1,884.77'));
model().listings[company].price+=10;
assert(!item('확정'));
assert.match(press('다시 검토'),/가격 변경/);
model().listings[company].price-=10;
buyPreview();
model().listings[company].holders.personal--;
model().listings[company].holders.public++;
assert.match(press('다시 검토'),/지분 변경/);
model().listings[company].holders.personal++;
model().listings[company].holders.public--;
assert.equal(model().orders.length,0);
press('전량');
view().find(v=>v.label.startsWith('매도  ')).run();
assert(view().some(z=>z.label.includes('과반 지분을 잃습니다')));
assert(item('지분 52.00% → 0.00%  ·  예상 가용액 53,896'));
assert(item('예상 수령 51,896  ·  수수료 104 차감'));
press('취소');
model().mode=1;
press('전량');
assert(item('199주'));
press('＋');
assert.equal(item('매도 가능 199주').run,null);
press('−');
view().find(v=>v.label.startsWith('매도  ')).run();
model().listings[company].price+=10;
assert.match(press('다시 검토'),/가격 변경/);
assert.equal(model().orders.length,0);
press('시장 소식');
assert(item('간편 거래'));
console.log('PASS stock dashboard ownership warning, protected majority, self-trade, stale sale and news');

init();
press('종합 분석');
const firm=model().listings[company];
firm.holders={personal:5001,public:2999,issuer0:2000};
assert(item('50.01%')&&item('29.99%')&&item('20.00%'));
assert(item(model().people.issuer0.name));
press('주주 구성 >');
assert(item('5001주'));
press('간편 거래');
assert(item('주주명')&&item('주가 추이')&&item('종합 분석'));
assert(item('매수')&&item('매도')&&item('미체결 0'),'간편 거래 must show actionable trade controls');
press('종합 분석');
firm.history=[[1,10000,1],[2,11000,1]];
press('주가 비교');
assert(item('+10.00%'));
press('손익 비교');
assert(item('첫 결산 전'));
firm.office={months:[{net:13000},{net:-7000}]};
assert(item('-7')&&item('1/2'));
press('회사 개요');
assert.equal(fact('도시사업 월순익'),'-7');
press('주가 차트');
firm.holders={personal:5001,public:2999,issuer0:1000,issuer1:900,issuer2:100};
assert(item('외 2곳')&&item('10.00%'));
for(let i=1;i<=8;i++)model().listings[i]={...firm,id:i,price:11000,history:Array.from({length:365},(_,d)=>[d,10000+d,2]),office:{months:Array.from({length:12},(_,d)=>({net:(d-4)*1000}))}};
firm.history=model().listings[1].history;
press('1년');
for(const toggle of ['주가 비교','손익 비교','시세 복귀']){
 press(toggle);
 for(const [w,h] of [[584,349],[730,436],[1080,645]]){
  dualCash();
  const cells=engine.layout(w,h);
  assert(cells.length<=512,cells.length);
  const buttons=cells.filter(z=>z.run);
  for(const [i,a] of buttons.entries())for(const b of buttons.slice(i+1))assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,a.label+' '+b.label);
 }
}
console.log('PASS direct shareholder percentages, 30-day prices, monthly earnings and compact dashboard limits');
