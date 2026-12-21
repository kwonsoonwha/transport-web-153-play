// SPDX-License-Identifier: GPL-2.0-only
// Advisory only. A connection here means a two-way street usable by town traffic.
(function(root){
 'use strict';
 let previous=null,card,timer;
 const label=['왼쪽 위','왼쪽 아래','오른쪽 아래','오른쪽 위'];
 function reset(){
  previous=null;clearTimeout(timer);card?.remove();card=null
 }
 function report(roads,connected,width){
  if(!width)return;
  const current=new Map(),changed=[];
  for(const [tile,r] of roads){
   if(!r.span||r.span<tile)continue;
   const id=tile+'/'+r.span,back=(r.inward+2)&3;
   const a=connected(tile,back),b=connected(r.span,r.inward),mask=Number(a)+2*Number(b);
   current.set(id,mask);
   if(!previous||previous.get(id)===mask)continue;
   changed.push({mask,missing:!a&&!b?'양쪽':label[a?r.inward:back]})
  }
  previous=current;
  if(!changed.length)return;
  const {mask,missing}=changed[changed.length-1],ok=mask===3;
  const text=ok?'다리 양쪽 도로 연결 완료':missing+' 다리 끝에 양방향 도로를 이어 주세요';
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
