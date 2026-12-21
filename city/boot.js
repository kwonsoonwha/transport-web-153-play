// 2026-12-19. GPL-2.0-only. The original Emscripten game owns save files.
const params=new URLSearchParams(location.search);
const revision=(params.get('v')||'153hd33').replace(/[^A-Za-z0-9_-]/g,'');
const asset=f=>f+'?v='+revision;
Module.locateFile=(f,p)=>asset(p+f);
const chosen=params.get('lang')||'korean',style=params.get('town')||'world_kr';
const styles=__STYLES__;
// The native generator calls this only for new Korean maps after populations are known.
const krOrder=__KR_RANK__;
globalThis.CityRankName=rank=>{
 if(!Number.isInteger(rank)||rank<0)return '';
 const place=krOrder[rank%krOrder.length],round=Math.floor(rank/krOrder.length);
 if(!round)return place;
 const directions=['동','서','남','북'];
 const group=Math.floor((round-1)/directions.length);
 return place+' '+directions[(round-1)%directions.length]+'지구'+(group?' '+(group+1):'')
};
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
// Register a local, dependency-free NoAI package before the engine scans its
// personal data directory. New-game settings never edit a loaded game.
function installTransit(fs,cfg,s){
 const path=cfg.slice(0,cfg.lastIndexOf('/'))+'/ai/CityTransit';
 const fresh=!fs.analyzePath(path+'/info.nut').exists;
 fs.mkdirTree(path);
 fs.writeFile(path+'/info.nut',`// GPL-2.0-only
class CityTransitInfo extends AIInfo {
 function GetAuthor(){return "CityTransit";}
 function GetName(){return "CityTransit";}
 function GetShortName(){return "CTSB";}
 function GetDescription(){return "두 도시의 승객 수요를 조사해 시외버스 노선을 개설합니다.";}
 function GetVersion(){return 1;}
 function GetDate(){return "2026-12-20";}
 function GetAPIVersion(){return "15";}
 function CreateInstance(){return "CityTransit";}
 function UseAsRandomAI(){return true;}
}
RegisterAI(CityTransitInfo());
`);
 fs.writeFile(path+'/main.nut',`\uFEFF// GPL-2.0-only
class CityTransit extends AIController {
 function Bus(){
  local engines=AIEngineList(AIVehicle.VT_ROAD);
  local choice=-1;
  foreach(e,unused in engines){
   if(!AIEngine.IsBuildable(e)||AIEngine.IsArticulated(e))continue;
   local c=AIEngine.GetCargoType(e);
   if(!AICargo.IsValidCargo(c)||!AICargo.HasCargoClass(c,AICargo.CC_PASSENGERS))continue;
   local rt=AIEngine.GetRoadType(e);
   if(!AIRoad.IsRoadTypeAvailable(rt)||AIRoad.GetRoadTramType(rt)!=AIRoad.ROADTRAMTYPES_ROAD)continue;
   if(choice==-1||AIEngine.GetPrice(e)<AIEngine.GetPrice(choice))choice=e;
  }
  return choice;
 }
 function Empty(t){
  return AITile.IsBuildable(t)&&!AIRoad.IsRoadTile(t)&&AITile.GetSlope(t)==AITile.SLOPE_FLAT;
 }
 function Sites(town,cargo){
  local t=AITown.GetLocation(town),x=AIMap.GetTileX(t),y=AIMap.GetTileY(t);
  local sites=[];
  for(local r=2;r<=12&&sites.len()<18;r++){
   for(local i=-r;i<r;i++){
    foreach(p in [[i,-r],[r,i],[-i,r],[-r,-i]]){
     local xx=x+p[0],yy=y+p[1];
     if(xx<3||yy<3||xx>=AIMap.GetMapSizeX()-3||yy>=AIMap.GetMapSizeY()-3)continue;
     local z=AIMap.GetTileIndex(xx,yy);
     if(Empty(z)&&AITile.GetCargoAcceptance(z,cargo,1,1,3)>=8)sites.append(z);
    }
   }
  }
  return sites;
 }
 function Stop(t,front){
  return AIRoad.BuildRoadStation(t,front,AIRoad.ROADVEHTYPE_BUS,AIStation.STATION_NEW);
 }
 function Road(a,b){
  local step=AIMap.GetTileX(a)==AIMap.GetTileX(b)?AIMap.GetMapSizeX():1;
  if(a>b)step=-step;
  local linked=true;
  for(local p=a;p!=b+step;p+=step){
   if(!AITile.IsBuildable(p)&&!AIRoad.IsRoadTile(p))return false;
   if(p!=b&&linked&&(!AIRoad.AreRoadTilesConnected(p,p+step)||!AIRoad.AreRoadTilesConnected(p+step,p)))linked=false;
  }
  return AIRoad.BuildRoadFull(a,b)||linked;
 }
 // The two full-width runs intersect at the depot entrance. Terminal bays
 // face the road ends and occupy distinct, flat, unbuilt land.
 function Trial(a,b,f,g,c,d){
  local probe=AITestMode();
  return Road(f,c)&&Road(g,c)&&Stop(a,f)&&Stop(b,g)&&AIRoad.BuildRoadDepot(d,c);
 }
 function Dispatch(depot,a,b,e){
  local v=AIVehicle.BuildVehicle(depot,e);
  if(!AIVehicle.IsValidVehicle(v))return false;
  if(AIOrder.AppendOrder(v,a,AIOrder.OF_NONE)&&AIOrder.AppendOrder(v,b,AIOrder.OF_NONE)&&AIVehicle.StartStopVehicle(v))return true;
  AIVehicle.SellVehicle(v);
  return false;
 }
 function Connect(a,b,e){
  local x=AIMap.GetTileX(a),y=AIMap.GetTileY(a),u=AIMap.GetTileX(b),v=AIMap.GetTileY(b);
  if((x-u)*(x-u)<9||(y-v)*(y-v)<9)return false;
  local dx=u>x?1:-1,dy=v>y?AIMap.GetMapSizeX():-AIMap.GetMapSizeX();
  local f=a+dx,g=b-dy,c=AIMap.GetTileIndex(u,y),d=c+dx;
  if(AITile.GetSlope(c)!=AITile.SLOPE_FLAT)return false;
  if(!Empty(d))d=c-dy;
  if(!Empty(d)||!Trial(a,b,f,g,c,d))return false;
  if(!Road(f,c)||!Road(g,c)||!AIRoad.BuildRoadDepot(d,c))return false;
  if(!Stop(a,f)){AIRoad.RemoveRoadDepot(d);return false;}
  if(!Stop(b,g)){AIRoad.RemoveRoadStation(a);AIRoad.RemoveRoadDepot(d);return false;}
  if(!Dispatch(d,a,b,e)){
   AIRoad.RemoveRoadStation(b);AIRoad.RemoveRoadStation(a);AIRoad.RemoveRoadDepot(d);return false;
  }
  AIController.Sleep(80);
  if(AICompany.GetBankBalance(AICompany.COMPANY_SELF)>AIEngine.GetPrice(e)+15000)Dispatch(d,a,b,e);
  return true;
 }
 function Plan(e){
  AIRoad.SetCurrentRoadType(AIEngine.GetRoadType(e));
  local towns=AITownList();
  if(towns.Count()<2)return false;
  local skip=AIBase.RandRange(towns.Count()),origin=towns.Begin();
  while(skip>0){origin=towns.Next();skip--;}
  local cargo=AIEngine.GetCargoType(e),first=Sites(origin,cargo);
  if(first.len()==0)return false;
  local target=-1,best=128;
  foreach(t,n in towns){
   if(t==origin)continue;
   local dist=AIMap.DistanceManhattan(AITown.GetLocation(origin),AITown.GetLocation(t));
   if(dist>=9&&dist<best){target=t;best=dist;}
  }
  if(target==-1)return false;
  local last=Sites(target,cargo);
  foreach(a in first){
   foreach(b in last){
    if(Connect(a,b,e)||Connect(b,a,e))return true;
   }
   AIController.Sleep(2);
  }
  return false;
 }
 function Start(){
  local id=AICompany.ResolveCompanyID(AICompany.COMPANY_SELF);
  local names=["누리","해강","비단","동산","가람","푸른별","다솔","하늘","마루","산들","한울","새길","솔빛","은빛","온길"];
  AICompany.SetName(names[id]+"고속");
  AIController.Sleep(1+id);
  while(true){
   local fleet=AIVehicleList();
   if(fleet.Count()==0){
    local e=Bus();
    if(e!=-1){
     if(AICompany.GetBankBalance(AICompany.COMPANY_SELF)<AIEngine.GetPrice(e)+35000)
      AICompany.SetLoanAmount(AICompany.GetMaxLoanAmount());
     Plan(e);
    }
    AIController.Sleep(102+AIBase.RandRange(150));
   }else{
    AIController.Sleep(720);
   }
  }
 }
}
`);
 if(fresh){
  s=option(s,'difficulty','max_no_competitors',5);
  s=option(s,'difficulty','competitors_interval',1);
 }
 return s;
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
 fs.writeFile(cfg,installTransit(fs,cfg,s));
}

async function cityAssets(){
 const img=new Image();
 img.src=asset("signs.jpg");await img.decode();City.modern.setSigns(img);
}
Module.arguments.push('-b','32bpp-anim');

async function loadWorld(){
 const pieces=Array.from({length:7},async(_,i)=>{
  const r=await fetch(asset('engine-'+i+'.bin'));
  if(!r.ok)throw Error('엔진 조각 '+i+' 로드 실패');
  return r.arrayBuffer()
 });
 const [chunks]=await Promise.all([Promise.all(pieces),cityAssets()]);
 const decompressed=new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'));
 Module.wasmBinary=new Uint8Array(await new Response(decompressed).arrayBuffer());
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
