// 2026-12-19. GPL-2.0-only. The original Emscripten game owns save files.
const params=new URLSearchParams(location.search);
const revision=(params.get('v')||'153hd19').replace(/[^A-Za-z0-9_-]/g,'');
const asset=f=>f+'?v='+revision;
Module.locateFile=(f,p)=>asset(p+f);
const chosen=params.get('lang')||'korean',style=params.get('town')||'world_kr';
const styles=__STYLES__;
const status=document.getElementById('message');
Module.setStatus=function(s){
 const m=s.match(/\((\d+)\/(\d+)\)/);
 status.textContent=m&&+m[2]?'게임 데이터 다운로드 중… '+Math.floor(100*m[1]/m[2])+'%':s.startsWith('Downloading')?'게임 파일을 받고 있습니다…':s?'게임 준비 중…':'';
};
function option(src,group,key,value){
 const lines=src.replace(/\r/g,'').split('\n');
 const a=lines.findIndex(s=>s.trim()==='['+group+']');
 if(a<0)return src+'\n['+group+']\n'+key+' = '+value+'\n';
 let i=a+1;
 while(i<lines.length&&!/^\s*\[/.test(lines[i])){
   if(lines[i].split('=')[0].trim()===key){lines[i]=key+' = '+value;return lines.join('\n')}
   i++;
 }
 lines.splice(i,0,key+' = '+value);return lines.join('\n');
}
let worldFiles;
function installWorld(fs,cfg){
 const available=new Set();
 for(const [path,bytes] of worldFiles){
  // English and Korean are created by the engine's parallel data download.
  if(path!='/lang/english.lng'&&path!='/lang/korean.lng')fs.writeFile(path,bytes);
  if(path.startsWith('/lang/'))available.add(path.slice(6,-4));
 }
 worldFiles=null;
 let s=fs.readFile(cfg,{encoding:'utf8'});
 s=option(s,'misc','language',(available.has(chosen)?chosen:'korean')+'.lng');
 for(const k of ['small','medium','large','mono'])s=option(s,'misc',k+'_font','/Atlas.ttf');
 s=option(s,'game_creation','town_name',styles.includes(style)?style:'world_kr');
 fs.writeFile(cfg,s);
}

async function cityAssets(){
 const img=new Image();
 img.src=asset("signs.jpg");await img.decode();City.modern.setSigns(img);
}
Module.arguments.push('-b','32bpp-anim');

async function loadWorld(){
 await cityAssets();
 const response=await fetch(asset('world.bin'),{cache:/^\d{10,}$/.test(revision)?'reload':'default'});
 if(!response.ok)throw Error('언어 파일을 받지 못했습니다.');
 const size=Number(response.headers.get('content-length'));
 let bytes=0;
 const track=new TransformStream({transform(chunk,controller){
   bytes+=chunk.length;status.textContent='언어와 글꼴을 받는 중… '+(size?Math.round(bytes*100/size)+'%':(bytes/1048576).toFixed(1)+' MB');controller.enqueue(chunk)
 }});
 const buf=new Uint8Array(await new Response(response.body.pipeThrough(track).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 const i=buf.indexOf(10),list=JSON.parse(new TextDecoder().decode(buf.subarray(0,i)));
 if(list.length!==87)throw Error('언어 파일 수가 다릅니다.');
 worldFiles=list.map(([path,start,length])=>{
   if(!/^\/(Atlas\.ttf|lang\/[a-zA-Z_]+\.lng)$/.test(path)||i+1+start+length>buf.length)throw Error('잘못된 언어 자료');
   return [path,buf.subarray(i+1+start,i+1+start+length)];
 });
 const script=document.createElement('script');script.src=asset('openttd.js');
 script.onerror=()=>{status.textContent='실행 파일을 받지 못했습니다. 캐시 새로고침을 눌러 주세요.'};
 document.body.append(script);
}
loadWorld().catch(err=>{console.error(err);status.textContent='최신 브라우저에서 캐시 새로고침을 눌러 주세요.'});
