// GPL-2.0-only. Monetary balances are thousandths. Rates are annual percentages.
(() => {
 'use strict';
 const K=1000, clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
 const is=name=>/^(저축\s*)?은행$/.test(name);
 function market(t,savings){
  const traffic=clamp(t.traffic||0,0,100)/100;
  const population=clamp(t.pop||0,0,100000);
  const size=Math.round((80000+1800*Math.sqrt(population))*(1+traffic*.35)*(savings?.58:1)*K);
  return {traffic,size,loan:savings?9.25:6.25,deposit:savings?3.5:2.5};
 }
 function init(t,a,name=a.name){
  if(a.bank)return a.bank;
  const savings=/저축/.test(name),m=market(t,savings);
  const deposits=m.size,equity=Math.round(deposits*(savings?.18:.15));
  const loans=Math.round(deposits*(savings?.91:.87));
  return a.bank={name:savings?'저축 은행':'은행',savings,deposits,loans,equity,
   loanRate:m.loan,depositRate:m.deposit,interest:0,expense:0,fees:0,loss:0,cost:0,
   net:0,dividend:0,history:[],cash:deposits+equity-loans};
 }
 // Depositors and borrowers switch gradually. Liquid reserves and capital both
 // limit lending. The two rates affect new balances before the loan book reprices.
 function forecast(t,b){
  const m=market(t,b.savings);
  const depositRate=clamp(b.depositRate,0,8),loanRate=clamp(b.loanRate,3,15);
  const premium=loanRate-m.loan;
  const depositTarget=m.size*clamp(1+.22*(depositRate-m.deposit),.35,1.65);
  const loanTarget=m.size*(b.savings?.91:.87)*clamp(1-.16*premium,.18,1.55);
  const deposits=Math.round(.78*b.deposits+.22*depositTarget);
  const loans=Math.max(0,Math.floor(Math.min(.83*b.loans+.17*loanTarget,
   deposits*.85+b.equity,b.equity/(b.savings?.14:.11))));
  const base=(b.loans+loans)/2,funds=(b.deposits+deposits)/2;
  const interest=Math.round(base*loanRate/1200),expense=Math.round(funds*depositRate/1200);
  const fees=Math.round(funds*((b.savings?.32:.47)+m.traffic*.25)/1200);
  const lossRate=(b.savings?2.05:.62)+.22*(1-m.traffic)+.24*Math.max(0,premium)**2;
  const loss=Math.round(base*lossRate/1200);
  const cost=Math.round(12*K+(m.size*.48+funds*.38+base*.17)/1200);
  return {loans,deposits,loanRate,depositRate,interest,expense,fees,loss,lossRate,cost,
   net:interest+fees-expense-loss-cost};
 }
 function month(t,a,maxDividend=Infinity){
  const b=init(t,a);
  if(b.equity<=0){Object.assign(b,{dividend:0,interest:0,fees:0,expense:0,loss:0,cost:0,net:0});return 0;}
  Object.assign(b,forecast(t,b));
  b.equity+=b.net;
  // Retain at least 40% of earnings and all capital needed to support loans.
  const reserve=Math.ceil(b.loans*(b.savings?.14:.11));
  b.dividend=Math.max(0,Math.floor(Math.min(b.net*.6,b.equity-reserve,maxDividend)));
  b.equity-=b.dividend;
  b.cash=b.equity+b.deposits-b.loans;
  b.history.unshift([b.net,b.loans,b.deposits,b.dividend,b.interest,b.expense,b.fees,b.loss,b.cost]);
  if(b.history.length>12)b.history.pop();
  return b.dividend;
 }
 function quote(t,a){
  const b=init(t,a);
  if(b.equity<=0)return {value:0,sale:0,net:0,interest:0,fees:0,expense:0,loss:0,cost:0};
  // Only settled profits affect the franchise premium. A rate change must
  // never raise today's sale price without first operating for a month.
  const m=market(t,b.savings);
  const normal=forecast(t,{...b,loanRate:m.loan,depositRate:m.deposit}).net;
  const average=(b.history.reduce((sum,row)=>sum+row[0],0)+(12-b.history.length)*normal)/12;
  const value=Math.round(clamp(b.equity*.65+average*36,b.equity*.4,b.equity*1.8));
  return {...forecast(t,b),value,sale:Math.floor(value*.98)};
 }
 const api={is,init,month,quote};
 globalThis.CityBank=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
