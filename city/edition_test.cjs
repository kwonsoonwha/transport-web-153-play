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
