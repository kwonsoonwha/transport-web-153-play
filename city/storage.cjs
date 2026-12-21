// SPDX-License-Identifier: GPL-2.0-only
// Update the Emscripten persistence callbacks in the packaged browser build.
function installStorage(fs,dir,initialError){
 const saves=dir+'/save/';
 let timer,toast;
 function notify(message,error=false){
  if(!toast){
   toast=document.createElement('div');
   toast.setAttribute('role','status');
   toast.style.cssText='position:fixed;top:8%;left:50%;transform:translateX(-50%);z-index:9999;padding:10px 15px;color:white;font:14px system-ui;border:1px solid #ffffff66;border-radius:6px;box-shadow:0 3px 12px #0005;pointer-events:none';
   document.body.append(toast);
  }
  toast.style.background=error?'#8c241b':'#124c43';
  toast.textContent=message;toast.hidden=false;clearTimeout(timer);
  if(!error)timer=setTimeout(()=>toast.hidden=true,3500);
 }
 const files=()=>fs.analyzePath(saves).exists?fs.readdir(saves).filter(n=>/\.sav$/i.test(n)&&!n.includes('/')&&fs.isFile(fs.stat(saves+n).mode)).map(name=>({name,time:+fs.stat(saves+name).mtime})).sort((a,b)=>b.time-a.time):[];
 let known=new Map(files().map(f=>[f.name,f.time]));
 if(initialError)notify('브라우저 저장소에 접근할 수 없습니다. 게임 저장 후 파일을 내려받으세요.',true);
 window.cityBackup=()=>{
  const host=window.parent.document;
  let dlg=host.createElement('dialog'),title=host.createElement('h3'),select=host.createElement('select');
  title.textContent='저장 파일 내려받기';dlg.append(title);
  const all=files();
  const p=host.createElement('p');
  p.textContent=all.length?'사이트 데이터를 지우면 브라우저 저장본도 삭제됩니다. 중요한 게임은 따로 보관하세요.':'게임에서 먼저 저장해 주세요. 단축키는 F3입니다.';
  dlg.append(p);
  if(all.length){
   for(const f of all)select.add(new Option(f.name,f.name));
   const btn=host.createElement('button');btn.textContent='내려받기';
   btn.onclick=()=>{
    const f=all.find(o=>o.name===select.value);if(!f)return;
    try{
     const a=host.createElement('a'),url=URL.createObjectURL(new Blob([fs.readFile(saves+f.name)],{type:'application/octet-stream'}));
     a.href=url;a.download=f.name;dlg.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    }catch{p.textContent='파일을 읽지 못했습니다. 저장 목록을 다시 여세요.'}
   };
   dlg.append(select,' ',btn,' ');
  }
  let close=host.createElement('button');close.textContent='닫기';close.onclick=()=>dlg.close();
  dlg.onclose=()=>dlg.remove();dlg.append(close);host.body.append(dlg);dlg.showModal();
 };
 const control=window.parent.document.getElementById('backup');
 if(control){control.disabled=false;control.onclick=window.cityBackup}
 // Serialize writes. A failed read must never be followed by a destructive empty sync.
 let busy=false,queue=[];
 function flush(){
  if(busy||!queue.length)return;
  busy=true;
  const batch=queue.splice(0),now=files(),changed=now.find(f=>known.get(f.name)!==f.time);
  let done=false;
  function complete(err){
   if(done)return;done=true;busy=false;
   if(err)notify('브라우저 저장 실패 · 창을 닫기 전에 상단 저장 파일에서 내려받으세요.',true);
   else{
    known=new Map(now.map(f=>[f.name,f.time]));
    if(changed)notify('이 브라우저에 저장했습니다 · '+changed.name);
    for(const fn of batch)if(typeof fn==='function')fn();
   }
   flush();
  }
  try{if(initialError)complete(initialError);else fs.syncfs(false,complete)}catch(err){complete(err)}
 }
 window.openttd_syncfs=fn=>{queue.push(fn);flush()};
}
module.exports=js=>{
 const begin=js.indexOf('window.openttd_syncfs_shown_warning = false;'),end=js.indexOf('window.openttd_exit =',begin);
 if(begin<0||end<0||!js.includes('installWorld(FS,cfg);'))throw Error('Unknown filesystem initialization');
 js=js.slice(0,begin)+js.slice(end);
 return js.replace('installWorld(FS,cfg);',()=> 'installWorld(FS,cfg);('+installStorage.toString()+')(FS,personal_dir,err);')
 .replace('IDBFS.reconcile(src, dst, callback);',()=>normalize.toString()+'\nnormalize(mount,populate,src,dst,callback);');
};
// Avoid removing saves made in other tabs, or replacing them with older local files.
function normalize(mount,populate,src,dst,callback){
 const stamp=e=>e.timestamp.getTime();
 const save=k=>/\/save\/[^/]+\.sav$/i.test(k);
 const known=mount.cityKnown||new Map();
 const untouched=new Map();
 if(!populate){
  for(const [k,e] of Object.entries(dst.entries)){
   if(!save(k))continue;
   if(!src.entries[k]&&known.get(k)!==stamp(e)){delete dst.entries[k];continue}
   if(!src.entries[k])continue;
   const local=stamp(src.entries[k]),remote=stamp(e),base=known.get(k);
   // Both tabs can edit a save before the next sync. A later local clock
   // cannot make that safe. Unchanged local copies must not erase new data.
   if(remote!==local&&remote!==base){
    if(base!==local)return callback(Error('Newer save in another tab'));
    untouched.set(k,base);delete dst.entries[k];delete src.entries[k];
   }
  }
  for(const [k,e] of Object.entries(src.entries))if(save(k)&&!dst.entries[k]&&known.has(k)){
   if(known.get(k)!==stamp(e))return callback(Error('Save removed in another tab'));
   untouched.set(k,stamp(e));delete src.entries[k];
  }
 }
 const next=new Map(Object.entries(src.entries).filter(([k])=>save(k)).map(([k,e])=>[k,stamp(e)]));
 for(const [k,t] of untouched)next.set(k,t);
 IDBFS.reconcile(src,dst,err=>{if(!err)mount.cityKnown=next;callback(err)});
}
