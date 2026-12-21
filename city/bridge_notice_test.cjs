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
  if(mask&1)walk.street(a-step,bits,-1);
  if(mask&2)walk.street(b+step,bits,-1);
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
