// The Ember Marches. All landscape geometry is generated locally from a zone seed.
(()=>{
'use strict';
const W=1280,H=720,TAU=Math.PI*2,sin=Math.sin,cos=Math.cos;
let C,Z,seed,scene;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const R=(lo,hi)=>lo+(hi-lo)*rand(),pick=a=>a[Math.floor(rand()*a.length)],col=(a,b,c)=>[a,b,c][Z];
function tile(w,h,paint,density=1){
 const prev=C,b=document.createElement('canvas');b.width=Math.round(w*density);b.height=Math.round(h*density);
 b.logicalWidth=w;b.logicalHeight=h;b.sx=b.width/w;b.sy=b.height/h;C=b.getContext('2d');C.scale(b.sx,b.sy);
 C.lineJoin='round';paint(w,h);C=prev;return b
}
// Only source coordinates belong to the raster cache. The world remains 1280 x 720.
function blit(b,x,y,w,h,dx,dy){
 C.drawImage(b,x*b.sx,y*b.sy,w*b.sx,h*b.sy,dx,dy,w,h)
}
function grad(x,y,u,v,...colors){
 const g=C.createLinearGradient(x,y,u,v);
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
}
function rect(x,y,w,h,s){C.fillStyle=s;C.fillRect(x,y,w,h)}
function disk(x,y,a,b,s){C.fillStyle=s;C.beginPath();C.ellipse(x,y,a,b,0,0,TAU);C.fill()}
function glow(x,y,r,s){
 const g=C.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,s);g.addColorStop(1,s.slice(0,7)+'00');rect(x-r,y-r,r*2,r*2,g)
}
function line(x,y,x2,y2,s,w=1){C.strokeStyle=s;C.lineWidth=w;C.beginPath();C.moveTo(x,y);C.lineTo(x2,y2);C.stroke()}
function poly(s,...a){C.fillStyle=s;C.beginPath();C.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)C.lineTo(a[i],a[i+1]);C.closePath();C.fill()}
function ridge(w,base,amp,color){
 const h=[];let p=R(0,6),v=0;
 for(let x=0;x<w+6;x+=4){
  v=v*.91+R(-.088,.088);
  const y=base+amp*(sin(x/141+p)*.45+sin(x/67+p)*.23+sin(x/38+p)*.19+v);
  h.push(y)
 }
 C.fillStyle=color;C.beginPath();C.moveTo(0,H);for(let i=0;i<h.length;i++)C.lineTo(i*4,h[i]);C.lineTo(w,H);C.fill();
 return h
}
function fir(x,y,h,s){
 const w=h*R(.08,.19);
 poly(s,x,y-h,x+2,y+4,x-3,y+4);
 for(let i=1;i<11;i++){
  let d=i/11,b=y-h+h*d,a=w*d;
  poly(s,x,b-h*.24,x+a*R(.7,1.5),b,x+2,b-h*.026,x-a*R(.7,1.5),b+h*.05)
 }
}
function spire(x,y,w,h,s){
 const roof=w*R(.75,1.9);
 rect(x,y,w,h,s);rect(x-w*.08,y,w*1.16,w*.12,s);
 poly(s,x-w*.15,y,x+w*.5,y-roof,x+w*1.15,y);
 line(x+w/2,y-roof*1.2,x+w/2,y,s,w*.035);
 rect(x+w*.78,y+w*.12,w*.22,h,'#02051b26');
 for(let a=y+w*.3;a<y+h*.7;a+=w*.58){
  for(let b=.17;b<.8;b+=.22)if(rand()<.7)rect(x+w*b,a,w*.085,w*.22,Z===2?'#ff8a4699':'#e0f7db66')
 }
}
function sky(w){
 const a=Z===0?810:Z===1?494:760,b=Z===0?162:142,r=Z===1?62:100;
 const sun=col('#baffea','#fff6c4','#ff5928');
 rect(0,0,w,H,grad(0,0,0,547,col('#081432','#172646','#210d25'),col('#1c5865','#5f9cac','#923333'),col('#468d8a','#ecce9d','#ff8551')));
 glow(a,b,438,sun+'78');glow(a,b,189,sun+'82');
 for(let i=0;i<530;i++){let x=R(0,w),y=R(0,278);rect(x,y,R(.45,1.8),1,'#ddfcffa8');if(i%36===0)glow(x,y,6,'#faffff77')}
 disk(a,b,r,r,grad(a,b-r,a,b+r,Z===2?'#fff3b2':'#ffffe3',sun));
 C.save();C.clip();
 if(Z===0)for(let i=0;i<310;i++){let x=R(-96,96),y=R(-96,96);if(sin(x/15)+sin(y/17)>-.2)disk(a+x,b+y,R(1,19),R(3,13),'#40938c10')}
 if(Z===2)disk(a+12,b-11,r*.9,r*.9,'#3f1727');
 C.restore();
 for(let k=0;k<36;k++){
  const x=R(-100,w),y=R(66,307);
  for(let j=0;j<26;j++){let d=R(-178,178);disk(x+d,y+sin(d*.017)*6+R(-4,4),R(16,86),R(2,12)*(1-Math.abs(d)/199),k%3?'#c5e1ee0c':'#15162e0d')}
 }
 if(Z){
  const s=col('','#546c7f','#501828');
  for(let i=0;i<47;i++){
   const x=R(-10,w),cx=Z===1?980:330,h=200*Math.exp(-Math.pow((x-cx)/174,2));
   spire(x,360-R(.16,1)*h,R(13,51),270,s)
  }
 }
 for(let k=0;k<3;k++){
  const s=[col('#305967','#5c7c89','#773138'),col('#1e4652','#36566f','#592433'),col('#15353f','#214958','#3b1727')][k];
  const h=ridge(w,304+k*82,87-k*9,s);
  if(!Z)for(let i=0;i<h.length-1;i+=2)fir(i*4,h[i]+10,R(13,35+k*33),s);
  rect(0,195+k*67,w,H,grad(0,220+k*67,0,437+k*75,'#ffffff00',col('#85dbc655','#bdeaf862','#ff8d4a69')))
 }
 for(let i=0;i<16600;i++)rect(R(0,w),R(0,505),1,1,i%2?'#00002617':'#fffaf11a')
}
function arch(x,y,r,d,s){
 // Continuous parapet with open air beneath carved voussoirs.
 const edge=col('#628d75','#7f9893','#a84a34'),m=r*.22;
 C.fillStyle=s;C.beginPath();C.moveTo(x-r-m,y);C.lineTo(x+r+m,y);C.lineTo(x+r+m,H);C.lineTo(x+r,H);
 C.arc(x,y+d,r,0,Math.PI,true);C.lineTo(x-r,H);C.lineTo(x-r-m,H);C.closePath();C.fill();
 for(let i=0;i<19;i++){
  C.beginPath();C.arc(x,y+d,r*1.07,Math.PI+i*Math.PI/19,Math.PI+(i+.96)*Math.PI/19);
  C.strokeStyle=i%3?'#ffffff13':'#ffffff09';C.lineWidth=r*.12;C.stroke()
 }
 for(let j=0;j<2;j++){
  let a=x+(j?r:-r-m);
  rect(a,y+d,m*.2,H,edge+'83');
  for(let v=y+d;v<645;v+=m*.85)line(a,v,a+m,v,'#080f2499',1.2);
  rect(a-m*.25,y+d-4,m*1.5,11,s);rect(a-m*.25,y+d-4,m*1.5,2,edge)
 }
 rect(x-r-m-3,y-6,2*(r+m)+6,10,s);rect(x-r-m-3,y-7,2*(r+m)+6,2,edge)
}
function crown(x,y,size,shade,edge){
 for(let j=0;j<8;j++){
  let a=R(0,TAU),t=rand()*size,b=x+t*cos(a),v=y+t*sin(a)*.48,r=R(.14,.37)*size;
  disk(b,v,r,r*.59,shade);
  for(let i=0;i<8;i++){
   const f=R(0,TAU),px=b+r*cos(f),py=v+r*.56*sin(f),g=R(1.5,6);
   poly(i%4?shade:edge,px-g,py,px+g,py-g*.65,px+g*.35,py+g*.38)
  }
 }
}
// Tapered brush stroke with ridges following the grain of the wood.
function bough(x,y,u,v,a,b,x2,y2,r,r2,shade,light,n=0){
 const l=[],h=[],ang= Math.atan2(y2-y,x2-x),nx=-sin(ang),ny=cos(ang);
 const curve=(x,u,a,b,t)=>x*(1-t)**3+u*3*(1-t)**2*t+a*3*t*t*(1-t)+b*t**3;
 for(let i=0;i<=18;i++){
  const t=i/18, d=(r+(r2-r)*t)*(1+.08*sin(i*1.27));
  const X=curve(x,u,a,x2,t),Y=curve(y,v,b,y2,t);
  l.push([X-d*nx,Y-d*ny]);h.push([X+d*nx,Y+d*ny])
 }
 poly(shade,...l.flat(),...h.slice().reverse().flat());
 for(let j=0;j<n;j++){
  let frac=j===0?.04:R(.02,.98), lo=j?Math.floor(R(0,12)):0,hi=j?Math.floor(R(lo+2,19)):18;
  C.beginPath();
  for(let i=lo;i<=hi;i++){
   const f=frac+.018*sin(j+i*.7);
   C.lineTo(l[i][0]*(1-f)+h[i][0]*f,l[i][1]*(1-f)+h[i][1]*f)
  }
  C.strokeStyle=j%3===1?'#020e2082':light+(j===0?'a5':'48');
  C.lineWidth=j?R(.65,2.7):2.7;C.stroke()
 }
}
function tendril(x,y,h,color,leaf){
 const d=R(2,9),phase=R(0,4);
 for(let i=0;i<h;i+=6){
  const a=x+sin(phase+i*.056)*d,b=x+sin(phase+(i+6)*.056)*d;
  line(a,y+i,b,y+i+6,color,R(.9,2.3));
  if(rand()<.65){
   const k=(i%12?1:-1)*R(4,12);
   poly(leaf,a,y+i,a+k,y+i+5,a+k*.77,y+i+13,a+k*.28,y+i+8)
  }
 }
}
function tree(x,y,h,w,s,edge,near){
 const tip=x+R(-.16,.15)*h,kink=R(-.24,.20)*h;
 const X=t=>x+(tip-x)*t*t*t+kink*3*t*(1-t)*(1-2*t);
 for(let j=0;j<(near?7:3);j++){
  const sign=j%2?1:-1,f=R(.46,.94),v=y-f*h,x1=X(f),tx=x1+sign*R(.14,.37)*h,dy=R(.05,.3)*h;
  const bx=x1+(tx-x1)*.6,by=v-dy*.45;
  bough(x1,v,x1+(tx-x1)*.25,v-dy*.8,tx,v,tx,v-dy,w*.24,2,s,edge,near?10:2);
  for(let i=0;i<(near?4:2);i++){
   const xx=bx+sign*R(-38,155),yy=by-R(55,134);
   bough(bx,by,bx+sign*34,by-48,xx-sign*55,yy+57,xx,yy,w*.09,.6,s,edge,near?3:0);
   if(yy>-110)crown(xx,yy,R(35,81),s,edge)
  }
  if(near){
   for(let i=0;i<4;i++)tendril(bx+R(-15,15),by,R(29,142),s,pick([s,edge,edge+'99']));
  }
  if(v-dy>-60)crown(tx,v-dy,R(42,89),s,edge)
 }
 bough(x,y,x+kink,y-h*.33,x-kink,y-h*.67,tip,y-h,w*.58,w*.21,s,edge,near?84:12);
 for(let i=0;i<7;i++){
  const sign=i%2?1:-1,xt=x+sign*w*R(.85,2.9);
  bough(x,y-145,x+sign*w*.45,y-62,xt,y-84,xt+sign*36,y,w*.24,2,s,edge,near?7:0)
 }
 if(near)for(let i=0;i<15;i++){
  const f=R(.21,.8),a=X(f)-w*(.54-f*.37),b=y-h*f;
  for(let j=0;j<9;j++)disk(a+R(-6,9),b+R(-10,9),R(1,5),R(1,4),pick(['#6eaa5566','#56985877','#1c473c']))
  if(i%3===0)tendril(a,b,R(18,70),'#427048','#568e54')
 }
}
function mid(w){
 const s=col('#163839','#263e53','#3f1b27');
 if(!Z)for(let i=0;i<13;i++)tree(R(0,w),585,R(323,624),R(13,50),s,'#407563',false);
 for(let x=90;x<w;x+=285){
  if(!Z&&rand()<.50)continue;
  let y=Z===0?R(206,356):Z===1?221:287;
  arch(x,y,118,174,s);
  if(Z===1)for(let j=-100;j<=100;j+=50)arch(x+j,149,20,33,s);
  if(Z===2)spire(x-148,y-99,48,250,s);
  if(!Z)for(let i=0;i<19;i++)disk(x+R(-136,136),y-7,R(4,19),R(4,12),'#275444')
 }
 rect(0,70,w,H,grad(0,71,0,556,'#00000000',col('#5aaca769','#94d6ea6b','#eb643355')));
}
function close(w){
 const s=col('#0a2126','#132c3c','#241423'),ed=col('#29725d','#6194a1','#b53d25');
 for(let x=96;x<w;x+=R(390,620)){
  if(!Z){tree(x,622,620,R(52,120),s,ed,true);continue}
  const y=R(90,260);
  rect(x,y,58,H,grad(x,y,x+58,y,ed,s,s,'#070f20'));
  for(let i=0;i<20;i++){
   rect(x-4,y+i*29,66,4,s);
   rect(x-4,y+i*29,66,1,ed+'8a')
  }
  rect(x-15,y-12,88,20,s);rect(x-15,y-13,88,3,ed);
  const before=seed;
  for(let j=0;j<12;j++){
   const a=x+4+j*4.5;
   line(a,y+11,a,y+390,ed+'2c',.85)
  }
  for(let j=0;j<5;j++){
   const a=y+j*87+28,b=x+29;
   poly(ed+'88',b-8,a,b,a-17,b+8,a,b,a+17);
   poly(s,b-6,a,b,a-14,b+6,a,b,a+14);
   line(b,a-7,b,a+7,ed,1.2)
  }
  for(let k=0;k<94;k++){
   const a=x+R(.5,56),b=y+R(6,419);
   line(a,b,a+R(-.6,.6),b+R(1,9),k%3?'#081b2b45':ed+'6b',R(.5,1.2))
  }
  if(Z===1)for(let j=0;j<5;j++)tendril(x+R(-7,65),y+3,R(13,89),'#2c5754','#488276');
  else {chain(x+63,y+2,140,4);glow(x+63,y+140,40,'#ff592f86');disk(x+63,y+140,3,7,'#ffb660')}
  seed=before;
  if(Z===2)spire(x+5,y-68,45,60,s);
  else crown(x+25,y-12,55,'#173942','#466c6d');
  for(let k=0;k<16;k++)rect(x+R(-10,55),y+8,R(.8,3),R(15,89),s)
 }
 for(let i=0;i<65;i++){
  let x=R(0,w),y=R(438,576);
  poly(s,x-122,H,x-42,y+27,x,y,x+24,y+21,x+117,H);
  const keep=seed;
  poly(ed+'60',x-42,y+27,x,y,x-3,y+13,x-23,y+41);
  poly(ed+'2a',x,y,x+24,y+21,x+44,y+72,x-3,y+13);
  for(let j=0;j<7;j++){
   const u=x-R(1,31),v=y+(x-u)*.64+R(0,5);
   pebbles(u,v,R(1,5))
  }
  if(!Z&&i%2===0)fern(x-16,y+24,R(29,68),'#153b3a','#3f6953');
  if(Z===1)for(let j=0;j<3;j++)mineral(x+j*7,y+17,R(14,33),j*.46-.4);
  if(Z===2&&i%5===0)glow(x-3,y+12,35,'#ff522035');
  seed=keep;
  if(!Z)crown(x,y+18,42,'#113130','#215440')
 }
 rect(0,150,w,H,grad(0,155,0,660,'#090e2100',col('#091622b8','#0517298c','#19091977')))
}
// Interlocking fractured stone, undercut roots, glazed channels and cooling basalt.
function rock(w,h){
 const base=col('#273a36','#243c53','#3e2330'),edge=col('#697f63','#6096aa','#b84a31'),lit=col('#9eb078','#a2ccd4','#fa9950');
 rect(0,0,w,h,base);
 for(let y=h;y>=0;y-=32){
  let a=-64;
  while(a<w){
   const x=a+R(-4,9),r=R(18,60),m=R(14,42),p=y+R(-9,12),k=x+r*R(-.4,.5),q=p-m*R(.12,.54);
   const left=x-r,top=p-m,right=x+r,bot=p+m*.8;
   poly(grad(x,top,k,bot,edge,base,'#090f1d'),left,p,left+r*.28,top+6,k,top-7,right-5,top+8,right,p+7,x+9,bot,left+13,bot-7);
   poly('#07112366',left,p,k,q,x+13,bot,left+13,bot-7);
   poly('#0c0d196a',x+12,bot,k,q,right-5,top+8,right,p+7);
   poly(pick([lit+'30','#ffefc41a','#01061635']),left,p,left+r*.28,top+6,k,top-7,right-5,top+8,k,q);
   line(left,p,k,q,lit+'4d',1.3);
   if(p<265){
    const original=seed;
    const slope=(q-p)/(k-left);
    for(let j=0;j<7;j++){
     const X=left+R(.09,.66)*(k-left),Y=p+slope*(X-left)+R(-4,8),len=R(1,14);
     line(X,Y,X+len,Y+slope*len,j%2?lit+'36':'#030e1b5b',R(.38,1.05))
    }
    seed=original
   }
   if(rand()<.7)line(k,q,x+10,bot,'#0612209a',R(.6,2.8));
   a+=r*1.61
  }
 }
 rect(0,0,w,h,grad(0,0,0,216,'#090c1d08','#06102351','#09101bbd'));
 for(let x=0;x<w;x+=R(33,113)){
  if(!Z){
   const k=x+R(-70,70),b=R(51,157),d=R(-64,64);
   bough(x,0,x+63,49,k-42,b*.8,k+d,b,R(7,16),.5,'#362925','#b69960',12);
   bough(x,2,k,37,k+d,34,k+d+17,b*.7,7,1,'#483629','#a69364',6);
   if(rand()<.78)tendril(x,6,R(28,114),'#304c32','#548741');
  }else if(Z===1){
   const r=R(10,32),y=R(26,62);
   disk(x,y,r,r,'#071b2a');rect(x-r,y,r*2,h,'#071b2a');
   for(let i=0;i<9;i++){
    C.beginPath();C.arc(x,y,r+4,Math.PI+i*Math.PI/9,Math.PI+(i+.92)*Math.PI/9);
    C.lineWidth=7;C.strokeStyle=pick(['#7aa6b7','#457d8e','#366376']);C.stroke()
   }
   for(let j=0;j<6;j++)rect(x+R(-r*.7,r*.7),y+R(0,12),R(1,5),R(43,150),'#64ddeb65');
   glow(x,y+17,36,'#45edff55')
  }else{
   const size=R(60,200);
   let a=x;
   for(let j=3;j<size;j+=19){
    const b=a+R(-21,21);
    glow(a,j,25,'#ff381f61');
    line(a,j,b,j+19,'#ed4021',R(2,5));line(a,j,b,j+19,'#ffca52',1.3);
    if(rand()<.5)line(a,j,a+R(-25,25),j+R(9,22),'#eb582d',1.25);
    a=b
   }
  }
 }
 for(let i=0;i<w*h/35;i++)rect(R(0,w),R(0,231),R(.5,3),R(.5,2),i%2?'#fffce71e':'#00000049');
 rect(0,0,w,14,grad(0,0,0,15,lit,edge,base));
 for(let x=0;x<w;x+=R(1,4)){
  const y=R(2,8),sz=R(3,18);
  poly(pick([edge,lit,base,edge]),x,y,x+R(2,5),y+1,x+R(-4,4),y+sz);
  if(!Z){
   const q=R(4,10)+4*sin(x*.053);
   disk(x,q+2,R(4,13),R(4,9),pick(['#456833','#598241','#356443']));
   disk(x,q-1,R(1,6),R(1,4),pick(['#8bac50','#6d9b4c','#b7ce6b']))
  }
 }
 if(Z===1){
  for(let x=0;x<w;x+=36){
   const p=x+18;
   poly('#d7bd77',p-9,9,p,3,p+9,9,p,15);poly('#103359',p-5,9,p,6,p+5,9,p,12);
   line(x,14,x+9,9,'#dbbf80');line(x+27,9,x+36,14,'#dbbf80')
  }
  rect(0,17,w,2,'#a18351')
 }
 if(Z===2)for(let x=0;x<w;x+=80)glow(x+40,6,52,'#ff5a2040')
}
// Fine blades, ferns, mineral shards and stone bedding appear only in cached layers.
function fern(x,y,size,dark,lit){
 const dir=rand()<.5?-1:1;
 for(let j=-2;j<=2;j++){
  const h=size*R(.76,1.05)*(1-Math.abs(j)*.14),k=(j*.49+dir*.13)*size;
  let u=x,v=y;
  for(let i=1;i<=7;i++){
   const t=i/7,a=x+t*k,b=y-h*t*(1.55-.56*t),r=(1-t*.89)*size*.18;
   line(u,v,a,b,dark,.8);
   for(const side of [-1,1]){
    const leaf=side<0?dark:lit;
    poly(leaf,a,b,a+side*r*.66,b-r*.34,a+side*r+k*.14,b-r*.88,a+k*.04,b-r*.7)
   }
   u=a;v=b
  }
 }
}
function pebbles(x,y,r){
 const dark=col('#263332','#172f41','#35222d'),mid=col('#606957','#4b7480','#673139'),sun=col('#b1c27d','#9dc6cc','#f79c50');
 const h=R(.43,.96)*r;
 disk(x,y,r*1.1,r*.23,'#08131cb3');
 poly(dark,x-r,y,x-r*.64,y-h*.68,x+r*.14,y-h,x+r*.86,y-h*.63,x+r,y-.6,x,y+1);
 poly(mid,x-r,y,x-r*.64,y-h*.68,x+r*.14,y-h,x+r*.27,y-h*.44,x-r*.25,y-h*.19);
 poly(sun+'db',x-r*.64,y-h*.68,x+r*.14,y-h,x+r*.86,y-h*.63,x+r*.09,y-h*.75)
}
function mineral(x,y,h,d){
 const w=h*.17,a=x+h*d,light=Z===2?'#ffbd6f':'#d2ffff',shade=Z===2?'#cf391e':'#487887';
 poly(shade,x-w,y,a-w,y-h*.75,a,y-h,a+w,y-h*.84,x+w,y);
 poly(light+'85',x-w,y,a-w,y-h*.75,a,y-h,x,y);
 line(a,y-h,a+w,y-h*.84,light,.9)
}
function details(w){
 for(let i=0;i<80;i++){
  const x=R(7,w-7),y=R(49,54);
  if(i%4===0){
   if(!Z)fern(x,y+1,R(19,42),'#336b41','#87b458');
   else if(Z===1&&i%8===0){
    for(let j=-1;j<=1;j++){
     const h=R(16,44),d=R(-9,9)+j*8;
     poly('#39746a',x+j*4-1,y,x+d*.7,y-h*.66,x+d,y-h,x+j*4+1,y);
     line(x+j*4,y,x+d,y-h,'#79ada1',.6);line(x+d,y-h,x+d-1,y-h-6,'#d9c38c',2.5)
    }
   }else for(let j=-1;j<=1;j++)mineral(x+j*3,y,R(6,22),j*.52)
  }
  pebbles(x,y,R(1.5,6))
 }
}
function fringe(w){
 const keep=seed;details(w);seed=keep;
 if(Z===0){
  for(let i=0;i<560;i++){
   const x=R(0,w),y=R(19,51),k=R(-16,16);
   poly(pick(['#428c52','#93c868','#32735a']),x-2,53,x+k,y,x+2,53);
   if(i%18===0){
    line(x,54,x+k,y,'#96b944');
    for(let a=0;a<TAU;a+=1.27)disk(x+k+cos(a)*3,y+sin(a)*3,2.5,2.3,i%36?'#eab652':'#f3efe3')
   }
  }
 }else for(let i=0;i<290;i++){
  const x=R(0,w),r=R(2,10),y=54-R(2,Z===2?15:9);
  poly(Z===2?'#572939':'#4c7a8c',x-r,54,x,y,x+r,54);
  line(x-r,54,x,y,Z===2?'#ffa85a':'#8ce5f0')
 }
}
function chain(x,y,h,r){
 for(let i=0;i<h;i+=r*2.7){
  C.beginPath();C.ellipse(x,y+i,r,r*1.77,0,0,TAU);
  C.strokeStyle='#201426';C.lineWidth=r*.7;C.stroke();
  C.strokeStyle='#a44532';C.lineWidth=r*.14;C.stroke();
  line(x,y+i+r,x,y+i+r*2,'#180e1a',r*.87)
 }
}
function shrine(w){
 const s=col('#103232','#152e44','#2f1621'),ed=col('#9beabc','#a1ebf0','#ff9937'),cx=w/2,cy=285;
 rect(0,0,w,H,grad(0,0,0,H,'#08101a39',s+'94',s));
 glow(cx,cy,407,ed+'be');
 for(let r of [143,151,217,225]){
  C.beginPath();C.arc(cx,cy,r,0,TAU);C.strokeStyle=ed+'ab';C.lineWidth=2;C.stroke()
 }
 for(let i=0;i<48;i++){
  C.save();C.translate(cx,cy);C.rotate(i*TAU/48);
  const y=i%4?190:168;
  poly(ed+'a3',-4,208,0,y,4,208,0,213);C.restore()
 }
 if(!Z){
  disk(cx,cy,117,117,grad(cx,168,cx,412,'#fffee2','#6bdebf'));
  tree(129,658,770,163,'#0c2027','#4c9668',true);
  tree(1171,651,726,159,'#0c2027','#4c9668',true);
  // The temple grows from roots shaped like a pair of antlers.
  for(const d of [-1,1]){
   C.save();C.translate(cx,cy);C.scale(d,1);
   bough(0,345,34,83,195,166,319,-109,63,2,s,ed,37);
   for(let j=0;j<4;j++){
    let x=71+j*55,y=169-j*50;
    bough(x,y,x-24,y-29,x+88,y-85,x+59,y-170,15,1,s,ed,12);
    bough(x+31,y-54,x+75,y-135,x+135,y-38,x+208,y-129,9,.7,s,ed,7)
   }
   C.restore()
  }
 }else if(Z===1){
  for(let j=-3;j<=3;j++){
   const x=cx+67*j,y=cy-73+Math.abs(j)*35;
   spire(x-17,y,34,370,s);
   for(let i=0;i<4;i++)rect(x-12+i*7,y+36,2,160,ed+'44')
  }
  for(let j=-2;j<=2;j++)arch(cx+j*245,cy+79,100,145,s);
  for(const x of [123,294,986,1157]){
   rect(x-13,100,26,520,grad(x-13,0,x+13,0,ed,s,s));
   spire(x-21,106,42,83,s);
   glow(x,157,44,'#49fbffb8');disk(x,157,4,9,'#cdffff')
  }
 }else{
  for(const x of [90,172,317,963,1108,1190]){
   chain(x,0,525,R(11,18));spire(x-50,340,100,306,s)
  }
  disk(cx,cy,132,132,'#180d1d');
  glow(cx,cy,155,'#fa3106');glow(cx,cy,89,'#ffce36');
  for(let i=0;i<12;i++){
   C.save();C.translate(cx,cy);C.rotate(i*TAU/12);
   poly('#3b1821',-38,163,38,163,21,109,-19,117);
   line(-19,117,21,109,'#ffc467',3);C.restore()
  }
 }
 rect(0,358,w,321,grad(0,358,0,634,'#070e1c00','#080f1cd2'))
}
// Paint the moving light and water in the same coordinates as the panorama.
const panorama=['grove','palace','forge','stone'].map(name=>{
 if(typeof Image==='undefined')return null;
 const im=new Image();im.decoding='async';im.src=name+'.webp?v=130';return im
});
const available=im=>!!(im&&im.complete&&im.naturalWidth);
function masonry(w,h){
 const img=panorama[3],v=[0,243,484][Z],height=[240,236,239][Z];
 rect(0,0,w,h,'#04080e');
 C.drawImage(img,0,v,img.width,height,0,0,w,201);
 rect(0,89,w,115,grad(0,89,0,201,'#04080e00','#04080e36','#04080e'));
}
function scenery(w){
 // Scrolling silhouettes in front of the distant valley.
 for(let i=0;i<55;i++){
  const x=R(-15,w),y=R(8,152),shade=col('#09222c','#10253b','#230f1d');
  if(Z===0){
   const h=226-y;
   for(let k=0;k<43;k++){
    const f=k/43,a=x+Math.sin(k*.22)*2,b=245-h+f*h;
    for(const side of [-1,1]){
     const u=a+side*R(.06,.21)*h*(.08+f);
     poly(shade,a,b-11,u,b+R(2,12),a,b+3);
     for(let j=1;j<=5;j++){
      const v=a+(u-a)*j/6;
      poly(shade,v,b+j-4,v+side*R(2,8),b+j+R(3,11),v,b+j+3)
     }
    }
   }
   for(let j=0;j<5;j++)fir(x+R(-60,60),235,R(56,118),shade)
  }else if(Z===1){
   const h=R(48,165);
   if(i%3===0)spire(x,236-h,R(16,32),h,shade);
   else arch(x,68+y,46,78,shade)
  }else{
   const mid=x+R(-42,42);
   for(let j=0;j<28;j++){
    const t=j/28,u=mid-t*101,v=y+t*(240-y);
    poly(shade,u+4,v+24,u+1,v-R(0,17),u-9,v+R(-7,17),u-18,v+61);
    if(j%4===0)line(u+1,v-7,u-8,v+9,'#f85e3545',1)
   }
   poly(shade,x-101,240,mid-14,y+21,mid,y,x+41,y+95,x+113,240);
   poly('#c235232e',mid-14,y+21,mid,y,mid-3,y+35,x-84,240);
   if(i%4===0)spire(x,110+y*.4,18,117,shade)
  }
 }
 rect(0,0,w,250,grad(0,15,0,212,'#050d1900',col('#06233190','#19334f87','#2b1022b3'),'#06121e'))
}
function canopy(w){
 // A second, faster layer only at the top edge, clear of jumps and enemy tells.
 const shade=col('#071921','#13202e','#190f18'),edge=col('#528779','#e3b773','#f85b30');
 for(let x=310;x<w-280;x+=R(620,900)){
  if(!Z){
   bough(x-237,-35,x-140,83,x+25,15,x+204,-8,29,3,shade,edge,16);
   for(let i=0;i<31;i++){
    const u=x+R(-151,147),v=34-(u-x)*.15-R(0,38);
    crown(u,v,R(17,43),shade,'#245447');
    if(i%4===0){
     const length=R(40,123);
     tendril(u,v,length,shade,'#2a6153');
     for(let j=0;j<37;j++){
      const k=j/37,r=R(1.2,3.7)*(1-.53*k);
      disk(u+sin(k*7)*4+R(-7,7)*(1-k),v+length*.45+k*length*.65,r,r*1.43,pick(['#b17b94','#edb5ab','#854e78','#48395a']))
     }
    }
   }
  }else{
   const radius=Z===1?3.6:6.3;
   for(let j=-18;j<=18;j++){
    const u=j*radius*2.67,v=105-u*u/(Z===1?221:510);
    C.save();C.translate(x+u,v);C.rotate(Math.atan(-2*u/(Z===1?221:510)));
    C.beginPath();C.ellipse(0,0,radius*1.95,radius*(j%2?.48:1),0,0,TAU);
    C.strokeStyle=shade;C.lineWidth=radius*.97;C.stroke();
    C.strokeStyle=edge+'94';C.lineWidth=1;C.stroke();C.restore()
   }
   if(Z===1){
    line(x,95,x,131,shade,3);glow(x,149,42,'#ffd9768a');
    poly(shade,x-15,136,x,121,x+15,136,x+9,162,x,175,x-9,162);
    poly(grad(x,136,x,161,'#d68537','#fff9b0','#f88633'),x-10,138,x+10,138,x+6,160,x-6,160);
    for(const d of [-1,1]){
     line(x,121,x+d*15,136,edge,1.4);line(x+d*14,136,x+d*8,161,edge,1);
     line(x+d*6,137,x+d*3,161,shade,1.6);line(x+d*7,137,x+d*4,161,edge,1);
     line(x+d*10,162,x,171,edge,.92);disk(x+d*12,136,1.2,1.2,'#ffe6a3')
    }
    for(const v of [132,136,161,164])rect(x-11,v,22,1.3,edge);
    disk(x,175,2.7,4.4,'#f7b758');glow(x,148,28,'#ffb64087');disk(x,149,2,6,'#fffddd')
   }
  }
 }
}
const falls=[
 [[.388,.403,.12,.011],[.459,.49,.072,.008],[.389,.527,.062,.013]],
 [[.263,.386,.184,.022],[.42,.413,.151,.037],[.566,.436,.118,.027],[.766,.402,.11,.013]],
 [[.319,.374,.132,.025],[.347,.527,.134,.02],[.241,.386,.118,.007],[.478,.49,.116,.007]]
];
function sanctuary(w){
 const color=col('#aeffcd','#86efff','#ff993a'),trim=col('#e1ffb2','#fff1b2','#ffcb56');
 rect(0,0,w,720,grad(0,0,0,675,'#09091d42','#121e370f',col('#071e28cd','#061d39df','#25091ad6')));
 C.save();C.translate(640,224);
 for(const r of [147,151,157,182,187,210,214]){
  C.beginPath();C.arc(0,0,r,0,TAU);C.lineWidth=r===187?2.5:1;
  C.strokeStyle=r===187?trim+'bb':color+'89';C.stroke()
 }
 // Gilded tracery around the moon, the palace rose and the eclipse.
 for(let i=0;i<36;i++){
  C.rotate(TAU/36);
  C.beginPath();C.moveTo(0,-156);C.bezierCurveTo(27,-176,13,-222,0,-191);
  C.bezierCurveTo(-13,-222,-27,-176,0,-156);C.strokeStyle=trim+'b3';C.lineWidth=1;C.stroke();
  if(i%3===0){
   poly('#291c21c9',-7,-183,0,-200,7,-183,0,-164);
   poly(trim,-4,-183,0,-196,4,-183,0,-171);poly('#8a5528',0,-194,4,-183,0,-171);
   glow(0,-183,16,color+'85')
  }else{
   line(-6,-172,0,-165,color+'bd',1.5);line(0,-165,6,-172,color+'bd',1.5)
  }
  disk(0,-151,2,2,trim)
 }
 C.restore();
 if(!Z){
  for(const d of [-1,1]){
   C.save();C.translate(640,224);C.scale(d,1);
   bough(0,399,44,185,263,248,273,-31,37,1,'#071d26','#88c6a0',37);
   for(let j=0;j<6;j++){
    const x=98+j*29,y=255-j*35;
    bough(x,y,x+64,y-70,x+124,y+4,x+151,y-92,11,1,'#092731','#75b48d',9);
    bough(x+70,y-42,x+77,y-91,x+125,y-43,x+116,y-122,6,1,'#092731','#75b48d',4);
    for(let k=0;k<4;k++)crown(x+116+R(-17,17),y-104+R(-28,15),R(10,44),'#0b3639','#38785d');
    tendril(x+138,y-70,R(39,105),'#183a37','#629357')
   }
   C.restore()
  }
 }else if(Z===1){
  for(const x of [114,308,972,1166]){
   const y=x===114||x===1166?144:266;
   rect(x-3,0,6,y,'#122138');line(x-1,0,x-1,y,trim,1);
   poly('#162535',x-13,y,x,y-23,x+13,y,x+8,y+29,x,y+48,x-8,y+29);
   poly(trim,x-9,y,x+9,y,x+6,y+28,x,y+33,x-6,y+28);
   line(x,y,x,y+33,'#143344',2);
   glow(x,y+14,58,'#79edffb9')
  }
 }else{
  for(const x of [74,235,1045,1206]){
   const end=x===74||x===1206?395:271;
   chain(x,0,end,8);
   for(let i=0;i<2;i++){
    poly(i?trim:'#1f1420',x-19+i*10,end,x,end-20+i*7,x+19-i*10,end,x,end+49-i*19)
   }
   glow(x,end+5,42,'#ff52138f')
  }
 }
}
function dial(t,z){
 C.save();C.translate(640,224);C.rotate(t*(z===2?.23:-.13));C.globalCompositeOperation='lighter';
 for(let i=0;i<12;i++){
  C.rotate(TAU/12);
  C.beginPath();C.arc(0,0,207,0,.21);C.strokeStyle=col('#70ffc581','#6fe9ff93','#ff821592');C.lineWidth=1.7;C.stroke();
  C.drawImage(scene.spark,194,-13,26,26);disk(207,0,2,2,'#fff4c0')
 }
 C.restore()
}

function vista(g,horizon,cam,t,phase,dawn){
 const img=panorama[Z],w=1536,h=768,hot=Z===2;
 C.save();
 const zoom=1+col(.71,.56,.41)*dawn,focus=col(.561,.617,.684)*w,high=col(.177,.196,.224)*h;
 C.translate((640-(focus-horizon)*zoom)*dawn,(224-high*col(1.71,1.56,1.41))*dawn);
 C.scale(zoom,zoom);
 C.drawImage(img,-horizon,0,w,h);
 C.save();C.translate(-horizon,0);
 const ax=col(.561,.158,.684)*w,ay=col(.177,.296,.224)*h;
 C.globalCompositeOperation='lighter';
 glow(ax,ay,152+sin(t*1.7)*16,col('#9bdcca1c','#ffcd641a','#ff651925'));
 for(const [nx,ny,height,width] of falls[Z]){
  const x=nx*w,y=ny*h,span=height*h;
  for(let i=0;i<24;i++){
   const p=(t*(hot?.38:.84)*(1+i%5*.055)+i*.618)%1;
   const u=x+sin(i*49)*width*w*.74+p*(Z===1?2:5);
   const v=y+span*p*p;
   rect(u,v,.55+i%3*.44,1+span*p*.09,hot?'#ff8b233a':'#dcffff42')
  }
  glow(x+4,y+span,25+5*sin(t*3+x),hot?'#fa431433':'#e3ffff21')
 }
 if(Z===1)for(let i=0;i<72;i++){
  const x=200+i*11+sin(t*1.6+i)*13,y=442+i*17%86;
  rect(x,y,9+7*cos(i+t*2),.87,i%4?'#b7eeff40':'#ffebbe7a')
 }
 C.restore();C.restore();
 rect(0,270,W,450,grad(0,270,0,605,'#05091a00',col('#0a26353a','#0a26414a','#240d223e'),'#070d1db8'));
 C.save();C.globalAlpha=.65-.24*phase;C.translate(0,416);
 layer(g.fore,cam*.285);C.restore();
 C.save();C.globalAlpha=.92;layer(g.mid,cam*.52);C.restore();
 if(!Z)for(let i=0;i<27;i++){
  const p=(t*(.049+(i%5)*.008)+i*.618)%1;
  const x=((i*343-cam*.48+t*19+sin(p*17+i)*35)%1380+1380)%1380-50;
  const y=p*570;
  C.save();C.translate(x,y);C.rotate(t*1.7+i+sin(p*19));C.globalAlpha=.85*(1-smooth((p-.73)/.27));
  disk(0,0,1.8+1.5*sin(t*4+i),3.6,i%3?'#ffb3c7':'#fff1cf');C.restore()
 }
}

const TW=1536;
function scaleFor(c){
 // Ignore tiny scale changes during camera shake. Low-memory devices keep a smaller cache.
 const scale=c.canvas?.width/1280||1;
 const ceiling=(globalThis.navigator?.deviceMemory||8)<=4?1.5:2;
 return Math.min(ceiling,scale>=1.72?2:scale>=1.25?1.5:1)
}
function init(z,c){
 Z=z;seed=6271+z*73;
 const detail=scaleFor(c),near=Math.min(detail,1.5),far=Math.min(detail,1.25);
 const painted=available(panorama[z]),textured=available(panorama[3]);
 scene={z,detail,painted,textured,sky:painted?null:tile(1536,H,sky,far),
  mid:painted?tile(2711,230,canopy,near):tile(2711,H,mid,far),
  fore:painted?tile(3360,250,scenery,far):tile(3360,H,close,near),
  stone:tile(TW+128,484,textured?masonry:rock,detail),grass:tile(TW,54,fringe,detail),arena:null};
 const fog=col('#75e0b7','#96daff','#ff722a');
 scene.fog=tile(290,78,()=>{C.scale(1,.27);glow(145,145,145,fog+'23')});
 scene.spark=tile(18,18,()=>glow(9,9,9,fog+'af'));
 scene.stream=tile(220,220,()=>glow(110,110,110,Z===2?'#ff65234a':'#a3ddf94a'));
 scene.light=tile(58,58,()=>glow(29,29,29,Z===2?'#ff5d2a99':'#35b5ff34'));
 const stone=scene.stone.getContext("2d"), seam=tile(128,484,()=>{
  blit(scene.stone,TW,0,128,484,0,0);const mask=C.createLinearGradient(0,0,128,0);
  mask.addColorStop(0,"#000");mask.addColorStop(1,"#0000");C.globalCompositeOperation="destination-in";rect(0,0,128,484,mask)
 },detail);stone.drawImage(seam,0,0,128,484);
 for(const layer of [scene.mid,scene.fore]){
  const context=layer.getContext("2d"),mask=context.createLinearGradient(0,0,146,0);
  mask.addColorStop(0,"#0000");mask.addColorStop(1,"#000");
  context.globalCompositeOperation="destination-in";context.fillStyle=mask;context.fillRect(0,0,layer.logicalWidth,H);
  const maskEnd=context.createLinearGradient(layer.logicalWidth-146,0,layer.logicalWidth,0);
  maskEnd.addColorStop(0,'#000');maskEnd.addColorStop(1,'#0000');context.fillStyle=maskEnd;context.fillRect(0,0,layer.logicalWidth,H);
  context.globalCompositeOperation="source-over"
 }
}
function smooth(p){p=Math.min(1,Math.max(0,p));return p*p*(3-2*p)}
function layer(layer,offset){
 let start;
 // Feather the boundary instead of exposing a jump in the ruins.
 const fade=146,period=layer.logicalWidth-fade;
 start=-Math.round(offset%period);
 if(start>-fade)start-=period;
 for(;start<W;start+=period){
  if(start+layer.logicalWidth<0)continue;
  const lo=Math.max(0,-start),len=Math.min(layer.logicalWidth-lo,W-start-lo);
  if(len>0)blit(layer,lo,0,len,layer.logicalHeight,start+lo,0)
 }
}
window.drawRealm=function(c,z,cam,t,progress=0){
 if(!scene||scene.z!==z||scene.detail!==scaleFor(c)||scene.painted!==available(panorama[z])||scene.textured!==available(panorama[3]))init(z,c);
 C=c;C.save();const g=scene;
 cam=Math.max(0,cam);
 const dawn=smooth((progress-.85)/.125),phase=smooth((progress-.18)/.25)*(1-smooth((progress-.61)/.24));
 const horizon=Math.round(Math.min(256,cam*.0148));
 const hot=z===2;
 if(g.painted)vista(g,horizon,cam,t,phase,dawn);
 else{
 blit(g.sky,horizon,0,W,H,0,0);
 layer(g.mid,cam*.161);
 if(z){
  for(let j=0;j<9;j++){
   let x=90+j*285-Math.round(cam*.161%2565);
   if(x<-90)x+=2565;
   if(x< -90||x>W+90||j%3===1)continue;
   let y=hot?384:244;
   const stream=hot?'#ff6523':'#a3ddf9';
   rect(x-35,y,70,415,grad(x-35,y,x+35,y,stream+'08',stream+'98',stream+'21'));
   for(let i=0;i<38;i++){
    let dy=(t*(hot?120:255)+i*83)%315,xx=x+sin(i*32)*31;
    rect(xx,y+dy,1+i%3,13+i%44,hot?'#ffc157b9':'#efffff68');
    if(i%6===0)disk(xx,554+sin(i+t*2)*8,51,14,stream+'19')
   }
   C.drawImage(g.stream,x-123,y+145,246,246)
  }
 }
 if(Z===1){
  rect(0,561,W,160,grad(0,561,0,701,'#82b4bc','#245769','#0f2439'));
  for(let i=0;i<118;i++){
   const x=(i*271+13240-cam*.22+sin(t*2+i)*11)%1380-50,y=561+(i*43)%130;
   rect(x,y,12+10*cos(i+t),1.5,i%3?'#94e9ed69':'#d9fffbd1')
  }
 }
 C.globalAlpha=1-.42*phase;
 layer(g.fore,cam*.373);
 }
 C.globalAlpha=1;
 if(phase>0){
  C.globalAlpha=phase;
  rect(0,0,W,620,grad(0,0,0,620,col('#09031c72','#050a3080','#28142282'),col('#77417e3e','#116e9548','#fd32153b'),'#00051339'));
  C.restore();C.save()
 }
 if(dawn>0){
  if(!g.arena){seed=1702+z;g.arena=tile(W,H,g.painted?sanctuary:shrine,g.detail)}
  C.globalAlpha=dawn;C.drawImage(g.arena,0,0,W,H);
  if(g.painted)dial(t,Z);
  glow(640,g.painted?224:285,155+sin(t*2)*22,col('#b1fff44e','#64ffe567','#ff812dc9'));
  if(Z===1&&!g.painted)for(const x of [314,437,843,966]){
   rect(x-10,368,20,223,grad(x-10,0,x+10,0,'#64dbfd0a','#82ddff9e','#64dbfd23'));
   for(let j=0;j<14;j++)rect(x+8*sin(j),368+(j*67+t*136)%197,2,15,'#d2fcff90')
  }
  C.globalAlpha=1
 }

 if(!Z){
  C.globalAlpha=1-dawn;
  const x=(g.painted?862:810)-horizon;
  for(let i=0;i<9;i++){
   const source=x-82+i*19,foot=source-370+cos(t*.3+i)*23;
   poly(grad(0,172,0,610,'#85ffe105','#9bffe813','#82ffe200'),source,158,source+17,154,foot+63,618,foot,618)
  }
 }
 C.globalAlpha=1;
 for(let i=0;i<7;i++){
  let x=((i*311+t*12-cam*.08)%1960+1960)%1960-366;
  C.drawImage(g.fog,x-327,346+cos(i*9+t*.54)*64,654,170)
 }
 for(let i=0;i<85;i++){
  const x=((i*523-cam*.56+t*13+sin(i+t)*13)%1320+1320)%1320-20,y=hot?656-((i*141+t*(i%37+42))%591):310+sin(i*523)*196+sin(i+t)*23;
  C.globalAlpha=.51+.38*sin(t*2+i);
  if(i%3===0)C.drawImage(g.spark,x-9,y-9);rect(x,y,1.9,hot?4:2,hot?'#ffab4c':'#fffad0')
 }
 C.restore()
};
window.drawLedge=function(c,z,x,y,w,floating,t){
 if(x>W||x+w<0||w<=0)return;
 if(!scene||scene.z!==z)init(z,c);C=c;C.save();
 const h=floating?84:Math.max(51,H-y+1),offset=Math.floor((w*5+y*7)%TW);
 const first=Math.max(0,Math.floor((-x+offset)/TW)*TW-offset);
 const edge=col('#9be6ac','#ffe2a8','#ffb651');
 if(floating){
  // Hanging roots and the remains of open arches have an irregular underside.
  const reach=Math.min(w/2,79);
  C.beginPath();C.moveTo(x,y);C.lineTo(x+w,y);
  C.lineTo(x+w-3,y+13);
  for(let j=Math.min(Math.floor(w/9),Math.floor((W+15-x)/9));j>=Math.max(0,Math.floor((-x-14)/9));j--){
   let a=j*9,d=Math.min(1,Math.min(a,w-a)/reach);
   const jag=sin(j*26+w)*7+cos(j*5.7)*4;
   let depth=z===1?51-29*Math.abs(sin(Math.PI*a/107)):33+14*cos(a*.048)+jag;
   C.lineTo(x+a,y+15+d*depth)
  }
  C.closePath();C.clip()
 }
 for(let i=first;i<w&&x+i<W;){
  let src=(i+offset)%TW,len=Math.min(TW-src,w-i),b=Math.min(h,484);
  blit(scene.stone,src,0,len,b,x+i,y);
  if(h>b)rect(x+i,y+b,len,h-b,'#090f1b');
  i+=len
 }
 C.restore();C.save();
 rect(x,y,w,1.55,edge);rect(x,y+2,w,3,edge+'36');
 for(let i=first;i<w&&x+i<W;){
  const src=(i+offset)%TW,a=Math.min(TW-src,w-i);
  if(scene.textured){
   C.save();C.translate(0,y);C.scale(1,z?.45:.71);C.globalAlpha=z?.58:.89;
   blit(scene.grass,src,0,a,54,x+i,-52);C.restore()
  }else blit(scene.grass,src,0,a,54,x+i,y-52);
  i+=a
 }
 const step=z===0?18:z===1?101:82;
 for(let j=Math.max(12,Math.floor((-x-24)/step)*step+12);j<w-8&&x+j<W+24;j+=step){
  const u=x+j;
  if(!z){
   const length=14+8*cos(j*.41),bend=3+4*sin(t*2.2+j*.034)+2*cos(t*4-j*.24);
   poly(j%4?'#61994e':'#488342',u,y+1,u+2,y-length*.65,u+bend,y-length,u+4,y-length*.5,u+3,y);
   if(floating&&(j-12)%72===0){
    let prev=u;
    for(let k=0;k<10+sin(j)*5;k++){
     let xi=u+sin(t*1.6+j)*.35*k+sin(k*.77)*4,yi=y+15+k*6;
     line(prev,yi,xi,yi+6,'#3e6940',2);
     poly(k%2?'#6e963b':'#52803d',xi,yi,xi+(k%2?-9:9),yi+3,xi+(k%2?-4:4),yi+10);
     prev=xi
    }
   }
  }else if(z===1){
   const k=(t*.9+j*.072)%1,yy=y+(floating?42:59)+k*k*103;
   C.globalAlpha=1-k;disk(u,yy,2,4,'#a0ffff');C.globalAlpha=1;
   if(floating)C.drawImage(scene.light,u-35,y-5,70,70)
  }else{
   const r=19+sin(t*4+j)*7;
   C.drawImage(scene.light,u-r,y+11-r,r*2,r*2);
   for(let k=1;k<=2;k++){
    let phase=(t*.75+j*.021+k*.44)%1;
    C.globalAlpha=1-phase;rect(u+sin(t*2+j+k)*phase*18,y-phase*42,1.6,3,'#ffca48')
   }
   C.globalAlpha=1
  }
 }
 C.restore()
};
})();