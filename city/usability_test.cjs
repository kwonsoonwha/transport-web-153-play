// GPL-2.0-only. Automated geometry/data checks, not observations of human users.
// node usability_test.cjs — 52 property types × 20 states × 10 viewport sizes.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,process.argv[2]||process.env.UI_SOURCE||'.');
const business=require(path.join(dir,'business.js')),bank=require(path.join(dir,'bank.js'));
require(path.join(dir,'industry.js'));
// Observe pre-serialization strings and clickable rectangles in memory.
// The actual City.property emitter still writes into a native-size buffer.
const source=fs.readFileSync(path.join(dir,'city.js'),'utf8');
const hook='const data=assetLayout(w,h);';
assert(source.includes(hook),'Update the asset layout test probe');
const probe={exports:{}};
new Function('module','observe',source.replace(hook,hook+'observe(data);'))(probe,cells=>{raw=cells});
let raw;
const e=probe.exports,C=e.City,types=require(path.join(dir,'modern.js'));
const designs=new Map();
for(const [names,start] of [[types.specials,8],[types.venues,296],[types.tourist,30]]){
 names.forEach((name,i)=>{if(!designs.has(name))designs.set(name,start+i===320?29:start+i)});
}
const names=[...designs.keys()].filter(n=>business.is(n)||bank.is(n));
names.push('아파트','텔레비전 방송국','라디오 방송국','신문사','업무 빌딩','관광특구');
assert.equal(new Set(names).size,names.length);if(dir===__dirname)assert.equal(names.length,52);
const sizes=[[300,210],[312,240],[360,270],[390,300],[449,339],[450,340],[570,352],[712,440],[855,528],[1140,704]];
const bytes=new Uint8Array(512*160),ints=new Int32Array(bytes.buffer);
const decoder=new TextDecoder('utf-8',{fatal:true});
let scenarios=0,total=0,hits=0,longest=0,maxCells=0,truncated=0,overlaps=0;
const problems=new Set(),small=new Set();
// Simulated tasks start after a building has been selected. No claim about
// legibility, human satisfaction or actual success rates follows from these.
let sessions=0;
const cohorts=['소형 화면','초보 인수자','재무 분석자','숙련 운영자','건설 담당자'];
const metrics=cohorts.map(profile=>({profile,runs:0,reached:0,clicks:0,labels:0,characters:0,buttons:0,under24:0,emptyCharts:0,ambiguous:0}));
// Reference criteria from Capitalism II factory screen and its media panel.
const reference={activeVenues:0,bothSeriesVisible:0,ownerVisible:0,media:0,reachVisible:0,mediaPriceVisible:0};
const misses=new Map();
function task(m,name,owns,active,w,h){
 const labels=raw.filter(c=>c.label);
 m.runs++;m.labels+=labels.length;
 m.characters+=labels.reduce((n,c)=>n+[...c.label].length,0);
 m.emptyCharts+=labels.filter(c=>/월말부터 표시|집계 전/.test(c.label)).length;
 const buttons=raw.filter(c=>c.run);
 m.buttons+=buttons.length;
 m.under24+=buttons.filter(c=>Math.min(c.w,c.h)<24).length;
 m.ambiguous+=buttons.length-new Set(buttons.map(c=>c.label)).size;
 const has=re=>raw.some(c=>re.test(c.label));
 if(active&&business.is(name)){
  reference.activeVenues++;
  if(has(/일반 소유자|내 회사/))reference.ownerVisible++;
  if(has(/월 매출/)&&has(/월 순이익/)&&raw.some(c=>c.bg===90||c.bg===3||c.bg===4))reference.bothSeriesVisible++;
 }
 if(/방송국|신문사/.test(name)){
  reference.media++;
  if(has(/도달|시청자|청취자|독자/))reference.reachVisible++;
  if(has(/광고 단가/))reference.mediaPriceVisible++;
 }
 function tap(re){
  const b=raw.find(c=>c.run&&re.test(c.label));if(!b)return false;
  C.click(11,0,b.x+Math.floor(b.w/2),b.y+Math.floor(b.h/2));m.clicks++;
  C.property(0,w,h,ints,bytes);
  return true;
 }
 // Only non-destructive navigation. Never submit a sale or spend funds.
 const profile=m.profile;
 if(name==='관광특구')return tap(/개발 비용|관광시설 개발/)&&has(/동물원/);
 if(name==='업무 빌딩')return tap(/건설 · 재건축/)&&has(/착공/);
 if(name==='아파트')return tap(/호실별|아파트 매입|매입 예약 확인/)&&has(/공실|매입 제안|가용액|매입가|제안가|대출|예약|잔금/);
 if(/방송국|신문사/.test(name))return owns?tap(/편성 ·|영업 관리/)&&has(/편성|예산|광고/):has(/매물 아님|매물 등록|인수 가능/);
 if(profile==='소형 화면')return has(/예상 순익|예상 월 순익|예상 손익|예상 이익/)&&has(/사업체 가치|기업 가치|인수가|인수 금액/);
 if(profile==='건설 담당자')return tap(/건설 · 재건축|재건축/)&&has(/착공/);
 if(profile==='재무 분석자'){
  if(!active)return has(/예상 순익|예상 월 순익|예상 손익|예상 이익/);
  if(has(/월별 실적/)&&!raw.some(c=>c.bg===90))tap(/월별 실적/);
  return has(/월 순이익|월 손익/)&&has(/이자 및 수수료|월 매출/);
 }
 if(profile==='숙련 운영자'&&owns){
  if(!has(/^＋$|단가 ＋|금리 ＋/))tap(/설정|조정|관리/);
  return has(/^＋$|단가 ＋|금리 ＋/);
 }
 const action=owns?/사업체 매각/:/사업체 인수/;
 return tap(action)&&((has(/확정/)&&has(/취소/))||has(/부족|불가|모자|필요 금액/))||has(/부족|불가|모자/);
}
const tourism=new Set(['동물원','수족관','워터파크','식물원','전망대','케이블카','캠핑장','미니골프장','관광특구']);
for(const name of names){
 for(let state=0;state<20;state++){
  const owns=state%2===1,active=state%4>=2,connected=state%8<4;
  C.reset(false);C.player(0);C.start();C.reset(true);
  C.company(0,[0,120,10000,80000,1500000][state%5],0,0,'새길',0);
  C.town(0,12,12,130+700*state,state<10?'대구':'서귀포시');
  for(let i=0;i<4;i++)C.site(0,200+i,12+i,12);
  C.civic.end();C.day(0,false);
  const t=e.model().towns[0];
  t.traffic=state*5;t.brand=state*3;
  const index=names.indexOf(name)-(names.length-6),tile=index>=0&&index<4?200+index:72001+state;
  const owner=owns?0:'public';
  if(tile<204){
   const target=index?t.media[index-1]:t.home;
   target.owner=owner;
   if(active)C.day(30,true);
  }else{
   const a=(t.lots??={})[tile]={owner,tile,condition:62+state*2,care:state%3,rate:24000,
    lease:0,rent:0,net:0,total:0,auto:true,history:[],tourism:tourism.has(name),connected};
   const m=bank.is(name)?bank:business.is(name)?business:null;
   if(m){
    const b=m.init(t,a,name);
    if(a.business){b.price=[b.minPrice,b.price,b.maxPrice][state%3];b.service=state%3}
    if(a.tourism)a.built=[14,17,18,19,20,21,25,26][[...tourism].indexOf(name)];
    if(active)for(let i=1;i<=12;i++){
     a.net=m.month(t,a);a.total+=a.net;
     a.history.unshift([i,a.bank?b.interest+b.fees:b.revenue,a.bank?b.expense+b.loss+b.cost:b.cost,b.net,b.units||0]);
    }
    const q=m.quote(t,a);
    assert(Number.isFinite(q.value)&&Number.isFinite(q.net),name);
   }
  }
  C.modern={reset(){},description:()=>name+' · 3년',preview:()=>(designs.get(name)??56)*4};
  for(const [slot,[w,h]] of sizes.entries()){
   assert(C.openAsset(tile,0));
   const id=name+' '+state+' '+w+'x'+h;
   const n=C.property(0,w,h,ints,bytes);
   assert(n>0&&n===raw.length&&n<=512,id);
   const buttons=[];
   for(let i=0;i<n;i++){
    const cell=raw[i],p=i*40,offset=160*i+28,end=bytes.indexOf(0,offset);
    const x=ints[p],y=ints[p+1],width=ints[p+2],height=ints[p+3],bg=ints[p+4];
    assert([cell.x,cell.y,cell.w,cell.h].every(Number.isFinite),id);
    assert(x>=0&&y>=0&&x<w&&y<h,id+' origin');
    assert(bg===90?width>=0&&width<w&&height>=0&&height<h:
      width>0&&height>0&&x+width<=w&&y+height<=h,id+' '+JSON.stringify({x,y,width,height,bg}));
    assert(end>=offset&&end-offset<=131,id);
    const label=decoder.decode(bytes.subarray(offset,end));
    if(label!==cell.label){truncated++;problems.add(name+' '+cell.label)}
    longest=Math.max(longest,Buffer.byteLength(cell.label));
    assert(!/NaN|Infinity|undefined|\[object Object\]|\uFFFD/.test(label),id+' '+label);
    if(!cell.run)continue;
    for(const r of buttons){
     if(x<r.x+r.w&&x+width>r.x&&y<r.y+r.h&&y+height>r.y){
      overlaps++;problems.add(name+' '+r.label+' / '+label)
     }
    }
    if(Math.min(cell.w,cell.h)<24)small.add(name+cell.label);buttons.push(cell);hits++;
   }
   maxCells=Math.max(maxCells,n);total+=n;scenarios++;
   if(dir===__dirname&&['낚시터','PC방','오락실'].includes(name)){
    function press(re){
     const c=raw.find(c=>c.run&&re.test(c.label));assert(c,id+' '+re);
     C.click(11,0,c.x+(c.w>>1),c.y+(c.h>>1));C.property(0,w,h,ints,bytes);
    }
    if(name==='낚시터'){
     let opened=0;
     globalThis.CityVenueGames={fishing(v){assert.equal(v.tile,tile);assert.equal(v.townId,0);opened++;return true}};
     assert(C.openAsset(tile,0));C.property(0,w,h,ints,bytes);assert.equal(opened,1);delete globalThis.CityVenueGames;
    }
    press(/^게임 입장$/);
    if(name==='낚시터')press(/^8미터/);
    else if(name==='오락실')press(/켜짐/);
    else{press(/^1$/);press(/^2$/)}
    assert(raw.some(c=>c.label.endsWith('1회')),id);
    press(/^다시 하기$/);assert(raw.some(c=>c.label.endsWith('0회')),id);
    press(/^건물로 돌아가기$/);assert(raw.some(c=>c.label==='게임 입장'),id);
    sessions++;
   }
   const m=metrics[Math.floor(slot/2)];
   if(task(m,name,owns,active,w,h))m.reached++;
   else{const key=m.profile+' / '+name;misses.set(key,(misses.get(key)||0)+1)}
  }
 }
}
if(dir===__dirname)assert.equal(small.size,0,[...small].join(','));if(dir===__dirname)assert.equal(sessions,600);console.log({sessions,scenarios,total,hits,maxCells,longest,truncated,overlaps});
console.log(JSON.stringify(metrics));console.log(JSON.stringify(reference));
assert.equal(misses.size,0,JSON.stringify([...misses]));
if(misses.size)console.log('Navigation proxy misses (review labels or controls)',[...misses].slice(0,8));
if(problems.size)console.error([...problems].slice(0,10));
assert.equal(scenarios,names.length*200);assert.equal(truncated,0);assert.equal(overlaps,0);
console.log('PASS automated property scenarios. Does not measure font clipping, sprite extent or human usability.');
