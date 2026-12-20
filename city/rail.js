// SPDX-License-Identifier: GPL-2.0-only
// Four rail roles supplied by the engine. Projection units are full-zoom pixels.
(function(root) {
'use strict';
function draw(g,model,dir,state,ox=128,oy=112){
 const a=dir*Math.PI/4, dx=Math.sin(a), dy=-Math.cos(a);
 const side=Math.sign(dx),end=Math.sign(dy),hasSide=Math.abs(dx)>.01,hasEnd=Math.abs(dy)>.01;
 // A full carriage spans 8 map steps. On the screen axes each step changes
 // both world coordinates. The gap between bodies is reserved for couplers.
 const pitch=(dir&1)?Math.SQRT2:2;
 const p=(u,v,z=0)=>[ox+u*pitch*dx-v*dy,oy+(u*pitch*dy+v*dx)*.5-z];
 const alt=root.CityRail.sunset;
 const rim='#162839', frame=alt?'#39273a':'#2a4054', silver=alt?'#dfbd97':'#b5c9cf', pearl=alt?'#fff4de':'#eef4f0';
 const ocean=alt?'#742239':'#09697e', teal=alt?'#d44f37':'#25b5ac', gold=alt?'#ffda74':'#ffbd42', rubber='#172231', red=alt?'#832e41':'#d34729';
 const engine=model===4, coach=model===5, freight=model>=6;
 function shape(pts,fill,stroke,width=1){
  g.beginPath();g.moveTo(...p(...pts[0]));
  for(let i=1;i<pts.length;i++)g.lineTo(...p(...pts[i]));
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
 }
 function line(from,to,color,width=1){shape([from,to],null,color,width)}
 function gradient(A,B,...colors){
  const b=g.createLinearGradient(...p(...A),...p(...B));
  colors.forEach((c,i)=>b.addColorStop(i/(colors.length-1),c));return b
 }
 function roof(l,r,b,t,z,c,e){shape([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],c,e)}
 function wall(l,r,v,b,t,c,e){shape([[l,v,b],[r,v,b],[r,v,t],[l,v,t]],c,e)}
 function cross(u,l,r,b,t,c,e){shape([[u,l,b],[u,r,b],[u,r,t],[u,l,t]],c,e)}
 function box(l,r,w,b,t,c,face,cap,offset=0){
  if(hasSide)wall(l,r,offset+side*w,b,t,c,rim);
  if(hasEnd)cross(end>0?r:l,offset-w,offset+w,b,t,face,rim);
  roof(l,r,offset-w,offset+w,t,cap,rim)
 }
 function disk(u,v,z,ru,rv,rz,c,edge){
  const pts=[];
  for(let i=0;i<16;i++){const t=i*Math.PI/8;pts.push([u+ru*Math.cos(t),v+rv*Math.sin(t),z+rz*Math.sin(t)])}
  shape(pts,c,edge,.85)
 }
 function vent(u,w,z){
  box(u-3.5,u+3.5,w,z,z+2.3,silver,'#738a92',pearl);
  for(let i=-2.5;i<=2.5;i+=1)line([u+i,-w+1,z+2.4],[u+i,w-1,z+2.4],'#5d7784',.88)
 }
 function bogie(u){
  box(u-6,u+6,13,3,8,rubber,frame,frame);
  if(!hasSide)return;
  const v=side*14;
  for(const x of [u-4,u+4]){
   disk(x,v,5,5/pitch,0,5,'#131d28',rim);
   disk(x,v,5,3.6/pitch,0,3.6,'#697f8e','#b9c5c6');
   const t=state===0?0:state===1?.78:1.94;
   line([x-3*Math.cos(t)/pitch,v,5-3*Math.sin(t)],[x+3*Math.cos(t)/pitch,v,5+3*Math.sin(t)],pearl,1.3);
   disk(x,v,5,1.5/pitch,0,1.5,rim)
  }
  wall(u-5,u+5,v,6,8,frame,rim);
  for(let j=-1;j<=1;j++)line([u-1.5,v,3.5+j*1.2],[u+1.5,v,3.5+j*1.2],silver,.8)
 }
 roof(-30,30,-19,20,0,'#14283f59');
 box(-32,32,4,4,7,rim,rim,'#738a92');
 box(-12,12,13,3,9,frame,rim,silver);
 if(hasSide)for(let i=-11;i<12;i+=3)line([i,13*side,4],[i,13*side,8],'#5d7582',1.2);
 bogie(-20);bogie(20);
 box(-30,30,17,8,12,freight?(alt?ocean:'#ad4828'):frame,frame,silver);
 if(hasSide){
  line([-29,17*side,11],[29,17*side,11],freight?gold:'#8299a6',1.3);
  for(let u=-27;u<=27;u+=9)wall(u,u+1.6,17*side,8,10,pearl)
 }
 if(freight){
  // A ribbed well wagon. The deck, locks and frame stay fixed across loads.
  for(let i=-28;i<29;i+=2)line([i,-16,12],[i,16,12],'#607581',.85);
  for(const s of [-1,1]){
   box(-30,30,1.3,12,14,red,red,alt?gold:'#ff965a',s*15.8);
   if(alt&&model===7)for(const x of [-25,-13,13,25])box(x-1,x+1,1.3,14,24,ocean,teal,gold,s*15.8);
   for(const u of [-28,0,28])roof(u-1,u+1,s*15-1,s*15+1,14.2,gold,rim)
  }
  function container(l,r,h,c,door,top){
   box(l,r,14,13,h,c,door,top);
   for(let j=l+2;j<r-1;j+=2){
    if(hasSide){
     line([j,14*side,15],[j,14*side,h-2],'#10283f66',1.7);
     line([j+.54,14*side,15],[j+.54,14*side,h-2],'#ffffff50',.68)
    }
    line([j,-12,h],[j,12,h],'#1425354d',1.12);
    line([j+.5,-12,h],[j+.5,12,h],'#fffefe57',.8)
   }
   if(hasSide){
    wall(l+1.5,l+7,14*side,h-8,h-3,pearl);
    wall(l+2,l+5,14*side,h-7,h-4,door);
    wall(r-3,r-1,14*side,15,17,gold)
   }
   if(hasEnd){
    const x=end>0?r:l;
    for(const v of [-10,-4,4,10])line([x,v,15],[x,v,h-1],silver,1.3);
    line([x,0,14],[x,0,h],rim,1.3);
    cross(x,6,10,h-8,h-4,pearl)
   }
  }
  if(model===6){
   const cargo=alt?[[-28,28,41,'#963b47','#62263b','#ef945b']]:[[-28,-1,37,'#0d7580','#105365','#4db2ad'],[1,28,40,'#bd4728','#95321f','#fb8951']];
   if(end<0)cargo.reverse();
   cargo.forEach(c=>container(...c));
   if(alt){
    for(let x=-10;x<=10;x+=5){
     roof(x,x+2,-13,13,41.3,gold);
     if(hasSide)shape([[x,side*14,41],[x+2,side*14,41],[x-5,side*14,14],[x-7,side*14,14]],gold)
    }
   }
  }
  if(hasEnd)for(const v of [-12,12])cross(end*30,v-1.8,v+1.8,9,11,end>0?gold:red);
  return
 }
 // Sloping nose, wraparound glazing, articulated gangway and roof chamfers.
 const v=side*17,nose=engine?23:29;
 const sidePaint=gradient([0,0,11],[0,0,39],'#7694a2','#c7d6dc',pearl,'#c6e0ed');
 if(hasSide){
  shape([[-29,v,12],[30,v,12],[30,v,19],[nose,v,37],[-29,v,37]],sidePaint,rim);
  wall(-29,30,v,12,15,ocean);
  wall(-29,30,v,15,17,teal);
  const panes=gradient([0,v,21],[0,v,34],'#132940','#2a4c67','#8fcbd7');
  wall(-29,nose,v,21,34,rim);
  function window(l,r){
   wall(l,r,v,22,32,panes,rim);
   line([l+.35,v,31],[r-.35,v,31],'#aadce5',.9);
   line([r-.5,v,30],[l+.6,v,25],'#b2e2f75e',1.2)
  }
  function door(u){
   wall(u-2.5,u+2.5,v,14,36,teal,rim);
   wall(u-1.7,u+1.7,v,23,32,panes,rim);
   line([u-2,v,15],[u+2,v,15],gold,1.6);
   line([u+1.5,v,18],[u+1.5,v,21],pearl,1.3)
  }
  if(coach){
   for(let i=-19;i<19;i+=5.5)window(i,i+4.7);
   door(-24);door(24);
   line([-20,v,35],[20,v,35],gold,1.5);
   if(alt)for(let u=-18;u<=18;u+=6)shape([[u-3,v,17],[u,v,20],[u+3,v,17]],ocean)
  }else{
   wall(-29,15,v,17,35,ocean);
   for(let i=-25;i<8;i+=1.7)line([i,v,25],[i,v,32],frame,1.2);
   shape([[-29,v,17],[0,v,17],[11,v,24],[-29,v,21]],teal);
   line([-29,v,17],[9,v,22],gold,1.4);
   if(alt)for(let u=-19;u<=-10;u+=4)shape([[u,v,18],[u+2,v,18],[u+7,v,34],[u+5,v,34]],gold);
   door(12);window(16,22);
   shape([[22,v,22],[28,v,22],[23,v,34],[22,v,34]],rim);
   shape([[15,v,16],[30,v,16],[30,v,20],[22,v,20]],gold)
  }
 }
 if(hasEnd){
  if(engine&&end>0){
   cross(30,-17,17,12,19,gold,rim);
   shape([[30,-17,19],[30,17,19],[23,17,37],[23,-17,37]],ocean,rim);
   shape([[29,-16,21],[29,16,21],[24,14,35],[24,-14,35]],gradient([29,0,21],[24,0,35],rim,'#315975','#72c5d5'),rim);
   line([29,0,21],[24,0,35],frame,1.8);
   line([24,-13,34],[24,13,34],pearl,1.3);
   for(const s of [-1,1]){
    line([29,s*11,22],[27,s*3,26],rubber,1.35);
    line([30,s*14,17],[30,s*7,17],rim,5);
    line([30,s*13,17],[30,s*8,17],state?'#fffed5':'#d5ddd7',2.8)
   }
   cross(30,-5,5,13,18,ocean);
   cross(30,-3,3,15,16,pearl)
  }else{
   const x=29*end;
   cross(x,-17,17,12,37,'#64818d',rim);
   cross(x,-10,10,12,35,rubber,rim);
   cross(x,-7,7,14,33,frame,silver);
   cross(x,-5,5,22,31,'#22344a',rim);
   for(const s of [-1,1])cross(x,s*13-1.5,s*13+1.5,17,19.5,end>0?gold:'#ff4931',rim)
  }
 }
 for(const s of [-1,1])if(side===s&&hasSide)
  shape([[-29,v,37],[nose,v,37],[nose-1,13*s,40],[-28,13*s,40]],silver,rim);
 roof(-28,nose-1,-13,13,40,gradient([0,-13,40],[0,13,40],silver,pearl,'#b5cbd4'),frame);
 if(hasEnd){
  const x=end>0?nose:-29;
  shape([[x,-17,37],[x,17,37],[x-end,13,40],[x-end,-13,40]],silver,rim)
 }
 line([-27,10,40],[nose-2,10,40],pearl,1.2);
 if(coach){
  vent(-18,9,40);vent(18,9,40);
  if(alt)for(const s of [-1,1])line([-27,11*s,40],[27,11*s,40],ocean,2.3);
  for(let i=-11;i<12;i+=4)line([i,-9,40],[i,9,40],'#829fac',.8);
  roof(5,9,-6,6,40.5,silver,frame)
 }else{
  vent(16,8,40);vent(-22,9,40);
  if(alt){
   for(const v of [-5,5]){
    line([-24,v,43],[-17,v,51],rim,1.8);
    line([-17,v,51],[-23,v,60],teal,1.8)
   }
   line([-23,-13,60],[-23,13,60],rim,2);
   line([-23,-10,61],[-23,10,61],gold,1.3)
  }
  box(-16,10,10,40,42,frame,frame,'#8295a1');
  for(const u of [-9,3]){
   disk(u,0,42.4,8/pitch,8,0,frame,rim);
   for(let i=0;i<5;i++){
    const t=2*i*Math.PI/5+state*.58;
    line([u,0,43],[u+6.6*Math.sin(t)/pitch,6.6*Math.cos(t),43],silver,2.1)
   }
   disk(u,0,43.1,2/pitch,2,0,pearl)
  }
 }
}
root.CityRail={draw,sunset:typeof location!=='undefined'&&new URLSearchParams(location.search).get('fleet')==='sunset'};
if(typeof module!=='undefined'&&module.exports)module.exports=root.CityRail
})(globalThis);
