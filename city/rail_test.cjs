// SPDX-License-Identifier: GPL-2.0-only
const assert=require('node:assert/strict');
const rail=require('./rail.js');
require('./city.js');
const art=require('./modern.js');
let log=[],points=[];
function point(x,y){
 assert(Number.isFinite(x)&&x>=0&&x<256,'x='+x);
 assert(Number.isFinite(y)&&y>=0&&y<192,'y='+y);
 points.push([x,y]);log.push(['point',x,y])
}
const ctx=new Proxy({
 moveTo:point,lineTo:point,
 createLinearGradient(...coords){
  assert(coords.every(Number.isFinite));log.push(['gradient',...coords]);
  return {addColorStop(...a){log.push(['stop',...a])}}
 }
},{get(o,k){return o[k]||((...args)=>log.push([k,...args]))},set(o,k,v){log.push([k,v]);return true}});
const unique=new Set();
for(let role=4;role<=7;role++){
 for(let dir=0;dir<8;dir++){
  let motion=new Set();
  for(let phase=0;phase<3;phase++){
   log=[];points=[];rail.draw(ctx,role,dir,phase);
   const key=JSON.stringify(log);
   assert(points.length>50);
   motion.add(key);unique.add(key);
   // End-on wagons have wheels hidden behind the skirts.
   if(dir!==0&&dir!==4)assert(motion.size===phase+1);
   {
    log=[];
    art.render(ctx,256+24*role+3*dir+phase,256,192);
    assert(JSON.stringify(log.slice(-JSON.parse(key).length))===key,"rail hook missing")
   }
  }
 }
}
assert(unique.size>=84,unique.size);
console.log('PASS 96 rail role/direction/movement combinations,',unique.size,'distinct frames, bounds OK');


