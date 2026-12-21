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

assert.equal(air.catalog.length,41);
assert.equal(new Set(air.catalog.map(v=>v.name)).size,41);
const snapshot=air.sunset;
const geometry=new Set(),poses=new Set();
for(const f of air.catalog){
 assert.equal(f.model,f.id>=38?10:11);
 for(let dir=0;dir<8;dir++)for(let phase=0;phase<3;phase++)for(const alt of [false,true]){
  air.sunset=alt;
  const points=[],colors=[];
  const pos=(x,y,w=0,h=0)=>{
   assert(x>=w&&x+w<256&&y>=h&&y+h<192,[f.id,dir,phase,x,y,w,h].join(','));
   points.push([x,y,w,h])
  };
  air.draw({moveTo:pos,lineTo:pos,ellipse:pos,beginPath(){},closePath(){},stroke(){colors.push(this.strokeStyle)},fill(){colors.push(this.fillStyle)},createLinearGradient(){return {addColorStop(){}}}},f.model,dir,phase,128,112,f.id);
  assert(points.length>250);
  const silhouette=createHash('sha256').update(JSON.stringify(points)).digest('hex');
  if(dir===1&&!phase&&!alt)geometry.add(silhouette);
  poses.add(createHash('sha256').update(silhouette+JSON.stringify(colors)).digest('hex'))
 }
}
air.sunset=snapshot;
assert.equal(geometry.size,41);
assert.equal(poses.size,41*8*3*2);
console.log('PASS 41 aircraft geometries, 8 directions, 3 states and 2 liveries each');
