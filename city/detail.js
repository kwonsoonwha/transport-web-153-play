// SPDX-License-Identifier: GPL-2.0-only
// City infrastructure, four source pixels per normal pixel. Sprite numbers follow
// OpenTTD 15.3 table/sprites.h. DOS colours from src/table/palettes.h.
// All paths below are in projected tile space or in normalized icon space.
(function(root){
'use strict';
const palette=[0,1052688,2105376,3158064,4276289,5394514,6448482,7566707,8619395,9737620,11053224,12105912,13158600,14211288,15263976,16579836,3423304,4475996,5791856,7107716,8686744,10264748,11581636,13422812,3156996,4209676,5262356,6315036,7895104,9737316,11579524,13421736,4729860,5782548,6836268,8153160,9995356,12099704,13941908,16047280,4194308,5768208,7344160,8921140,10500172,12342380,13396092,14451856,15506596,16563392,16569344,16574524,16578688,4990976,6306824,7624732,8942648,10258512,11574380,12891272,4462592,6302724,8406024,10248208,12089368,13933600,15251472,16569344,16578688,16579776,2098176,4199432,5512208,7089180,8402984,9717816,11033676,12086360,12877932,13931648,537600,1064960,2117636,3170308,4222988,5538836,6853660,8431660,1848344,2901024,3954736,5269564,6847564,8426588,10006636,11848828,1061912,2115628,3694664,5010520,6326380,7906440,10010792,12115144,2103296,3677184,4728836,5780492,6832152,8148012,9202752,10518616,4990992,6304792,7619624,8934456,10772544,12087376,13402208,13931632,14723200,15514772,5250052,6563860,7878696,9194560,10511456,12093576,2369604,3159124,4210788,5263476,6579336,8684708,11316416,13948128,2626672,4205712,5783724,6835396,7887072,9201916,10520828,12364028,6252,9348,13472,18616,24788,1603804,3707112,5810416,8439036,12378364,1065056,1593452,2646136,3436676,5278880,7646400,10276060,13431036,11285556,13906996,16528436,16540760,16552060,16562336,16570568,16577772,4723824,6040716,7357608,9200836,11045088,13415676,13415676,15257852,3932160,6029312,8388608,10485760,12845056,14680064,16515072,16535552,16542720,16549888,16557056,16564224,16571392,16579584,13404168,14979076,16555008,16560176,16565348,16570520,530520,795752,1324156,1852556,2645156,3700924,4757720,6597856,6069300,7123008,8177740,9494620,14742780,13431036,11853036,8699096,5806252,13893844,13893844,13893844,13893844,13893844,13893844,13893844,13893844,13893844,13893844,13893844,13893844,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,16579836];
const {abs,min,max,round,floor,sin,cos,PI,hypot,imul}=Math;
const clamp=x=>min(255,max(0,x));
let surface,g,W,H;
function context(w,h){
 if(!surface)surface=document.createElement('canvas');
 if(surface.width!==w)surface.width=w;if(surface.height!==h)surface.height=h;
 g=surface.getContext('2d',{willReadFrequently:true});
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.lineJoin='round';g.lineCap='round';W=w;H=h
}
const navy='#203848',cream='#f7f3dd',gold='#f9b94c',steel='#849aa4',turq='#42bac4',red='#d94839',fog='#c2d6d6',grass='#76a453';
function line(a,b,c,l=1){g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=c;g.lineWidth=l;g.stroke()}
function poly(points,c,b,l=1){
 g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);g.closePath();if(c){g.fillStyle=c;g.fill()}if(b){g.strokeStyle=b;g.lineWidth=l;g.stroke()}
}
function box(x,y,w,h,c,b,l=1){g.fillStyle=c;g.fillRect(x,y,w,h);if(b){g.strokeStyle=b;g.lineWidth=l;g.strokeRect(x,y,w,h)}}
function disc(x,y,r,c,b,l=1){g.beginPath();g.arc(x,y,r,0,PI*2);if(c){g.fillStyle=c;g.fill()}if(b){g.strokeStyle=b;g.lineWidth=l;g.stroke()}}
function grad(a,b,c,d){let z=g.createLinearGradient(...a,...b);z.addColorStop(0,c);z.addColorStop(1,d);return z}
function hash(n){n=imul(n^(n>>>16),0x7feb352d);n=imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0}
function tile(s,c){
 // Local x increases towards the SE and y towards the SW. The four planar
 // grades project to parallelograms with the same endpoints as level tiles.
 const nx=s===2?2:s===4?6:4,ny=s===1?6:s===3?2:4;
 g.setTransform(8,nx,-8,ny,128,-2);
 g.beginPath();g.rect(-.16,-.16,16.32,16.32);g.clip();
 box(-.2,-.2,16.4,16.4,c)
}
function road(id){
 let j=(id-1313)%19,urban=id<1332,snow=id>=1351;
 const bits=[5,10,15,13,11,7,14,3,9,12,6,10,5,10,5,8,4,2,1][j];
 let slope=j>=11&&j<=14?j-10:0;
 let count=(bits&1)+((bits>>1)&1)+((bits>>2)&1)+((bits>>3)&1);
 tile(slope,urban?'#bdbeb3':snow?'#dee3e0':grass);
 if(urban){
  for(let i=0;i<=16;i++){box(i,0,.06,16,'#939d99');box(0,i,16,.06,'#949d9b')}
 }else if(!snow)for(let i=0;i<100;i++)box(hash(i)%160/10,hash(i+100)%160/10,.22,.1,'#658b49');
 let arm=(bit,f)=>{
  g.save();g.translate(8,8);g.rotate([0,0,-PI/2,0,PI,0,0,0,PI/2][bit]);f();g.restore()
 };
 // Rotate westbound strip (-x) to NW, SW, SE or NE in projected coordinates.
 let each=f=>{for(let bit of [1,2,4,8])if(bits&bit)arm(bit,()=>f(bit))};
 let straight=bits===5||bits===10;
 for(let [w,color] of [[5.38,'#58646a'],[5.18,urban?'#e1dfce':'#b0b3a5'],[4.82,'#354853'],[4.58,'#53646c']]){
  each(()=>box(-8.02,-w,8.05,w*2,color));
  if(!straight)disc(8,8,w,color)
 }
 each(bit=>{
  for(let side of [-1,1]){
   let adj=side===1?({1:2,2:4,4:8,8:1})[bit]:({1:8,8:4,4:2,2:1})[bit];
   let end=(bits&adj)?-5.05:0;
   box(-8,4.18*side-.085,8+end,.17,'#eeeedd');
   if(urban)for(let j=-7.75;j<end;j+=1.25)box(j,5.02*side-.12,.07,.26,'#6c7570')
  }
  if(straight||count===1){
   for(let i=-8;i<0;i+=4)box(i+.6,-.108,2.25,.216,'#f5d28a')
  }else if(count===2){box(-7.6,-.11,2.05,.22,'#f5d28a')}
  else{
   box(-7.7,.2,.19,3.85,cream);
   if(urban)for(let i=-3.7;i<4;i+=.92)box(-6.95,i,1.42,.48,'#e5e4d7');
   else box(-8,-.1,2,.2,'#f5d28a')
  }
 });
 if(count===2&&!straight){
  let x=bits&1?0:16,y=bits&8?0:16;
  g.beginPath();g.arc(x,y,8,0,2*PI);g.strokeStyle='#f8d08a';g.setLineDash([1.65,1.4]);g.lineWidth=.21;g.stroke();g.setLineDash([])
 }
 if(count===1)disc(8,8,1.25,null,'#ebc878',.2)
}
function trackLine(k,t){
 // 0/1 diagonals, 2..5 the four orthogonal half-tile bends.
 let [[x,y],[a,b]]=[[[0,8],[16,8]],[[8,0],[8,16]],[[0,8],[8,0]],[[8,16],[16,8]],[[8,0],[16,8]],[[0,8],[8,16]]][k];
 let len=hypot(a-x,b-y);g.save();g.translate(x,y);g.rotate(Math.atan2(b-y,a-x));
 let rect=(off,w,c)=>box(-.04,off-w/2,len+.08,w,c);
 if(t===0){
  rect(0,5.5,'#737975');rect(0,5.1,'#94948a');
  for(let i=0;i<150;i++)box(len*(hash(i)%100)/100,(hash(i+34)%50)/10-2.5,.15,.13,i&1?'#75756f':'#b1afa4');
  let n=k<2?13:9;
  for(let j=0;j<n;j++){
   let u=(j+.5)*len/n;box(u-.28,-2.26,.56,4.52,'#3f4143');box(u-.24,-2.13,.39,4.26,'#88664e');
   for(let z of [-1,1])box(u-.16,z*1.69-.16,.3,.32,'#bab6a7')
  }
  for(let s of [-1,1]){rect(s*1.27,.57,'#34424a');rect(s*1.27,.25,'#c6cfd0');rect(s*1.27-.08,.08,cream)}
 }else{
  rect(0,5.2,navy);rect(0,4.7,t===1?'#c5c9c5':'#728e9f');
  for(let s of [-1,1]){rect(s*1.8,.32,t===1?steel:turq);rect(s*2.2,.14,cream)}
  rect(0,t===1?1.5:.65,navy);rect(0,.32,cream);
  for(let j=0;j<len;j+=2)box(j,-2.2,.08,4.4,'#31434e88')
 }
 g.restore()
}
function railway(id){
 const n=(id-1005)%82,t=floor((id-1005)/82);
 let k=(n-6)%26,snow=n>=32;
 let sl=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,2,3,4][k]||0;
 // Non-planar rail foundations use the original slope contours.
 if(k>=7&&k<24&&!sl)return false;
 tile(sl,snow?'#e3e5e1':grass);
 const tracks=k===6?[0,1]:k===24?[2,3]:k===25?[4,5]:sl?[sl%2?1:0]:[k];
 for(let m of tracks)trackLine(m,t);
 return true
}

function levelCrossing(id){
 const axis=(id-1370)&1,closed=((id-1370)&2)!==0,base=[1332,1313,1351][floor((id-1370)%12/4)];
 road(base+axis);trackLine(axis?0:1,floor((id-1370)/12));
 if(axis){g.translate(16,0);g.rotate(PI/2)}
 for(let i=0;i<2;i++){
  g.save();if(i){g.translate(16,16);g.rotate(PI)}
  box(3.8,2,.9,1.25,navy);disc(4.25,2.7,.41,closed?red:gold);
  if(closed)for(let j=0;j<6;j++)box(4.1,3+j*.9,.4,.9,j%2?cream:red);
  else for(let j=0;j<4;j++)box(4.1-j*.53,2.6,.53,.42,j%2?cream:red);
  g.restore()
 }
}
function surfaceTile(id){
 const fields=id>=4126&&id<4297,cold=id>=4493&&id<=4568;
 let num=id-(fields?4126:cold?4493:id>=4023?4023:3924);
 let shape=num%19,t=floor(num/19);
 if(id>=4019&&id<4023)shape=0;
 const hill=shape>14;
 const slope=hill?[8,2,1,4][shape-15]:shape;
 let h=a=>(slope&a)?hill?64:32:hill&&(((a<<2|a>>2)&15)!==slope)?32:0;
 let N=h(8),E=h(4),S=h(2),A=h(1);
 let peak=max(N,E,S,A),offset=peak-2;
 let point=(x,y)=>{
  let z;
  if(N+S>A+E)z=x+y<16?N+(E-N)*x/16+(A-N)*y/16:S+(A-S)*(16-x)/16+(E-S)*(16-y)/16;
  else z=x>y?N+(E-N)*x/16+(S-E)*y/16:N+(A-N)*y/16+(S-A)*x/16;
  return [128+8*(x-y),offset+4*(x+y)-z]
 };
 offset-=min(...[[0,0],[16,0],[16,16],[0,16]].map(([x,y])=>point(x,y)[1]))+2;
 let farm=['#835e43','#966c47','#8a8347','#87a34f','#91a740','#abc654','#c5ae48','#d7ac4d','#ac8d47'][t];
 let rocks=id>=4023&&id<=4060,rough=id>=4000&&id<4023;
 let c=fields?farm:cold?['#90a787','#afbfa9','#c1d2d1','#e1ebed'][t]:rocks?'#888d7b':rough?'#73944d':['#a48561','#a2965e','#87a155',grass][t];
 let corners=[point(0,0),point(16,0),point(16,16),point(0,16)];
 poly(corners,c,c,3);g.save();g.clip();
 if(slope){
  let dx=E-A,dy=S-N;box(0,0,W,H,grad([128-dx,62-dy],[128+dx,62+dy],'#1b314533','#fff1ce33'))
 }
 if(fields){
  for(let i=.4;i<16;i+=.95){
   line(point(i,0),point(i,16),'#473d3270',3.2);line(point(i+.24,0),point(i+.24,16),'#f8dda061',1.35);
   if(t>1&&t<8)for(let j=.6;j<16;j+=.78){let [x,y]=point(i,j);line([x,y],[x-1.5,y-2-t*.4],t>5?'#ffe295':'#a5c753',1.6)}
  }
  if(t===8)for(let j of [3,9,13])for(let i of [5,11]){
   let [x,y]=point(i,j);box(x-7,y-8,14,9,'#c79039','#8b632a');box(x-7,y-9,14,3,'#eed277');box(x-1,y-9,2,9,'#836343')
  }
 }else{
  for(let i=0;i<475;i++){
   let x=hash(id+i*7)%1600/100,y=hash(id+i*11+1)%1600/100;
   let [a,b]=point(x,y);
   if((rough||rocks)&&i%6===0){
    let r=(rocks?4:1.6)+hash(i)%6;
    poly([[a-r,b],[a-.5*r,b-r*.68],[a+r*.58,b-r*.56],[a+r,b],[a,b+r*.42]],rocks?'#697376':'#506940','#36493770');
    poly([[a-r,b],[a-.5*r,b-r*.68],[a+r*.58,b-r*.56],[a,b-r*.13]],rocks?'#b9b9a6':'#a2b669')
   }else line([a,b],[a+1+(i%2),b-(i%3)],i%2?'#243d3d36':'#fff2c341',1.23)
  }
 }
 g.restore()
}
function runway(id){
 const small=id>=2669;
 let strip=small?id>=2673:id>=2645;
 tile(0,strip?'#46515c':'#9ba9a9');
 for(let i=0;i<17;i+=2){box(i,0,.045,16,'#17293645');box(0,i,16,.045,'#182b392a')}
 if(strip){
  if(!small){g.translate(16,0);g.rotate(PI/2)}
  for(let y of [1,14.7]){box(0,y,16,.22,cream);for(let j=1;j<16;j+=3)disc(j,y-.35,.17,gold)}
  for(let i=1;i<16;i+=6)box(i,7.78,3.6,.44,cream);
  if(id===2649||id===2673||id===2675)for(let i=0;i<10;i++)box(5,2.2+1.2*i,6,.54,cream)
 }else if(id!==2634){
  let x=[2640,2642].includes(id)?13:id===2636?3:8,y=id===2643?3:id===2637?13:8;
  if(![2637,2643,2644].includes(id))box(x-.12,0,.24,16,gold);
  if(![2636,2640,2642].includes(id))box(0,y-.12,16,.24,gold);
  if(id===2635)disc(8,8,5.7,null,cream,.22)
 }
}
function apron(id){
 if(id>=2708)id-=16;
 tile(0,'#606f75');g.translate(8,8);g.rotate([PI/2,PI,-PI/2,0][id-2692]);
 for(let k of [-1,1]){
  box(-7,6*k-.15,13,.3,cream);
  for(let i=0;i<7;i++)box(-7+i*2,6*k-.32,.98,.64,i%2?navy:gold);
  box(-3,3*k-.1,8,.2,gold)
 }
 for(let j=0;j<3;j++)box(-8+j*2,-.1,1.25,.2,cream);
 box(6,-6,.21,12,cream)
}
function tower(id){
 let radar=id===2601,beacon=id===2602,air=id===2651;
 let cx=W/2,foot=H*.87;
 if(radar){
  for(let s of [-1,1]){line([cx+65*s,foot],[cx,15],navy,8);line([cx+65*s,foot],[cx,15],cream,3)}
  for(let i=0;i<11;i++){
   let y=17+(foot-18)*i/11,t=i%2?1:-1;
   line([cx+5.7*i*t,y],[cx-5.7*(i+1)*t,y+(foot-18)/11],i%2?red:cream,5);
   line([cx-5.7*i,y],[cx+5.7*i,y],navy,2)
  }
  for(let y of [55,95,140]){line([cx-36,y],[cx+36,y],navy,5);for(let x of [-31,31])box(cx+x-4,y-17,8,31,cream,navy,2)}
  disc(cx,11,5,red,cream,2)
 }else if(beacon){
  let a=H*.21;
  for(let i=0;i<6;i++){
   let y=a+i*(foot-a)/6,z=a+(i+1)*(foot-a)/6,r=19+2*i;
   poly([[cx-r,y],[cx+r,y],[cx+r+2,z],[cx-r-2,z]],grad([cx-r,y],[cx+r,y],i%2?cream:'#f1794b',i%2?steel:'#ad2926'),navy)
  }
  box(cx-36,a,72,7,navy);box(cx-19,a-27,38,27,gold,navy,3);
  for(let i=-13;i<=13;i+=13)box(cx+i,a-27,3,26,cream);
  poly([[cx-31,a-27],[cx,a-48],[cx+31,a-27]],red,navy,2)
 }else if(air){
  box(cx-21,82,42,foot-82,grad([cx-21,0],[cx+21,0],cream,steel),navy,2);
  for(let j=0;j<8;j++)box(cx-10,108+j*18,20,9,navy);
  poly([[cx-67,50],[cx+67,50],[cx+48,95],[cx-48,95]],grad([0,50],[0,95],turq,navy),navy,3);
  for(let i=-3;i<=3;i++)line([cx+18*i,50],[cx+13*i,95],cream,2);
  box(cx-74,42,148,9,cream,navy,3);line([cx,42],[cx,4],navy,3);disc(cx,5,4,red);
  box(cx-37,29,74,12,steel,navy)
 }
}

// Toolbar and construction art. Keys are OpenTTD 15.3 sprite identifiers.
// Only menu sprites are listed. World signals, available actions and cursors
// continue to use the engine's existing state selectors.
const iconNames=Object.freeze({
 679:'보조금',680:'메시지',684:'회사 순위',693:'부표',694:'땅 높이기',695:'땅 낮추기',
 703:'철거',708:'작은 지도',709:'이전 곡',710:'다음 곡',711:'정지',712:'재생',713:'음악',714:'제거',
 723:'도움말',724:'저장',725:'저장 선택',726:'일시 정지',727:'철도 건설',728:'도로 건설',729:'수로 건설',
 730:'항공 시설 건설',731:'열차',732:'도로 차량',733:'선박',734:'항공기',735:'확대',736:'축소',
 737:'회사 재정',738:'등고선',739:'차량 위치',740:'경로',741:'산업 시설',742:'나무 심기',
 743:'회사 정보',744:'공항',745:'그래프',746:'부두',748:'조선소',749:'버스 정류장',750:'화물차 정류장',751:'설정',
 1251:'남북 철로',1252:'북동 철로',1253:'동서 철로',1254:'북서 철로',
 1255:'남북 모노레일',1256:'북동 모노레일',1257:'동서 모노레일',1258:'북서 모노레일',
 1259:'남북 자기부상선',1260:'북동 자기부상선',1261:'북서 자기부상선',1262:'동서 자기부상선',
 1291:'철도 신호기',1294:'열차 차고',1295:'차량 차고',1298:'철도역',1299:'역 목록',
 1309:'북서 도로',1310:'북동 도로',2429:'도로 터널',2430:'철도 터널',2431:'모노레일 터널',2432:'자기부상선 터널',
 2594:'다리',4077:'도시 목록',4082:'표지판',4083:'지형 편집',4084:'바위',4085:'사막',4086:'송신탑',4791:'토지 구입',
 4949:'자동 철도',4951:'철도 전환',4953:'자동 전기 철도',4955:'전기 철도 전환',4957:'전기 열차 차고',
 4959:'자동 모노레일',4961:'모노레일 전환',4963:'모노레일 차고',4965:'자동 자기부상선',4967:'자기부상선 전환',
 4969:'자기부상차 차고',4972:'경유지',4978:'자동 도로',4980:'자동 노면전차',4984:'운하',4986:'빨리 감기',4987:'땅 고르기',
 5030:'일방통행',5031:'신호기 전환',5032:'강',5040:'도구 모음 전환',5041:'수로교',5046:'역방향 재생',
 5065:'이야기책',5066:'위치 보기',5067:'목표',5068:'목표 달성',5069:'목표 오류',5070:'화물 흐름',
 5075:'노면전차 건설',5076:'도로 전환',5078:'노면전차 전환',5392:'갑문',
 5668:'남북 전기 철도',5669:'북동 전기 철도',5670:'동서 전기 철도',5671:'북서 전기 철도',5676:'전기 철도 터널',
 5986:'북서 노면전차',5987:'북동 노면전차'
});
function icon(id){
 if(!Object.prototype.hasOwnProperty.call(iconNames,id)||W<=0||H<=0)return false;
 const ink='#152c40',pale='#fff7df',mid='#527894',lt='#bbd2d8',blue='#327ccc',ice='#89dbf6',teal='#18a898',mint='#9bde8e',leaf='#409662',red='#e6543f',pink='#f7946d',gold='#ffb930',sun='#ffe792',umber='#986443',plum='#905d9f';
 g.save();
 g.scale(W/100,H/100);g.lineJoin='round';g.lineCap='round';
 function fill(c,b=ink,w=6){if(c){g.fillStyle=c;g.fill()}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke()}}
 function chain(a,c,b,w,close){g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);if(close)g.closePath();fill(c,b,w)}
 function L(a,b=ink,w=6){chain(a,null,b,w,false)}
 function P(a,c,b=ink,w=6){chain(a,c,b,w,true)}
 function R(x,y,w,h,c,b=ink,r=3,l=6){
  let z=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+z,y);g.lineTo(x+w-z,y);
  g.quadraticCurveTo(x+w,y,x+w,y+z);g.lineTo(x+w,y+h-z);g.quadraticCurveTo(x+w,y+h,x+w-z,y+h);
  g.lineTo(x+z,y+h);g.quadraticCurveTo(x,y+h,x,y+h-z);g.lineTo(x,y+z);g.quadraticCurveTo(x,y,x+z,y);
  g.closePath();fill(c,b,l)
 }
 function D(x,y,r,c,b=ink,w=6){g.beginPath();g.arc(x,y,r,0,2*Math.PI);fill(c,b,w)}
 function oval(x,y,rx,ry,c,b=ink,w=5){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);fill(c,b,w)}
 function fade(a,b,top=12,bottom=86){let grad=g.createLinearGradient(0,top,0,bottom);grad.addColorStop(0,a);grad.addColorStop(1,b);return grad}
 function set(x,y,s,fn){g.save();g.translate(x,y);g.scale(s,s);fn();g.restore()}
 function mirror(){g.translate(100,0);g.scale(-1,1)}
 function arrow(x,y,u,v,c=gold){
  let len=Math.hypot(u-x,v-y),ang=Math.atan2(v-y,u-x);g.save();g.translate(x,y);g.rotate(ang);
  P([0,-8,len-23,-8,len-23,-21,len,0,len-23,21,len-23,8,0,8],c);g.restore()
 }
 function bolt(){P([53,4,27,49,45,49,38,88,78,34,58,34,73,4],gold,ink,5)}
 function wheel(x,y,r=10){D(x,y,r,ink,null);D(x,y,r*.47,lt,null)}
 function pane(x,y,w=14,h=23){R(x,y,w,h,fade(ice,mid,y,y+h),ink,2,4);L([x+3,y+4,x+w-4,y+4],pale,2.5)}
 function coin(x,y,r){
  D(x,y,r,fade(sun,gold,y-r,y+r));D(x,y,r*.62,null,umber,3.4);
  L([x-r*.15,y-r*.32,x-r*.15,y+r*.32],pale,4)
 }
 function wave(y){L([6,y,17,y-5,34,y+2,50,y-4,66,y+2,83,y-5,94,y],ink,12);L([6,y,17,y-5,34,y+2,50,y-4,66,y+2,83,y-5,94,y],ice,5)}
 function pine(x,y,s){set(x,y,s,()=>{
  R(-5,-28,10,28,umber,ink,1,4);
  P([-30,-17,-16,-42,-24,-42,-10,-66,-15,-66,0,-95,17,-66,12,-66,26,-42,18,-42,31,-17],fade(mint,leaf,-95,-20));
  P([0,-87,0,-21,-22,-21,-8,-45,-15,-45,-3,-68,-7,-68],mint,null)
 })}
 function location(){g.beginPath();g.moveTo(50,94);g.bezierCurveTo(40,80,16,59,16,39);g.arc(50,39,34,Math.PI,Math.PI*2);g.bezierCurveTo(84,59,60,80,50,94);g.closePath();fill(red);D(50,38,14,pale,ink,5)}
 function book(){
  P([6,17,25,14,50,22,75,14,94,17,94,87,73,84,50,92,27,84,6,87],blue);
  P([12,9,28,8,50,16,72,8,88,9,88,76,72,76,50,83,28,76,12,76],pale,ink,5);
  L([50,17,50,81],ink,5);for(let y of [29,43,57])L([20,y,39,y+4],mid,4);
  P([62,14,74,10,74,53,68,45,62,53],red,null)
 }
 function plane(){
  P([8,34,15,30,31,37,46,25,32,8,42,5,65,15,77,8,90,7,94,14,89,24,79,35,87,64,81,72,64,50,47,67,53,85,46,92,34,77,23,84,17,76,24,64],fade(pale,lt),ink,5.7);
  L([79,16,86,21],blue,6);L([42,56,67,30],mid,4.5);P([12,34,31,40,25,47],red,null)
 }
 function train(){
  R(19,12,62,70,fade(pale,lt),ink,13);R(20,56,60,20,red,ink,4,4);
  R(25,23,50,27,ink,null,5);pane(27,24,22,23);pane(51,24,22,23);
  D(32,65,5,sun,null);D(68,65,5,sun,null);
  L([34,82,23,93],ink,7);L([66,82,77,93],ink,7);L([16,94,84,94],ink,5);
  R(39,7,22,10,gold,ink,3,4)
 }
 function truck(){
  R(6,20,53,48,fade(sun,gold),ink,4);P([59,31,78,31,94,50,94,72,59,72],red);
  P([66,38,75,38,85,51,66,51],ice,ink,3);L([7,69,92,69],ink,8);L([13,28,47,28],pale,4);
  wheel(24,75,12);wheel(74,75,12)
 }
 function boat(){
  L([48,6,48,33],ink,5);P([49,8,74,15,49,24],red,ink,4);
  R(25,31,50,29,pale);R(33,37,34,10,mid,null);L([50,37,50,46],pale,4);
  P([6,60,51,48,94,60,75,82,24,82],blue);P([51,52,88,62,73,79,51,79],mid,null);
  L([15,64,51,54,88,64],pale,4);wave(87)
 }
 function station(){
  let wide=W/H>1.5;
  if(wide){g.scale(.5,1);R(9,29,180,47,pale,ink,4,5);for(let x of [19,45,138,164])pane(x,37,17,27);g.translate(50,0)}
  R(9,29,82,54,fade(pale,lt),ink,3,5);P([6,29,18,11,82,11,94,29],red);
  pane(16,42,12,20);pane(72,42,12,20);R(36,51,28,31,mid,ink,2,4);L([50,53,50,80],ink,4);D(50,32,16,pale,ink,5);L([50,22,50,32,58,36],ink,4);
  L([6,87,94,87],ink,8);L([7,85,93,85],gold,3)
 }
 function depot(c){
  P([10,38,49,11,91,38,91,88,10,88],fade(pale,lt));
  R(24,42,52,46,ink,ink,3,5);
  for(let y of [47,55,63])L([28,y,72,y],mid,4);
  L([6,38,49,7,94,38],ink,14);L([6,38,49,7,94,38],c,6);
  D(49,29,5,c,ink,3);L([32,78,21,93],ink,6);L([68,78,79,93],ink,6)
 }
 function track(type,d){
  let vert=d===0,hor=d===2,road=type===4||type===5;
  let x1=vert?50:7,y1=vert?6:hor?50:d===1?84:16,x2=vert?50:93,y2=100-y1;
  let scale=Math.max(W,H)/Math.min(W,H);
  g.save();g.scale(100/W,100/H);
  x1*=W/100;x2*=W/100;y1*=H/100;y2*=H/100;
  let len=Math.hypot(x2-x1,y2-y1),unit=Math.min(W,H)/100;
  g.translate(x1,y1);g.rotate(Math.atan2(y2-y1,x2-x1));g.scale(len/100,unit);
  let width=hor||vert?33:Math.min(21,11*scale);
  if(road){
   R(0,-width,100,width*2,mid,ink,0,6);
   for(let y of [-1,1])L([1,y*width*.7,99,y*width*.7],pale,3);
   for(let j=4;j<98;j+=20)L([j,0,j+9,0],sun,4)
  }
  if(!road||type===5){
   if(type===2||type===3){
    R(0,-width*.85,100,width*1.7,lt,ink,1,6);
    if(type===2)L([0,0,100,0],mid,width*.77);
    else {for(let y of [-1,1])L([0,y*width*.49,100,y*width*.49],teal,6);L([0,0,100,0],ink,4)}
   }else{
    if(!road)for(let j=6;j<100;j+=17){
     L([j,-width,j,width],ink,12);L([j,-width*.90,j,width*.9],umber,6)
    }
    for(let y of [-width*.56,width*.56]){L([0,y,100,y],ink,12);L([0,y-1,100,y-1],lt,5)}
   }
  }
  g.restore()
 }
 function bridge(aqua){
  for(let x of [25,75])R(x-4,9,8,82,red,ink,2,4);
  for(let x of [8,40,60,92])L([x,61,x<50?25:75,16],ink,3.5);
  R(5,57,90,14,aqua?ice:lt,ink,1,4);L([7,85,20,82,31,88,42,82,54,88,68,82,79,88,92,83],blue,6)
 }
 function tick(){L([19,54,41,77,84,22],ink,21);L([19,54,41,77,84,22],mint,11)}
 function signal(){
  R(41,49,18,40,lt,ink,3,5);R(22,5,56,65,ink,ink,13);D(50,21,11,red,null);D(50,51,11,mint,null);R(27,84,46,10,mid,ink,3,4)
 }
 if((id>=1251&&id<=1262)||(id>=5668&&id<=5671)){
  let electric=id>=5668,kind=electric?1:Math.floor((id-1251)/4),axis=electric?id-5668:(id-1251)%4;
  if(kind===2)kind=3;else if(kind===1&&!electric)kind=2;
  if(kind===3&&axis>=2)axis=5-axis;
  track(kind,axis);if(electric)set(24,21,.58,bolt)
 }else switch(id){
  case 726:
   for(let x of [15,59]){R(x,10,26,80,fade(sun,gold));L([x+6,18,x+6,75],pale,3)}
   break;
  case 4986:
   for(let x of [8,48])P([x,12,x+43,50,x,88],fade(sun,gold));
   break;
  case 751:{
   let pts=[];
   for(let i=0;i<32;i++){
    let a=i*Math.PI/16+Math.PI/32,r=i%4===0||i%4===3?45:34;
    pts.push(50+Math.cos(a)*r,50+Math.sin(a)*r)
   }
   P(pts,fade(pale,mid));D(50,50,21,mid,ink,4);D(50,50,13,ice,ink,4);break
  }
  case 724: case 725:{
   P([10,8,72,8,90,26,90,91,10,91],id===724?blue:teal);
   R(27,9,40,27,lt,ink,1,4);R(50,10,9,20,ink,null,0);
   R(23,49,54,40,pale,ink,3,4);L([33,62,67,62],mid,4);L([33,73,57,73],mid,4);
   if(id===725)set(49,45,.52,tick);break
  }
  case 708: case 739: case 740: case 5070:{
   P([6,18,35,7,65,19,94,7,94,81,65,93,35,81,6,93],mint);
   P([35,11,65,23,65,89,35,77],leaf,null);
   L([35,11,35,79],ink,4);L([65,20,65,89],ink,4);
   if(id===708){L([9,68,30,50,56,55,78,30,91,27],blue,10);set(36,4,.61,location)}
   else if(id===739)set(20,23,.76,truck);
   else if(id===740){L([17,73,36,45,62,57,84,27],ink,12);L([17,73,36,45,62,57,84,27],pale,5);D(17,73,9,red,ink,4);D(84,27,9,gold,ink,4)}
   else arrow(19,72,84,29,gold);break
  }
  case 4077:{
   R(43,10,40,78,fade(ice,blue));R(54,4,18,8,lt,ink,1,4);
   for(let q of [20,36,52,68])for(let x of [51,66])R(x,q,9,8,pale,null,1);
   R(12,54,42,34,pale);P([6,54,33,30,61,54],red);R(25,66,14,21,mid,ink,2,4);L([5,89,95,89],ink,6);break
  }
  case 679:{
   R(8,21,73,47,leaf);R(13,15,73,46,mint);D(50,38,13,leaf,ink,4);D(25,38,4,leaf,null);D(74,38,4,leaf,null);
   coin(71,68,24);L([11,79,30,79,35,73],sun,6);break
  }
  case 1299: case 1298:station();break;
  case 737:{
   for(let y of [78,64,50,36,22]){
    R(8,y,47,12,gold,ink,3,4);L([14,y+4,43,y+4],sun,3)
   }
   oval(31.5,21,23.5,10,sun,ink,4);coin(66,61,27);break
  }
  case 743:{
   P([10,92,13,72,29,58,71,58,87,72,90,92],blue);P([30,61,49,89,69,61],pale,ink,4);
   P([43,69,50,63,57,69,52,76,56,87,45,87,48,76],red,null);
   R(26,10,48,51,fade('#f6cc9d','#e9a66e'),ink,19);P([26,32,25,19,31,10,56,6,73,14,76,28,60,24,51,18,41,27],umber,ink,5);
   D(40,35,3,ink,null);D(60,35,3,ink,null);L([43,48,50,51,56,48],ink,3.5);break
  }
  case 5065:book();break;
  case 5067: case 5068: case 5069:{
   D(46,52,40,pale);D(46,52,28,red,null);D(46,52,18,pale,null);D(46,52,8,red,null);
   if(id===5068)tick();
   else if(id===5069){L([30,33,68,71],ink,12);L([68,33,30,71],ink,12)}
   else{L([46,52,84,14],ink,7);P([66,33,67,18,79,6,80,19,94,19,81,33],gold,ink,4)}break
  }
  case 745:{
   R(6,9,88,79,pale);
   for(let i=0;i<3;i++)R(17+24*i,59-i*13,14,18+i*13,[blue,teal,red][i],ink,1,3);
   L([16,46,38,30,56,34,78,16],ink,6);P([64,16,82,14,81,31],red,ink,4);break
  }
  case 684:{
   L([24,19,7,19,10,41,28,51,72,51,90,41,93,19,76,19],ink,10);
   L([24,19,7,19,10,41,28,51,72,51,90,41,93,19,76,19],sun,4);
   R(43,52,14,27,gold,ink,2,5);P([21,9,79,9,75,41,66,55,50,63,34,55,25,41],fade(sun,gold,14,60));
   L([32,19,34,37,40,45],pale,5);R(26,78,48,14,umber,ink,3,5);R(37,81,26,7,gold,null);break
  }
  case 741:{
   P([61,58,65,10,82,10,87,58],red);R(64,20,18,8,pale,null,1);
   P([7,90,7,43,32,27,32,43,56,27,56,48,92,48,92,90],fade(sun,umber,36,92));
   for(let x of [15,32,49])pane(x,57,12,15);R(68,62,17,28,mid,ink,0,4);break
  }
  case 731:train();break;
  case 732:truck();break;
  case 733:boat();break;
  case 734:plane();break;
  case 735:case 736:{
   L([61,61,89,89],ink,21);L([67,67,88,88],gold,10);D(40,40,34,fade(pale,ice,12,68),ink,7);
   L([23,40,57,40],ink,8);if(id===735)L([40,23,40,57],ink,8);
   L([17,29,23,20,30,17],pale,4);break
  }
  case 727:case 728:case 5075:{
   P([7,91,34,10,66,10,93,91],mid,ink,5);
   if(id===728){
    L([39,14,17,87],pale,4);L([61,14,83,87],pale,4);for(let y of [18,39,66])L([50,y,50,y+10],gold,6)
   }else{
    for(let i=0;i<5;i++){let x=29-i*5,y=17+i*(10+i*1.67);L([x,y,100-x,y],ink,10);L([x,y,100-x,y],umber,5)}
    for(let j of [-1,1]){let pts=[50+j*9,11,50+j*25,87];L(pts,ink,10);L(pts,pale,4)}
    if(id===5075)set(41,4,.58,bolt)
   }
   break
  }
  case 729:{
   D(50,19,11,pale);L([50,30,50,82],ink,14);L([50,30,50,82],lt,6);L([30,42,70,42],ink,10);L([30,42,70,42],lt,4);
   L([11,56,20,76,50,91,80,76,89,56],ink,14);L([11,56,20,76,50,91,80,76,89,56],ice,6);
   P([5,62,9,44,26,60],ice,ink,4);P([95,62,91,44,74,60],ice,ink,4);break
  }
  case 730:case 744:{
   if(id===744){g.scale(.5,1);R(6,11,188,78,mid);for(let x=16;x<190;x+=25)L([x,51,x+10,51],pale,5);g.translate(50,0);plane()}
   else{
    R(42,43,16,45,lt);P([22,21,78,21,68,46,32,46],ice);R(17,12,66,10,red,ink,3,5);
    L([40,24,43,43],ink,4);L([60,24,57,43],ink,4);R(22,79,56,12,mid,ink,3,5);
    set(50,41,.51,plane)
   }break
  }
  case 738:case 4083:case 4084:{
   P([5,82,36,25,50,46,68,11,95,82],fade(mint,leaf),ink,5);
   P([51,46,68,11,84,53,67,42,59,50],pale,ink,4);L([12,91,88,91],umber,6);
   if(id===4083)pine(26,92,.7);
   if(id===4084){P([5,89,13,55,34,38,63,54,69,89],mid);P([13,55,34,38,63,54,37,63],lt,ink,4)}
   if(id===738){L([17,70,48,62,79,69],sun,4);L([29,57,49,51,68,58],sun,4)}
   break
  }
  case 742:pine(67,90,.75);pine(34,95,.91);break;
  case 713:{
   L([26,72,26,22,84,9,84,64],ink,13);L([26,72,26,22,84,9,84,64],gold,5);P([22,19,88,5,88,25,22,39],gold,ink,5);
   oval(20,78,15,12,blue);oval(72,67,16,12,blue);break
  }
  case 680:{
   R(7,8,86,84,pale,ink,4);R(16,18,68,10,blue,null);R(16,37,31,28,ice,ink,1,4);
   for(let y of [39,51,63])L([57,y,83,y],mid,5);L([16,77,82,77],mid,5);break
  }
  case 723:{
   D(50,50,44,fade(ice,blue));g.beginPath();g.moveTo(32,36);g.bezierCurveTo(32,14,70,13,70,34);
   g.bezierCurveTo(70,50,50,47,50,61);g.strokeStyle=ink;g.lineWidth=16;g.stroke();g.strokeStyle=pale;g.lineWidth=10;g.stroke();
   D(50,77,7,pale,ink,3);break
  }
  case 5040:arrow(8,27,91,27,ice);arrow(92,73,9,73,gold);break;
  case 709:case 710:case 712:case 5046:
   if(id===709||id===5046)mirror();P([13,9,75,50,13,91],mint);
   if(id===709||id===710)R(79,10,12,80,pale,ink,2,5);break;
  case 711:R(10,10,80,80,red);break;
  case 694:case 695:case 4987:
   P([5,71,50,48,95,71,50,94],leaf);L([24,70,50,82,77,70],mint,5);
   if(id===694)arrow(50,64,50,5);else if(id===695)arrow(50,6,50,67);else arrow(12,25,87,25);break;
  case 703:{
   L([51,33,59,14,75,13,81,22],ink,6);D(82,21,9,gold,ink,4);
   for(let x of [13,34,55])R(x,29,21,60,red,ink,7,5);
   R(11,45,68,20,umber,ink,1,5);R(35,46,20,18,sun,ink,3,4);break
  }
  case 714:L([19,16,82,84],ink,23);L([19,84,82,16],ink,23);L([19,16,82,84],red,13);L([19,84,82,16],red,13);break;
  case 4082:case 4791:
   R(42,18,16,76,umber,ink,1,5);P([7,12,76,12,94,36,76,60,7,60],id===4082?sun:mint);
   if(id===4082)L([20,36,67,36],umber,6);else coin(56,54,26);break;
  case 4085:
   L([52,87,52,10],ink,32);L([52,87,52,10],leaf,19);L([15,30,15,47,48,51],ink,23);L([15,30,15,47,48,51],mint,12);
   L([54,64,85,63,85,42],ink,23);L([54,64,85,63,85,42],mint,12);L([13,91,90,91],gold,9);break;
  case 4086:
   P([16,92,50,17,84,92,66,92,50,54,34,92],pale);L([24,76,76,76],ink,6);D(50,18,11,red);
   for(let x of [10,90])L([x,10,x<50?5:95,25,x,37],ice,7);break;
  case 1309:case 1310:case 5986:case 5987:
   track(id>5900?5:4,id===1309||id===5986?3:1);break;
  case 4949:case 4951:case 4953:case 4955:case 4959:case 4961:case 4965:case 4967:case 4978:case 4980:case 5076:case 5078:{
   let mode=id>=5076?(id===5078?5:4):id>=4980?5:id>=4978?4:id>=4965?3:id>=4959?2:id>=4953?1:0;
   track(mode,1);
   if([4951,4955,4961,4967,5076,5078].includes(id))arrow(41,81,93,81,gold);
   else{P([18,9,21,22,34,25,21,28,18,41,15,28,4,25,15,22],sun,ink,4);if(mode===1||mode===5)set(49,43,.58,bolt)}
   break
  }
  case 5030:R(5,16,90,68,blue);arrow(15,50,86,50,pale);break;
  case 1294:case 1295:case 4957:case 4963:case 4969:case 748:
   depot(id===1295?gold:id===4963?teal:id===4969?plum:id===748?blue:red);
   if(id===4957)set(47,29,.6,bolt);
   if(id===748)wave(88);
   if(id===1295){L([33,80,67,80],gold,6);wheel(35,84,8);wheel(65,84,8)}break;
  case 749:{
   R(12,20,76,58,fade(sun,gold),ink,8);R(9,8,82,15,pale,ink,4);
   for(let i of [19,42,65])pane(i,32,16,22);
   L([20,65,79,65],red,6);wheel(28,79);wheel(72,79);break
  }
  case 750:{
   P([6,27,42,10,80,26,47,43],sun);P([6,27,47,43,47,89,6,69],gold);P([47,43,80,26,80,69,47,89],umber);
   L([30,18,62,33,62,54],pale,7);L([49,85,91,65,91,14],ink,7);break
  }
  case 1291:case 5031:signal();if(id===5031)arrow(43,70,94,70);break;
  case 4972:case 5066:location();if(id===4972)L([10,93,90,93],ink,6);break;
  case 2429:case 2430:case 2431:case 2432:case 5676:{
   P([4,81,18,32,35,12,61,8,83,34,96,81],leaf);
   g.beginPath();g.moveTo(19,82);g.lineTo(19,53);g.arc(50,53,31,Math.PI,Math.PI*2);g.lineTo(81,82);g.closePath();fill(ink,lt,8);
   if(id===2429){P([41,63,59,63,83,92,17,92],mid,ink,4);L([50,70,50,85],sun,4)}
   else{for(let d of [-1,1]){L([50+d*9,64,50+d*26,93],ink,9);L([50+d*9,64,50+d*26,93],id===2432?ice:id===2431?gold:pale,4)}}
   if(id===5676)set(30,25,.44,bolt);break
  }
  case 2594:case 5041:bridge(id===5041);break;
  case 693:
   D(50,17,10,red);P([32,39,68,39,81,75,17,75],red);L([50,29,50,39],ink,6);R(24,49,52,12,pale,null);wave(84);break;
  case 746:
   R(9,31,57,60,blue);R(13,26,76,21,umber);L([20,27,20,70],ink,10);L([47,27,47,64],ink,10);
   L([67,50,67,11,92,11,92,35],ink,6);R(75,31,18,16,gold,ink,2,4);wave(81);break;
  case 4984:case 5032:case 5392:
   P([6,37,67,8,94,24,94,67,31,92,6,79],mint);
   if(id===5032){
    let a=[8,61,40,61,58,33,89,38];L(a,ink,24);L(a,blue,16);L(a,ice,6)
   }else{
    P([7,58,83,19,93,45,18,82],blue,ink,5);L([20,63,77,35],ice,5);
    if(id===5392){L([26,31,56,84],ink,13);L([26,31,56,84],gold,6);L([47,20,75,70],ink,13);L([47,20,75,70],gold,6)}
   }break;
  default:g.restore();return false
 }
 g.restore();
 return true
}

// Native vector layers. The 16-unit deck pitch and paired front/rear planes
// leave the engine's vehicle sorting and glass-remap child order intact.
function structures(id,offx,offy,src,stride,heap){
 const w=W/4,h=H/4,rail=id>=1063&&id<=1250?(id-1063)%82:-1;
 const isDepot=rail>=0&&rail<=5||id>=1408&&id<=1413||id===2655||id===2656||id===2657||id===2658;
 const isBridge=id>=2437&&id<=2592||id>=4326&&id<=4405;
 const terminal=id===2650||id>=2652&&id<=2654||id===2668;
 const stops=id>=2696&&id<=2707||id>=2712&&id<=2723;
 if(!isDepot&&!isBridge&&!terminal&&!stops&&!(rail>=6&&rail<=23)&&!(id>=2659&&id<=2664))return false;
 if(w<2||h<2)return false;
 const steel='#344f60',ink='#172f41',mid='#718894',platinum='#c5d6dc',white='#f6faf3',glass='#518298',sun='#ffca59',brake='#f2613e',mint='#50ceb6',paint='#1060cf',shine='#55b4f0';
 const {min,max,abs,cos,sin,PI}=Math;
 const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,PI*2);g.fillStyle=c;g.fill()};
 const line=(x,y,X,Y,c,t=.35)=>{g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};
 const rect=(x,y,width,height,c)=>{g.fillStyle=c;g.fillRect(x,y,width,height)};
 const poly=(pts,c,b,s=.32)=>{g.beginPath();g.moveTo(pts[0],pts[1]);for(let j=2;j<pts.length;j+=2)g.lineTo(pts[j],pts[j+1]);g.closePath();if(c){g.fillStyle=c;g.fill()}if(b){g.strokeStyle=b;g.lineWidth=s;g.stroke()}};
 const fade=(x,y,X,Y,c,d)=>{let z=g.createLinearGradient(x,y,X,Y);z.addColorStop(0,c);z.addColorStop(1,d);return z};
 const mirror=()=>{g.translate(w,0);g.scale(-1,1)};
 function panel(x,y,s,f){g.save();g.translate(x,y);g.transform(1,s,0,1,0,0);f();g.restore()}
 function ledge(x,y,L,D,H,c,d,e){
  poly([x,y,x+L,y+L/2,x+L,y+L/2+H,x,y+H],d,ink);
  poly([x+L,y+L/2,x+L+D,y+(L-D)/2,x+L+D,y+(L-D)/2+H,x+L,y+L/2+H],e,ink);
  poly([x,y,x+D,y-D/2,x+D+L,y+(L-D)/2,x+L,y+L/2],c,ink);
  line(x+.2,y-.1,x+L,y+L/2-.1,white,.32)
 }
 function windows(L,H,n,bands=1,flip=false){
  for(let i=0;i<bands;i++){
   let y=i*H/bands,p=H/bands,step=L/n;
   rect(.1,y+.08,L-.2,p-.3,steel);
   rect(.3,y+.6,L-.6,p-1.5,fade(0,y,0,y+p,flip?'#5a8397':'#a4dfdc',flip?ink:'#30526d'));
   for(let j=0;j<n;j++){
    let x=j*step;
    rect(x,y,.35,p-.15,flip?mid:platinum);
    rect(x+.36,y+.35,.23,p-.7,'#16283798');
    if((j+2*i)%4===1)poly([x+.6,y+.72,x+step-.18,y+.72,x+step-.18,y+1.35,x+.6,y+p-1.3],'#e4fcff59');
    if((j+i)%7===4)rect(x+.6,y+p-1.73,step-.8,.52,'#f2cb77')
   }
   rect(0,y+p-.68,L,.45,flip?mid:white)
  }
 }
 function depot(k,air){
  if(k===0||k===2){
   if(k===2)mirror();
   poly([0,.2,w,h*.49,w,h,0,h*.55],steel,ink);
   for(let i=0;i<5;i++)line(i*w/5,h*.5+i*h*.1,i*w/5,h*.23+i*h*.1,platinum,.44);
   return
  }
  if(k===3||k===4)mirror();
  const closed=k===4||k===5;
  const L=Math.round(w*.598),D=w-L-.65;
  let y=h-L/2-1,top=D*.5+2.3,H=y-top;
  if(closed)ledge(.25,top,L,D,H,platinum,steel,mid);
  else{
   panel(L+.25,top+L/2,-.5,()=>{
    rect(.15,0,D-.15,2,ink);rect(D-1,0,.96,H,steel);rect(D-.7,2,.5,H-2,white);
    rect(1,2,D-2,.6,sun);rect(1,3,D-2,.28,ink)
   });
   ledge(.25,top,L,.62,H,mid,steel,ink)
  }
  panel(.25,top,.5,()=>{
   rect(0,0,L,H,fade(0,0,0,H,white,mid));rect(0,H-2,L,2,ink);
   for(let i=0;i<L;i+=2.4)rect(i,.5,.2,H-3,'#58778799');
   rect(0,1,L,1.65,paint);rect(0,1,L,.4,shine);
   for(let j=0;j<4;j++){
    let x=j*L/4;rect(x+.3,3,L/4-.6,H*.25,ink);rect(x+.8,3.4,L/4-1.7,H*.23,glass);rect(x+L/8,3,.38,H*.25,platinum);
    rect(x+.3,H-1.85,L/4-1,.55,brake)
   }
   rect(2,H*.6,4,H*.4,ink);rect(2.4,H*.6+.3,3,H*.25,glass);rect(2,H*.6-.35,4,.45,sun)
  });
  if(closed)panel(L+.25,top+L/2,-.5,()=>{windows(D,H,5,2,true);rect(0,H-1.25,D,1.18,paint)});
  let p=(i,j)=>[.25+L*i+D*j,top+L*i/2-D*j/2-2*Math.sin(j*PI)];
  for(let j=0;j<12;j++){
   let a=j/12,b=(j+1)/12;
   poly([...p(0,a),...p(1,a),...p(1,b),...p(0,b)],j===2||j===8?glass:j<6?'#b8cad3':'#edf3eb',mid,.2);
   line(...p(0,a),...p(1,a),j===2||j===8?mint:mid,.18);
   for(let i=0;i<=4;i++)line(...p(i/4,a),...p(i/4,b),steel,.42)
  }
  line(...p(0,0),...p(1,0),white,.65);
  if(air)for(let j=0;j<3;j++)line(...p(.16+j*.31,0),...p(.16+j*.31,1),paint,1.2)
 }
 function platform(k){
  if(k===7||k===9||k===10||k===13||k===15)mirror();
  const L=32,D=9.68,a=h-18.8;
  ledge(.15,a,L,D,2.46,'#becac5',mid,steel);
  for(let i=0;i<=8;i++)line(.15+4*i,a+2*i,9.8+4*i,a+2*i-4.82,'#7b8e8f',.22);
  let u=(k===6||k===9||k===12||k===15)?8.43:1.16;
  line(u,a-u*.5,u+32,a-u*.5+16,sun,1.1);
  for(let i=0;i<24;i++)dot(u+i*1.34,a-u*.5+i*.67,.2,'#b97729');
  for(let i=0;i<4;i++)line(2+i*8,a+2+i*4,6+i*8,a+4+i*4,steel,.45);
  if(k===10||k===11){
   const top=4.7,ht=a-top-.8;
   ledge(2,top,25,6,ht,platinum,glass,mid);
   panel(2,top,.5,()=>{
    windows(25,ht,8);rect(0,.1,25,1.6,paint);rect(0,.5,25,.22,shine);
    rect(9.5,3,6,ht-3,ink);rect(10,3.4,5,ht-3.6,glass);rect(12.4,3.4,.32,ht-3.6,platinum);
    rect(9,2.06,7,.6,sun)
   });
   ledge(1,top-.6,26.5,7,.72,white,steel,mid);
   for(let j=0;j<3;j++)line(3+j*4,top-.9+j*2,6+j*4,top-2.4+j*2,glass,.63)
  }else if(k>=12){
   const rear=k===13||k===14,start=rear?4.5:1.5;
   for(let j=0;j<5;j++){
    let x=start+7.25*j,y=a+x/2-4;
    rect(x,y-11,1.1,11,steel);rect(x,y-11,.3,11,white);rect(x-.4,y-1.2,2,1.3,mid);
    line(x+.3,y-7.5,x+3.3,y-9.7,platinum,.68);
    line(x+.3,y-7.5,x-1.3,y-12.1,steel,.68)
   }
   panel(start,a+start/2-15.8,.5,()=>{rect(0,0,31,1.2,steel);rect(0,0,31,.42,shine);rect(12,1.2,8,3,ink);rect(13,2,5,.4,sun);rect(13,3,2,.38,mint)})
  }else if(k===7||k===8){
   let x=14,y=a+3;
   rect(x,y-9,1,9,steel);panel(x-5.3,y-11,.5,()=>{rect(0,0,11,3.9,ink);rect(.35,.3,10.3,3,paint);rect(1,1,5,.45,white);rect(1,2,3,.45,shine);rect(9,.7,.7,2,white)});
   ledge(20,a+6.8,8,2,1.8,'#dda85f',steel,ink)
  }else{
   for(let i of [4,19])ledge(i,a+i/2-3,7,1.45,1.5,'#e2aa61',steel,ink)
  }
 }
 function canopy(k){
  if(k%2)mirror();
  const front=k%4===2,mask=k>=20;
  const rise=front?20:h-32;
  function pt(j,f){return [1+j*31.5+f*31.2,rise+15-j*15.75+f*15.6-(front?rise-(17*f*f):f*(rise-.4))]}
  for(let i=0;i<8;i++)for(let j=0;j<6;j++){
   let f=j/6,b=(j+1)/6,t=i/8,u=(i+1)/8;
   let a=pt(t,f),c=pt(u,f),d=pt(u,b),z=pt(t,b);
   if(mask){
    const mx=(a[0]+d[0])/2,my=(a[1]+d[1])/2;
    let inset=p=>[mx+(p[0]-mx)*.83,my+(p[1]-my)*.83];
    poly([...inset(a),...inset(c),...inset(d),...inset(z)],'#92c4d6')
   }else{
    poly([...a,...c,...d,...z],(i+j)%3?'#5dabc33b':'#cff3f852');
    line(...a,...z,i%2?mid:white,i%2?.42:.84);line(...a,...c,steel,j%2?.27:.52);
    if(j===5)line(...d,...z,paint,1.06)
   }
  }
  if(!mask)for(let t of [0,.5,1]){
   let [x,y]=pt(t,front?0:1);
   line(x,y,x,y+rise-.6,steel,1.24);line(x-.26,y,x-.26,y+rise-.6,white,.43)
  }
}

 function stop(){
  const cargo=id>=2712,k=id-(cargo?2712:2696),flip=(k%2===0)!==(k>=4&&k<=7);
  if(flip)mirror();
  if(k<4||cargo&&k>=8){
   const m=k<4&&!cargo?0:k<4?1:2;
   let span=m===2?w-6:w-.68,drop=min(span*.5,h-3),start=h-drop-2.5;
   for(let i=0;i<7;i++){
    const x=.5+i*span/6,y=start+i*drop/6;
    rect(x-.39,y-.5,.86,2.9,ink);rect(x-.25,y-.48,.56,2,i%2?paint:shine);rect(x-.3,y-.55,.67,.6,white)
   }
   if(m){
    line(.5,start+.6,span+.5,start+drop+.6,steel,.4);
    line(.5,start+1.7,span+.5,start+drop+1.7,mid,.35);
    const a=m===2?w-3:3,b=m===2?h-4:start+1;
    rect(a-.4,max(1,b-9),.85,min(9,b),ink);rect(a-2,max(1,b-10),4,3,paint);rect(a-1.45,max(1,b-10)+1,2.8,.55,white);
    if(m===1&&start>4)ledge(w*.39,start+.13*w-.8,4.5,3,3.2,sun,'#bd7847','#794b35')
   }
   return
  }
  const depth=cargo?6:4,span=w-depth-5.6,ht=h-span*.5-depth*.5-1.3,top=depth*.5+.84;
  for(let x of [0,span/2,span-.7]){
   const X=x+depth-.1,y=top+.5*(x-depth);
   rect(X,y,.85,ht+.5,steel);rect(X,y,.23,ht+.5,white)
  }
  panel(depth,top-depth*.5,.5,()=>{
   windows(span,ht,5);rect(0,ht-1.15,span,.95,cargo?brake:paint)
  });
  if(cargo){
   for(let j=0;j<3;j++){
    let x=1+j*(span/3);
    ledge(x,top+x/2+ht-4.55,span/3-.55,3.4,3.7,platinum,j===1?paint:'#ad6539',steel);
    line(x+2,top+x/2+ht-3.6,x+2,top+x/2+ht-.38,sun,.3)
   }
  }else{
   ledge(2,top+ht-1.5,span-3,1.45,1.55,'#f9be63',steel,ink);
   panel(1,top+1.54,.5,()=>{rect(0,0,4,ht-2,platinum);rect(.38,.38,3.25,1.25,paint);for(let n=2;n<ht-2.45;n++)rect(.5,n,2.76,.22,steel)})
  }
  ledge(.2,top-.4,span+.5,depth,.99,platinum,paint,steel);
  for(let j=0;j<5;j++){
   let x=span/5*j+.6;
   poly([x,top+x/2-.98,x+depth-.8,top+x/2-depth/2-.58,x+depth+span/5-1.6,top+x/2-depth/2-.98+span/10,x+span/5-.8,top+x/2+span/10-1.38],cargo?steel:'#7bb6c4')
  }
  line(1,top+.95,span,top+span/2+.46,cargo?sun:shine,.57);
  let x=w-2.7,y=h-9;
  rect(x-.4,y-1,.84,10,steel);rect(x-1.9,y-1.6,3.8,4,ink);rect(x-1.6,y-1.36,3.2,3.35,cargo?brake:paint);
  rect(x-1.13,y-.83,2.3,1.37,white);dot(x-.71,y+1.07,.34,white);dot(x+.71,y+1.07,.34,white)
 }
 function airport(){
  if(id===2668){ledge(1,7,35,12,1.4,steel,ink,mid);for(let j=0;j<4;j++)line(4+j*8,8+j*4,14+j*8,3+j*4,platinum,.74);return}
  let big=id===2650,L=big?36:id===2654?29.6:18.8,D=w-L-.8,top=big?21:D*.5+(id===2652?6:2.5),ht=h-L/2-top-1;
  ledge(.4,top,L,D,ht,white,mid,steel);
  let bands=ht>23?4:3;
  panel(.4,top,.5,()=>{
   windows(L,ht,Math.ceil(L/4.3),bands);rect(.1,.2,L-.2,1.33,paint);rect(.1,1.5,L-.2,.33,shine);
   for(let i=0;i<L;i+=L/4)rect(i,0,.5,ht,platinum);
   rect(L*.42,ht-5,L*.22,5,ink);rect(L*.43,ht-4.2,L*.18,4.1,'#5b98aa');rect(L*.515,ht-4.2,.36,4.2,white)
  });
  panel(L+.4,top+L*.5,-.5,()=>{windows(D,ht,Math.ceil(D/4.2),bands,true);rect(0,0,D,1.5,steel)});
  ledge(.4,top-.75,L,D,.75,platinum,steel,mid);
  ledge(.1,top+ht-6,L*.79,2.2,.64,shine,paint,ink);
  for(let j=0;j<Math.floor(L/5);j++){
   let x=2+j*4.25,y=top+x/2-1.6;
   poly([x,y,x+6,y-3,x+9.7,y-1.15,x+3.7,y+1.85],glass,white);
   line(x+3,y-1.5,x+6.7,y+.35,platinum,.32)
  }
  if(big){
   let X=22;
   ledge(X,5.88,15,10,14,white,steel,ink);
   panel(X,5.88,.5,()=>windows(15,14,4,2));panel(X+15,13.38,-.5,()=>windows(10,14,3,2,true));
   ledge(X,5.5,15,10,.56,platinum,paint,steel);
   rect(29,1, .42,5,steel);dot(29,1,.62,brake)
  }else if(id===2652){
   ledge(12,4,11,6,7,white,mid,steel);panel(12,4,.5,()=>windows(11,7,5));panel(23,9.5,-.5,()=>windows(6,7,2,1,true))
  }
 }
 function gangway(){
  if(id===2664||id===2661)mirror();
  if(id===2663||id===2664){
   for(let i=0;i<9;i++){
    let x=.5+i*4;line(x,x/2,x,x/2+3.4,steel,.59);line(x+.2,x/2,x+.2,x/2+3.4,white,.16)
   }
   for(let j of [.4,1.8,2.8])line(.5,j,32,j+15.75,j===.4?platinum:mid,.42);
   return
  }
  let L=id===2659?8:id===2662?20:12;
  let y=h-10,span=w-L-1;
  rect(L-2,y,1.85,10,steel);rect(L-2,y,.46,10,platinum);
  ledge(.28,y-3,L,4,4.2,platinum,steel,mid);
  panel(.28,y-3,.5,()=>{windows(L,4.2,4);rect(0,0,L,.52,paint)});
  ledge(L-2,y+L/2-2.4,3,span,4.2,white,steel,mid);
  panel(L+1,y+L/2-.9,-.5,()=>windows(span,4.2,4,true))
 }

 function bridge(){
  // Auxiliary monorail and maglev decks mirror the original bridge families.
  let n=id,kind=0;
  if(id>=4326){
   kind=id<4366?2:3;
   const q=(id-4326)%40;
   n=q<8?2437+q:q<16?2469+q-8:q<18?2485+q-16:q<20?2493+q-18:q<26?2507+q-20:q<34?2537+q-26:q<36?2545+q-34:q<38?2553+q-36:2499+q-38
  }
  const between=(lo,hi)=>n>=lo&&n<=hi;
  let standard=between(2437,2452),susp=between(2453,2492),wood=between(2529,2552),tube=n>=2559,arch=between(2499,2506),cant=between(2507,2528),truss=between(2553,2558);
  let post=between(2477,2484)||between(2491,2492)||between(2505,2506)||between(2525,2528)||between(2551,2552)||between(2565,2568);
  let main=wood?'#784932':cant?'#b65332':truss?'#a64534':tube?'#276570':susp?'#529599':'#436184';
  let top=wood?'#d8a26d':cant?'#ffc06f':truss?'#f67f51':tube?'#92e6dd':susp?'#d3eeea':'#c4e2eb';
  if(post){
   let r=w>15?3.9:min(w-.35,4.95);
   function support(x,y,L){
    rect(x,y,r,L,ink);rect(x+.25,y,r-.6,L,main);rect(x+.28,y+.1,r*.31,L-.14,top);
    rect(x+r*.7,y,.31,L,steel);
    for(let j=1;j<L;j+=4)rect(x,y+j,r,.47,steel);
    rect(x,y,r,.45,white)
   }
   if(w>15){if(n===2492||n===2505||n===2552)mirror();support(.15,.28,8);support(w-r-.16,h-8.28,8)}
   else support((w-r)*.5,0,h);
   return
  }
  let front=false,flip=false,road=false,a=0,L=32,base=h-16.6,slope=.5;
  if(standard){
   const b=(n-2437)%8;flip=b<2||b===4||b===5;road=n>=2445;
   slope=b===4||b===6?.75:b===5||b===7?.25:.5;
  }else if(susp){
   flip=between(2461,2468)||between(2473,2476)||(n>=2485&&n%2===0);
   road=n<2469||n===2487||n===2488;
   front=n<2469&&(n-2453)%4>=2||n===2489||n===2490
  }else if(cant){
   flip=(n-2507)%6<=2;front=n>=2519;road=between(2513,2518)
  }else if(wood){
   let b=(n-2529)%8;
   flip=n<2545?[1,2,5,7].includes(b):!(n%2);road=n<2537||n===2547||n===2548;
   front=n>=2549;if(n<2545)slope=b<2?.25:b<4?.75:.5
  }else if(tube){
   flip=(n-2559)%6<=2;front=n<2565;road=between(2575,2580);
   if(n>=2581)kind=n>=2587?3:2
  }else{
   flip=n%2===1;
   front=between(2497,2498)||between(2503,2504)||between(2557,2558);
   road=between(2495,2496)||between(2501,2502)||between(2555,2556)
  }
  const ramp=standard||wood&&n<2545;
  if(flip)mirror();
  // Work in the projected coordinate system of the road centreline.
  // offx and offy already include zoom×4, sprite padding is on right/bottom.
  let x0=(flip?w+offx/4-1:-offx/4+1),y0=-offy/4;
  // Centreline at both tile edges is (+/-16, 7.5/23.5 - rise).
  // Atlas cropping varies per ramp. The middle deck is drawn at z-3.
  a=front?x0:x0-8;
  base=y0+(front?-3.5:ramp?3.5-(slope===.25?0:8):.5);
  const entryAtStart=slope===.25||slope===.5&&(wood?[4,5].includes((n-2529)%8):[1,3].includes((n-2437)%8));
  const p=(u,t,z=0)=>{
   if(ramp&&road){
    // Widen the shoulder and edge lines where the approach meets asphalt.
    const f=Math.max(0,1-(entryAtStart?u:32-u)/16);
    t=8+(t-8)*(1+.345*f*f*(3-2*f))
   }
   return [a+u-t,base+slope*u+t*.5-z]
  };
  function band(u1,u2,a,b,z,c,border){poly([...p(u1,a,z),...p(u2,a,z),...p(u2,b,z),...p(u1,b,z)],c,border,.2)}
  function beam(A,B,d=1.1,c=main,lit=top){
   line(...A,...B,ink,d+.43);line(...A,...B,c,d);line(A[0]-.08,A[1]-.23,B[0]-.08,B[1]-.23,lit,d*.28)
  }
  if(!front){
   if(ramp&&road){
    // Solid abutment, no exposed posts or transverse wall across the lane.
    for(let j=0;j<32;j+=2){
     const depth=u=>.3+(slope===.5?0:(entryAtStart?u:32-u)*.25);
     poly([...p(j,16),...p(j+2,16),...p(j+2,16,-depth(j+2)),...p(j,16,-depth(j))],steel);
    }
   }else{
    poly([...p(0,16),...p(32,16),...p(32,16,-1.42),...p(0,16,-1.42)],steel,ink);
    poly([...p(32,16),...p(32,0),...p(32,0,-1.4),...p(32,16,-1.4)],mid,ink)
   }
   const surface=wood?'#a98160':road?'#53646c':'#818f95';
   if(road&&ramp){
    const path=[];
    for(let u=0;u<=32;u+=2)path.push(...p(u,0));
    for(let u=32;u>=0;u-=2)path.push(...p(u,16));
    poly(path,surface,surface,.55)
   }
   else band(0,32,0,16,0,surface,ink);
   if(wood)for(let j=0;j<30;j++)band(j*1.08,j*1.08+.12,0,16,0,'#644837');
   for(let z of [.16,14.56])band(0,32,z,z+1.2,.14,wood?top:platinum);
   if(road){
    for(let sign of [-1,1]){
     const edge=8+sign*6.22;
     for(let u=0;u<32;u+=2)line(...p(u,edge),...p(u+2,edge),'#eeeedd',.29)
    }
    for(let i=0;i<4;i++)band(i*8+1.2,i*8+5.7,7.784,8.216,0,'#f5d28a')
   }else if(!kind){
    for(let j=0;j<13;j++)band(j*32/13+.4,j*32/13+1.43,3.55,12.45,.13,'#574f45');
    for(let r of [5.45,10.48]){
     band(0,32,r-.48,r+.5,.26,ink);
     band(0,32,r-.19,r+.27,.48,platinum)
    }
   }else{
    band(0,32,3,13,.17,kind===2?platinum:'#405a70');
    band(0,32,6.6,9.4,.33,kind===2?steel:mint);
    for(let r of [3.45,11.98])band(0,32,r,r+.41,.39,white)
   }
  }
  function side(u,z){return p(u,0,z)}
  let deck=front?1.3:0;
  beam(side(.12,deck),side(31.88,deck),1.18);
  if(ramp){
   for(let t of [1,15]){
    line(...p(0,t,.43),...p(32,t,.43),white,.44);
    for(let u of [1,8,16,24,31])dot(...p(u,t,.63),.46,sun)
   }
   return
  }
  if(susp){
   let b=n<2469?(n-2453)%4:n<2477?(n-2469)%2:-1;
   let tower=b<0||b%2?1.45:30.12;
   function mast(u,H){
    beam(side(u,0),side(u,H),2.2);
    for(let yy=3;yy<H-2;yy+=5)line(...side(u-.86,yy),...side(u+.86,yy-.87),steel,.3);
    dot(...side(u,H-.2),.75,brake)
   }
   let tall=b<0||b%2;
   mast(tower,tall?36:34.3);
   if(b<0)mast(30.3,34.3);
   for(let j=0;j<8;j++){
    let step=3.95*(j+.5),anchor=b<0?(j<4?1.45:30.3):tower;
    beam(side(anchor,31-1.32*abs(j-3.5)),side(step,2.05),.42,platinum,white)
   }
   if(front&&tall)beam(side(tower,35.2),p(tower,-16,35.2),1.64);
  }else if(arch){
   for(let i=0;i<24;i++){
    let q=j=>side(32*j/24,2.32+12.3*Math.sin(PI*j/24));beam(q(i),q(i+1),1.26);
    if(i%3===0&&i>0)beam(q(i),side(i*32/24,1),.7)
   }
  }else if(cant||truss){
   const end=cant&&[2509,2510,2515,2516,2521,2522].includes(n);
   const start=cant&&[2507,2512,2513,2518,2519,2524].includes(n);
   const A=cant?end?11:25:13,B=cant?start?11:25:13;
   let q=i=>side(i*8,A+(B-A)*i/4);
   for(let i=0;i<=4;i++){
    beam(side(i*8,1),q(i),1.12);
    if(i<4){beam(q(i),q(i+1),1.22);beam(q(i+(i%2)),side((i+1-i%2)*8,1.3),.71);if(cant&&front)beam(q(i),p(i*8,-16,A+(B-A)*i/4),.72)}
   }
  }else if(tube){
   let j=(n-2559)%6;
   function ring(u,f){
    let run=j===0||j===5?1-u/32:j===1||j===4?1:u/32;
    let a=PI*.5*f;
    return p(u,-16*(1-cos(a)),.76+run*(9+9*sin(a)))
   }
   for(let i=0;i<4;i++){
    let m=i*8,M=m+8;
    beam(side(m,.6),ring(m,0),.9);beam(side(M,.6),ring(M,0),.85);
    poly([...side(m,1),...side(M,1),...ring(M,0),...ring(m,0)],'#5cadbb57',platinum,.26);
    beam(ring(m,0),ring(M,0),.38);
    if(front)for(let j=0;j<6;j++){
     let q=j/6,r=(j+1)/6;
     poly([...ring(m,q),...ring(M,q),...ring(M,r),...ring(m,r)],'#8cdce442');
     beam(ring(m,q),ring(m,r),.69);line(...ring(m,q),...ring(M,q),mint,.27)
    }
   }
  }
  for(let j=0;j<=8;j++){
   beam(side(4*j,.43),side(4*j,2.84),.5);
   if(j%4===0)dot(...side(4*j,2.84),.5,sun)
  }
  beam(side(.1,2.82),side(31.9,2.82),.51);
 }
 g.save();g.setTransform(4,0,0,4,0,0);g.lineJoin='round';g.lineCap='round';
 try{
  if(isDepot)depot(id>=2655?id%2?1:0:id>=1408?id-1408:rail,id>=2655);
  else if(isBridge)bridge();
  else if(terminal)airport();
  else if(stops)stop();
  else if(rail>=16)canopy(rail-16);
  else if(rail>=6)platform(rail);
  else gangway()
 }finally{g.restore()}
 return true
}


// Retain colour-remapped and animated pixels. Reconstruct small line art at 4x
// from palette neighbourhoods, never interpolate across a company colour index.
function contours(id,dst,src,w,h,heap){
 const sw=w>>2,sh=h>>2,stride=sw*5,sea=id>=4061&&id<=4076;
 const rock=id>=989&&id<1005||id>=2420&&id<2601;
 const mechanical=id>=2733&&id<3924,sign=id>=1275&&id<1291;
 for(let y=0,j=dst;y<h;y++){
  let y0=y>>2,fy=((y&3)*2-3),Y=y0>0&&fy<0?-stride:y0<sh-1&&fy>0?stride:0;
  let py=abs(fy);
  for(let x=0;x<w;x++,j+=5){
   let x0=x>>2,fx=(x&3)*2-3,X=x0>0&&fx<0?-5:x0<sw-1&&fx>0?5:0;
   let i=src+y0*stride+x0*5,p=abs(fx),a=i+X,b=i+Y,d=i+X+Y;
   let m=heap[i+4],alpha=heap[i+3],mx=heap[a+4],my=heap[b+4],md=heap[d+4];
   let horizontal=X!==0&&x0>0&&x0<sw-1,vertical=Y!==0&&y0>0&&y0<sh-1;
   if(horizontal&&vertical&&mx===my&&mx!==m&&mx!==heap[i-X+4]&&mx!==heap[i-Y+4]&&p+py>4){
    i=a;m=mx;alpha=heap[a+3]
   }
   if(!alpha){heap[j+3]=heap[j+4]=0;continue}
   if(m===0){
    // Already true colour. Keep original unassociated RGB values.
    heap[j]=heap[i];heap[j+1]=heap[i+1];heap[j+2]=heap[i+2];heap[j+3]=alpha;heap[j+4]=0;continue
   }
   let noise=(hash(y*413+x*97+id)>>>27)-16;
   let moving=m>=227&&m<=254,company=m>=198&&m<=205;
   let keep=moving||company||id<674||id>=4896||id>=1005&&id<=1250||sign||id>=1083&&id<=1086;
   if(keep){
    let glow=128;
    if((moving||sea)&&m>=245)glow=124+round(11*sin((y+.9*sin(x/10))*1.3+x*.045)+noise*.32);
    else if(company||rock)glow=129+floor(noise*.22)+(fy<0&&my!==m?4:0);
    heap[j]=heap[j+1]=heap[j+2]=glow;heap[j+3]=alpha;heap[j+4]=m;continue
   }
   let z=palette[m],r=z>>16,g0=z>>8&255,b0=z&255;
   let aa=0,bb=0,cc=0;
   for(let k=0;k<3;k++){
    let col=k===0?mx:k===1?my:md;
    if(!col||col===m||col>=198)continue;
    let v=palette[col],dr=(v>>16)-r,dg=(v>>8&255)-g0,db=(v&255)-b0;
    let diff=abs(dr)+abs(dg)+abs(db);
    let wt=(k===0?p*(8-py):k===1?py*(8-p):p*py)/64;
    if(diff>230)wt*=.21;
    aa+=dr*wt;bb+=dg*wt;cc+=db*wt
   }
   let light=(rock||mechanical?.31:.13)*noise;
   if(rock)light+=((y+(x>>1))%14===0?-11:0)+((x%23===0&&y%9===0)?14:0);
   else if(mechanical)light+=fy<0&&my!==m?6:0;
   else if(m>=80&&m<104)light+=noise*.32;
   if(sea&&m<198)light+=3*sin(x*.5+y*.7);
   heap[j]=clamp(r+aa+light);heap[j+1]=clamp(g0+bb+light);heap[j+2]=clamp(b0+cc+light);heap[j+3]=alpha;heap[j+4]=0
  }
 }
}
// A single isometric office campus split across four ground diamonds.
// Upper floors use the northern building layer above the campus boundary.
function officeCampus(id,ox,oy){
 const level=id<2607?0:id<2611?1:id<2618?2:id<2625?3:4;
 const index=id-[2603,2607,2611,2618,2625][level];
 const part=level<2?index:floor(index/2),upper=level>=2&&index%2===1&&index<6;
 if(upper&&(part!==0||level===2))return false;
 const dx=[0,128,-128,0][part],dy=[0,64,64,128][part];
 g.translate(-ox-dx,-oy-dy);
 const pt=(x,y,z=0)=>[(x-y)*8,(x+y)*4-z];
 const path=(p,c,b,l)=>poly(p.map(q=>pt(...q)),c,b,l);
 const stroke=(a,b,c,w)=>line(pt(...a),pt(...b),c,w);
 const slab=(x,y,w,d,z,h,top,left,right)=>{
  const r=x+w,s=y+d,t=z+h;
  path([[x,s,z],[r,s,z],[r,s,t],[x,s,t]],left);
  path([[r,s,z],[r,y,z],[r,y,t],[r,s,t]],right);
  path([[x,y,t],[r,y,t],[r,s,t],[x,s,t]],top)
 };
 const metal='#e7ede6',accent='#1060cf',lit='#55b4f0';
 path([[-1,-1],[33,-1],[33,33],[-1,33]],'#6d9373');
 path([[1,1],[31,1],[31,31],[1,31]],'#adbabc','#4d6b6a',2);
 for(let k=2;k<31;k+=2){stroke([1,k],[31,k],'#91a3a7',.8);stroke([k,1],[k,31],'#c9d2cf',.85)}
 path([[3,10],[24,10],[29,24],[9,24]],'#718389');
 function tree(x,y,h){
  let [u,v]=pt(x,y);disc(u+3,v,8,'#657b71');line([u,v],[u,v-h],'#654b39',3);
  for(let j=0;j<9;j++){const t=j*2.4;disc(u+cos(t)*5,v-h+sin(t)*4-j*.55,6-j*.16,['#205c49','#2f7652','#4b935d','#86b963'][j>>1]||'#b5ce77')}
 }
 for(let k=9;k<=25;k+=4){tree(k,3,12);tree(3,k,12)}
 for(let side of [0,1]){
  const a=side?26:5,b=side?5:26;
  slab(a,b,side?4:10,side?10:4,0,4,'#466c62','#53615a','#374e51');
  for(let k=0;k<3;k++)tree(a+2+(side?0:k*3),b+2+(side?k*3:0),14)
 }
 function block(x,y,w,d,z,n,h){
  const r=x+w,s=y+d,top=z+n*h;
  for(let j=0;j<n;j++){
   let f=z+j*h;
   slab(x,y,w,d,f,h,metal,'#407989','#20425b');
   for(let side of [0,1]){
    const cnt=floor((side?d:w)*.73);
    for(let k=0;k<cnt;k++){
     const t=(side?d:w)/cnt,p=t*k+.09,q=t*(k+1)-.09;
     const glass=(k*7+j*13+side*11)%23===1?'#f6d394':(side?['#305774','#23455e','#376587']:['#74b4c5','#96c8d1','#5098af'])[(k+floor(j/3))%3];
     const point=(v,u)=>side?[r,y+v,f+u]:[x+v,s,f+u];
     path([point(p,2),point(q,2),point(q,h-1.3),point(p,h-1.3)],glass);
     stroke(point(p,h-2),point(q,h-2),side?'#6892a6':'#c9e0df',.9)
    }
   }
   slab(x-.12,y-.12,w+.24,d+.24,f+h-2,2,metal,j%4===3?lit:'#dae5e1',j%4===3?accent:'#839ca9')
  }
  slab(x-.25,y-.25,w+.5,d+.5,top,4,metal,'#f5f3df','#8098a1');
  slab(x+.45,y+.45,w-.9,d-.9,top+4,1,'#80959d',navy,navy);
  slab(x+1.2,y+1.2,3,2.8,top+5,6,'#e5e9de','#acbfc0','#5b7583');
  for(let k=0;k<3;k++)slab(x+w-4.6,y+1.3+k*1.5,3.5,1.2,top+5,1.8,'#25506b','#6793ac',navy);
  return top
 }
 const podium=block(8,8,15,15,0,[2,3,2,2,3][level],14);
 if(level<=1){
  slab(11,14,7,5,podium+5,2,'#70947a','#415f56','#34524a');
  for(let i=0;i<5;i++){let [u,v]=pt(12+i,17,podium+9);disc(u,v,6,'#2d7156');disc(u-1,v-2,4,'#8cb962')}
  for(let i=0;i<5;i++)slab(10+i*1.5,20,1.15,1.6,podium+5,2,'#285379','#427499','#254353');
 }
 if(level===1)block(12,12,7,7,podium+5,2,13);
 if(level>=2){
  let top=block(9,9,11,11,podium+5,[0,0,2,6,10][level],level===4?18:15);
  if(level>2){
   block(11,11,7,7,top+5,level===4?2:1,12);
   stroke([14,14,top+30],[14,14,top+(level===4?43:39)],metal,2);
   disc(...pt(14,14,top+(level===4?51:39)),2,'#f96441')
  }
 }
 slab(18,23,5,1,0,14,metal,'#163852',navy);
 slab(18,23,5,3,14,3,lit,accent,navy);
 for(let i=0;i<4;i++)stroke([18.6+i,24.1,1],[18.6+i,24.1,13],'#95bcc6',1.4);
 stroke([18,26,16],[23,26,16],'#ffc77d',1.4);
 for(let j=0;j<3;j++)slab(9+j*1.2,23,.85,.35,15,4+j*2,lit,accent,navy);
 for(let j=0;j<3;j++)slab(17.5,24+j*.7,6,.7,0,3-j,'#f4f2df','#84979e','#566e7c');
 for(let j=0;j<3;j++)slab(26+j*.8,22-j*.8,1.6,1.6,0,8+j*5,lit,accent,navy);
 for(let k=0;k<3;k++){slab(24,27+k,4,1,0,1.5,'#d6e0d5',metal,navy)}
 return true
}
function paint(id,dst,src,w,h,offx,offy,heap){
 if(!w||!h||w%4||h%4||w*h>4194304||!(dst>=0&&src>=0)||dst+w*h*5>heap.length||src+w*h*5/16>heap.length)return 0;
 let rail=id>=1005&&id<=1250&&(id-1005)%82>=6&&(id-1005)%82<58,ground=w===256&&h<=192;
 let deck=false,canvas=ground&&(id>=1313&&id<1406||rail||id>=3924&&id<=4060||id>=4126&&id<4297||id>=4493&&id<=4568||id>=2634&&id<2650||id>=2669&&id<=2675||id>=2692&&id<=2695||id>=2708&&id<=2711);
 if(canvas||id===2601||id===2602||id===2651||iconNames[id]||id>=1005&&id<=1250||id>=1408&&id<=1413||id>=2410&&id<=2732||id>=4300&&id<4493){
  context(w,h);g.save();
  try{
   let ok=true;
   if(id>=2603&&id<=2631){
    deck=true;if(!officeCampus(id,offx,offy)){heap.fill(0,dst,dst+w*h*5);return 1}
   }else if(canvas){
    if(id>=1313&&id<1370)road(id);
    else if(id>=1370&&id<1406)levelCrossing(id);
    else if(rail)ok=railway(id);
    else if(id>=3924)surfaceTile(id);
    else if(id>=2692)apron(id);
    else runway(id)
   }else if(id===2601||id===2602||id===2651)tower(id);
   else if(iconNames[id])ok=icon(id);
   else ok=deck=structures(id,offx,offy,src,w/4,heap);
   if(ok){
    let raw=g.getImageData(0,0,w,h).data,nonempty=false;
    for(let i=0,j=dst;i<raw.length;i+=4,j+=5){
     let r=raw[i],v=raw[i+1],b=raw[i+2],alpha=raw[i+3],m=0;
     if(id>=2603&&id<=2631){
      const x=(i/4)%w+offx,y=floor(i/(4*w))+offy;
      const upper=id===2619||id===2626;
      if(upper?y>=floor(abs(x)/2):abs(x)+2*abs(y-63.5)>139)alpha=0
     }
     if(alpha)nonempty=true;
     if(deck){
      if(r===16&&v===96&&b===207)m=202;
      if(r===85&&v===180&&b===240)m=205;
      if(m)r=v=b=128
     }
     if(canvas&&alpha){
      const n=((hash(i+id*2357)>>>28)-7)*.66;
      r=clamp(r+n);v=clamp(v+n);b=clamp(b+n);
     }
     heap[j]=r;heap[j+1]=v;heap[j+2]=b;heap[j+3]=alpha;heap[j+4]=m
    }
    if(nonempty)return 1
   }
  }finally{g.restore()}
 }
 contours(id,dst,src,w,h,heap);return 2
}
root.City.detail={paint,iconNames,palette};
if(typeof module!=='undefined')module.exports=root.City.detail
})(globalThis);
