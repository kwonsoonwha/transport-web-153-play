// SPDX-License-Identifier: GPL-2.0-only
// Exercise the JS side of the native engine callbacks in economic time.
const assert=require('node:assert/strict'),fs=require('fs');
require('./business.js');require('./bank.js');require('./industry.js');
const E=require('./city.js'),C=E.City;
function start(target=8){
 C.reset(false);C.player(0);C.start();C.reset(true);
 C.company(0,100000,0,0,'서울운송',100000);
 C.town(0,5,5,2291,'서울');
 for(let i=0;i<40;i++)C.site(0,100+i,5+i,5);
 C.civic.end();E.model().target=target;C.day(0,false);return E.model()
}
function save(){
 const b=Buffer.alloc(C.prepare());C.copy(b,0);return b.toString()
}
function resume(){
 assert.equal(C.load(save()),1);
 // CitySync scans the loaded world before advancing the next economy day.
 const s=E.model();C.scan();C.town(0,5,5,2291,'서울');
 for(let i=0;i<40;i++)C.site(0,100+i,5+i,5);
 C.civic.begin();C.civic.end();
 for(const [id,st] of Object.entries(s.stations))C.station(+id,st.town,st.x,st.y);
 return s
}
for(const goal of [5,8,20]){
 let s=start(goal);
 for(let d=1;d<=goal*7+10;d++){
  C.day(d,d%30===0);
  if(d===17)s=resume();
  assert.equal(E.rivals().length,Math.min(goal,Math.floor(d/7)));
  for(const r of E.rivals())assert(r.listed&&r.branch)
 }
 assert.equal(s.tape.filter(r=>r[2].includes('상장가')&&r[1]!==0).length,goal);
 console.log('PASS listings with branches',goal,'by day',goal*7)
}
start();C.company(1,100000,1,0,'버스',100000);
for(let d=1;d<=80;d++)C.day(d,d%30===0);
assert.equal(E.rivals().length,8);
function month(passengers,trips=1,stations=1,dist=0,reload=false){
 let s=start();
 for(let m=1;m<=12;m++){
  for(let i=0;i<trips;i++)C.deliver(3+i%stations,0,passengers/trips,false,5+dist,5);
  if(reload)s=resume();
  C.day(30*m,true);
  if(!passengers)assert.equal(C.civic.boost(0),0)
 }
 return s.towns[0].traffic
}
const scores=[month(0),month(1),month(100),month(100,10),month(500,20)];
assert(scores.every((v,i)=>!i||v>scores[i-1]));
assert.equal(month(100,10,2,0,true),scores[3]);
assert(month(100,10,1,6)<scores[3]);assert.equal(month(100,10,1,12),0);
assert.equal(month(100,10,1,0,true),scores[3]);
assert.match(C.rows(5,3),/100명 · 10회/);
console.log('PASS passenger counts, frequency, catchment, growth, split stops, reload',scores);
function performance(net,borrow=0){
 let s=start();
 C.transport(0,4000);C.transport(0,net-4000);
 C.company(0,100000+net+borrow,0,0,'서울운송',100000+borrow);
 s=resume();C.day(30,true);C.day(30,true);
 assert.equal(C.charge(0),0);
 const x=s.listings[0],b=x.office.months[0];
 assert.equal(b.transport,net*1000);assert.equal(b.net,0);
 assert.equal(s.companies[0].cash,(100000+net+borrow)*1000);
 C.day(31,false);const fair=x.fair;
 x.price=10000;const limit=E.issueLimit(x,9000);
 C.day(60,true);assert.equal(x.office.months[1].transport,0);
 return [limit,fair]
}
const low=performance(-4000),zero=performance(0),high=performance(4000);
assert.deepEqual(performance(0,100000),zero);
for(let i=0;i<2;i++)assert(low[i]<zero[i]&&zero[i]<high[i]);
console.log('PASS transport result, no double posting, borrowing neutral, limit/fair',low,zero,high);
const old=JSON.parse(save());delete old.companies[0].transportPending;
for(const m of old.listings[0].office.months)delete m.transport;
assert(C.load(JSON.stringify(old)));C.day(90,true);assert(Number.isFinite(E.model().listings[0].fair));
const py=fs.readFileSync('city.py','utf8');
assert(py.includes("for item in ['income','expenses']")&&py.includes('City.transport($0,$1)'));
if(fs.existsSync('engine-0.bin')){
 const wasm=require('zlib').gunzipSync(Buffer.concat(Array.from({length:7},(_,i)=>fs.readFileSync('engine-'+i+'.bin'))));
 assert(wasm.includes('City.transport(')||fs.readFileSync('openttd.js','utf8').includes('City.transport('),'missing native finance bridge')
}
console.log('PASS older transport statements and engine adapter');
