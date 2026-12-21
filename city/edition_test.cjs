// SPDX-License-Identifier: GPL-2.0-only
const fs=require('fs'),assert=require('node:assert/strict'),read=f=>fs.readFileSync(f,'utf8');
const {edition}=JSON.parse(read('version.json'));
for(const f of ['index.html','gallery.html']){
 const html=read(f);
 assert(html.includes('HD'+edition));
 assert(html.includes('153hd'+edition));
 for(const [v] of html.matchAll(/153hd[0-9]+/g))assert.equal(v,'153hd'+edition);
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1])
}
assert(read('openttd.html').includes('153hd'+edition));
console.log('PASS release HD'+edition+' matches game, gallery and embedded loader');

const vm=require('node:vm'),zlib=require('node:zlib');
const wasm=zlib.gunzipSync(Buffer.concat(Array.from({length:7},(_,i)=>fs.readFileSync('engine-'+i+'.bin'))));
assert(WebAssembly.validate(wasm));
const packed=zlib.gunzipSync(fs.readFileSync('world.bin')),end=packed.indexOf(10);
const data=JSON.parse(packed.subarray(0,end).toString()).map(([path,start,len])=>{
 const buf=packed.subarray(end+1+start,end+1+start+len);
 assert.equal(buf.length,len);return [path,buf]
});
const languages=data.map(z=>z[0]).filter(k=>k.startsWith('/lang/')).map(k=>k.slice(6,-4));
assert.equal(new Set(languages).size,86);
const html=read('openttd.html'),start=html.indexOf('const styles=[');
assert(start>=0);
const setup=html.slice(start,html.indexOf('async function cityAssets()',start));
const ctx={Module:{},document:{getElementById(){return {}}},data,chosen:'',style:''};
vm.runInNewContext(setup+';this.list=styles;this.run=fs=>{worldFiles=data;installWorld(fs,"/user/settings.cfg")}',ctx);
assert.equal(new Set(ctx.list).size,49);
let config='',saved=0;
const disk={readFile(){return config},writeFile(p,b){if(p.endsWith('.cfg'))config=b;else if(p.endsWith('.sav'))saved++},mkdirTree(){},analyzePath(){return {exists:!!config}}};
for(const lang of languages)for(const town of ctx.list){
 ctx.chosen=lang;ctx.style=town;ctx.run(disk);
 assert(config.includes('language = '+lang+'.lng\n'),lang);
 assert(config.includes('town_name = '+town+'\n'),town);
}
assert.equal(saved,0);
console.log('PASS launcher configuration: 86 languages × 49 town styles, 7 engine chunks');
