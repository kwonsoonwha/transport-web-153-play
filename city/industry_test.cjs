'use strict';
const assert=require('node:assert/strict');
require('./industry.js');
const {panel,month}=globalThis.CityIndustry;
const wallet={public:1e9,1:1e9};
const ctx={s:{month:1},K:1000,local:1,t:{name:'시험',pop:6000,traffic:20,lots:{}},
 available:id=>wallet[id],transfer:(id,v)=>{assert(Number.isSafeInteger(v));wallet[id]+=v},
 fmt:String,pm:String,row(){},cell(){}};
function screen(a,u={},chart){
 const actions={},used=new Set();
 const rendered=panel({...ctx,a,u,chart,review:(label,fn)=>{actions.confirm=fn},button:(x,y,w,label,fn)=>{
  assert(!used.has(x+','+y));used.add(x+','+y);actions[label]=fn
 }});
 assert(rendered);
 return actions
}
function settings(a,u={}){
 const home=screen(a,u);
 assert(!home['사업 종료 안내']&&!home['사업 종료 후 임대 관리로 전환']);
 assert(!home['생산 중지']&&!home['가격 ＋']);
 home[a.industry.kind===5?'연구원 배치 설정':'생산·판매 설정']();
 const targets=screen(a,u);
 assert(targets['운영 현황으로']&&targets['사업 종료 안내']);
 assert(!targets['사업 종료 후 임대 관리로 전환']);
 return targets;
}
function create(kind,tile){
 const a=ctx.t.lots[tile]={tile,owner:1,history:[],total:0};
 const ui=screen(a,{industry:true,projectKind:kind});
 ui[Object.keys(ui).find(l=>l.includes('개설 검토'))]();ui.confirm();assert.equal(a.industry.kind,kind);
 screen(a);
 return a
}
const farm=create(0,5),mine=create(1,12),forest=create(2,17),oil=create(3,23),factory=create(4,27),lab=create(5,30);
settings(farm)['외부 시장 판매']();
settings(factory)['부족분 외부 매입']();
for(let i=1;i<=4;i++){
 ctx.s.month=i;
 for(const a of Object.values(ctx.t.lots)){
  month({...ctx,a});month({...ctx,a});
  assert.equal(a.history.length,i);
  assert(a.industry.stock>=0);
 }
 if(i===2)assert.equal(factory.industry.made,0);
}
assert.equal(farm.industry.stock,65);
assert.equal(factory.industry.inhouse,20);
assert.equal(ctx.t.processResearch[1][0],12);
for(const a of Object.values(ctx.t.lots)){
 const charts=[];
 screen(a,{},(x,r,w,h,title,data,format)=>{
  assert.equal(r,4);assert.equal(h,5);assert(x+w<=568);
  assert.deepEqual(data.slice(0,8),Array(8).fill(null));
  assert.equal(data.length,12);charts.push(data);
 });
 assert.equal(charts.length,3);
 assert.equal(charts[0][11],a===lab?3:a.industry.made);
 assert.equal(charts[1][11],a.history[0][a===lab?2:1]);
 assert.equal(charts[2][11],a.net);
}
assert.equal(wallet.public+wallet[1],2e9);
assert(mine.deposits[1]>0&&forest.deposits[2]>0&&oil.deposits[3]>0);
const old=mine.deposits[1];
const close={};
settings(mine,close)['사업 종료 안내']();
screen(mine,close)['운영 설정으로']();
assert(mine.industry);
screen(mine,close)['사업 종료 안내']();
const ui=screen(mine,close);ui['사업 종료 후 임대 관리로 전환']();
assert(mine.industry);ui.confirm();assert(!close.industryPage);
const labUI={};
settings(lab,labUI)['운영 현황으로']();
assert(screen(lab,labUI)['연구원 배치 설정']);
assert.equal(mine.industry,undefined);assert.equal(mine.deposits[1],old);
ctx.t=JSON.parse(JSON.stringify(ctx.t));ctx.s.month++;
month({...ctx,a:ctx.t.lots[27]});assert.equal(ctx.t.lots[27].industry.inhouse,20);
assert.equal(wallet.public+wallet[1],2e9);
settings(ctx.t.lots[27])['가격 ＋']();assert.equal(ctx.t.lots[27].industry.rate,105);
settings(ctx.t.lots[27])['가격 −']();assert.equal(ctx.t.lots[27].industry.rate,100);
settings(ctx.t.lots[27])['생산 중지']();assert.equal(ctx.t.lots[27].industry.speed,0);
ctx.t.lots[23].deposits[3]=1;
month({...ctx,a:ctx.t.lots[23]});assert.equal(ctx.t.lots[23].industry.made,1);
ctx.s.month++;month({...ctx,a:ctx.t.lots[23]});assert.equal(ctx.t.lots[23].industry.made,0);
const lot={tile:888,owner:1,history:[],total:0};ctx.t.lots[888]=lot;
const setup=screen(lot,{industry:true,projectKind:1});
setup[Object.keys(setup).find(l=>l.includes('개설 검토'))]();
lot.lease=1;setup.confirm();assert.equal(lot.industry,undefined);
assert.equal(wallet.public+wallet[1],2e9);
for(let i=7;i<=20;i++){
 ctx.s.month=i;month({...ctx,a:ctx.t.lots[30]});
}
assert.deepEqual(ctx.t.lots[30].industry.series.map(r=>r[0]),Array.from({length:12},(_,i)=>9+i));
console.log('Industry test passed');
