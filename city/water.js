// SPDX-License-Identifier: GPL-2.0-only
// Waterline-anchored camera and traveling wave refraction for the reservoir.
(()=>{
 'use strict';
 const {sin,cos,min,max,round,exp}=Math;
 const shore=202;
 // Source-frame zoom and horizontal framing. Keep the opposite bank stationary.
 const cameras=[[1,0],[1.105,.92],[1.055,.43],[1.155,.69]];
 const clamp=x=>max(0,min(1,x));
 function smooth(x){x=clamp(x);return x*x*(3-2*x)}
 // Projected wave number falls toward the near bank. Each row shares its
 // sampling boundaries with its neighbours; no independent tile jitter.
 function refract(g,img,t,scale,left,zoom,sx,sy,wind){
  const cut=round(shore*scale),bottom=round(480*scale);
  const count=min(bottom-cut,336);
  const edge=round((146-left)*zoom*scale)/scale;
  const a=round(322*scale)/scale,b=round(686*scale)/scale;
  const x0=sx*left,x1=x0+a*sx/zoom,x2=x0+b*sx/zoom,x3=x0+960*sx/zoom;
  const step=sx/zoom;
  let y=shore;
  g.globalAlpha=.88;
  for(let i=1;i<=count;i++){
   const next=round(cut+i*(bottom-cut)/count)/scale;
   const depth=((next+y)*.5-shore)/278;
   const mask=smooth(depth*13)*smooth((1-depth)*15);
   const z=468*depth/(1+1.55*depth);
   const main=sin(.58*z-2.25*t),ripple=sin(1.43*z-3.66*t+.45*main);
   const cross=cos(.84*z+1.62*t+.5*sin(.63*t+depth*16));
   const amplitude=(.87+.16*min(2.5,wind))*mask*(.68+depth*1.52)*(.86+.14*sin(.23*z-.69*t));
   const dx1=step*amplitude*(.83*main+.62*ripple+.47*cross);
   const dx2=step*amplitude*(.79*sin(.58*z-2.25*t+1.9)-.55*ripple+.89*cross);
   const dy=min(480-next,max(shore-y,amplitude*(.41*main+.16*ripple+.29*cross)));
   const sourceY=sy*(shore+(y+dy-shore)/zoom),sourceH=sy*(next-y)/zoom;
   // The foreground reeds on the left are not part of the reflection.
   const start=round(smooth((depth-.27)/.17)*edge*scale)/scale;
   const from=x0+start*step;
   g.drawImage(img,from,sourceY,x1+dx1-from,sourceH,start,y,a-start,next-y);
   g.drawImage(img,x1+dx1,sourceY,x2+dx2-x1-dx1,sourceH,a,y,b-a,next-y);
   g.drawImage(img,x2+dx2,sourceY,x3-x2-dx2,sourceH,b,y,960-b,next-y);
   y=next
  }
 }
 // Stable patches of reflected light, modulated by the slope of crossing waves.
 // Coordinates follow features in the source photographs, including the three
 // lit homes and the broad blue moon path in the night image.
 const crests=[];
 let seed=71349;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<464;i++){
  const lamp=i>=368,sky=i>=238&&!lamp;
  const d=lamp?rand()*.28:rand();
  const x=lamp?[364,488,516,588][i%4]+(rand()-.5)*(11+44*d):
   sky?726+(rand()+rand()-1)*(46+106*d):rand()*960;
  if(x<149&&d>.41)continue;
  crests.push({x,d,lamp,sky,phase:rand()*6.28,width:(1.8+rand()*9)*(.63+d),speed:1.3+rand()*1.75})
 }
 function highlights(g,t,n,zoom,left){
  const cool=n?'#deefff':'#f9ffec',warm=n?'#ffb951':'#fff6db';
  for(const c of crests){
   const {x,d,lamp,sky,phase,width,speed}=c;
   const a=phase+speed*t,b=.5*phase+1.56*t+x*.017;
   const intensity=sin(a)*.56+cos(b)*.44;
   if(intensity<.18)continue;
   const u=(x-left)*zoom+(1+d*4)*sin(a*.62);
   const v=shore+6+271*d*zoom+(1.2+d*2)*sin(b);
   if(u<12||u>948||v>479)continue;
   const w=width*(.27+.78*intensity),h=(.32+.5*d)*zoom;
   g.globalAlpha=(intensity-.18)**2*(lamp?(n?.83:.42):sky&&n?.72:.35);
   g.fillStyle=lamp?warm:cool;
   g.beginPath();g.moveTo(u-w,v);g.lineTo(u,v-h);g.lineTo(u+w,v+.24*cos(b));g.lineTo(u-w*.23,v+h);g.fill()
  }
 }
 globalThis.paintReservoir=(g,img,s)=>{
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
  if(!w||!h)return;
  const [zoom,offset]=cameras[s.spot]||cameras[0];
  const left=(960-960/zoom)*offset,sx=w/960,sy=h/480;
  const t=s.time||0,scale=(g.canvas?.width||960)/960;
  g.save();
  try{
   g.globalAlpha=1;
   g.drawImage(img,left*sx,(shore-shore/zoom)*sy,w/zoom,h/zoom,0,0,960,480);
   refract(g,img,t,scale,left,zoom,sx,sy,s.wind||.8);
   highlights(g,t,!!s.night,zoom,left)
  }finally{g.restore()}
 };
})();
