// SPDX-License-Identifier: GPL-2.0-only
const assert=require('node:assert/strict');
require('./bridge.js');
const walk=require('./walk.js'), report=globalThis.CityBridgeReport;
let message;
globalThis.CityBridgeReport=(...args)=>{message=report(...args)};
for(const [step,bits,left,right] of [[1,10,'오른쪽 위','왼쪽 아래'],[64,5,'왼쪽 위','오른쪽 아래']]){
 const a=650,b=a+6*step;
 function scan(mask){
  message=null;
  walk.start(64);
  if(mask>=0)walk.bridge(b,a,1);
  if(mask&1){walk.street(a-step,bits,-1);walk.street(a-2*step,bits,-1)}
  if(mask&2){walk.street(b+step,bits,-1);walk.street(b+2*step,bits,-1)}
  walk.finish();return message
 }
 report.reset();walk.reset();
 assert.equal(scan(-1),undefined);
 assert.match(scan(0),/양쪽/);
 assert.match(scan(1),new RegExp(right));
 assert.equal(scan(1),undefined);
 assert.match(scan(2),new RegExp(left));
 assert.match(scan(3),/완료/);
 assert.equal(scan(3),undefined);
 assert.equal(scan(-1),undefined);
 report.reset();assert.equal(scan(0),undefined);
}
console.log('PASS bridge notices, both axes, silence on restore, unchanged scans and demolition');

// A full approach tile with an open end is not a through road. Test each
// direction, both driving sides, and exits that are not straight ahead.
for(const step of [1,64])for(const side of [0,1])for(const sign of [-1,1]){
 const a=650,b=a+6*step,full=step===1?10:5,via=sign===1?b:a,other=sign===1?a:b;
 const outside=sign*step,straight=step===1?(sign===1?2:8):(sign===1?4:1);
 const turn=step===1?64:1,corner=step===1?4:2,curve=(full^straight)|corner;
 const direction=step===1?(sign===1?'왼쪽 아래':'오른쪽 위'):(sign===1?'오른쪽 아래':'왼쪽 위');
 function survey(outBits=0,outSide=side,approach=full,curveRoad=false){
  message=null;walk.start(64);walk.bridge(a,b,side);
  for(const t of [other-outside,other-2*outside])walk.street(t,full,0,side);
  walk.street(via+outside,approach,0,side);
  walk.street(via+2*outside,outBits,0,outSide);
  if(curveRoad)walk.street(via+outside+turn,15^full,0,side);
  walk.finish();return message
 }
 report.reset();walk.reset();walk.start(64);walk.finish();
 const warning=new RegExp(direction+' 진입로 다음 칸');
 assert.match(survey(),warning);
 assert.equal(survey(),undefined);
 assert.equal(survey(straight),undefined); // Half points away, still disconnected.
 assert.match(survey(full),/다리 양쪽 도로 연결 완료/);
 assert.match(survey(straight),warning);
 assert.match(survey(full,1-side),/통행 방향/);
 assert.match(survey(0,side,curve,true),/다리 양쪽 도로 연결 완료/);
 assert.match(survey(0,side,curve,false),warning);
 assert.match(survey(full,1-side,full|corner,true),/다리 양쪽 도로 연결 완료/);
 assert.match(survey(),warning);
}
console.log('PASS bridge exit continuity after a full ramp, wrong half, side mismatch, bends and multi-exit junctions');
