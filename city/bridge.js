// SPDX-License-Identifier: GPL-2.0-only
// Advisory only. A connection here means a two-way street usable by town traffic.
(function(root){
 'use strict';
 let previous=null,card,timer;
 const label=['왼쪽 위','왼쪽 아래','오른쪽 아래','오른쪽 위'];
 const instructions={
  gap:'다리 끝과 도로 사이 한 칸을 연결하세요',
  half:'도로를 다리 입구까지 이어 주세요',
  stub:'다리에서 바깥쪽으로 도로를 반 칸 더 이으세요',
  dead:'진입로 다음 칸에 연결되는 도로를 이으세요',
  side:'도로의 통행 방향을 확인하세요',
  missing:'다리 끝에 양방향 도로를 이어 주세요'
 };
 function reset(){
  previous=null;clearTimeout(timer);card?.remove();card=null
 }
 // Keep the survey read-only. A road half facing the ramp satisfies the
 // reciprocal edge test, but ends at the tile centre with no outgoing lane.
 function approach(roads,connected,width,tile,d){
  const delta=[-width,1,width,-1][d],next=tile+delta,other=next+delta;
  const near=t=>!(d%2)||Math.floor(t/width)===Math.floor(tile/width);
  const road=near(next)&&roads.get(next),inbound=1<<((d+2)&3);
  if(road&&connected(tile,d)){
   if(road.side!==roads.get(tile).side)return 'side';
   if(!(road.bits&~inbound))return 'stub';
   // An outward bit alone may face grass, a missing half or an incompatible
   // road. Follow a real reciprocal edge, including curves and junctions.
   let state='dead';
   for(let turn=0;turn<4;turn++){
    if((1<<turn)===inbound||!connected(next,turn))continue;
    const out=road.inward===turn?road.span:next+[-width,1,width,-1][turn];
    if(roads.get(out)?.side===road.side)return 'ok';
    state='side'
   }
   return state
  }
  if(road&&!road.span)return 'half';
  if(!road&&near(other)&&(roads.get(other)?.bits&inbound))return 'gap';
  return 'missing'
 }
 function report(roads,connected,width){
  if(!width)return;
  const current=new Map(),changed=[];
  for(const [tile,r] of roads){
   if(!r.span||r.span<tile)continue;
   const id=tile+'/'+r.span,back=(r.inward+2)&3;
   const a=approach(roads,connected,width,tile,back),b=approach(roads,connected,width,r.span,r.inward);
   const state=a+'/'+b;
   current.set(id,state);
   if(!previous||previous.get(id)===state)continue;
   const issue=(code,d)=>label[d]+' '+instructions[code];
   const ok=a==='ok'&&b==='ok';
   const text=ok?'다리 양쪽 도로 연결 완료':a===b?'양쪽 '+instructions[a]:
    [a==='ok'?'':issue(a,back),b==='ok'?'':issue(b,r.inward)].filter(Boolean).join(' · ');
   changed.push({ok,text})
  }
  previous=current;
  if(!changed.length)return;
  const {ok,text}=changed.find(c=>!c.ok)||changed.at(-1);
  if(typeof document==='undefined')return text;
  if(!card){
   card=document.createElement('div');card.setAttribute('role','status');
   card.style.cssText='position:fixed;bottom:11%;left:50%;transform:translateX(-50%);max-width:92vw;width:max-content;padding:9px 15px;white-space:normal;line-height:1.4;z-index:9999;background:#0b2028ee;box-shadow:0 3px 16px #0004;border-radius:8px;font:600 14px system-ui;pointer-events:none;text-align:center';
   document.body.append(card)
  }
  card.style.color=ok?'#9df4d5':'#ffda8c';
  card.textContent='도시 차량 · '+text;card.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>{card.hidden=true},ok?3000:5600);
  return text
 }
 report.reset=reset;
 root.CityBridgeReport=report
})(globalThis);
