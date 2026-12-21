// SPDX-License-Identifier: GPL-2.0-only
'use strict';
const assert=require('node:assert/strict');
require('./business.js');require('./bank.js');require('./industry.js');
const e=require('./city.js'),C=e.City;
const names=['유치원','초등학교','중학교','고등학교','대학교'],keys=['kg','primary','middle','high','university'];
const town=(n=2000)=>C.town(0,5,5,n,'서울'),schools=()=>e.model().towns[0].schools;
function scan(tiles,other=[]){
 C.civic.begin();C.civic.claim(0,55,0);
 for(const tile of tiles)C.civic.campus(0,tile,tile%10,1,tile===104);
 for(const tile of other)C.civic.campus(1,tile,1,1,false);
 C.civic.end()
}
function panel(){
 const b=Buffer.alloc(512*160),n=C.property(0,570,352,new Int32Array(b.buffer,b.byteOffset,b.length/4),b);
 return Array.from({length:n},(_,i)=>{let p=i*160;
  return {x:b.readInt32LE(p),y:b.readInt32LE(p+4),text:b.toString('utf8',p+28,b.indexOf(0,p+28))}
 })
}
function tap(label){
 const c=panel().find(c=>c.text===label);assert(c,label);C.click(11,0,c.x+5,c.y+5)
}
function save(){const b=Buffer.alloc(C.prepare());C.copy(b,0);return b.toString()}
C.reset(false);C.player(0);C.start();C.reset(true);C.company(0,100000,0,0,'서울운송',100000);town(99);
const tiles=[101,102,103,104,105,106,55];
scan(tiles);C.day(0,false);assert.equal(C.height(6),4);assert.deepEqual(schools(),{});
const cash=e.available(0);
for(const [i,min] of [100,250,600,1000,1800].entries()){
 town(min-1);scan(tiles);assert.equal(Object.keys(schools()).length,i);
 town(min);scan(tiles);assert.deepEqual(Object.keys(schools()),keys.slice(0,i+1))
}
assert.equal(schools().kg.tile,104);assert.equal(C.civic.get(55).k,'hall');
const first=JSON.stringify(schools());scan(tiles.slice().reverse());assert.equal(JSON.stringify(schools()),first);
for(const [i,k] of keys.entries()){
 const a=schools()[k];assert.equal(C.civic.get(a.tile).k,k);
 const lines=C.rows(6,0).split('\n');assert.equal(lines.length,4);
 assert.equal(lines[3].split('|')[i],'+'+names[i]);
 C.click(6,0,3,1000+2000*i);assert.equal(C.focus(),a.tile);
 assert.equal(C.civic.open(a.tile),1);assert.ok(panel()[0]);assert(panel().some(c=>c.text.startsWith('서울 '+names[i])));
 for(const [j,name] of names.entries()){
  tap(name);assert.equal(C.focus(),schools()[keys[j]].tile);
  const labels=panel().map(c=>c.text).join(' ');
  assert(labels.startsWith(' 서울 '+name));assert.match(labels,/재학생 추정.*교원 추정.*통학 수요.*매매할 수 없습니다/);
  assert.doesNotMatch(labels,/매입|기부하기|매도|건설비/)
 }
 tap('학교 위치');assert.equal(C.focus(),schools().university.tile);tap('시청 위치');assert.equal(C.focus(),55)
}
assert.equal(e.available(0),cash);
assert(panel().some(x=>x.text.includes('개교 현황')));
for(const [width,height] of [[570,352],[855,528],[1140,704]]){
 const buf=Buffer.alloc(512*160),n=C.property(0,width,height,new Int32Array(buf.buffer,buf.byteOffset,buf.length/4),buf);
 for(let i=0;i<n;i++){
  const p=i*160;assert(buf.readInt32LE(p)+buf.readInt32LE(p+8)<=width);
  assert(buf.readInt32LE(p+4)+buf.readInt32LE(p+12)<=height)
 }
}
for(let i=1;i<=14;i++)C.day(i*31,true);
assert(panel().some(x=>x.text.includes('월별 통학 수요')));
assert(!panel().some(x=>x.text.includes('개교 현황')));
assert.equal(schools().kg.history.length,12);const [n,d]=schools().kg.history.at(-1);
assert.equal(d,54);assert(n>schools().middle.history.at(-1)[0]);assert(n<=d);
const snapshot=save();assert.equal(C.load(snapshot),1);C.player(0);scan(tiles);
assert.deepEqual(schools(),JSON.parse(snapshot).towns[0].schools);
C.town(1,7,7,5000,'부산');scan(tiles,tiles);assert.equal(C.civic.get(104).id,0);
assert.equal(Object.keys(e.model().towns[1].schools).length,1);
scan([101,102,103,105,106]);assert.notEqual(schools().kg.tile,104);assert.equal(C.civic.get(104),undefined);
assert.equal(schools().kg.history.length,12);assert.equal(schools().kg.road,false);
C.day(15*31,true);assert(schools().kg.history.at(-1)[0]<n);
scan([101]);assert.equal(Object.keys(schools()).length,1);assert.match(C.rows(6,0),/대기/);
const legacy=JSON.parse(snapshot);delete legacy.towns[0].schools;assert.equal(C.load(JSON.stringify(legacy)),1);
C.player(0);scan(tiles);assert.equal(Object.keys(schools()).length,5);
assert(C.civic.open(55));assert(panel().some(x=>x.text==='시청에 기부하기'));
town(249);scan(tiles);assert.deepEqual(Object.keys(schools()),['kg']);
for(const tile of tiles)assert(!['primary','middle','high','university'].includes(C.civic.get(tile)?.k));
town(99);scan(tiles);assert.deepEqual(schools(),{});
assert.equal(C.civic.open(104),0);assert.equal(C.civic.open(55),1);
console.log('School thresholds, positions, city jumps, 25 tab switches, attendance, history, old saves and donations passed.');
