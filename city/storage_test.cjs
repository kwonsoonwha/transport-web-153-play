// SPDX-License-Identifier: GPL-2.0-only
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const ctx={module:{},IDBFS:{reconcile(src,dst,cb){ctx.changes=[Object.keys(src.entries),Object.keys(dst.entries)];cb(null)}},
 setTimeout(){},clearTimeout(){},document:{createElement(){return {style:{},setAttribute(){}}},body:{append(t){ctx.toast=t}}},window:{parent:{document:{getElementById(){return null}}}}};
vm.runInNewContext(fs.readFileSync('storage.cjs','utf8'),ctx);
const mount={},key='/home/web_user/.openttd/save/a.sav',set=n=>({entries:n?{[key]:{timestamp:new Date(n)}}:{}});
function run(pop,a,b){let result;ctx.normalize(mount,pop,set(a),set(b),err=>result=err);return result}
assert(!run(true,0,0));
assert(!run(false,0,1));assert.deepEqual(ctx.changes,[[],[]]);
assert(!run(true,1,0));assert(!run(false,1,2));assert.deepEqual(ctx.changes,[[],[]]);
assert(run(false,3,4));assert(!run(true,4,0));assert(!run(false,0,4));assert.deepEqual(ctx.changes,[[],[key]]);
// External changes survive every sync, including a later local edit.
assert(!run(true,5,0));assert(!run(false,5,7));assert(!run(false,5,7));
assert(run(false,9,7));assert(run(false,9,0));
assert(!run(true,10,0));assert(!run(false,10,0));assert(!run(false,10,0));
assert(!run(true,10,0));assert(!run(false,11,10));
let saved=0,waiting=[],time=0;
let store={analyzePath(){return {exists:true}},readdir(){return time?['a.sav']:[]},stat(){return {mtime:new Date(time)}},isFile(){return true},syncfs(pop,cb){waiting.push(cb)}};
ctx.installStorage(store,'/tmp',null);time++;
ctx.window.openttd_syncfs(()=>saved++);ctx.window.openttd_syncfs(()=>saved++);
assert.equal(waiting.length,1);waiting.shift()(Error('quota'));assert.equal(saved,0);assert.match(ctx.toast.textContent,/실패/);
waiting.shift()(null);assert.equal(saved,1);assert.match(ctx.toast.textContent,/a\.sav/);
ctx.installStorage(store,'/tmp',Error('offline'));ctx.window.openttd_syncfs();assert.equal(waiting.length,0);
console.log('PASS write queue, failed mount, tab conflict, deliberate delete and storage quota');
const {City}=require('./city.js');City.walk=require('./walk.js');
City.player(0);City.start();City.reset(true);City.company(0,80000,0,0,'테스트',0);City.town(0,5,5,30000,'서울');City.day(0,false);
const w=City.walk;
function road(){w.start(64);for(let x=2;x<28;x++)w.street(320+x,10,0,1);w.finish()}
road();let h=new Int32Array(64);for(let j=0;j<22;j++){let n=w.step(0,h);for(let k=0;k<n;k++)w.permit(h[k])}
let fleet=w.save();assert(fleet.length);let data=Buffer.alloc(City.prepare());City.copy(data,0);assert(City.load(data.toString()));road();
assert.deepEqual(w.save(),fleet);console.log('PASS economic save and traffic restore',fleet.length);

