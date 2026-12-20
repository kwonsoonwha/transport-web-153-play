// SPDX-License-Identifier: GPL-2.0-only
// Run from site after pack.cjs.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8'),page=read('openttd.html');
const nameSection=page.slice(page.indexOf('const krOrder='),page.indexOf('\n};',page.indexOf('const krOrder='))+3);
const sandbox={};vm.runInNewContext(nameSection,sandbox);
const name=sandbox.CityRankName,seq=Array.from({length:65536},(_,i)=>name(i));
assert.deepEqual(seq.slice(0,10),'서울 부산 인천 대구 대전 광주 수원 용인 고양 화성'.split(' '));
assert.deepEqual(seq.slice(0,167),read('kr-order.txt').trim().split(/\s+/));
assert.equal(new Set(seq).size,65536);
assert(seq.every(n=>Buffer.byteLength(n)<96&&n.length<32));
assert.equal(name(-1),'');assert.equal(seq[167],'서울 동지구');
assert(read('index.html').includes('대한민국 · 인구순'));
assert(read('city.py').includes('town_name != 21'));
assert(read('city.py').includes('a->cache.population > b->cache.population'));
const wasm=require('node:zlib').gunzipSync(Buffer.concat(Array.from({length:7},(_,i)=>fs.readFileSync('engine-'+i+'.bin'))));
assert(wasm.includes(Buffer.from('CityRankName'))||read('openttd.js').includes('CityRankName'));
assert(WebAssembly.validate(wasm));
console.log('PASS Korean town names: 167 base names, 65536 unique ranks, native hook and Korean selector');
