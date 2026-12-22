// The Ember Marches. All landscape geometry is generated locally from a zone seed.
(()=>{
'use strict';
const W=1280,H=720,TAU=Math.PI*2,sin=Math.sin,cos=Math.cos;
let C,Z,seed,scene;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const R=(lo,hi)=>lo+(hi-lo)*rand(),pick=a=>a[Math.floor(rand()*a.length)],col=(a,b,c)=>[a,b,c][Z];
function tile(w,h,paint){
 const prev=C,b=document.createElement('canvas');b.width=w;b.height=h;C=b.getContext('2d');
 C.lineJoin='round';paint(w,h);C=prev;return b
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
 for(let j=0;j<21;j++){
  let a=R(0,TAU),t=rand()*size,b=x+t*cos(a),v=y+t*sin(a)*.48,r=R(.14,.37)*size;
  disk(b,v,r,r*.59,shade);
  for(let i=0;i<21;i++){
   const f=R(0,TAU),px=b+r*cos(f),py=v+r*.56*sin(f),g=R(1.5,6);
   poly(i%4?shade:edge,px-g,py,px+g,py-g*.65,px+g*.35,py+g*.38)
  }
 }
}
function tree(x,y,h,w,s,edge,near){
 const tip=x+R(-.32,.32)*h;
 C.save();C.translate(x,y);C.transform(1,0,(x-tip)/h,1,0,0);
 C.fillStyle=s;C.beginPath();C.moveTo(-w*1.23,0);C.quadraticCurveTo(-w*.17,-h*.31,-w*.19,-h);
 C.lineTo(w*.16,-h);C.bezierCurveTo(w*.36,-h*.63,w*.12,-h*.22,w*1.25,0);C.fill();
 for(let i=0;i<(near?35:9);i++){
  const a=R(-.32,.32)*w;
  C.lineWidth=R(.8,3);C.strokeStyle=i%4?edge+'38':'#0004133d';C.beginPath();C.moveTo(a*1.6,-h*.125);C.bezierCurveTo(a,-h*.3,a*.6,-h*.7,a*.57,-h*.95);C.stroke()
 }
 for(let j=0;j<(near?8:4);j++){
  let sign=j%2?1:-1,v=-R(.54,.89)*h,tx=sign*R(.13,.42)*h,dy=R(.07,.28)*h;
  poly(s,0,v,tx*.65,v-dy*.4,tx,v-dy,tx*.59,v-dy*.53,0,v-w*.38);
  if(near){
   const k=tx*.6,top=v-dy*.42;
   for(let i=0;i<7;i++){
    let a=k+R(-17,17),b=top+R(23,112);
    line(a,top,a+1,b,s,R(.8,2.5));
    for(let u=top;u<b;u+=R(6,17))poly(i%2?s:edge+'99',a,u,a+R(-7,7),u+2,a,u+10)
   }
  }
  if(v-dy>-y-80)crown(tx,v-dy,R(40,92),s,edge)
 }
 C.restore()
}
function mid(w){
 const s=col('#163839','#263e53','#3f1b27');
 if(!Z)for(let i=0;i<27;i++)tree(R(0,w),585,R(323,624),R(13,50),s,'#407563',false);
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
  if(Z===2)spire(x+5,y-68,45,60,s);
  else crown(x+25,y-12,55,'#173942','#466c6d');
  for(let k=0;k<16;k++)rect(x+R(-10,55),y+8,R(.8,3),R(15,89),s)
 }
 for(let i=0;i<65;i++){
  let x=R(0,w),y=R(438,576);
  poly(s,x-122,H,x-42,y+27,x,y,x+24,y+21,x+117,H);
  if(!Z)crown(x,y,54,'#113130','#215440')
 }
 rect(0,150,w,H,grad(0,155,0,660,'#090e2100',col('#091622b8','#0517298c','#19091977')))
}
function rock(w,h){
 const base=col('#172729','#213249','#341f2a'),edge=col('#588277','#719aab','#b65132'),moss=col('#93c964','#a7dad0','#ffb453');
 rect(0,10,w,h,base);
 for(let j=0;j<h;j+=42){
  for(let x=(j%84?-40:0);x<w;x+=80){
   let b=x+R(6,18),v=j+R(6,13);
   poly(grad(x,j,x+13,j+45,edge,base,'#080c19'),x+1,j+6,x+77,j+6,x+79,j+35,x+68,j+46,x+8,j+45,x,j+38);
   poly('#07102156',x,j+6,b,v,x+R(30,77),j+12,x+62,j+29,x+22,j+42,x,j+33);
   line(x+3,j+6,x+70,j+6,edge);
   if(!j||rand()<.36){
    for(let k=0;k<4;k++){
     const d=b+R(-9,9),p=v+R(4,10);
     line(b,v,d,p,Z===2&&j&&rand()<.3?'#ff6325':'#00081499',1.25);b=d;v=p
    }
   }
  }
 }
 rect(0,8,w,h,grad(0,0,0,190,'#00071600','#02071883','#030713c9'));
 for(let i=0;i<w*h/20;i++)rect(R(0,w),R(9,h),R(.5,3),R(.5,2),i%2?'#fffce717':'#00000045');
 rect(0,3,w,10,edge);rect(0,3,w,3,moss);
 for(let x=0;x<w;x+=R(.4,2)){
  let y=R(2,7),sz=R(1,10);
  poly(pick([edge,moss,base,edge]),x,y,x+R(1,5),y+1,x+R(-4,4),y+sz);
  if(!Z)poly(pick([moss,'#437d3d','#245e4e']),x,y+6,x+2,y+5,x+R(-6,6),y+R(0,15));
 }
 if(Z===2)for(let x=0;x<w;x+=80)glow(x+40,6,52,'#ff5a2040')
}
function init(z){
 Z=z;seed=6271+z*73;
 scene={z,sky:tile(1536,H,sky),mid:tile(2500,H,mid),fore:tile(3360,H,close),stone:tile(960,430,rock)};
 scene.grass=tile(960,54,w=>{
  if(Z)return;
   for(let i=0;i<420;i++){
   let x=R(0,w),y=R(26,51);
   poly(pick(['#428c52','#93c868','#32735a']),x-2,53,x+R(-14,14),y+(53-y)*.54,x+2,53)
  }
 })
}
window.drawRealm=function(c,z,cam,t){
 if(!scene||scene.z!==z)init(z);
 C=c;C.save();const g=scene;
 cam=Math.min(5500,Math.max(0,cam));
 C.drawImage(g.sky,-Math.round(cam*.045),0);
 C.drawImage(g.mid,-Math.round(cam*.205),0);
 const hot=z===2;
 if(z){
  for(let j=0;j<9;j++){
   let x=90+j*285-cam*.205;
   if(x< -90||x>W+90||j%3===1)continue;
   let y=hot?384:244;
   const stream=hot?'#ff6523':'#a3ddf9';
   rect(x-35,y,70,415,grad(x-35,y,x+35,y,stream+'08',stream+'98',stream+'21'));
   for(let i=0;i<38;i++){
    let dy=(t*(hot?120:255)+i*83)%315,xx=x+sin(i*32)*31;
    rect(xx,y+dy,1+i%3,13+i%44,hot?'#ffc157b9':'#efffff68');
    if(i%6===0)disk(xx,554+sin(i+t*2)*8,51,14,stream+'19')
   }
   glow(x,y+268,123,stream+'48')
  }
 }
 if(Z===1){
  rect(0,561,W,160,grad(0,561,0,701,'#82b4bc','#245769','#0f2439'));
  for(let i=0;i<118;i++){
   const x=(i*271+3240-cam*.22+sin(t*2+i)*11)%1380-50,y=561+(i*43)%130;
   rect(x,y,12+10*cos(i+t),1.5,i%3?'#94e9ed69':'#d9fffbd1')
  }
 }
 C.drawImage(g.fore,-Math.round(cam*.368),0);
 C.globalCompositeOperation='screen';
 const fog=col('#75e0b7','#96daff','#ff722a');
 if(!Z){
  const x=810-cam*.045;
  for(let i=0;i<9;i++){
   const source=x-82+i*19,foot=source-370+cos(t*.3+i)*23;
   poly(grad(0,172,0,610,'#85ffe105','#9bffe813','#82ffe200'),source,158,source+17,154,foot+63,618,foot,618)
  }
 }
 for(let i=0;i<7;i++){
  let x=((i*311+t*12+cam*.08)%1960)-366;
  C.save();C.translate(x,431+cos(i*9+t*.54)*64);C.scale(1,.26);glow(0,0,327,fog+'21');C.restore()
 }
 for(let i=0;i<85;i++){
  const x=((i*523-cam*.56+t*13+sin(i+t)*13)%1320+1320)%1320-20,y=hot?656-((i*141+t*(i%37+42))%591):310+sin(i*523)*196+sin(i+t)*23;
  C.globalAlpha=.51+.38*sin(t*2+i);
  if(i%3===0)glow(x,y,9,fog+'af');rect(x,y,1.9,hot?4:2,hot?'#ffab4c':'#fffad0')
 }
 C.restore()
};
window.drawLedge=function(c,z,x,y,w,floating,t){
 if(x>W||x+w<0||w<=0)return;
 if(!scene||scene.z!==z)init(z);C=c;C.save();
 const h=floating?50:Math.max(51,H-y+1);
 C.beginPath();C.moveTo(x,y);C.lineTo(x+w,y);C.lineTo(x+w,y+h-12);C.lineTo(x+w-10,y+h);C.lineTo(x+11,y+h);C.lineTo(x,y+h-10);C.closePath();C.clip();
 rect(x,y,w,h,'#070e17');
 for(let i=Math.max(0,Math.floor(-x/960)*960);i<w&&x+i<W;i+=960){
  let a=Math.min(960,w-i),b=Math.min(h+3,430);C.drawImage(scene.stone,0,0,a,b,x+i,y-3,a,b)
 }
 rect(x,y,w,2,col('#a9df80','#abdad8','#ffb651'));
 C.restore();
 if(!z){
  for(let i=Math.max(0,Math.floor(-x/960)*960);i<w&&x+i<W;i+=960){
   let a=Math.min(960,w-i);C.drawImage(scene.grass,0,0,a,54,x+i,y-52,a,54)
   for(let j=12;j<a-7;j+=15){
    const u=x+i+j;if(u< -14||u>W+14)continue;
    const length=13+8*cos(j*.41),bend=3+4*sin(t*2.2+j*.034)+2*cos(t*4-j*.24);
    poly(j%2?'#61994e':'#488342',u,y+1,u+2,y-length*.65,u+bend,y-length,u+4,y-length*.5,u+3,y)
   }
  }
 }
};
})();

