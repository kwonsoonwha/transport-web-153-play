// SPDX-License-Identifier: GPL-2.0-only
'use strict';
const assert=require('node:assert/strict'),create=require('./angler.js');
let seed=7;
const s=create(()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296));
function until(phase){
 for(let i=0;i<600&&s.phase!==phase;i++)s.tick(.05);
 assert.equal(s.phase,phase,s.message);
}
assert(!s.cast(NaN,330));
assert(s.cast(0,480));assert.equal(s.x,180);assert.equal(s.y,395);
assert(!s.cast(500,300));assert(!s.net());assert(!s.strike());
until('nibble');assert(!s.strike());assert.equal(s.phase,'lost');
s.reset();s.cast(380,280);s.tick(60);assert.equal(s.phase,'lost');
for(const held of [true,false]){
 s.reset();s.cast(480,300);until('bite');assert(s.strike());assert(!s.net());
 s.tick(9,held);assert.equal(s.phase,'lost');assert.match(s.message,held?/끊어|몸부림/:/느슨/);
}
const species=new Set();
for(let i=0;i<648;i++){
 Object.assign(s,{spot:i%4,night:!!(i%8>=4),bait:Math.floor(i/8)%3,
  hook:Math.floor(i/24)%3,line:Math.floor(i/72)%3,float:Math.floor(i/216)%3,depth:.5+i%10*.5});
 s.reset();assert.equal(s.spot,i%4);assert.equal(s.length,0);
 s.cast(180+i%600,242+i%154);until('bite');assert(s.strike());
 assert(s.length>0&&s.weight>0);species.add(s.fish);
 let reel=true;
 for(let n=0;n<500&&s.remaining>15;n++){
  assert.equal(s.phase,'fight');if(s.tension>72)reel=false;if(s.tension<34)reel=true;
  s.tick(.05,reel);
 }
 assert(s.net());assert.equal(s.phase,'landed');assert(!s.net());s.tick(90);assert.equal(s.phase,'landed');
}
assert.equal(species.size,8);
console.log('PASS angler: 648 setups, 8 species, early/late strike, slack, overload and net');
