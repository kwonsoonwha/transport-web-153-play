'use strict';
(()=>{
const {sin,cos,PI,atan2,max,min,abs,random:r}=Math,TAU=PI*2,ice='#7eeaff',gold='#ffbc39',white='#ffffed',pink='#ff4f92',red='#ff411d',mint='#6bffc9';
const ramps=[gold,'#8eff56','#2cddff','#ff3aa9'];
let c,t,light,detail;
const glows=new Map();
function glow(x,y,size,f){
 if(size<.4)return;
 if(!glows.has(f)){
  const tile=document.createElement('canvas');tile.width=tile.height=96;
  const b=tile.getContext('2d'),g=b.createRadialGradient(48,48,0,48,48,48);
  for(let [a,v] of [[0,'fa'],[.2,'af'],[.43,'53'],[.7,'1f'],[1,'00']])g.addColorStop(a,f+v);
  b.fillStyle=g;b.fillRect(0,0,96,96);glows.set(f,tile)
 }
 c.drawImage(glows.get(f),x-size,y-size,size*2,size*2)
}
function path(f,w,...p){
 c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
 if(w){c.strokeStyle=f;c.lineWidth=w;c.stroke()}else{c.fillStyle=f;c.closePath();c.fill()}
}
function ellipse(f,w,a,b,start=0,end=TAU){
 c.strokeStyle=f;c.lineWidth=w;c.beginPath();c.ellipse(0,0,a,b,0,start,end);c.stroke()
}
function star(f,a,b){
 path(f,0,-a,0,-b,-b,0,-a*.55,b,-b,a,0,b,b,0,a*.55,-b,b)
}
function add(fx,e,g){
 const {kind:k,x,y,v}=e;
 if(['lock','dash','rear','zap','beam'].includes(k))return;
 const scale=k==='boom'||k==='nova'||k==='collapse'||k==='wreck'?v:1;
 const f=k==='shot'||k==='spark'||k==='up'||k==='swap'?ramps[v]||mint:
  k==='break'||k==='bomb'?ice:k==='rage'||k==='wreck'?pink:k==='open'?mint:v<1?'#43cfff':v>1.25?red:gold;
 const put=(type,ttl,o={})=>fx.push({type,x,y,f,ttl,life:ttl,scale,v,...o});
 if(k==='shot'){
  put('flare',6,{dir:g.p.dir});
  if(v===0&&r()<prefs.particles/145)put('shell',21,{vx:-g.p.dir*(1+r()),vy:-1.25-r(),angle:r()*5});
  return
 }
 if(k==='spark'){put('spark',8,{angle:r()*PI});}
 if(['up','swap','open'].includes(k)){put('pickup',26);return}
 const energy=k==='bomb'||k==='rage'||k==='break';
 if(energy)put('pulse',k==='bomb'?48:29,{scale:k==='bomb'?4:k==='rage'?1.4:1,shield:k==='break'});
 const blast=['boom','nova','collapse','wreck'].includes(k);
 if(blast){
  put('blast',Math.round(17+scale*9),{angle:r()*6});
  for(let i=0;i<Math.ceil(scale*3*prefs.particles/100);i++){
   const a=r()*TAU,s=scale*(5+r()*12);
   put('fire',23+Math.floor(r()*12),{vx:cos(a)*s/12,vy:sin(a)*s/12-.23,delay:i%5})
  }
 }
 const n=(blast?20*scale:energy?34:4)*prefs.particles/100;
 for(let i=0;i<n;i++){
  const a=TAU*(i+r())/n,s=(.7+r()*3.4)*(k==='spark'?.7:1)*Math.sqrt(scale);
  put(k==='break'?'shard':i%6===1&&blast?'metal':'streak',Math.round((k==='spark'?6:13)+r()*(k==='spark'?6:21)),{vx:cos(a)*s,vy:sin(a)*s,angle:a,w:r()*1.55+.39})
 }
}
function move(fx){
 let n=0;
 for(const q of fx){
  if(q.delay>0){q.delay--;fx[n++]=q;continue}
  if(--q.life<=0)continue;
  if(q.vx!==undefined){
   q.x+=q.vx;q.y+=q.vy;
   if(q.type==='shell'||q.type==='metal'){q.vy+=.128;q.angle+=.42}
   else{q.vx*=.939;q.vy*=.939;if(q.type==='streak')q.vy+=.035}
  }
  fx[n++]=q
 }
 fx.length=n;if(n>465)fx.splice(0,n-465)
}
function drawOne(q){
 if(q.delay>0)return;
 const a=q.life/q.ttl,b=1-a,f=q.f,h=q.scale;
 c.save();c.translate(q.x,q.y);c.globalAlpha=min(1,a*2);
 switch(q.type){
 case 'metal':case 'shell':
  c.rotate(q.angle);c.fillStyle=q.type==='shell'?'#ffb039':'#7681ab';c.fillRect(-2,-1,4,2);
  c.fillStyle=white;c.fillRect(-2,-1,2,.6);break;
 case 'shard':
  c.rotate(q.angle+b*4);path('#52e9ffb5',0,-3,-5,3,-2,1,6);path(white,.72,-3,-5,1,6);break;
 case 'streak':
  path(f,q.w*a+.35,0,0,-q.vx*3.75,-q.vy*3.75);
  path(white,.8,0,0,-q.vx,-q.vy);break;
 case 'spark':
  c.globalAlpha*=light;c.rotate(q.angle);glow(0,0,14*a,f);star(white,13*a,1.2*a);break;
 case 'flare':{
  c.scale(q.dir,1);c.globalAlpha*=light*a;
  const n=[14,19,23,13][q.v];glow(1,0,n,f);
  if(q.v===1)for(const d of [-1,1])path(f,0,0,-1,16,10*d,4,1);
  path(white,0,0,-2,n*a,0,0,2);ellipse(f,1,4,7*a);
  break}
 case 'fire':
  c.globalAlpha*=light*a*.81;glow(0,0,(6+7*b)*h,f);glow(0,0,6*a*h,white);break;
 case 'blast':{
  const rad=h*(5+26*(1-a*a));
  c.globalAlpha*=light*a;
  glow(0,0,rad*1.8,f);glow(0,0,16*h*a,white);
  ellipse(f,1.8*a+.4,rad,rad*.78);
  star('#ffefb2',54*h*a*a,3*h*a);
  c.rotate(q.angle+b);
  for(let j=0;j<6;j++){
   c.rotate(PI/3);const m=rad*(.7+.22*sin(j*71));
   path(j%2?white:f,0,3,0,m,-2*a,rad*(1.1+sin(j*61)*.3),0,m,1);
   ellipse(white,.86,rad,rad,-.2,.19)
  }
  break}
 case 'pickup':
  c.globalAlpha*=light;ellipse(f,1.35,10+20*b,10+20*b);
  for(let i=0;i<5;i++){c.rotate(TAU/5+b);c.save();c.translate(12+13*b,0);star(white,4,1);c.restore()}break;
 case 'pulse':{
  const radius=h*(8+(q.shield?43:132)*b);
  c.globalAlpha*=light*a;
  const g=c.createRadialGradient(0,0,0,0,0,radius);
  g.addColorStop(0,f+'00');g.addColorStop(.7,f+'06');g.addColorStop(.94,f+'48');g.addColorStop(1,f+'00');
  c.fillStyle=g;c.fillRect(-radius,-radius,radius*2,radius*2);
  ellipse(f,1+2*a,radius,radius);ellipse(white,1,radius*.93,radius*.93);
  c.rotate(b*2);const num=q.shield?8:24;
  for(let j=0;j<num;j++){
   c.rotate(TAU/num);const w=TAU/num;
   ellipse(f,3*a+.2,radius*.82,radius*.82,0,w*.68);
   if(!q.shield)path(white,.8,0,radius*.91,2,radius+5)
  }break}
 }
 c.restore()
}
function trails(ctx,g){
 c=ctx;t=g.frame;light=prefs.flash/100;detail=prefs.particles/100;
 c.save();c.globalCompositeOperation='lighter';
 const p=g.p;
 if(!p.dead&&!p.ground){
  for(let d of [-1,1]){
   c.save();c.translate(p.x+d*4-4*p.dir,p.y+11);c.rotate(p.vx*.13);
   const len=13+sin(t*.64+d)*2+max(0,-p.vy*4);
   c.globalAlpha=light*.71;
   path('#108aff6f',0,-4,0,0,len*1.4,4,0);path('#51dfff',0,-1.5,0,0,len,1.5,0);glow(0,2,8,ice);
   c.restore()
  }
 }
 if(g.boss?.open&&!g.won){
  const e=g.boss;c.save();c.translate(e.x,e.y);c.rotate(t*.048);
  for(let j=0;j<4;j++){c.rotate(PI/2);ellipse(mint,1.6,e.r+4,e.r+4,0,1.15);path(white,1,0,e.r-2,0,e.r+8)}
  c.restore()
 }
 for(const s of g.shots){
  if(s.k<0)continue;
  const f=ramps[s.k];c.save();c.translate(s.x,s.y);
  if(s.k===3&&s.tail){
   for(let i=1;i<s.tail.length;i++){
    const p=s.tail[i-1],q=s.tail[i],u=i/s.tail.length;
    c.globalAlpha=u*.64;path(f,.8+u*4,p[0]-s.x,p[1]-s.y,q[0]-s.x,q[1]-s.y);
    if(i%3===0&&detail)glow(q[0]-s.x,q[1]-s.y,7*u,f)
   }
  }
  c.rotate(atan2(s.vy,s.vx));c.globalAlpha=.39+.4*light;
  if(s.k===0){
   path('#ff7229',0,-24,0,-3,-2,1,0,-3,2);path(white,1,-12,0,0,0)
  }else if(s.k===1){
   path(f,0,-13,0,-2,-2.8,3,0,-2,2.8);
   ellipse(f,.8,4,4,-1.4,1.4)
  }else if(s.k===2){
   const len=min(s.t*9,63);path('#1b99ff66',8,-len,0,0,0);
   for(const d of [-1,1]){
    c.beginPath();c.moveTo(0,0);
    for(let x=0;x<len;x+=2)c.lineTo(-x,d*4.5*sin(x*.32+t*.65));
    c.strokeStyle=f;c.lineWidth=1.25;c.stroke()
   }
   path(white,1.6,-len,0,0,0)
  }
  glow(-3,0,10,f);c.restore()
 }
 c.restore()
}
function finish(ctx,g,fx){
 c=ctx;c.save();c.globalCompositeOperation='lighter';
 for(const q of fx)drawOne(q);
 c.restore();
 const s=g.sweep;
 if(s){
  c.save();c.translate(s.vertical?s.x:0,s.vertical?0:s.y);
  if(s.vertical)c.rotate(PI/2);
  const length=s.vertical?288:512,a=max(0,s.left/s.span);
  if(s.left>0){
   c.fillStyle='#e819233a';c.fillRect(0,-9,length,18);
   c.setLineDash([7,5]);c.lineDashOffset=t*.85;
   for(let d of [-1,1])path('#ff885b',1.3,0,d*9,length,d*9);
   c.setLineDash([]);path('#fff1a2',1,0,0,length,0);
   for(let x=24;x<length;x+=50)for(let d of [-1,1]){let y=d*(12+a*13);path('#ffb954',1.6,x-4,y+d*4,x,y,x+4,y+d*4)}
  }else{
   const gr=c.createLinearGradient(0,-18,0,18);
   for(const [u,f] of [[0,'#ff231200'],[.28,'#ff3826'],[.48,'#fff5bd'],[.52,white],[.72,'#ff3826'],[1,'#ff231200']])gr.addColorStop(u,f);
   c.fillStyle=gr;c.fillRect(0,-18,length,36)
  }
  c.restore()
 }
 // Threats stay on top of the brightest blast.
 for(const s of g.shots)if(s.k<0){
  c.save();c.translate(s.x,s.y);const hard=s.k===-2;
  c.rotate(atan2(s.vy,s.vx));glow(0,0,11,hard?red:pink);
  ellipse('#15091c',2,s.r+1,s.r+1);ellipse(hard?'#ff5929':'#ff55dc',2,s.r,s.r);
  c.fillStyle=hard?'#710116':'#ffcbf5';c.beginPath();c.arc(0,0,s.r-1,0,TAU);c.fill();
  if(hard)path(white,.92,-2,-2,2,2);else star(white,2,.7);c.restore()
 }
}
window.combatFX={add,move,trails,finish};
})();
