// SPDX-License-Identifier: GPL-2.0-only
'use strict';
const assert=require('node:assert/strict');
require('./water.js');
let runs=0;
function frame(width,night,spot,time){
 const img={naturalWidth:1774,naturalHeight:887};
 let alpha=.56,sky,water=[],glints=0,saved;
 const ctx={
  canvas:{width},
  get globalAlpha(){return alpha},
  set globalAlpha(v){assert(v>=0&&v<=1);alpha=v},
  save(){saved=alpha},restore(){alpha=saved},
  beginPath(){},moveTo(x,y){assert(y>=202&&x>=0)},lineTo(x,y){assert(y>=202&&Number.isFinite(x))},fill(){glints++},
  drawImage(source,x,y,w,h,u,v,a,b){
   assert.equal(img,source);
   assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=1774.0001&&y+h<=887.0001);
   assert(u>=0&&a>0&&b>0&&u+a<=960.0001&&v+b<=480.0001);
   if(!sky){assert.deepEqual([u,v,a,b],[0,0,960,480]);sky=[x,y,w,h];return}
   assert(v>=202&&y>=202*887/480-.001);
   if(v>336)assert(x>=136*1774/960,'reed mask');
   water.push([x,y,w,h,u,v,a,b])
  }
 };
 paintReservoir(ctx,img,{night,spot,time});
 assert.equal(alpha,.56);
 assert(glints>0&&water.length>600&&water.length<=1008);
 for(let i=0;i<water.length;i+=3){
  const [a,b,c]=water.slice(i,i+3);
  assert(Math.abs(a[0]+a[2]-b[0])<1e-5&&Math.abs(b[0]+b[2]-c[0])<1e-5);
  assert(Math.abs(a[4]+a[6]-b[4])<1e-6&&Math.abs(b[4]+b[6]-c[4])<1e-6&&Math.abs(c[4]+c[6]-960)<1e-6);
  assert(Math.abs(a[5]+a[7]-(water[i+3]?.[5]??480))<1e-5)
 }
 runs++;return {sky,water}
}
for(const width of [960,1118,1920,3776,7680])for(const night of [false,true]){
 const views=new Set();
 for(let spot=0;spot<4;spot++){
  const a=frame(width,night,spot,.01),b=frame(width,night,spot,1.55);
  views.add(JSON.stringify(a.sky));
  assert.deepEqual(a.sky,b.sky);assert.notEqual(a.water[133][0],b.water[133][0]);
  assert.notEqual(a.water[418][1],b.water[418][1])
 }
 assert.equal(views.size,4)
}
console.log('PASS',runs,'reservoir frames, stationary shore, foreground reed mask, connected source boundaries and animated reflection');
