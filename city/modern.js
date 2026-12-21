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
const speciesNames=['소나무','전나무','참나무','자작나무','느티나무','은행나무','단풍나무','삼나무','버드나무','벚나무','너도밤나무','포플러','눈 덮인 소나무','눈 덮인 전나무','야자나무','열대 활엽수','선인장','자목련','꽃단풍','황금 소나무'];
const greens=[
 ['#142e31','#214842','#306052','#4b805b','#7ea15f','#adc775'],
 ['#122e38','#193f40','#275b56','#3b7562','#589275','#8db888'],
 ['#243727','#344f2f','#527537','#739944','#97b450','#cad770'],
 ['#2b442d','#486832','#739442','#94ba55','#b3cb6e','#d4e997'],
 ['#203531','#204d3c','#387342','#549549','#83b656','#b6da71'],
 ['#624429','#886126','#bb8528','#dbac2f','#efc549','#f9e17e'],
 ['#48252a','#74312a','#a94726','#c96229','#e98b39','#ffb651'],
 ['#183336','#254739','#37634d','#598558','#759c60','#a1b96c'],
 ['#243c2b','#325238','#577e48','#77a058','#98ba6e','#b9cf75'],
 ['#6f4754','#9e5d71','#c8798b','#df96a2','#f3bdc1','#f9dacf']
];
function tree(x,y,size,species=0,stage=3,wind=0){
 const old=seed,s=species%20,ever=[0,1,7,12,13,19].includes(s),snow=s===12||s===13;
 let P=greens[[0,1,2,3,4,5,6,7,8,9,2,3,0,1,4,4,0,9,6,5][s]];
 if(stage===4&&!snow)P=greens[s%2?5:6];
 if(stage>=5)P=['#4c382f','#604934','#7e603f','#927355','#baa27e','#d9c4a5'];
 seed=hashTree(s*131+round(x)*23+round(y)*51+(stage===3?3:stage));
 function hashTree(n){return Math.imul(n,2654435761)>>>0}
 let sway=[0,.56,.12,-.31][wind&3],big=size>2.9;
 g.save();g.translate(x,y);g.scale(size,size);
 dot(1,0,7.5,2.2,'#172b2458');dot(3,-.5,10,2.5,'#132f2723');
 for(let j=0;j<8;j++){let xx=(rnd()-.5)*11;line([xx,0],[xx+rnd()-.5,-rnd()*2.1],'#516533',.49)}
 let bark=s===3?'#ddd9bf':'#825c3d',shade=s===3?'#796e64':'#382f2a';
 function wood(a,b,r,d){
  let X=b[0]-a[0],Y=b[1]-a[1],l=Math.hypot(X,Y)||1,dx=-Y/l,dy=X/l;
  path([[a[0]-dx*r,a[1]-dy*r],[a[0]+dx*r,a[1]+dy*r],[b[0]+dx*d,b[1]+dy*d],[b[0]-dx*d,b[1]-dy*d]],shade);
  line([a[0]-.43*r*dx,a[1]-.43*r*dy],[b[0]-.25*d*dx,b[1]-.25*d*dy],bark,r*.78)
 }
 for(let side of [-1,1])wood([side*3,0],[0,-4],.35,1.2);
 wood([0,0],[-.35,-12],1.45,1.07);wood([-.35,-12],[.5,-26],1.15,.55);wood([.5,-26],[0,-36],.62,.2);
 if(s===3)for(let i=0;i<12;i++)line([-.95,-1.3*i],[-.1+rnd(),-1.3*i-.25],shade,.33);
 function tuft(u,v,r,L,pine=false){
  let n=big?17:10,pts=[];
  for(let i=0;i<n;i++){
   let a=i*TAU/n,R=r*(.72+.42*rnd());pts.push([u+cos(a)*R,v+sin(a)*R*(pine?.52:.84)])
  }
  path(pts,P[max(0,L-2)]);
  path(pts.map(([a,b])=>[a-.25,b-r*.21]),P[L-1]);
  for(let j=0;j<(big?18:5);j++){
   let a=rnd()*TAU,d=r*Math.sqrt(rnd()),dx=cos(a)*d,dy=sin(a)*d*(pine?.47:.78),t=u+dx+((j&3)?0:sway*.52),z=v+dy-r*.22;
   let light=min(5,max(0,L+floor(rnd()*2.3-(dy+dx*.45)/r-1)));
   let w=r*(.14+.22*rnd());
   if(pine)path([[t-w,z+w*.9],[t+.4*w,z-w],[t+w,z+w*.5],[t,z]],P[light]);
   else path([[t-w,z],[t-w*.3,z-w*.75],[t+w,z-.25*w],[t+.52*w,z+w*.56],[t-w*.38,z+w*.35]],P[light])
  }
 }
 if(s===16){
  for(let side of [-1,1]){
   let h=side<0?-16:-11;
   for(let [c,w] of [['#2b5044',4.4],['#65965b',3],['#a0be72',.8]]){
    line([0,0],[0,-30],c,w);line([0,h],[side*7,h-2],c,w);line([side*7,h-2],[side*7,h-12],c,w)
   }
  }dot(-7,-29,1.4,1,redFlower())
 }else if(s===14){
  for(let i=0;i<11;i++){
   let a=i*TAU/11,l=11+4*rnd(),dx=l*cos(a),dy=8*sin(a);
   for(let j=0;j<11;j++){
    let f=j/11,X=f*dx,Y=-31+f*dy-5*sin(PI*f)+f*sway;
    line([X,Y],[X+dx/11,Y+1.2],P[2+i%3],1);
    for(let h of [-1,1])line([X,Y],[X+dx*.13+h*.55,Y+1.4+1.5*sin(PI*f)],P[h+3],.68)
   }
  }
 }else if(ever){
  const tall=[1,7,13].includes(s);
  let layers=tall?10:7;
  for(let j=0;j<layers;j++){
   let f=j/layers,y0=-(tall?9:13)-f*(tall?32:24),r=(tall?10:12)*(1-f*.79);
   for(let side of [-1,1]){
    let end=side*r*(.86+.25*rnd()),lift=tall?3:-(2+rnd()*3),a=y0+lift,tip=end+sway*.38;
    wood([0,y0-1],[end,a],.57,.12);
    if(stage>=5&&rnd()<(stage===6?1:.6))continue;
    let arr=[[0,y0-5],[tip,a-1.6],[tip*1.08,a+.55]];
    for(let k=9;k>=0;k--)arr.push([end*k/10,y0+lift*k/10+.4+1.8*rnd()]);
    path(arr,P[0]);
    for(let k=0;k<4;k++){
     let q=(k+.36)/4,u=tip*q,v=y0-2+lift*q;
     tuft(u,v,1.6+r*.19,min(5,(side<0?3:2)+floor(f*2)),true);
     if(snow)line([u-1.6,v-1],[u+1.4,v-1.5],k%2?'#d8eeee':'#b7d3df',1.65)
    }
   }
  }
  if(stage<6)tuft(sway*.35,tall?-40.1:-37,1.96,5,true)
 }else{
  const narrow=s===3||s===11,willow=s===8;
  let crowns=[];
  for(let j=0;j<16;j++){
   let side=j%2?1:-1,f=j/16,x0=(rnd()-.5)*1.2,y0=-8-17*f;
   let d=(narrow?6:10.4)*(1-.42*f),X=side*(.55+.53*rnd())*d,Y=y0-5-4*rnd();
   if(willow)Y-=2;
   let mid=[X*.51,Y+2+rnd()*3];wood([x0,y0],mid,.76,.43);wood(mid,[X,Y],.48,.12);
   for(let q of [-1,1])wood(mid,[X+q*1.8,Y-1-rnd()*2],.34,.08);
   if(stage===6||stage===5&&j%4)continue;
   crowns.push([X,Y,(narrow?2.8:4.4)+rnd()*1.5,side===1?2:3]);
   if(j%2===0)crowns.push([X*.25,Y-2,4.4,3]);
  }
  if(stage<5)crowns.push([sway*.5,-34,4.9,4]);
  for(let i=0;i<crowns.length;i++){
   let [X,Y,R,L]=crowns[i];tuft(X,Y,R,L);
   tuft(X-R*.18,Y-R*.41,R*.74,L+1);
   if(willow&&Math.abs(X)>5)for(let k=0;k<5;k++){
    let a=X-2+k,d=5+rnd()*6;line([a,Y],[a+sway,Y+d],P[2+k%3],.48)
   }
  }
 }
 function redFlower(){return '#ef7561'}
 g.restore();seed=old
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
    let lit=(j*7+level*5+variant+side*3)%13===0;
    rect(X-1,Y-1,W+2,H+2,side?dark:trim);
    rect(X,Y,W,H,grad([X,Y],[X+W,Y+H],lit?'#fff2a5':side?'#507489':'#99d4df',lit?'#ef9543':side?'#203d56':'#34577a'));
    // In one dwelling per block a curtain parts or a blind rolls up.
    // Draw the folds inside the glass, behind the window mullion.
    if(variant>=176&&variant<296&&side===variant%2&&level===0&&j===0){
     const part=[.08,.22,.39,.26][phase];
     if(variant%3===0){
      const fall=H*(.27+part);
      rect(X,Y,W,fall,'#ead8b3');
      for(let r=2;r<fall;r+=3)rect(X,Y+r,W,.75,'#ad926c');
     }else{
      const hem=W*part;
      for(const start of [X,X+W-hem]){
       rect(start,Y,hem,H,'#f9e6c6de');
       rect(start,Y,max(.35,hem*.25),H,'#b9a082b5')
      }
     }
    }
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
  rect(0,h+1,w,1,'#96e6f2')
 })
}
function antenna(x,y,z,h){
 let [u,v]=P(x,y,z);
 for(let s of [-1,1])line([u+8*s,v],[u,v-h],ink,2.3);
 for(let i=0;i<7;i++){let f=i/7,k=(1-f)*7*(i%2?1:-1);line([u+k,v-h*f],[u-k*.8,v-h*(f+1/7)],i%2?white:'#df5139',2.8)}
 dot(u,v-h,phase===1?3.2:2.6,phase===1?3.2:2.6,phase===1?'#ff4422':'#9e3125',white,.9)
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
 
}
const tourist=['카지노','목욕탕','동물원','PC방','당구장','수족관','워터파크','식물원','전망대','케이블카','볼링장','노래방','서점','캠핑장','미니골프장','관광특구','낚시터','오락실'];
const venues=['축구 경기장','영화관','식당','여관','호텔','야구장','수영장','공연장','카페','제과점','전통시장','백화점','병원','학교','도서관','미술관','소방서','경찰서','우체국','은행','주유소','체육관','놀이공원','컨벤션센터','사우나'];
// Purpose-built urban lots. Each animation belongs to a fixture on the lot.
function specialty(k){return districtLot(k)}
function civicArt(k){return districtLot(30+k)}
const schools=['유치원','초등학교','중학교','고등학교','대학교'];
const schoolKeys=['kg','primary','middle','high','university'];
const schoolBase=4628,schoolEnd=schoolBase+4*schools.length;
function districtLot(k){
 const ivory='#f7eed7',brass='#ebb44d',cedar='#915333',post='#563b30',
  teal='#226d70',slate='#354b5d',sea='#207e9a',jade='#72a46e',chili='#ae382a',
  glass='#89c6ce',linen='#e2d4b2',foam='#bff4ec',q=phase*PI/2;
 const link=(a,b,c,t=1)=>line(P(...a),P(...b),c,t);
 function sign(x,y,z,w,h,name,c=slate,fg=ivory,right=0){
  panel(x,y,z,8*w,h,right,(W,H)=>{
   rect(-1,-1,W+2,H+3,'#102134ab');rect(0,0,W,H,c);
   rect(.7,.5,W-1.4,1,'#ffffff75');rect(.7,H-1.5,W-1.4,1,'#00000040');
   g.font='bold '+min(H-3,floor((W-3)/name.length))+'px "Malgun Gothic",sans-serif';
   g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.fillText(name,W/2,H*.54,W-3)
  })
 }
 function stairs(x,y,w,num){
  for(let j=0;j<num;j++)box(x,y+j*.43,w,.44,0,(num-j)*2.15,'#d9d8c9',.82,.55)
 }
 function door(x,y,z,w,h,trim=post){
  panel(x,y,z+h,8*w,h,0,(W,H)=>{
   rect(0,0,W,H,trim);rect(1.6,1.8,W-3.2,H-1.8,grad([0,0],[W,H],glass,dark));
   rect(W*.5-1,1,2,H-1,trim);for(let i of [-1,1])rect(W*.5+3*i-1,H*.48,1.5,H*.25,brass);
   rect(0,H-3,W,2.5,trim);rect(1,H-1,W-2,1,ivory)
  })
 }
 function windows(x,y,z,w,h,n,side,finish=0){
  panel(x,y,z,w*8,h,side,(W,H)=>{
   rect(0,0,W,H,side?'#1c3449':'#284556');
   for(let i=0;i<n;i++){
    const dx=W*i/n+1.1,dw=W/n-2.2;
    const a=finish===2||finish===1&&i%3===0;
    rect(dx,1,dw,H-2,grad([dx,1],[dx+dw,H-1],a?'#ffdfa2':side?'#5e9db0':'#b1dfea',a?'#ba6b32':side?'#1e445c':'#39708a'));
    if(finish===1){rect(dx,1,dw*.19,H-2,'#f6efe094');rect(dx+dw*.8,1,dw*.2,H-2,'#edddbd77')}
    if(finish===2){rect(dx+dw*.45,0,1.5,H,post);rect(dx,H*.65,dw,1,post)}
    if(finish===0)path([[dx,2],[dx+dw*.75,2],[dx+dw*.25,H*.48],[dx,H*.57]],'#fffef22c');
    rect(dx,1,dw,1,'#fafffdaa')
   }
   rect(0,H-2,W,1.65,'#d3d9cc')
  })
 }
 function garden(x,y,w,t=1){
  box(x,y,w,.92,0,5,'#baa98a',.6,.65);
  for(let i=0;i<w*1.9;i++){
   let a=x+.2+i*.5,b=y+.46+.14*sin(i*2);
   dot(...P(a,b,6),3.8,3.8,'#255949');dot(...P(a-.04,b,8),3.4,2.5,t?'#558756':'#567763');
   dot(...P(a-.12,b,9.4),2.1,1.4,t?'#91b850':'#7ca486');
   if(i%3===0)dot(...P(a+.18,b+.15,8),1.5,1,t?'#fdd591':'#eab4c6')
  }
 }
 function steam(x,y,z,n,c){
  for(let j=0;j<n;j++){
   let prev=P(x+j*.42,y,z);
   for(let i=1;i<9;i++){
    let f=i/8,next=P(x+j*.42+(.12+.24*f)*sin(q+j+1.6*PI*f)+.39*f,y,z+f*(19+2*cos(q+j)));
    line(prev,next,c,2.6-i*.22);prev=next
   }
  }
 }
 function banner(x,y,z,h,c,length){
  link([x,y,z],[x,y,z+h],slate,2.7);dot(...P(x,y,z+h),2,2,brass);
  let [u,v]=P(x,y,z+h-2),top=[],bottom=[];
  for(let j=0;j<=8;j++){
   let a=j/8,b=sin(7*a+q)*a*1.8+a*1.8;
   top.push([u+length*a,v+b]);bottom.unshift([u+length*a,v+b+length*.57])
  }
  path([...top,...bottom],c,slate,.6);
  if(c===ivory||c===white){
   dot(u+length*.47,v+length*.3,3.1,3.1,'#df6550');
   dot(u+length*.53,v+length*.39,2.5,1.75,'#2f658e')
  }else{
   line([u+2,v+2],[u+length*.75,v+3+sin(q)*.8],brass,.9);
   line([u+2,v+4],[u+length*.62,v+5+sin(q)*.8],ivory,.8)
  }
 }
 function koreanRoof(x,y,w,d,z,h,col){
  // Swept eaves, glazed barrel tiles, a raised ridge and the bracket below.
  const r=w*.24;
  function tile(t,v){
   let e=2*t-1;
   return P(x+w*t+v*r*(1-2*t),y+d-v*d*.5,z+h*v+(1-v)*(6*e**4))
  }
  const ne=P(x+w,y,z+6),nw=P(x,y,z+6),a=P(x+r,y+d*.5,z+h),b=P(x+w-r,y+d*.5,z+h);
  let eaves=[];for(let i=0;i<=26;i++)eaves.push(tile(i/26,0));
  path([nw,ne,b,a],col,ink);path([nw,a,eaves[0]],tone(col,1.13),ink);
  path([ne,b,eaves[26]],tone(col,.66),ink);
  for(let i=1;i<16;i++)line(P(x+w,y+i*d/16,z+5),b,tone(col,.85),1.65);
  path([...eaves,b,a],grad(a,eaves[0],tone(col,1.38),tone(col,.7)),ink);
  for(let i=0;i<=26;i++){
   line(tile(i/26,0),tile(i/26,1),tone(col,.58),2.35);
   line(tile(i/26,0),tile(i/26,1),tone(col,1.48),.93);
   dot(...tile(i/26,0),1.75,1.4,col,'#c0d2c3',.57)
  }
  for(let i=0;i<26;i++){
   let [ax,ay]=eaves[i],[bx,by]=eaves[i+1];
   line([ax,ay+2.8],[bx,by+2.8],teal,3.2);
   if(i%2===0)dot(ax,ay+3,1.28,1.03,brass)
  }
  line(ne,b,tone(col,1.4),2.6);line(b,eaves[26],tone(col,1.47),2.7);
  line(a,b,ink,5);line(a,b,tone(col,1.32),3);for(let p of [a,b])dot(...p,2.4,2.6,tone(col,1.45),ink)
 }
 function blind(x,y,z,w,d,fill,n){
  for(let i=0;i<n;i++){
   let a=x+i*w/n,b=a+w/n,c=i%2?ivory:fill;
   path([P(a,y,z),P(b,y,z),P(b,y+d,z-6),P(a,y+d,z-6)],c,post,.4);
   panel(a,y+d,z-6,w*8/n,4,0,(W,H)=>{rect(0,0,W,H,c);dot(W/2,H,W/2,2.35,c)})
  }
 }
 function lantern(x,y,z,r){
  link([x,y,z+11],[x,y,z],post,1.5);
  let [u,v]=P(x,y,z);dot(u,v,r,r*1.33,'#bf3e2a',post,1);dot(u-.6,v,r*.7,r*1.19,'#ef7740');
  for(let j of [-.65,0,.65])line([u-r*.73,v+j*r],[u+r*.73,v+j*r],'#ffbf6f',.8);
  rect(u-r*.54,v+r*1.23,r,2,post)
 }
 function dinerTable(x,y,c){
  let [u,v]=P(x,y,13);
  line([u,v],[u,v+12],dark,3);
  for(let d of [-1,1]){dot(u+d*10,v+8,4,2.7,dark);dot(u+d*10,v+6,4,2.7,c)}
  dot(u,v,9.5,5,dark);dot(u,v-1.5,9.5,4.7,linen,post,.62);dot(u-2,v-1.6,3,1.65,ivory,post,.6);dot(u+3,v-3,1.35,1.7,c)
 }
 function curtainWall(x,y,w,d,z,h,n,m){
  box(x,y,w,d,z,h,'#d9dbc9');
  windows(x+.16,y+d,z+h-1.5,w-.32,h-3,n,0);windows(x+w,y+d-.16,z+h-1.5,d-.32,h-3,m,1)
 }
 function ripples(x,y,w,d,z){
  slab(x,y,w,d,z,'#2393aa',teal);
  slab(x+.15,y+.15,w-.3,d-.3,z,'#4bbec5');
  for(let i=0;i<10;i++){
   let a=x+.34+(i%5)*(w-1.6)/5,b=y+.42+floor(i/5)*(d-.95)+sin(q+i)*.1;
   link([a,b,z],[a+.43+.2*sin(q+i*.9),b,z],foam,1.1)
  }
 }
 if(k>=40&&k<40+tourist.length){
  const n=k-40,name=tourist[n],red='#cc4b42',pine='#285849',mint='#64e0bf',blue='#2266a6';
  const badge=(z=36,c=pine)=>{for(const x of [4.5,11.5])box(x,13,.26,.3,0,z-8,cedar);sign(3.4,13.4,z,9.3,17,name,c,ivory)};
  const disk=(x,y,z,w,h,c)=>{let [u,v]=P(x,y,z);dot(u,v,w,h,c,ink,1.2);dot(u-2,v-h*.35,w*.65,h*.37,'#ffffff52')};
  function tent(x,y,c){
   const a=P(x,y),b=P(x+4,y),d=P(x+4,y+4),e=P(x,y+4),f=P(x+2,y,28),h=P(x+2,y+4,28);
   path([a,f,h,e],tone(c,1.21),ink);path([f,b,d,h],tone(c,.77),ink);path([e,h,d],c,ink);
   path([P(x+.7,y+4),P(x+2,y+4,21),P(x+3.2,y+4)],dark,ivory);
   line(f,h,white,2)
  }
  yard([2,7,8,9,13,14,15,16].includes(n));
  if(n===0){
   // Layered art-deco rotunda, ruby and polished brass.
   for(let i=0;i<4;i++){
    const w=12-2*i;
    box(2+i,2+i,w,w,30*i,29,'#4e1e38');
    windows(2.3+i,14-i,30*i+25,w-.6,18,8-i,0,2);
    windows(14-i,13.7-i,30*i+25,w-.6,18,8-i,1,2);
    box(1.8+i,1.8+i,w+.4,w+.4,30*i+27,3,brass);
   }
   for(let i=0;i<4;i++)box(5.3+i*1.55,9,.52,.52,120,18+9*(i===1||i===2),brass);
   let [x,y]=P(8,8,163);
   path([[x,y-19],[x+16,y],[x,y+19],[x-16,y]],'#b62342',brass,3);
   path([[x,y-13],[x+9,y],[x,y+13],[x-9,y]],phase===2?'#fff7ac':'#fa7e82');
   box(3.6,13.9,8.8,1.6,27,7,'#842038');door(6,14,0,4,26);
   sign(4,15.5,42,8,18,name,'#761e35',gold);
   for(let i=0;i<15;i++)dot(...P(4+i*.59,15.6,21),i%4===phase?2.35:1.35,1.6,i%4===phase?white:brass);
  }else if(n===1){
   box(1.8,2.2,11.6,9.5,0,48,'#b46e54');
   for(let i=1;i<11;i++)link([1.8,11.7,4*i],[13.4,11.7,4*i],'#e5bb8c',.7);
   windows(13.4,11,43,8,17,6,1);windows(2.5,11.7,26,4,19,4,0,2);
   door(7.5,11.7,0,3,27);
   koreanRoof(1,1.4,13.2,11,48,19,'#345b66');sign(4.6,12.25,45,7,16,name,teal);
   box(9,3,1.6,1.6,56,66,'#aa593e');
   for(let z of [88,105,119])box(8.9,2.9,1.8,1.8,z,4,linen);
   steam(9.3,3.5,125,3,'#fff9ecbb');garden(2,12.8,3)
  }else if(n===2){
   ripples(9,6,4,6,.5);
   for(let x of [2,5,12])tree(...P(x,3),1.48,14);
   for(let i=0;i<8;i++)box(1.5+i*1.72,11.7,.28,.3,0,14,post);
   for(let z of [6,12])link([1.5,11.75,z],[13.8,11.75,z],cedar,2);
   let [x,y]=P(6,8,28),a=sin(q)*3;
   for(let d of [-10,-7,7,10])line([x+d,y],[x+d,y+28],cedar,3);
   dot(x,y,17,10,'#f7be53',post);line([x+10,y],[x+15+a,y-42],brass,11);
   for(let i=0;i<6;i++)dot(x+9+a*i/6+i,y-i*7,3,3,cedar);
   for(let j of [-3,3])line([x+15+j+a,y-40],[x+14+j+a,y-53],post,2);
   dot(x+18+a,y-44,10,6,brass,post);dot(x+17+a,y-46,1.8,1.8,ink);
   badge(28)
  }else if([3,4,10,11,12].includes(n)){
   const col=({3:'#284080',4:'#216451',10:'#be4645',11:'#8a437f',12:'#915731'})[n];
   const h=({3:80,4:58,10:48,11:94,12:71})[n];
   box(2,1,11.8,11,0,h,col);
   for(let z=6;z<h-21;z+=24){
    windows(13.8,11.7,z+18,10.4,17,6,1,n===12?2:0);
    windows(2.5,12,z+18,10.6,17,5,0,n===12?2:0);
    box(1.95,.95,11.9,11.1,z+18,2,ivory)
   }
   door(6.5,12,0,3,25);sign(2.5,12,h-1,10.8,19,name,col);
   roofUnit(9,2,h);garden(10,12.7,3);
   const [x,y]=P(7,8,h+25);
   if(n===3){
    rect(x-5,y+10,10,17,slate);rect(x-28,y-19,56,36,ink);rect(x-25,y-16,50,29,'#121338');
    for(let i=0;i<10;i++){let a=4+15*(1+sin(q+i*.9))/2;rect(x-22+i*4.6,y+10-a,3,a,i%2?mint:'#d470ff')}
    for(let z of [29,54])link([13.8,12,z],[13.8,1,z],mint,2)
   }else if(n===4){
    for(let j of [-1,1])line([x-21*j,y+24],[x+21*j,y-29],sand,4);
    dot(x,y,20,20,dark,white,1.8);dot(x,y,11,11,white);dot(x,y-4,3.4,3.4,null,dark,2);dot(x,y+3,4.5,4,null,dark,2);
    dot(x-10+sin(q)*3,y-11,3.3,2,sky)
   }else if(n===10){
    for(let i=-1;i<=1;i++){
     let X=x+i*17,Y=y+Math.abs(i)*5;
     dot(X,Y,8,17,white,slate);dot(X,Y-21,5,9,white,slate);
     rect(X-4,Y-15,8,5,red)
    }
    disk(8.5+sin(q+.35),10,h+12,12,12,blue)
   }else if(n===11){
    line([x-21,y+25],[x+13,y-14],dark,10);line([x-19,y+23],[x+14,y-13],glass,4);
    dot(x+14,y-16,14,14,linen,ink,2);
    for(let i=-1;i<=1;i++)line([x+3,y-21+i*4],[x+25,y-12+i*4],slate,1);
    for(let i=0;i<4;i++)dot(x-28+i*6,y-18-i*5,i===phase?4.5:3,3,i===phase?white:'#e787f2')
   }else{
    for(let i=0;i<7;i++)box(2+i*1.3,8,1.26,3.5,h,20+5*(i%3),[chili,teal,brass][i%3]);
    for(let i=0;i<7;i++)box(2+i*1.3,8,1.26,3.5,h+11,2,ivory);
    banner(13,11,h,33,pine,24)
   }
   }else if(n===5||n===7){
   const pond=n===5;
   box(2,2,12,10,0,42,pond?blue:pine);
   windows(14,11.8,41,9.6,37,7,1);windows(2.3,12,40,11.4,35,6,0);
   const [x,y]=P(8,7,50);
   dot(x,y,61,48,grad([x-24,y-42],[x+20,y+44],pond?foam:'#e0f4a0',pond?blue:pine),slate,2);
   for(let i=-2;i<3;i++)dot(x,y,60,10+i*i*9,null,'#fff9e76a',1);
   if(!pond)for(let i=0;i<5;i++)tree(x-40+i*21,y+17,1.2,14);
   else for(let i=0;i<4;i++){
    let X=x+23*sin(q+i),Y=y+11*i-24+3*cos(q+i);
    path([[X-5,Y],[X-17,Y-6],[X-17,Y+6]],brass);
    dot(X,Y,10,5,i%2?white:brass);dot(X+6,Y-1,1,1,ink)
   }
   for(let i=1;i<4;i++)dot(x,y,i*16,48,null,'#effff7ad',1.5);
   door(6,12,0,3,28);badge(42,pond?blue:pine);
   if(!pond)banner(13,10,40,34,red,23)
  }else if(n===6){
   ripples(1,1,13,12,.5);box(2,2,2,2,1,78,teal);
   box(1.1,1.1,4,4,79,4,brass);
   for(let i=0;i<17;i++)box(1.5,5,1.6,.35,4+i*4.5,2,white);
   const tube=f=>P(4+7*f+2.5*sin(f*10),4+6*f,85-78*f);
   for(let i=0;i<60;i++){
    line(tube(i/60),tube((i+1)/60),chili,16);line(tube(i/60),tube((i+1)/60),brass,13)
   }
   dot(...tube(.22*phase+.17),7,5,blue,ivory,2);tree(...P(13,2),1.45,14);badge(25,sea)
  }else if(n===8||n===9){
   tree(...P(3,3),1.51,1);
   if(n===8){
    box(5,5,5,5,0,24,slate);box(6,6,3,3,24,145,ivory);
    for(const z of [40,100,150])box(5.9,5.9,3.2,3.2,z,4,red);
    box(7,9,1.7,.6,40+36*(1+sin(q+.35)),17,teal);
    box(3,3,9,9,167,7,red);curtainWall(3.4,3.4,8.2,8.2,174,26,8,8);
    box(3,3,9,9,200,5,red);box(7,7,1,1,205,42,white);disk(7.5,7.5,248,3,3,phase?red:white);
   }else{
    for(let x of [2,13]){box(x,6,.8,.8,0,80+x*3,slate);box(x-1,5,3,3,80+x*3,6,red)}
    for(let i of [0,1]){
     link([2,5+i*3,86],[13,5+i*3,119],ink,2);
     let x=7.5+4*sin(q+.4+i*PI),z=80+3*x;
     link([x,5+i*3,z],[x,5+i*3,z-13],ink,3);
     curtainWall(x-1.5,4+i*3,3,2,z-32,19,3,2);
     box(x-1.5,4+i*3,3,2,z-36,5,i?brass:red)
    }
   }
   garden(2,12,3);garden(10,12,4);badge(32,slate)
  }else if(n===13){
   tree(...P(4,3),1.7,1);tree(...P(10,3),1.6,7);
   tent(2,6,brass);tent(9,4,red);
   disk(9,10,1,11,6,post);disk(9,10,7,7,6+phase,red);disk(9,10,9,4,3+phase,brass);
   steam(9,10,16,2,'#fffcdd99');badge(24)
  }else if(n===14){
   ripples(8,6,5,5,.2);
   for(const [x,y] of [[4,7],[11,3],[6,11]]){
    disk(x,y,1,24,13,'#73c351');disk(x,y,2,4,2,ink);banner(x,y,2,32,red,13)
   }
   box(2,2,3,3,0,41,ivory);let [x,y]=P(3.5,5,32);
   for(let j=0;j<4;j++){let a=j*PI/2+phase*PI/8;line([x,y],[x+24*cos(a),y+24*sin(a)],cedar,6)}
   badge(24)
  }else if(n===16){
   // A deep blue spring and a fixed, raised fish-shaped roadside sign.
   // Keep the broad faces legible at the default 1:4 map scale.
   tree(...P(8,1.4),1.35,1);tree(...P(11,1.7),1.12,6);
   slab(.28,.28,15.44,15.44,1,'#eddb98',pine,2);
   slab(.55,.55,14.9,14.9,1.2,'#50ebef',teal,1.5);
   slab(1,1,14,14,1.3,grad(P(1,1),P(15,15),'#0656aa','#00bed4'));
   for(let i=0;i<24;i++){
    const x=1.6+(i*17%23)*.53,y=1.8+(i*11%25)*.5+.16*sin(i+q);
    link([x,y,2],[x+.78+.22*cos(i+q),y,2],i%2?'#5de8ef':'#acfdf4',1.6)
   }
   for(let i=0;i<4;i++){
    const x=9.3+.4*i,y=4.5+.3*sin(i);
    dot(...P(x,y,2),4.1,2.2,i%2?'#558444':'#769744',pine,.6)
   }
   box(1.1,2,5.9,5.8,0,32,'#c8935e');
   for(let j=1;j<8;j++)link([1.1,7.8,j*4],[7,7.8,j*4],cedar,.85);
   windows(7,7.1,25,4,16,3,1);door(3.1,7.8,0,2,22);
   gable(.6,1.5,6.9,6.8,32,17,pine);
   for(const x of [1.8,6.2])box(x,5,.46,.46,43,55,post);
   const [sx,sy]=P(4,5,92);
   rect(sx-88,sy-42,176,49,'#112939');rect(sx-85,sy-39,170,43,'#fff8d6');
   rect(sx-82,sy-36,164,37,'#003d58');
   path([[sx-46,sy-17],[sx-29,sy-31],[sx-29,sy-3]],'#ffae30');
   dot(sx-59,sy-17,18,12,'#ffbb36');dot(sx-66,sy-19,3.6,3.6,ink);
   g.font='900 32px "Malgun Gothic",sans-serif';g.fillStyle='#ffffff';
   g.textAlign='center';g.textBaseline='middle';g.fillText(name,sx+27,sy-16,102);
   for(let j=0;j<16;j++)box(.75+j*.7,8,.7,1.7,2,2,j%2?'#e08d3a':'#f7b762',.7,.8);
   for(let x of [1.1,8.25]){
    for(let j=0;j<7;j++)box(x,9.7+j*.59,2.7,.59,2,2,j%2?'#ffd17c':'#e99b4a',.74,.7);
    for(let i of [0,2.3])box(x+i,13.35,.36,.36,0,10,post);
    box(x+.48,10.2,1.5,.85,4,6,teal);box(x+.46,10.2,1.54,.85,10,1,ivory);
    const k=q+(x<2?0:PI/2),tip=P(x+5.5,11,51+2*sin(k)),[u,v]=P(x+5.5,11,2);
    const base=P(x+1.45,12,6),bend=[u-10,tip[1]+4],bob=v-5+2*sin(k);
    path([base,bend,tip],null,ink,5);path([base,bend,tip],null,'#ffc650',2.3);
    line(tip,[u,bob],ivory,1.75);
    dot(u,v,12+3*sin(k),5+sin(k),null,foam,2);
    dot(u,bob,5.7,8,ivory,ink,1.4);dot(u,bob-4,5.6,5.7,'#ff3525',ivory,.85)
   }
   garden(5.5,14.3,3)
  }else if(n===17){
   // Marquee lamps chase around the fascia while the paddle tracks the ball.
   const violet='#46275b',rose='#fc6599',night='#1b1736';
   box(1.5,1.6,12.8,10.6,0,64,violet);
   for(const h of [4,33,59])box(1.38,1.48,13.04,10.84,h,2,h===33?mint:rose);
   for(let j=0;j<4;j++){
    const y=12-j*2.55;
    panel(14.32,y,29,17,21,1,()=>{
     rect(0,0,17,21,night);rect(2,2,13,9,'#494a81');
     rect(4+j,4,3,4,brass);rect(3,13,11,2,mint);rect(6,17,5,1,ivory)
    })
   }
   door(5.9,12.3,0,4,30,night);stairs(5.6,12.4,4.6,3);
   for(const x of [2,10.45])panel(x,12.25,30,26,26,0,()=>{
    rect(0,0,26,26,night);
    for(let j=0;j<2;j++){
     let a=2+12*j;rect(a,4,10,20,j?rose:blue);rect(a+1,7,8,8,night);
     rect(a+2,9,5,2,j?brass:mint);rect(a,16,10,2,ivory);rect(a+3,20,4,2,night)
    }
   });
   box(1.4,12.2,13,1.1,31,5,night);
   sign(1.7,13.3,59,12.4,23,name,night,ivory);
   for(let j=0;j<18;j++)dot(...P(1.85+j*.71,13.32,34),1.55,1.55,j%4===phase?'#fffeb3':'#ae6376');
   box(4.5,4,7,6,64,6,night);
   const [u,v]=P(8,7,70);
   dot(u,v,26,12,slate,ink,2);dot(u,v-3,18,8,night,rose,2);
   line([u,v-3],[u-7,v-27],ink,9);line([u-1,v-3],[u-8,v-27],ivory,3);
   dot(u-7,v-29,13,13,red,night,2);dot(u-11,v-34,4,3,ivory);
   panel(14.36,11.95,58,77,22,1,()=>{
    rect(0,0,77,22,night);
    for(let j=0;j<7;j++)rect(4+10*j,2,9,3,j%2?rose:brass);
    const bx=38+sin(q)*18;rect(bx-9,18,18,2,mint);dot(bx,11+cos(q)*4,1.8,1.8,ivory)
   })
  }else{
   ripples(7,3,6,6,1);tree(...P(4,5),1.63,2);tree(...P(11,5),1.5,1);
   for(const x of [3,12])box(x,10,.6,.6,0,65,cedar);
   sign(2,10.7,65,12,29,name,pine,'#fff9bb');banner(3,10,67,28,red,28);
   slab(5,11,6,3,1,linen);garden(1.8,12.2,3);garden(11,12.2,3)
  }
  return true
 }
 if(k!==32)yard(k===3||k===31||k>=33&&k<38);
 if(k===2){
  // Charcoal grill under a tiled canopy and side terrace.
  box(1.5,1.8,11.8,8.3,0,49,'#b45337');
  panel(13.3,10.1,48,66,47,1,()=>{
   for(let j=0;j<10;j++){
    rect(0,j*4.6,66,.75,'#3b283762');
    for(let i=0;i<6;i++)rect(i*11+5*(j%2),j*4.6,.78,4.6,'#612d2a77')
   }
  });
  windows(13.3,9.3,36,6.6,27,4,1,2);windows(1.8,10.1,30,6.5,25,4,0,2);
  door(8.7,10.1,0,2.6,31);sign(2.8,10.1,48,8.8,15,'숯불 식당','#582d29','#ffdda0');
  koreanRoof(.8,1.1,13.3,9.8,49,21,'#43494c');
  box(9.9,3.4,1.25,1.25,61,19,'#7d8383');box(9.6,3.1,1.85,1.85,80,3,slate);
  steam(10.1,3.8,84,2,'#fdf1dc87');
  for(let i=0;i<6;i++){
   let x=2+i*1.07;panel(x,10.4,32,7.9,10,0,()=>{rect(0,0,7.9,10,chili);dot(4,6,2.1,2.1,linen)})
  }
  for(let x of [1.9,8.1,12.4])lantern(x,10.65,25,3.9);
  slab(1.7,10.9,6,3.7,1,'#976440',post);for(let i=0;i<6;i++)link([1.7,11+i*.59,1],[7.7,11+i*.59,1],'#503324',.68);
  dinerTable(3.2,12.55,chili);dinerTable(6,12.55,chili);garden(11,12,2.3);
  tree(...P(14,3),.9,6)
 }else if(k===3){
  // Timber inn enclosing a stone garden.
  for(let i=0;i<5;i++)slab(8,10+i,1.3,.87,1,linen,slate,.56);
  box(2,2,11.4,6.9,0,6,'#a89984');box(2,2,11.4,6.9,6,65,'#eed7ad');
  for(let j=0;j<2;j++){
   let z=36+33*j;
   windows(13.4,8.45,z,6,23,3,1,2);windows(2.3,8.9,z,10.8,23,6,0,2);
   for(let i=0;i<=6;i++)box(2+i*1.84,8.9,.3,.25,z-30,31,post,.78,.7);
   box(1.8,8.84,11.8,.73,z-29,3,cedar);
   if(j){for(let i=0;i<25;i++)link([2+i*.47,9.57,z-26],[2+i*.47,9.57,z-17],post,1.35);
    link([1.8,9.57,z-17],[13.6,9.57,z-17],cedar,2.6)}
  }
  koreanRoof(1,1,13.4,8.9,71,22,'#364452');
  box(1.9,8.8,4.2,4.4,0,37,linen);windows(2.24,13.2,32,3.5,24,2,0,2);
  koreanRoof(1.15,8.1,5.65,5.8,37,18,'#465361');
  stairs(7.15,9,3.2,3);door(7.3,8.9,6,2.9,29);sign(6.35,9.65,42,5.25,15,'여관',post,'#f4e4bd');
  for(let i=0;i<3;i++)lantern(10.7+i,9.7,23,3.1);
  tree(...P(13.3,11.6),1.07,9);garden(10.5,13.2,3.4,0);
  banner(6.6,12.2,0,29,'#922f27',12)
 }else if(k===4){
  // Stepped hotel with a bronze service spine and a rooftop infinity pool.
  curtainWall(1.5,1.5,12,10.6,0,44,8,6);box(1.25,1.25,12.5,11.1,44,5,slate);
  for(let i=0;i<8;i++){
   let z=49+24*i,x=i>=6?3:2,w=i>=6?9.4:10.4,d=i>=6?7.6:8.8;
   box(x,2,w,d,z,24,'#dfdbc7');
   windows(x+.2,2+d,z+23,w-.4,21,6,0,1);windows(12.4,1.8+d,z+23,d-.4,21,5,1,1);
   if(i%2===1)box(x-.22,1.8,w+.44,d+.4,z+22,2,'#eed19a');
   if(i===5)slab(x,9.8,w,1.1,z+24,'#61a079')
  }
  box(2.55,1.55,10.3,8.5,241,6,'#e9ede7');
  ripples(6,2.3,6.1,6.4,247.5);box(3.2,2.3,2.3,5.4,247,11,slate);
  for(let i=0;i<4;i++)box(3.8,3+i,1.25,.45,258,1,'#79a3b3',.82,.4);
  for(let a of [2.15,3.15])box(a,10.86,.58,.61,49,147,'#c39658');
  box(10,10.8,1.7,.91,49,154,'#925d3c');
  for(let j=0;j<3;j++)link([10.15+j*.6,11.73,49],[10.15+j*.6,11.73,202],'#eac985',1.7);
  sign(4,10.8,193,5.8,20,'호텔','#264957','#f4d586');
  // A glass lift between the two vertical brass rails.
  const lift=[55,103,149,101][phase];
  box(10.22,11.76,.98,.42,lift,21,'#895a37');
  panel(10.22,12.18,lift+19,8,17,0,()=>{rect(0,0,8,17,'#ffe5a7');rect(3.5,0,1,17,post)});
  door(6.05,12.11,0,3.45,32,slate);box(4.5,11.8,6,2.45,29,4,'#c49853');
  for(let x of [4.7,10.1])box(x,13.64,.2,.2,0,29,'#edcd86');
  for(let j=0;j<5;j++)dot(...P(5.7+j*.88,14.25,29),1.45,1.35,'#ffecb3');
  slab(6.5,12.15,2.55,3.25,1,'#ab473f');garden(1.6,12.65,2.8);garden(10.8,12.65,2.3)
 }else if(k===8){
  // Coffee greenhouse and terrace.
  curtainWall(1.65,2.3,10.8,7.85,0,53,6,4);
  for(let i=0;i<3;i++){
   let x=1.65+3.6*i;
   let a=P(x,2.3,53),b=P(x+3.6,2.3,53),c=P(x+3.6,10.15,53),d=P(x,10.15,53),u=P(x+1.8,2.3,72),v=P(x+1.8,10.15,72);
   path([a,u,v,d],'#a7e1d9',teal,2);path([u,b,c,v],'#4c999f',teal,2);path([d,v,c],'#d5ebcd',teal,1.5);
   for(let j=0;j<6;j++)link([x+1.8,2.3+j*1.5,72],[x+3.6,2.3+j*1.5,53],ivory,1.3)
  }
  door(5.6,10.2,0,3.1,27,teal);blind(1.45,10.15,34,11.2,1.34,teal,13);
  sign(3.75,10.21,53,6.8,17,'카페',teal);
  panel(12.5,8.2,43,28,28,1,()=>{dot(13,13,13,13,teal,ivory);dot(19,14,3,3,null,ivory,2);
   rect(6,10,11,7,ivory);rect(5,19,15,1.4,ivory);for(let j=0;j<3;j++)line([8+j*3,8],[8+j*3+sin(q+j),4],foam,1.4)});
  dinerTable(3.4,12.8,teal);dinerTable(10.8,12.8,teal);
  // A single warm drink on the terrace, with a fading plume.
  const [cx,cy]=P(10.8,12.8,13);
  dot(cx+6,cy-5,2.8,2.4,null,ivory,1.5);
  rect(cx,cy-8,6,6,ivory);dot(cx+3,cy-8,3.3,1.6,post,ivory,.9);
  for(let i=0;i<6;i++){
   const offset=i*1.5+q;
   line([cx+3+sin(offset)*2,cy-10-i*2],[cx+3+sin(offset+1.5)*2,cy-12-i*2],
    'rgba(255,249,223,'+(.85-i*.1)+')',2.4)
  }
  garden(12.5,9.2,1.7);tree(...P(14,4),1.1,4);
  for(let i=0;i<6;i++)slab(6.3,10.25+i*.7,1.9,.59,.5,ivory)
 }else if(k===9){
  // Brick bakery with a striped canvas awning and bread racks.
  box(1.85,1.75,10.7,9.5,0,65,'#bd6646');
  for(let side=0;side<2;side++)panel(side?12.55:1.85,11.25,65,side?76:85,65,side,(w,h)=>{
   for(let j=0;j<13;j++){
    rect(0,j*5,w,.65,'#ffdda25c');
    for(let i=j%2?5:0;i<w;i+=10)rect(i,j*5,1,5,'#ffdda259')
   }
  });
  for(let i=0;i<2;i++)gable(1.5+i*5.7,1.45,5.7,10.1,65,24,'#93402f');
  windows(12.55,10.6,55,8,32,4,1,2);windows(2.25,11.25,33,6.6,28,4,0,2);
  door(9.35,11.25,0,2.45,32);sign(2.9,11.26,60,8.3,18,'제과점','#763728','#ffe2a6');
  blind(1.5,11.3,40,11.45,1.88,'#b03b36',13);
  box(9.4,3,1.1,1.2,77,23,'#974329');box(9.22,2.9,1.45,1.5,100,2,post);steam(9.8,3.5,102,1,'#e4eee878');
  for(let i=0;i<2;i++){
   box(2.25+i*3.25,12.07,3,1.3,0,10,cedar);
   for(let j=0;j<4;j++){
    let [u,v]=P(2.67+i*3.25+j*.69,12.8,12);dot(u,v,3,5.6,'#e8aa4f',post,.72);
    line([u-1,v-2],[u+1,v-1],ivory);line([u-1,v+1],[u+1,v+2],ivory)
   }
  }
  garden(12.8,10.6,1.5)
 }else if(k===24){
  // Public bath with stone partitions, rooftop spa, flue and bathhouse mark.
  box(1.7,2,11.4,9.8,0,69,'#cfb391');
  for(let i=0;i<6;i++)box(1.61,1.92,11.58,9.96,8+i*10,1.3,'#e2c9ac',.82,.55);
  windows(13.2,11.1,58,8.4,12,6,1);windows(2.3,11.95,58,7.3,10,6,0);
  box(1.35,1.65,12.1,10.5,69,5,'#a07e66');
  ripples(5.9,3.1,6.42,6.83,74.5);
  for(let i=0;i<5;i++){let a=2.3+i*1.9;box(a,10.9,1.76,.45,74,8,'#ead9bb')}
  steam(8.25,6.95,75,3,'#e5fff4bb');
  let [a,b]=P(3.5,4.8,74);
  rect(a-8,b-71,16,71,grad([a-8,b-71],[a+8,b-71],'#e8cfb9','#804833'));
  for(let i=0;i<3;i++)rect(a-8,b-13-20*i,16,6,chili);
  dot(a,b-71,9.5,4,slate,ivory);steam(3.1,4.8,146,2,'#f0f6f3ab');
  stairs(5,11.9,4,3);door(5.35,11.9,6,3.3,26);sign(3.3,12,47,7.25,16,'사우나','#754035');
  panel(9.9,12.05,65,22,29,0,()=>{
   rect(0,0,22,29,ivory);dot(11,20,8,4,null,chili,1.8);
   for(let i=0;i<3;i++)for(let j=0;j<6;j++)line([6+i*5+sin(j),4+j*2],[6+i*5+sin(j+1),6+j*2],chili,1.75)
  });
  garden(10.1,12.85,2.6);tree(...P(2.1,13),.97,2)
 }

 if(k>=33&&k<38){
  const name=schools[k-33],brick='#bc6044',navy='#19416a',pine='#1b5a4f',coral='#e85d47';
  function classrooms(x,y,w,d,levels,wall,belt,bays){
   const front=y+d;
   box(x,y,w,d,0,5,slate);
   for(let i=0;i<levels;i++){
    const z=5+26*i;
    box(x,y,w,d,z,26,wall);
    for(let j=0;j<bays;j++){
     const span=w/bays,a=x+j*span+.25;
     windows(a,front,z+21,span-.5,15,3,0,i===1?1:0);
     link([a,front,z+15],[a+span-.5,front,z+15],'#d8e9dc',.9);
    }
    windows(x+w,front-.45,z+21,d-.9,15,round(d),1);
    box(x-.08,y-.08,w+.16,d+.16,z+24,2,belt,.75,.6)
   }
   const h=5+levels*26;
   box(x-.22,y-.22,w+.44,d+.44,h,4,ivory);slab(x+.16,y+.16,w-.32,d-.32,h+4,'#799d91',slate)
  }
  function clock(x,y,z,r){
   panel(x-r/8,y,z+r,r*2,r*2,0,()=>{
    dot(r,r,r,r,white,navy,2);
    for(let i=0;i<12;i++){const t=i*PI/6;dot(r+.78*r*cos(t),r+.78*r*sin(t),.85,.85,slate)}
    line([r*.57,r*.68],[r,r],ink,2);line([r,r],[1.4*r,.54*r],ink,1.4);dot(r,r,1.6,1.6,chili)
   })
  }
  slab(1,1,13,12.9,.3,'#e2d9bf');
  if(k===33){
   // Low, three-gabled preschool with a padded play yard and working pinwheel.
   const colors=[coral,'#f4af28','#148e98','#357cbe'];
   slab(1,8,12.7,5.8,1,'#60beba',teal);
   dot(...P(5,11,1),32,15,'#f0bc60');dot(...P(11,11,1),21,10,'#e77d57');
   box(1.5,1.6,12,6.8,0,59,'#ffe4a1');
   for(let i=0;i<2;i++){
    windows(13.5,8,53-i*28,6,18,5,1,1);
    for(let j=0;j<3;j++){
     const x=1.5+4*j;
     windows(x+.4,8.4,53-i*28,3.2,18,2,0,1);
     box(x+.1,8.4,3.8,.4,34-i*28,4,colors[j]);
    }
   }
   for(let j=0;j<3;j++)gable(1.3+4.12*j,1.2,4.12,7.7,59,19+(j===1?10:0),colors[j]);
   for(let i=0;i<7;i++)box(13.5,1.6+i*.96,.2,.3,2,56,colors[i%4]);
   door(6.15,8.45,0,2.8,26,teal);blind(5.15,8.45,29,4.75,1.2,coral,9);
   sign(4.1,8.95,49,6.8,19,name,pine,white);
   for(let i=0;i<4;i++)box(2.3+i%2*1.4,10+floor(i/2)*1.5,.2,.2,0,22,teal);
   box(2.1,9.9,2,2,12,3,brass);gable(1.9,9.7,2.4,2.4,22,10,coral);
   path([P(3.9,10,15),P(6.4,10,1),P(6.4,11.5,1),P(3.9,11.5,15)],gold,cedar);
   for(let y of [10,11.5])link([3.9,y,17],[6.4,y,3],coral,2.4);
   for(let i=0;i<19;i++)if(i<8||i>12)box(1+i*.67,13.58,.48,.25,.3,8+(i%2)*2,colors[i%4],.8,.6);
   tree(...P(14,4),1.12,6);garden(10.8,12.5,2.5);
   const [u,v]=P(12.9,10.25,32);
   link([12.9,10.25,1],[12.9,10.25,32],white,3);
   for(let i=0;i<4;i++){
    const a=i*PI/2+phase*PI/8,tip=(d,t)=>[u+d*cos(a+t),v+d*sin(a+t)];
    path([[u,v],tip(15,0),tip(12,.87),tip(7,1)],colors[i],white,.8)
   }
   dot(u,v,3,3,white,teal)
  }else if(k===34){
   // Long elementary school, clock stairwell, striped athletics track and goals.
   slab(3.7,8.2,10.2,5.6,1,'#bd654d',brick);
   slab(4,8.5,9.6,5,1,'#bd654d',ivory,.8);
   slab(4.4,8.9,8.8,4.2,1,'#60a565',white,1.2);
   for(let j=0;j<4;j++)slab(4.55+2.12*j,9,1,4,1,'#78b968');
   link([8.8,8.9,1],[8.8,13.1,1],white);
   dot(...P(8.8,11,1),7,3.5,null,white,1);
   classrooms(1.4,1.4,12,5.9,3,'#f2cc88','#e2a553',3);
   for(let j=0;j<2;j++)solar(6.2,2+j*2.3,6.4,1.9,87.5);
   box(1.25,4.9,3.8,3,0,105,ivory);
   for(let i=0;i<3;i++)windows(1.84,7.9,69-i*19,2.6,14,3,0);
   clock(3.15,7.9,88,12);gable(1,4.6,4.3,3.6,105,18,'#248587');
   door(1.96,7.95,0,2.45,25,navy);box(1.4,7.9,3.6,1.55,24,4,teal);
   sign(5.25,7.47,82,8,18,name,navy,white);
   for(const x of [4.4,13.2]){
    for(let y of [10.1,11.9])link([x,y,1],[x,y,9],white,1.6);
    link([x,10.1,9],[x,11.9,9],white,1.7)
   }
   banner(12.6,3,87,40,ivory,26);tree(...P(2,12),1.18,2);tree(...P(14.3,3),.88,6)
  }else if(k===35){
   // Brick classroom wing, ribbed barrel-vaulted gym and outdoor basketball court.
   slab(5.8,8.2,8.1,5.6,1,'#267981',slate);
   slab(6.1,8.5,7.5,5,1,'#d68955',white);
   for(let x of [6.1,12.1])slab(x,10,1.5,2,1,brick,white);
   link([9.85,8.5,1],[9.85,13.5,1],white);dot(...P(9.85,11,1),7,3.5,null,white);
   classrooms(1.25,1.4,12.15,5.5,4,brick,'#f2cfaa',3);
   roofUnit(3.2,2.4,113);roofUnit(6.5,2.4,113);
   for(let j=0;j<4;j++)box(1.25+j*4,6.95,.22,.29,4,104,'#ead0b2');
   door(7.25,7,0,2.6,26,slate);box(6.25,7,4.6,1.15,25,4,slate);
   sign(6,7.3,50,7.45,18,name,'#783331',white);
   box(1,6.8,4.7,6.3,0,52,'#efcd9b');
   windows(5.7,12.65,45,5.4,18,5,1);windows(1.4,13.1,43,3.9,13,4,0);door(2,13.1,0,2.6,24,teal);
   const roof=(i,y)=>P(3.35-2.63*cos(i*PI/14),y,52+16*sin(i*PI/14));
   for(let i=0;i<14;i++)path([roof(i,6.75),roof(i+1,6.75),roof(i+1,13.42),roof(i,13.42)],tone('#4f98ab',1.42-i*.057),navy,.58);
   path(Array.from({length:15},(_,i)=>roof(i,13.42)),teal,white,1.6);
   for(let x of [6.12,13.58]){
    link([x,11,1],[x,11,19],slate,2.6);
    panel(x,11.75,21,12,8,1,()=>{rect(0,0,12,8,white);rect(3,3,6,4,brick)});
    dot(...P(x+(x<10?.48:-.48),11,14),3.7,1.8,null,chili,1.6)
   }
   tree(...P(14.4,4),1.13,4);
   for(let j=0;j<3;j++)banner(8+j*2.4,5.4-j*.3,113,27+j*5,[navy,coral,ivory][j],18)
  }else if(k===36){
   // Science high school with a glass atrium, rooftop solar array and a tracking telescope.
   classrooms(1.3,1.25,11.5,7.5,5,'#dddcd2','#3b7793',3);
   solar(2,2,4.5,5.8,139.5);solar(7,2,4.5,5.8,139.5);
   curtainWall(9.35,4.2,4.45,5.7,0,149,4,5);
   for(let j=0;j<6;j++)box(9.28,9.85,4.66,.35,j*24,2.5,glass);
   for(let x of [9.25,13.52])box(x,9.9,.44,.4,0,151,ivory);
   box(9.15,4,4.85,6.1,149,5,slate);
   const [u,v]=P(11.58,7,155);
   dot(u,v,23,10,slate,ink);dot(u,v-6,21,18,grad([u-17,v-14],[u+14,v+3],white,'#7398b2'),ink);
   dot(u-3,v-10,13,6,'#d5e5ed');dot(u+6,v-10,7,12,navy);
   const t=-.66+.16*sin(q+.31),tip=d=>[u+6+d*cos(t),v-10+d*sin(t)];
   line(tip(0),tip(30),navy,8);line(tip(4),tip(26),glass,5);line(tip(22),tip(28),brass,8);
   sign(1.6,8.95,135,7.6,18,name,teal,white);
   stairs(9.4,10,4.3,4);door(10,10,8,3.15,24,slate);box(9,10,5,1.7,30,3,ivory);
   for(let j=0;j<3;j++){
    const [x,y]=P(3+j*1.83,12,4);
    for(let a of [-5,5])dot(x+a,y,4,4,null,ink,1.5);
    path([[x-5,y],[x-2,y-5],[x+1,y],[x+4,y-6],[x+5,y]],null,j===1?coral:teal,1.8);
    line([x+4,y-6],[x+2,y-7],slate,1.6)
   }
   garden(2,13,5);tree(...P(8.2,12),1.25,6);tree(...P(14.3,3),1.3,2)
  }else{
   // University library, copper cupola, stone colonnade and stepped fountain plaza.
   for(let i=0;i<7;i++)slab(1,8+i*.85,13,.84,.5,i%2?'#ded8c6':'#cdcabc');
   classrooms(1.25,1.45,12.3,6.55,4,'#c28766','#efe1be',4);
   for(let i=0;i<4;i++)box(1.5+3.8*i,8,.42,.33,3,108,ivory);
   box(1,1.1,12.8,7.2,112,5,slate);
   box(5,2.2,5,5,117,26,ivory);windows(5.4,7.2,139,4.2,18,4,0);windows(10,6.8,139,4.2,18,4,1);
   box(4.8,2,5.4,5.4,143,4,'#35635f');
   const [u,v]=P(7.5,4.7,147);
   dot(u,v,30,14,pine,ink);dot(u,v-8,28,29,grad([u-23,v-33],[u+19,v],'#72c9ab','#145056'),ink);
   for(let j=-2;j<=2;j++){
    const curve=[];
    for(let i=0;i<=12;i++){const a=PI*i/24;curve.push([u+j*12*sin(a),v-9-28*cos(a)+sin(a)*(13-1.4*j*j)])}
    path(curve,null,'#b2d2b8',1.15)
   }
   line([u,v-37],[u,v-53],post,2);dot(u,v-46,4,5,brass,post);
   stairs(3.5,10.1,8,6);door(5.7,8.1,12,3.7,40,post);
   box(3.5,8,8,2.15,0,13,'#e0cbb0');
   for(let i=0;i<6;i++){
    const x=3.79+i*1.37;
    box(x,9.2,.64,.72,13,6,linen);box(x+.11,9.31,.42,.5,19,53,ivory);
    box(x,9.2,.64,.72,72,5,linen)
   }
   box(3.14,7.8,8.72,2.55,77,22,ivory);
   sign(3.7,10.39,97,7.6,17,name,pine,white);
   path([P(3,10.4,99),P(7.5,10.4,119),P(12,10.4,99)],linen,ivory,3);
   dot(...P(7.5,10.4,106),5,5,brass,post);
   tree(...P(2,11.4),1.45,6);tree(...P(13.2,10.3),1.5,2);
   garden(1.5,13,3.7);garden(10.5,13,3);
   const [a,b]=P(7.6,13.4,4);
   dot(a,b+3,19,9,slate);dot(a,b,19,9,glass,ivory,2.5);
   for(let j=-2;j<=2;j++){
    const jet=[];
    for(let i=0;i<=8;i++){let t=i/8;jet.push([a+j*7*t,b-4*t*(1-t)*(20-j*j*3+2*sin(q+j))])}
    path(jet,null,sea,2.4);path(jet,null,foam,1.2);dot(...jet[2+phase],1.75,1.75,white)
   }
  }
  return
 }
 if(k===30){
  // City hall. A glazed council chamber wraps behind an ivory clock tower.
  for(let i=1;i<14;i++)for(let j=9;j<14;j++)slab(i,j,1,1,0,(i+j)%2?'#c0c4bb':'#d4d2c3','#a3aca4',.45);
  curtainWall(1.7,2.15,11.42,6.45,0,32,7,4);
  for(let j=0;j<4;j++){
   let x=1.85+j*.32,y=2.25,w=11.25-j*.32,d=6.45-j*.2;
   curtainWall(x,y,w,d,32+j*24,24,8,5);
   box(x-.2,y-.2,w+.4,d+.4,54+j*24,2.5,'#c8d9d8',.74,.6)
  }
  box(2.34,1.7,11.25,6.9,128.5,4,'#e2e7df');
  solar(4.5,2.3,8,3.45,133);
  for(let i=0;i<5;i++)link([13.43,2.37+i*1.24,32],[13.45,2.37+i*1.24,128],'#d8e3dc',2.65);
  for(let i=0;i<6;i++){
   let x=5.68+i*1.31;
   link([x,8.92,33],[x,8.23,128],slate,4.7);
   link([x-.07,8.95,33],[x-.07,8.25,128],ivory,2.7)
  }
  box(1.32,6.26,4.28,4,0,154,'#e4ddc6');
  box(1.1,6.02,4.7,4.48,154,3.4,'#407c83');
  for(let j=0;j<5;j++)windows(5.65,9.9,110-j*20,3.3,14,3,1);
  panel(1.48,10.28,151,32,142,0,()=>{
   rect(1.5,1.5,28,136,'#cfc6b2');rect(3,3,25,131,'#efead6');
   dot(15.5,16.5,12.2,12.2,slate,teal,1.2);dot(15.5,16.5,10.6,10.6,ivory);
   for(let i=0;i<12;i++){const a=i*PI/6;line([15.5+8*cos(a),16.5+8*sin(a)],[15.5+9.8*cos(a),16.5+9.8*sin(a)],slate,1.2)}
   line([15.5,16.5],[10.6,13.6],slate,1.65);line([15.5,16.5],[20.5,11.8],slate,1.25);dot(15.5,16.5,1.5,1.5,chili);
   for(let i=0;i<5;i++){rect(9,36+i*20,13,14,slate);rect(10,37+i*20,11,11,glass);rect(14.6,37+i*20,1.8,12,ivory)}
  });
  banner(4.25,8.1,158,39,white,22);
  stairs(5.7,9.82,6.2,5);door(6.8,8.63,0,4.3,33,slate);
  for(let x of [5.99,11.67])box(x,9.89,.42,.42,0,33,ivory);
  box(5,8.15,7.8,2.68,32,4.75,teal);
  sign(5.44,10.9,52,6.9,18,'시청','#164663',ivory);
  garden(1.92,11.52,3.4);tree(...P(13.45,4.6),1.18,1);
  box(11.94,11.2,2.15,2.15,0,6,ivory);ripples(12,11.28,2,2,6.5);
  let [u,v]=P(13.1,12.36,7);
  for(let i=-1;i<=1;i++){
   let last=[u,v-1];for(let j=1;j<=7;j++){let t=j/8,pt=[u+i*6*t,v-(8+sin(q+i)*1.4)*4*t*(1-t)];line(last,pt,'#e0fcfdd1',1.3);last=pt}
  }
 }else if(k===31){
  // Presidential offices. Ceremonial axis, two blue glazed roofs, white granite.
  slab(2,2,12,11,1,'#d3cdbd',slate,.7);
  for(let i=0;i<6;i++)slab(6.1,9.95+i,3.8,.95,1,i%2?'#dddac9':'#f0e7cf',linen,.4);
  box(1.5,2.25,13,7.1,0,10,'#e6d5ae');
  box(1.7,2.35,12.6,6.7,10,37,'#ece1ba');
  windows(2.1,9.09,42,11.8,27,7,0,2);windows(14.31,8.7,42,6,27,4,1,2);
  for(let i=0;i<8;i++){let x=1.7+i*1.74;box(x,9,.33,.45,10,38,'#934434',.72,.6);box(x-.11,8.88,.55,.66,42,5,teal)}
  koreanRoof(.55,1.36,14.9,9.43,47,27,'#285b89');
  box(3.3,2.15,9.45,5.7,67,35,'#f3e9c7');
  windows(3.6,7.87,94,8.8,19,5,0,2);windows(12.77,7.53,94,5.1,19,3,1,2);
  for(let x of [3.28,5.03,6.76,8.53,10.34,12.31])box(x,7.85,.36,.46,68,33,'#a44931',.7,.65);
  box(3.05,7.85,9.85,.66,97,5,teal);
  koreanRoof(2.2,1.1,11.7,8.1,103,30,'#22547d');
  panel(6.66,8.5,99,22,20,0,()=>{
   dot(11,10,10,10,'#255a76',brass,1.6);
   for(let i=0;i<6;i++)dot(11+4*cos(i*PI/3),10+4*sin(i*PI/3),2.6,2.6,brass);
   dot(11,10,2,2,'#9f5631')
  });
  stairs(5.3,9.6,5.4,5);door(6.08,9.46,10,3.84,30,post);
  sign(4.52,10.82,50,7.5,17,'대통령실','#204465','#f5db91');
  for(let x of [3.9,12.2]){
   box(x-.37,11.8,.76,.76,0,8,ivory);banner(x,12.1,8,47,ivory,18);
   garden(x-1.5,13,3.2,0)
  }
  tree(...P(1.5,11.5),1.13,0);tree(...P(14.1,10.84),1.25,0)
 }else if(k===32){
  // Pile-supported quay, bonded shed, container stacks and a luffing crane.
  for(let x of [2.1,7.9,13.9])for(let y of [2.2,8.1,13.8])box(x-.4,y-.4,.8,.8,0,32,'#626871');
  box(1,1,14,14,30,7,'#9dabad');
  for(let j=0;j<7;j++){
   slab(1+2*j,1,2,14,37,'#a4aeae','#687881',.5);
   for(let i=0;i<2;i++){
    let a=1+j*2+i,c=i?'#e6b442':'#263b4c';slab(a,14.46,1,.54,37.3,c);slab(14.46,a,.54,1,37.3,c)
   }
  }
  for(let i=0;i<5;i++){
   let a=2.2+i*2.77;
   for(let [x,y] of [[a,15],[15,a]]){
    dot(...P(x,y,32),5,7,'#243949',ink,1.4);dot(...P(x,y,32),2.5,3.6,null,'#68818b',1);
    dot(...P(x,y,40),2.95,2,brass,ink)
   }
  }
  box(1.5,1.7,7.26,5.4,37,37,'#e1d6b8');
  for(let i=0;i<12;i++)box(1.75+i*.58,7.07,.14,.15,37,37,slate,.7,.35);
  gable(1.1,1.4,8,6.16,74,16,'#307792');
  box(2.25,7.17,5.65,.24,37,22,slate);
  for(let i=0;i<5;i++)link([2.48,7.45,40+i*3.8],[7.68,7.45,40+i*3.8],'#81949d',2);
  sign(2,7.6,75,6.3,15,'항구','#224761');
  function freight(x,y,z,c){
   box(x,y,5.64,2,z,15,c);for(let j=0;j<13;j++)link([x+.25+j*.42,y+2,z+1],[x+.25+j*.42,y+2,z+14],tone(c,.68),1.1);
   link([x+5.66,y+1,z+1],[x+5.66,y+1,z+14],white,.79);
   for(let j=0;j<3;j++)link([x+.1,y+.4+j*.5,z+15],[x+5.5,y+.4+j*.5,z+15],tone(c,.83),.9)
  }
  freight(1.8,8.3,37,'#287f89');freight(1.8,8.3,52,'#c75a36');freight(1.8,10.75,37,'#d6a439');
  freight(8.2,11.53,37,'#5072a5');
  for(let x of [9.5,12.8])for(let y of [3.1,8.2]){
   box(x-.54,y-.54,1.1,1.1,37,8,slate);
   link([x,y,44],[11,5,105],ink,9);link([x,y,44],[11,5,105],'#d88129',6.6)
  }
  box(9.3,3.6,3.6,3.2,101,8,slate);
  box(10.28,3.9,2.11,2.11,109,59,'#d78425');
  box(9.95,3.45,2.79,3,164,4,brass);
  const A=[12,1,121],B=[11.8,15,147],pole=[11.3,5,168];
  link(pole,A,ink,1.8);link(pole,B,ink,1.8);
  for(let j=0;j<14;j++){
   const at=(i,h)=>[12-i/70,1+i,121+i*26/14+h];
   for(let d of [0,8])link(at(j,d),at(j+1,d),post,4.5);
   for(let d of [0,8])link(at(j,d),at(j+1,d),brass,2.8);
   link(at(j,8*(j%2)),at(j+1,8*((j+1)%2)),brass,2)
  }
  box(10.07,5.48,2.46,2.23,106,17,'#f2b144');windows(10.28,7.75,120,1.99,9,2,0);
  box(11.31,.75,1.74,2.4,106,17,'#556674');
  let dz=92+sin(q+.28)*1.4;
  for(let i of [-.35,.35])link([11.83+i,13.64,144],[11.85+i,13.65,dz+4],ink,1.2);
  box(11.32,13.22,1.05,.82,dz,5,brass);
  let [u,v]=P(11.8,13.6,dz-2);
  path([[u,v],[u,v+4],[u+2,v+6],[u+5,v+4]],null,ink,2)
 }
 return true
}

// The cloth is fixed to the line at two points. Offset the free corners
// independently along the span so the wave passes through each pennant.
function bunting(x,y,z,length,colours){
 const u=(i)=>P(x+i*length/6,y,z-4*sin(i*PI/6));
 for(const j of [x,x+length])line(P(j,y),P(j,y,z+2),ink,1.6);
 for(let i=0;i<6;i++){
  const a=u(i),b=u(i+1),wave=phase*PI/2-i*.86;
  line(a,b,ink,1.2);
  path([a,b,[(a[0]+b[0])/2+3*sin(wave),(a[1]+b[1])/2+9+cos(wave)*1.6]],colours[i%colours.length],ink,.5)
 }
}
function venue(k){
 if([2,3,4,8,9,24].includes(k)){specialty(k);return}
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
  for(let j=0;j<4;j++)dot(...P(x-.7+.45*j,y+.42,59),1.6,2,white)
 }
 if([0,5,6].includes(k)){
  stand(.6,1,14,2,'#3477ac');stand(.5,3,2,10,'#b74734');
  if(k===6){
   pool(2.7,3.1,10.4,9.7,0);
   for(let i=1;i<=5;i++){
    line(P(3,3+i*1.6,4),P(13,3+i*1.6,4),i%2?gold:'#df5741',2);
    let a=5+(i%3)*1.7+[0,.5,1,.5][phase];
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
   dot(...P(6+[0,1,2,1][phase],8,3+sin(phase*PI/4)*5),3,3,white,ink)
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
  box(2,7,12,5,40,7,'#dc4332');marquee(2,12,49,8,venues[k]);
  panel(12.2,12.6,34,17,34,0,()=>{
   rect(0,0,17,34,ink);rect(2,2,13,6,'#df7654');
   for(let j=0;j<3;j++)rect(3,11+7*j,phase===j?11:7,3,'#b2e8c6')
  })
 }else if(k===10){
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   let x=1.5+i*4,y=1+j*4;
   box(x,y,3.5,3,0,12,'#976443');for(let t=0;t<5;t++)dot(...P(x+.5+t*.56,y+2,14),3,3,[gold,'#ca4a3b','#83c456'][j]);
   gable(x,y,3.8,3.2,23,11,[accent,trim,'#ce5545'][(i+j)%3])
  }marquee(4,13,18,8,venues[k]);
  bunting(2.2,12.6,46,10,[gold,'#eb7255',white,'#6dc9cc'])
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
   for(let j=0;j<23;j++){
    const active=(j+phase)%4===0;
    dot(...P(2+j*.5,12,29),active?2.2:1.55,active?2.2:1.55,active?'#ffd47b':white)
   }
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
   for(let j=0;j<3;j++){box(2+j*3.8,12,3.2,.5,0,25,k===16?'#c7442b':'#3173ab');dot(...P(3+j*3.8,12.6,25),4,2,sky)}
  }
  if(k===13||k===18){let [a,b]=P(7.5,12,z-14);dot(a,b,12,12,white,ink,2);line([a,b],[a+5,b+3],ink,2);line([a,b],[a+8*sin(phase*PI/2),b-8*cos(phase*PI/2)],ink,2)}
  const savings=k===19&&variant===15;
  if(k===15){
   // A split ring sculpture spins around a vertical post in the forecourt.
   box(11.4,12.4,1.8,1.8,0,6,'#b9bfbb');
   const [u,v]=P(12.3,13.3,22);line([u,v+16],[u,v-10],ink,2);
   for(let j=0;j<2;j++){
    const a=phase*PI/4+j*PI/2+.12;
    const curve=t=>[u+12*sin(t)*cos(a),v+12*cos(t)+5*sin(t)*sin(a)];
    for(let i=0;i<12;i++)line(curve(i*PI/6),curve((i+1)*PI/6),j?'#5cbac7':gold,2.7)
   }
  }
  if(k===21){
   // Roof exhaust fan under a stationary guard.
   const [u,v]=P(9.8,8.7,z+5);
   dot(u,v,14,8,dark,white,1.4);
   for(let j=0;j<3;j++){
    const a=phase*PI/6+j*TAU/3;
    const p=(r,b)=>[u+r*cos(a+b),v+r*.55*sin(a+b)];
    path([[u,v],p(10,-.3),p(12,.3),p(8,.68)],'#cedce0')
   }
   dot(u,v,3,1.8,ink);line([u-13,v],[u+13,v],ink,1)
  }
  if(k===23)panel(3.2,12.1,z-8,68,14,0,()=>{
   rect(0,0,68,14,'#162d41');
   for(let j=0;j<4;j++){
    const x=6+j*15;
    rect(x,3,10,3,'#68b9bf');rect(x,8,j===phase?10:4,3,j===phase?gold:'#62879f')
   }
  });
  if(k===19){
   // Branch lobby with an automatic sliding door and a cash machine.
   const brass=savings?'#b27545':'#c99e5c',frame=savings?'#305e58':'#1d405e';
   slab(5.7,12.4,4.4,2.6,1,'#b6c1c5',ink,.8);
   panel(6.3,12.8,24,29,24,0,()=>{
    const gap=[0,4,8,5][phase];
    rect(0,0,29,24,frame);rect(2,2,25,22,'#efd292');
    for(const start of [1-gap,15+gap]){
     rect(start,1,13,23,'#42798b');rect(start+2,3,8,18,'#80b7c8');
     rect(start,13,13,2,brass)
    }
    rect(-8,0,45,3,brass)
   });
   box(11,12.9,1.9,.8,0,20,frame);
   panel(11,13.7,19,15,19,0,()=>{
    rect(2,1,11,8,'#90dcc1');rect(3,3,4+phase*1.7,1.7,frame);
    rect(2,11,11,2,ink);rect(4,15,7,1.8,brass)
   })
  }
  marquee(x+1,y+d+.1,k===1||k===7||k===11?26:k===3?52:k===4?49:min(z,42),w-2,savings?'저축 은행':venues[k],k===3?'#9d483a':trim)
 }
 tree(...P(1.5,13),.9,1);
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
  if(k%4===0)dot(...P(12+[0,1,2,1][phase],13,3+[0,4,5,3][phase]),3,3,white,ink);
  if(ix)seats(true);if(iy)seats(false);
  let x=ix?14:2,y=iy?14:2;
  line(P(x,y,22),P(x,y,78),ink,3);
  box(x-1.6,y,3.2,.45,71,12,trimColor());
  for(let j=0;j<6;j++)dot(...P(x-1.35+j*.52,y+.5,78),2,2.5,white);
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
  // Entrance barrier keeps its pivot on the ticket machine throughout.
  box(9.8,13.5,.8,.9,0,13,'#e6bb49');
  const a=[0,.48,1.15,.71][phase];
  const arm=i=>P(10.2+i*.56*cos(a),14,11+i*5*sin(a));
  line(arm(0),arm(8),ink,5);
  for(let j=0;j<8;j++)line(arm(j),arm(j+1),j%2?white:'#e45138',3);
 }else if(k===8){
  yard(true);floorUnit(2,3,9,9,0,49,0,0);gable(1.5,2.5,10,10,49,41,trimColor());
  box(9,7,4,5,0,104,white);hip(8.7,6.7,4.6,5.6,104,45,trimColor());line(P(11,9.5,144),P(11,9.5,170),ink,3);line(P(10,9.5,160),P(12,9.5,160),ink,3);
  const [u,v]=P(11,12,88);dot(u,v,10,10,white,ink,2);
  line([u,v],[u+4,v+2],ink,2);
  line([u,v],[u+8*sin(phase*PI/2),v-8*cos(phase*PI/2)],'#a64526',1.6);
  dot(u,v,1.6,1.6,ink)
 }else if(k===13||k===14){
  yard(true);
  if(k===13){dot(...P(7,7,11),58,46,white,ink);box(6,10,4,3,0,23,white);box(7,12.5,2,.6,0,16,ink)}
  else for(let i=0;i<3;i++)gable(2+i*3.8,3+i%2*4,4,6,0,42,palettes[i][2]);
  if(k===13){
   box(6,6,1.2,1.2,46,22,'#849397');smoke(6.6,6.6,68)
  }else{
   const [u,v]=P(11.7,12.2,2);dot(u,v,12,6,'#453e35',sand,2);
   for(let j=0;j<3;j++){
    const a=phase*PI/2+j*2,x=u+(j-1)*4;
    path([[x-4,v],[x+2*sin(a),v-12+cos(a)*4],[x+4,v]],j===1?gold:'#df6426')
   }
  }
 }else{
  yard(true);slab(1,7,13,2,0,sand);slab(7,1,2,13,0,sand);
  for(let x of [3,12])for(let y of [3,12])tree(...P(x,y),y===3?1.6:.86,x+y);
  if(k===9){
   box(6,6,4,4,0,22,'#869899');for(let j=0;j<6;j++)box(6+j*.45,6+j*.45,1.7,1.7,22+j*13,15,j%2?gold:'#4d907f');
   bunting(5.8,11.2,21,5.3,['#3c8a8e',white,gold])
  }else if(k===11){
   box(5,5,6,.8,5,6,'#a26936');tree(...P(6,8),2.1,2);tree(...P(10,7),1.7,1);
   for(let i=0;i<2;i++){
    const a=phase*PI/4+i*PI;
    for(let j=1;j<9;j++){
     let r=j*.31;
     dot(...P(9.7+r*cos(a),11.3+r*sin(a),2+9*sin(PI*j/9)),1.3,1.5,j%2?white:sky)
    }
   }
   box(9.5,11.1,.4,.4,0,5,ink)
  }
  else{
   dot(...P(8,8,5),43,21,'#50bcd6',white,4);
   for(let i=0;i<9;i++){let t=i*TAU/9;
    for(let j=0;j<15;j++){
     let r=(j+phase/4)/15;dot(...P(8+3*r*cos(t),8+3*r*sin(t),6+45*sin(r*PI)),1.7,2,j%2?white:sky)
    }
   }
  }
 }
 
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
 let end=x+86+[0,3,6,3][phase];line([x-36,y-150],[end,y-150],ink,10);line([x-36,y-150],[end,y-150],gold,7);
 line([x-30,y-151],[x,y-172],ink,2);line([x,y-172],[end,y-151],ink,2);
 let hook=y-105+[0,9,13,9][phase];line([end-20,y-150],[end-20,hook],ink,2);rect(end-32,hook,24,9,'#d9642d');
 for(let i=0;i<5;i++)box(3+2*i,13.6,1.8,.55,0,9,i%2?white:'#f48d30');
 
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
  panel(10.6,12.7,252,16,252,0,()=>{rect(2,2,12,248,'#173c51');rect(3,18+[0,12,24,12][phase],10,29,'#9ce9ee');for(let i=0;i<8;i++)rect(1,11+i*30,14,2,white)});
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
  let a=[-.36,-.31,-.26,-.31][phase];g.save();g.translate(x,y-25);g.rotate(a);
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
 tree(...P(1.8,13),.95,1);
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
 tree(...P(1,13),.86,variant);
}
function tank(x,y,z,r,h,c){
 let [u,v]=P(x,y,z);dot(u,v,r,r*.5,ink);rect(u-r,v-h,2*r,h,grad([u-r,v],[u+r,v],white,tone(c,.55)));
 for(let j=1;j<4;j++){let y=v-h*j/4;g.beginPath();g.ellipse(u,y,r,r*.5,0,0,PI);g.strokeStyle=tone(c,.52);g.lineWidth=2;g.stroke()}
 dot(u,v-h,r,r*.5,c,ink);dot(u,v-h,r*.78,r*.39,tone(c,1.15))
}
function plant(index){
 let k=floor(index/2),side=index%2;yard(false);
 if(k===3){for(let i=0;i<5;i++)tree(...P(2+i*2.5,3+i%2*5),1.9+(i%2),i%3);for(let i=0;i<4;i++)box(2,10+i,8,.8,0,8,'#bd8246');return}
 if(k===12){commerce(57+side);return}
 if(k===9){box(2,2,8,10,0,28,'#c46349');gable(2,2,8,10,28,25,'#597879');tank(12,6,0,20,59,'#bbbdb2');return}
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
  for(let j=0;j<4;j++)dot(...P(5+j*2,12,12),2,2,j===phase?white:'#ac512c');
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
// Body panels, glazing, axles and equipment are projected in vehicle coordinates.
// A model keeps the same wheelbase and fixtures while turning or stopping.
const motorNames=[
 '도심 경차','패스트백 세단','여행용 왜건','산악용 사륜차','중형 택시','전기 해치백',
 '오픈카','소형 픽업','다목적 승합차','캠핑카','복고풍 쿠페','순찰차',
 '마을버스','저상 시내버스','전기 간선버스','공항 리무진','통학버스','이층버스','관광버스','해안 셔틀',
 '소형 탑차','냉장 화물차','덤프트럭','유조차','원목 운반차','컨테이너 운반차',
 '콘크리트 믹서','곡물 운반차','가축 운반차','평판 화물차','우편 운송차','이사 화물차'
];
function motor(model,dir,state){
 const a=dir*PI/4,dx=sin(a),dy=-cos(a),vx=cos(a),vy=sin(a);
 const side=vy<-.1?-1:1,end=dy<-.1?-1:1,front=end>0,hasSide=Math.abs(dx)>.1,hasEnd=Math.abs(dy)>.1;
 const p=(u,v,h=0)=>[ox+u*dx+v*vx,oy+.5*(u*dy+v*vy)-h];
 const face=(pt,c,b,l=.9)=>path(pt.map(t=>p(...t)),c,b,l);
 const stroke=(x,y,c,l=1)=>line(p(...x),p(...y),c,l);
 const car=model<12,bus=model>=12&&model<20,truck=model>=20;
 const L=[22,29,31,28,29,25,28,31,30,34,27,30,33,44,45,46,39,44,46,35,34,42,41,45,45,46,42,43,43,45,35,42][model];
 const W=car?(model===0?10:model===9?14:12):model===12||model===20||model===30?13:15;
 const c=['#e76a49','#8facc3','#467c80','#b6995c','#f6ae24','#84c9b9','#c83d34','#3776a9','#eee7cc','#80aeb4','#5a8e67','#dfe8e9',
 '#60ac63','#398aca','#2a9f96','#9b5263','#f0a623','#c24839','#675e9a','#d98e43',
 '#56a19e','#4fa2c8','#d36932','#da6243','#bfa154','#256e89','#f0b647','#78a550','#bc654e','#3e8799','#c44d3e','#866892'][model];
 const tire='#182634',steel='#a6b6c1',glass='#214462',edge='#263b4d',fog='#ebf0ea',ruby='#db3c30';
 const soft=tone(c,1.16);
 const casing=(u,v,r,h,H,color,top=tone(color,1.16),rear=0,nose=0,w=r,y=0)=>{
  const x=end>0?v:u,X=end>0?v-nose:u+rear,j=side*r+y,k=side*w+y;
  if(hasSide)face([[u,j,h],[v,j,h],[v-nose,k,H],[u+rear,k,H]],grad(p(u,j,H),p(u,j,h),tone(color,side===1?1:.88),tone(color,.71)),edge);
  if(hasEnd)face([[x,y-r,h],[x,y+r,h],[X,y+w,H],[X,y-w,H]],tone(color,front?.94:.74),edge);
  face([[u+rear,y-w,H],[v-nose,y-w,H],[v-nose,y+w,H],[u+rear,y+w,H]],top,edge);
  stroke([u+rear,y-w,H],[v-nose,y-w,H],'#ffffff9e',1.06)
 };
 function ribbon(u,v,w,z,h,color){
  if(hasSide)face([[u,side*w,z],[v,side*w,z],[v,side*w,z+h],[u,side*w,z+h]],color)
 }
 function roof(x,y,w,z,color,trim){
  face([[x,-w,z],[y,-w,z],[y,w,z],[x,w,z]],color,trim,.75)
 }
 function endPanel(u,w,z,h,color,slope=0){
  if(!hasEnd&&!slope)return;
  face([[u,-w,z],[u,w,z],[u-slope*end,w*.92,z+h],[u-slope*end,-w*.92,z+h]],color)
 }
 function wheels(x,r){
  const z=r,u=side*(W+.23);
  // Contact patches, sidewall, machined rim and three moving spokes.
  let [X,Y]=p(x,u,z);
  if(!hasSide)return;
  function ellipse(A,B,color,border){
   let pts=[];
   for(let i=0;i<18;i++){let t=i*TAU/18;pts.push(p(x+A*cos(t),u,z+B*sin(t)))}
   path(pts,color,border,.8)
  }
  ellipse(r+.48,r+.42,tire,edge);ellipse(.62*r,.62*r,steel,'#0f1c28');
  for(let j=0;j<3;j++){
   let t=j*TAU/3+(state===0?.41:state===1?0:1.05);
   line([X,Y],p(x+cos(t)*.55*r,u,z+sin(t)*.55*r),state===0?edge:'#536679',1.25)
  }
  dot(X,Y,1.12,1.15,white)
 }
 function cabWindows(l,r,w,z,h,n,rear,nose,trim){
  // Fixed corner posts and individual glass panes follow the actual raked roof.
  const W0=w-.14,W1=w-1.68;
  if(hasSide)for(let i=0;i<n;i++){
   let x0=l+(r-l)*i/n+1,x1=l+(r-l)*(i+1)/n-1;
   let x2=x1-(i===n-1?nose:0),x3=x0+(i?0:rear);
   let A=p(x0,side*W0,z),B=p(x3,side*W1,z+h);
   face([[x0,side*W0,z],[x1,side*W0,z],[x2,side*W1,z+h],[x3,side*W1,z+h]],grad(B,A,trim?'#83b9c3':'#6d9dad',trim?'#1b3b57':'#224968'),dark,.75);
   stroke([x3,side*W1,z+h-1],[x2,side*W1,z+h-1],'#d1edf080',.85);
   if(i%3===0)stroke([x3+(x2-x3)*.61,side*W1,z+h-1],[x0+(x1-x0)*.4,side*W0,z+1],'#a7dcef66',1.4)
  }
  let e=front?r:l,T=front?nose:rear;
  let A=p(e,0,z),B=p(e-end*T,0,z+h);
  endPanel(e,W0-1.35,z,h,grad(B,A,front?'#7bb5cb':'#517b92',glass),T);
  stroke([e-end*T,-W1+1.4,z+h-.6],[e-end*T,W1-1.4,z+h-.6],sky,1.1);
  if(front&&bus)stroke([e,0,z],[e-T,0,z+h],dark,1.7)
 }
 function vent(x,y,z,r){
  casing(x,y,r,z,z+2.7,'#99acb0',fog);
  for(let u=x+2;u<y-1;u+=2.6)stroke([u,-r+1,z+2.8],[u,r-1,z+2.8],'#506777',1.1)
 }
 function lights(){
  const radius=car?1.8:2.1,Z=car?9.2:11.5;
  if(hasEnd){
   let x=end*L;
   endPanel(x,car?4.5:7,Z-1,3.4,front?dark:steel);
   if(front){
    stroke([x,-3,Z],[x,3,Z],steel,.95);
    stroke([x,-W+3,Z+3],[x,W-3,Z+3],tone(c,1.4),.8)
   }else{
    stroke([x,-W+3,Z+3],[x,W-3,Z+3],tone(c,.72),.8);
    if(bus)for(let j=0;j<3;j++)stroke([x,-W+4,14+j*1.3],[x,W-4,14+j*1.3],ink,.88)
   }
   endPanel(x,3,Z-3.8,1.8,'#f4ead0');
   for(let s of [-1,1]){
    let v=s*(W-2.8);
    stroke([x,v-1,Z+1],[x,v+1,Z+1],edge,radius*2.2);
    stroke([x,v-1,Z+1],[x,v+1,Z+1],front?'#fff4c1':state?'#bd312d':'#ff6753',radius*1.35)
   }
  }
  if(hasSide){ribbon(-L,-L+2,W,Z,3,ruby);ribbon(L-2,L,W,Z,2,'#fff1bd')}
 }
 // Cast shadow, tyres behind the chassis and front axle silhouette.
 face([[-L,-W,0],[L-2,-W,0],[L+2,-W+3,0],[L+2,W,0],[-L+3,W+2,0],[-L-2,W-1,0]],'#152b3f6b');
 const radius=car?(model===3||model===7||model===9?4.7:4.05):5.5;
 const axles=[-L*.65,L*.65];
 if([15,17,18,22,23,24,25,26,27,28,29,31].includes(model))axles.push(-L*.36);
 for(let x of axles)for(let s of [-1,1]){
  stroke([x,s*(W-4),radius],[x,s*(W-1),radius],tire,radius*1.82)
 }
 casing(-L+.6,L-.6,W-1,radius-.9,radius+4,dark,edge);
 if(car){
  const [rear,nose,z,H,T,F,n]=[
   [2,4,13,22,3,5,2],[5,9,13,21,7,6,2],[1,9,14,24,2,6,3],[1,8,16,26,1,4,3],
   [5,8,13,22,6,6,2],[2,6,13,22,4,6,2],[8,11,12,18,1,3,2],[32,9,15,25,2,4,1],
   [1,5,15,27,1,5,3],[1,6,15,30,2,3,3],[7,10,13,20,6,5,2],[4,9,14,22,6,6,2]
  ][model];
  const l=-L+rear,r=L-nose;
  casing(-L,L,W,6,z,c,soft,1,1,W-.12);
  ribbon(-L+2,L-2,W,6.5,1.4,model===3?steel:edge);
  if(model!==6){
   casing(l,r,W-.23,z,H,dark,[3,8,9].includes(model)?fog:soft,T,F,W-2);
   cabWindows(l,r,W-.3,z+.55,H-z-1.5,n,T,F,true);
   if(hasSide)for(let j=1;j<n;j++){
    let x=l+j*(r-l)/n;stroke([x,side*W,z],[x,side*W,7.7],tone(c,.52),.87);
    ribbon(x+1,x+4,W,z-2.3,1.16,fog)
   }
  }
  if(model===1||model===5)roof(l+T+3,r-F-4,W-4,H+.1,glass,edge);
  if(model===2||model===3||model===8){
   for(let s of [-1,1])stroke([l+4,s*6,H+1.6],[r-F-2,s*6,H+1.6],edge,1.75);
   if(model===3){
    casing(-15,6,5,H+2,H+5,'#674b39','#b38153',1,2);
    for(let u of [-10,1])stroke([u,-5,H+5],[u,5,H+5],ink,1.8);
    if(!front){dot(...p(-L-1,0,15),5.5*Math.abs(dy),5.5,tire,ink);dot(...p(-L-1,0,15),3*Math.abs(dy),3,steel,ink)}
   }
  }
  if(model===4){
   ribbon(-L+3,L-3,W,9,1.7,ink);
   casing(-5,2,4,H,H+3.5,gold,white,1,1);
   for(let u=-13;u<=9;u+=4)ribbon(u,u+2,W,10.7,1.8,ink)
  }
  if(model===6){
   roof(l,r,W-2,z+.1,'#332f34',ink);
   for(let s of [-1,1]){
    casing(l+3,l+8,3,z,z+5,'#a46848','#db986b',0,0,3,s*5);
    dot(...p(l+12,5*s,z+3),3.8,3.1,s<0?'#50988f':'#cf7649',dark,.65);
    dot(...p(l+12,5*s,z+6),2.95,3.25,s<0?'#463529':'#75513d',dark,.65)
   }
   face([[r,-W+2,z],[r,W-2,z],[r-4,W-3,z+8],[r-4,-W+3,z+8]],'#6393ab',edge)
  }
  if(model===7){
   roof(-L+2,l-1,W-2,z+.1,'#46535c',edge);
   for(let v=-8;v<9;v+=3)stroke([-L+4,v,z+.2],[l-4,v,z+.2],'#172e42',1.3);
   stroke([l-3,-9,z+4],[l-3,9,z+4],steel,2.2)
  }
  if(model===9){
   casing(-L+1,8,W,13,31,'#dfdec7',fog,1,2);
   ribbon(-L+1,8,W,15,3,c);ribbon(-L+6,-13,W,20,8,glass);
   ribbon(-8,4,W,10,18,steel);ribbon(-7,3,W,19,8,glass);
   vent(-26,-13,31,6);roof(-9,4,8,31.2,'#35536f',ink);
   for(let j=0;j<4;j++)stroke([-8+j*3,-7,31.5],[-8+j*3,7,31.5],steel,.78);
   if(!front){
    endPanel(-L+1,W-4,19,8,glass);
    for(let j=0;j<6;j++)stroke([-L+1,-12,13+j*3],[-L+1,-7,13+j*3],steel,1.12)
   }
  }
  if(model===10)for(let s of [-1,1])stroke([r+1,s*2,z+.1],[L-2,s*2,z+.1],'#f5d99e',1.8);
  if(model===11){
   ribbon(-L+3,L-3,W,8,4,'#2c678e');
   for(let s of [-1,1])casing(-5,-1,4,H,H+2.6,s<0?ruby:glass,s<0?'#ff7766':'#58b8f6',0,0,4,s*4)
  }
 }else if(bus){
  const H=[29,33,34,36,32,47,36,30][model-12],z=H-15,n=[5,6,6,7,6,7,7,5][model-12];
  const cap=model===16?10:model===12?6:2;
  casing(-L,L,W,8,16,model===16?c:steel,c,1,0);
  casing(-L,L-cap,W,14,H,model===16?c:fog,model===17?soft:fog,1,2,W-1);
  ribbon(-L,L-cap,W,10,model===17?7:5,c);
  cabWindows(-L+1,L-cap-.2,W,z,11,n,1,2,true);
  if(model===17)cabWindows(-L+1,L-cap,W,18,10,7,1,1,false);
  if(hasSide){
   let door=L-cap-13;
   for(let u of ([13,14].includes(model)?[door,-12]:[door])){
    ribbon(u,u+9,W,8,model===17?21:z+11-8,ink);
    for(let d=0;d<2;d++)ribbon(u+.8+4*d,u+4+4*d,W,11,model===17?16:z-2,glass);
    ribbon(u+4,u+4.8,W,9,model===17?19:z,steel)
   }
   if(model===15||model===18){
    for(let i=-L+7;i<18;i+=16)ribbon(i,i+.8,W,9,10,edge);
    for(let j=0;j<3;j++)stroke([-L+4,side*W,19-j*2],[L-18,side*W,12-j*1.3],j===0?gold:c,1.35)
   }
   if(model===16)for(let i=-L+3;i<L-13;i+=5)ribbon(i,i+2.3,W,14,2,ink)
  }
  if(model===14){
   casing(-L+5,L-12,10,H,H+4,c,steel,2,3);
   for(let j=-L+10;j<22;j+=13)roof(j,j+10,8,H+4.4,glass,white)
  }else if(model===19){
   roof(-L+3,L-14,W-2,H+.2,'#66483d',ink);
   for(let j=-L+7;j<L-15;j+=7)stroke([j,-10,H+1],[j,10,H+1],'#c27540',3)
  }else if(model===16){
   for(let j=-L+5;j<L-16;j+=5)stroke([j,-12,H+.2],[j,12,H+.2],'#d5a466',1.4);
   for(let j of [-16,7])roof(j-3,j+3,5,H+.3,gold,ink)
  }else{vent(-L+8,-L+23,H,8);roof(5,17,6,H+.2,steel,edge)}
  if(hasEnd&&front){endPanel(L-cap-2,8,H-4,2.5,ink);endPanel(L-cap-2,5,H-3.5,1.4,gold)}
 }else{
  const back=-L+1,seam=L-26;
  function cab(){
   casing(seam+2,L,W,8,31,c,soft,1,3,W-1);
   cabWindows(seam+3,L,W,17,11,1,1,3,true);
   ribbon(seam+4,seam+9,W,14,1.2,steel);
   if(front)endPanel(L,8,12,3.7,ink);
   if(model===21||model===25||model===31)casing(seam+4,L-9,W-2,31,38,c,soft,0,8)
  }
  function freight(){
   casing(back,seam,W-1,8,13,steel);
   if([20,21,25,30,31].includes(model)){
    const H=model===25||model===31?39:model===30?30:35;
    const paint=model===25?c:model===30?ruby:fog;
    casing(back,seam,W,12,H,paint,tone(paint,1.18));
    if(model===25){
     for(let j=back+3;j<seam;j+=4)ribbon(j,j+1.4,W,13,H-14,tone(c,.62));
     for(let j=back+3;j<seam;j+=4)stroke([j,-W+2,H],[j,W-2,H],tone(c,.88),1)
    }else{
     ribbon(back+1,seam-1,W,15,5,model===30?white:c);
     if(model===21){vent(seam-13,seam-1,H,9);for(let v of [-1,1])stroke([back+2,v*7,H],[seam-15,v*7,H],steel,1.4)}
     if(model===30&&hasSide){
      let d=(back+seam)/2;
      ribbon(d-9,d+9,W,20,8,fog);
      stroke([d-9,side*W,28],[d,side*W,22],ruby,1.3);
      stroke([d,side*W,22],[d+9,side*W,28],ruby,1.3)
     }
     if(model===31)for(let j=0;j<3;j++)ribbon(back+5+j*6,back+9+j*6,W,21,4+j*4,c)
    }
    if(!front){
     for(let y of [-8,0,8])stroke([back,y,13],[back,y,H-1],edge,1);
     for(let y of [-11,5])stroke([back,y,17],[back,y+6,17],steel,1.6)
    }
   }else if(model===22||model===27){
    casing(back,seam,W,13,30,c,tone(c,1.24),1,0);
    roof(back+2,seam-2,W-2,30.2,model===22?'#59606a':'#b18748',ink);
    for(let j=0;j<96;j++){
     let u=back+4+(j*29+j*j*3)%(seam-back-8),v=((j*13+j*j*17)%23)-11;
     dot(...p(u,v,30+2.5*(1-Math.abs(v)/11)),2.5,1.65,model===22?['#565c60','#868984','#97988d'][j%3]:['#bf8534','#dab357','#edcc80'][j%3])
    }
    if(!front)for(let v of [-9,-3,3,9])stroke([back,v,13],[back,v,29],tone(c,.64),1.6)
    for(let j=back+4;j<seam;j+=9)stroke([j,side*W,14],[j+3,side*W,29],soft,2.1);
    if(model===22)roof(seam-3,seam+8,W,30.1,soft,edge)
   }else if(model===23||model===26){
    const mixer=model===26;
    // Frusta share their rims. The barrel inclines toward the rear for a mixer.
    let rings=mixer?[[back+2,6,32],[back+15,14,27],[seam-13,14,25],[seam-2,7,22]]:[[back,9,25],[back+4,12,25],[seam-4,12,25],[seam,9,25]];
    function rim([u,r,h],k){let t=k*TAU/18;return [u,r*cos(t),h+r*sin(t)]}
    let panels=[];
    for(let i=0;i<3;i++)for(let j=0;j<18;j++){
     let pt=[rim(rings[i],j),rim(rings[i+1],j),rim(rings[i+1],j+1),rim(rings[i],j+1)];
     let t=(j+.5)*TAU/18;
     if(cos(t)*vy+sin(t)*.58<-.06)continue;
     let base=mixer?((j+(state===2?1:0)+i)%6<3?fog:c):j===0||j===8?ruby:'#bdcdcf';
     panels.push([pt,tone(base,.82+.32*sin(t)+.12*cos(t)),pt.reduce((n,v)=>n+v[0]*dy+v[1]*vy,0)])
    }
    panels.sort((a,b)=>a[2]-b[2]);for(let [pt,color] of panels)face(pt,color,color,.6);
    if(hasEnd){let R=rings[front?3:0];face(Array.from({length:18},(_,j)=>rim(R,j)),steel,ink)}
    if(mixer){stroke([back-1,-8,13],[back+5,-4,35],ink,3);roof(back-1,back+8,8,36,steel,edge)}
    else for(let j of [back+12,seam-10])casing(j-3,j+3,4,36,39,steel,white)
   }else if(model===24){
    for(let j=0;j<3;j++)for(let v=-10+j*3;v<=10-j*3;v+=6.5){
     let z=16+j*5.6;
     stroke([back,v,z],[seam-2,v,z],['#825432','#986e42','#ba8850'][j],6.6);
     stroke([back,v,z+2],[seam-2,v,z+2],'#c49768',1);
     dot(...p(front?seam-2:back,v,z),max(1.2,3.3*Math.abs(dy)),3.2,'#e7b470',edge,.85)
    }
    for(let x of [back+6,seam-8]){
     stroke([x,side*14,13],[x,side*14,32],ink,2.2);
     stroke([x,-14,32],[x,14,32],edge,1.3)
    }
   }else if(model===28){
    casing(back,seam,W,12,34,'#9f6d45',sand);
    for(let j=0;j<3;j++)ribbon(back+1,seam-1,W,17+j*5,2.8,ink);
    for(let j=back+4;j<seam;j+=9)ribbon(j,j+1.7,W,14,19,steel)
   }else{
    for(let j=0;j<3;j++){
     let u=back+2+j*19,h=[24,31,21][j];
     casing(u,u+17,12,13,h,['#bd8b57','#9a754b','#cda16b'][j]);
     for(let q of [u+3,u+13]){stroke([q,side*12,13],[q,side*12,h],ink,1.45);stroke([q,-12,h],[q,12,h],ink,1.45)}
    }
   }
  }
  if(front){freight();cab()}else{cab();freight()}
 }
 if(hasSide)for(let x of axles)wheels(x,radius);
 lights()
}
const personNames=['직장인 남성','직장인 여성','남학생','여학생','남자 어린이','여자 어린이','할아버지','할머니'];
function person(code){
 const kind=floor(code/128),dir=floor(code/32)%4,f=floor(code/4)%8,sub=code%4;
 const right=dir===0||dir===3?1:-1,near=dir<2?1:-1;
 const x=20+2*sub*right,y=36+sub*near;
 const child=kind===4||kind===5,elder=kind>5,student=kind===2||kind===3,woman=!!(kind&1);
 const pants=['#2c3a4b','#39465a','#323c50','#3b465e','#396590','#9c5c62','#5e584f','#583f59'][kind];
 const coat=['#426e8c','#bb6d4f','#324769','#e4e8df','#f7bb3e','#da6361','#768061','#935883'][kind];
 const skin=['#d6a37d','#f5c3a1','#e1a27e','#f2ba90','#da9872','#f6c4a4','#d19977','#e2ae87'][kind];
 const hair=elder?'#d5d4c8':kind===5?'#713d2e':woman?'#493332':'#302b2c';
 const hairline=elder?'#7a7269':'#2b2430';
 const k=[1,.96,.92,.9,.71,.68,.93,.88][kind];
 const t=TAU*f/8,stride=(elder?2.8:child?3.35:4.25)*k;
 const swing=sin(t),high=1.1*k*Math.abs(swing),lean=elder?2*k:.42*k;
 const hipY=y-(9.4*k-high*.61),shoulderY=hipY-8.1*k,shoulderX=x+right*lean;
 const skullX=shoulderX+right*(elder?1.4:.6)*k,skullY=shoulderY-4.7*k;
 const farSide=right*near;
 dot(x+.7,y+1,5.7*k,2.3*k,'#102d3969');
 function limb(a,b,color,w){
  line(a,b,'#172537ce',w+.9);line(a,b,color,w)
 }
 function leg(z){
  const part=z*swing,heelLift=max(0,z*cos(t))*2.05*k;
  const hip=[x-z*farSide*1.3*k,hipY+z*.57*k];
  const foot=[hip[0]+part*stride*right,y+part*stride*.38*near-heelLift+z*.56*k];
  const knee=[(hip[0]+foot[0])*.5+(heelLift+.33)*right,(hip[1]+foot[1])*.5];
  limb(hip,knee,pants,2.34*k);limb(knee,foot,pants,1.98*k);
  line(foot,[foot[0]+1.65*right*k,foot[1]+near*.45],kind===4||kind===5?white:'#202933',1.95*k)
 }
 function arm(z){
  const offset=-z*swing;
  const joint=[shoulderX-z*farSide*2.55*k,shoulderY+z*.48*k];
  const elbow=[joint[0]+right*(offset*stride*.45-.65*k),joint[1]+3.66*k];
  const wrist=[joint[0]+right*(offset*stride+lean*.36+.42*k),joint[1]+6.68*k-.75*Math.abs(offset)];
  limb(joint,elbow,coat,2*k);limb(elbow,wrist,coat,1.75*k);
  if(kind===0&&z===1){
   let xx=wrist[0]-3.3*k,yy=wrist[1]+1;
   path([[xx+2,yy+2],[xx+2,yy],[xx+5,yy],[xx+5,yy+2]],null,ink,.9);
   rect(xx,yy+2,6.5*k,4.8*k,'#5d4335');rect(xx,yy+2,6.5*k,1.6*k,'#a37553')
  }
  if(elder&&z===1){
   let q=[wrist[0]+right*(2.8-swing),y+.5];
   line([wrist[0]+right*2,wrist[1]],q,'#694936',1.3);
   line(wrist,[wrist[0]+right*2,wrist[1]],ink,1.55);dot(...q,.92,.85,ink)
  }
  dot(...wrist,1.3*k,1.42*k,skin,ink,.44)
 }
 function bag(){
  let X=shoulderX-right*2.75*k,Y=shoulderY+4.1*k;
  let cloth=['#396075','#97433e','#8d4433','#496682','#3279aa','#f3bb43'][kind];
  dot(X,Y,3*k,4.25*k,cloth,ink,.7);line([X-2*k,Y-.7],[X+2*k,Y-.7],'#f0ce97',.9);
  dot(X,Y+1.7*k,1.5*k,1.18*k,tone(cloth,.77))
 }
 if(woman&&kind<6)dot(skullX-right*2.7*k,skullY+2.2*k+swing*k*.38,2.5*k,4.2*k,hair,hairline,.68);
 leg(-1);leg(1);arm(-1);
 if((child||student)&&near===1)bag();
 const wa=(child?3.25:3.42)*k;
 path([[x-wa,hipY+1],[shoulderX-wa,shoulderY],[shoulderX+wa,shoulderY],[x+wa,hipY+1]],grad([x-wa,hipY],[x+wa,hipY],tone(coat,1.16),tone(coat,.69)),ink,.78);
 if(woman&&(student||elder))path([[x-wa,hipY-1],[x+wa,hipY-1],[x+wa+.83,hipY+3.1*k],[x-wa-.83,hipY+3.1*k]],pants,ink,.66);
 if(near===1){
  path([[shoulderX-2*k,shoulderY],[shoulderX+2*k,shoulderY],[shoulderX+.5*right,shoulderY+3.8*k]],child?sky:white);
  if(child||student){
   for(let s of [-1,1])line([shoulderX+s*2.08*k,shoulderY+.23*k],[x+s*2*k,hipY-.62*k],s===1?'#7d563c':'#664537',1.04);
   if(student)rect(shoulderX+1.2*k,shoulderY+3*k,1.2*k,1.4*k,white)
  }
  if(!child&&!elder)line([shoulderX+.4*right,shoulderY+1],[x+right,hipY-1.4],kind===3?'#bc5355':gold,1.06)
 }else if(child||student)bag();
 arm(1);
 dot(skullX,skullY,3.84*k,4.38*k,hair,hairline,.83);
 if(near===1){
  dot(skullX+right*.82*k,skullY+.92*k,3.05*k,3.52*k,skin);
  dot(skullX+2.2*right*k,skullY+.66*k,.54,.64,ink);
  dot(skullX-.26*right*k,skullY-1.79*k,3.32*k,1.9*k,hair)
 }
 dot(skullX-.74*right*k,skullY-2.58*k,2.06*k,.75*k,elder?white:'#ffffff34');
 if(child||kind===6){
  const cap=kind===6?'#685b4b':kind===4?'#35879c':'#f5ba3c';
  dot(skullX,skullY-2.28*k,4.05*k,2.84*k,cap,ink,.6);
  line([skullX,skullY-1.2*k],[skullX+right*5.44*k,skullY+near*.4*k-1.2*k],tone(cap,.72),1.6*k)
 }
 if(kind===1||kind===5)dot(skullX-right*3.3*k,skullY+1.45*k,1.05*k,.88*k,gold);
 if(kind===7)dot(skullX-right*2.3*k,skullY-2.9*k,2.66*k,2.35*k,hair,hairline,.64)
}

function transport(model,dir,state){
 if(model>=4&&model<=7&&globalThis.CityRail)return globalThis.CityRail.draw(g,model,dir,state,ox,oy);
 if(model>=8&&model<=11&&globalThis.CityAir)return globalThis.CityAir.draw(g,model,dir,state,ox,oy);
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
function render(ctx,id,width,height,scale=1){
 g=ctx;g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,width,height);g.lineJoin='round';g.lineCap='round';
 ox=width/2;oy=id>=700&&id<704?0:id>=544&&id<572?168:id>=256&&id<544?112:320;
 phase=id%4;variant=floor(id/4);seed=variant*13037+157;style=palettes[variant%8];
 if(id>=schoolBase&&id<schoolEnd)districtLot(33+floor((id-schoolBase)/4));
 // Each aircraft has its own cached sprite for every heading and animation state.
 else if(id>=3644){
  const code=id-3644,index=floor(code/24),catalog=root.CityAir?.catalog;
  if(catalog?.[index])root.CityAir.draw(g,catalog[index].model,floor(code%24/3),code%3,ox,112,index)
 }else if(id>=2876){oy=112;motor(floor((id-2876)/24),floor((id-2876)%24/3),(id-2876)%3)}
 else if(id>=1852){person(id-1852)}
 else if(id>=1840){civicArt(floor((id-1840)/4))}
 else if(id>=1280){
  let n=floor((id-1280)/4),stage=n%7,species=floor(n/7);
  tree(80,184,[.78,1.65,2.75,4.06,3.84,3.42,2.81][stage],species,stage,phase)
 }
 else if(id>=1184)venue(variant-296);
 else if(id>=704)residence(floor((variant-176)/24),(variant-176)%24);
 else if(id>=700)terrain(id);
 else if(id>=572){style=palettes[floor((id-572)/8)%8];plant(floor((id-572)/4))}
 else if(id>=544){
  let k=(id-544)%7,v=floor((id-544)/7);seed=561+v;tree(64,168,[.6,1.25,2.35,3.8,3.35,2.55,1.4][k],k>3?3:v);
 }else if(id>=256)transport(floor((id-256)/24),floor((id-256)%24/3),(id-256)%3);
 else if(variant<4)media(variant);
 else if(variant===7){
  // Four surveyed business types, each with a permanent rooftop sign.
  style=palettes[[2,4,5,7][phase]];seed+=phase*811;
  commerce([58,59,56,57][phase]);
  const z=[224,252,168,196][phase]+10;
  const accent=['#69e3ca','#ffaf75','#97d8ff','#ffdb70'][phase];
  for(const x of [4,10])box(x,10,.38,.4,z-9,21,'#405364');
  panel(2,10,z+42,86,36,false,()=>{
   rect(0,0,86,36,'#102437');rect(3,3,80,30,accent);
   rect(8,10,5,16,'#122c42');rect(16,6,5,20,'#122c42');
   g.fillStyle='#102437';g.textAlign='center';g.textBaseline='middle';
   g.font='bold 22px sans-serif';g.fillText(['임대','매체','물류','매장'][phase],52,19)
  })
 }
 else if(variant<8)construction(min(2,variant-4));
 else if(variant<=28)landmark(variant);
 else if(variant===29)venue(24);
 else if(variant<48)districtLot(40+variant-30);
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
 let civic=root.City.civic?.get(tile);
 if(civic)return publicSite(tile,civic.id,civic.k,x,y,frame);
 let key=root.City.art(tile,townId),design;
 let rebuilt=root.City.rebuilt?.(tile,townId);
 if(rebuilt!=null&&!key)design=rebuilt===320?29:rebuilt;
 else if(stage<3)design=4+stage;
 else if(key>0)design=key-1;
 else if(originalSites[kind]!=null)design=originalSites[kind];
 else if(kind===20||kind===32||kind===40)design=(kind===20?16:kind===32?20:24)+(tile===lot?0:tile===lot+1?2:((tile-lot)&1)?3:1);
 else if(kind===7||kind>=66&&kind<=69)design=tile===lot?300:28;
 else if([14,15,16,29,30,58,59,64,65,70,71,104,105].includes(kind))design=[298,299,304,305,306,307,314,315,316,319,29][(v>>>10)%11];
 else if((!occupants||v%5===0)&&((v>>>7)%5===1))design=[31,33,34,40,41,42][(v>>>18)%6];
 else if(!occupants||v%5===0){
  design=(v>>>9)%4===0?48+(zone>=3&&pop>=1200?8:0)+v%8:(v>>>13)%25===24?29:296+(v>>>13)%25;
  // Keep the original school for saved sites. Only random lots substitute a library.
  if(design===309)design=310
 }
 else{
  let demand=(zone*.65+min(1.5,pop/3500)+min(1.25,occupants/95)+(v%17)/34);
  let level=min(4,floor(demand),floor(age/4)+(occupants>=70?2:occupants>=35?1:0));
  design=176+level*24+v%24
 }
 let speed=design>=176&&design<296?5+(v%8):design>=296?2+v%5:design<8?2+v%3:3;
 if([15,315,300,304,309,314].includes(design))speed=6+v%5;
 let step=floor((frame+(v>>>8))/speed),phaseIndex=step&3;
 // Limit active effects to irregular, local cycles. Quiet facades share one frame.
 if(design>=176&&design<296){
  let type=(design-176)%24;
  if(![6,8,13,15,18].includes(type))phaseIndex=min(step%(12+(v>>>16)%15),4)&3
 }
 if(design===315||design===15)phaseIndex=min(step%(8+v%7),4)&3;
 const branch=root.City.branchStyle?.(tile,townId)??-1;
 let id=branch>=0&&rebuilt==null?28+branch:design*4+phaseIndex;
 roofs.set(tile,{id,x,y,frame,lot,townId,age,occupants});
 return id
}
function publicSite(tile,townId,k,x,y,frame){
 let n=['hall','palace','port'].indexOf(k);
 const i=schoolKeys.indexOf(k);
 let id=i>=0?schoolBase+i*4+(floor((frame+tile)/[3,5,4,6,3][i])&3):1840+n*4+(floor((frame+tile)/(3+n))&3);
 roofs.set(tile,{id,x,y,frame,lot:tile,townId,age:0,occupants:0});return id
}
function pick(x,y,ground,located=0){
 let front=-Infinity,choice=0;
 for(let [tile,a] of roofs){
  if(a.frame<lastFrame-2||a.y<front&&tile!==located)continue;
  let u=x-a.x+128,v=y-a.y+320;
  if(u<0||u>=256||v<0||v>=448)continue;
  const alpha=masks.get(a.id),n=v*256+u;
  if(alpha&&(alpha[n>>3]&(1<<(n&7)))){if(tile===located)return tile;choice=tile;front=a.y}
 }
 return choice||ground
}
function draw(id,ptr,w,h,heap){
 if(!canvas)canvas=document.createElement('canvas');
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 render(ctx,id,w,h);
 let raw=ctx.getImageData(0,0,w,h).data;
 let mask=id<256||id>=704&&id<1280||id>=1840&&id<1852||id>=schoolBase&&id<schoolEnd?new Uint8Array(w*h/8):null;
 for(let i=0,j=ptr,n=0;i<raw.length;i+=4,j+=5,n++){
  heap[j]=raw[i];heap[j+1]=raw[i+1];heap[j+2]=raw[i+2];heap[j+3]=raw[i+3];heap[j+4]=0;
  if(mask&&raw[i+3]>=65)mask[n>>3]|=1<<(n&7)
 }
 if(mask)masks.set(id,mask)
}
function description(tile){
 const a=roofs.get(tile);if(!a)return '';
 const d=a.id>>2;if(d===7)return ['임대 사업장','미디어 사업장','물류 사업장','직영 매장'][a.id%4];
 if(d>=8&&d<=28)return specials[d-8]+' · '+a.age+'년';
 if(d>=30&&d<30+tourist.length)return tourist[d-30]+' · '+a.age+'년';
 if(d===29)return '사우나 · '+a.age+'년';
 if(a.id>=schoolBase&&a.id<schoolEnd)return schools[floor((a.id-schoolBase)/4)];
 if(d>=460)return ['시청','대통령 집무청사','항구'][d-460];
 if(d>=296)return venues[d-296]+' · '+a.age+'년';
 if(d>=176)return homes[(d-176)%24]+' · '+tiers[floor((d-176)/24)]+' · '+a.age+'년';
 return d<4?'':d<8?'공사 중 '+(d-3)+'단계':(d<48?['단독주택','복층주택','도시형 빌라','중층 주거동','고층 주거동'][floor((d-8)/8)]:d<56?'상가':'업무 빌딩')+' · '+a.age+'년'
}
const api={tourist,schools,motorNames,personNames,speciesNames,publicSite,preview:tile=>roofs.get(tile)?.id,homes,venues,specials,house,draw,pick,render,description,reset:()=>{lastFrame=-1;roofs.clear()},setSigns:image=>{atlas=image}};
root.City.modern=api;
if(typeof module!=='undefined')module.exports=api
})(globalThis);
