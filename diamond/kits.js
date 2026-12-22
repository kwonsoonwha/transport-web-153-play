'use strict';
// Artwork wrapped onto the head, helmet and stitched uniform meshes.
function ClubKit(T){
 const cache=new Map();
 function paint(key,w,h,draw,gloss=.78){
  if(cache.has(key))return cache.get(key);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'));
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map,roughness:gloss});
  cache.set(key,mat);return mat
 }
 const ink='#191829';
 function shape(c,col,...p){c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=col;c.fill()}
 function dot(c,x,y,w,h,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill()}
 function face(team,n){
  return paint('eye'+team+n,1024,512,c=>{
   const tan=n===1,base=tan?'#b86540':'#f2a46d',shade=tan?'#85402c':'#c86a46',bright=tan?'#dd8953':'#ffca92';
   let g=c.createLinearGradient(0,0,0,512);
   for(let [p,v] of [[0,shade],[.3,shade],[.52,base],[.68,bright],[.87,base],[1,shade]])g.addColorStop(p,v);
   c.fillStyle=g;c.fillRect(0,0,1024,512);
   c.translate(512,0);
   for(let j of [-1,1]){
    c.save();c.scale(j,1);
    shape(c,shade,11,214,120,182,147,211,108,288,36,274);
    shape(c,ink,12,231,128,202,107,254,63,269,31,256);
    shape(c,'#fff6e8',22,237,111,215,99,251,62,263,32,252);
    let x=63-j*11;
    dot(c,x,242,19,23,ink);dot(c,x,245,15,17,tan?'#5d3629':'#924529');
    dot(c,x,239,11,14,'#100f1e');dot(c,x+6*j,232,5,5,'white');dot(c,x-4,256,4,2,'#ffc066');
    shape(c,ink,13,229,76,192,125,180,144,196,104,196,24,239);
    shape(c,ink,14,216,68,169,118,157,139,173,85,181,24,221);
    if(!n&&team&&j===1)shape(c,base,66,163,74,160,83,191,77,192);
    shape(c,shade,34,281,99,270,117,262,96,277);
    if(!team&&!n||team&&n===2)shape(c,'#241e2a',43,294,121,278,129,304,120,301,123,309,58,322);
    if(tan&&j===-1)shape(c,'#814231',77,272,136,353,106,307,80,283);
    if(tan)shape(c,ink,0,352,41,361,75,390,38,379,0,375);
    if(tan&&!team)shape(c,'#31232b',0,463,46,451,132,384,184,324,163,477,0,512);
    c.restore();
   }
   shape(c,shade,-13,322,18,313,16,326,0,333);
   if(n===2){
    shape(c,ink,-62,388,4,370,51,375,48,413,-14,407);
    shape(c,'#fff7ec',-47,389,4,377,45,380,41,403,-11,401);
    shape(c,shade,-34,392,42,390,15,393);
   }else shape(c,ink,-55,393,-24,378,36,378,57,387,2,384,-21,385);
   shape(c,shade,-20,409,22,409,3,417);
  })
 }
 function helmet(team){
  return paint('lid'+team,1024,512,c=>{
   let g=c.createLinearGradient(0,0,0,512);g.addColorStop(0,team?'#fb4852':'#39518a');g.addColorStop(.7,team?'#ad0925':'#0d1c43');g.addColorStop(1,team?'#620c23':'#040c27');
   c.fillStyle=g;c.fillRect(0,0,1024,512);
   for(let x of [150,307,717,874]){
    c.fillStyle='#0006';c.fillRect(x,0,4,512);c.fillStyle='#fff2';c.fillRect(x+5,0,3,512);
    dot(c,x,196,13,19,'#ffffff40');dot(c,x,191,11,16,'#090e21')
   }
   c.fillStyle=team?'#ffa736':'#42f5dd';c.fillRect(0,474,1024,13);
   if(team)shape(c,'#ffd154',441,207,485,245,544,245,583,207,568,335,512,417,456,335);
   else shape(c,'#56ffe3',520,164,447,330,504,319,486,445,583,257,522,269,551,164)
  },.24)
 }
 function shirt(team,num){
  return paint('shirt'+team+num,1024,512,c=>{
   c.fillStyle=team?'#ce1537':'#ebf3fc';c.fillRect(0,0,1024,512);
   c.fillStyle=team?'#940729':'#415488';for(let i=0;i<1024;i+=48)c.fillRect(i,0,team?2:3,512);
   c.fillStyle=team?'#760625':'#13264a';for(let x of [238,754])c.fillRect(x,0,32,512);
   c.fillStyle=team?'#ffa932':'#10dbc3';for(let x of [251,767])c.fillRect(x,0,6,512);
   c.fillStyle=team?'#311631':'#1a2747';c.fillRect(502,0,14,512);
   for(let y=80;y<500;y+=64)dot(c,511,y,5,6,'#fff');
   c.textAlign='center';c.lineJoin='round';c.font='italic 1000 94px Arial';
   c.lineWidth=13;c.strokeStyle=team?'#340d25':'#13cdbc';c.fillStyle=team?'#ffdd81':'#182753';
   c.strokeText(team?'FOXES':'BOLTS',512,193,323);c.fillText(team?'FOXES':'BOLTS',512,193,323);
   c.font='italic 1000 98px Arial';c.fillText(num,601,322);
   for(let x of [0,1024]){
    c.font='900 47px Arial';c.fillText(team?'SEOUL':'BUSAN',x,99);
    c.font='italic 1000 231px Arial';c.strokeText(num,x,330);c.fillText(num,x,330)
   }
   for(let i=0;i<9000;i++){c.fillStyle=i%2?'#0000000a':'#ffffff12';c.fillRect((i*37.1)%1024,(i*i*1.43)%512,2,2)}
  })
 }
 return {face,helmet,shirt}
}

