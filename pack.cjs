/* Web packaging 2026-12-19. Keep upstream WebAssembly unchanged. GPL-2.0-only. */
const fs=require('node:fs'),crypto=require('node:crypto');
const base='web/';
const read=f=>fs.readFileSync(base+f);
const gfx=fs.readFileSync('gfx/opengfx-8.0.tar');
const orig=read('openttd.data'),wasm=read('openttd.wasm');
const data=Buffer.concat([orig,gfx]);
let js=read('openttd.js').toString();
const marker='"remote_package_size":'+orig.length;
if(!js.includes(marker))throw Error("Unexpected data layout");
js='/* 2026-12-19: preload the separate OpenGFX 8.0 archive. */\n'+js.replace('],'+marker,',{"filename":"/baseset/opengfx-8.0.tar","start":'+orig.length+',"end":'+data.length+'}],"remote_package_size":'+data.length);
new Function(js);
const shell=read('index.html').toString().replace('lang=en-us','lang=ko').replaceAll('Loading ...','불러오는 중…').replaceAll('Preparing game ...','게임 준비 중…');
// Korean web loader, 2026-12-19. Keep all game saves and preferences intact.
const online=shell.replace('Module={preRun:', 'Module={locateFile:function(f,p){return p+f+"?v=153ko2"},preRun:')
 .replace('setStatus:function(e){','setStatus:function(e){e=e.replace("Downloading data...","게임 데이터 다운로드 중…").replace("Please wait...","잠시 기다려 주세요…").replace("Running...","게임 시작 중…");')
 .replace('e="("+n[2]+" / "+n[4]+") "+n[1]', 'e=n[1]+" "+Math.floor(100*n[2]/n[4])+"%"')
 .replace('src=openttd.js>', 'src="openttd.js?v=153ko2">');
const script='<script async src=openttd.js></script>';
if(!shell.includes(script))throw Error('Missing script');
const init='function decodeBinary(v){const s=atob(v),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b}Module.wasmBinary=decodeBinary("'+wasm.toString('base64')+'");Module.getPreloadedPackage=()=>decodeBinary("'+data.toString('base64')+'").buffer;';
const html=shell.replace(script,()=>'<script>/* 2026-12-19: offline web wrapper */'+init+'</script><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
fs.writeFileSync('OpenTTD-15.3-ko.html',html);
fs.mkdirSync('site',{recursive:true});
for(const name of ['COPYING.md','CREDITS.md','Nanum-LICENSE.txt','source.zip','openttd.wasm'])fs.copyFileSync(base+name,'site/'+name);
if (!WebAssembly.validate(wasm)) throw Error('Invalid wasm');
for(const path of ['/lang/english.lng','/lang/korean.lng','/NanumGothic.ttf','/baseset/opengfx-8.0.tar']) {
  const record=JSON.parse(js.match(/\{"filename":"[^"]+","start":\d+,"end":\d+\}/g).find(r=>JSON.parse(r).filename===path));
  if(record.start>=record.end || record.end>data.length)throw Error(path);
  console.log(path,record.end-record.start);
}
for(const name of ['index.html','openttd.html'])fs.writeFileSync('site/'+name,online);
fs.copyFileSync('web/README.md','site/UPSTREAM.md');
for(const name of ['README.md','pack.cjs','build.yml','OpenGFX-8.0-source.zip','OpenGFX-README.txt','OpenGFX-LICENSE.txt'])fs.copyFileSync(name,'site/'+name);
fs.writeFileSync('site/openttd.js',js);
fs.writeFileSync('site/openttd.data',data);
fs.writeFileSync('site/SHA256SUMS',fs.readdirSync('site').filter(f=>f!=='SHA256SUMS').map(f=>crypto.createHash('sha256').update(fs.readFileSync('site/'+f)).digest('hex')+'  '+f).join('\n')+'\n');

