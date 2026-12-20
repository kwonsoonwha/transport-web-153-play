// SPDX-License-Identifier: GPL-2.0-only
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
globalThis.location={search:'?fleet=sunset'};
const rail=require('./rail.js'),air=require('./air.js');
assert(rail.sunset&&air.sunset);
require('./rail_test.cjs');require('./air_test.cjs');
const render=require('./modern.js').render;
const calls=[];
const ctx=new Proxy({
 createLinearGradient(){return {addColorStop:(...a)=>calls.push(a)}}
},{get:(o,k)=>o[k]||((...a)=>calls.push([k,...a])),set:(o,k,v)=>{calls.push([k,v]);return true}});
function run(id,alt){
 calls.length=0;rail.sunset=air.sunset=alt;
 render(ctx,id,256,192);return JSON.stringify(calls)
}
for(let id=352;id<544;id++)assert(run(id,true)!==run(id,false),'unchanged ID '+id);
for(const name of ['frame.html','gallery.html']){
 const text=fs.readFileSync(name,'utf8');
 assert(text.includes('id="fleet"'));
 assert(text.includes("searchParams.set('fleet',fleet.value)"));
 for(let m of text.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
}
console.log('PASS both liveries differ in 192 vehicle poses and both selectors forward fleet')
