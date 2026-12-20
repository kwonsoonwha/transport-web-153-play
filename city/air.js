// SPDX-License-Identifier: GPL-2.0-only
// Original projected artwork. Local axes are bow, starboard, elevation.
// The engine owns movement, orientation and the stopped/running phase.
(function(root){
'use strict';
const {sin,cos,PI,abs}=Math, tau=PI*2;
const dark='#152b42',glass='#24516e',foam='#f2ffff',red='#ed4e36',steel='#afc4ce';
function draw(g,model,dir,state,ox=128,oy=112){
 const alt=root.CityAir.sunset;
 const blue=alt?'#892a45':'#107290',warm=alt?'#ffcd60':'#ff983d',trim=alt?'#612443':red;
 const a=dir*PI/4,X=sin(a),Y=-cos(a),S=cos(a),T=sin(a);
 const near=T<0?-1:1,end=Y<0?-1:1,side=abs(T)>.1,head=abs(Y)>.1;
 const P=([x,y,z=0])=>[ox+x*X+y*S,oy+.5*(x*Y+y*T)-z];
 function paint(v,c,b,w=1,close=true){
  g.beginPath();g.moveTo(...P(v[0]));for(let t=1;t<v.length;t++)g.lineTo(...P(v[t]));
  if(close)g.closePath();
  if(c){g.fillStyle=c;g.fill()}
  if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke()}
 }
 const line=(a,b,c,w=1)=>paint([a,b],null,c,w,false);
 function light(p,r,c,b,h=r){
  g.beginPath();g.ellipse(...P(p),r,h,0,0,tau);g.fillStyle=c;g.fill();
  if(b){g.lineWidth=.85;g.strokeStyle=b;g.stroke()}
 }
 function fade(l,r,...cs){
  const grad=g.createLinearGradient(...P(l),...P(r));cs.forEach((c,i)=>grad.addColorStop(i/(cs.length-1),c));return grad
 }
 function slab(l,r,w,z,h,col,top=foam,y=0,rake=0){
  const e=end>0?r:l,k=y+near*w;
  if(side)paint([[l,k,z],[r,k,z],[r-rake,k,z+h],[l+rake,k,z+h]],col,dark,.85);
  if(head)paint([[e,y-w,z],[e,y+w,z],[e-end*rake,y+w,z+h],[e-end*rake,y-w,z+h]],col,dark,.85);
  paint([[l+rake,y-w,z+h],[r-rake,y-w,z+h],[r-rake,y+w,z+h],[l+rake,y+w,z+h]],top,dark,.9)
 }
 // Tapered hull made of elliptical rings. Lay strips from underside to crown.
 function tube(rings,y,palette){
  const n=24;
  const point=([x,r,z,h],i)=>[x,y+r*sin(i*tau/n),z+h*cos(i*tau/n)];
  for(let i=n/2;i>0;i--)for(let sign of [-near,near]){
   let start=sign*i,stop=sign*(i-1);
   for(let j=end===1?0:rings.length-2;j>=0&&j<rings.length-1;j+=end){
    const m=rings[j],o=rings[j+1];
    const c=palette(i,sign,j);
    paint([point(m,start),point(o,start),point(o,stop),point(m,stop)],c,c,.75)
   }
  }
 }
 function wing(s){
  const v=(x,y,z)=>[x,y*s,z];
  paint([v(28,6,17),v(-34,92,22),v(-46,92,22),v(-19,36,15),v(-27,6,15)],
   fade(v(4,12,16),v(-39,91,22),'#9dabb9',foam,'#aebfcc'),dark,1.5);
  line(v(24,10,18),v(-35,90,23),foam,2);
  line(v(-11,23,16),v(-42,89,22),'#7f98a8',1.25);
  for(let i=0;i<4;i++)line(v(-9-i*7,24+i*15,16+i),v(-17-i*7,26+i*15,16+i),'#617588',1);
  paint([v(-34,92,22),v(-46,92,22),v(-50,95,35),v(-45,95,35)],blue,dark);
  if(alt){
   paint([v(-17,68,20),v(-34,91,22),v(-46,91,22),v(-33,68,20)],blue,dark);
   line(v(-23,74,22),v(-36,74,22),warm,2.6)
  }
  light(v(-35,92,23),2,s===1?'#64ffc8':red,dark);
  line(v(-4,42,14),v(12,42,11),steel,6);
  tube([[-10,5,10,5],[-4,7,10,7],[13,9,10,9],[16,8,10,8]],42*s,
   (i,t,j)=>j===2?steel:j===0?dark:i<=3?(alt?'#ed7855':'#32b6c5'):i<=6?blue:alt?'#532342':'#13405c');
  if(Y>.1){
   const loop=r=>Array.from({length:20},(_,i)=>v(16,42+r*cos(i*tau/20),10+r*sin(i*tau/20)));
   paint(loop(7),dark,steel,1.2);
   for(let j=0;j<7;j++){let b=j*tau/7+state*.35;line(v(16,42,10),v(16,42+5.8*cos(b),10+5.8*sin(b)),'#698190',1)}
   light(v(16,42,10),1.7,foam)
  }
 }
 function jet(){
  const tail=s=>{
   paint([[-52,0,21],[-80,s*34,27],[-90,s*35,27],[-75,0,19]],'#dde7eb',dark);
   line([-79,32*s,27],[-88,33*s,27],warm,2)
  };
  function fin(){
   paint([[-88,0,24],[-95,0,61],[-82,0,61],[-48,0,27]],blue,dark,1.3);
   if(alt){
    for(let i=0;i<3;i++)paint([[-91+i*5,0,54-i*5],[-87+i*5,0,54-i*5],[-77+i*5,0,31],[-81+i*5,0,31]],warm)
   }else paint([[-92,0,51],[-86,0,33],[-65,0,37],[-84,0,39]],foam);
   line([-92,0,60],[-82,0,60],warm,3);
   light([-94,0,61],1.8,foam)
  }
  wing(-near);tail(-near);if(!side){wing(near);tail(near)}if(Y>0)fin();
  const rings=[[-92,1,24,1],[-80,5,24,5],[-56,12,21,12],[-40,13,20,13],[55,13,20,13],[69,12,20,12],[81,9,18,8],[88,6,17,5],[93,1,16,1]];
  tube(rings,0,(i,s,j)=>j===5&&i>=3&&i<=5?glass:
   alt?(i<4?'#fff7e5':i<6?'#eecfaf':i===6?warm:i===7?'#da5942':i<=9?blue:'#47273e'):i<3?foam:i<=4?'#e1ebf0':i===5?'#b3d3df':i===6?blue:i===7?warm:i<=9?'#195579':'#243d56');
  if(side){
   for(let x=-51;x<=61;x+=5.1){
    if(abs(x-42)<4||abs(x+36)<4)continue;
    line([x,near*12,23],[x,near*12,25],dark,2.4)
   }
   for(let x of [-36,42]){
    const y=near*12.6;
    paint([[x-3,y,17],[x+3,y,17],[x+3,y,27],[x-3,y,27]],steel,glass,.9);
    light([x,y,24],1.5,dark)
   }
  }
  if(Y>.1){
   paint([[72,-10,26],[72,10,26],[82,6,22],[82,-6,22]],glass,dark);
   for(let j of [-1,0,1])line([72,j*7,26],[82,j*5,22],foam,1.3);
  }
  if(side){wing(near);tail(near)}if(Y<=0)fin();
  light([23,0,33],[1.3,2.7,1.8][state],['#8c2e29','#ff5442','#eb4434'][state],dark)
 }
 function heli(){
  for(let s of [-1,1]){
   paint([[-21,s*14,1],[35,s*14,1],[42,s*14,4]],null,dark,3,false);
   for(let x of [-11,26])line([x,s*8,11],[x+1,s*14,2],glass,2.5)
  }
  function boom(){
   paint([[-11,0,12],[-69,0,23],[-76,0,42],[-69,0,42],[-59,0,29],[-9,0,28]],warm,dark,1.8);
   if(alt)for(let i=-55;i<-30;i+=7)line([i,0,22],[i+3,0,28],blue,3);
   line([-57,0,25],[-18,0,20],foam,2);
   paint([[-57,0,24],[-63,-17,24],[-57,-17,24],[-49,0,24],[-57,17,24],[-63,17,24]],red,dark);
   for(let i=0;i<3;i++){
    const u=i*tau/3+state*.97;
    line([-68,near*2,30],[-68+cos(u)*12,near*2,30+sin(u)*12],dark,2.8);
    light([-68+cos(u)*12,near*2,30+sin(u)*12],1.6,foam)
   }
   light([-68,near*2,30],2.8,red,dark)
  }
  if(Y>=0)boom();
  tube([[-29,2,21,3],[-12,14,22,13],[16,17,21,15],[33,14,19,13],[43,7,16,7],[46,1,14,2]],0,
   (i,s,j)=>j>=2&&j<4&&i>=2&&i<=6?(i<=3?'#7dc1cd':i<=5?glass:dark):alt?(i<=3?warm:i===7?foam:i>=9?'#3a2438':blue):i<=3?'#ffc45d':i===7?foam:i>=9?'#943a29':warm);
  if(side){
   for(let x of [-10,2])paint([[x,16*near,20],[x+10,16*near,20],[x+10,14*near,30],[x,14*near,30]],glass,dark);
   line([-9,near*16,16],[11,near*16,16],dark,1.2);
   line([21,near*13,34],[26,near*16,17],warm,2.5)
  }
  if(Y>.1)line([28,0,34],[43,0,17],warm,2.3);
  slab(-16,14,8,32,6,red,'#ffd287',0,3);
  for(let x=-10;x<0;x+=3)line([x,-6,38],[x,6,38],glass,1.4);
  if(Y<0)boom();
  line([4,0,37],[4,0,47],dark,4);
  const count=alt?4:3;
  for(let i=0;i<count;i++){
   const b=i*tau/count+state*.88;
   const blade=(r,w)=>[4+r*cos(b)-w*sin(b),r*sin(b)+w*cos(b),47];
   paint([blade(3,-1),blade(65,-2),blade(64,3),blade(8,2)],state?'#1b3045c9':dark);
   line(blade(57,0),blade(64,0),'#ffe26a',3.2)
  }
  light([4,0,48],4,steel,dark,2.6)
 }
 function vessel(ferry){
  const L=ferry?80:92,W=ferry?28:31;
  if(state){
   for(let s of [-1,1])for(let i=0;i<16;i++){
    const x=L-18-11*i-4*state,b=s*(W+2+i*.68- Math.max(0,x-L+37)*.63);
    line([x,b,0],[x-8,b+s*2,0],i%2?'#b6eef1c4':'#defcfbc1',2.1);
    light([x-6,b+s*(3+sin(i*3.1+state)*2),0],1.4,foam,null,.8)
   }
   for(let i=0;i<28;i++)light([-L-4-8*sin(i*1.3+state),i*1.6-22,0],2+(i%3),'#d8f7fcc5',null,1.5)
  }
  const border=[[-L,-W+6],[-L+7,-W],[L-43,-W],[L-20,-W+6],[L,0],[L-20,W-6],[L-43,W],[-L+7,W],[-L,W-6]];
  function deck(z,f){return border.map(([x,y])=>[x*f,y*f,z])}
  const rim=deck(17,1);
  for(let [z,h,f,k,c] of [[0,5,.94,.96,red],[5,15,.96,1,ferry?blue:alt?'#632637':'#203952'],[15,17,1,1,foam]]){
   const b=deck(z,f),t=deck(h,k);
   b.forEach((v,i)=>{const j=(i+1)%b.length;
    if((b[j][0]-v[0])*T-(b[j][1]-v[1])*Y<=0)paint([v,b[j],t[j],t[i]],c,c,.8)
   })
  }
  if(alt&&side)for(let i=0;i<5;i++){
   const x=-L+13+6*i;
   paint([[x,near*W,14],[x+3,near*W,14],[x+9,near*W*.97,6],[x+6,near*W*.97,6]],warm)
  }
  paint(rim,ferry?'#cfb28b':'#93aab1',dark,1.35);
  for(let i=0;i<rim.length;i++){
   const [x,y]=rim[i],[r,b]=rim[(i+1)%rim.length],n=Math.ceil(Math.hypot(x-r,y-b)/13);
   line([x,y,22],[r,b,22],foam,1.4);
   for(let j=0;j<n;j++){const u=x+(r-x)*j/n,v=y+(b-y)*j/n;line([u,v,17],[u,v,22],steel,1.4)}
  }
  function cabin(l,r,w,z,h,n){
   slab(l,r,w,z,h,'#c4d8dc',foam,0,2);
   const v=w*near;
   if(side)for(let i=0;i<n;i++){
    const x=l+3+i*(r-l-6)/n,b=x+(r-l-6)/n-1.5;
    paint([[x,v,z+3],[b,v,z+3],[b,v,z+h-2],[x,v,z+h-2]],fade([x,v,z+3],[x,v,z+h-2],dark,'#4c97af'))
   }
   if(head)for(let i=-w+3;i<w-4;i+=7){
    const x=Y>0?r:l;
    paint([[x-end,i,z+3],[x-end,i+5,z+3],[x-end*2,i+5,z+h-2],[x-end*2,i,z+h-2]],glass)
   }
   slab(l+1,r-1,w+1,z+h,1.8,blue,foam)
  }
  function mast(x,z){
   line([x,0,z],[x,0,z+16],dark,2.5);
   line([x,-8,z+11],[x,8,z+11],steel,1.8);
   light([x,0,z+16],1.8,red,dark);
   light([x+7,0,z+3],4.2,steel,dark);
   light([x+7,0,z+4],3.5,foam)
  }
  if(ferry){
   cabin(-66,48,23,17,12,13);cabin(-53,40,20,31,12,12);
   cabin(8,34,21,45,11,4);mast(21,58);
   for(let s of [-1,1]){
    slab(-38,-18,5,44,13,trim,dark,s*10,3);
    if(alt)for(let i=0;i<3;i++){
     slab(-14+i*6,-9+i*6,7,45,1,blue,'#374764',s*8);
     line([-11+i*6,s*2,46],[-11+i*6,s*14,46],steel,.9)
    }
    line([-35,s*15,51],[-21,s*15,51],foam,2.8);
    if(s===near&&side)for(let i=0;i<3;i++){
     const x=-49+i*18;line([x,s*23,33],[x+12,s*23,33],dark,7);
     line([x,s*23,34],[x+12,s*23,34],warm,5.5)
    }
   }
  }else{
   function bridge(){
    if(Y>0)slab(-88,-81,7,17,28,red,dark);
    cabin(-84,-52,21,17,13,4);cabin(-81,-54,20,32,12,4);
    cabin(-80,-55,25,46,11,5);mast(-67,59);
    if(Y<=0)slab(-88,-81,7,17,28,red,dark)
   }
   if(Y>=0)bridge();
   for(let layer=0;layer<2;layer++)for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=-48+27*(Y>=0?i:3-i),y=(j-1)*near*17,z=17+14*layer;
    if(layer&&(x>28||x<0&&j===0))continue;
    const [c,t]=(alt?[['#783449','#b15858'],['#784420','#ed8d44'],['#a66f28','#fdd56b'],['#4a445c','#877e98']]:[['#a74335','#e7734b'],['#186a71','#47b2b1'],['#95621e','#ffc34e'],['#315381','#6490b8']])[(i+j*3+layer)%4];
    slab(x,x+26,8,z,13,c,t,y);
    for(let b=x+2;b<x+26;b+=3.5){
     line([b,y-7,z+13],[b,y+7,z+13],'#ffffff50',.9);
     if(side)line([b,y+near*8,z+1],[b,y+near*8,z+12],'#182c4544',1)
    }
   }
   if(Y<0)bridge()
  }
  for(let s of [-1,1])light([L-24,s*(W-5),23],2,s===1?'#62ffd0':red,dark)
 }
 if(model===11)jet();else if(model===10)heli();else vessel(model===8)
}
root.CityAir={draw,sunset:typeof location!=='undefined'&&new URLSearchParams(location.search).get('fleet')==='sunset'};
if(typeof module!=='undefined')module.exports=root.CityAir
})(globalThis);
