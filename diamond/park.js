'use strict';
function ballpark(T,scene){
 const mesh=(g,m,x,y,z)=>{
  const o=new T.Mesh(g,m);scene.add(o);o.position.set(x,y,z);return o
 };
 let seed=123;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 function texture(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
 }
 const flat=color=>new T.MeshBasicMaterial(typeof color==='string'?{color}:{map:color,side:T.DoubleSide});
 scene.background=texture(4,512,c=>{
  let g=c.createLinearGradient(0,0,0,512);['#243866','#7d79c6','#ffa98c','#ffdc9c','#fff'].forEach((x,i)=>g.addColorStop([0,.12,.22,.28,1][i],x));c.fillStyle=g;c.fillRect(0,0,4,512)
 });
 scene.fog=new T.FogExp2(0xffb5bd,.0018);
 const ground=texture(2048,2048,c=>{
  c.translate(1024,1536);c.scale(10,-10);
  for(let i=-21;i<21;i++){c.fillStyle=i%2?'#25805b':'#309362';c.fillRect(i*5,-55,5,220)}
  c.save();c.rotate(.79);c.globalAlpha=.09;c.fillStyle='#012f3d';for(let i=-20;i<20;i+=2)c.fillRect(i*6,-180,6,360);c.restore();
  function disk(x,y,r,col){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
  const dirt='#b96840';
  c.fillStyle=dirt;c.beginPath();c.arc(0,18,24,0,Math.PI);c.lineTo(-2,-2);c.lineTo(2,-2);c.fill();
  c.save();c.translate(0,19.4);c.rotate(Math.PI/4);c.fillStyle='#338959';c.fillRect(-12.2,-12.2,24.4,24.4);c.restore();
  for(let [x,y] of Physics.bases)disk(x,y,3.6,dirt);
  disk(0,18.44,2.9,dirt);disk(0,0,4.6,dirt);
  for(let i=0;i<300000;i++){c.fillStyle=i%2?'#ffffff10':'#00000012';c.fillRect(rand()*205-102,rand()*203-50,.15,.15)}
 });
 mesh(new T.PlaneGeometry(204.8,204.8),flat(ground),0,0,-51.2).rotation.x=-Math.PI/2;
 const plate=texture(1024,1024,c=>{
  c.fillStyle='#af633e';c.fillRect(0,0,1024,1024);
  for(let i=0;i<155000;i++){c.fillStyle=i%2?'#ffd9a62a':'#32100f24';c.fillRect(rand()*1024,rand()*1024,rand()*5,rand()*4)}
 });
 let patch=mesh(new T.CircleGeometry(4.5,64),flat(plate),0,.004,0);patch.rotation.x=-Math.PI/2;
 for(const [x,y] of [...Physics.bases.slice(1,4),[0,18.44]]){
  const m=mesh(new T.CircleGeometry(x||y>30?3.51:2.87,64),flat(plate),x,.004,-y);m.rotation.x=-Math.PI/2
 }
 const box=new T.BoxGeometry(),white=flat('#fff5dc');
 function cube(x,h,z,w,l,d,m,a=0){let o=mesh(box,m,x,h,z);o.scale.set(w,l,d);o.rotation.y=a;return o}
 for(let i of [-1,1]){
  cube(i*35,.012,-35,.103,.01,99,white,-i*Math.PI/4);
  for(let j of [-1,1]){
   cube(i*.81+j*.59,.014,0,.04,.009,1.85,white);
   cube(i*.81,.014,j*.905,1.2,.009,.04,white)
  }
 }
 cube(0,.03,-18.44,.63,.05,.18,white);
 for(let [x,y] of Physics.bases.slice(1,4)){
  cube(x,.055,-y,.48,.11,.48,flat('#b8a68b'),Math.PI/4);
  cube(x,.119,-y,.47,.028,.47,white,Math.PI/4);
  cube(x,.139,-y,.43,.016,.43,flat('#fffef2'),Math.PI/4);
  for(const i of [-1,1])cube(x+i*.165,.067,-y+i*.165,.142,.059,.016,flat('#173369'),-Math.PI/4);
 }
 cube(0,.026,-.05,.43,.04,.23,white);cube(0,.025,.06,.3,.04,.3,white,.785);
 const wall=texture(2048,128,c=>{
  c.fillStyle='#0b3551';c.fillRect(0,0,2048,128);
  for(let i=0;i<64;i++){c.fillStyle='#031e35';c.fillRect(i*32,0,2,128)}
  c.fillStyle='#ffc14b';c.fillRect(0,0,2048,8);c.font='italic 900 68px Arial';c.textAlign='center';c.fillStyle='#d2fff6';c.fillText('⚡   BADA    //    BASEBALL    CLUB         •         121 M',1024,93)
 });
 const crowd=texture(2048,512,c=>{
  c.fillStyle='#192b51';c.fillRect(0,0,2048,512);
  for(let j=0;j<26;j++)for(let i=0;i<154;i++){
   if(i%24<2){c.fillStyle='#66738d';c.fillRect(i*13.4,j*20,14,16);continue}
   let x=i*13.4+rand()*4,y=j*20+rand()*6;
   c.fillStyle=['#132440','#63b9df','#c6d6ff','#f28b57','#fdf0cb','#296297','#ffbb45','#ed586d'][Math.floor(rand()*8)];
   c.fillRect(x,y+6,11,10);c.fillStyle=rand()<.5?'#ebc3a0':'#24324a';c.fillRect(x+2,y,7,7)
  }
 });
 function band(r1,r2,h1,h2,m,reps=1){
  const pos=[],uv=[],ix=[];
  for(let i=0;i<=100;i++){
   let a=(i/100-.5)*Math.PI*2,r=Math.abs(a)<.99?Physics.fence(a):Math.max(44,Physics.fence(.99)-45*(Math.abs(a)-.99));
   for(let j of [0,1]){
    let d=r+(j?r2:r1);pos.push(d*Math.sin(a),j?h2:h1,-d*Math.cos(a));uv.push(i*reps/100,j)
   }
   let k=i*2;if(i)ix.push(k-2,k,k-1,k-1,k,k+1)
  }
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
  if(m.map)m.map.wrapS=T.RepeatWrapping;m.side=T.DoubleSide;
  mesh(geo,m,0,0,0);
 }
 band(0,0,0,3.3,flat(wall),12);
 for(let j=0;j<2;j++){
  const h=3.3+j*12,r=2+j*15;
  band(r,r+14,h,h+11,flat(crowd),16);band(r+14,r+15,h+11,h+12,flat('#13264b'));
  band(r+14,r+15,h+11,h+11.24,flat(j?'#ffd689':'#37ffff'))
 }
 const lights=texture(512,256,c=>{
  c.fillStyle='#b0d8ff';c.fillRect(0,0,512,256);c.fillStyle='white';c.shadowColor='#fff';c.shadowBlur=21;
  for(let i=0;i<12;i++)for(let j=0;j<6;j++){c.beginPath();c.arc(i*42+24,j*42+23,17,0,7);c.fill()}
 });
 for(let i of [-1,1]){
  cube(i*69.3,9,-69.3,.32,18,.32,flat('#ffdb48'));
  for(let x of [43,89]){
   cube(i*x,19,-128,1.5,38,1.5,flat('#47516b'));
   mesh(new T.PlaneGeometry(16,8),flat(lights),i*x,38,-128)
  }
 }
 const screen=texture(1024,384,c=>{
  c.fillStyle='#09142e';c.fillRect(0,0,1024,384);c.strokeStyle='#27efd9';c.lineWidth=12;c.strokeRect(14,14,996,356);
  c.textAlign='center';c.fillStyle='#4cffe2';c.font='italic 1000 105px Arial';c.fillText('DIAMOND',512,141);c.fillStyle='#ffcd57';c.font='italic 1000 157px Arial';c.fillText('RUSH',512,298);c.fillStyle='#fff';c.font='bold 32px Arial';c.fillText('B A D A     •     S T A D I U M',512,343)
 });
 cube(0,20,-125,35,13,.9,flat('#11172d'));mesh(new T.PlaneGeometry(34,12.5),flat(screen),0,20,-124.4);
 scene.add(new T.HemisphereLight(0xfff5ee,0xb7b1cf,1.92));
 let sun=new T.DirectionalLight(0xffe3ba,2.06);sun.position.set(5,9,3);scene.add(sun);
 let rim=new T.DirectionalLight(0x89ebff,1.48);rim.position.set(-3,4,-6);scene.add(rim);
}

