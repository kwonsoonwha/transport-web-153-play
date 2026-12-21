// SPDX-License-Identifier: GPL-2.0-only
// Node regression harness for OpenTTD 15.3. Uses the actual injected fragment
// and upstream endpoint logic with mock tiles and a metered CMD_BUILD_ROAD.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const file=f=>path.join(__dirname,f),read=f=>fs.readFileSync(file(f),'utf8').replaceAll('\r','');
const py=read('city.py'), workflow=read('engine.yml');
const embedded=workflow.split("cat > city.py <<'CITY'\n")[1].split('\n          CITY\n')[0].replace(/^ {10}/gm,'');
const block=s=>s.match(/before\('road_cmd\.cpp','(CommandCost ret = Command<CMD_BUILD_ROAD>::Do\([^']+;)','''([\s\S]*?)'''\)/g);
assert.equal(block(py)?.length,1);
assert.deepEqual(block(py),block(embedded),'engine.yml must use the same road patch as city.py');
if(fs.existsSync(file('build.yml')))assert.deepEqual(block(read('build.yml').replace(/^ {10}/gm,'')),block(py));
const [,anchor,patch]=block(py)[0].match(/before\('road_cmd\.cpp','([^']+)','''([\s\S]*?)'''\)/);
const zip=fs.existsSync(file('source.zip'))?file('source.zip'):file('web/source.zip');
const upstream=name=>{
 const target='openttd-15.3/src/'+name;
 const txt=process.platform==='win32'?execFileSync('tar.exe',['-xOf',zip,target]):execFileSync('unzip',['-p',zip,target]);
 return txt.toString().replaceAll('\r','');
};
const native=upstream('road_cmd.cpp'),roads=upstream('road_map.cpp');
assert.equal(native.split(anchor).length,2,'exactly one upstream insertion site');
const build=native.slice(native.indexOf('CommandCost CmdBuildLongRoad('),native.indexOf('CmdRemoveLongRoad('));
assert.ok(build.includes(anchor));
assert.ok(build.includes('cost.AddCost(ret.GetCost());'),'upstream charges normal construction cost');
assert.ok(!patch.includes('CMD_REMOVE')&&!patch.includes('CMD_LANDSCAPE_CLEAR'));
assert.ok(roads.includes('DiagDirToRoadBits(ReverseDiagDir(GetTunnelBridgeDirection(tile)))'));
const connect=native.match(/static bool CanConnectToRoad\([^)]*\)\s*(\{[^}]+\})/)[1];
const endpoints=build.slice(build.indexOf('RoadBits bits = AxisToRoadBits(axis);'),build.indexOf(anchor));
// Only C++ type spellings and value-copy syntax are adapted. Decision logic,
// bridge orientation, compatibility checks and command arguments are unchanged.
const js=s=>s.replace(/\b(RoadBits|RoadTramType|RoadType|TileIndex|DiagDirection|CommandCost) /g,'let ')
 .replace('DoCommandFlags probe = flags;', 'let probe = flags.clone();')
 .replaceAll('DoCommandFlag::Execute','EXEC').replaceAll('TownID::Invalid()','null')
 .replaceAll('Command<CMD_BUILD_ROAD>::Do','Build');
const center=128, offset=[-1,16,1,-16], bit=d=>8>>d, rev=d=>(d+2)%4;
const context=vm.createContext({DIAGDIR_BEGIN:0,DIAGDIR_END:4,MP_TREES:1,MP_CLEAR:0,DRD_NONE:0,ROAD_NONE:0,
 TRANSPORT_ROAD:1,RTT_ROAD:0,INVALID_ROADTYPE:-1,EXEC:1,TileOffsByDiagDir:d=>offset[d],DiagDirToRoadBits:bit,
 ReverseDiagDir:rev,AxisToRoadBits:a=>a?5:10,GetRoadTramType:r=>r===9?1:0,HasPowerOnRoad:(r,t)=>r===t||r===2&&t===1
},{codeGeneration:{strings:false,wasm:false}});
const run=vm.runInContext(`(function(options){
 const {tile, start_tile, end_tile, dir, axis, start_half, end_half, is_ai, drd, rt, flags, Build,
 IsTileType, IsNormalRoadTile, GetDisallowedRoadDirections, IsValidTile, IsBridgeTile, GetTunnelBridgeTransportType,
 GetTunnelBridgeDirection, MayHaveRoad, GetRoadType, GetAnyRoadBits}=options;
 function CanConnectToRoad(tile,rt,dir) ${js(connect)}
 ${js(endpoints)}
 const before=bits;
 ${js(patch)}
 ${js(anchor)}
 return {before,bits};
})`,context);
let count=0;
function check(expected,o={}){
 const {d=0,axis=d%2,heads=[d],kind=0,allowed=true,execute=true,existing=0,mode='single'}=o;
 const targeted=t=>heads.includes(offset.indexOf(t-center));
 const heading=t=>o.heading??offset.indexOf(t-center);
 const flags={execute,clone(){return {...this}},Reset(k){assert.equal(k,1);this.execute=false}};
 let paid=0,changed=0,calls=0;
 const result=run({
  tile:center,dir:d,axis,start_tile:mode==='single'||mode==='start'?center:center-offset[d],
  end_tile:mode==='single'||mode==='end'?center:center+offset[d],
  start_half:o.startHalf??false,end_half:o.endHalf??false,is_ai:!!o.ai,drd:o.drd||0,rt:o.rt??1,flags,
  IsTileType:(t,k)=>t===center&&k===kind, IsNormalRoadTile:t=>t===center&&kind===2,GetDisallowedRoadDirections:()=>o.sign||0,
  IsValidTile:t=>!o.invalid&&t>0&&t<256,IsBridgeTile:t=>targeted(t)&&!o.tunnel,GetTunnelBridgeTransportType:()=>o.rail?0:1,
  GetTunnelBridgeDirection:heading,MayHaveRoad:t=>targeted(t)&&!o.rail,GetRoadType:()=>o.type??1,
  GetAnyRoadBits:t=>bit(rev(heading(t))),
  Build(f,t,b,r,drd,town){
   calls++;assert.equal(t,center);assert.equal(r,o.rt??1);assert.equal(drd,o.drd||0);assert.equal(town,null);
   const ok=allowed||f===flags;
   if(f!==flags)assert.equal(f.execute,false,'never execute the test probe');
   if(f.execute){changed++;paid+=13*(b&~existing).toString(2).replaceAll('0','').length}
   return {Succeeded:()=>ok};
  }
 });
 assert.equal(result.bits,expected,JSON.stringify(o));
 assert.equal(flags.execute,execute);
 assert.equal(changed,execute?1:0);
 assert.equal(paid,execute?13*[1,2,4,8].filter(b=>expected&b&&!(existing&b)).length:0);
 assert.equal(calls,o.probe===false?1:!allowed||result.before!==expected?2:1);
 count++;
}
for(let d=0;d<4;d++){
 const back=bit(rev(d)),full=bit(d)|back,across=15^full;
 for(const kind of [0,1,2]){
  check(full,{d,kind});
  check(full,{d,kind,execute:false});
  check(full,{d,kind,type:2});
  check(full,{d,kind,existing:back});
  check(full,{d,kind,mode:'end'});
  check(full,{d:rev(d),kind,mode:'start',heads:[d]});
  check(across|bit(d),{d:(d+1)%4,kind,mode:'middle',heads:[d]});
  check(15,{d:(d+1)%4,kind,mode:'middle',heads:[d,rev(d)]});
 }
 for(const opts of [{rail:true},{tunnel:true},{invalid:true},{type:-1},{type:3},{heading:rev(d)},{heading:(d+1)%4},
  {rt:9},{ai:true},{drd:1},{kind:2,sign:1},{kind:3},{heads:[]}]){
  check(back,{d,...opts,probe:false});
 }
 check(back,{d,allowed:false});
 check(0,{d,startHalf:true,endHalf:false,probe:false});
}
console.log('PASS '+count+' bridge approach cases with actual city.py and OpenTTD endpoint expressions, simulated map and billing');

// Verify that the notice follows actual street connectivity in both directions.
// A single road bit must never let the road survey invent a through route.
require('./bridge.js');
const walk=require('./walk.js'),notice=globalThis.CityBridgeReport;
let message;
globalThis.CityBridgeReport=(...args)=>{message=notice(...args)};
for(const step of [1,64])for(const side of [0,1])for(const before of [false,true]){
 const base=64*10+10,pos=i=>base+i*step,full=step===1?10:5,inward=step===1?2:4;
 const approachIndex=before?5:9,destination=pos(13)+(step===1?64:1);
 walk.reset();notice.reset();walk.start(64);walk.finish();
 function survey(bits){
  message=undefined;walk.start(64);
  for(let i=0;i<15;i++){
   if(i>=6&&i<=8)continue;
   walk.street(pos(i),i===approachIndex?bits:full,0,side)
  }
  walk.bridge(pos(8),pos(6),side);walk.door(destination);walk.finish();
  assert.equal(walk.inspect().roads.get(pos(approachIndex))?.bits??0,bits);
  assert.equal(walk.access(10,10).has(destination),bits===full);
  return message
 }
 assert.match(survey(0),/한 칸/);
 assert.match(survey(before?full^inward:inward),/입구/);
 assert.match(survey(before?inward:full^inward),/반 칸/);
 assert.match(survey(full),/완료/);
 assert.equal(survey(full),undefined)
}
console.log('PASS bridge notices match actual access across 2 axes, 2 traffic sides and both ends');
