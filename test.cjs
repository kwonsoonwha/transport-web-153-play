// Offline package checks for the 15.3 web edition, 2026-12-19. GPL-2.0-only.
const fs=require('fs'),zlib=require('zlib'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const text=p=>fs.readFileSync(p,'utf8');
const bytes=zlib.gunzipSync(fs.readFileSync('bundle/world.gz')),h=bytes.indexOf(10);
const files=JSON.parse(bytes.subarray(0,h).toString()).map(([k,i,n])=>[k,bytes.subarray(h+1+i,h+1+i+n)]);
const langs=JSON.parse(text('bundle/languages.json'));
const catalog=text('bundle/extra.txt').trim().split(/\r?\n/).map(row=>row.split('|'));
assert.equal(catalog.length,20);
assert.equal(new Set(catalog.map(r=>r[0])).size,20);
for(const [code,en,local,...entries] of catalog){
 assert(langs.some(([id,iso,l,n,partial])=>id===code&&iso===code&&local===l&&n===en&&partial));
 assert(entries.every(x=>x.trim().length>0));
 assert.equal(entries.length,text('bundle/keys.txt').trim().split(/\s+/).length);
}
const embedded=(yml,file)=>text(yml).split('cat > '+file+' <<')[1].split(/\r?\n/).slice(1).map(s=>s.slice(10)).join('\n').split(/\n(?:EOF|END_FILE)\n/)[0].trimEnd();
for(const f of ['extra.txt','keys.txt','locale_build.py'])assert(embedded('languages.yml',f)===text('bundle/'+f).replace(/\r/g,'').trimEnd(),f);
// Only the engine pass also includes CMakeLists.txt, which is unchanged.
for(const f of ['towns.txt','world.py'])assert(embedded('engine.yml',f)===embedded('languages.yml',f).replaceAll('[a-z]*.txt','*.txt'),f);
const towns=text('engine.yml').split("cat > towns.txt <<'EOF'\n")[1].split('\n          EOF')[0].split('\n').map(l=>'world_'+l.trim().split('|')[0].toLowerCase());
assert.equal(new Set(towns).size,28);
const classic='english french german american latin silly swedish dutch finnish polish slovak norwegian hungarian austrian romanian czech swiss danish turkish italian catalan'.split(' ');
towns.push(...classic);
const install=new Function('fs','cfg','worldFiles','chosen','style','styles',text('boot.js').split('function option')[1].split('async function loadWorld')[0].replace(/^/,'function option').replace('let worldFiles;','')+'\ninstallWorld(fs,cfg)');
const installed=new Map(),cfg='/home/web_user/.openttd/openttd.cfg';
const sample='[misc]\r\nlanguage = english.lng\r\ncurrency = GBP\r\n[game_creation]\r\ntown_name = english\r\n[other]\r\nvalue = 42\r\n';
const io={readFile:p=>installed.get(p),writeFile:(p,s)=>installed.set(p,s)};
const ids=new Set(),versions=new Set(),counts=[];
for(const [name,data] of files){
 if(!name.endsWith('.lng'))continue;
 assert.equal(data.toString('ascii',0,4),'LANG');versions.add(data.readUInt32LE(4));ids.add(data[182]);
 let n=0;for(let idx=88;idx<152;idx+=2)n+=data.readUInt16LE(idx);
 let pos=572;const strings=[];
 for(let idx=0;idx<n;idx++){
 let len=data[pos++];if(len>=192)len=((len&63)<<8)|data[pos++];
 strings.push(data.subarray(pos,pos+len).toString());pos+=len;
 }
 assert.equal(pos,data.length-1,name);
 assert(data[182]<127);
 // Plural and gender selectors contain binary length bytes.
 assert(!data.includes(Buffer.from('\uFFFD')),name);
 const item=catalog.find(v=>name==='/lang/'+v[0]+'.lng');
 if(item){
  assert(!strings.some(s=>s.endsWith('New Game')),name);
  if(!/[\u0600-\u109F]/.test(item[3]))assert(strings.some(s=>s.endsWith(item[3])),name);
 }
 if(name.endsWith('/english.lng'))assert(strings.some(s=>s.endsWith('New Game')));
 if(name.endsWith('/korean.lng'))assert(strings.some(s=>s.endsWith('대한민국')));
 if(name.endsWith('/indonesian.lng'))assert(strings.some(s=>s.endsWith('Permainan Baru')));
 if(langs.some(v=>v[4]&&name==='/lang/'+v[0]+'.lng'))counts.push(n-data.readUInt16LE(176));
}
assert.equal(versions.size,1);assert.equal(ids.size,86);assert.equal(counts.length,20);
for(const [key] of langs)for(const town of towns){
 installed.set(cfg,sample);install(io,cfg,files,key,town,towns);
 const s=installed.get(cfg);assert(s.includes('language = '+key+'.lng\n'));assert(s.includes('town_name = '+town+'\n'));
 assert(s.includes('currency = GBP\n'));assert(s.includes('[other]\nvalue = 42'));assert.equal(s.match(/_font = \/Atlas.ttf/g).length,4);
}
installed.set(cfg,'[misc]\n');install(io,cfg,files,'not-a-language','bad',towns);
assert(installed.get(cfg).includes('language = korean.lng'));assert(installed.get(cfg).includes('town_name = world_kr'));
assert(!Array.from(installed.keys()).some(k=>k.endsWith('.sav')));
console.log('Verified',ids.size,'language files,',langs.length*towns.length,'config pairs; new pack entries including country names and reserved slots:',Math.min(...counts),Math.max(...counts));
if(fs.existsSync('site/SHA256SUMS')){
 for(const row of text('site/SHA256SUMS').trim().split('\n')){
 const [hash,name]=row.split('  ');assert.equal(hash,crypto.createHash('sha256').update(fs.readFileSync('site/'+name)).digest('hex'),name)}
 console.log('Published checksums verified');
}
