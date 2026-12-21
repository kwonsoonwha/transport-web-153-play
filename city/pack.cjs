/* OpenTTD web package, 2026-12-19, GPL-2.0-only. Run: node pack.cjs */
const fs=require('node:fs'),crypto=require('node:crypto'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p),str=p=>read(p).toString('utf8'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
fs.mkdirSync('site',{recursive:true});
const write=(name,b)=>fs.writeFileSync('site/'+name,b);
const {edition}=JSON.parse(str('version.json'));
assert(Number.isSafeInteger(edition)&&edition>0);
for(const f of ['frame.html','boot.js','gallery.html','fishing.html','fishing.js','lake.js','city.js']){
 const content=str(f).replace(/153hd[0-9]+/g,'153hd'+edition).replace(/HD[0-9]+/g,'HD'+edition);
 if(content!==str(f))fs.writeFileSync(f,content);
}
write('version.json',read('version.json'));
const base=read('web/openttd.data'),gfx=read('gfx/opengfx-8.0.tar'),wasm=read('web/openttd.wasm'),lang=read('bundle/world.gz');
assert(WebAssembly.validate(wasm));
assert.equal(hash(gfx),'9389bcb0807058c80bd95121e978f05d9ef86b4b1bc3ac2da8da8bb02456043c');
const unpack=zlib.gunzipSync(lang),nl=unpack.indexOf(10),list=JSON.parse(unpack.subarray(0,nl).toString());
const packs=JSON.parse(str('bundle/languages.json'));
const langs=new Set(),ids=new Set();
for(const [file,pos,len] of list){
 const b=unpack.subarray(nl+1+pos,nl+1+pos+len);
 assert.equal(len,b.length);
 if(file.endsWith('.lng')){
  assert.equal(b.toString('ascii',0,4),'LANG');assert(b.subarray(4,8).equals(read('web/lang/english.lng').subarray(4,8)));
  langs.add(file);ids.add(b[182]);
 }
}
assert.equal(langs.size,86);assert.equal(ids.size,86);
assert.equal(packs.length,86);assert.equal(packs.filter(p=>p[4]).length,20);
for(const [k] of packs)assert(langs.has('/lang/'+k+'.lng'));
const towns=str('web/towns.txt').trim().split(/\r?\n/).map(l=>l.split('|'));
const cities=towns.map(([c,en,ko])=>['world_'+c.toLowerCase(),ko+' · '+en]);
assert.equal(cities.length,28);
const old='english french german american latin silly swedish dutch finnish polish slovak norwegian hungarian austrian romanian czech swiss danish turkish italian catalan'.split(' ');
const labels='영국(기본)|프랑스|독일|영국(추가)|라틴아메리카|익살스러운 이름|스웨덴|네덜란드|핀란드|폴란드|슬로바키아|노르웨이|헝가리|오스트리아|루마니아|체코|스위스|덴마크|튀르키예|이탈리아|카탈루냐'.split('|');
old.forEach((v,i)=>cities.push([v,'원본 · '+labels[i]]));
const data=Buffer.concat([base,gfx]);
const marker='],"remote_package_size":'+base.length;
let js=str('web/openttd.js').replace('], "remote_package_size": '+base.length,marker).replace("Module.removeRunDependency('syncfs')",'Module.removeRunDependency("syncfs")');
assert(js.includes(marker));assert(js.includes('Module.removeRunDependency("syncfs")'));
js=js.replace(marker,',{"filename":"/baseset/opengfx-8.0.tar","start":'+base.length+',"end":'+data.length+'}],"remote_package_size":'+data.length)
 .replace('Module.removeRunDependency("syncfs")','installWorld(FS,cfg);Module.removeRunDependency("syncfs")');
js=require('./storage.cjs')(js);new Function(js);
write('openttd.js','/* Web language and town-name edition 2026-12-19. */\n'+js);
write('openttd.data',data);const packed=zlib.gzipSync(wasm,{level:9});
for(let i=0;i<7;i++)write('engine-'+i+'.bin',packed.subarray(Math.floor(packed.length*i/7),Math.floor(packed.length*(i+1)/7)));write('world.bin',lang);
const ranked=Array.from(new Set(str('kr-order.txt').trim().split(/\s+/)));
assert.equal(ranked.length,167);
assert.deepEqual(ranked.slice(0,4),['서울','부산','인천','대구']);
const boot=str('boot.js').replace('__KR_RANK__',JSON.stringify(ranked)).replace('__STYLES__',JSON.stringify(cities.map(c=>c[0])));
const html=str('web/openttd.html').replace('lang=en-us','lang=ko').replaceAll('Loading ...','불러오는 중…').replaceAll('Preparing game ...','게임 준비 중…').replace('<script async src=openttd.js></script>',()=>'<script>'+boot+'</script>');
assert(html.includes('installWorld'));
const page=str('frame.html').replace('__LANGS__',()=>JSON.stringify(packs)).replace('__CITIES__',()=>JSON.stringify(cities));
for(const s of [page,html])for(const m of s.matchAll(/<script>(.*?)<\/script>/gs))new Function(m[1]);
write('index.html',page);write('openttd.html',html.replace('<script>'+boot,()=>'<script>'+str('angler.js')+'\n'+str('water.js')+'\n'+str('lake.js')+'\n'+str('fishing.js')+'\n'+str('bank.js')+'\n'+str('business.js')+'\n'+str('industry.js')+'\n'+str('rail.js')+'\n'+str('air.js')+'\n'+str('city.js')+'\n'+str('modern.js')+'\n'+str('detail.js')+'\n'+str('bridge.js')+'\n'+str('walk.js')+'</script><script>'+boot));
for(const file of ['frame.html','boot.js','pack.cjs','README.md','engine.yml','languages.yml'])write(file,read(file));
for(const f of ['Noto-Core-LICENSE.txt','Noto-CJK-LICENSE.txt'])write(f,read('bundle/'+f));
for(const file of ['COPYING.md','CREDITS.md','Nanum-LICENSE.txt','source.zip'])write(file,read('web/'+file));
write('build.yml',read('engine.yml'));
for(let name of ['angler-pole.png','angler-rest.png','angler-cast.png','angler-net.png','catch.png','tackle.png','reservoir.png','reservoir-night.png','fisher.png','water.js','water_test.cjs','lake-rock.png','lake-day.png','lake-night.png','angler-poses.png','kr-order.txt','town_order_test.cjs','fishing.html','fishing.js','lake.js','angler.js','angler_test.cjs','usability_test.cjs','bank.js','business.js','bank_test.cjs','business_test.cjs','stock18-test.cjs','ops_test.cjs','fleet_test.cjs','edition_test.cjs','industry.js','industry_test.cjs','rail.js','rail_test.cjs','air.js','air_test.cjs','storage.cjs','storage_test.cjs','gallery.html','detail.js','detail_test.cjs','bridge.js','bridge_test.cjs','market_layout_test.cjs','lake29_test.cjs','bridge_notice_test.cjs','walk.js','walk_test.cjs','city.js','modern.js','signs.jpg','modern_test.cjs','city.py','test.cjs','release.cjs','building0.png','building1.png','building2.png','building3.png'])write(name,read(name));
write('balance_test.cjs',read('balance_test.cjs'));
write('school_test.cjs',read('school_test.cjs'));
write('operations_test.cjs',read('operations_test.cjs'));
write('UPSTREAM.md',read('web/README.md'));
for(const file of ['OpenGFX-8.0-source.zip','OpenGFX-LICENSE.txt','OpenGFX-README.txt'])write(file,read(file));
write('SHA256SUMS',fs.readdirSync('site').filter(f=>f!=='SHA256SUMS'&&f!=='openttd.wasm').sort().map(f=>hash(read('site/'+f))+'  '+f).join('\n')+'\n');
console.log('Checked',langs.size,'language packs and',cities.length,'town name styles',data.length,wasm.length,lang.length);
