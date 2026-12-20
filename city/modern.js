// SPDX-License-Identifier: GPL-2.0-only
// Modern district renderer. All dimensions below are native 4x zoom pixels.
// Geometry is projected directly onto the engine's 2:1 grid, never a DOM overlay.
(function(root){
'use strict';
const {sin,cos,PI,round,floor,min,max}=Math, TAU=2*PI;
const ink='#23374b',white='#fbf7e9',sand='#ddd4be',sky='#96d1da',gold='#ffc64a',dark='#172d3e';
const palettes=[
 ['#f0e5ce','#38556b','#c65d39'],['#dae5e4','#316665','#ce9852'],['#e6c2a5','#693d39','#507f81'],['#cad9e4','#284764','#dca34b'],
 ['#f5f0de','#756953','#32937d'],['#b5cbd0','#31596e','#f07650'],['#eddbc0','#665461','#9dbb61'],['#dadedd','#305159','#c97c48']
];
const shades=new Map();
function tone(c,n){let key=c+n;if(shades.has(key))return shades.get(key);
 let v=parseInt(c.slice(1),16),rgb=[v>>16,(v>>8)&255,v&255].map((x,i)=>max(0,min(255,round(x*n+(1-n)*[9,24,48][i]))));
 let result='#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('');shades.set(key,result);return result}
let g,phase,seed,variant,ox,oy,atlas,style,angle=0;
function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function path(points,c,edge,l=1){
 g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
 if(c){g.closePath();g.fillStyle=c;g.fill()}if(edge){g.strokeStyle=edge;g.lineWidth=l;g.stroke()}
}
function line(a,b,c,l=1){path([a,b],null,c,l)}
function dot(x,y,w,h,c,s,l=1){
 if(!(w>0&&h>0))return;
 g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);if(c){g.fillStyle=c;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=l;g.stroke()}
}
function grad(a,b,c,d){let q=g.createLinearGradient(...a,...b);q.addColorStop(0,c);q.addColorStop(1,d);return q}
function P(x,y,z=0){return [ox+8*(x-y),oy+4*(x+y)-z]}
function slab(x,y,w,d,z,c,b,l){path([P(x,y,z),P(x+w,y,z),P(x+w,y+d,z),P(x,y+d,z)],c,b,l)}
function box(x,y,w,d,z,h,c,r=0.69,b=1){
 let a=P(x,y+d,z),e=P(x+w,y+d,z),f=P(x+w,y,z),A=P(x,y+d,z+h),E=P(x+w,y+d,z+h),F=P(x+w,y,z+h);
 path([a,e,E,A],grad(A,a,c,tone(c,.86)),b?ink:null,b);
 path([e,f,F,E],grad(F,f,tone(c,r),tone(c,r*.82)),b?ink:null,b);
 slab(x,y,w,d,z+h,tone(c,1.13),b?ink:null,b);line(A,E,'#ffffff96',1.2)
}
function panel(x,y,z,w,h,right,fn){
 g.save();g.translate(...P(x,y,z));g.transform(1,right?-.5:.5,0,1,0,0);fn(w,h);g.restore()
}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function tree(x,y,size,species=0){
 dot(x+3,y,11*size,4*size,'#11384954');line([x,y],[x,y-size*21],'#553932',3.5*size);
 line([x-1,y],[x-1,y-size*18],'#ac8860',size);
 let green=['#468347','#286951','#84a449','#d48845'][species%4];
 for(let j=0;j<8;j++){
  let f=(j%3-1)*7*size,yy=y-(16+floor(j/3)*6)*size,xx=x+f;
  if(j===7)xx=x;
  let R=(6+rnd()*2)*size;
  dot(xx,yy,R,R*1.1,tone(green,.54));dot(xx-1*size,yy-2*size,R*.92,R,tone(green,.86+j*.038));
  for(let i=0;i<6;i++)dot(xx+(rnd()-.65)*R*1.32,yy-rnd()*R,1.85*size,1.5*size,tone(green,1.1+rnd()*.32))
 }
}
function walker(x,y,c,f){
 const [u,v]=P(x,y,2),step=[-3,0,3,0][f];
 dot(u,v,5,1.8,'#18374069');
 line([u-1,v-7],[u+step-1,v],ink,2);line([u+1,v-7],[u-step+1,v],dark,2);
 line([u,v-12],[u,v-6],c,5);line([u,v-11],[u-step,v-7],'#d79673',1.9);
 dot(u,v-15,2.8,3,'#f5be8b');dot(u-.4,v-17,3,1.9,ink)
}
function yard(green=true){
 slab(0,0,16,16,0,'#8d9a96');slab(.15,.15,15.7,15.7,0,green?'#96b564':'#a8b3b0');
 for(let i=0;i<16;i++){
  slab(i,14,1,1.95,0,i%2?'#d3ccb9':'#ccc8bb','#979e9c',.55);
  slab(14,i,1.95,1,0,i%2?'#bebdb2':'#c3c2b5','#929997',.55)
 }
 slab(1,2,13,12,0,'#23394038');slab(7,11,2.4,3,0,'#d3cbb7')
}
function roofUnit(x,y,z){
 box(x,y,2.6,2,z,6,'#a9b6b6');let [u,v]=P(x+1.3,y+1,z+6);
 dot(u,v,10,5,dark,'#f9f4d9',1);
 for(let k=0;k<3;k++){let a=phase*.51+k*TAU/3;line([u,v],[u+8*cos(a),v+4*sin(a)],'#9caeb4',2)}
}
function solar(x,y,w,d,z){
 slab(x,y,w,d,z,'#244c70','#f4f1e2',1.5);
 for(let i=1;i<5;i++)line(P(x+w*i/5,y,z),P(x+w*i/5,y+d,z),'#99c5d7',.9);
 for(let i=1;i<3;i++)line(P(x,y+d*i/3,z),P(x+w,y+d*i/3,z),'#89adc4',.9)
}
function gable(x,y,w,d,z,h,color){
 const a=P(x,y,z),b=P(x+w,y,z),c=P(x+w,y+d,z),e=P(x,y+d,z),m=P(x+w/2,y,z+h),n=P(x+w/2,y+d,z+h);
 path([a,e,n,m],tone(color,1.22),ink,1.5);path([b,c,n,m],color,ink,1.5);
 path([e,n,c],style[0],ink,1.5);line(e,n,white,2);line(n,c,white,2);
 for(let i=1;i<13;i++)line(P(x+w/2,y+i*d/13,z+h),P(x+w,y+i*d/13,z),tone(color,.68),1);
 line(n,m,tone(color,1.37),2.4);dot(n[0],n[1]+h*.68,4,4,ink,white,1)
}
function floorUnit(x,y,w,d,z,h,level,mode){
 let [wall,trim,accent]=style,glass=mode===2,shop=mode===3;
 box(x,y,w,d,z,h,glass?'#6295a7':wall,.68,1);
 for(let side=0;side<=1;side++){
  let len=(side?d:w)*8,N=max(2,round(len/(shop?24:glass?11:18)));
  panel(side?x+w:x,y+d,z+h,len,h,side,()=>{
   if(shop)rect(0,0,len,h,trim);
   let gap=glass?1.1:4,pitch=(len-5)/N;
   for(let j=0;j<N;j++){
    let X=2.5+j*pitch+gap*.5,W=pitch-gap,Y=glass?1:5,H=shop?h-6:h-Y-(glass?1:5);
    let door=!side&&!level&&j===floor(N/2);
    if(door){Y=4;H=h-Y}
    let lit=(j+level*5+variant+side*3)%13===phase;
    rect(X-1,Y-1,W+2,H+2,side?dark:trim);
    rect(X,Y,W,H,grad([X,Y],[X+W,Y+H],lit?'#fff2a5':side?'#507489':'#99d4df',lit?'#ef9543':side?'#203d56':'#34577a'));
    rect(X,Y,W,1.6,'#18334992');rect(X+W*.48,Y,1,H,'#dedfc6a0');
    if(!glass)rect(X-1,Y+H,W+2,1.3,white);
    if(door){rect(X+W-3,Y+H/2,1.7,4,gold);rect(X-4,0,W+8,4,accent)}
    if(glass&&j%4===0)rect(X+1,Y,2,H,'#bde9f477')
   }
   if(mode===1&&level&&(!side||variant%2)){
    rect(1,h-9,len-2,7,'#436273ab');rect(0,h-10,len,1.6,white);
    for(let n=2;n<len;n+=6)rect(n,h-9,1,7,'#dbe9e5');
    rect(0,h-3,len,3,white);rect(0,h-1,len,1,ink)
   }
   if(shop){rect(-1,2,len+2,6,accent);rect(-1,8,len+2,1.5,'#17253a90');for(let a=2;a<len;a+=9)rect(a,2,3,6,'#fff8ce')}
   if(!glass)rect(side?0:len-3,0,3,h,side?tone(trim,.84):trim)
  })
 }
}
function display(x,y,z,w,h,index,right=false){
 panel(x,y,z,w,h,right,()=>{
  rect(-2,-2,w+4,h+4,dark);
  if(atlas){let n=atlas.width/2;g.drawImage(atlas,index%2*n+2,floor(index/2)*n+2,n-4,n-4,0,0,w,h)}
  else rect(0,0,w,h,style[2]);
  rect(0,phase*h/4,w,1.6,'#ffffff70');rect(0,h+1,w,1,'#96e6f2')
 })
}
function antenna(x,y,z,h){
 let [u,v]=P(x,y,z);
 for(let s of [-1,1])line([u+8*s,v],[u,v-h],ink,2.3);
 for(let i=0;i<7;i++){let f=i/7,k=(1-f)*7*(i%2?1:-1);line([u+k,v-h*f],[u-k*.8,v-h*(f+1/7)],i%2?white:'#df5139',2.8)}
 dot(u,v-h,phase===1?5:2.6,phase===1?5:2.6,phase===1?'#ff4422':'#9e3125',white,.9)
}
const homes=['박공지붕집','쌍둥이 연립','태양광 주택','중정 주택','유리 온실집','다락 주택','계단식 테라스','경사지붕집','수영장 주택','정원 주택','마당 한옥','통창 주택','삼각 주택','테라스 연립','옥상 온실집','필로티 주택','나비지붕집','복합 타운하우스','옥상 수영장집','톱날지붕집','목조 별장','벽돌 코너집','옥상 정원집','전망탑 주택'];
const tiers=['단층','복층','빌라','중층','고층'];
function hip(x,y,w,d,z,h,c){
 const a=P(x,y,z),b=P(x+w,y,z),e=P(x,y+d,z),f=P(x+w,y+d,z),u=P(x+w*.23,y+d/2,z+h),v=P(x+w*.77,y+d/2,z+h);
 path([a,b,v,u],c,ink);path([a,u,e],tone(c,1.15),ink);path([e,u,v,f],c,ink);path([b,v,f],tone(c,.72),ink);
 for(let i=1;i<18;i++){let t=i/18;line(P(x+w*t,y+d,z),P(x+w*(.23+.54*t),y+d/2,z+h),tone(c,.78),1)}
 line(u,v,white,2)
}
function pool(x,y,w,d,z){
 box(x,y,w,d,z,3,white);slab(x+.2,y+.2,w-.4,d-.4,z+3,'#38b9c9',ink);
 for(let i=0;i<4;i++){let a=x+.45+((i+phase)%4)*(w-1.4)/4,b=y+.6+(i%3)*(d-1.5)/3;line(P(a,b,z+3),P(a+.6,b,z+3),'#ccfff9',1.4)}
}
function smoke(x,y,z){
 for(let j=0;j<2;j++){let [a,b]=P(x,y,z),m=(phase+j*2)%4;dot(a+m*2,b-m*6,2+m,2+m,'#fbf5e5a8')}
}
function residence(level,v){
 let [wall,trim,accent]=style,low=level<2;
 yard(true);
 const plan=[
 // x y width depth height per storey
 [2,3,9,8,36],[2,2,11,10,33],[2,2,10,9,36],[2,2,11,6,33],[2,3,8,8,39],[3,3,9,9,34],
 [2,2,11,11,33],[2,2,10,10,36],[2,2,7,10,36],[3,2,9,7,37],[2,3,11,6,32],[2,2,10,9,40],
 [3,2,9,10,29],[2,2,11,9,31],[3,3,9,9,34],[2,2,11,10,34],[2,4,11,7,35],[2,2,11,10,33],
 [2,2,11,11,34],[2,3,11,9,34],[3,3,8,9,36],[2,2,10,7,35],[2,2,10,10,34],[2,2,8,9,35]][v];
 let [x,y,w,d,H]=plan,n=[1,2,3+v%2,5+v%2,8+v%3][level],h=level>=3?25:level===2?29:H,z=3;
 if(!low&&w<10&&![8,23,4].includes(v))w+=1;
 let chimney=(a,b,c)=>{box(a,b,1.05,1.05,c,19,'#af6c51');box(a-.1,b-.1,1.25,1.25,c+19,2,trim);smoke(a+.5,b+.5,c+22)};
 function wing(a,b,c,e,m,t,mode=0){
  for(let i=0;i<m;i++)floorUnit(a,b,c,e,3+i*h,h,i,mode);
  let top=3+m*h;if(t)gable(a-.2,b-.2,c+.4,e+.4,top,14,trim);else box(a-.15,b-.15,c+.3,e+.3,top,3,accent)
 }
 tree(...P(1.6,6),1,v);
 if(v===8)pool(9.5,4.2,4,8,1);
 if(v===9){for(let j=0;j<3;j++){box(3+j*3,10,2.6,3,1,3,sand);tree(...P(4+j*3,11.4,4),.82,j)}}
 if(v===15){
  for(let a of [x+.3,x+w/2,x+w-1])for(let b of [y,y+d-1])box(a,b,.7,.7,0,22,trim);
  box(5,4,3,5,0,22,wall);z=22
 }
 box(x-.2,y-.2,w+.4,d+.4,z-3,3,'#889595');
 for(let i=0;i<n;i++){
  if(i&&((v===6&&i%2===1&&d>6)||(v===13&&i===n-1)||(v===22&&i%3===0&&d>7))){
   box(x,y+d-1.4,w,1.4,z,4,'#78a65d');d-=1.55;
  }
  if(i===n-1&&n>1&&[2,4,9,14,18].includes(v)){x+=1;w-=2;d-=1}
  let mode=[4,11,14,16].includes(v)?2:[6,13,15,18,22].includes(v)||level>1?1:0;
  if(v===1||v===17){
   let count=v===1?2:3,p=w/count;
   for(let j=0;j<count;j++)floorUnit(x+j*p,y,p,d-(j%2)*1.25,z,h,i,j%2?1:0)
  }else floorUnit(x,y,w,d,z,h,i,mode);
  if(v===11||v===20||v===21){
   for(let a=0;a<w;a+=v===20?.8:2.4)box(x+a,y+d,.24,.24,z,h,v===20?'#b87e43':accent)
  }
  if(v===13||v===6)box(x-.4,y+d-.8,w+.8,1.5,z,3,white);
  z+=h
 }
 const flat=()=>{box(x-.2,y-.2,w+.4,d+.4,z,3,trim);slab(x+.3,y+.3,w-.6,d-.6,z+3,'#bdc8c1')};
 switch(v){
 case 0:case 5:case 12:case 20:
  gable(x-.45,y-.45,w+.9,d+.9,z,[23,31,55,25][[0,5,12,20].indexOf(v)],v===20?'#ab4c31':trim);
  if(v===5){floorUnit(x+2,y+d-3,4,3.2,z,16,1,0);gable(x+1.8,y+d-3,4.4,3.4,z+16,10,accent)}
  if(v===20){box(x-.4,y+d,w+.8,2,1,5,'#ae7952');for(let j=0;j<5;j++)box(x+j*w/4,y+d+1.7,.22,.22,6,10,trim)}
  if(v!==12)chimney(x+1,y+2,z+8);break;
 case 1:case 17:case 19:{
  let k=v===1?2:3;
  for(let j=0;j<k;j++)gable(x+j*w/k,y,w/k,d-(v===19?0:j%2*1.25),z,v===1?22:14,j%2?accent:trim);break}
 case 2:flat();solar(x+.5,y+.7,w-1,d/2-1,z+4);solar(x+.5,y+d/2,w-1,d/2-1,z+5);break;
 case 3:flat();wing(2,8,3.5,5,n,0);wing(9.5,8,3.5,5,n,0);tree(...P(7.5,11),1.2,1);break;
 case 4:hip(x-.3,y-.3,w+.6,d+.6,z,20,accent);wing(x+w,y+1,3.6,7,1,1,2);break;
 case 6:case 13:flat();solar(x+.6,y+.6,w-1.2,2.4,z+4);roofUnit(x+1,y+d-2.5,z+3);break;
 case 7:case 16:{
  let k=v===7?1:2;
  for(let j=0;j<k;j++){
   let a=x+j*w/k,b=a+w/k,A=z+(j?0:25),B=z+(j?25:0);
   path([P(a,y+d,z),P(a,y+d,A),P(b,y+d,B),P(b,y+d,z)],wall,ink);
   path([P(a,y,A),P(b,y,B),P(b,y+d,B),P(a,y+d,A)],j?accent:trim,ink);
   for(let m=1;m<9;m++)line(P(a,y+d*m/9,A),P(b,y+d*m/9,B),'#ffffff66',1)
  }break}
 case 8:case 9:hip(x-.45,y-.45,w+.9,d+.9,z,20,trim);if(v===9)chimney(x+3,y+1,z+10);break;
 case 10:hip(x-1,y-1,w+2,d+2,z,22,'#354956');wing(2,9,4,4,1,1);for(let j=0;j<6;j++)box(6+j*1.35,9,.3,.3,0,h+3,'#8b4430');break;
 case 11:flat();box(x+.5,y+.5,3,d-1,z+3,13,wall);solar(x+4,y+.5,w-5,d-1,z+4);break;
 case 14:flat();floorUnit(x+.8,y+1,w-1.6,d-2,z+3,18,1,2);gable(x+.8,y+1,w-1.6,d-2,z+21,12,'#79baba');break;
 case 15:flat();roofUnit(x+1,y+1,z+3);box(x+w-3,y+2,2.5,5,z+3,13,wall);break;
 case 18:flat();pool(x+1,y+1,w-2,d-2,z+4);break;
 case 21:flat();wing(x+w-4,y+d,4,4,n,1);chimney(x+1,y+1,z+3);break;
 case 22:flat();slab(x+.3,y+.3,w-.6,d-.6,z+4,'#779952');for(let a=1;a<w;a+=2)tree(...P(x+a,y+3,z+5),.83,a);break;
 case 23:flat();wing(x+w,y+3,3.5,6,n+1,1,2);break
 }
 if(low){
  // A recessed entry, paving stones and boundary planting at the street.
  for(let j=0;j<3;j++)slab(7.1,13.1+j*.3,1.9,.26,.3,'#eadbc0','#9c9d93',.5);
  if([0,5,7,12,20].includes(v)){
   slab(12.1,4.5,1.7,9.5,1,'#cbc7b6');
   for(let j=0;j<6;j++)line(P(12.1,5+j*1.5,1),P(13.8,5+j*1.5,1),'#8c9596',.65);
   box(12.3,6,1.3,3,2,7,accent);box(12.4,6.5,1.1,1.7,9,5,sky);slab(12.4,6.8,1.1,1.15,14,trim)
  }
  for(let a of [3.1,4.1,5.1]){
   box(a-.4,13.3,.9,.6,0,3,'#b48362');dot(...P(a,13.6,6),5,4,'#417346',ink,.6);
   for(let k=0;k<4;k++)dot(...P(a+.4*(rnd()-.5),13.5+rnd()*.35,7+rnd()*4),1.3,1.3,k%2?gold:white)
  }
  if(v%3===0){line(P(10.5,13.5),P(10.5,13.5,13),ink,2);box(10.1,13.1,.8,.6,11,5,'#c54337')}
 }
 tree(...P(1.7,13.2),.86,v+1);tree(...P(13.6,2),.77,v);
 walker(5+[0,.6,1.2,.64][phase],15,accent,phase);if(v===10||v===12)walker(11+phase*.42,14.8,trim,phase)
}
const venues=['축구 경기장','영화관','식당','여관','호텔','야구장','수영장','공연장','카페','제과점','전통시장','백화점','병원','학교','도서관','미술관','소방서','경찰서','우체국','은행','주유소','체육관','놀이공원','컨벤션센터'];
function venue(k){
 let [wall,trim,accent]=style;
 yard(false);
 function stand(x,y,w,d,c){
  for(let i=0;i<4;i++){
   let a=x+(w>d?0:i*.46),b=y+(w>d?i*.46:0),h=23-i*4;
   box(a,b,w>d?w:.46,w>d?.46:d,0,h,c);
   for(let j=0;j<14;j++)dot(...P(a+(w>d?w*(j+.5)/14:.24),b+(w>d?.24:d*(j+.5)/14),h+((phase+j)%4===0?3:1)),1.5,1.8,[gold,ink,white,'#da6152'][j%4])
  }
 }
 function marquee(x,y,z,width,label,c=trim){
  let w=width*8;
  panel(x,y,z,w,18,0,()=>{
   rect(0,0,w,18,ink);rect(1,1,w-2,16,c);
   g.fillStyle=white;g.textAlign='center';g.font='bold 12px sans-serif';g.fillText(label,w/2,13,w-6)
  })
 }
 function hall(x,y,w,d,n,h,mode=1){
  for(let i=0;i<n;i++)floorUnit(x,y,w,d,i*h,h,i,i?mode:3);
  box(x-.2,y-.2,w+.4,d+.4,n*h,4,trim);return n*h+4
 }
 function lamp(x,y){
  line(P(x,y),P(x,y,61),ink,3);box(x-.9,y,2,.4,53,10,ink);
  for(let j=0;j<4;j++)dot(...P(x-.7+.45*j,y+.42,59),1.6,2,j===phase?gold:white)
 }
 if([0,5,6].includes(k)){
  stand(.6,1,14,2,'#3477ac');stand(.5,3,2,10,'#b74734');
  if(k===6){
   pool(2.7,3.1,10.4,9.7,0);
   for(let i=1;i<=5;i++){
    line(P(3,3+i*1.6,4),P(13,3+i*1.6,4),i%2?gold:'#df5741',2);
    let a=4+((phase+i)%4)*1.9;
    dot(...P(a,2.4+i*1.6,4),4,2,white);dot(...P(a+.35,2.4+i*1.6,6),2,2,ink)
   }
  }else{
   for(let j=0;j<10;j++)slab(2.5+j*1.15,3,1.16,10,0,j%2?'#54a45b':'#69b659');
   if(k===0){
    slab(3,3.5,10.5,9,1,null,white,1.5);line(P(8.25,3.5,1),P(8.25,12.5,1),white,1.4);dot(...P(8.25,8,1),16,8,null,white,1.2);
    for(let a of [3,13.5]){line(P(a,6),P(a,6,10),white,2);line(P(a,6,10),P(a,10,10),white,2);line(P(a,10,10),P(a,10),white,2)}
   }else{
    slab(5,5,7,7,1,'#c98e5f',white,2);slab(6,6,5,5,1,'#70ad52');
    for(let a of [5,11.5])for(let b of [5,11.5])slab(a,b,.5,.5,2,white)
   }
   for(let j=0;j<8;j++)walker(4+j%4*2.4+.25*[0,1,2,1][phase],5+floor(j/4)*5+j%2,j%2?white:'#de402c',phase);
   dot(...P(6+phase,8,3+sin(phase*PI/4)*10),3,3,white,ink)
  }
  lamp(1.4,2);lamp(14,2);box(2,13,12,.7,0,9,trim);marquee(4,13.8,16,8,venues[k])
 }else if(k===22){
  let [a,b]=P(8,7,70);
  for(let t of [-1,1])line([a,b],[a+t*34,b+69],ink,5);
  dot(a,b,53,53,null,white,4);dot(a,b,46,46,null,trim,2);
  for(let j=0;j<12;j++){
   let t=(j+phase/4)*PI/6,u=a+53*cos(t),v=b+53*sin(t);
   line([a,b],[u,v],white,1.5);rect(u-6,v,12,10,[accent,trim,gold][j%3]);rect(u-5,v+1,10,4,sky)
  }dot(a,b,9,9,gold,ink);marquee(4,13,23,8,venues[k])
 }else if(k===20){
  hall(2,2,11,4,1,32);for(let x of [4,8,12]){box(x,10,1,1,0,40,white);box(x-1,10,1,1,0,14,'#d44534');box(x-1,10,1,1,8,4,ink)}
  box(2,7,12,5,40,7,'#dc4332');marquee(2,12,49,8,venues[k])
 }else if(k===10){
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   let x=1.5+i*4,y=1+j*4;
   box(x,y,3.5,3,0,12,'#976443');for(let t=0;t<5;t++)dot(...P(x+.5+t*.56,y+2,14),3,3,[gold,'#ca4a3b','#83c456'][j]);
   gable(x,y,3.8,3.2,23,11,[accent,trim,'#ce5545'][(i+j)%3])
  }marquee(4,13,18,8,venues[k])
 }else{
  const n=[0,2,1,2,8,0,0,2,1,1,0,4,5,3,3,2,2,3,1,3,0,2,0,3][k];
  let x=k===4?3:1.6,y=2,w=k===4?10:11.8,d=[2,3,8,9].includes(k)?7:10,h=n>=5?27:33;
  let z=hall(x,y,w,d,n,h,[4,11,15,23].includes(k)?2:1);
  if([2,3,9,13,18].includes(k))hip(x-.5,y-.5,w+1,d+1,z,k===3?28:18,k===3?'#445062':'#b54c34');
  else if([7,15,21,23].includes(k)){
   for(let i=0;i<3;i++)gable(x+i*w/3,y,w/3,d,z,[12,28,16][i],i===1?sky:trim)
  }else if(k===4){pool(4,3,7,5,z);roofUnit(4,9,z);box(5,11,6,3,23,4,gold);
   for(let i=0;i<5;i++)dot(...P(6+i,12,z+6),3,3,gold,ink)}
  else if(k===19){for(let j=0;j<6;j++)box(2+j*2,12,.65,.7,0,z,white);gable(1.5,11,12,2,z,22,white)}
  else {roofUnit(3,4,z);solar(7,3,5,5,z+2)}
  if(k===1||k===7||k===11){
   for(let i=0;i<3;i++)display(2+i*3.75,12,z-5,27,36,(i+k)%4);
   for(let j=0;j<23;j++)dot(...P(2+j*.5,12,29),1.65,1.65,j%4===phase?gold:white)
  }
  if(k===12){box(3,4,7,1,z,39,white);panel(3,5,z+39,56,39,0,()=>{rect(23,4,10,31,'#d9322e');rect(12,14,32,10,'#d9322e')})}
  if([2,8,9].includes(k)){
   for(let j=0;j<10;j++)box(1.6+j*1.18,9,1.18,2,23,5,j%2?white:k===8?'#287664':'#c44832');
   for(let i=0;i<3;i++){let a=3+i*4;box(a,12,1,1,0,9,trim);dot(...P(a+.5,12.5,10),11,6,sand,ink);dot(...P(a+.5,12.5,23),14,7,i%2?accent:gold,ink)}
   box(3,3,1.3,1.3,z+9,17,trim);smoke(3.5,3.5,z+26)
  }
  if(k===3){for(let j=0;j<4;j++)dot(...P(3+j*2.6,9,24),4,7,j===phase?gold:'#d14936',ink);tree(...P(12,12),1.3,0)}
  if(k===16||k===17){
   antenna(4,5,z,49);
   for(let j=0;j<3;j++){box(2+j*3.8,12,3.2,.5,0,25,k===16?'#c7442b':'#3173ab');dot(...P(3+j*3.8,12.6,25),4,2,j===phase?gold:sky)}
  }
  if(k===13||k===18){let [a,b]=P(7.5,12,z-14);dot(a,b,12,12,white,ink,2);line([a,b],[a+5,b+3],ink,2);line([a,b],[a,b-8],ink,2)}
  marquee(x+1,y+d+.1,k===1||k===7||k===11?26:k===3?52:k===4?49:min(z,42),w-2,venues[k],k===3?'#9d483a':trim)
 }
 tree(...P(1.5,13),.9,1);walker(8+.4*[0,1,2,1][phase],15,accent,phase);walker(12-.45*[0,1,2,1][phase],14.8,trim,(phase+1)%4)
}
const specials=['예배당','기념 조형물','분수 광장','시민 공원','물류 창고','설원 쉼터','야영장','저축 은행','축구 경기장','축구 경기장','축구 경기장','축구 경기장','야구장','야구장','야구장','야구장','쇼핑몰 본관','쇼핑몰 식당가','쇼핑몰 주차장','쇼핑몰 영화관','호텔 정원'];
const originalSites={3:8,60:8,61:8,83:8,91:8,9:9,107:9,10:10,11:11,12:11,18:12,102:13,103:14,109:15,31:303,39:297};
function landmark(k){
 if(k>=16&&k<24){
  let ix=(k>>1)&1,iy=k&1,baseball=k>=20;
  slab(0,0,16,16,0,'#508448','#508448',2);
  for(let j=0;j<8;j++)slab(j*2,0,2,16,0,j%2?'#5ca256':'#6bb45e');
  let a=ix?0:4,b=iy?0:4,u=ix?12:16,v=iy?12:16;
  if(baseball){
   slab(ix?0:7,iy?0:7,9,9,1,'#c18f5a');slab(ix?0:8.5,iy?0:8.5,7.5,7.5,1,'#6bb45e');
   slab(ix?8:7,iy?8:7,1,1,1,white);
  }else{
   let t=ix?12:4,l=iy?12:4;
   line(P(t,b),P(t,v),white,2);line(P(a,l),P(u,l),white,2);
   line(P(ix?0:16,b),P(ix?0:16,v),white,1);

   for(let j=0;j<16;j++){
    let q=i=>P((ix?0:16)+(ix?1:-1)*3*cos(i*PI/32),(iy?0:16)+(iy?1:-1)*3*sin(i*PI/32));
    line(q(j),q(j+1),white,1.7)
   }
   let gy=iy?3:13;
   line(P(t,gy),P(t,gy,14),white,2);line(P(t,gy,14),P(t,iy?0:16,14),white,2);
  }
  function seats(right){
   for(let i=0;i<5;i++){
    let x=right?(ix?15.25-i*.67:.1+i*.67):0,y=right?(iy?0:3.6):(iy?15.25-i*.67:.1+i*.67);
    let h=8+(4-i)*5;
    box(x,y,right?.65:16,right?12.4:.65,0,h,i%2?'#314c79':'#a8b9cc');
    for(let j=0;j<(right?25:32);j++){
     let c=[white,gold,'#db4e40','#4f95cb',ink][floor(rnd()*5)];
     dot(...P(x+(right?.33:.25+j*.5),y+(right?.25+j*.49:.33),h+2+((j+i)%4===phase?2:0)),1.7,2.4,c)
    }
   }
  }
  if(!iy)seats(false);if(!ix)seats(true);
  for(let j=0;j<5;j++)walker(a+2+j*1.95+[0,.3,.6,.3][phase],b+3+(j*5)%7,j%2?white:'#d54335',(phase+j)%4);
  if(baseball){
   let px=ix?0:16,py=iy?0:16;
   slab(ix?0:14,iy?0:14,2,2,1,'#c18f5a');
   if(ix&&iy)line(P(0,0,2),P(8,8,2),white,1.3)
  }
  if(k%4===0)dot(...P(12+phase,13,3+[0,4,5,3][phase]),3,3,white,ink);
  if(ix)seats(true);if(iy)seats(false);
  let x=ix?14:2,y=iy?14:2;
  line(P(x,y,22),P(x,y,78),ink,3);
  box(x-1.6,y,3.2,.45,71,12,trimColor());
  for(let j=0;j<6;j++)dot(...P(x-1.35+j*.52,y+.5,78),2,2.5,j===phase?gold:white);
  return
 }
 function trimColor(){return style[1]}
 if(k===15)return venue(19);
 if(k===24)return venue(11);
 if(k===25)return venue(2);
 if(k===27)return venue(1);
 if(k===12){yard(false);box(1.6,2,12,10,0,50,'#c1ccce');gable(1.4,2,12.4,10.3,50,16,trimColor());
  for(let i=0;i<3;i++)panel(2+i*4,12,32,27,32,0,()=>{rect(0,0,27,32,ink);for(let j=0;j<7-(i===phase?3:0);j++)rect(1,j*4,25,3.6,'#758a99')});
  for(let j=0;j<3;j++)box(11+j%2*1.5,12.4,1.4,1.45,j===2?10:0,10,'#c99749')
 }else if(k===26){
  yard(false);
  for(let j=0;j<4;j++)for(let i=0;i<2;i++){
   let x=2+j*3,y=2+i*7;line(P(x-.4,y),P(x-.4,y+5),white,2);
   if((i+j)%3){box(x,y,2,4,0,8,palettes[j+i][2]);box(x+.1,y+.8,1.8,2.2,8,6,sky);slab(x+.1,y+1.2,1.8,1.4,14,trimColor())}
  }
 }else if(k===8){
  yard(true);floorUnit(2,3,9,9,0,49,0,0);gable(1.5,2.5,10,10,49,41,trimColor());
  box(9,7,4,5,0,104,white);hip(8.7,6.7,4.6,5.6,104,45,trimColor());line(P(11,9.5,144),P(11,9.5,170),ink,3);line(P(10,9.5,160),P(12,9.5,160),ink,3);
  dot(...P(11,12,88),10,10,sky,ink,2);line(P(11,12,88),P(11,12,96),ink,2)
 }else if(k===13||k===14){
  yard(true);
  if(k===13){dot(...P(7,7,11),58,46,white,ink);box(6,10,4,3,0,23,white);box(7,12.5,2,.6,0,16,ink)}
  else for(let i=0;i<3;i++)gable(2+i*3.8,3+i%2*4,4,6,0,42,palettes[i][2])
 }else{
  yard(true);slab(1,7,13,2,0,sand);slab(7,1,2,13,0,sand);
  for(let x of [3,12])for(let y of [3,12])tree(...P(x,y),y===3?1.6:.86,x+y);
  if(k===9){box(6,6,4,4,0,22,'#869899');for(let j=0;j<6;j++)box(6+j*.45,6+j*.45,1.7,1.7,22+j*13,15,j%2?gold:'#4d907f')}
  else if(k===11){box(5,5,6,.8,5,6,'#a26936');tree(...P(6,8),2.1,2);tree(...P(10,7),1.7,1)}
  else{
   dot(...P(8,8,5),43,21,'#50bcd6',white,4);
   for(let i=0;i<9;i++){let t=i*TAU/9;
    for(let j=0;j<15;j++){
     let r=(j+phase/4)/15;dot(...P(8+3*r*cos(t),8+3*r*sin(t),6+45*sin(r*PI)),1.7,2,j%2?white:sky)
    }
   }
  }
 }
 walker(7+phase*.44,15,style[2],phase)
}
function construction(k){
 yard(false);slab(1,1,12,12,1,'#aa8b68');slab(2,2,10,10,2,'#605349');
 for(let f=0;f<=k;f++){
  const z=f*30;
  box(2,2,10,10,z,4,'#b7b6ac');
  for(let i of [2,6.6,11.3])for(let j of [2,11.3])box(i,j,.65,.65,z+4,24,'#ced1c8');
  if(f>0)line(P(2,12,z),P(11.3,12,z+28),'#dd6436',3)
 }
 let [x,y]=P(2,3);rect(x-5,y-150,10,150,'#ab6d22');
 for(let n=0;n<15;n++){line([x-5,y-10*n],[x+5,y-10*n-10],gold,3);line([x-6,y-10*n],[x+6,y-10*n],gold,2)}
 let end=x+86+phase*5;line([x-36,y-150],[end,y-150],ink,10);line([x-36,y-150],[end,y-150],gold,7);
 line([x-30,y-151],[x,y-172],ink,2);line([x,y-172],[end,y-151],ink,2);
 let hook=y-120+[0,15,31,15][phase];line([end-20,y-150],[end-20,hook],ink,2);rect(end-32,hook,24,9,'#d9642d');
 for(let i=0;i<5;i++)box(3+2*i,13.6,1.8,.55,0,9,i%2?white:'#f48d30');
 walker(12,6+phase,gold,phase)
}
function mast(x,y,z,h){
 antenna(x,y,z,h);let [a,b]=P(x,y,z+h*.6);
 for(let j of [-1,1]){dot(a+j*8,b,6,10,'#c7ddeb',ink,1);dot(a+j*10,b-2,3,7,'#fdf9e9')}
}
function media(k){
 yard(false);style=palettes[[3,1,2,5][k]];
 let [wall,trim,accent]=style;
 if(k===0){
  for(let i=0;i<8;i++)floorUnit(2,2,11,10,i*30,30,i,i?1:3);
  box(2,2,11,10,240,5,trim);
  box(3,3,4,4,245,16,wall);solar(3,8,9,3,246);roofUnit(8,3,246);
  box(10.6,10.7,2,2,0,253,'#50828e');
  panel(10.6,12.7,252,16,252,0,()=>{rect(2,2,12,248,'#173c51');rect(3,14+[0,54,108,54][phase],10,29,'#9ce9ee');for(let i=0;i<8;i++)rect(1,11+i*30,14,2,white)});
  antenna(4,4,261,33)
 }else if(k===1){
  for(let i=0;i<4;i++)floorUnit(1.5,1.5,9,11,33*i,33,i,2);
  box(1.4,1.4,9.2,11.2,132,4,white);mast(4,4,136,77);
  box(10.5,3,3.2,9.5,0,108,trim);box(10.5,3,3.2,9.5,100,5,accent);
  display(2,12.6,120,62,62,0);
  roofUnit(6,8,136);box(2,12,7,1.5,26,4,accent)
 }else if(k===2){
  for(let i=0;i<2;i++)floorUnit(2,3,11,9,35*i,35,i,i?0:3);
  box(2,3,11,9,70,5,trim);mast(4,5,75,154);
  display(13,11.4,64,49,45,2,true);
  let [x,y]=P(9.5,8,75);line([x,y],[x,y-22],ink,6);
  let a=[-.52,-.26,.06,-.26][phase];g.save();g.translate(x,y-25);g.rotate(a);
  dot(0,0,23,11,'#e9eeee',ink,2);dot(0,-3,21,7,'#9eb3bc');
  line([-18,-4],[0,-21],ink,1.5);line([18,-4],[0,-21],ink,1.5);dot(0,-21,4,4,accent);g.restore()
 }else{
  box(1,1,12,11,0,53,wall);
  for(let i=0;i<3;i++)gable(1+i*4,1,4,11,53,15,trim);
  panel(1,12,46,96,46,0,()=>{
   rect(4,5,88,33,ink);
   for(let i=0;i<4;i++){let x=15+i*21;dot(x,17,8,8,white);let a=phase*PI/2;line([x,17],[x+6*cos(a),17+6*sin(a)],accent,3)}
   for(let i=0;i<4;i++)rect(5+i*21+phase*3,29,10,5,'#e7e3d7')
  });
  display(13,11.5,47,43,40,3,true);
  for(let i=0;i<3;i++)box(2+i*3+phase*.5,12.5,2,1,0,7,'#f1e7d1')
 }
 tree(...P(1.8,13),.95,1);walker(8+phase,15,'#d4492d',phase)
}
function commerce(k){
 let v=k-48,office=v>=8,h=office?28:34,n=office?5+v%5:1+(v%3);
 yard(false);let z=0,x=1.6,d=12;
 for(let i=0;i<n;i++){
  if(i===3||i===6){x+=.8;d-=.8}
  floorUnit(x,1.4,13-x,d,z,h,i,i?2:3);z+=h;
  if(i%3===2)box(x-.2,1.2,13.4-x,d+.4,z-2,3,style[1])
 }
 box(x,1.4,13-x,d,z,3,white);roofUnit(x+1,3,z+3);solar(x+1,6,10-x,3,z+4);
 if(n>=2&&v%2===0)display(x+.7,1.4+d,z-5,45,43,v%4);
 if(office)antenna(10,4,z+3,35);
 tree(...P(1,13),.86,variant);walker(6+[0,.55,1.1,.55][phase],15,'#e63d24',phase)
}
function tank(x,y,z,r,h,c){
 let [u,v]=P(x,y,z);dot(u,v,r,r*.5,ink);rect(u-r,v-h,2*r,h,grad([u-r,v],[u+r,v],white,tone(c,.55)));
 for(let j=1;j<4;j++){let y=v-h*j/4;g.beginPath();g.ellipse(u,y,r,r*.5,0,0,PI);g.strokeStyle=tone(c,.52);g.lineWidth=2;g.stroke()}
 dot(u,v-h,r,r*.5,c,ink);dot(u,v-h,r*.78,r*.39,tone(c,1.15))
}
function plant(index){
 let k=floor(index/2),side=index%2;yard(false);
 if(k===3){for(let i=0;i<5;i++)tree(...P(2+i*2.5,3+i%2*5),1.9+(i%2),i%3);for(let i=0;i<4;i++)box(2,10+i,8,.8,0,8,'#bd8246');walker(10+phase*.6,14,gold,phase);return}
 if(k===12){commerce(57+side);return}
 if(k===9){box(2,2,8,10,0,28,'#c46349');gable(2,2,8,10,28,25,'#597879');tank(12,6,0,20,59,'#bbbdb2');walker(8+phase,14,gold,phase);return}
 if([0,10,15].includes(k)){
  slab(1,1,12,12,2,'#5d5044');box(3,3,7,7,0,13,'#454951');
  let [x,y]=P(6,6,104);
  for(let j of [-1,1])line([x+36*j,y+106],[x+9*j,y],ink,8);
  for(let j=0;j<6;j++)line([x-12-j*4,y+16*j],[x+12+j*4,y+16*j],'#de9a40',5);
  dot(x,y,21,21,'#415261',ink,2);
  for(let i=0;i<5;i++){let a=i*TAU/5+phase*.32;line([x,y],[x+20*cos(a),y+20*sin(a)],gold,3)}
  box(9,10,4,3,0,22,'#cb7f3a')
 }else if([4,5,11].includes(k)||side&&[1,8,14].includes(k)){
  tank(4,4,0,34,72,'#b9c3cb');tank(10,4,0,30,53,'#cee0e2');tank(8,10,0,36,38,'#a6bcc4');
  for(let i=0;i<2;i++){line(P(3+i*3,12,9),P(13,12-i,9),'#b96b32',6);line(P(3+i*3,12,11),P(13,12-i,11),gold,2)}
  for(let j=0;j<4;j++)dot(...P(5+j*2,12,12),2,2,j===phase?white:'#ac512c');walker(10+phase*.4,14,gold,phase)
 }else{
  box(2,1,11,11,0,49,style[0]);for(let i=0;i<3;i++)gable(2+i*3.66,1,3.66,11,49,14,style[1]);
  panel(2,12,45,88,45,0,()=>{rect(4,3,80,11,ink);for(let i=0;i<9;i++)rect(6+9*i,4,6,8,sky);rect(12,19,41,26,dark);rect(14,19,37,7+phase*4,'#879697')});
  for(let i=0;i<3;i++)box(4+phase*.6+i*2,12.2,1.7,1.5,0,10,'#ba814b');
  if(k===1||k===8||k===14){
   tank(4,4,57,10,70,'#d57653');
   let [x,y]=P(4,4,135);for(let i=0;i<4;i++){let f=(i*4+phase)%16;dot(x+f*2,y-f*3,6+f,5+f,'rgba(240,244,247,'+(.8-f*.045)+')')}
  }
 }
}
function transport(model,dir,state){
 // World-space vehicle components are reprojected for all eight travel directions.
 const a=dir*PI/4,dx=sin(a),dy=-cos(a),sx=cos(a),sy=sin(a);
 const p=(u,v,z=0)=>[ox+u*dx+v*sx,oy+(u*dy+v*sy)*.5-z];
 const quad=(pts,c,b=ink,l=1)=>path(pts.map(t=>p(...t)),c,b,l);
 const W=model<4?15:model<8?19:model<10?32:model===10?14:18;
 const L=[29,44,36,44,45,44,44,44,79,91,52,88][model];
 const c=['#f2b536','#279d9b','#dd6341','#4d85c2','#d7473a','#3982b5','#267c7f','#a67040','#118b9d','#cf5838','#de833e','#4389a5'][model];
 const sign=v=>v<0?-1:1;
 function body(l,r,w,z,h,col,top=tone(col,1.18),taper=0,offset=0){
  let e=sign(dy)>0?r:l,ee=sign(dy)>0?r-taper:l+taper,k=sign(sy)*w;
  quad([[l,k,z],[r,k,z],[r-taper,k*.91,z+h],[l+taper,k*.91,z+h]],tone(col,sy<0?.92:.83));
  quad([[e,-w,z],[e,w,z],[ee,w*.91,z+h],[ee,-w*.91,z+h]],tone(col,dy>0?.76:.6));
  quad([[l+taper,-w*.91,z+h],[r-taper,-w*.91,z+h],[r-taper,w*.91,z+h],[l+taper,w*.91,z+h]],top);
 }
 function stripe(l,r,w,z,h,col){
  let v=sign(sy)*w;
  quad([[l,v,z],[r,v,z],[r,v,z+h],[l,v,z+h]],col,null)
 }
 function lamps(length,width,z){
  for(let s of [-1,1]){
   let [x,y]=p(length*sign(dy),s*width,z);
   dot(x,y,3,1.9,dy>0?'#fff6bd':state?'#a92322':'#ff3324',ink,.7);
   if(state&&dy>0)dot(x,y,1.7,1.2,white)
  }
 }
 function wheel(u){
  let [x,y]=p(u,sign(sy)*W,6),r=5.6,w=max(2,r*Math.abs(dx));
  dot(x,y,w,r,'#112234',ink,1);dot(x,y,w*.61,r*.6,'#91a3af');dot(x,y,w*.32,r*.35,dark);
  if(state)line([x,y],[x+(state===1?w*.5:0),y+(state===1?0:3)],white,1.5)
 }
 function windows(l,r,z,h,n){
  let step=(r-l)/n;
  stripe(l,r,W*.97,z-1,h+2,dark);
  for(let j=0;j<n;j++){
   let x=l+j*step;stripe(x+.9,x+step-.9,W*.98,z,h,j%3===1?'#315977':'#477696');
   stripe(x+.9,x+step-.9,W*.98,z+h-3,2,'#99d9e0')
  }
 }
 function front(z,h,l=L,w=W,t=2){
  let u=l*sign(dy),v=w*.82;
  quad([[u,-v,z],[u,v,z],[u-t*sign(dy),v*.94,z+h],[u-t*sign(dy),-v*.94,z+h]],'#214059');
  line(p(u-t*sign(dy),-v*.8,z+h-2),p(u-t*sign(dy),v*.8,z+h-2),sky,1.4)
 }
 if(model<8){
  quad([[-L,-W,0],[L,-W,0],[L,W+3,0],[-L,W+3,0]],'#13243277',null);
  body(-L,L,W-1,3,6,dark);
  if(model===0){
   body(-L,L,W,7,10,c);body(-L+3,L-7,W-1,17,11,ink,'#f1ca58',6);
   windows(-L+9,L-13,18,8,2);front(17,9,dy>0?L-7:L-3,W-1,6)
  }else if(model===2||model===3){
   body(-L,L-27,W,9,27,model===2?'#e4dfd0':'#93bacc');
   stripe(-L+2,L-28,W,15,5,c);
   for(let f=-L+4;f<L-29;f+=5)stripe(f,f+1,W,22,12,'#5e7685');
   body(L-25,L,W,8,23,c,c,2);windows(L-22,L-4,17,11,2);
   if(dy>0)front(17,11);
  }else if(model===6||model===7){
   body(-L+1,L-1,W,9,5,'#8c6949');
   if(model===6){body(-L+2,L-2,W-1,14,23,c);for(let j=-L+4;j<L-3;j+=5)stripe(j,j+1.6,W-.6,15,21,'#215359')}
   else{stripe(-L,L,W,12,7,c);for(let j=-L+1;j<L;j+=13)stripe(j,j+2,W,12,11,ink)}
  }else{
   body(-L,L,W,8,26,'#e5ebeb',white,model===4?5:1);
   stripe(-L,L,W,9,6,c);windows(-L+4,L-4,17,13,model===4?3:6);front(17,12,L-1,W,model===4?4:1);
   body(-19,2,W*.6,34,3,'#9faeb7');
   for(let j=-15;j<0;j+=4)line(p(j,-7,38),p(j,7,38),'#526774',1.3);
   if(model===4)line(p(-21,0,37),p(-5,0,43),ink,2);
   if(model===1&&state===0){stripe(17,32,W,7,24,ink);stripe(23,26,W,7,24,'#a0dfec')}
  }
  wheel(-L*.64);wheel(L*.64);if(model===3||model>=4)wheel(-L*.35);
  lamps(L,W*.65,11)
 }else if(model<10){
  if(state)for(let i=0;i<4;i++)for(let t of [-1,1]){
   let u=-L+25-i*9-state*4;line(p(u,t*(W+i*3),0),p(u-8,t*(W+i*3+3),0),'#defcffe0',3)
  }
  if(state)for(let j=0;j<19;j++){
    let a=j*6.8+state*2.1,u=-L+7-9*sin(a*.3),v=W*.81*cos(a);
    dot(...p(u,v),1.5+1.6*sin(a)**2,1,'#dafbfbb0')
  }
  let hull=[[-L,-W],[L-37,-W],[L,0],[L-37,W],[-L,W]];
  for(let z=0;z<17;z+=3)quad(hull.map(([x,y])=>[x,y,z]),z<5?c:z<14?ink:'#abbdbf',null);
  body(-L+7,-L+48,W-5,17,24,white);body(-L+9,-L+42,W-2,41,10,ink,white);
  if(model===8){body(-L+44,L-33,W-5,17,17,white);stripe(-L+43,L-36,W-4,20,10,ink);
   for(let i=-30;i<=39;i+=9)stripe(i,i+2,W-4,20,10,white);
   body(-20,27,16,34,6,'#7b9397');for(let i=-17;i<25;i+=6)line(p(i,-13,41),p(i,13,41),ink,1.3)
  }
  else for(let i=0;i<3;i++)body(-36+i*31,-8+i*31,W-5,17,17,[c,'#297e85','#d8a138'][i]);
  for(let t of [-1,1]){for(let j=-L+9;j<L-40;j+=14)line(p(j,t*W,17),p(j,t*W,23),white,1);
   line(p(-L+9,t*W,23),p(L-40,t*W,23),white,1.5);line(p(L-40,t*W,23),p(L,0,23),white,1.5)}
  line(p(-L+26,0,51),p(-L+26,0,72),ink,2);lamps(L-30,15,20)
 }else{
  if(model===11){
   for(let t of [-1,1]){
    quad([[34,0,13],[-34,t*84,14],[-48,t*84,14],[-12,0,13]],'#cedbe2');
    quad([[-54,0,14],[-79,t*41,16],[-88,t*40,16],[-76,0,13]],c);
    line(p(-8,t*46,9),p(14,t*46,9),ink,11);
    dot(...p(-37,t*83,15),2.6,2.6,t>0?'#f74c3a':'#62dbaa')
   }
   body(-L,L,W,6,25,'#e4eaed',white,17);stripe(-69,66,W*.94,17,5,c);
   quad([[-L,0,21],[-L+6,0,61],[-L+15,0,61],[-L+39,0,26]],c);
   if(dy>0)front(18,9,L-7,W,8);
   dot(...p(25,0,32),state===2?3:1.5,1.6,state===2?'#fc5436':white);
   line(p(-68,0,50),p(-53,0,30),white,2);
   for(let i=-48;i<55;i+=8)stripe(i,i+3,W,22,4,ink)
  }else{
   line(p(-L,0,18),p(10,0,15),ink,8);line(p(-L,0,18),p(-L,0,33),c,5);
   body(-19,L-6,W,8,21,c,c,6);windows(7,35,14,12,2);
   if(dy>0)front(15,10,L-10,W,5);
   for(let j of [-1,1]){
    line(p(-15,j*11,2),p(37,j*11,2),ink,2.6);
    for(let u of [-9,26])line(p(u,j*9,9),p(u,j*11,2),ink,2)
   }
   line(p(9,0,27),p(9,0,38),ink,4);
   let angle=state*PI/4;
   for(let i=0;i<4;i++){
    let t=angle+i*PI/2;line(p(9,0,38),p(9+49*cos(t),49*sin(t),38),state?'#33485fa6':ink,3);
    line(p(9+45*cos(t),45*sin(t),38),p(9+49*cos(t),49*sin(t),38),gold,2)
   }
   dot(...p(9,0,39),4,2,white,ink);dot(...p(-L,0,30),8,8,'#d9f0f263',ink);
   line(p(-L-8*cos(angle*2),0,30-8*sin(angle*2)),p(-L+8*cos(angle*2),0,30+8*sin(angle*2)),ink,2)
  }
 }
}
function terrain(id){
 let lawn=id===700;
 slab(0,0,16,16,0,lawn?'#76a453':id===701?'#a48561':'#b1b3aa',lawn?'#76a453':id===701?'#a48561':'#b1b3aa',2);
 for(let i=0;i<650;i++){
  let x=.15+15.7*rnd(),y=.15+15.7*rnd(),[u,v]=P(x,y);
  dot(u,v,.45+rnd()*1.8,.32+rnd()*.67,i%2?'#1e3b282b':'#f4e6a430')
 }
 if(id<702)return;
 function strip(a,b,u,v,c){if(id===702)slab(a,u,b-a,v-u,0,c);else slab(u,a,v-u,b-a,0,c)}
 strip(2.1,13.9,0,16,'#404e55');strip(2.5,13.5,0,16,'#627075');
 for(let t of [2.8,13])strip(t,t+.18,0,16,white);
 for(let n=0;n<4;n++)strip(7.87,8.13,n*4,n*4+2.4,'#faf3be')
}
function render(ctx,id,width,height){
 g=ctx;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,width,height);g.lineJoin='round';g.lineCap='round';
 ox=width/2;oy=id>=700&&id<704?0:id>=544&&id<572?168:id>=256&&id<544?112:320;
 phase=id%4;variant=floor(id/4);seed=variant*13037+157;style=palettes[variant%8];
 if(id>=1184)venue(variant-296);
 else if(id>=704)residence(floor((variant-176)/24),(variant-176)%24);
 else if(id>=700)terrain(id);
 else if(id>=572){style=palettes[floor((id-572)/8)%8];plant(floor((id-572)/4))}
 else if(id>=544){
  let k=(id-544)%7,v=floor((id-544)/7);seed=561+v;tree(64,168,[.6,1.25,2.35,3.8,3.35,2.55,1.4][k],k>3?3:v);
 }else if(id>=256)transport(floor((id-256)/24),floor((id-256)%24/3),(id-256)%3);
 else if(variant<4)media(variant);
 else if(variant<8)construction(min(2,variant-4));
 else if(variant<=28)landmark(variant);
 else if(variant<48)residence(floor((variant-8)/8),variant%8);
 else commerce(variant)
}
const roofs=new Map(),masks=new Map();
let lastFrame=-1,canvas;
function house(tile,townId,kind,stage,age,zone,pop,occupants,frame,x,y,lot){
 if(frame!==lastFrame){
  if(frame<lastFrame)roofs.clear();
  if(roofs.size>12000||frame%8===0)for(const [n,o] of roofs)if(o.frame<frame-2)roofs.delete(n);
  lastFrame=frame
 }
 let v=Math.imul(lot^(lot>>>8)^Math.imul(kind,37),0x45d9f3b)>>>0;v=(v^(v>>>16))>>>0;
 let key=root.City.art(tile,townId),design;
 if(stage<3)design=4+stage;
 else if(key>0)design=key-1;
 else if(originalSites[kind]!=null)design=originalSites[kind];
 else if(kind===20||kind===32||kind===40)design=(kind===20?16:kind===32?20:24)+(tile===lot?0:tile===lot+1?2:((tile-lot)&1)?3:1);
 else if(kind===7||kind>=66&&kind<=69)design=tile===lot?300:28;
 else if([14,15,16,29,30,58,59,64,65,70,71,104,105].includes(kind))design=296+[2,3,8,9,10,11,18,19,20,23][(v>>>10)%10];
 else if(!occupants||v%5===0){
  design=(v>>>9)%4===0?48+(zone>=3&&pop>=1200?8:0)+v%8:296+(v>>>13)%24
 }
 else{
  let demand=(zone*.65+min(1.5,pop/3500)+min(1.25,occupants/95)+(v%17)/34);
  let level=min(4,floor(demand),floor(age/4)+(occupants>=70?2:occupants>=35?1:0));
  design=176+level*24+v%24
 }
 let id=design*4+((frame+(v>>>8))&3);
 roofs.set(tile,{id,x,y,frame,lot,townId,age,occupants});
 return id
}
function pick(x,y,ground){
 let front=-Infinity,choice=0;
 for(let [tile,a] of roofs){
  if(a.frame<lastFrame-2||a.y<front)continue;
  let u=x-a.x+128,v=y-a.y+320;
  if(u<0||u>=256||v<0||v>=448)continue;
  const alpha=masks.get(a.id),n=v*256+u;
  if(alpha&&(alpha[n>>3]&(1<<(n&7)))){choice=tile;front=a.y}
 }
 return choice||ground
}
function draw(id,ptr,w,h,heap){
 if(!canvas)canvas=document.createElement('canvas');
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 render(ctx,id,w,h);
 let raw=ctx.getImageData(0,0,w,h).data;
 let mask=id<256||id>=704?new Uint8Array(w*h/8):null;
 for(let i=0,j=ptr,n=0;i<raw.length;i+=4,j+=5,n++){
  heap[j]=raw[i];heap[j+1]=raw[i+1];heap[j+2]=raw[i+2];heap[j+3]=raw[i+3];heap[j+4]=0;
  if(mask&&raw[i+3]>=65)mask[n>>3]|=1<<(n&7)
 }
 if(mask)masks.set(id,mask)
}
function description(tile){
 const a=roofs.get(tile);if(!a)return '';
 const d=a.id>>2;
 if(d>=8&&d<=28)return specials[d-8]+' · '+a.age+'년';
 if(d>=296)return venues[d-296]+' · '+a.age+'년';
 if(d>=176)return homes[(d-176)%24]+' · '+tiers[floor((d-176)/24)]+' · '+a.age+'년';
 return d<4?'':d<8?'공사 중 '+(d-3)+'단계':(d<48?['단독주택','복층주택','도시형 빌라','중층 주거동','고층 주거동'][floor((d-8)/8)]:d<56?'상가':'업무 빌딩')+' · '+a.age+'년'
}
const api={homes,venues,specials,house,draw,pick,render,description,reset:()=>{lastFrame=-1;roofs.clear()},setSigns:image=>{atlas=image}};
root.City.modern=api;
if(typeof module!=='undefined')module.exports=api
})(globalThis);
