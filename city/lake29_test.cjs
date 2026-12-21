// SPDX-License-Identifier: GPL-2.0-only
// Capture actual drawing calls. No browser, real images or network required.
'use strict';
const assert=require('node:assert/strict');
global.Image=class {get naturalWidth(){return this.src.includes('angler-poses')?512:1254} get naturalHeight(){return this.naturalWidth}};
require('./lake.js');
const operations=[];
const g=new Proxy({getTransform(){return {a:1}},createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}}},{get(o,k){
 if(k in o)return o[k];
 return (...args)=>{
  for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),k);
  operations.push([k,...args])
 }
}});
let count=0;
function render(method,pixel,phase,extra={}){
 operations.length=0;
 const state={time:3,night:false,spot:1,phase,x:491,y:301,method,pixel,progress:.78,tip:0,elapsed:8,level:0,tension:31,remaining:98,pull:.2,tailPhase:1.4,fish:'잉어',length:48,weight:1600,wind:.5,lift:.48,poleLength:1,power:2,sinker:2,settled:true,distance:22,...extra};
 drawLake(g,state);
 const has=(k,f)=>operations.some(([kind,...args])=>kind===k&&f(...args));
 const item=prefix=>has('drawImage',image=>image.src.startsWith(prefix));
 const pole=method===1, line=operations.findLast(([k])=>k==='quadraticCurveTo');
 if(!pixel&&phase!=='landed'){
  assert.equal(item('angler-pole'),pole);
  assert.equal(has('drawImage',(image,sx)=>image.src.startsWith('tackle')&&sx===282),pole);
 }else if(pixel){
  assert.equal(has('ellipse',(x,y,a,b)=>a===7&&b===7),!pole&&phase!=='landed');
  assert.equal(has('ellipse',(x,y,a,b)=>a===5&&b===10),pole&&phase!=='landed')
 }
 if(!pole&&['wait','bite','nibble'].includes(phase)){
  assert(!has('ellipse',(x,y)=>x===state.x&&y===state.y));
  assert.equal(line.at(-1),state.y)
 }
 count++;
 const start=operations[operations.indexOf(line)-1];
 return {focus:[...global.rodTip],start, line};
}
for(const pixel of [false,true])for(const night of [false,true]){
 for(const method of [0,1])for(const phase of ['cast','wait','nibble','bite','fight','landed'])render(method,pixel,phase,{night});
 const a=render(0,pixel,'wait',{night}), b=render(0,pixel,'bite',{night,tip:28});
 assert.deepEqual(a.focus,b.focus);
 assert.equal(b.start[2]-a.start[2],28);
 const short=render(1,pixel,'wait',{night,poleLength:0}),long=render(1,pixel,'wait',{night,poleLength:2});
 assert(long.start[1]<short.start[1]);
 const lift=render(1,pixel,'fight',{night,lift:1}),lower=render(1,pixel,'fight',{night,lift:0});
 assert(lift.start[2]<lower.start[2])
}
console.log('PASS '+count+' lake frames: bottom rig without surface float, true pole length and lift, stable tip lens and reel isolation');

