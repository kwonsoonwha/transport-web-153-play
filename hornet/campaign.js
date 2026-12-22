'use strict';
(()=>{
// Four flight missions, a guardian and an interceptor in each sector.
const sectors=[
 ['외곽 부화장','유리알 산실','수액 배관','이중 격벽','포자 운반로','철갑 게이트','정찰기 핀'],
 ['냉각 수로','침수 도크','수압 터널','조수 갈림길','심해 방파제','회전 수문','잠수정 레이'],
 ['궤도 잔해','위성 무덤','유성 회랑','쌍둥이 궤도','중력 포대','항성 관측기','요격기 제타'],
 ['용해 공장','고열 흡기구','사슬 승강장','용암 배수로','주조 컨베이어','천공 드릴','화염기 브라스'],
 ['수정 광맥','푸른 채굴장','칼날 협곡','프리즘 분기점','공명 동굴','수정 파쇄기','반사기 아이리스'],
 ['고철 사막','모래의 항구','거인의 갈비뼈','폐선의 미로','전차 묘지','사막 굴착기','사냥꾼 러스트'],
 ['독성 정원','포식의 뿌리','안개 폭포','기생 숲길','독액 분사구','가시 포식자','독침 니들'],
 ['여왕의 둥지','붉은 외벽','맥동하는 내벽','육각 봉쇄선','왕실 근위대','친위기 노바','군체 여왕']
];
const courses=[
 ['bttb','tbtbt','bmtmb','btbbtt'],['tbbtb','btbttb','tmbmtm','tbttbbt'],
 ['btbtb','ttbtbb','mbtmbt','bbttbtb'],['bbttbt','tbtbbtt','bmtbmtb','ttbbtbt'],
 ['tbttbb','bttbtbt','tmbtmbm','btbbttbt'],['btbbttb','tbbtbttb','mtbmtbtm','tbttbbtb'],
 ['tbtbbtt','btbttbtb','bmtmbtmt','bbttbtbtt'],['bbttbbtt','tbtbtbbtt','mtbmtmbtm','bttbtbtbbt']
];
const orders=['pupbfupk','fupbkfpu','puftbfku','kfutbfpb','btfupfuk','tkbfufpu','pukfbftb','fktbufpk'];
const types={p:'pod',u:'bug',b:'bug',t:'turret',f:'fin',k:'tank'};
const areas=sectors.flatMap((s,i)=>s.slice(1).map((name,j)=>{
 const duel=i===7?j===4:j===5;
 const len=j>=4?512:1000+courses[i][j].length*(364+(i*17+j*29)%72);
 return [name,name,len,j<4?Math.ceil(len/116)+6:(duel?41:53),duel?105+i*10:185+i*20];
}));
function populate(g){
 const i=g.region,j=g.act,id=g.z;
 if(j>=4){
  g.p.y=148;g.p.ground=false;
  g.boss=g.add('boss',410,142);g.boss.duel=g.duel;g.boss.r=g.duel?17:[39,38,36,36,34,39,40,42][i];
  g.boss.region=i;g.boss.inv=0;
  g.levels[1]=Math.max(1,g.levels[1]);
  return
 }
 const route=courses[i][j],step=(g.width-1000)/route.length;
 for(let n=0;n<route.length;n++){
  const x=Math.round(592+n*step+Math.sin(n*143+id)*42);
  const w=62+(id*31+n*57)%75,h=105+(n*39+id*11)%45;
  if(route[n]==='m'){
   g.islands.push({x,w:w+68,y:122+(id+n*17)%14,h:36});
   g.drop(x+48,97,n===1?4:2);g.drop(x+48,194,n===1?5:3)
  }else g.walls.push({x,w,top:route[n]==='t',h,y:route[n]==='t'?0:288-h});
  if(n%2===1&&j!==2&&id>0){
   const xh=x+w+104;
   g.traps.push({x:xh,base:145,period:180+(id*17+n*3)%50,offset:n*32,kind:(i+j)%3})
  }
 }
 g.drop(234,g.floor(234)-14,1);g.drop(437,127,2);g.drop(484,207,3);
 const order=orders[i],gap=217-i*6-j*6;
 for(let n=0,x=378;x<g.width-250;n++,x+=gap+(n*59+id*13)%72){
  const [lo,hi]=g.limits(x,30);let y=Math.round((lo+hi)/2+Math.sin(n*82+id)*Math.min(49,(hi-lo)/3));
  if(id===0&&n===0)y=194;
  const type=types[order[(n*(j===1?3:1)+j*3)%8]];
  const prize=n===6?4:n===10?5:(n+i+j)%4;
  if(type==='turret'){
   const top=(id+n)%2;g.add(type,x,top?lo+11:hi-11,top,prize)
  }else{
   const count=type==='pod'?3+(i>3?1:0):type==='tank'?1:type==='fin'?2:3;
   for(let k=0;k<count;k++)g.add(type,x+k*(type==='pod'?29:38),y,k,k===count-1&&n%2===0?prize:-1)
  }
  if(n===5)g.drop(x,Math.round((lo+hi)/2),id%2?5:4)
 }
}
function guardian(g,e){
 const i=g.region,p=g.p,t=e.t,weak=e.hp<e.max*.48;
 const {sin,cos,atan2,PI,abs,min,max}=Math;
 const aim=()=>atan2(p.y-e.y,p.x-e.x),shot=(n,w,v,a,h=false)=>g.enemyFire(e,n,w,v*(weak?1.23:1.09),a,h);
 if(!e.nextLock)e.nextLock=85;
 if(weak&&!e.rage){
  e.rage=true;g.emit('rage',e.x,e.y,i);g.msg('과부하 · 연속 공격',68);
  e.nextLock=Math.min(e.nextLock,t+53)
 }
 if(!g.sweep&&t>=e.nextLock){
  const vertical=(e.locks||0)%2===1;
  e.locks=(e.locks||0)+1;
  const time=(weak?44:56)-i;
  g.sweep={x:p.x,y:p.y,left:time,span:time,vertical};
  e.nextLock=t+(weak?143:181)-i*5;
  g.emit('lock',p.x,p.y,time)
 }
 if(g.sweep){
  const s=g.sweep;
  if(!s.left)g.emit('beam',s.x,s.y,+s.vertical);
  if(--s.left===0)g.shake=4;
  if(s.left<=0&&Math.abs(s.vertical?p.x-s.x:p.y-s.y)<15){s.failed=true;g.hurt()}
  if(s.left<=-13){
   if(!s.failed){e.open=68;g.emit('open',e.x,e.y);g.msg('반격 · 코어 노출',55)}
   g.sweep=null
  }
 }
 if(e.open)e.open--;
 if(e.duel){
  const q=t%(215-i*5);
  if(q===108){e.aim=p.y;e.side=e.x>256?-1:1;g.emit('dash',e.x,e.y)}
  if(q>=138&&q<=174)e.x+=e.side*9;
  e.x=max(64,min(448,e.x));e.warn=q>=108&&q<138;
  const target=q<108?max(84,min(210,147+sin(t*.04+i)*45+(p.y-146)*.38)):e.aim;
  e.y+=max(-2.4,min(2.4,target-e.y));e.dir=p.x>e.x?1:-1;
  if(q<119&&q%(45-i*2)===15)shot(i%3+1,.23,2.2+i*.08,aim());
  if(q===115&&i>2)shot(2,.39,1.74,aim(),true);
  return
 }
 const q=t%240;
 e.x=419+sin(t*.021+i)*21;e.y=145+sin(t*(.024+.0015*i)+i)*49;
 if(i===0||i===7){
  if(t%(weak?58:81)===38)shot(i?7:5,.24,i?2:1.7,aim());
  if(t%144===85)shot(i?16:10,PI*2/(i?16:10),1.34,t*.1,true);
  if(i&&t%207===160)g.add('ace',7,p.y<148?201:89)
 }else if(i===1||i===4){
  const n=i===1?7:9;
  if(t%(weak?32:45)===20)shot(n,2*PI/n,1.55,t*.015,i===4&&q<47);
  if(q===140)shot(3,.27,2.8,aim(),true)
 }else if(i===3||i===5){
  if(q===80){e.aim=max(91,min(207,p.y));g.emit('dash',e.x,e.y)}
  e.warn=q>=80&&q<120;
  if(q>=80&&q<226){
   e.y=e.aim;e.x=419-(q<120?0:Math.sin((q-120)/106*PI)*330)
  }
  if(q===30||q===72)shot(6,.3,2.1,aim());
  if(q===170)shot(12,PI/6,1.67,t,true);
  if(i===5&&q===12)g.add('ace',9,98)
 }else{
  e.x=359+cos(t*.024)*79;
  if(t%14===7&&q>64&&q<180)shot(i===2?2:3,.43,2.36,PI+.95*cos(t*.055));
  if(q===44||q===201)shot(5,.32,1.9,aim(),true);
  if(i===6&&q===22)for(let k=0;k<3;k++)g.add('pod',460+k*22,142,k)
 }
}
Object.assign(window,{areas,sectors,populate,guardian});
})();
