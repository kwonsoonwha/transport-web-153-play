// SPDX-License-Identifier: GPL-2.0-only
// Node geometry and native heap-boundary tests. A GRF sample is optional.
const assert=require('node:assert/strict'),fs=require('fs');require('./city.js');
const {paint,iconNames}=require('./detail.js');
let depth=0,ops=0;
function record(...args){for(let a of args)if(typeof a==='number')assert(Number.isFinite(a));ops++}
let ctx=new Proxy({createLinearGradient:()=>({addColorStop:record}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(155)}),save:()=>depth++,restore:()=>depth--},{get:(o,k)=>o[k]||record});
global.document={createElement:()=>({getContext:()=>ctx})};
let count=0,drawn=0;
function check(id,w,h,x,y,pix){
 let bytes=w*h*5,dst=bytes+32,heap=new Uint8Array(dst+16*bytes+8);
 for(let j=0;j<w*h;j++){let c=pix?pix[j]:j%251+1;heap[j*5+3]=c?255:0;heap[j*5+4]=c}
 let orig=heap.slice(0,dst),before=ops;
 let mode=paint(+id,dst,0,w*4,h*4,x*4,y*4,heap);
 assert(mode>0,'id '+id);
 if(mode===1){assert(ops>before||[2612,2614,2616,2621,2623,2628,2630].includes(+id),'empty '+id);drawn++}
 assert.equal(depth,0);assert.deepEqual(orig,heap.slice(0,dst));assert(!heap.slice(-8).some(Boolean));count++
}
for(let id in iconNames)check(id,20,20,0,0);
for(let id=1313;id<1406;id++)check(id,64,31,-31,0);
for(let id=1005;id<=1250;id++)check(id,64,31,-31,0);
for(let id of [1324,1325,2437,2601,2651,2662,2680,2696,4061,4565])check(id,64,39,-31,-8);
if(fs.existsSync('check/sample.json')){
 let sample=JSON.parse(fs.readFileSync('check/sample.json'));
 for(let [id,[w,h,x,y,c]] of Object.entries(sample))if(w*h>0)check(id,w,h,x,y,Buffer.from(c,'base64'))
}
console.log('PASS',count,'paint calls,',drawn,'vector paths,',Object.keys(iconNames).length,'toolbar icons, no heap overruns');

 // Verify both white edges of a real rendered approach against the projected road.
 // Offsets include the asymmetric crop in the OpenGFX atlas.
 const heads=[
 [2445,50,27,-23,-7],[2446,48,27,-23,-6],[2447,48,26,-23,-6],[2448,48,27,-23,-6],
 [2449,48,34,-23,-6],[2450,49,21,-23,2],[2451,48,34,-23,-6],[2452,49,21,-24,2],
 [2529,49,21,-24,2],[2530,49,21,-23,2],[2531,50,35,-23,-8],[2532,50,35,-25,-8],
 [2533,51,32,-25,-6],[2534,51,32,-24,-6],[2535,53,28,-28,-7],[2536,53,28,-23,-7]];
 for(const [id,w,h,x,y] of heads){
  let lines=[],start,end;
  ctx.moveTo=(a,b)=>{start=[a,b];record(a,b)};
  ctx.lineTo=(a,b)=>{end=[a,b];record(a,b)};
  ctx.stroke=()=>{if(ctx.strokeStyle==='#eeeedd'&&ctx.lineWidth===.29)lines.push([start,end])};
  check(id,w,h,x,y);
  assert.equal(lines.length,32);
  const mirror=[2445,2446,2449,2450,2530,2531,2534,2536].includes(id);
  const first=[2446,2448,2450,2452,2529,2530,2533,2534].includes(id);
  const level=id<=2448||id>=2533;
  for(const sign of [-1,1]){
   const [a,b]=lines[(sign===1?16:0)+(first?0:15)][first?0:1];
   const dx=(first?-16:16)-sign*8.36;
   assert(Math.abs((mirror?w-a:a)+x-1-(mirror?-dx:dx))<.02,'lane x '+id);
   assert(Math.abs(b+y-(first?7.5:23.5)+(level?8:0)-sign*4.18)<.02,'lane y '+id)
  }
 }
 console.log('PASS 32 road edge contacts on 16 bridge heads');
