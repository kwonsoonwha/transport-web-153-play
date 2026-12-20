// GPL-2.0-only. Run with node bank_test.cjs
'use strict';
const assert=require('node:assert/strict'),B=require('./bank.js');
const town={pop:5000,traffic:10},copy=x=>JSON.parse(JSON.stringify(x));
const names=['은행','저축 은행'];
assert(B.is('저축은행')&&!B.is('은행나무')&&!B.is('저축'));
const branches=names.map(name=>{
 assert(B.is(name));
 const a={},b=B.init(town,a,name),initial=B.quote(town,a);
 assert.equal(B.init(town,a),b);
 assert.equal(b.name,name);
 assert(initial.value>0&&initial.net>0&&initial.sale<initial.value);
 const large={pop:30000,traffic:10},busy={pop:5000,traffic:90};
 for(const t of [large,busy]){
  const local={};B.init(t,local,name);
  assert(B.quote(t,local).value>initial.value);
  assert(B.quote(t,local).net>initial.net);
 }
 const high=copy(a),cheap=copy(a),attractive=copy(a),limited=copy(a);
 high.bank.loanRate=15;high.bank.depositRate=8;
 cheap.bank.loanRate-=1;attractive.bank.depositRate+=1;
 assert.equal(B.quote(town,high).value,initial.value);
 assert(B.quote(town,high).net<0);
 assert.equal(B.month(town,high),0);
 assert(high.bank.equity<b.equity&&B.quote(town,high).value<initial.value);
 assert.equal(B.month(town,limited,100),100);
 assert.equal(limited.bank.equity,b.equity+initial.net-100);
 B.month(town,cheap);B.month(town,attractive);
 const first=B.month(town,a);
 assert.equal(b.net,initial.net);
 assert(first>0&&first<=b.net*.6);
 assert(high.bank.loss>b.loss&&high.bank.loans<b.loans);
 assert(cheap.bank.loans>b.loans&&attractive.bank.deposits>b.deposits);
 assert(attractive.bank.expense>b.expense);
 const saved=copy(a);
 for(let i=1;i<240;i++){
  const before=b.equity,payout=B.month(town,a);
  assert.equal(payout,B.month(town,saved));
  assert.equal(b.net,b.interest+b.fees-b.expense-b.loss-b.cost);
  assert.equal(b.equity,before+b.net-payout);
  assert.equal(b.equity+b.deposits,b.cash+b.loans);
  assert(b.cash>0&&b.equity>0);
  assert.equal(b.history.length,Math.min(12,i+1));
  assert.deepEqual(b.history[0],[b.net,b.loans,b.deposits,payout,b.interest,b.expense,b.fees,b.loss,b.cost]);
 }
 assert.deepEqual(a,saved);
 return {initial,b};
});
const [commercial,savings]=branches;
assert(commercial.initial.value>savings.initial.value);
assert(commercial.b.cost>savings.b.cost);
assert(commercial.b.lossRate<savings.b.lossRate);
assert(commercial.b.loanRate<savings.b.loanRate);
assert(commercial.b.depositRate<savings.b.depositRate);
console.log('PASS bank and savings bank pricing, costs, rates, losses, reserves, payouts and 240 months after reload');
