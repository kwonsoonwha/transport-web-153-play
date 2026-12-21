// SPDX-License-Identifier: GPL-2.0-only
// Run from world/city. Inputs are sibling shared bundle & graphics, plus independently built web.
const fs=require('fs'),path=require('path');
const base=p=>fs.readFileSync('../'+p,'utf8');
for(let f of ['bundle','gfx']){fs.mkdirSync(f,{recursive:true});for(let file of fs.readdirSync('../'+f))fs.copyFileSync('../'+f+'/'+file,f+'/'+file)}
for(let f of ['languages.yml','OpenGFX-8.0-source.zip','OpenGFX-LICENSE.txt','OpenGFX-README.txt'])fs.copyFileSync('../'+f,f);
// City templates are maintained separately from the base web game.
if(process.argv.includes('--next')){
 const {edition}=JSON.parse(fs.readFileSync('version.json','utf8'));
 if(!Number.isSafeInteger(edition)||edition<1)throw Error('Invalid edition');
 fs.writeFileSync('version.json',JSON.stringify({edition:edition+1})+'\n')
}
fs.writeFileSync('server.cjs',base('server.cjs').replace("'openttd.wasm',","").replace("files.get('/openttd.wasm')","require('node:zlib').gunzipSync(Buffer.concat(Array.from({length:7},(_,i)=>files.get('/engine-'+i+'.bin'))))").replaceAll('18755','18762').replace("const types={","const types={jpg:'image/jpeg',png:'image/png',"));
require('./pack.cjs');
