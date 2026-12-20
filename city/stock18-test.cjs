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
