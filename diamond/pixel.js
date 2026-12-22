'use strict';
function View(canvas,hud){
 const W=480,H=270,ink='#121327',night='#222346',dark='#453858',white='#fff7e3',sun='#ffcf54',mint='#60f8e4';
 const {clamp,bases}=Physics,round=Math.round,pi=Math.PI;
 // Positions use baseball design units. Draw the dynamic scene directly
 // into the selected framebuffer; the HUD has the same physical pixel grid.
 const ctx=canvas.getContext('2d',{alpha:false}),ui=hud.getContext('2d');
 const sheet=(w=W,h=H,k=4)=>{
  const layer=document.createElement('canvas');layer.width=w*k;layer.height=h*k;
  layer.getContext('2d').scale(k,k);return layer
 };
 let c=ctx,seed=31,resolution=8;
 function prepare(){
  resolution=[0,2,3,4,8][prefs.quality]||8;
  for(const layer of [canvas,hud]){
   if(layer.width!==W*resolution||layer.height!==H*resolution){
    layer.width=W*resolution;layer.height=H*resolution
   }
  }
  const k=canvas.width/1600;
  ui.setTransform(k,0,0,k,0,0);
  ctx.setTransform(resolution,0,0,resolution,0,0);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='low';
  ctx.lineJoin='round';c=ctx
 }
 // Refine diagonal contours only where the two neighbours agree. Preserve
 // the original palette, seams, one-pixel highlights and alpha at edges.
 const tiles=new Map(),work=document.createElement('canvas');
 work.width=256;work.height=224;
 const scan=work.getContext('2d',{willReadFrequently:true});
 function refine(a,w,h,z){
  // Compare close shades as well as identical pixels at diagonal edges.
  const near=(a,b)=>{
   if(a===b)return true;
   if((a>>>24)!==(b>>>24))return false;
   return Math.abs((a&255)-(b&255))+Math.abs((a>>8&255)-(b>>8&255))+Math.abs((a>>16&255)-(b>>16&255))<69
  };
  for(let k=0;k<w*h;k++){
   const e=a[k],l=a[k-1]||0,r=a[k+1]||0,u=a[k-w]||0,d=a[k+w]||0;
   if(!(e|l|r|u|d))continue;
   const off=(Math.floor(k/w)*w*4)+(k%w)*2;
   if(!near(l,r)&&!near(u,d)){
    z[off]=near(l,u)?l:e;z[off+1]=near(u,r)?r:e;
    z[off+2*w]=near(l,d)?l:e;z[off+2*w+1]=near(d,r)?r:e
   }else z[off]=z[off+1]=z[off+w*2]=z[off+w*2+1]=e
  }
 }
 const crests={
  bat:[[124,58],[126,60],[128,62],[130,63],[133,63],[133,58]],
  run:[[125,54],[126,52],[133,48],[136,52],[134,60],[130,57]]
 };
 function helmet(x,y,away){
  c.save();c.translate(x,y);
  // Inlaid team crest, rivets and a reflection on the visor.
  c.beginPath();c.moveTo(-20,2);c.bezierCurveTo(-20,-12,-9,-20,2,-17);c.strokeStyle='#ffffff91';c.lineWidth=.52;c.stroke();
  c.beginPath();c.moveTo(-8,1);c.quadraticCurveTo(4,-2,17,2);c.strokeStyle='#cceaffbe';c.lineWidth=.74;c.stroke();
  for(const u of [-15,-11]){oval(u,-5,.86,1.35,'#121830');oval(u,-5.5,.45,.59,'#b4d1e8')}
  c.translate(5,-6);crest(away);c.restore()
 }
 function crest(away){
  c.save();c.transform(.77,0,.06,.8,0,0);
  const club=liveGame?.order[+!!away]??+!!away;
  if(club>1){if(c.getTransform().a<0)c.scale(-1,1);c.textAlign='center';c.textBaseline='middle';c.font='900 13px Arial';c.fillStyle=white;c.fillText(Game.brands[club][1][0],0,0)}else if(club){
   poly(ink,-5,-6,0,-3,5,-6,4,2,0,6,-4,2);
   poly(white,-4,-4,0,-1.5,4,-4,2,2,0,4,-2,2)
  }else{
   poly(ink,0,-7,6,-7,2,-1,6,-1,-4,8,-2,2,-6,2);
   poly(sun,1,-6,4,-6,0,0,4,0,-2.5,5.5,-1,1,-4.5,1);
   line([1,-5],[-3,.35],0,white)
  }
  c.restore()
 }
 function sprite(src,x,y,w,h,dx,dy,dw,dh){
  if(!src)return;
  const frame=Math.floor(x/256),sx=x-frame*256;
  if(resolution<4||c.getTransform().a===0||Math.abs(c.getTransform().a)<1.8){
   c.drawImage(src,x,y,w,h,dx,dy,dw,dh);return
  }
  const m=resolution===8&&Math.abs(c.getTransform().a)>4.4?4:2;
  const key=src.atlas+'-'+frame+'-'+m;
  let tile=tiles.get(key);
  if(!tile){
   scan.clearRect(0,0,256,224);scan.drawImage(src,frame*256,0,256,224,0,0,256,224);
   const a=new Uint32Array(scan.getImageData(0,0,256,224).data.buffer);
   tile=document.createElement('canvas');tile.width=256*m;tile.height=224*m;
   const tc=tile.getContext('2d'),buf=tc.createImageData(tile.width,tile.height),z=new Uint32Array(buf.data.buffer);
   if(m===4){
    const mid=new Uint32Array(512*448);
    refine(a,256,224,mid);refine(mid,512,448,z)
   }else refine(a,256,224,z);
   tc.putImageData(buf,0,0);
   if(tiles.size>=38)tiles.delete(tiles.keys().next().value);
   tiles.set(key,tile)
  }
  c.drawImage(tile,sx*m,y*m,w*m,h*m,dx,dy,dw,dh)
 }
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const skin=['#712f36','#b84b36','#e67c47','#ffb567','#ffe4a3'],blue=['#132039','#28417a','#3058ae','#478cea','#95ddff'],red=['#501b35','#a32247','#dd3043','#ff5744','#ff9771'],ice=['#414772','#7186af','#b0cce1','#e3f2ef','#fffde7'],hide=['#4f2430','#873537','#b4572c','#ea8c3e','#ffcc66'];
 const mix=(a,b,t)=>a+(b-a)*t, smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,Math.max(.12,w),Math.max(.12,h))}
 function oval(x,y,rx,ry,col){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,Math.max(.09,rx),Math.max(.09,ry),0,0,2*pi);c.fill()
 }
 function line(a,b,r,col){
  c.strokeStyle=col;c.lineWidth=r*2+.68;c.lineCap='round';
  c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()
 }
 function poly(col,...p){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();c.fillStyle=col;c.fill()
 }
 function local(x,y,s,f,fn){c.save();c.translate(x,y);c.scale(s*f,s);fn();c.restore()}
 function tube(a,b,r,p){
  const x=b[0]-a[0],y=b[1]-a[1],d=Math.max(.1,Math.hypot(x,y)),u=-y/d,v=x/d;
  for(const [i,w,z] of [[-1,r+1.4,0],[0,r,0],[2,r*.82,-r*.14],[3,r*.54,-r*.33],[4,r*.14,-r*.69]]){
   const col=i<0?ink:p[i],A=[a[0]+u*z,a[1]+v*z],B=[b[0]+u*z,b[1]+v*z];
   poly(col,A[0]+u*w,A[1]+v*w,A[0]-u*w,A[1]-v*w,B[0]-u*w,B[1]-v*w,B[0]+u*w,B[1]+v*w);
   oval(...A,w,w,col);oval(...B,w,w,col)
  }
 }
 function ball(x,y,r,turn=0){
  r=Math.max(2,r);
  local(x,y,1,1,()=>{
   const shine=c.createRadialGradient(-r*.38,-r*.49,.1,0,0,r);
   shine.addColorStop(0,'#ffffff');shine.addColorStop(.58,'#fff9ec');shine.addColorStop(.92,'#c6d4ea');shine.addColorStop(1,'#7590bd');
   oval(0,0,r+.66,r+.66,ink);oval(0,0,r,r,shine);
   c.rotate(turn);
   for(let side of [-1,1]){
    c.beginPath();c.moveTo(side*r*.63,-r*.72);
    c.quadraticCurveTo(side*r*.01,0,side*r*.63,r*.72);
    c.strokeStyle='#b32a49';c.lineWidth=Math.max(.18,r*.045);c.stroke();
    for(let j=-3;j<=3;j++){
     const v=j*.19,u=side*(.32+.59*v*v);
     const a=[(u-.077)*r,(v-.05*side)*r],b=[(u+.077)*r,(v+.05*side)*r];
     c.lineWidth=Math.max(.2,r*.061);c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()
    }
   }
  })
 }
 // The pocket is drawn behind the ball. Laces and thumb close in front of it.
 function glove(x,y,s,dir,close,held){
  local(x,y,s,dir,()=>{
   oval(-1,2,17,17,ink);oval(-1,2,15,15,hide[1]);
   for(let j=0;j<4;j++){
    let a=[-10+j*6,5],b=[-14+j*6+close*7,-12-Math.sin(j*.83)*6+close*7];
    tube(a,b,3.7,hide);rect(b[0]-3,b[1]+2,7,2,ink);rect(b[0]-1,b[1]+1,2,3,hide[4])
   }
   oval(0,0,11,10,hide[0]);oval(1,0,8,7,'#381f30');
   if(held)ball(0,-1,7,.38);
   tube([2,13],[14-close*11,-7+close*5],4.5,hide);
   if(close>.12)tube([-12,6],[-13+close*13,-9],3.2,hide);
   for(let j=0;j<5;j++)rect(-10+j*4,11+Math.sin(j*.8)*2,2,3,hide[4]);
   rect(-10,14,18,5,ink);rect(-8,15,14,3,red[2]);rect(-5,16,7,1,sun)
  })
 }
 function fingers(x,y,s,dir,open,held){
  local(x,y,s,dir,()=>{
   tube([-23,9],[-6,3],7,skin);
   tube([-22,9],[-19,8],8,blue);
   oval(-5,1,12,11,ink);oval(-5,1,11,10,skin[2]);
   for(let i=0;i<2;i++)tube([-6,5+i*3],[6+open*6,3+i*4+open*(i+1)*2],2.1,skin);
   if(held)ball(3,-3,10,-.42);
   for(let i=0;i<2;i++){
    const mid=[-1+i*5,-11+i*2-open*(5-i*2)];
    tube([-11,-3+i*3],mid,2.4,skin);
    tube(mid,[5+i*4+open*6,-7+i*3-open*(10-i*3)],2,skin)
   }
   tube([-7,9],[5,6+open*6],2.6,skin);
   if(held){oval(4,0,6,4,white);rect(7,-2,1,4,red[2]);rect(2,-2,1,2,red[2])}
  })
 }
 function stadium(){
  const layer=sheet(W,90,4);c=layer.getContext('2d');seed=317;
  const colors=['#323677','#614887','#a3548c','#db6787','#fd8d6d','#ffb769','#ffdb83'];
  for(let j=0;j<colors.length;j++)rect(0,j*8,480,9,colors[j]);
  oval(302,37,17,17,'#fff7b2');for(let y=39;y<56;y+=4)rect(280,y,48,1,'#ffba63');
  for(let i=0;i<49;i++){
   let x=random()*480,y=random()*40;rect(x,y,random()*39,1,'#ffbd9199');rect(x+6,y-2,random()*14,2,'#cc758d88')
  }
  for(let i=0;i<63;i++){
   let x=i*8,h=9+random()*26;
   rect(x,61-h,7+random()*7,h,'#494473');rect(x+2,59-h,4,4,'#494473');
   for(let j=1;j<h/4;j++)if(random()>.38)rect(x+1,60-h+j*4,4,1,'#ffb465')
  }
  for(let x of [48,146,333,435]){
   rect(x-2,26,4,46,ink);rect(x-14,17,29,13,ink);
   for(let i=0;i<7;i++)for(let j=0;j<3;j++){rect(x-13+i*4,18+j*4,3,3,'#ffdf7a');rect(x-13+i*4,18+j*4,2,2,'#fff')}
  }
  for(let x=0;x<480;x++){
   let h=round(51-Math.pow((x-240)/53,2));rect(x,h,1,82-h,night);rect(x,h,1,1,sun);rect(x,h+12,1,2,'#3288b6');
   }
  for(let x=0;x<480;x+=3){let h=round(51-Math.pow((x-240)/53,2));
   for(let j=h+3+round(random()*2);j<78;j+=4){
    if(j-h>10&&j-h<16)continue;
    let col=[ice[2],red[3],mint,blue[2],sun,dark,skin[3]][Math.floor(random()*7)];
    rect(x,j,2,2,col);rect(x+.5,j-1,1,1,skin[3]);rect(x+.3,j-1.4,1.5,.45,ink);rect(x+.6,j,.38,1.8,white)
   }
  }
  rect(0,77,480,12,'#163a57');rect(0,76,480,1,sun);
  for(let x=0;x<480;x+=12)rect(x,78,1,10,'#132e4b');
  for(let x=15;x<480;x+=78){rect(x,80,53,6,'#25587c');for(let i=0;i<9;i++)poly(i%2?mint:blue[3],x+5*i+3,85,x+5*i+6,81,x+5*i+8,81,x+5*i+5,85)}
  for(let x of [100,380])rect(x,34,2,55,sun);
  c=ctx;return layer
 }
 const skyline=stadium();
 function dirt(x,y,w,h,n){
  oval(x,y,w,h,'#884339');oval(x,y,w-1,h-1,'#c76a3c');oval(x,y-1,w*.94,h*.87,'#dc8547');
  for(let i=0;i<n;i++){
   const t=random()*pi*2,r=Math.sqrt(random());
   const dx=x+Math.cos(t)*w*r,dy=y+Math.sin(t)*h*r;
   rect(dx,dy,random()*1.7,.42,i%2?'#ffce86':'#9d482a');
   if(i%3===0)rect(dx,dy+.42,.65,.27,'#883e29')
  }
 }
 function grass(){
  for(let i=-14;i<=14;i++){
   const x=240+i*22,w=22;
   poly(i%2?'#137557':'#1b885b',x,0,x+w,0,240+(i+1)*91,270,240+i*91,270);
  }
  for(let i=0;i<28000;i++){
   let x=random()*480,y=random()*270;
   rect(x,y,random()*y*.006+.2,.28,i%2?'#83d96665':'#08393965')
  }
 }
 function battleground(){
  const layer=sheet(W,H,8);c=layer.getContext('2d');seed=56;grass();
  c.drawImage(skyline,0,0,1920,356,0,-22,480,61);
  dirt(240,58,209,16,660);
  oval(240,85,167,27,'#156949');oval(240,86,157,26,'#1b8458');
  for(let i=-5;i<5;i++)poly(i%2?'#137557':'#1b885b',240+i*19,61,240+(i+1)*19,61,240+(i+1)*55,154,240+i*55,154);
  for(let i=0;i<2800;i++)rect(random()*480,62+random()*86,random()*2,1,i%2?'#89c96230':'#04375245');
  dirt(240,108,46,10,184);rect(230,105,20,3,'#984337');rect(230,104,20,2,white);
  for(let side of [-1,1]){
   poly('#bf6441',240,213,240+side*259,78,240+side*259,100,240,235);
   poly('#d18953',240,213,240+side*259,82,240+side*259,94,240,233);
   line([240,224],[240+side*252,86],1,white);
   poly(ice[1],240+side*202,111,240+side*214,106,240+side*223,110,240+side*211,116);
   poly(white,240+side*202,109,240+side*214,104,240+side*223,108,240+side*211,114)
  }
  dirt(240,244,213,88,3700);
  for(let side of [-1,1]){
   const x=240+side*36;
   for(let i=0;i<260;i++){
    let q=random()*6.28,r=random();rect(240+side*87+Math.cos(q)*55*r,220+Math.sin(q)*25*r,random()*8,1,i%2?'#923b345e':'#862e2944')
   }
   for(let i=0;i<2;i++)line([x+side*65*i,182],[x+side*(11+99*i),259],1,white);
   line([x,182],[x+side*65,182],1,white);line([x+side*11,259],[x+side*110,259],1,white);
   for(let i=0;i<56;i++)rect(x+side*random()*65,181+random()*3,1,1,'#cc875c')
  }
  poly('#873e37',220,213,260,213,260,223,240,232,220,223);
  poly(white,220,210,260,210,260,220,240,229,220,220);
  const glow=c.createLinearGradient(0,0,0,H);
  glow.addColorStop(0,'#f98e5822');glow.addColorStop(.28,'#ffc5510c');glow.addColorStop(1,'#280f330c');
  rect(0,0,W,H,glow);
  c=ctx;return layer
 }
 const plate=battleground();
 const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
 function number(n,x,y,col){
  const a=String(n);for(let i=0;i<a.length;i++)for(let j=0;j<5;j++)for(let k=0;k<3;k++)if(digits[a[i]][j]&(4>>k))rect(x+8*i+k*2,y+j*2,2,2,col)
 }
 // The atlas contains individual, separately drawn poses. Only the ball is
 // simulated between frames. Anchors are given in native sprite pixels.
 const strips={};
 let liveGame,rig,release3;
 try{rig=DiamondMotion(window.THREE)}catch(e){console.warn('3D 선수 렌더링 불가',e)}
 const originals={};let colorKey='';
 function outfit(order){
  if(order.join()===colorKey)return;
  colorKey=order.join();tiles.clear();playerCels.clear();fieldCels.clear();
  for(const [name,image] of Object.entries(originals)){
   const hitter=['bat','contact','miss','run','slide'].includes(name);
   strips[name]=[0,1].map(j=>{
    const target=document.createElement('canvas');target.width=image.width;target.height=image.height;
    const ac=target.getContext('2d',{willReadFrequently:true});ac.drawImage(image,0,0);
    const pixels=ac.getImageData(0,0,image.width,image.height),buf=pixels.data;
    // Match lettering to the active lineup. The source sheets contain
    // fixed sample numbers. Repair the cloth using the same jersey's dye.
    const erase=(frame,x,y,w,h)=>{
     const ox=256*frame;
     for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++){
      const a=(v*image.width+ox+u)*4;
      if(buf[a+3]<80||buf[a+1]<95||buf[a+2]<119||buf[a+2]<buf[a]*.90)continue;
      let sample=-1;
      for(let delta=1;delta<=14&&sample<0;delta++)for(const dir of [1,-1]){
       const b=a+delta*dir*image.width*4;
       if(buf[b+3]>212&&buf[b+2]>61&&buf[b+1]<94&&buf[b+2]>buf[b]*1.76){sample=b;break}
      }
      if(sample<0)continue;
      for(let q=0;q<3;q++)buf[a+q]=buf[sample+q]
     }
    };
    if(name==='contact'){
     erase(7,94,95,18,14);erase(8,103,95,24,14);
     erase(4,118,109,9,6);erase(5,115,110,10,7);erase(6,117,108,8,8)
    }
    if(name==='miss'){
     erase(5,111,96,10,13);erase(6,114,99,10,14);erase(7,112,98,11,15);erase(8,111,96,10,14)
    }
    if(name==='throw')for(const n of [9,10]){
     for(let y=78;y<109;y++)for(let x=84;x<129;x++){
      const a=(y*image.width+256*n+x)*4;
      if(buf[a+3]<230||buf[a+1]<108||buf[a+2]<116||buf[a]<154)continue;
      for(const d of [-9,9,-6,6]){
       const b=a+d*image.width*4;
       if(buf[b+3]>232&&buf[b]>88&&buf[b]>buf[b+1]*1.95){
        for(let q=0;q<3;q++)buf[a+q]=buf[b+q];break
       }
      }
     }
    }
    for(let i=0;i<buf.length;i+=4){
     if(!buf[i+3])continue;
     const hit=hitter||name==='delivery'&&i>=buf.length/2,team=order[hit?j:1-j];
     if(team===(hit?0:1))continue;
     const r=buf[i],g=buf[i+1],b=buf[i+2];
     if(hit?b>r*1.36&&b>g*1.11&&b>43:r>g*1.45&&r>b*1.24&&(b>g*.8||g<78&&b>g*.46&&r>g*2.45)&&r>48){
      const rgb=Game.brands[team][4],light=(hit?b:r)/228,shine=Math.max(0,(hit?r:g)-80)*.7;
      buf[i]=rgb[0]*light+shine;buf[i+1]=rgb[1]*light+shine;buf[i+2]=rgb[2]*light+shine
     }
    }
    // Remove the stock chest digits without touching the handle and glove.
    if(name==='bat')for(const n of [3,4]){
     const x0=n*256+(n===3?114:117);
     for(let y=102;y<=112;y++)for(let x=x0;x<x0+14;x++){
      const a=(y*image.width+x)*4;
      if(buf[a+1]>125&&buf[a+2]>148){
       const k=((y+11)*image.width+x)*4;
       for(let q=0;q<3;q++)buf[a+q]=buf[k+q]*1.18
      }
     }
    }
    ac.putImageData(pixels,0,0);target.atlas=name+'-'+j;return target
   })
  }
 }
 const roster=['pitch','knee','bat','contact','miss','run','scoop','catch','sprint','dive','bag','throw','defense','delivery','slide'];
 const loading=Promise.all(roster.map(async name=>{
  const image=new Image();image.src=name==='slide'?'slide.webp?v=240':name+(['defense','delivery'].includes(name)?'.webp?v=220':'.png?v=160');
  await image.decode();originals[name]=image
 })).then(()=>{outfit([0,1]);if(liveGame)draw(liveGame,0);else draw.title()});
 // Native cel landmarks: eye, scale, facing. The profile, eye whites,
 // mouth, chin contour, ear guard and collar all come from the motion cel.
 const eyes={
  bat:[[130,66],[132,68],[134,70],[136,71],[139,71],[139,66]],
  contact:[,,,,,[127,74],[126,77],[132,72,.67,'back']],
  miss:[,,,,,[124,66,1.06,'front'],[127,70,1.06,'front'],[127,70,1.06,'front'],[126,67,1.06,'front']],
  delivery:[[120,72,1,'front'],[114,64,1,'front'],[117,59,.95,'front'],[112,54,.95,'front'],[121,64,1,'front'],[121,66,.9,'front'],[135,74,.9,'front'],[148,82,.85,'front'],,
    [110,73,.77],[109,82,.77],[113,96,.77],[116,71,.8],[120,56,.82],[117,68,.82]]
 };
 const playerCels=new Map();
 function playerCel(name,frame,src,p){
  const key=src.atlas+'-'+frame+'-'+p.face;
  const existing=playerCels.get(key);if(existing)return existing;
  const size=name==='delivery'?224:256,ox=size===224?frame%4*224:frame*256,oy=size===224?(frame>>2)*224:0;
  const cel=document.createElement('canvas');cel.width=256;cel.height=224;cel.atlas=key;
  const tc=cel.getContext('2d',{willReadFrequently:true});
  tc.drawImage(src,ox,oy,size,224,0,0,size,224);
  const eye=eyes[name]?.[frame],id=p.art;
  if(eye){
   const [ex,ey,s=1,angle='side']=eye,front=angle==='front';
   const dark=[5,22,37].includes(id),shade=dark?.58:[1.02,.95,.87,1,.93,.97,1.015][(id+3*p.club)%7];
   const beard=[2,5,13,17,22,33,37,41].includes(id);
   const stubble=beard||[6,9,10,16,20,23,25,27,29,31,35,39].includes(id);
   const paint=id===18||id===11&&p.face>=42;
   const glasses=[4,8,19,28,38].includes(id);
   const pixels=tc.getImageData(0,0,256,224),a=pixels.data;
   // Apply a palette ramp to exposed skin only. Keep the eye whites and the original line work.
   const lo=front?-13:-11,hi=front?12:10;
   for(let y=ey-8;y<=ey+Math.ceil(25*s);y++){
    for(let x=ex+lo;x<=ex+hi;x++){
     const k=(y*256+x)*4,r=a[k],g=a[k+1],b=a[k+2];
     if(!a[k+3]||r<70||r<g*1.09||r<b*1.19||g<b*.94)continue;
     const u=(x-ex)/s,v=(y-ey)/s;
     if(!front&&u< -5&&v<8||!front&&u< -7&&v<12||front&&Math.abs(u)>11)continue;
     const cheek=front?Math.abs(u):2-u;
     const jaw=front?v+Math.abs(u)*.83:v-u*.58;
     const lower=front?15.7-Math.abs(u-1)*.46:Math.min(15,15+.46*(u-1));
     const stripe=paint&&v>=4&&v<=5.6&&(front?Math.abs(u)>2&&Math.abs(u)<9:u>=-4&&u<=2);
     const whisker=stubble&&v>6&&v<lower+1.8&&(
       jaw>(beard?10.1:12.6)&&cheek>-1.5||
       v>=7.2&&v<=8.7&&(front?Math.abs(u-1)<5:u>=0&&u<5));
     const sideburn=beard&&v>2&&v<10&&cheek>6&&cheek<10;
     const rim=glasses&&v>=-2&&v<=2.5&&(v<-1||v>=2||Math.abs(u-(front?0:-.5))>=4.3)&&(front?Math.abs(u)<=9&&Math.abs(u)>=1:u>=-5&&u<=4);
     const fade=stripe||rim?.19:whisker||sideburn?(id===27?.76:beard?.27+(x+y)%3*.06:.59+(x+y)%2*.1):1;
     const f=shade*fade;
     a[k]=r*f;a[k+1]=g*f*(dark?.85:1);a[k+2]=b*f*(dark?.78:1)+(fade<.65?13:0)
    }
   }
   // Follow exposed throwing and batting forearms on the same palette.
   if(name==='delivery'&&shade<.99){
    const top=front&&frame===5?42:ey+Math.ceil(25*s)+1;
    for(let y=top;y<154;y++)for(let x=30;x<195;x++){
     if(front&&frame===5&&y<=ey+Math.ceil(25*s)&&x>105)continue;
     const k=(y*256+x)*4,r=a[k],g=a[k+1],b=a[k+2];
     if(!a[k+3]||r<121||g<85||r<g*1.07||r>g*1.79||g<b*1.14||b<46)continue;
     if(!front&&((frame===10||frame===11)&&x>137||frame===9&&x>128||frame===14&&x<55))continue;
     a[k]*=shade;a[k+1]*=shade*(dark?.85:1);a[k+2]*=shade*(dark?.78:1)
    }
   }
   // Change the exposed edge only where a row ends in the player's
   // nose or jaw. A collar, shoulder, bat or visor blocks the change.
   if(angle==='side'&&s===1){
    const chin=[1,17,20,24,29].includes(id)?2:beard?1:[-1,0,1][p.face%3];
    const nose=[0,0,-1,0,-1][(p.no+p.club)%5];
    for(let dy=2;dy<=14;dy++){
     const offset=Math.round(nose*Math.max(0,1-Math.abs(dy-5)/3)+chin*smooth((dy-7)/5));
     if(!offset)continue;
     const row=(ey+dy)*1024;
     let end=ex+12;
     while(end>ex+1&&a[row+end*4+3]<40)end--;
     if(end<=ex+1||end>ex+10)continue;
     const first=row+Math.max(ex-1,end-4)*4,last=row+(end+1)*4;
     const sample=last-12;
     if(a[sample]<a[sample+2]||a[sample+3]<190)continue;
     a.copyWithin(first+offset*4,first,last);
     if(offset<0)a.fill(0,last+offset*4,last);
    }
   }
   tc.putImageData(pixels,0,0)
  }
  if(playerCels.size>=44)playerCels.delete(playerCels.keys().next().value);
  playerCels.set(key,cel);return cel
 }
 function jerseyDigits(n,x,y,size,dir,rotation=0){
  c.save();c.translate(x,y);c.rotate(rotation);c.scale(dir,1);
  c.font='900 '+size+'px Arial';c.textBaseline='middle';c.textAlign='center';
  c.fillStyle='#101830';c.fillText(n,1,1);c.fillStyle='#fff5e1';c.fillText(n,0,0);c.restore()
 }
 function pose(name,i,x,y,scale,face,swap,ax=112,ay=190,width=224,sy=scale){
  if(!strips[name])return;
  c.save();c.imageSmoothingEnabled=true;
  if(liveGame&&(name==='bat'||name==='contact')){scale*=liveGame.batter.build;if(name==='bat')sy*=liveGame.batter.tall}
  c.translate(x,y);c.scale(scale*face,sy);
  if(name==='pitch'&&i===8){
   c.beginPath();c.rect(-ax,37-ay,224,187);c.rect(69-ax,-ay,155,37);c.clip()
  }
  if(name==='bat'&&i===6){c.beginPath();c.rect(40-ax,-ay,width-40,224);c.clip()}
  if(name==='contact'&&i===7){
   c.beginPath();c.rect(-ax,-ay,224,85);c.rect(86-ax,85-ay,57,16);
   c.rect(-ax,101-ay,224,123);c.clip()
  }
  const base=strips[name][swap?1:0],custom=liveGame&&eyes[name]?.[i];
  sprite(custom?playerCel(name,i,base,liveGame.batter):base,custom?0:256*i,0,width,224,-ax,-ay,width,224);
  if(liveGame&&name==='contact'&&i>=7)jerseyDigits(liveGame.batter.no,(i===7?106:115)-ax,103-ay,13,face,.06);
  if(liveGame&&name==='bat'&&i>=6)jerseyDigits(liveGame.batter.no,(i===6?121:126)-ax,102-ay,14,face,-.06);
  if(liveGame&&name==='throw'&&i>=9&&liveGame.pick)jerseyDigits(liveGame.pick.player.no,109-ax,94-ay,10,face,.28);
  if(name==='contact'&&(i===5||i===6)){
   const [ex,ey]=eyes.contact[i];c.save();c.translate(ex-ax-1,ey-ay-14);crest(swap);c.restore()
  }
  if(crests[name]?.[i]&&scale>.42){
   const [cx,cy]=crests[name][i];helmet(cx-ax,cy-ay,swap)
  }
  c.restore()
 }
 // Project the current pose from the cleats onto the infield.
 const casts=new WeakMap();
 function cast(src,u,v,w,h,x,y,ax,ay,sx,sy,dir=1,opacity=.235){
  if(!src)return;
  let map=casts.get(src);
  if(!map){map=new Map();casts.set(src,map)}
  const key=u+':'+v;let layer=map.get(key);
  if(!layer){
   layer=document.createElement('canvas');layer.width=w;layer.height=h;
   const b=layer.getContext('2d');
   b.drawImage(src,u,v,w,h,0,0,w,h);b.globalCompositeOperation='source-in';
   b.fillStyle='#0c1833';b.fillRect(0,0,w,h);map.set(key,layer)
  }
  c.save();c.translate(x,y+1);
  c.transform(sx*dir,0,-.34*sy,.22*sy,0,0);
  c.globalAlpha*=opacity;c.drawImage(layer,-ax,-ay);c.restore()
 }
 const pulse=(t,start,up,hold,down)=>smooth((t-start)/up)*(1-smooth((t-start-up-hold)/down));
 const grips=new WeakMap();
 // Keep the knob and both hands in the pose. The barrel turns about
 // the upper glove and the free shoulder follows the batter's step.
 function gripParts(cel,i){
  let data=grips.get(cel);if(data)return data;
  const [x,y,slope]=[[116,79,.49],[112,79,.60],[111,80,.70],[108,80,.91]][i];
  const split=()=>{const a=document.createElement('canvas');a.width=256;a.height=224;return a};
  const body=split(),bat=split(),b=body.getContext('2d'),k=bat.getContext('2d');
  body.atlas=cel.atlas+'H';bat.atlas=cel.atlas+'B';
  b.drawImage(cel,0,0);const img=b.getImageData(0,0,256,224),pixels=img.data;
  const out=k.createImageData(256,224);
  for(let u=25;u<=x+1;u++){
   const center=y+(u-x)*slope,thick=5+(x-u)*.069;
   for(let v=Math.max(0,Math.floor(center-thick));v<=center+thick;v++){
    const a=(v*256+u)*4;
    if(!pixels[a+3])continue;
    if(u>92&&pixels[a+2]>pixels[a]*1.24&&pixels[a+2]>50)continue;
    for(let j=0;j<4;j++)out.data[a+j]=pixels[a+j];
    if(u<x-2){
     if(u<94||u<99&&v<79)pixels[a+3]=0;
     else{pixels[a]=21;pixels[a+1]=24;pixels[a+2]=48}
    }
   }
  }
  for(let u=25;u<=91;u++)for(let v=22;v<90;v++){
   const a=(v*256+u)*4;
   if(!pixels[a+3])continue;
   for(let j=0;j<4;j++)out.data[a+j]=pixels[a+j];pixels[a+3]=0
  }
  b.putImageData(img,0,0);k.putImageData(out,0,0);
  data={body,bat,x,y};grips.set(cel,data);return data
 }
 function moundSet(cel,x,y,xs,ys,dir,side,ax,lift,nod){
  local(x,y,1,dir,()=>{
   c.scale(xs,ys);c.translate(-ax,-204);
   // Fixed lower half, chin dipping towards the catcher, elbows
   // flexing about the upper arms as the hands come to the set.
   sprite(cel,0,122,224,102,0,122,224,102);sprite(cel,95,120,37,2,95,120,37,2);
   sprite(cel,0,75,224,27,0,75,224,27);
   const torso=playerCel('delivery',0,strips.delivery[side?1:0],liveGame.pitcher);
   sprite(torso,99,93,32,26,95,96,38,24);
   c.save();c.translate(114,76);c.rotate(nod*.055);c.translate(-114,-76+nod*3.5);
   sprite(cel,93,41,43,38,93,41,43,38);
   c.save();c.translate(114,54);c.scale(.70,.70);crest(side);c.restore();c.restore();
   c.save();c.translate(0,-lift*7);c.beginPath();
   c.moveTo(76,101);c.lineTo(97,101);c.lineTo(103,88);c.lineTo(124,88);
   c.lineTo(130,101);c.lineTo(152,101);c.lineTo(152,120);
   c.lineTo(134,120);c.lineTo(127,114);c.lineTo(99,114);c.lineTo(91,120);c.lineTo(76,120);
   c.closePath();c.clip();sprite(cel,76,87,76,34,76,87,76,34);c.restore()
  })
 }
 function shadow(x,y,w){
  oval(x,y+1,w,Math.max(1,w*.14),'#2815314a');
  oval(x,y+1,w*.68,Math.max(1,w*.09),'#190e2f5c')
 }
 function dust(x,y,u,dir){
  if(u<0||u>1||!prefs.particles)return;
  for(let i=0;i<16*prefs.particles/100;i++){
   let dx=(8+i*7%39)*u,dy=(4+i*13%21)*4*u*(1-u);
   rect(x+dir*dx,y-dy,5*(1-u)+1,2,i%2?'#ffe59e':'#b15537')
  }
 }
 function comic(x,y,t,r,kind=0){
  if(t<0||t>=1)return;
  const a=kind?mint:sun;
  for(let i=0;i<16*prefs.particles/100;i++){
   let phi=i*pi/8,z=r*(.2+.65*t),d=z+(1-t)*r*(i%2?.46:.87);
   const pt=(v,h=0)=>[x+v*Math.cos(phi+h),y+v*Math.sin(phi+h)];
   poly(i%3?a:white,...pt(z,-.085),...pt(d),...pt(z,.085))
  }
 }
 function stars(x,y,t){
  if(t<0||t>1||!prefs.particles)return;
  for(let k=0;k<3;k++){
   const a=t*pi*2+k*2*pi/3,u=x+Math.cos(a)*30,v=y+7*Math.sin(a);
   let pts=[];for(let j=0;j<10;j++){let q=a+j*pi/5,r=(j%2?3:7)*(1-t*.45);pts.push(u+Math.cos(q)*r,v+Math.sin(q)*r)}
   poly(k?sun:white,...pts)
  }
 }
 // The seats are fixed. Each supporter has a separate clap, scarf, flag
 // or thunderstick cycle. A travelling cheer builds on contact.
 function spectators(){
  const atlas=sheet(24*24,12*30,4),old=c;
  c=atlas.getContext('2d');
  const shirts=['#5482d1','#faf5e2','#f06e62','#edc35a','#28c1bd','#263563','#e4eff6','#da3851','#5d76b2','#dbe7ff','#4964a4','#ee8463'];
  for(let i=0;i<24;i++)for(let j=0;j<12;j++){
   const tone=['#ffc494','#e79b69','#eeb08c','#bc7355','#ffd4a6'][i%5];
   const hair=['#251e32','#5f3830','#171528','#402e36'][i%4];
   const col=shirts[i%12],cap=i%3===1?'#ac2540':i%3===0?'#223a75':'#f6aa41';
   const phase=j*pi/6,beat=Math.cos(phase),up=.5+.5*beat;
   c.save();c.translate(12+i*24,28+j*30);
   c.beginPath();c.rect(-12,-28,24,28);c.clip();
   const sway=Math.sin(phase)*.8,top=-12-(i%4===2?up*3:up*1.3);
   oval(0,-2,7,3,'#09112592');
   poly(ink,-6,0,-6.7,-6,-4,top+3,4,top+3,6.7,-6,6,0);
   poly(col,-5.3,0,-5.5,-6,-3.7,top+4,3.8,top+4,5.4,-6,5.3,0);
   poly('#08142e5e',-5.4,0,-5.5,-6,-3.7,top+4,-2,top+7,-2.7,-1,5.3,-2,5.3,0);
   line([-2,top+4],[0,top+6],.28,cap);line([0,top+6],[2,top+4],.28,cap);
   if(i%2)rect(.8,-4,1.5,2,cap);
   c.save();c.translate(sway,top);
   oval(0,-.15,4.35,5,ink);
   if(i%4===0)oval(0,1,4.7,5.4,hair);
   oval(0,.2,3.8,4.25,tone);oval(-3.7,.7,.78,1.13,tone);oval(3.7,.7,.78,1.13,tone);
   poly('#a84d3f74',-3.8,-1,-2.1,3,.9,4.3,-1.7,4,-3.4,2);
   oval(0,-2.2,4.2,2.8,hair);
   if(i%4!==0){
    oval(0,-3,4.4,2.8,cap);rect(-4.5,-3.4,8.9,2.5,cap);rect(-4,-1.5,9,.92,ink);
    rect(-.7,-4.5,1.4,1.9,white);rect(-3,-4.6,1.2,.4,'#ffffff94')
   }
   for(const d of [-1,1]){rect(d*1.59-.35,.08,.77,1.1,ink);rect(d*2-.52,1.5,1,.42,'#dc6a50')}
   oval(.22,2.47,1,.25+up*.8,'#692b2c');
   c.restore();
   for(const d of [-1,1]){
    const shoulder=[4.2*d,top+5],elbow=[6.6*d,top+(i%4===0?7:5-3*up)];
    const fist=i%4===0?[d*(3.4-3*up),top+3.5]:i%4===1?[d*7+sway,top-7-up*2]:[d*(7.4+1.6*beat)+sway,top-2-4*up];
    line(shoulder,elbow,1.56,ink);line(shoulder,elbow,1.03,col);
    line(elbow,fist,1.18,ink);line(elbow,fist,.69,tone);
    if(i%4===2){
     const end=[fist[0]-d*(1+beat*2.4),fist[1]-6.4];
     line(fist,end,.98,ink);line(fist,end,.59,d>0?sun:mint)
    }
    oval(...fist,1.34,1.5,tone)
   }
   if(i%4===1){
    const x=-7.6+sway,y=top-8.5-up*2;
    rect(x-.4,y-.4,16,4,ink);rect(x,y,15.2,3.2,cap);
    for(let k=0;k<5;k++)rect(x+.8+k*3,y+.4,1.3,2.45,k===2?sun:white)
   }
   c.restore()
  }
  c=old;return atlas
 }
 const crowdAtlas=spectators();
 function fan(i,x,y,unit,t,energy){
  const k=Math.abs(i)%24,angle=t*(3.8+(i%9)*.23+energy*3.2)+i*2.39;
  const j=(Math.floor(angle*1.91)%12+12)%12;
  const wave=Math.max(0,Math.sin(2.9*t-x*.044))*energy;
  const m=unit*(.92+(i%7)*.022);
  c.drawImage(crowdAtlas,k*96,j*120,96,120,x-12*m,y-(28+wave*5)*m,24*m,30*m)
 }
 function flag(x,y,col,t,s){
  local(x,y,s,1,()=>{
   line([0,0],[0,-18],.27,'#d7deed');
   for(let j=0;j<13;j++){
    const u=Math.sin(t*7-j*.53+x)*(.25+j*.12);
    rect(j,-18+u,1.1,7,j%5===4?'#243757':col);
    rect(j,-16.7+u,1.1,1.25,white)
   }
  })
 }
 function crowdTime(g){return g?g.time:0}
 function energy(g){
  if(!g)return .24;
  if(g.state==='impact'||g.label==='홈런'&&g.state==='result')return 1;
  if(g.field)return (g.turns||g.hit?.v>140||g.tagPlay) ? .94 : .61;
  return (g.loaded[2]?.59:.2)+(g.state==='pitch'?.22:0)
 }
 // Separate light and dark decks, entry tunnels, seat banks and aisles.
 function tiers(g,top,base,zoom,scroll=0){
  const t=crowdTime(g),e=energy(g);
  c.save();c.beginPath();c.rect(0,top,W,base-top);c.clip();
  const height=base-top,band=height*.48;
  rect(0,top,W,height,'#0e1733');
  for(let j=0;j<2;j++){
   const y=top+band*j,dy=band/3.75,step=dy*1.29;
   const span=step*12;
   for(let r=0;r<3;r++){
    const h=y+(r+1.12)*dy;
    rect(0,h-dy,W,dy,'#172b4a');rect(0,h-1,W,1,'#3b5374');
    for(let i=-2;i<Math.ceil(480/step)+6;i++){
     const k=i+180+j*130+r*71,x=i*step+step*.43*(r%2)-(scroll%span);
     if(x< -6||x>486)continue;
     const n=(i+240)%12;
     if(!n||r>0&&n>=5&&n<=6&&((i-n)/12+j)%3===0){
      const tunnel=!!n;
      rect(x-step*.5,h-dy,step+.1,dy,tunnel?'#080e22':'#4a5570');
      if(!tunnel){rect(x-step*.5,h-1.7,step,.5,'#abb5bc');rect(x+step*.35,h-dy,.45,dy,'#ffd97c')}
      else if(r===1)rect(x-step*.5,h-dy,step,1,'#72e1d5');
      continue
     }
     if(k%29!==0)fan(k*7+j,x,h+.42,step/14.6,t,e)
    }
    if(!j)rect(0,h-dy,W,dy,'#10153438')
   }
   const rail=y+band-dy*.65;
   rect(0,rail,W,dy*.78,'#08152a');rect(0,rail,W,.47,'#adb7c4');
   for(let x=-scroll%span;x<W;x+=span){
    rect(x+2,rail+.9,span-6,dy*.43,j?'#1e5674':'#293b68');
    for(let k=0;k<9;k++)rect(x+4+k*(span-9)/9,rail+1,1.4,dy*.28,k%3?ice[2]:sun)
   }
  }
  rect(0,top,W,height,"#0c193e47");
  for(let i=0;i<7;i++){
   const x=(i*83+23+581-scroll)%581;
   flag(x,base-3,i%2?red[2]:blue[2],t,zoom*.8);
   if(prefs.flash&&Math.sin(11*t+i*39)>.993){
    const y=base-10-i%3*6;
    c.save();c.globalAlpha=.006*prefs.flash;
    line([x-2,y],[x+2,y],.04,white);line([x,y-2],[x,y+2],.03,white);c.restore()
   }
  }
  c.restore()
 }
 function bleachers(g,close=false){
  const t=crowdTime(g),bottom=close?78:38,top=close?34:1;
  tiers(g,top,bottom,close?1.03:.86);
  const y=bottom-6;
  rect(0,y,480,8,'#0f304d');rect(0,y,480,.86,'#ffcf50');
  for(let j=0;j<6;j++){
   const x=j*80;rect(x+2,y+1.5,76,5.2,j%2?'#194b6c':'#0e274f');
   c.fillStyle=j%2?'#a3f7f0':'#ffd889';c.textAlign='center';c.textBaseline='middle';c.font='900 4.1px Arial';
   c.fillText(Game.brands[g?.order?.[j%2]??(j%2)][1],x+40,y+4.35);
   for(let i=0;i<3;i++)for(const d of [-1,1]){const u=x+40+d*(25+i*4);poly((Math.floor(t*5)+i)%3?blue[3]:mint,u,y+2,u+d*2,y+4,u,y+6,u-d*2,y+6,u,y+4,u-d*2,y+2)}
  }
  for(const x of [98,382]){rect(x-.5,top,1,bottom-top,sun);rect(x-.15,top,.31,bottom-top,white)}
 }
 // A stance starts at the cleats. Hip height, hand targets and head direction
 // follow the individual assignment. Screen +Y faces home in both cameras.
 const positions=[
  // width, knee bend, glove height, glove side, pitch-load onset
  [33,12,104,8,.65],[47,32,97,20,.34],
  [36,20,126,24,.40],[34,16,132,4,.45],[39,23,143,0,.56],
  [44,29,158,0,.30],[30,11,113,19,.54],[33,14,122,6,.48],[35,9,117,28,.63]
 ];
 // Every frame is drawn around a cleat baseline. Pick the next cel from
 // the actual pitch phase, closing distance or time to release.
 // Tint the native skin ramp on the defensive uniform sheet. A small
 // cached cel keeps transparent margins and head silhouettes identical.
 const fieldCels=new Map();
 function fielderCel(source,i,p){
  const key=source.atlas+'-'+i+'-'+p.face;
  const hit=fieldCels.get(key);if(hit)return hit;
  const cel=document.createElement('canvas');cel.width=cel.height=144;
  const tc=cel.getContext('2d',{willReadFrequently:true});
  tc.drawImage(source,i%8*144,(i>>3)*144,144,144,0,0,144,144);
  const pixels=tc.getImageData(0,0,144,144),a=pixels.data;
  const deep=[5,22,37].includes(p.art),shade=deep?.58:[1.02,.95,.87,1,.93,.97,1.015][(p.art+3*p.club)%7];
  for(let t=0;t<a.length;t+=4){
   const r=a[t],g=a[t+1],b=a[t+2];
   if(r>126&&g>85&&r>g*1.08&&r<g*1.84&&g>b*1.17&&r>b*1.28&&b>42){
    a[t]*=shade;a[t+1]*=shade*(deep?.85:1);a[t+2]*=shade*(deep?.78:1)
   }
  }
  tc.putImageData(pixels,0,0);
  if(fieldCels.size>=110)fieldCels.delete(fieldCels.keys().next().value);
  fieldCels.set(key,cel);return cel
 }
 function guard(a,x,y,s,front,look,prepare,check,step,track=0,run=0,reach=0,throwFrame=0){
  if(!strips.defense)return;
  const g=liveGame,p=a.player,i=a.i,out=i>=6;
  let k=0;
  if(throwFrame){
   const phase=[0,0,0,1,1,2,2,3,3][throwFrame];
   k=(front?24:28)+phase
  }else if(g.field&&g.pivot?.relay&&g.pivot.fielder===a&&g.fieldTime-g.pivot.at<.063){
   k=Math.cos(g.pivot.angle)<0?15:10
  }else if(!g.field){
   const low=i===5||i===4;
   if(check===9)k=7;
   else if(check===8)k=6;
   else if(out)k=prepare<3?(check?1:0):i===7&&prepare>=7?2:8;
   else if(prepare<3)k=check&&i===2?7:check?6:prepare===0?0:i===5?8:1;
   else if(prepare<6)k=2;
   else k=low?3:i===3?8:2
  }else if(a===g.pick){
   const elapsed=g.fieldTime-g.take;
   const high=(g.takeSpot?.h??0)>1;
   k=elapsed<.065?(high?10:4):elapsed<.146?(high?6:5):6
  }else if(reach){
   k=front?(g.pass?.receiver===a&&!run?reach<3?6:24:reach===1?6:reach<4?10:11):run?23:15
  }else if(a===g.active&&!g.pick&&g.ball.h<=1.15&&Math.hypot(g.ball.x-a.x,g.ball.y-a.y)<(g.follow.deep?1.57:5)){
   const gap=Math.hypot(g.ball.x-a.x,g.ball.y-a.y);
   k=gap>3?2:gap>1.4?3:4
  }else if(run)k=(front?16:20)+(front?Math.floor((run-1)*.5):[0,0,1,1,2,2,1,1][run-1]);
  else if(!front)k=track>1?15:12;
  else if(track)k=track>1?9:10;
  else k=prepare>=8?3:out?8:i===2?1:2;
  const sx=s*1.28*p.build,sy=s*1.28*p.tall;
  shadow(x,y,49*s);
  const cel=fielderCel(strips.defense[p.team?0:1],k,p);
  cast(cel,0,0,144,144,x,y,72,136,sx,sy);
  c.drawImage(cel,x-72*sx,y-136*sy,144*sx,144*sy)
 }

 function prePitch(g,a,x,y,s){
  const i=a.i,p=a.player;
  const wind=g.state==='wind',hold=g.state==='ready'||g.state==='charge';
  const u=wind?clamp(g.t/g.windTime,0,1):hold?0:1;
  const set=hold?smooth((g.t-.12-(p.no%6)*.047)/.33):1;
  const alert=i===2&&g.loaded[0]?1:i===5&&g.loaded[2]?-1:
   (i===3||i===4)&&(g.loaded[0]||g.loaded[1])?(i===3?-1:1):0;
  // Corners check the runner. Middle infielders signal who has second.
  // With nobody on, the center fielder briefly signals the alignment.
  const start=.18+(p.no%6)*.062;
  const cue=hold?smooth((g.t-start)/.24)*(1-smooth((g.t-start-.34)/.29)):0;
  const check=alert?alert*set*(1-smooth((u-.04)/.28)):(i===7||i===3?1:i===6||i===4?-1:0)*cue;
  const onset=positions[i][4]+(90-p.glove)*.002;
  const load=smooth((u-onset)/(.95-onset));
  const step=clamp((u-onset)/.30,0,1);
  let ready=(.13+.12*((p.no%3)/2))*set+load*(.86-.12*((p.no%3)/2));
  let signal=round(check*5);
  if(hold){
   // Each position responds to a different cue. Stagger the reset by
   // glove rating and by the runner the fielder has to hold.
   const q=(g.time+(p.no%7)*.083)%(2.35+(p.glove%7)*.16);
   const first=i===2||i===5,mid=i===3||i===4;
   const sink=pulse(q,first?.28:mid?.48:.69,.33,.29,.51);
   const look=pulse(q,.11,.13,.22,.21);
   if(alert&&look>.38)signal=9;
   else if(mid&&look>.62)signal=8;
   else signal=0;
   ready=i>5?.065+.44*sink:.125+sink*(first?.66:.46)
  }
  const facing=clamp(-a.x/a.y,-1,1);
  guard(a,x,y,s,true,round(facing*4),round(ready*8),signal,round(step*6)/6)
 }
 function leadDistance(g){
  if(g.steal)return g.stealDistance;
  if(g.state!=='ready'&&g.state!=='charge')return g.lead;
  return g.lead*(.53+.25*smooth((g.t-.12)/.22)+.22*smooth((g.t-.37)/.24))
 }
 function mini(x,y,team,run,dir=1,stretch=0,slot=0,state=null,scale=.19){
  if(x<-29||x>509||y<-8||y>307)return;
  const g=liveGame,runner=stretch<0,field=g.field;
  const travel=run?Math.abs(run):0,cycle=1+Math.floor(travel*2.25)%8;
  let name=runner?'run':'scoop',i=0,ax=runner?114:112,ay=runner?194:190,w=224;
  if(runner){
   if(run)i=cycle;
   else if(!field&&(g.state==='pitch'||g.state==='wind'&&g.t/g.windTime>.63))i=1
  }else if(state===g.pick&&g.pass&&!g.receiving&&g.fieldTime>=g.pass.at-.25){
   const rel=g.fieldTime-g.pass.at;
   const vx=Math.sin(g.pass.angle),vy=Math.cos(g.pass.angle);
   if(Math.abs(vx)<.71){
    const stage=rel<-.24?1:rel<-.18?2:rel<-.115?3:rel<-.055?4:rel<.02?5:rel<.08?6:rel<.16?7:8;
    const step=stage===3?.4:stage===4?.8:0;
    return guard(state,x,y,scale,vy<=0,round(vx*4),stage>6?5:2,0,step,0,0,0,stage)
   }
   name='throw';i=rel<-.24?4:rel<-.18?5:rel<-.12?6:rel<-.06?7:rel<0?8:rel<.09?9:10
  }else if(state?.dive>0){
   name='dive';i=Math.min(8,Math.floor((.72-state.dive)*13))
  }else{
   const toBag=!!(g.pass?.released&&state===g.pass.receiver&&g.f.includes(state)&&Math.hypot(state.x-g.pass.end[0],state.y-g.pass.end[1])<1.4);
   const dx=g.ball.x-state.x,dy=g.ball.y-state.y,len=Math.hypot(dx,dy);
   const vx=toBag&&!run?-Math.sin(g.pass.angle):run?Math.sin(state.dir):dx/(len||1);
   const vy=toBag&&!run?-Math.cos(g.pass.angle):run?Math.cos(state.dir):dy/(len||1);
   const view=vy<=0;
   const left=toBag?g.pass.at+g.pass.duration-g.fieldTime:1;
   const track=!g.pick&&g.ball.h>3?Math.min(4,round(g.ball.h*.25)):0;
   const high=g.ball.h>1.22;
   // Face the flight path. Use a profile only when the action really
   // crosses the screen. The catch is facing the incoming throw.
   if(state===g.pick){
    const target=g.queue||g.suggestion||4,bag=bases[target]||bases[4];
    const angle=Math.atan2(bag[0]-state.x,bag[1]-state.y);
    return guard(state,x,y,scale,Math.cos(angle)<=0,round(Math.sin(angle)*4),1,0,0,0,0,1)
   }
   else if(slot===1&&state.clearLane&&!run)return guard(state,x,y,scale,true,1,3,0,0);
   else if(slot===1&&!run&&!toBag&&!stretch){name='catch';i=3}
   else if(toBag&&!run&&Math.abs(vx)>.52&&left<=.28){
    name='bag';dir=Math.sign(vx);i=left>.14?3:left>.075?4:g.receiving?6:5;if(i===5)w=193
   }else if(Math.abs(vx)<.72||!run&&!stretch&&!toBag){
    const glove=toBag?round(4*smooth(1-left/.34)):stretch&&high?4:0;
    const bend=stretch&&!high?8:run?2:glove?3:slot>=6?5:7;
    return guard(state,x,y,scale,view,round(vx*4),bend,0,0,track,run?cycle:0,glove)
   }else if(toBag){
    name='bag';i=left>.28?2:left>.14?3:left>.06?4:5;if(i===5)w=197
   }else if(stretch>0){
    name=high?'bag':'scoop';i=high?4:3;w=high?224:195
   }else{name='sprint';i=cycle;dir=Math.sign(vx)||dir}
  }
  const plant=name==='bag'&&state===g.pass?.receiver&&!g.picking&&!g.cut&&g.playBase===1;
  if(plant){
   const relax=g.arrivals||g.state==='result'?smooth((g.fieldTime+(g.state==='result'?g.t:0)-g.pass.receivedAt-.16)/.36):0;
   if(relax===1)return guard(state,x,y,scale,true,0,4,0,0);
   if(relax>.62)i=2;else if(relax>.28)i=3;
   ax-=round(54*smooth((g.fieldTime-g.pass.at-g.pass.duration+.19)/.16)*(1-relax))
  }
  shadow(x+dir*(112-ax)*scale,y,10*scale/.19);
  const model=runner?(g.runners.find(r=>r.start===slot-9)?.player||g.bags[slot-9]||g.batter):state?.player;
  pose(name,i,x,y,scale*(model?.build||1),dir,runner?team:!team,ax,ay,w,scale*(model?.tall||1))
 }
 function diamondCast(g){
  for(const i of [6,7,8,4,3,5,2]){
   const a=g.f[i],out=i>5;
   const x=240+(i===7?39:0)+a.x*(out?1.91:i===2?8.68:9.28);
   const y=out?54-(a.y-65)*.26:158-a.y*2.34-(i===2?5:0);
   prePitch(g,a,x,y,out?.142:.21)
  }
  for(let i=0;i<3;i++)if(g.loaded[i]){
   const from=[450,237,30][i],f=i===2?1:-1;
   const start=g.steal?.from===i+1||i===0&&g.steal?.trail;
   const gap=g.steal?g.breakDistance(i+1):leadDistance(g);
   const k=clamp(gap/27.43,0,1),taking=!g.steal&&gap<g.lead&&g.t>.12;
   mini(mix(from,[250,25,240][i],k),mix([114,64,114][i],[64,114,215][i],k),g.side,start||taking?gap:0,f,-1,9+i,null,i===1?.15:.19)
  }
 }
 function handAtRelease(p){
  if(release3)return release3;
  // Native cel 6 closes around (116,101). Keep launch and projection
  // registered to these fingertips for either hand and all builds.
  return [240+p.throwHand*(2-8*.5*p.build),108-103*.5*p.tall]
 }
 function zone(x,y,h){
  const d=clamp(y/16.78,0,1),k=1/(1+2.15*d);
  const start=liveGame?.p?.start;
  const q=start&&d>.53?smooth((d-.53)/.47):0;
  const px=240+84*x*k,py=219-111*d**.82-h*68*k;
  if(!q){
   // Continue down the same camera axis behind home plate. Both the
   // catcher and the ball use this projection, including the 2D fallback.
   const pocket=liveGame?.mittPoint;
   const behind=pocket&&y<0?Math.max(0,(pocket.startY-y)/(pocket.startY-pocket.y)):0;
   return [px,py+21*behind]
  }
  const [hx,hy]=handAtRelease(liveGame.pitcher);
  return [px+q*(hx-240-84*start.x/3.15),py+(h?q*(hy-108+start.h*68/3.15):0)]
 }

 function delivery(i,x,y,sx,sy,dir,side,ax=112){
  if(!strips.delivery)return;
  const cel=playerCel('delivery',i,strips.delivery[side?1:0],i<8?liveGame.pitcher:liveGame.batter);
  local(x,y,1,dir,()=>{
   c.scale(sx,sy);sprite(cel,0,0,224,224,-ax,-204,224,224);
   if(i===15)jerseyDigits(liveGame.batter.no,111-ax,-116,15,dir,.1);
   if(i<15&&eyes.delivery[i]){
    const [ex,ey]=eyes.delivery[i];
    c.translate(ex-ax-(i>=8?2:0),ey-204-(i>=8?11:10));c.scale(.70,.70);crest(side)
   }
  })
 }
 function pitcher(g){
  const wind=g.state==='wind',live=g.state==='pitch',follow=g.state==='recoil'&&g.t<.26,p=g.pitcher;
  const u=wind?clamp(g.t/g.windTime,0,1):0,dir=p.throwHand;
  const xs=.5*p.build,ys=.5*p.tall;
  const quick=g.pitchStyle==='퀵모션'&&g.side;
  const form=quick?2:p.motionType;
  const breaks=[[.17,.34,.565,.75,.94],[.12,.245,.635,.78,.95],[.315,.48,.48,.655,.91]][form];
  const waiting=g.state==='ready',beat=g.t%(2.95+.14*form);
  const gather=waiting&&beat<.33+.07*form;
  const i=wind?1+breaks.filter(t=>u>=t).length:
   live?(g.t<.033?6:7):follow?7:g.returnPitch&&g.t>.135?1:g.state==='charge'||waiting&&!gather?1:0;
  const ax=[112,112,113,112,107,115,124,120][i];
  const stride=live?1:follow?1-smooth(g.t/.26):smooth((u-breaks[2])/(breaks[4]-breaks[2]));
  const x=240+dir*(stride*2-(form===1?2.8:1.4)*(i===2||i===3?1:0));
  shadow(x,108,21);
  const cel=strips.delivery&&playerCel('delivery',i,strips.delivery[g.side?1:0],p);
  if(cel)cast(cel,0,0,224,224,x,108,ax,204,xs,ys,dir,.30);
  if(cel&&i===1&&(waiting||g.state==='charge')){
   const lift=waiting?pulse(beat,.38+.06*form,.34,.21,.54)+.42*pulse(beat,1.68,.32,.08,.43):.44*pulse(g.t,0,.2,.11,.39);
   const nod=waiting?pulse(beat,.44,.17,.07,.23)+pulse(beat,1.49,.21,.14,.28):0;
   moundSet(cel,x,108,xs,ys,dir,g.side,ax,lift,nod)
  }else delivery(i,x,108,xs,ys,dir,g.side,ax);
  if(wind&&i===4)ball(x+dir*(76-ax)*xs,108-71*ys,2.3,-.4);
  if(wind&&i===5)ball(x+dir*(94-ax)*xs,108-147*ys,2.6,-.4);
  if(wind&&i===6)ball(...handAtRelease(p),2.8,-.4);
  if(live)dust(x+14*dir,108,g.t/.24,dir)
 }

 // Play out the catch, a two-hand exchange and the return to the mound.
 // These poses are skipped when a steal or a loose ball keeps play live.
 function tossBack(g,x,y,face){
  const t=g.t,arm=-face;
  const retrieve=smooth((t-.02)/.215),follow=pulse(t,.37,.095,.02,.18);
  const rise=pulse(t,.165,.14,.16,.19);
  const xx=mix(x,240,retrieve),yy=mix(y,273,retrieve)-rise*8;
  const frame=t<.112?6:t<.185?7:t<.3?2:t<.57?1:3;
  const dir=frame>4?face:arm;
  if(frame>4){
   pose('catch',frame,xx,yy,.78,dir,g.side,112,189,194);
   if(frame===6)glove(xx+41*face,yy-85,.67,face,1,true);
   return
  }
  // The right sleeve is replaced by one articulated throwing arm.
  // Keep the other shoulder and the catcher's legs from the crouch.
  const playerColor=Game.brands[g.order[1-g.side]][4];
  const dye=[.29,.49,.72,.92,1.25].map(k=>'rgb('+playerColor.map(n=>round(Math.min(n*k+6,255))).join(',')+')');
  const motion=u=>{
   const keys=[[.17,30,-59,19,-64],[.224,36,-61,22,-74],[.29,41,-64,45,-84],
    [.356,40,-73,45,-96],[.426,30,-88,21,-112],[.485,27,-83,9,-86],
    [.56,29,-65,24,-58],[.668,31,-58,27,-51]];
   let j=1;while(j<keys.length-1&&keys[j][0]<u)j++;
   const a=keys[j-1],b=keys[j],s=smooth((u-a[0])/(b[0]-a[0]));
   return a.slice(1).map((v,i)=>mix(v,b[i+1],s))
  };
  if(t<.66){
   local(xx,yy,1,arm,()=>{
    c.save();c.beginPath();c.moveTo(-96,-150);c.lineTo(20,-150);
    c.lineTo(20,-69);c.lineTo(18,-61);c.lineTo(26,-47);
    c.lineTo(88,-47);c.lineTo(88,10);c.lineTo(-96,10);c.closePath();c.clip();
    pose('catch',3,0,0,.78,1,g.side,112,189);c.restore();
    const [ex,ey,hx,hy]=motion(t),hand=[hx,hy],elbow=[ex,ey];
    const shoulder=[17,-69],cuff=lerp(shoulder,elbow,.66);
    tube(shoulder,elbow,7.1,[ink,'#1e2341','#292d4c','#3a415b','#566184']);
    tube(shoulder,cuff,8.6,dye);
    line(lerp(cuff,shoulder,.17).map((a,i)=>a+(i?5:-1)),[cuff[0]+1,cuff[1]-6],1,ice[3]);
    tube(elbow,hand,4.25,skin);
    const band=lerp(elbow,hand,.68);
    tube(band,lerp(elbow,hand,.83),4.7,dye);
    oval(hx,hy,6.7,5.8,ink);oval(hx,hy,5.5,4.9,skin[2]);
    if(t>=.269&&t<.426)ball(hx,hy-4,4.95,t*9);
    const flex=smooth((t-.42)/.06);
    for(let j=0;j<3;j++){
     const px=hx-2+j*2.4;
     tube([px,hy-1],[px-2*flex,hy-4-3*flex],.63,skin)
    }
   })
  }else pose('catch',3,xx,yy,.78,arm,g.side,112,189);
  if(t>=.426){
   const p=g.pitcher,px=240+p.throwHand*1.5*p.build,py=108-50*p.tall;
   const age=(t-.426)/.424;
   if(age<1){
    const z=age/(.48+.52*age);
    const bx=mix(240+arm*21,px,z),by=mix(149,py,z)-21*4*z*(1-z);
    ball(bx,by,5.1-2.75*z,t*19)
   }else{
    const k=(t-.85)/.17;
    if(k<1){glove(px,py,.39,p.throwHand,smooth(k*2),true);comic(px,py,k,10,1)}
   }
  }
 }
 function catcher(g){
  const receiving=g.state==='receive'||g.state==='result'&&g.received;
  const dt=g.state==='result'?g.t+.245:g.t;
  const reach=receiving?.12+.88*smooth(dt/.094):g.state==='pitch'?.12*smooth((g.t/g.p.t-.83)/.17):(g.state==='impact'||g.state==='recoil')?.12*(1-smooth(g.t/.13)):0;
  const recoil=receiving&&g.received?smooth((dt-g.mittTime)/.14):0;
  const dest=g.mittPoint?zone(g.mittPoint.x,g.mittPoint.y,g.mittPoint.h):g.p?zone(g.p.x,0,g.p.h):[240,154];
  let face=dest[0]<240?-1:1;
  const x=240+reach*(dest[0]-240-53*face*.78);
  const y=293+reach*(dest[1]+85-293)+recoil*24;
  if(g.returnPitch){tossBack(g,x,y,face);return}
  const i=receiving?reach>.52?6:5:g.state==='wind'?Math.min(4,2+Math.floor(g.t*4)):g.state==='pitch'?reach>.055?5:4:g.state==='ready'?[0,1,2,3,3,4,4,3,3,2,2,2,2,2][Math.floor(g.t/.16)%14]:3;
  const shift=g.state==='ready'?pulse(g.t%2.24,.15,.35,.14,.36):0;
  pose('catch',i,x+shift*4,y,.78,face,g.side,112,189);
  if(i===6&&(!g.received||g.spill))glove(x+41*face,y-85,.67,face,0,false);
  if(receiving&&g.received&&!g.spill){
   const gx=dest[0],gy=dest[1]+recoil*24;
   glove(gx,gy,.67,face,recoil,true);comic(gx,gy,(dt-g.mittTime)/.16,24,1)
  }
 }
 // The loose end of the generated bat changes length between poses.
 // Use just the body pixels. In grip space the knob, both gloves and
 // barrel share a single transform, mirrored together for lefties.
 function stumble(i,x,y,f,side,angle,reset){
  if(!strips.miss)return;
  const player=liveGame.batter;c.save();c.translate(x,y);c.scale(player.build,player.tall);c.translate(-x,-y);
  local(x,y,.97,f,()=>{
   c.translate(-116,-197);
   const [gx,gy]=[[118,114],[124,124],[120,124],[116,119]][i-5];
   const body=playerCel('miss',i,strips.miss[side?1:0],player),frame=0;
   const patch=(pts,fn)=>{
    c.save();c.beginPath();for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);
    c.closePath();c.clip();fn();c.restore()
   };
   // Cut the old bat at the edges of the jersey, not at the canvas edge.
   const masks=[
    [0,0,146,0,146,84,134,93,127,100,126,104,140,109,158,133,158,216,0,216,0,170,96,170,96,126,105,120,101,116,0,116],
    [0,0,146,0,146,108,135,113,135,127,154,137,154,216,0,216,0,154,73,154,78,142,95,140,95,130,110,126,107,119,0,119],
    [0,0,148,0,148,117,132,117,131,132,165,132,165,216,0,216,0,132,101,132,106,120,0,120],
    [0,0,154,0,154,115,130,115,129,136,154,136,154,216,0,216,0,119,94,119,102,114,99,110,80,107,80,96,0,96]
   ];
   patch(masks[i-5],()=>sprite(body,frame,0,224,224,0,0,224,224));
   jerseyDigits(player.no,[115,118,118,116][i-5],[104,106,106,104][i-5],8,f,.07);
   const [ex,ey]=eyes.miss[i];c.save();c.translate(ex,ey-15);crest(side);c.restore();
   if(i===5||i===6||i===7){
    // Restore the hip seam previously covered by the extra handle.
    const low=i===5?133:i===6?139:134,top=i===5?119:124;
    poly(ink,96,top,110,top,110,low,96,low,94,low-6);
    poly(ice[1],97,top+2,109,top+2,109,low,97,low,95,low-6);
    poly(ice[2],98,128,110,128,110,low,98,low);
    line([100,128],[102,low],1,blue[2]);rect(97,top,15,4,ink)
   }
   if(i===8){
    poly(ink,83,104,99,106,110,113,105,122,91,117,83,112);
    poly('#252d48',85,104,98,107,108,114,104,120,92,116,85,111)
   }
   if(i===5){
    // Far elbow sits behind the bat. Keep the cuff joined to the wrist.
    poly(ink,128,92,142,88,143,106,137,113,122,118,119,106);
    poly('#232946',130,93,140,91,140,105,134,111,124,115,122,106);
    line([128,93],[140,90],1,ice[2]);
    line([129,95],[139,93],1,blue[1])
   }
   if(i===6||i===7){
    line([135,112],[130,119],3,ink);line([135,111],[130,118],2,'#252d48')
   }
   const px=gx+19*reset,py=gy-17*reset;
   if(reset){
    const palm=[px,py];
    tube([107,114],palm,5,[ink,'#192039','#253252','#32486d','#5e7dac']);
    tube([138,105],palm,4,[ink,'#192039','#253252','#32486d','#5e7dac']);
    oval(...palm,7,7,ice[1])
   }
   c.translate(px,py);c.rotate(angle);
   c.save();c.scale(.79,1);
   poly(ink,-20,-4,18,-4,54,-7,100,-7,104,-4,104,4,100,7,54,7,18,4,-20,4);
   poly(hide[1],9,-3,53,-6,100,-6,103,-3,103,3,100,6,53,6,9,3);
   poly(hide[3],12,-2,53,-5,100,-5,102,-3,101,2,46,2,12,0);
   line([30,-2],[65,-4],0,hide[4]);rect(66,-4,34,2,hide[4]);
   rect(92,-5,2,10,hide[2]);rect(94,-5,1,9,hide[4]);
   c.restore();rect(-18,-2,34,4,'#354468');rect(-18,-2,34,1,ice[1]);
   oval(-19,0,4,6,ink);oval(-19,0,3,5,hide[2]);rect(-21,-3,2,4,hide[4]);
   for(const k of [-7,7]){
    const v=k<0?-1:1;
    oval(k,0,7,8,ink);oval(k,0,6,7,ice[1]);oval(k-v,0,5,6,ice[2]);
    for(let j=-1;j<2;j++){
     rect(k+3*j-1,-4,2,9,ice[3]);rect(k+3*j-1,-4,2,2,ice[4]);
     rect(k+3*j,3,1,3,ice[1])
    }
    line([k-4*v,-1],[k-v,-5],1,ink);line([k-5*v,-2],[k-v,-6],1,ice[3])
   }
  });c.restore()
 }
 // The source leg on the stride frame has a clear gap below the hips.
 // Separate the two legs there, with independent knee and ankle targets.
 function stance(g,i,x,y,h,load=0,push=0,raise=1,transfer=0){
  const f=g.hand,side=g.side,src=strips.bat?.[side?1:0];
  if(!src)return;
  c.save();c.translate(x,y);c.scale(g.batter.build,g.batter.tall);c.translate(-x,-y);
  const ft=g.feet,low=Math.max(0,-h);
  const style=g.batter.stance,ready=1-load;
  const waiting=g.state==='ready'||g.state==='charge';
  const phase=g.time%([1.36,1.62,1.15,1.83][style]);
  const heel=waiting&&ft.moving<0?pulse(phase,.2,.18,.05,.21):0;
  const rock=waiting?pulse(phase,.07,.30,.11,.41):0;
  const wag=waiting?pulse(phase,.08,.25,.07,.34)+.62*pulse(phase,.74,.17,.02,.21):0;
  const recoil=g.state==='recoil'?smooth(g.t/.125)*(1-smooth((g.t-.21)/.49)):0;
  const weight=load*(1-push),hip=8*recoil+rock*4+low*10-Math.max(0,h)*6+weight*2+ready*[0,3,-2,6][style];
  const lean=-10*recoil+low*2.5-rock*4-weight*(2.4+g.batter.lift*.13)+transfer*3;
  const tilt=.23*recoil+h*.065+rock*.023+weight*.025+ready*[.04,-.02,.095,-.064][style];
  const center=240-91*f;
  const legs=g.side?[0,0]:ft.at;
  const offset=j=>((center-x)*f+legs[j])/.97;
  local(x,y,.97,f,()=>{
   c.imageSmoothingEnabled=true;
   const strip=(lo,hi,x0,x1,y0,y1,left,right)=>{
    c.save();c.translate(x0,lo-197+y0);
    c.transform(1,0,(x1-x0)/(hi-lo),1+(y1-y0)/(hi-lo),0,0);
    sprite(src,4*256+left,lo,right-left,hi-lo+.38,left-116,0,right-left,hi-lo+.38);c.restore()
   };
   const waist=lean*.86;
   for(const j of [1,0]){
    const back=!j,lift=g.side||ft.moving!==j?0:ft.lift*(1-push);
    const plant=offset(j)*(1-push);
    const spread=ready*[-3,1,3,6][style]+(1-push)*(g.batter.step===3?3:g.batter.step===4?2:0);
    const boot=back?plant+6*(1-push)-spread:plant-17*(1-push)+3*weight+spread+transfer*[3,4,8,3,0,6][g.batter.step];
    const rise=back?lift:Math.max(lift,heel*(6+style),weight*g.batter.lift*raise,recoil*(g.bodyHit?.part==='leg'?18:7));
    const kneeX=waist*.5+boot*(back?.40:.28)+low*3.1+rise*.18;
    const kneeY=hip*.51-rise*.55;
    const a=back?73:133,b=back?133:188;
    strip(146,158,waist,kneeX,hip,kneeY,a,b);
    strip(158,178,kneeX,boot,kneeY,-rise,a,b);
    sprite(src,4*256+a,178,b-a,24,a-116+boot,-19-rise,b-a,24)
   }
   strip(128,146,lean,waist,hip,hip,76,169);
   // Helmet, forearms, grip and barrel rotate together about the belt.
   rect(lean-14,-71+hip,26,6,ink);
   const belt=[123,125,127,128,128][i],offsetX=[4,4,3,0,0][i];
   c.save();c.translate(lean+offsetX,-69+hip);c.rotate(-tilt);
   const cel=playerCel('bat',i,src,g.batter);
   if(waiting&&i<4){
    const a=gripParts(cel,i);
    sprite(a.body,0,0,232,belt+1,-116,-belt,232,belt+1);
    c.save();c.translate(a.x-116,a.y-belt);c.rotate(wag*[.245,.18,.275,.165][style]);
    sprite(a.bat,0,0,136,101,-a.x,-a.y,136,101);c.restore()
   }else sprite(cel,0,0,232,belt+1,-116,-belt,232,belt+1);
   {
    c.save();c.translate(i<3?-17:i===3?3:6,(i<3?95:107)-belt);c.rotate(i<3?-.23:0);c.scale(f,1);
    c.fillStyle=white;c.font='900 8px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(g.batter.no,0,0);c.restore()
   }
   if(crests.bat?.[i]){
    const [cx,cy]=crests.bat[i];helmet(cx-116,cy-belt,side)
   }
   c.restore()
  });c.restore()
 }
 // Split the original bunt cel at the cuffs. Cache per recoloured player
 // so the lead glove can slide along the handle at every resolution.
 const buntLayers=new WeakMap();
 function buntParts(cel){
  let parts=buntLayers.get(cel);if(parts)return parts;
  function piece(id,coords){
   const layer=sheet(256,224,1),ctx=layer.getContext('2d');
   layer.atlas=cel.atlas+'-bunt-'+id;
   ctx.beginPath();
   for(let k=0;k<coords.length;k+=2)ctx.lineTo(coords[k],coords[k+1]);
   ctx.closePath();ctx.clip();ctx.drawImage(cel,0,0);
   return layer
  }
  const body=piece('body',[0,0,140,0,140,95,130,102,121,111,111,114,94,119,92,129,128,140,170,140,170,224,0,224]);
  // Rebuild only the belt/jersey hidden by the near forearm.
  const b=body.getContext('2d');
  b.save();b.beginPath();b.moveTo(65,116);b.lineTo(106,113);b.lineTo(97,133);b.lineTo(66,133);b.closePath();b.clip();
  b.fillStyle=ink;b.fillRect(65,112,41,21);
  b.drawImage(cel,83,102,19,8,65,112,39,17);
  b.drawImage(cel,92,102,7,10,94,113,7,14);
  b.fillStyle=ink;b.fillRect(65,127,37,5);b.restore();
  const sleeve=piece('sleeve',[110,93,117,93,129,103,120,114,109,113,108,107]);
  parts={body,sleeve,bat:piece('bat',[92,118,100,113,110,112,112,114,135,110,140,102,148,101,151,104,194,93,195,120,150,118,136,123,134,118,115,119,111,128,94,128]),
   arm:piece('arm',[65,119,72,116,88,119,94,119,94,129,82,134,70,134,65,130])};
  // Shade the section of handle uncovered as the top hand slides.
  parts.glove=piece('grip',[136,109,141,103,148,103,153,110,152,115,146,120,138,119]);
  const wood=parts.bat.getContext('2d');
  wood.clearRect(134,99,20,24);
  wood.save();wood.translate(134,113);wood.rotate(-.19);
  wood.fillStyle=ink;wood.fillRect(-1,-5,22,10);
  wood.fillStyle='#b88046';wood.fillRect(-1,-4,22,8);
  wood.fillStyle='#f7cf91';wood.fillRect(-1,-3,22,5);
  wood.fillStyle='#ffeaba';wood.fillRect(-1,-3,22,2);wood.restore();
  buntLayers.set(cel,parts);return parts
 }
 function squareBunt(g,x,y,tx,ty,q){
  if(!strips.delivery)return;
  const p=g.batter,f=g.hand,sx=p.build,sy=p.tall;
  const parts=buntParts(playerCel('delivery',10,strips.delivery[g.side?1:0],p));
  const dx=(tx-x)*f,dy=ty-y;
  // The cleats stay in the batter's box. Move the waist above bent
  // knees and leave the helmet and torso at the player's own scale.
  const low=clamp((dy+80)/44,-1,1);
  // Move into the reach before contact. The last 18 units of the
  // barrel are usable, so an outside pitch does not lengthen the arm.
  const hip=clamp((dx-96)*.42,-7,12),knee=low*10;
  const rx=dx+5*sx-hip,ry=dy+80*sy-knee;
  const reach=Math.hypot(rx,ry),angle=Math.atan2(ry,rx);
  const close=clamp(reach-clamp(reach,91,109),-15,18);
  const shift=mix(-11*sx,hip+close*Math.cos(angle),q);
  const drop=mix(-8,knee+close*Math.sin(angle),q);
  const ex=-5*sx+shift,ey=-80*sy+drop;
  const length=clamp(reach-close-30,61,79);
  const a=mix(-2.39-.022*p.step,angle,q);
  const gx=mix(10*sx,dx-length*Math.cos(angle),q);
  const gy=mix(-102*sy,dy-length*Math.sin(angle),q);
  const slide=15+27*smooth((q-.24)/.68);
  const fx=gx+slide*Math.cos(a),fy=gy+slide*Math.sin(a);
  local(x,y,1,f,()=>{
   const segment=(from,to,top,bottom,left=0,right=180)=>{
    c.save();c.translate(top.x,top.y+(from-204)*sy);
    c.transform(sx,0,(bottom.x-top.x)/(to-from),sy+(bottom.y-top.y)/(to-from),0,0);
    sprite(parts.body,left,from,right-left,to-from+.4,left-79,0,right-left,to-from+.4);c.restore()
   };
   const waist={x:shift,y:drop},thigh={x:shift*.73,y:drop*.72};
   segment(132,155,waist,thigh);
   for(const front of [false,true]){
    const l=front?86:0,r=front?180:86;
    const step=g.side?0:g.feet.at[+front]-g.feet.hip;
    const lift=!g.side&&g.feet.moving===+front?g.feet.lift*(1-q):0;
    const boot={x:step+(front?-20:16)*sx,y:(front?-5:1)-lift};
    const knee={x:thigh.x*.43+boot.x*.57,y:drop*.43+boot.y*.4};
    segment(155,171,thigh,knee,l,r);segment(171,187,knee,boot,l,r);
    segment(187,207,boot,boot,l,r)
   }
   const arm=(x0,y0,x1,y1,r)=>{
    c.save();c.translate(x0,y0);c.rotate(Math.atan2(y1-y0,x1-x0)+.09);
    c.scale(Math.max(1,Math.hypot(x1-x0,y1-y0))/24,r);
    sprite(parts.arm,60,110,38,28,-14,-14,38,28);c.restore()
   };
   c.save();c.translate(shift,drop);c.scale(sx,sy);
   sprite(parts.body,0,0,160,132.5,-79,-204,160,132.5);
   c.translate(28,-133);c.scale(.70,.70);crest(g.side);c.restore();
   // Keep the far elbow below the sleeve while the glove moves up the bat.
   const ax=36*sx+shift,ay=-102*sy+drop;
   const bend=clamp((43-Math.hypot(fx-ax,fy-ay))*.43,2,14);
   const elbowX=mix(ax,fx,.39)+6*(1-q),elbowY=mix(ay,fy,.39)+bend;
   arm(ax,ay,elbowX,elbowY,.79);
   arm(elbowX,elbowY,fx,fy,.76);
   c.save();c.translate(ax,ay);c.rotate(.5*Math.atan2(elbowY-ay,elbowX-ax)-.32);
   sprite(parts.sleeve,106,91,26,25,-12,-11,26,25);c.restore();
   arm(ex,ey,gx,gy,1);
   c.save();c.translate(gx,gy);c.rotate(a+Math.atan2(16,81));
   sprite(parts.bat,90,92,108,42,-13,-28,108,42);c.restore();
   c.save();c.translate(fx,fy);c.rotate(a+.195);
   sprite(parts.glove,135,102,20,20,-9,-10,20,20);c.restore()
  })
 }
 function batter(g){
  const f=g.hand,center=240-91*f,y=228;
  const impact=g.state==='impact',late=g.state==='receive'||g.state==='result'||g.state==='recoil';
  const has=g.swing>0,miss=has&&late,bunt=g.swing===3;
  const age=has?((late||impact?g.plateTime:g.t)-g.swingT)/g.scale+(late?g.t+(g.state==='result'?.245:0):0):0;
  const lead=g.swingLead;
  const tooEarly=has&&!bunt&&lead>.25;
  const swing=has?age/g.swingSpan:0;
  const load=g.state==='wind'?smooth(g.t/g.windTime):g.state==='pitch'?1:0;
  const fwd=impact?1:smooth(swing),power=g.swing===2;
  const target=zone(impact?g.p.x:has?g.ax:g.x,0,impact?g.p.h:has?g.ah:g.h);
  const [tx,ty]=target;
  // Use the same world coordinates as strike(), locking them at swing input.
  // Pitching controls belong to the defense and must not give the CPU a tell.
  const aimH=g.side?1:has?g.ah:g.h;
  const height=clamp((aimH-1)/.62,-1,1);
  const x=center+(g.side?0:g.feet.hip*f);
  const step=clamp((tx-240)*.69,-28,28);
  const root=mix(x,center+f*6+step,fwd);
  const t=impact?g.t:0;
  if(strips.bat&&!has)cast(strips.bat[g.side?1:0],4*256,0,224,224,root,y,116,197,g.batter.build,g.batter.tall,f,.255);
  if(bunt){
   const settle=late?smooth((age-.32)/.27):0;
   shadow(x,y,43);
   if(settle>=1){stance(g,0,x,y,height);return}
   squareBunt(g,x,y,tx,ty,(impact?1:smooth(swing))*(1-settle));
   return
  }
  shadow(root,y,38);
  const early=g.state==='pitch'&&tooEarly;
  const follow=age-(power?.167:.146);
  if(power&&!impact&&swing<.63){
   delivery(swing<.29?13:14,root,y,g.batter.build,g.batter.tall,f,g.side);return
  }
  if((miss||early)&&follow>=0){
   const u=clamp(follow/.48,0,1),settle=smooth((follow-.39)/.28);
   const hop=Math.sin(u*pi),lean=f*(10*hop+(14+Math.max(0,f*step))*smooth(follow/.14)*(1-settle));
   const i=follow<.082?5:follow<.155?6:follow<.22?7:follow<.40?8:follow<.50?7:follow<.59?6:5;
   const reset=smooth((follow-.60)/.20);
   const angle=-.54*smooth(follow/.061)+.21*smooth((follow-.06)/.22)-.08*smooth((follow-.28)/.105)-.16*settle-2.04*reset;
   if(follow>.80)stance(g,0,x,y,height*reset);
   else stumble(i,mix(root,x,settle)-lean,y-13*hop,f,g.side,angle,reset);
   if(u>=1)return;
   stars(root-lean,y-162-13*hop,u);
   if(u>.23&&u<.78&&prefs.particles){
    const q=(u-.23)/.55;
    for(let k=0;k<3;k++){const a=root-lean-f*(32+q*(10+k*11)),b=y-133-15*hop-19*Math.sin(pi*q)+k*10;line([a,b],[a-4*f,b+k*2-3],2,ink);line([a,b],[a-4*f,b+k*2-3],1,mint)}
   }
   dust(root-19*f,y,(u-.72)*3.57,-f);return
  }
  if(!has){
   const timing=(g.batter.no%5)*.022;
   const set=g.state==='ready'?smooth((g.t-.24-timing)/.25):1;
   const p=g.batter;
   const strideAt=p.start;
   // Time the stride to the pitch. Plant the toe before contact even
   // if the player takes the pitch, with the rear cleat still anchored.
   const flight=g.state==='pitch'?clamp(g.t/g.p.t,0,1):0;
   const gather=smooth((load-strideAt)/(.96-strideAt));
   const transfer=late?1-smooth(g.t/.23):smooth((flight-[.38,.34,.26,.33,.47,.22][p.step])/.43);
   const weight=late?(g.state==='recoil'?.5:1)*(1-smooth(g.t/.23)):gather*(1-.50*transfer);
   const base=p.stance;
   const settle=g.state==='ready'?pulse(g.time%2.48,.22,.32,.19,.28):0;
   const i=weight>.80?3:weight>.37?Math.max(base,2):set>.52?clamp(base+(base<2?1:-1)*(settle>.59?1:0),0,3):Math.max(0,base-1);
   const tap=p.step===5?.60*smooth((gather-.25)/.16)*(1-smooth((gather-.45)/.20)):
    p.step===1?.72*smooth((gather-.51)/.29):0;
   stance(g,i,x,y,height,weight,0,late?0:(1-tap)*(1-transfer),transfer);
   return
  }
  const contact=impact||swing>.87;
  const ending=impact&&t>.069&&!bunt;
  if(ending&&power){delivery(15,root,y,g.batter.build,g.batter.tall,f,g.side)}else if(ending){
   pose('bat',t<.096?6:t<.12?7:8,root,y,.97,f,g.side,116,197);
  }else if(contact||bunt&&swing>.51){
   // Extend the barrel from the player's hands to the true impact point.
   const sy=clamp((y-ty)/101,.75,1.12);
   pose('contact',7,root,y,.97,f,g.side,116,196,224,sy);
   const a=[root+21*f*g.batter.build,y-101*sy],b=[tx+13*f,ty];
   const reach=Math.hypot(b[0]-a[0],b[1]-a[1]);
   local(a[0],a[1],1,f,()=>{
    c.rotate(Math.atan2(b[1]-a[1],(b[0]-a[0])*f));
    line([0,0],[13,0],5,ink);line([0,0],[12,0],4,'#2b3551');
    line([0,-3],[9,-3],0,'#596b99');
    rect(9,-3,reach-9,7,ink);rect(10,-2,reach-11,5,hide[2]);
    const taper=Math.max(21,reach*.49);
    poly(ink,taper-6,-3,taper+5,-6,reach-3,-6,reach,-3,reach,3,reach-3,6,taper+5,6,taper-6,3);
    poly(hide[3],taper-7,-2,taper+6,-5,reach-3,-5,reach-1,-2,reach-1,2,reach-3,4,taper+6,4,taper-7,2);
    rect(taper+4,-3,reach-taper-8,2,hide[4]);
    for(const k of [11,20]){
     oval(k,0,5,6,ink);oval(k,-1,4,5,ice[1]);rect(k-3,-4,6,7,ice[3]);
     rect(k-2,-3,1,5,ice[1]);rect(k+1,-3,1,5,ice[1]);rect(k-3,-4,5,1,white)
    }
   })
  }else{
   const i=swing<.33?4:swing<.66?5:6;
   if(i===4)stance(g,4,root,y,height*(1-fwd),1,smooth(swing/.34),0,1-smooth(swing/.34));
   else pose('contact',i,root,y,.97,f,g.side,116,197,224,.97+height*.09)
  }
  if(!bunt&&swing>.58&&(!impact||t<.123)&&prefs.particles){
   const arc=clamp(impact?.62+t*3.8:swing*.62,0,1);
   for(let i=0;i<4;i++){
    const r=54+i*4;
    const pt=q=>[root+f*(30+r*Math.sin(q)),ty+(.58*Math.cos(q)-.04)*r];
    let prev=pt(arc*3.1);
    for(let j=1;j<=14;j++){let next=pt((arc-j*.025)*3.1);line(prev,next,0,i===2?white:power?'#ffcf569f':'#6bffff94');prev=next}
   }
  }
  if(impact){comic(tx,ty,t/.14,power?64:48);dust(root-24*f,y,t/.145,-f)}
 }
 function windowShot(g){
  if(!prefs.detail||g.picking||g.spill||g.cut||g.waitTag||g.leadBase&&!g.field)return;
  const s=g.pass,field=g.field,clock=g.fieldTime;
  const pitch=!field&&(g.state==='wind'||g.state==='pitch'&&g.t<.155);
  const receiver=!field&&(g.state==='receive'||g.state==='result'&&g.received&&g.t<.23);
  const bag=g.cameraCut==='bag',getting=g.cameraCut==='grab'||g.cameraCut==='approach';
  if(!pitch&&!receiver&&!bag&&!getting)return;
  const x=bag?10:field||g.hand>0?359:13,y=bag?144:field?94:88;
  const t=pitch?(g.state==='wind'?g.t-g.windTime:g.t):receiver?(g.state==='receive'?g.t-(g.received?g.mittTime:Math.max(.01,g.t+(.59+g.ball.y)/Math.abs(g.ball.vy)/.14)):g.t+.143):bag?clock-s.at-s.duration:g.pick?clock-g.take:-Math.hypot(g.ball.x-g.active.x,g.ball.y-g.active.y)/23;
  const after=g.state==='result'?g.t:0;
  if(after>.48)return;
  const throwT=s?clock-s.at:-1;
  const bare=pitch||getting&&s&&throwT>-.25;
  const time=pitch?t:throwT;
  const handoff=getting&&s&&throwT>-.39&&throwT<-.115;
  c.save();rect(x-2,y-2,112,68,ink);rect(x-1,y-1,110,66,bare?sun:mint);rect(x,y,108,64,night);
  c.beginPath();c.rect(x,y,108,64);c.clip();
  for(let j=0;j<14;j++)rect(x+random()*14,y+5*j,80,1,'#333663');
  if(handoff){
   const reach=smooth((throwT+.39)/.14),lift=smooth((throwT+.25)/.135);
   const center=x+49,cy=y+34;
   glove(center+lift*53,cy+lift*26,1.41,1,1-reach,false);
   fingers(center-3-(1-reach)*63,cy+3,1.52,1,1-reach,throwT>=-.25);
   if(throwT<-.25)ball(center,cy,11,.38)
  }else if(bare){
   const opening=smooth((time+.063)/.097),pull=smooth(Math.max(0,time)/.138);
   const xx=x+46+8*Math.sin(pi*smooth((time+.24)/.25))-pull*10;
   fingers(xx,y+33,1.52,1,opening,time<=0);
   if(time>0)ball(xx+3+time*488,y+30-time*61,13,time*18-.42)
  }else{
   const k=t+after,close=smooth(k/.105),pull=smooth(k/.145);
   const gx=x+47-pull*9,gy=y+33+pull*6;
   glove(gx,gy,1.47,1,close,k>=0);
   if(k<0)ball(gx+Math.min(84,-k*345),gy-2+95*k,11,k*23)
  }
  c.restore()
 }
 function plateScene(g){
  c.drawImage(plate,0,0,W,H);
  bleachers(g);if(!rig?.ok())diamondCast(g);
  if(rig?.ok()){
   release3=rig.plate(c,g,resolution,zone,ball,dust,stars,leadDistance(g)).release
  }else{
  release3=null;pitcher(g);
  if(g.swing===3||g.swing>0&&(g.state==='receive'||g.state==='result')){batter(g);catcher(g)}
  else{catcher(g);batter(g)}
  }
  if(g.state==='pitch'){
   const a=zone(g.ball.x,g.ball.y,0);oval(...a,3+g.t*7,2,'#24122999');ball(...zone(g.ball.x,g.ball.y,g.ball.h),3+3*(g.t/g.p.t)**2,g.t*16)
  }
  if(g.state==='impact'){
   const [px,py]=zone(g.p.x,0,g.p.h);
   for(let i=0;i<24*prefs.particles/100;i++){
    let a=i*2.4,d=9+g.t*(79+i*5);
    line([px+Math.cos(a)*d,py+Math.sin(a)*d],[px+Math.cos(a)*(d+6),py+Math.sin(a)*(d+6)],0,i%2?white:sun)
   }
   const dt=Math.max(0,g.t-.033)*.27;
   const u=zone(g.p.x+g.ball.vx*dt,g.ball.vy*dt,g.p.h+g.ball.vh*dt);
   ball(...u,5,g.t*15)
  }
  if(g.state==='recoil'){
   const b=g.ball,[px,py]=zone(g.bodyHit.x,0,g.bodyHit.h);
   oval(...zone(b.x,b.y,0),5,1.6,'#24122999');
   ball(...zone(b.x,b.y,b.h),6,g.time*17);
   if(g.t<.135&&prefs.particles)comic(px,py,g.t/.135,8)
  }
  if(!rig?.ok()&&g.spill&&g.state==='receive')ball(...zone(g.ball.x,g.ball.y,g.ball.h),6,g.time*19);
  windowShot(g);
  return zone
 }
 const grassField=sheet();c=grassField.getContext('2d');grass();c.drawImage(skyline,0,0,W,90);dirt(240,248,364,108,3550);c=ctx;
 function slide(g,heel,t,after){
  const dirtAge=clamp((t+after)*2.9,0,1);
  const team=g.side?red:blue;
  shadow(heel+53,222,64);
  if(dirtAge<1)for(let k=0;k<3;k++)dust(heel+50+11*k,213,dirtAge,1);
  local(heel,216,1,1,()=>{
   // Cleats and the straight leading leg move with the measured toe.
   function shoe(x,y,up){
    c.save();c.translate(x,y);c.rotate(up?1.02:.06);
    poly(ink,-11,-8,-5,-9,1,-6,11,-7,12,3,8,6,-12,6,-14,3);
    rect(-11,-4,20,7,'#202445');rect(-12,2,22,2,ice[1]);
    rect(-11,2,16,1,white);rect(-8,5,3,2,ink);rect(4,5,3,2,ink);
    for(let i=0;i<3;i++)rect(-6+i*3,-5,2,4,ice[2]);c.restore()
   }
   const hip=[65,-14],knee=[36,-20],ankle=[10,-10];
   const leg=(a,b,c0)=>{
    tube(a,b,10,ice);tube(b,c0,7,ice);
    line([a[0],a[1]+6],[b[0],b[1]+6],1,team[2]);
    line([b[0],b[1]+6],[c0[0],c0[1]+5],1,team[2]);
    tube(lerp(b,c0,.65),c0,5,team)
   }
   leg(hip,knee,ankle);shoe(9,-12,true);
   const bent=[48,-41+5*smooth(after/.25)];
   leg(hip,bent,[29,-17]);shoe(26,-15,false);
   c.save();c.translate(66,-16);c.rotate(.64-.52*smooth((after-.08)/.39));
   c.scale(-.77,.77);c.beginPath();c.rect(-93,-120,186,123);c.clip();
   if(strips.run)sprite(strips.run[g.side?1:0],512,0,224,224,-110,-120,224,224);
   c.restore()
  })
 }
 function closeScene(g){
  const b=g.ball,a=g.active,s=g.pass,bag=g.cameraCut==='bag',t=g.fieldTime,after=g.state==='result'?g.t:0;
  const ref=bag?295:210,Y=216;
  const release=s?t-s.at:-10,arrive=bag?release-s.duration:t-g.take;
  const has=bag?g.receiving:!!g.pick;
  const distance=bag?Math.hypot(b.x-s.pocket.x,b.y-s.pocket.y):Math.hypot(a.x-b.x,a.y-b.y);
  const lapse=arrive+after;
  const reach=has?1:bag?smooth(1+arrive/.36):smooth((6.6-distance)/5.65);
  const launch=!bag&&s&&release>-.255;
  const dive=!bag&&(g.dove||a.dive>.02);
  const high=!bag&&(g.takeSpot?.h??g.target?.h??b.h)>1.18;
  const tagging=bag&&g.tagRunner&&has&&(lapse>.14||after>.05);
  const f=bag&&!tagging?-1:1;
  let name,i,ax=112,ay=190,scale=.94,w=224,point,hold=has;
  c.drawImage(grassField,0,0,W,H);bleachers(g,true);
  if(s?.homeTag){
   const r=g.runners[0],left=(4-r.pos)*27.43;
   const toe=230+Math.max(-.27,left-r.spd*after)*43;
   line([232,217],[479,171],2,white);line([0,174],[232,217],2,white);
   poly(ink,201,203,249,203,249,217,225,228,201,217);
   poly(white,203,205,247,205,247,215,225,225,203,215);
   shadow(165,213,49);
   const reach=smooth((t-.12)/.26);
   const shoulder=[175+5*reach,131];
   c.save();c.beginPath();c.moveTo(0,0);c.lineTo(190,0);c.lineTo(190,114);
   c.lineTo(shoulder[0]-1,132);c.lineTo(shoulder[0]+2,148);c.lineTo(260,159);
   c.lineTo(260,240);c.lineTo(0,240);c.closePath();c.clip();
   pose('catch',6,155+7*reach,214,.91,1,g.side,112,189);
   c.restore();
   if(left<4.4)slide(g,toe,(4.4-left)/r.spd,after);
   const elbow=[198+5*reach,140+24*reach];
   const palm=[225+10*reach,129+62*reach];
   tube(shoulder,elbow,9,g.side?blue:red);
   tube(elbow,palm,7,[ink,'#0f1733','#16223e','#273956','#476288']);
   tube(lerp(elbow,palm,.64),palm,6,skin);
   glove(...palm,1,1,reach,true);
   if(has)comic(...palm,(after+arrive)/.22,27,1);
   return ()=>palm
  }
  if(bag){
   line([ref-246,270],[ref+211,174],2,white);
   if(s.base===4){
    poly(ink,ref-25,205,ref+25,205,ref+25,217,ref,228,ref-25,217);
    poly(white,ref-23,207,ref+23,207,ref+23,216,ref,225,ref-23,216)
   }else{
   poly(ink,ref-23,216,ref,207,ref+24,213,ref+24,220,ref,229,ref-23,222);
   poly(ice[2],ref-22,214,ref+23,213,ref+23,219,ref,227,ref-22,221);
   poly(white,ref-22,214,ref,206,ref+23,213,ref,222);
   }
   const r=g.runners.find(r=>r.appeal&&r.start===s.base||!r.cleared&&g.tagPlay&&r.start===s.base&&r.pos>r.start)||g.runners.find(r=>r.pos>=s.base-1&&r.pos<s.base&&r.to>=s.base)||g.runners.find(r=>r.tag===s.base);
   if(r){
    const left=Math.abs(s.base-r.pos)*27.43-r.spd*(after+(r.pos===s.base&&r.touch&&r.tag===s.base?t-r.touch:0));
    const rx=ref+64+(tagging?Math.max(.73,left):left)*55;
    if((g.stealPlay||g.tagPlay||g.tagRunner)&&left<3.1){
     const stop=g.tagRunner?Math.min(.72,Math.max(.17,left)):-.13;
     const heel=ref+Math.max(left,stop)*55;
     slide(g,heel,(3.1-left)/r.spd,after)
    }else if(rx>-100&&rx<570){
     const stride=Math.abs(left)<.42?3:1+Math.floor(Math.abs(27.43-left)*2.25)%8;
     shadow(rx,212,28);pose('run',stride,rx,216,.73,-1,g.side,112,191);
     dust(rx+29,213,((t+after)*5)%1,1)
    }
   }
  }
  if(launch){
   // The last held frame is the actual wind-back. The first free frame
   // continues through the release, before the follow-through.
   name='throw';i=release<-.198?5:release<-.131?6:release<-.07?7:release<0?8:release<.048?9:10;
   point=[[112,86],[37,102],[69,49],[76,48],[178,128],[162,148]][i-5];
   hold=false
  }else if(bag||high){
   name='bag';i=has?(lapse<.13?6:lapse<.18?4:3):[1,2,3,4,5][Math.min(4,Math.floor(reach*5))];
   const anchors=[104,96,84,63,33,32,32];
   if(tagging)i=(s.base-g.tagRunner.pos)*27.43<1.8?4:3;
   ax=tagging?(i===4?59:68):bag?anchors[i]:109;
   scale=bag?.83:.94;
   point=[[137,81],[138,87],[147,78],[154,70],[161,80],[188,80],[190,83]][i];
   if(i===5)w=197;
  }else if(dive&&(!has||lapse<.29)){
   name='dive';i=has?lapse<.08?6:8:Math.min(6,2+Math.floor(reach*5));
   point=[[0,0],[0,0],[144,109],[159,111],[185,100],[184,113],[190,177],[190,177],[190,173]][i]
  }else{
   name='scoop';
   i=has?(lapse<.045?4:lapse<.11?6:lapse<.18?7:8):reach<.22?1:reach<.46?2:reach<.82?3:4;
   point=[[135,82],[146,81],[154,87],[170,111],[169,179],[171,179],[169,176],[174,155],[151,111]][i];
   if(i===3)w=198;
   if(i===4&&!has)i=6
  }
  const palm=[ref+(point[0]-ax)*scale*f,Y+(point[1]-ay)*scale];
  const pocket=bag?[ref-(190-32)*scale,Y+(83-190)*scale]:high?[ref+81*.94,Y-107*.94]:dive?[ref+78*.94,Y-13*.94]:[ref+57*.94,Y-12*.94];
  shadow(bag?ref+f*52:ref,Y,bag?71:52);
  // Keep the wind-up hand attached through the release and wrist snap.
  const whip=launch&&release>=-.069&&release<.029;
  if(whip&&strips.throw){
   local(ref-112*scale,Y-190*scale,scale,1,()=>{
    c.save();c.beginPath();c.rect(0,98,224,126);c.rect(98,0,126,98);c.clip();
    sprite(strips.throw[g.side?1:0],2048,0,224,224,0,0,224,224);c.restore();
    const q=clamp((release+.069)/.069,0,1),snap=clamp(release/.029,0,1);
    const shoulder=[101+6*q,85],a=-2.81+2.10*q+.98*snap;
    const elbow=[shoulder[0]+21*Math.cos(a),85+21*Math.sin(a)];
    const angle=-1.85+.99*q*q+1.48*snap,dx=Math.cos(angle),dy=Math.sin(angle);
    const hand=[elbow[0]+33*dx,elbow[1]+33*dy];
    tube(shoulder,lerp(shoulder,elbow,.65),8,g.side?blue:red);
    tube(lerp(shoulder,elbow,.65),elbow,6,[ink,'#302441','#28324b','#444461','#686890']);
    tube(elbow,lerp(elbow,hand,.36),5,skin);tube(lerp(elbow,hand,.34),lerp(elbow,hand,.87),4,skin);
    c.save();c.translate(...hand);c.rotate(angle+1.85);
    sprite(strips.throw[g.side?1:0],2048+67,40,18,20,-9,-7,18,20);
    if(release<0)ball(0,0,5,t*12);
    else {oval(0,0,5,5,skin[2]);for(let k=-1;k<=1;k++)line([k*3,1],[k*4,-5],1,skin[3])}
    c.restore()
   })
  }else pose(name,i,ref,Y,scale,f,g.side,ax,ay,w);
  if(dive)dust(ref-45,Y,has?lapse*2.9:reach*.23,-1);
  if(launch)dust(ref-49,Y,(release+.09)*5,-1);
  if(!has){
   const remain=bag?distance:Math.max(0,distance-(dive?1.88:.91));
   const gap=(bag?pocket[0]-14:466-pocket[0])*(1-Math.exp(-remain*(bag?.35:.41)));
   const x=pocket[0]+gap*(bag?-1:1),y=mix(Y-b.h*62,pocket[1],smooth(1-remain/2.75))-Math.min(18,remain*3);
   oval(x,Y+2,7,2,'#321a3066');ball(x,y,6,t*21)
  }else if(launch){
   if(release<0){
    if(i<=6)ball(...palm,5,t*12)
   }else{
    const u=release/.09,X=ref+31+u*154,H=Y-135+u*11;
    if(prefs.particles)for(let j=0;j<4;j++)line([X-9,H-3+2*j],[X-24-u*18,H+3*j],0,j%2?white:sun);
    ball(X,H,6,t*25)
   }
  }else if(tagging){
   if(g.state==='result')comic(...palm,after/.18,30,1)
  }else if(hold){
   if(lapse<.095)ball(palm[0],palm[1],Math.max(2,6-lapse*46),t*11);
   comic(...palm,lapse/.155,30,1);dust(ref-32,Y,lapse/.32,-1)
  }
  windowShot(g);return ()=>palm
 }
 // Paint field markings once in world coordinates, so individual flecks
 // of turf and clay stay in the same place while the camera tracks play.
 const wallSeats=[];
 function park(){
  const layer=sheet(1760,850,2);c=layer.getContext('2d');seed=341;
  const m=(x,y)=>[880+6.2*x,620-3.596*y];
  rect(0,0,1760,850,'#147751');
  for(let i=-30;i<29;i++){
   const x=i*8;
   poly(i%2?'#198654':'#147856',...m(x-27,-65),...m(x-19,-65),...m(x+86,175),...m(x+78,175))
  }
  for(let i=0;i<31000;i++)rect(random()*1760,120+random()*730,1+random()*2,1,i%3?'#acd86629':'#031e3d33');
  const ground=bases.map(p=>m(...p));
  const arc=[];
  for(let i=-17;i<=17;i++){const a=i*.052;arc.push(...m(Math.sin(a)*32,17+Math.cos(a)*32))}
  poly('#b3593e',...arc,...ground[1],...ground[0],...ground[3]);
  poly('#d88a53',...arc,...ground[1],...ground[0],...ground[3]);
  poly('#258957',...ground.flat());
  for(let i=0;i<4;i++){
   const a=ground[i],b=ground[i+1];
   line(a,b,9,'#ba6541');line(a,b,7,'#e0995a');dirt(...a,19,11,66);
   for(let j=0;j<260;j++){
    let [x,y]=lerp(a,b,random());rect(x+random()*10-5,y+random()*13-6,2,1,j%2?'#ffc472':'#a7553c')
   }
  }
  for(let i=0;i<1100;i++){
   let a=(random()-.5)*1.54,r=30-random()*5;
   rect(...m(Math.sin(a)*r,17+Math.cos(a)*r),2,1,i%2?'#ffb362':'#ad543c')
  }
  dirt(...m(0,18.44),17,10,70);rect(875,552,11,2,white);
  for(let i of [-1,1]){
   line(ground[0],m(i*73,73),0,white);
   line(m(i*24,15),m(i*31,22),0,white);
   line(m(i*24,15),m(i*22,17),0,white);
   const [x,y]=m(i*14,-2);
   for(let k=0;k<44;k++)rect(x+10*Math.cos(k*.15),y+6*Math.sin(k*.15),2,1,white);
   rect(880+i*10-4,613,8,14,white);rect(880+i*10-3,614,6,12,'#b7623c')
  }
  for(let [x,y] of ground){
   poly(ice[0],x-5,y+1,x,y-2,x+5,y+1,x,y+5);poly(white,x-5,y,x,y-3,x+5,y,x,y+3)
  }
  for(let x=0;x<1760;x++){
   const v=(x-880)/6.2;
   let lo=0,hi=1.02;
   for(let i=0;i<12;i++){const a=(lo+hi)/2;if(Physics.fence(a)*Math.sin(a)<Math.abs(v))lo=a;else hi=a}
   const y=round(m(0,Physics.fence(lo)*Math.cos(lo))[1]);
   if(x%7===0&&x%81>9)wallSeats.push([x,y-27]);
   rect(x,0,1,y,night);rect(x,y-20,1,20,x%37?'#18406a':ink);rect(x,y-3,1,3,'#102742');rect(x,y-20,1,2,sun);
   for(let i=0;i<3;i++){
    const h=y-22-28*i;rect(x,h-1,1,2,'#49719e');rect(x,h-4,1,2,'#0a132e');
    if(x%4||x%81<8)continue;
    for(let j=0;j<5;j++){
     const yy=h-8-4*j+round(random());
     rect(x,yy,3,2,[red[2],sun,ice[2],blue[2],mint][Math.floor(random()*5)]);rect(x+1,yy-1,1,1,skin[3])
    }
   }
  }
  rect(822,100,116,63,ink);rect(825,103,110,57,'#285675');rect(828,106,104,51,'#092535');
  for(let j=0;j<2;j++){rect(839,115+j*17,15,9,j?red[2]:blue[2]);rect(862,119+j*17,31,1,ice[1])}
  number(121,869,170,white);
  c=ctx;return layer
 }
 const fieldMap=park();
 // Hand and cleat are the leading anchors in the two slide sequences.
 // Runners reach the bag on the same tick used for the safe/out call.
 function slideRun(g,r,x,y,s,dir,after){
  const a=r.slide,age=g.fieldTime+after-a.at;
  const gap=Math.max(0,Math.abs(r.pos-a.base)*27.43);
  const u=clamp(1-gap/a.length,0,1);
  const rest=a.touch!=null?g.fieldTime+after-a.touch:r.out||g.state==='result'?after:0;
  let frame=Math.min(5,Math.floor(6*u));
  if(rest>.35)frame=7;else if(rest>.13)frame=6;
  else if(after>0)frame=Math.min(5,frame+Math.floor(after*10));
  if(a.back)frame+=8;
  const face=r.player||g.batter,scale=s*(.84+.16*face.tall),lift=frame===10?9:0;
  const anchor=frame===8?157:frame===9?191:frame===0?175:frame===1?199:202;
  const skew=((a.base===2||a.base===3)?-.1:.1)*(a.back?-1:1);
  const t=frame%8;
  shadow(x-dir*72*scale,y,scale*(t<2?57:88));
  local(x,y,scale,dir,()=>{
   c.transform(1,skew,0,1,0,0);
   c.drawImage(strips.slide[g.side?1:0],frame%4*256,(frame>>2)*224,224,224,-anchor,-198-lift,224,224);
   if(t>1){
    const amount=prefs.particles/100;
    for(let k=0;k<36*amount;k++){
     const v=clamp((age-.08-(k%9)*.035)/.53,0,1);
     if(v===0||v===1)continue;
     const px=-13-(k*43%108)-v*(k%5*16+34),py=-4-v*(1-v)*(54+(k*17%120));
     const size=(1-v)*(k%4+2);
     rect(px,py,size*1.85,size,['#ffce82','#ffe0ac','#e69152','#934c36'][k%4])
    }
    for(let j=0;j<7*amount;j++){
     const v=clamp((age-.08-j*.055)/.45,0,1);
     if(v===0||v===1)continue;
     c.save();c.globalAlpha=.57*(1-v);
     oval(-60-j*13-36*v,-5-v*27,13+v*21,5+v*14,'#ffcc89');c.restore()
    }
   }
  })
 }
 // A force removes the runner from the live base order immediately,
 // but he still has momentum as the infielder turns the double play.
 function exitingRunner(g,r,ground,zoom,after){
  const elapsed=Math.max(0,g.fieldTime+after-r.outAt);
  const n=r.deadBase??r.tag??r.start;
  const dest=r.appeal?r.start:n;
  const dir=dest>r.pos?1:-1;
  const ahead=Math.abs(dest-r.pos)*27.43;

  const brake=clamp(elapsed/.83,0,1);
  const travel=Math.min(ahead,r.spd*.83*(brake-.5*brake*brake));
  const pos=r.pos+dir*travel/27.43;
  const j=Math.min(3,Math.max(0,Math.floor(pos))),[x,y]=lerp(ground[j],ground[j+1],pos-j);
  if(r.slide){

   const lead=r.slide.base;
   const sign=r.slide.back?(lead===3?-1:1):lead===4||lead===1?1:-1;
   const actor={...r,pos:r.pos+dir*Math.min(ahead,elapsed*r.spd)/27.43,
    slide:{...r.slide,touch:r.slide.touch??r.outAt+ahead/r.spd}};
   const i=clamp(Math.floor(actor.pos),0,3),pt=lerp(ground[i],ground[i+1],actor.pos-i);
   slideRun(g,actor,...pt,.21*zoom,sign,after);return
  }
  const heading=(j===0||j===3?1:-1)*dir;
  const off=smooth((elapsed-.51)/.69);
  const slow=brake<.91&&travel<ahead;
  const run=slow?pos*27.43:off>0&&off<1?off*2:0;
  const px=x-heading*off*9*zoom,py=y+off*6*zoom;
  const k=run?1+Math.floor(Math.abs(run)*2.25)%8:0;
  shadow(px,py,9*zoom);
  pose('run',k,px,py,.19*zoom*r.player.build,off>.11?-heading:heading,g.side,114,194,224,.19*zoom*r.player.tall);
  if(elapsed<.35&&prefs.particles)local(px,py,.33*zoom,heading,()=>dust(-6,0,elapsed/.35,-1))
 }
 function turnTwo(g,a,x,y,s,t){
  const pivot=g.pivot,age=t-pivot.at;
  const dir=-Math.sign(Math.sin(pivot.angle))||1;
  const out=g.pass?.angle??a.dir;
  const aim=Math.sign(Math.sin(out))||1;
  const size=s*a.player.build,height=s*a.player.tall;
  const left=g.pass?g.pass.at-t:1;
  if(age<.063&&!pivot.carry&&!pivot.tag){
   if(Math.abs(Math.sin(pivot.angle))>.52){
    shadow(x,y,45*s);pose('bag',6,x,y,size,dir,g.side,112,190,224,height)
   }else guard(a,x,y,s,Math.cos(pivot.angle)>0,0,3,0,0,0,0,3);
   return
  }
  if(age<.145||!g.pass){
   const cel=fielderCel(strips.defense[a.player.team?0:1],age<.094?6:24,a.player);
   shadow(x,y,46*s);
   cast(cel,0,0,144,144,x,y,72,136,1.28*size,1.28*height,aim);
   local(x,y,1,aim,()=>c.drawImage(cel,-72*1.28*size,-136*1.28*height,144*1.28*size,144*1.28*height));return
  }
  const plant=pulse(age,.13,.097,.016,.08);
  const sign=left>0?aim:Math.sign(Math.sin(out))||1;

  if(Math.abs(Math.sin(out))<.71){
   const stage=left>.132?2:left>.068?3:left>.02?4:left>-.05?5:left>-.115?6:8;
   return guard(a,x,y-plant*8*s,s,Math.cos(out)<=0,0,3,0,0,0,0,0,stage)
  }
  const frame=left>.164?5:left>.118?6:left>.074?7:left>0?8:left>-.081?9:10;
  shadow(x,y,50*s);
  pose('throw',frame,x,y-plant*9*s,size,sign,g.side,112,190,224,height);
  if(t-pivot.at<.45)local(x,y,s*.85,aim,()=>dust(-6,0,(age-.16)/.29,-1))
 }
 function runnerOnField(g,r,ground,zoom,after){
  if(r.outAt!=null)return exitingRunner(g,r,ground,zoom,after);
  if(r.out&&!r.slide)return;
  const pos=r.pos,j=Math.min(3,Math.max(0,Math.floor(pos)));
  const [x,y]=lerp(ground[j],ground[j+1],pos-j);
  if(r.slide&&(r.back||r.to===r.slide.base||r.out||g.picking)){
   const i=r.slide.base,dir=r.slide.back?(i===3?-1:1):(i===1||i===4?1:-1);
   slideRun(g,r,x,y,.21*zoom,dir,after);return
  }
  if(r.to===4&&pos===4&&!r.out&&!r.back&&r.touch!=null){
   const u=clamp((g.fieldTime+after-r.touch)/1.07,0,1);
   const step=r.spd*1.07*u*(1-.5*u);
   const [px,py]=lerp(ground[3],ground[4],1+step/27.43);
   mini(px,py,g.side,u<1?109.72+step:0,1,-1,9+r.start,null,.19*zoom);return
  }
  const cross=g.playBase===1&&r.start===0&&!r.back&&r.to===1;
  const remaining=Math.max(0,1-pos)*27.43/r.spd;
  const coast=cross?clamp(after-remaining+(r.touch!=null?g.fieldTime-r.touch:0),0,.74):0;
  const through=cross?(Math.min(after,remaining)+coast*(1-.38*coast))*r.spd/27.43:0;
  const p=cross?lerp(ground[0],ground[1],pos+through):[x,y];
  if(r.box){
   const shift=r.box*(1-smooth(pos/.29))*(ground[1][0]-ground[0][0])/19.396;
   p[0]+=shift;p[1]-=Math.abs(shift)*.42*.58
  }
  const moving=!g.caught&&!r.waiting&&coast<.74&&(Math.abs(r.pos-r.to)>.00001||coast>0);
  const stride=(pos+through)*27.43;
  const dir=cross?1:(j===0||j===3?1:-1)*(r.back||g.picking?-1:1);
  mini(...p,g.side,moving?stride:0,dir,-1,9+r.start,null,.19*zoom);
  if(moving&&prefs.particles&&(!after||cross))local(p[0],p[1],zoom*.33,dir,()=>dust(-6,0,stride*.57%1,-1))
 }
 function wide(g){
  const b=g.ball,t=g.fieldTime;
  const deep=g.defenseReview&&!g.baseReview&&g.landing?.y>55;
  const track=g.nearPlay&&!g.defenseReview&&prefs.cinema;
  const overview=g.follow.deep&&!g.defenseReview&&!track;
  const centerX=g.award?0:track?g.follow.x:g.defenseReview?0:b.x*.78;
  const centerY=g.award?16.4:track?g.follow.y:g.defenseReview?(deep?44:17):overview?b.y*.91+4+b.h*.72:b.y*.84+4;
  const scale=g.award?7.35:track?g.follow.zoom:g.defenseReview?(deep?3.08:6.55):clamp(6.2-b.h*.065,3.4,6.2);
  const project=(x,y,h=0)=>[240+(x-centerX)*scale,167-(y-centerY)*scale*.58-h*scale*.72];
  // Enlarge the characters for readability, and project the endpoints
  // of a throw into the enlarged glove and release hand. Never bend
  // an errant throw or the ball passing a missing receiver into a glove.
  const gloveTarget=g.expectedGlove;
  // Art is enlarged relative to the park. Project only the last approach
  // onto the palm. Keep the actual field coordinates for misses and rulings.
  const actor=g.active;
  const z=scale/6.2,[ox,oy]=project(0,0);
  const zoom=deep?.76:Math.pow(z,.82);
  function pocket(a,high){
   const [px,py]=project(a.x,a.y);
   const size=(.188+clamp((py-150)*.00021,-.021,.025))*zoom*1.28;
   return [px+(high?15:3)*size*a.player.build,py-(high?121:10)*size*a.player.tall]
  }
  const projectCatch=track&&g.follow.deep&&!g.pick&&actor?.i>=6&&!actor.dive&&!g.missBase;
  const gap=projectCatch?Math.hypot(b.x-actor.x,b.y-actor.y):Infinity;
  const fly=b.h>1.1&&b.vh<0;
  const inRange=.91+((actor?.player.glove??80)-80)*.005;
  const reach=projectCatch&&fly?smooth((12-gap)/10.75)*smooth((8-b.h)/4):
   projectCatch&&b.h<=1.1?smooth((1.62-gap)/(1.62-inRange)):0;
  let layer;
  const pt=(x,y,h=0,flight=false)=>{
   const at=project(x,y,h),s=g.pass;
   if(flight&&layer){
    const align=(hand,anchor,weight)=>{
     if(!hand||!weight)return;
     const v=project(anchor.x,anchor.y,anchor.h);
     at[0]+=(hand[0]-v[0])*weight;at[1]+=(hand[1]-v[1])*weight
    };
    if(s?.released){
     const dx=s.pocket.x-s.start.x,dy=s.pocket.y-s.start.y;
     const q=clamp(((x-s.start.x)*dx+(y-s.start.y)*dy)/(dx*dx+dy*dy||1),0,1);
     align(layer.from,s.start,(1-q)**2);
     if(!s.wild)align(layer.to,s.pocket,q**3)
    }else if(layer.near)align(layer.near,b,layer.weight*smooth(1-Math.hypot(x-b.x,y-b.y)/4));
    return at
   }
   if(flight&&reach){
    const palm=pocket(actor,fly),center=project(b.x,b.y,b.h);
    const hi=fly?Math.max(0,b.h-2.05):0;
    // Keep lateral distance on a ball passing beside a player's reach.
    const offset=clamp((gap-inRange)/3,0,1);
    const w=reach*smooth(1-Math.hypot(b.x-x,b.y-y)/5);
    at[0]+=(palm[0]-center[0])*w*(1-offset);
    at[1]+=(palm[1]-center[1]-hi*scale*.74)*w
   }
   if(!flight||!s?.released||!g.nearPlay||s.wild)return at;
   const u=s.pocket.x-s.start.x,v=s.pocket.y-s.start.y;
   const q=clamp(((x-s.start.x)*u+(y-s.start.y)*v)/(u*u+v*v||1),0,1);
   const fx=Math.sin(s.angle),z=Math.pow(scale/6.2,.82);
   const shift=(a,anchor,dx,dy,weight)=>{
    if(!a||!weight)return;
    const [px,py]=a===gloveTarget?project(...s.end):project(a.x,a.y),[tx,ty]=project(anchor.x,anchor.y,anchor.h);
    const size=(.188+clamp((py-150)*.00021,-.021,.025))*z;
    at[0]+=weight*(px+dx*size*a.player.build-tx);
    at[1]+=weight*(py+dy*size*a.player.tall-ty)
   };
   if(Math.abs(fx)>.7)shift(s.thrower,s.start,Math.sign(fx)*59,-86,1-q);
   else if(g.follow.deep)shift(s.thrower,s.start,-32,-126,Math.max(0,1-q*3));
   if(gloveTarget){
    const lateral=Math.abs(fx)>.52;
    if(!lateral&&g.follow.deep&&Math.cos(s.angle)<0)shift(gloveTarget,s.pocket,-31,-156,q*q);
    else shift(gloveTarget,s.pocket,lateral?-Math.sign(fx)*(s.base===1&&!g.picking&&!g.cut?128:74):-2,lateral?-116:-97,q)
   }
   return at
  };

  c.imageSmoothingEnabled=true;rect(0,0,480,270,night);
  c.drawImage(fieldMap,ox-880*z,oy-620*z,1760*z,850*z);
  const ground=bases.map(p=>pt(...p));
  const [xx,yy]=[ox+z*28,oy-z*505];
  for(let j=0;j<2;j++)local(xx,yy+j*z*17,z,1,()=>number(g.score[j],0,0,j?white:sun));
  // The distant stands follow the curve of the warning track.
  for(let k=0;k<wallSeats.length;k++){
   const [u,v]=wallSeats[k],x=ox+(u-880)*z,y=oy+(v-620)*z;
   if(x< -9||x>489||y<0||y>350||u>820&&u<940)continue;
   for(let row=0;row<3;row++)fan(7*k+row*23,x,y-row*28*z,.47*z,g.time,energy(g))
  }
  const after=g.state==='result'?g.t:0;
  const fielder=(a)=>{
   if(!a)return;
   const [x,y]=pt(a.x,a.y);
   const facing=a===g.pick&&g.pass?g.pass.end[0]-a.x:b.x-a.x;
   const s=(.188+clamp((y-150)*.00021,-.021,.025))*zoom;
   const air=g.follow.deep&&a===g.active&&a.i>=6&&!g.missBase;
   const elapsed=g.time-(g.caughtAt??g.time);
   const gap=Math.hypot(a.x-b.x,a.y-b.y);
   if(air&&!g.pick&&a.dive<=0&&gap<8.5&&b.h<6.2&&fly){
    const ready=gap<4.8||b.h<3.25;
    guard(a,x,y,s,true,0,4,0,0,3,0,ready?4:3)
   }else if(air&&!g.pick&&a.dive<=0&&a.run&&gap>1.56&&gap<5.1&&b.h<=1.1){
    const facing=Math.sin(a.dir);
    const run=1+Math.floor(a.travel*2.25)%8;
    if(Math.abs(facing)>.69){
     shadow(x,y,47*s);
     pose('sprint',run,x,y,s*a.player.build,Math.sign(facing),g.side,112,190,224,s*a.player.tall)
    }else guard(a,x,y,s,Math.cos(a.dir)<0,0,3,0,0,0,run);
   }else if(air&&g.pick&&!g.dove&&(!g.pass||g.pass.at-t>.25)){
    const k=g.takeSpot.h>1.08?(elapsed<.085?11:elapsed<.16?10:6):elapsed<.072?4:elapsed<.16?5:6;
    const cel=fielderCel(strips.defense[a.player.team?0:1],k,a.player);
    const sx=s*1.28*a.player.build,sy=s*1.28*a.player.tall;
    shadow(x,y,49*s);cast(cel,0,0,144,144,x,y,72,136,sx,sy);
    c.drawImage(cel,x-72*sx,y-136*sy,144*sx,144*sy)
   }else if(g.pivot?.fielder===a&&a===g.pick&&g.pass&&t-g.pivot.at>=0&&t-g.pass.at<.16&&!g.receiving){
    turnTwo(g,a,x,y,s,t)
   }else if(g.carry&&a===g.pick&&t>=g.carry.ready){
    const face=Math.sign(Math.sin(a.dir))||1;
    const frame=a.run?1+Math.floor(a.travel*2.25)%8:0;
    shadow(x,y,46*s);
    if(a.run){
     pose('sprint',frame,x,y,s*a.player.build,face,g.side,112,190,224,s*a.player.tall);
     local(x,y,.36*zoom,face,()=>dust(-4,0,a.travel*.45%1,-1))
    }else{
     const reach=g.tagRunner?4:6;
     const cel=fielderCel(strips.defense[a.player.team?0:1],reach,a.player);
     c.drawImage(cel,x-72*s*1.28,y-136*s*1.28,144*s*1.28,144*s*1.28)
    }
   }else if(g.receiving&&a===g.receiver&&g.tagRunner&&g.pass?.receivedAt!=null&&(g.tagAge+after<g.tagDelay||Math.abs(g.tagRunner.pos-g.playBase)*27.43>1.65)){
    // Secure the catch before taking the glove down for a tag.
    const dir=-Math.sign(Math.sin(g.pass.angle))||1;
    const dt=t+after-g.pass.receivedAt;
    shadow(x,y,48*s);
    if(dt<g.tagDelay*.52)pose('bag',6,x,y,s*a.player.build,dir,g.side,112,190,224,s*a.player.tall);
    else if(Math.abs(g.tagRunner.pos-g.playBase)*27.43>2.65){
     const cel=fielderCel(strips.defense[a.player.team?0:1],6,a.player);
     c.drawImage(cel,x-72*s*1.28,y-136*s*1.28,144*s*1.28,144*s*1.28)
    }else pose('scoop',3,x,y,s,dir,g.side,112,190,195)
   }else if(g.receiving&&a===g.receiver&&g.tagRunner){
    const back=g.picking||g.tagRunner.back||g.tagRunner.slide?.back;
    const dir=back?(g.playBase===3?1:-1):g.playBase===1||g.playBase===4?-1:1;
    shadow(x,y,48*s);pose('scoop',4,x,y,s,dir,g.side,112,190)
   }else mini(x,y,1-g.side,a.run?a.travel:0,Math.sign(facing)||1,a===g.active&&Math.hypot(b.x-a.x,b.y-a.y)<5?1:0,a.i,a,s);
  };
  const base=g.playBase||(g.queue>0?g.queue:g.suggestion);
  const plays=g.nearPlay&&base&&ground[base];
  if(plays){
   const [x,y]=plays;
   const v=g.receiving&&g.playBase===base;
   const safe=g.runners.some(r=>r.tag===base&&!r.out);
   const ready=plays&&(g.carry?g.carry.touch!=null:g.pass?g.atBag(g.pass):false);
   const color=safe?mint:v?sun:ready?'#66e9ff':'#fff5ce';
   c.save();c.globalAlpha=v?.86:.48;c.strokeStyle=color;c.lineWidth=1.2*z;
   c.beginPath();c.ellipse(x,y,9*z,4.6*z,0,0,2*pi);c.stroke();c.restore()
  }
  const actors=[];
  for(const a of g.f)if(a)actors.push({depth:a.y,paint:()=>fielder(a)});
  for(const r of g.drawRunners){
   const j=Math.max(0,Math.min(3,Math.floor(r.pos)));
   const depth=mix(bases[j][1],bases[j+1][1],r.pos-j)+(g.playBase===1&&!r.start&&after?Math.min(after*r.spd,Math.max(0,(1-r.pos)*27.43)+2)*.707:0);
   actors.push({depth:depth-.19,paint:()=>runnerOnField(g,r,ground,zoom,after)})
  }
  actors.sort((a,b)=>b.depth-a.depth);
  if(rig?.ok())layer=rig.field(c,g,resolution,project,zoom,dust);
  else for(const a of actors)a.paint();
  if(g.nearPlay){
   const t0=t+after;
   if(g.receiving&&g.tagRunner&&g.receiver){
    const r=g.tagRunner,base=g.playBase;
    const gap=Math.abs(base-r.pos)*27.43;
    if(!r.deadBase&&gap<.82&&g.state==='result'&&g.t<.27&&g.label!=='귀루 성공'&&!g.label.includes('성공')){
     const bag=ground[base],side=ground[g.picking||r.slide?.back?Math.min(base+1,4):base-1];
     const [x,y]=lerp(bag,side,gap/27.43);
     comic(x,y-3*zoom,g.t/.27,10*zoom)
    }
   }
   if(g.pivot&&t0-g.pivot.at<.34&&!g.pivot.relay){
    const age=t0-g.pivot.at,bag=ground[g.pivot.base];
    const [px,py]=bag;
    if(age>=0){
     local(px,py,.51*zoom,1,()=>{dust(0,0,age/.34,-1);dust(0,0,age/.34,1)});
     comic(px,py,age/.23,13*zoom)
    }
   }
   const pocketAge=g.follow.deep&&g.pick?.i>=6&&g.caughtAt!=null?g.time-g.caughtAt:t0-g.take;
   if(g.pick&&g.takeSpot&&pocketAge<.18){
    let [x,y]=pt(g.takeSpot.x,g.takeSpot.y,g.takeSpot.h);
    if(layer?.held)[x,y]=layer.held;
    else if(g.pivot?.relay&&g.pivot.fielder===g.pick){
     const f=g.pick,[px,py]=project(f.x,f.y);
     const size=(.188+clamp((py-150)*.00021,-.021,.025))*zoom;
     const lateral=Math.abs(Math.sin(g.pivot.angle))>.52;
     x=px+(lateral?-Math.sign(Math.sin(g.pivot.angle))*74:-31)*size*f.player.build;
     y=py-(lateral?116:156)*size*f.player.tall
    }else if(track&&g.follow.deep&&g.pick.i>=6&&!g.dove)[x,y]=pocket(g.pick,g.takeSpot.h>1.08);
    comic(x,y,pocketAge/.18,10*zoom,1)
   }
   if(g.pass?.released&&t0-g.pass.at<.13){
    comic(...pt(g.pass.start.x,g.pass.start.y,g.pass.start.h,true),(t0-g.pass.at)/.13,8*zoom)
   }
   const contact=g.carry?.touch??g.pass?.receivedAt;
   if(contact!=null&&t0-contact<.4){
    const [x,y]=ground[g.playBase];
    const u=(t0-contact)/.4;
    local(x,y,zoom*.49,1,()=>{dust(0,0,u,1);dust(0,0,u,-1)});
    const spot=g.carry?[x,y]:pt(b.x,b.y,b.h,true);
    comic(...spot,u*1.6,13*zoom,1)
   }
  }
  if(!g.pick||g.pass?.released&&!g.receiving)oval(...pt(b.x,b.y),6,1.7,'#0c1727db');
  return pt
 }
 // Side camera, looking down the line. Keep an eye on the runner
 // without moving the strike zone while the pitch is live.
 function leadShot(g){
  if(!g.leadBase||!['ready','wind','pitch','receive'].includes(g.state))return;
  const x=g.hand>0?345:9,y=86;
  const clock=g.time,r=g.steal,hot=g.jumpCue;
  const edge=r?sun:hot?mint:ice[1];
  c.save();c.translate(x,y);rect(-2,-2,130,84,ink);rect(-1,-1,128,82,edge);
  c.beginPath();c.rect(0,0,126,80);c.clip();
  rect(0,0,126,80,night);c.drawImage(skyline,492,184,936,168,0,10,126,24);
  rect(0,34,126,19,'#27a473');rect(0,52,126,32,'#d68249');
  for(let i=0;i<56;i++)rect((i*61+256-(r?g.stealDistance*4:0))%126,53+i*11%26,2,1,i%3?'#994a39':'#ffbc6b');
  line([0,66],[126,60],1,white);
  poly(ice[2],5,64,16,59,26,63,17,69,5,67);poly(white,5,64,16,59,26,62,17,66);
  const rx=26+leadDistance(g)*3.4;
  shadow(rx,66,14);shadow(15,57,10);
  const first=g.f[g.leadBase===1?2:g.leadBase===2?4:5];prePitch(g,first,14,57,.253);
  pose('run',r||g.t>.12&&leadDistance(g)<g.lead?1+Math.floor(leadDistance(g)*2.25)%8:g.state==='wind'&&g.t>.4||g.state==='pitch'?1:0,rx,67,.315,1,g.side,112,192);
  if(r)dust(rx-5,66,clock*5%1,-1);
  rect(0,0,126,13,'#08152e');rect(0,69,126,11,'#08152e');
  rect(3,72,120,4,'#38405c');
  if(!r){
   if(g.state==='wind'){
    rect(46,72,40,4,mint);rect(3+g.t/g.windTime*118,70,3,8,sun)
   }else rect(3,72,9,4,mint)
  }else rect(3,72,120*g.stealDistance/27.43,4,sun);
  c.restore()
 }
 function fireworks(x,y,t,shade,size){
  if(t<0||t>1.18||!prefs.particles)return;
  if(t<.18){line([x,y+62-320*t],[x,y+55-320*t],1,sun);return}
  const u=t-.18;
  for(let j=0;j<44*prefs.particles/100;j++){
   const p=j*2.4,r=size*(j%3?.75:1.08),dx=r*Math.cos(p),dy=r*Math.sin(p);
   const pt=k=>[x+dx*(1-(1-k)**3),y+dy*(1-(1-k)**3)+k*k*29];
   if(u>.67&&j%4<(u-.67)*11)continue;
   line(pt(Math.max(0,u-.079)),pt(u),0,j%2?shade:white);
   if(j%4===0)rect(...pt(u),2,2,sun)
  }
 }
 function victory(g){
  const t=g.t,team=g.side?red:blue;
  // The night sky, skyline and stands pan more slowly than the infield.
  const sky=['#10153c','#221e58','#372671','#57347f','#894693','#e05c84','#ff9166'];
  for(let i=0;i<7;i++)rect(0,i*17,480,18,sky[i]);
  for(let j=0;j<96;j++)rect((j*139)%480,(j*j*7)%99,1,j%3?1:2,'#fff2bf88');
  oval(410-t*3,48,18,'#ffeab5');oval(403-t*3,43,17,sky[2]);
  for(let j=0;j<56;j++){
   const x=j*10-round(t*13),h=10+j*17%39;rect(x,124-h,9,42,'#26204c');
   for(let k=0;k<h-3;k+=4)rect(x+2,126-h+k,2+j%4,1,k%7<3?'#ffa772':'#737ad0')
  }
  for(let j=0;j<8;j++)fireworks(33+j*173%425,26+j*37%64,t-j*.28,[sun,mint,'#ff6979',ice[3]][j%4],29+j*11%23);
  tiers(g,106,165,1.5,t*18);
  rect(0,162,480,21,'#112444');rect(0,161,480,2,sun);
  for(let i=0;i<36;i++){let x=(i*14+540-56*t)%504-12;poly(i%3?mint:white,x,175,x+6,168,x+11,168,x+5,175)}
  rect(0,183,480,38,'#19a075');rect(0,190,480,36,'#16785d');rect(0,205,480,65,'#a64e38');rect(0,208,480,62,'#ec8b4c');
  for(let i=0;i<148;i++)rect((i*71+920-t*106)%493,207+i*7%55,4,1,i%2?'#bf6145':'#ffbe6a');
  const home=240+(1.12-t)*105;
  line([0,226],[480,226],1,white);
  poly(ink,home-29,220,home+29,220,home+29,228,home,240,home-29,228);
  poly(white,home-28,220,home+28,220,home+28,226,home,236,home-28,226);
  for(let i=0;i<3;i++){
   const hx=home+116+i*45,hy=204-i*5;
   const greet=clamp((t-1.02-i*.19)/.44,0,1);
   shadow(hx,hy,20);pose('run',greet>.24&&greet<.8?2:0,hx,hy-48*greet*(1-greet),.49,-1,g.side)
  }
  const x=240+(t-1.12)*79;
  const jump=Math.max(0,Math.sin(pi*clamp((t-.49)/.63,0,1)))*31;
  shadow(x,229,42-.42*jump);
  pose('run',jump>4?3:1+Math.floor(18*t)%8,x,228-jump,.78,1,g.side,112,191);
  if(t>1.08){dust(home,229,(t-1.08)*2.6,-1);comic(home,227,(t-1.08)*3,44)}
  if(prefs.particles)for(let i=0;i<112*prefs.particles/100;i++){
   const cx=(i*71+21*Math.sin(5*t+i)+480)%480,cy=(i*173+t*(62+i%39))%324-48;
   if(Math.abs(cx-x)<30&&cy>96&&cy<198)continue;
   rect(cx,cy,1+Math.abs(Math.sin(t*9+i))*4,2+i%3,[sun,mint,red[3],white][i%4])
  }
  // Cheering foreground, with team scarves and foam sticks.
  for(let i=0;i<19;i++){
   const x=9+i*26,y=260+Math.sin(t*9+i)*6;
   oval(x,y,14,13,ink);oval(x,y-5,11,7,team[1]);rect(x-13,y-3,24,3,team[3]);
   for(const f of [-1,1]){
    const k=x+f*13+Math.sin(t*9+i)*5;
    line([x+f*8,y+8],[k,y-16],3,ink);
    if(i%3)line([k,y-11],[k+4*f,y-25],2,i%2?mint:sun);
    else oval(k,y-14,4,5,skin[2])
   }
  }
 }
 function draw(g,shake){
  if(strips.bat)outfit(g.order);liveGame=g;seed=343;prepare();c.save();
  if(g.field&&shake>.025)c.translate(round(shake*32*(Math.random()-.5)),0);
  g.cameraCut=g.field&&prefs.cinema?(rig?.ok()?'flight':g.focusPlay):'';
  let pr=!g.field?plateScene(g):g.cameraCut&&g.cameraCut!=='flight'?closeScene(g):wide(g);
  if(!g.field&&!g.defenseReview)leadShot(g);
  if(g.state==='result'&&g.label==='홈런')victory(g);
  c.restore();ui.clearRect(0,0,1600,900);
  overlay(ui,g,(x,y,h,flight)=>pr(x,y,h,flight).map(v=>v*10/3),!!rig?.ok())
 }
 draw.rig=rig;draw.ready=loading;
 draw.title=()=>{
  if(strips.bat)outfit([0,1]);liveGame=null;prepare();
  ui.clearRect(0,0,1600,900);
  c.drawImage(plate,0,0,W,H);
  bleachers(null);if(rig?.ok())rig.title(c,resolution);else pose('bat',0,373,271,1.51,-1,0,116,197);
  for(let i=0;i<5;i++)line([236+i*7,129+i*8],[290,136+i*6],0,i%2?sun:white);
  ball(308,148,18,.6);
 };
 return draw
}


