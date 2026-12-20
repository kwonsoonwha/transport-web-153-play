// SPDX-License-Identifier: GPL-2.0-only
const assert=require('node:assert/strict'),air=require('./air.js'),{createHash}=require('node:crypto');
const frames=new Set();
for(let kind=8;kind<12;kind++)for(let dir=0;dir<8;dir++)for(let phase=0;phase<3;phase++){
 const ops=[];
 function point(x,y,w=0,h=0){
  assert(x>=w&&x+w<256&&y>=h&&y+h<192,[kind,dir,phase,x,y].join(','));
  ops.push([x,y,w,h])
 }
 const ctx={moveTo:point,lineTo:point,ellipse:point,beginPath(){},closePath(){},stroke(){ops.push([this.strokeStyle,this.lineWidth])},fill(){ops.push(this.fillStyle)},createLinearGradient(){return {addColorStop(){}}}};
 air.draw(ctx,kind,dir,phase);
 assert(ops.length>250);
 frames.add(createHash('sha256').update(JSON.stringify(ops)).digest('hex'))
}
assert.equal(frames.size,96);
console.log('PASS 96 distinct in-bounds ferry, freighter, helicopter and jet sprite command streams');
