// Emberfall · articulated figures, in local foot coordinates.
(()=>{
'use strict';
const {sin,cos,PI,min,max,abs,hypot,atan2,sqrt}=Math,cl=x=>min(1,max(0,x)),mix=(a,b,n)=>a+(b-a)*n;
const iron=['#141921','#4f5557','#9d8060','#443329','#221e20','#edbd74'],
      ash=['#111520','#3c4552','#78909b','#363e4c','#252332','#c5dfdf'],
      brass=['#341d19','#94512a','#d3924b','#694128','#322522','#ffe3a1'],
      bark=['#151e1f','#424439','#8f794d','#53442e','#212220','#d7ba7c'],
      tide=['#0b1826','#265062','#428685','#23414d','#152436','#9ddfc6'],
      bone=['#41372d','#a58560','#d2bd94','#a69472','#504638','#fff2be'];
const ink='#100f17',gold='#e7ac63',fire='#ff691d',white='#fff2b7';
window.drawFighter=function(c,a,t){
 const k=a.kind,boss=['stag','hydra','titan'].includes(k),hero=k==='hero',mage=k==='mage',spear=k==='spear';
 const w=a.walk||0,air=!!a.air,run=a.run&&!air,duck=a.crouch&&!air,
 phase=a.swing??-1,swing=phase>=0&&phase<1,dead=cl(a.dead||0),hurt=a.hurt>0,
 power=cl(a.charge||0),cast=cl(a.cast||0),beat=t*3.35+(a.x||0)*.001;
 const reach=swing?sin(PI*cl((phase-.13)/.79)):0,breath=sin(beat),gait=run?sin(w):0;
 const pal=hero||k==='titan'?iron:spear?ash:mage?['#191829','#575076','#8177a5','#393455','#261e3f','#b4c8ee']:k==='stag'?bark:tide;
 const light=k==='hydra'?'#4bffe8':k==='stag'?'#cffa6d':mage?'#d284ff':fire;
 function path(fill,d,s=ink,z=1.7){c.beginPath();c.moveTo(d[0],d[1]);for(let i=2;i<d.length;i+=2)c.lineTo(d[i],d[i+1]);c.closePath();c.fillStyle=fill;c.fill();if(s){c.strokeStyle=s;c.lineWidth=z;c.stroke()}}
 function line(col,z,...d){c.beginPath();c.moveTo(d[0],d[1]);for(let i=2;i<d.length;i+=2)c.lineTo(d[i],d[i+1]);c.strokeStyle=col;c.lineWidth=z;c.stroke()}
 function dot(x,y,r,h,col,s=ink,rot=0){c.beginPath();c.ellipse(x,y,r,h,rot,0,PI*2);c.fillStyle=col;c.fill();if(s){c.strokeStyle=s;c.lineWidth=1.6;c.stroke()}}
 function halo(x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'cc');g.addColorStop(.43,col+'45');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
 function set(x,y,r=0,s=1){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s)}
 function end(){c.restore()}
 // Sculpted ridges, tarnished steel, studs and seams share the limb's
 // coordinate system, so detail follows flexion and foreshortening.
 function curve(col,width,...q){
  c.beginPath();c.moveTo(q[0],q[1]);
  for(let i=2;i+5<q.length;i+=6)c.bezierCurveTo(...q.slice(i,i+6));
  c.lineWidth=width;c.strokeStyle=col;c.stroke()
 }
 function rivet(x,y,r=1.15){
  dot(x,y+.54,r*1.18,r*1.23,'#15111a',null);
  dot(x,y,r,r,'#b97d42',null);dot(x-r*.3,y-r*.39,r*.55,r*.5,'#ffeaab',null)
 }
 function patina(x,y,w,h,n){
  for(let i=0;i<n;i++){
   const u=x+w*((i*.618+.41)%1),v=y+h*((i*.383+.12)%1);
   line(i%3?'#150f1559':'#fdfbe376',.38,u,v,u+.9+(i%4)*.66,v-.78-(i%5)*.31)
  }
 }
 function grad(p,r){const g=c.createLinearGradient(-r,0,r,0);g.addColorStop(0,p[0]);g.addColorStop(.15,p[1]);g.addColorStop(.24,p[0]);g.addColorStop(.4,p[1]);
 g.addColorStop(.51,p[2]);g.addColorStop(.54,p[5]);g.addColorStop(.58,p[2]);
 g.addColorStop(.68,p[3]);g.addColorStop(.81,p[0]);g.addColorStop(.93,p[4]);g.addColorStop(1,p[5]);return g}
 function seg(x,y,X,Y,r,p=pal,n=.76){
  let l=hypot(X-x,Y-y),h=r*n;set(x,y,atan2(x-X,Y-y));
  path(grad(p,r),[-r,-2,-r*.52,-r*.6,r*.7,-r*.42,r,2,h,l-1,h*.46,l+3,-h,l]);
  line(p[5],1.2,-r*.94,0,-r*.4,-r*.45,r*.68,-r*.34,r,1);
  line(p[0],2,-h,l*.8,0,l*.87,h,l*.8);line(p[2],1,-h,l*.8+2,0,l*.87+2,h,l*.8+2);
  if(r>8&&l>13){
   path('#15161e99',[-r+1,0,-r*.48,1,-r*.11,l*.72,-h,l*.76],null);
   line(p[5],.72,-r*.53,0,-r*.28,l*.51,.1,l*.66,r*.37,l*.43);
   line(p[0],1,-r*.9,4,-r*.43,7,r*.62,5,r*.89,2);
   patina(-r*.53,6,r*.81,l*.49,5);rivet(-r*.6,2.1);rivet(r*.67,1.7);
   if(hero||boss)line(gold,.75,-h,l*.78,0,l*.82,h,l*.75)
  }
  end()
 }
 function joint(x,y,r=9,p=pal){
  set(x,y,0,r/10);
  path(grad(p,10),[-11,-5,-4,-10,6,-8,11,-2,8,7,0,11,-9,6]);
  path(p[3],[-9,3,1,6,10,-2,7,6,0,10,-8,6],null);
  line(p[5],1.1,-9,-5,-3,-9,5,-7,9,-3);line(p[2],1,-7,3,0,7,7,2);
  rivet(-4,-3,1.45);rivet(5,-2);
  line('#fdf1c797',.68,-6,2,.6,-3,8,1);end()
 }
 function gradAt(p,x,r){const g=c.createLinearGradient(x-r,0,x+r,0);g.addColorStop(0,p[1]);g.addColorStop(.36,p[2]);g.addColorStop(1,p[4]);return g}
 function thorn(x,y,X,Y,b,r,p){
  const nx=Y-y,ny=x-X,l=hypot(nx,ny)||1,u=nx*r/l,v=ny*r/l,m=(x+X)/2+b*u,h=(y+Y)/2+b*v;
  path(p[3],[x-u,y-v,m-u*.62,h-v*.62,X,Y,m+u*.64,h+v*.64,x+u,y+v]);
  path(p[2],[x-u,y-v,m-u*.6,h-v*.6,X,Y,m,h,x,y],null);line(p[5],1,x-u,y-v,m-u*.6,h-v*.6,X,Y)
 }
 function leg(x,y,X,Y,b,r,p){
  const m=mix(x,X,.48)+b,n=mix(y,Y,.48)-abs(b)*.26;
  seg(x,y,m,n,r,p);seg(m,n,X,Y-5,r*.88,p,.63);joint(m,n,r*.83,p);
  set(X,Y);path(grad(p,r),[-r*.75,-11,-r*.78,-1,r*1.45,0,r*1.28,-6,r*.46,-9,r*.29,-13]);line(p[2],1,-r*.7,-2,r*1.35,-2);
  for(let i=0;i<3;i++){
   let q=r*(.07+i*.32);line(ink,1.18,q,-9+i,q+2,-4,q+1,-2);line(p[5],.62,q+1,-8+i,q+3,-4)
  }end()
 }
 function orb(x,y,r,col){halo(x,y,r*4,col);dot(x,y,r,r,col,ink);dot(x,y,r*.56,r*.59,white,null)}
 function mouth(x,y,r,s,p,glow){
  set(x,y,r,s);
  thorn(-6,-10,-35,-30,-.8,5,brass);
  path(grad(p,21),[-20,6,-18,-9,-6,-19,9,-12,14,-6,31,-3,36,6,29,9,3,5,-12,14]);
  path(p[1],[-10,10,3,7,26,9+reach*9,35,8+reach*9,27,17+reach*9,5,18,-8,17]);
  for(let i=0;i<4;i++)path(bone[2],[7+i*6,6+i,11+i*6,6+i,9+i*6,13+i],ink,.7);
  line(p[5],1.4,-16,-10,-6,-17,10,-10,14,-5,29,-2);
  path(p[4],[-11,-9,13,-5,2,1,-8,-1]);line(glow,3,-4,-5,6,-4);halo(2,-5,11,glow);
  path(p[2],[-16,-4,-7,3,-20,15,-13,1],null);dot(27,1,3,1,ink,null);
  if(k==='hydra'){
   line('#a2efda',1.1,4,-9,14,-5,29,-3,34,5);
   line('#37626c',2,-12,0,-9,6,-15,11);
   for(let i=0;i<3;i++)thorn(-10+i*7,-9-i*2,-17+i*8,-23-i*3,.64,3,tide);
   for(let i=0;i<5;i++)line('#a3e7d3',.7,10+i*4,1,13+i*4,3)
  }
  end()
 }
 function cape(x,y,length,shade){
  const wind=run?51:2;
  for(let j=1;j>=0;j--){
   const left=[],right=[];
   for(let i=0;i<=11;i++){
    const q=i/11,u=x-15*q-q*q*(wind+30+j*17)+sin(t*6-q*7+j)*8*q-16*reach*q,
     v=y+length*(1-j*.17)*q-(air?33*q:0)-wind*.56*q*q+sin(t*5-q*7+j)*6*q,
     b=(8+9*sin(q*2.3))*(1-q**4);
    left.push(u-b,v-b*.36);right.unshift(u+b,v+b*.36)
   }
   const dye=c.createLinearGradient(x,y,x-wind*.72-20,y+length);
   dye.addColorStop(0,j?'#2f151e':'#391729');dye.addColorStop(.25,j?'#362032':shade);dye.addColorStop(.46,j?'#291425':hero?'#c6452d':shade);
   dye.addColorStop(.71,j?'#290f1a':hero?'#561221':'#201c2e');dye.addColorStop(.95,j?'#381621':shade);dye.addColorStop(1,'#180b15');
   path(dye,left.concat(right));
   for(let f=1;f<=5;f++){
    const seam=[];for(let i=0;i<12;i++){
     let h=f/6;seam.push(mix(left[i*2],right[22-i*2],h),mix(left[i*2+1],right[23-i*2],h))
    }line(f%2?'#150d2059':'#ffb36852',f%2?3:1.25,...seam);
    if(f===1||f===5){line('#edbe7a9b',.74,...seam.slice(2,-4));for(let n=5;n<10;n++)dot(seam[n*2],seam[n*2+1],.52,1.1,'#f5bf79',null,.55)}
   }line(j?'#7d3230':'#ed7040',1.45,...left);
   line(j?'#381320':'#5e1620',2.5,...right.slice(2,18))
  }
 }
 function arm(x,y,X,Y,p=pal,r=10,flip=1){
  const dx=X-x,dy=Y-y,l=max(1,hypot(dx,dy)),bend=sqrt(max(0,(r*3.65)**2-(l*.49)**2))*flip;
  const u=(x+X)*.5-dy*bend/l,v=(y+Y)*.5+dx*bend/l;
  seg(x,y,u,v,r*.84,p);joint(u,v,r*.78,p);seg(u,v,X,Y,r,p,.64);joint(X,Y,r*.7,p)
 }
 function grip(x,y,angle,p){
  set(x,y,angle);
  path(grad(p,8),[-6,-6,1,-8,7,-5,8,4,3,7,-6,6,-8,2]);
  for(let j=0;j<4;j++){
   const v=j*3.05-5;
   line(ink,2.64,-3,v+1,2,v+2,5,v+.7);
   line(j===3?p[2]:p[5],1.45,-3,v,2,v+1,5,v);
  }
  path(grad(p,6),[-6,3,-7,-4,-2,-7,3,-6,-1,-3,-3,2],ink,.86);
  end()
 }
 function plate(x,y,r,p){
  set(x,y,0,r/20);
  path(grad(p,20),[-22,10,-17,-7,-9,-14,6,-14,16,-8,22,6,8,14,-6,16]);
  path(p[1],[-19,5,-10,-10,0,-12,-9,0,-8,11],null);line(p[5],1.6,-19,-3,-9,-12,6,-12,15,-7);
  line(brass[2],3,-20,9,-6,14,9,12,20,6);for(let j=-2;j<=2;j++){
    const u=j*7;line(p[3],2,u,-9+abs(j)*2,u-4,1,u,9-abs(j)*2);
    line(p[2],1,u+2,-8+abs(j)*2,u-2,0,u+1,8-abs(j)*2);
    dot(u,10-abs(j)*2,1.2,1.2,gold,null)
  }
  path(grad(p,22),[-23,4,-19,-8,-10,-15,2,-17,14,-13,21,-4,14,-7,5,-8,-4,-6,-11,0,-17,5],ink,1.1);
  curve(p[5],1.21,-21,-3,-16,-15,1,-22,17,-10);
  curve(brass[2],1.52,-22,4,-13,-4,0,-15,19,-6);
  for(const [u,v] of [[-17,-5],[-10,-11],[1,-14],[11,-11]])rivet(u,v);
  patina(-11,-9,16,10,8);
  if(hero||boss){
   path(grad(brass,10),[-10,-1,-4,-6,4,-4,9,0,4,7,0,10,-7,6],ink,1);
   path(grad(p,7),[-7,0,-3,-4,4,-2,6,1,1,7,-5,4],ink,.8);
   line('#ffe3a4',1.13,-5,0,-1,4,4,-1);rivet(-1,-.9,1.44)
  }
  end()
 }
 function axe(x,y,angle){
  set(x,y,angle);
  line(ink,9,0,26,0,-87);line('#6c3b29',5,0,25,0,-87);line(gold,1.4,-2,24,-2,-86);
  for(let n=0;n<7;n++)line(n%2?ink:brass[2],2,-3,17-n*5,3,14-n*5);
  joint(0,28,5,brass);
  const hot=swing?a.heavy:power>=.93;
  halo(15,-79,hot?62:19,fire);
  if(hot){
   for(let j=0;j<3;j++){
    const v=-64-j*11,u=34+sin(t*8+j)*3;
    curve('#ff461769',6,28,v,u+30,v-26,u-14,v-33,u+13*sin(t*9+j),v-57);
    curve('#ffcc658c',1.4,28,v,u+27,v-24,u-14,v-33,u+12*sin(t*9+j),v-57)
   }
  }
  if(hot)for(let i=0;i<13;i++){
   const u=(i*.177+t*2)%1,dx=sin(i*13+u*8)*5,q=-105+i*4.6;
   path(i%3?'#ff8a2a99':'#ffe791be',[25,q,38+dx,q+10,49-u*17+dx,q-12-24*u,35,q+1],null)
  }
  path(grad(ash,34),[-28,-89,-12,-84,1,-87,13,-93,18,-113,29,-101,36,-83,35,-65,27,-50,15,-41,17,-59,10,-70,0,-73,-12,-74,-29,-69,-23,-78]);
  path('#231c24',[-26,-87,-7,-81,4,-84,18,-91,21,-102,29,-82,25,-63,18,-52,18,-64,13,-72,-3,-76,-26,-70,-21,-77],null);
  curve('#eac489',1.72,16,-97,26,-84,25,-68,17,-58);
  curve('#836442',1.3,-22,-85,-9,-77,8,-77,16,-89);
  curve('#d9eff3',1.1,-25,-71,-18,-75,-14,-77,-7,-77);
  for(let j=0;j<8;j++){
   const v=-98+5.2*j,u=23+4.1*sin(PI*j/7);
   line(ash[2],.67,u,v,u+3,v-3);line('#150f16',.81,u,v+.8,u+2,v-1.8);
  }
  path('#b44921',[18,-111,30,-97,36,-79,33,-61,16,-42,25,-64,26,-88],null);
  line('#ffba44',4,18,-111,29,-98,35,-81,34,-65,27,-51,16,-42);line(white,1.6,18,-111,29,-98,35,-81,34,-65,27,-51,16,-42);
  for(let j=0;j<8;j++){
   const h=(t*2.9+j*.273)%1,u=31+sin(j)*6-h*(15+power*20),v=-55-j*6-h*8;
   path(j%2?'#ffe692':'#ff691d',[u,v,u-1,v+4*(1-h),u-4-h*8,v+4*sin(j)],null)
  }
  for(let i=0;i<7;i++){const v=-90+i*4;line('#a67742',1,12,v,18,v-3,21,v+2);line('#fece76',.6,15,v+1,19,v)}
  joint(0,-79,11,brass);
  for(let j=0;j<4;j++)rivet(7*cos(j*PI/2),-79+7*sin(j*PI/2));
  orb(1,-80,4,fire);
  for(let i=0;i<3;i++){const y=-62+i*13;line(ink,5,-3,y,3,y);line(brass[2],3.4,-3,y,3,y);line(white,1,-3,y-1.6,1,y-1.6)}
  end()
 }
 c.save();c.translate(a.x,a.y);c.scale(a.dir===-1?-1:1,1);c.lineJoin='round';c.lineCap='round';
 if(dead){c.globalAlpha*=1-dead**2;c.translate(-18*dead,-sin(dead*PI)*19);c.rotate(-dead*1.5)}
 if(hurt){c.translate(-Math.min(1,a.hurt*10)*7,0);c.rotate(-.11)}
 if(k==='bat'){
  const wave=sin(t*14),fold=cos(t*14),raise=sin(t*7)*3;
  set(0,-33+raise,0,1);
  function wing(offset,f){
   set(offset,-3,0,f);
   const u=-30+wave*7,v=-18+wave*26,b=-63+fold*5;
   for(let j=0;j<3;j++){
    const X=b+j*16,Y=v+12+j*13-fold*12;
    path(j===1?'#733943':'#4d2638',[0,7,u,v,X,Y,X+9,Y-5,X+17,Y+12,0,14]);
    curve('#fa986969',.83,u,v,u-1,v+4,X+8,Y-7,X+7,Y-2);
    for(let i=0;i<4;i++)line('#ff92803b',.69,u,v,mix(u,X,.63)+i*2,mix(v,Y,.63),X+i*3,Y-1-2*sin(i));
    line('#191829',3,u,v,X,Y);line('#bd724c',1,u,v-1,X,Y)
   }
   seg(0,6,u,v,4,ash);thorn(u,v,u-7,v-14,.5,3,bone);end()
  }
  wing(21,.72);dot(-4,1,21,13,gradAt(ash,-4,21));mouth(14,1,reach*.2,.65,ash,fire);
  for(let i=0;i<5;i++)thorn(-15+6*i,-4,-25+5*i,-14,-.3,3,ash);
  wing(-7,1);thorn(-7,8,10+reach*22,27,2,5,brass);end()
 }else if(k==='hydra'){
  const S=sin(t*2.2),heads=[];
  function neck(j){
   let x=-11,y=-64,dx=25+j*(j<0?109:68)+reach*(j===1?98:j===0?72:35),dy=-212+abs(j)*65+reach*(j===1?97:49)+sin(t*3+j)*12;
   for(let i=1;i<=14;i++){
    let q=i/14,l=sin(q*PI),X=mix(-11,dx,q)+l*(-44+34*j+S*13),Y=mix(-64,dy,q)-l*32,r=24-10*q;
    if(i%2===0)thorn(X-8,Y,X-32+q*3,Y-17,-.1,7,tide);
    set(X,Y,atan2(Y-y,X-x)+PI/2);
    const h=r*.77;
    path(grad(tide,r),[-r,3,-r,-6,-h,-10,h,-10,r,-4,r,5,h,12,0,14,-h,10],ink,.89);
    curve('#92c7a0',1.26,-r,3,-h,11,h,13,r,3);
    for(let n=-1;n<=1;n++){
     const u=n*r*.56,v=abs(n)*-3;
     path(n===1?'#649894':'#1f535f',[u-5,v-1,u,v-5,u+5,v-1,u,v+6],ink,.68);
     line('#b1eeda',.71,u-4,v-1,u,v+4,u+3,v+1)
    }
    end();
    x=X;y=Y
   }
   heads.push({x,y,j})
  }
  function head({x,y,j}){
   for(let i=0;i<4;i++){
    const u=x-7-i*2.5,v=y+9-i*6;
    thorn(u,v,u-29+sin(t*4+i)*4,v+16-i*9,-.76,5,tide);
    line('#89dcca',.78,u,v,u-8,v-4,u-19,v+6-i*5)
   }
   mouth(x,y,sin(t*2+j)*.18+reach*.18,1.17,pal,light);
   if(cast)halo(x+36,y+11,45*cast,light)
  }
  neck(-1);neck(1);
  for(let j=0;j<6;j++){
   set(-83+j*17,-21-j*6);dot(0,0,40,20,grad(pal,40));line('#78a391',2,-27,1,-4,10,21,9);end()
  }
  neck(0);heads.forEach(head);orb(-2,-56,10,light)
 }else{
  const stag=k==='stag',giant=k==='titan',r=giant?1.62:stag?1.43:hero?1:mage?.92:.9;
  set(0,0,0,r);
  let hip=-59+(duck?32:air?6:run?abs(cos(w))*6:0),x=(run?9:0)+reach*16+(duck?11:0),y=hip-41+breath*1.5+reach*6;
  if(mage) y+=4*sin(t*4);
  if(giant){
   for(let j=0;j<3;j++){
    const u=x-28+j*10,v=y-24-j*6;
    seg(u,v,u-4,y+28,7,ash);
    dot(u,v,8,4,gradAt(brass,u,8));dot(u,v,6,2.5,'#220d17',null);
    halo(u,v,14,fire);
    for(let i=0;i<3;i++){let q=(t*.8+i/3+j*.28)%1;dot(u-8*q+sin(q*8)*3,v-q*22,3+q*5,4+q*4,'#6455544a',null)}
   }
  }
  if(hero||mage||stag)cape(x-15,y-7,duck?57:91,mage?'#493158':stag?'#375337':'#af2f29');
  const stride=run?gait*35:17;
  for(let j of [-1,1]){
   let X=j*(stride+reach*9),Y=run?min(0,-cos(w)*j*22):0;
   if(air){X=j*18;Y=j===1?-24:-7}
   if(duck){X=j*26;Y=0}
   leg(j*7,hip,X,Y,duck?24:air?18:10+max(0,-Y)*.53,giant?17:11,j<0?ash:pal)
  }
  if(mage){
   path(grad(pal,34),[-15,hip,16,hip,25,-24,37,-10,19,-14,7,-4,-3,-9,-18,-4,-42,-6,-26,-25]);
   line(gold,2,-33,-12,-12,-9,0,-15,11,-11,26,-16);
   for(let j=-2;j<3;j++){
    let u=j*9;curve('#bc8ad980',1,u*.6,hip,u*.6,hip+15,u+sin(t*3+j)*6,-27,u*1.32,-16);
    path('#e9b375',[u-2,-18,u,-23,u+2,-18,u,-15],null)
   }
  }
  let handX=x+28+reach*14,handY=y+5,rot=.5;
  if(hero){
   const keys=[[0,a.heavy?-.26:.38,25,-3],[.2,-.97,6,-14],[.31,.05,23,-18],[.49,1.37,41,4],[.66,1.91,37,17],[.82,2.22,26,23],[1,.5,29,5]];
   if(swing){
    const i=max(1,keys.findIndex(z=>z[0]>=phase)),f=keys[i-1],g=keys[i],q=cl((phase-f[0])/(g[0]-f[0]));
    rot=mix(f[1],g[1],q);handX=x+mix(f[2],g[2],q);handY=y+mix(f[3],g[3],q)
   }else{rot+=breath*.048+gait*.13-power*.33;handX+=6*power;handY-=9*power}
  }
  if(spear){handX=x+28+reach*19;handY=y+13;rot=1.05+reach*.54}
  if(mage){handX=x+28+reach*15;handY=y+7-23*cast}
  const big=stag||giant;
  if(big){
   handX=x+31+reach*52;handY=y+36-45*reach;
   arm(x+19,y,x+45+reach*22,y+23,ash,15);
   thorn(x+45+reach*22,y+23,x+69+reach*28,y+43,-.7,9,brass)
  }else arm(x+9,y+5,handX,handY,ash,9);
  set(x,y,.055+reach*.15+(run?.1:0),giant?1.13:1);
  path(grad(pal,23),[-22,-7,13,-9,24,3,14,36,21,53,2,50,-20,57,-14,38,-24,12]);
  for(let j=3;j>=0;j--){
   let q=6+j*8,b=22-j*2;
   path(grad(pal,b),[-b,q-7,2,q-3,b,q-7,b-2,q,3,q+7,-b+3,q+2]);
   line(pal[5],1,-b+2,q+1,3,q+6,b-2,q)
  }
  line(ink,8,-15,37,15,36);line(brass[1],4,-14,36,15,35);joint(5,36,6,brass);
  if(big||mage){joint(5,8,12,brass);orb(6,7,6,light)}
  if(giant){
   for(let j=0;j<7;j++){
    const u=-15+j*5;
    path(grad(ash,22),[u,19,u+5,16,u+4,34,u,33],ink,.86);
    line(ink,2.5,u+2,21,u+2,30);line('#ff8c33',.9,u+2,21,u+2,30)
   }
   halo(3,24,18,'#ff5f15');
   for(let j=0;j<10;j++){let q=j*PI*.2+t*.24;rivet(5+12*cos(q),8+12*sin(q),1.18)}
  }
  if(stag)for(let j=0;j<4;j++){
   const u=-11+j*6;
   thorn(u,31,u+sin(t*1.2+j)*7,64+sin(j)*4,.8,4,bark);
   line('#96b664',.74,u,33,u+1,36,u-1,43)
  }
  if(hero){
   for(let j=-2;j<=2;j++){
    const u=j*7;path(grad(iron,20),[u-4,40,u+3,40,u+6,58-abs(j)*3,u,64-abs(j)*3,u-5,61-abs(j)*3],ink,.8);
    line(gold,.85,u-4,42,u-3,59-abs(j)*3,u,62-abs(j)*3);dot(u,45,1,1,gold,null)
   }
   path(grad(brass,23),[-21,-6,0,-2,20,-6,14,9,2,21,-14,13]);path(grad(iron,19),[-17,-4,0,2,16,-4,9,9,2,18,-10,11],null);
   line(gold,1.2,-14,0,2,11,13,0);line(gold,.9,-12,5,2,15,11,6);
   line('#4f191d',9,-18,-8,14,-5);line('#d33929',4,-18,-9,8,-5,14,-7)}
  set(3,-22,reach*.22+gait*.06);
  if(stag){
   for(let j=0;j<6;j++){
    const u=-18+j*2,v=-5+j*4;
    thorn(u,v,u-14+sin(t*2.6+j)*2,v+17-j*1.74,.83,4,bark);
    line('#85ad64',.82,u,v,u-3,v+6,u-7,v+8)
   }
   for(let z of [-1,1]){
    set(0,-1,z*.2);
    line(ink,8,z*7,-5,z*26,-15,z*31,-34);
    line('#a9905b',5,z*7,-5,z*26,-15,z*31,-34);
    for(let j=0;j<3;j++)thorn(z*(14+6*j),-8-6*j,z*(17+7*j),-24-j*5,-.55,3,bone);
    end()
   }
   mouth(3,4,.14,.84,pal,light);
   thorn(-12,0,-17,20,.3,5,bone);
   path(grad(bone,13),[-9,-9,1,-14,14,-6,12,-2,4,-4,-3,0,-8,3],ink,.81);
   line('#7b6048',1.2,0,-12,4,-10,1,-9,5,-6);
   line(bone[5],1.4,11,5,15,2,26,7);
   orb(2,-7,2.2,light)
  }else if(mage){
   path(grad(pal,21),[-24,21,-18,-12,-7,-25,12,-17,21,13,8,23]);
   path(ink,[-9,11,-3,-8,7,-13,17,7,10,18]);line(gold,1.8,-11,16,-4,-8,6,-15,14,-6);orb(7,1,3,light)
  }else{
   if(spear||giant)for(let i of [-1,1])thorn(i*10,-7,i*28,-26,.75,6,brass);
   if(hero){
    // Strands trail the helmet, independently of the shoulder and axe.
    for(let j=0;j<5;j++){
     const u=-53-j*4-(run?14:0),v=-6+j*3+sin(t*5-j*.55)*4-(run?14:0);
     curve('#230f1b',5,-6,-15,-27,-46,u+19,v+1,u,v);
     curve(['#e95432','#c32725','#ff9c47','#842232','#d62d26'][j],3.6,-6,-15,-27,-46,u+19,v+1,u,v);
     curve('#ffb975ac',.78,-6,-16,-28,-46,u+20,v+1,u,v-1)
    }
    thorn(-5,-7,-18,-24,-.56,7,brass);thorn(2,-9,6,-21,.4,4,brass)}
   path(grad(pal,17),[-15,13,-16,-7,-9,-16,5,-17,14,-9,16,0,11,12,1,18,-4,10]);
   line(pal[5],1.7,-13,-9,-7,-15,5,-16,13,-8);
   if(spear){
    path(grad(bone,13),[-2,-4,14,-4,17,5,12,7,13,17,2,16,-5,7]);dot(6,0,5,4,ink);line('#745640',1.26,-1,2,3,6,5,9);path(ink,[12,3,10,8,14,7],null);line(ink,1,5,12,14,12);
    for(let i=0;i<3;i++)line(ink,1,5+3*i,10,5+3*i,15)
   }else{
    path(ink,[-7,-4,17,-3,14,4,-1,4]);path(grad(brass,15),[-4,2,15,1,13,11,7,17,0,12]);
    for(let i=0;i<3;i++)line(ink,1.4,3+4*i,4,4+3*i,11);
   }
   if(hero){
    path(grad(brass,14),[-13,-9,-8,-17,2,-20,9,-16,15,-8,10,-9,3,-15,-3,-15,-10,-10],ink,.76);
    curve('#fce3b3',.92,-13,-10,-6,-22,6,-20,11,-14);
    line('#b3723b',1.2,-13,7,-9,13,-4,7,-3,-6);
    line('#f9d293',1.05,-4,3,0,11,7,17,13,10,15,2);
    for(let j=-1;j<=1;j++)rivet(5+j*6,-9-abs(j)*.67,.92);
    patina(-8,-10,16,4,9)
   }
   if(giant){
    for(let j=0;j<4;j++){
     const u=-11+j*6;
     path(grad(ash,13),[u,3,u+5,4,u+4,18-abs(j-2),u+1,22-abs(j-2)*2],ink,1);
     line('#ff934c',1,u+2,5,u+2,13);
    }
    path(grad(brass,18),[-19,-12,-6,-15,-3,-24,4,-17,18,-14,12,-9,0,-7,-12,-9],ink,1);
    rivet(-4,-13,2)
   }
   line(brass[2],3,-12,-6,6,-5,19,-8);line(light,2.5,2,0,14,-2);halo(9,-1,10,light);joint(-10,2,5,brass)
  }
  end();end()
  if(hero){
   if(swing&&phase>.235&&phase<.8){
    const heavy=a.heavy,L=heavy?142:124;
    const theta=rot-PI*.5+.31;
    c.save();c.globalCompositeOperation='lighter';c.translate(handX,handY);
    for(let j=0;j<4;j++){
     c.globalAlpha=cl((phase-.235)*6)*cl((.8-phase)*6);
     let span=min(2.45,(phase-.23)*8)*(1-.14*j),r=L-j*6;
     const g=c.createRadialGradient(0,0,28,0,0,r+8);
     g.addColorStop(0,'#eb461000');g.addColorStop(.9,heavy?'#c4380938':'#409abc25');g.addColorStop(1,heavy?'#ffd684c0':'#b5e3eda0');
     c.beginPath();c.arc(0,0,r,theta-span,theta);c.lineTo(cos(theta)*(r-31),sin(theta)*(r-31));c.arc(0,0,r-31,theta,theta-span,true);c.fillStyle=g;c.fill();
     c.beginPath();c.arc(0,0,r,theta-span,theta);c.lineWidth=j===0?2.7:1;c.strokeStyle=heavy?'#ffbd65b0':'#e1f8ff83';c.stroke()
    }c.restore()
   }
   axe(handX,handY,rot)
  }
  if(spear){
   set(handX,handY,rot);
   line(ink,7,0,79,0,-91);line('#ac7243',3,0,79,0,-91);thorn(0,-84,0,-123,0,9,ash);
   line(gold,4,-5,-82,5,-82);line('#c8f3fa',1,0,-86,0,-118);
   path('#9f3229',[-2,-81,-9,-67,-15,-54+sin(t*6)*4,-5,-56,2,-68]);
   line(gold,1,-2,-77,-5,-60,-11,-55);end()
  }
  if(mage){
   line(ink,8,handX,handY+66,handX,handY-36);line(gold,3,handX,handY+66,handX,handY-36);
   for(let j of [-1,1])thorn(handX,handY-26,handX+j*11,handY-56,-1.3,4,brass);
   orb(handX,handY-46,7+cast*6,light)
  }
  if(big){
   arm(x-15,y+4,handX,handY,pal,17);joint(handX,handY,17,brass);
   if(stag)for(let i=0;i<3;i++)thorn(handX+5,handY-8+i*8,handX+37-i*4,handY+7+i*9,-.8,5,bone);
   if(giant){
    set(handX,handY,reach*.67-.28);
    path(grad(ash,26),[-11,-23,7,-26,22,-20,27,-9,26,16,16,25,-7,21,-15,12]);
    for(let j=-2;j<=2;j++){
     seg(10,j*8,25-abs(j)*2,j*9,5,iron,1);
     rivet(20-abs(j)*2,j*9,1.37)
    }
    joint(-2,0,16,brass);orb(-2,0,8,light);end()
   }
  }else{
   const u=mage?x+7+cast*31:handX-sin(rot)*15,v=mage?y+27-cast*31:handY+cos(rot)*15;
   arm(x-14,y+6,u,v,pal,10);if(mage&&cast)orb(u,v,cast*8,light);
   grip(handX,handY,mage?0:rot,brass);if(!mage)grip(u,v,rot,pal)
  }
  plate(x-15,y+1,big?27:mage?13:17,pal);
  if(spear&&a.guard){
   set(x+22-reach*26,y+21+reach*14,-.12-reach*.54);
   path(grad(brass,21),[-21,-23,2,-35,21,-27,19,9,5,34,-17,14]);
   path(grad(tide,18),[-17,-21,2,-30,17,-24,15,8,5,28,-13,12],gold,1);
   line('#8ab8ab',2,-14,-19,3,5,14,-20);
   path(grad(brass,10),[-7,0,2,-24,11,0,5,22]);
   dot(2,0,5,7,'#74fff1',gold);
   for(let d of [-1,1])for(let n of [-18,6])rivet(2+d*14,n,1.7);
   end()
  }
  if(hero){
   curve('#9af5ff',1.35,x-34,y-4,x-28,y-14,x-20,y-15,x-13,y-13);
   line('#ffcb72',1.3,x-32,y+8,x-19,y+14,x-11,y+13);
   if(power>.9||a.heavy&&swing){
    halo(x+20,y-20,16,'#ef6419');
    line('#fff59f',1.2,x+1,y-22,x+18,y-24);
   }
  }
  if(big)for(let j=0;j<3;j++)thorn(x-34+j*8,y-6-j*4,x-51+j*13,y-19-j*6,0,5,brass);
  end()
 }
 if(hurt)halo(0,boss?-115:k==='bat'?-30:-79,boss?90:45,'#ffb780');
 c.restore()
}
})();


