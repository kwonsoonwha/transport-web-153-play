/* GPL-2.0-only. Monthly operating model. Currency is kept in thousandths.
 * Each row describes a normal month's available inventory, unit price, direct
 * cost, fixed overhead, secondary receipt per sale, site capital and sensitivity
 * to traffic vs local population. Different product groups clear independently.
 */
(function(root){
'use strict';
const K=1000;
const specs={
'카지노':['casino','이용객 수','기본 판돈','접객·정산','식음료·공연',1850,800,240,830,210,95000,.79],
'목욕탕':['bath','목욕객 수','목욕 요금','온수·세탁','목욕용품',940,155,66,36,29,3710,.16],
'동물원':['outdoor','관람객 수','입장료','체험 운영','먹이 체험',1710,227,62,125,54,10100,.63],
'PC방':['hour','이용 시간','시간당 요금','전기·게임료','간식 판매',1880,78,31,48,31,4260,.24],
'당구장':['hour','탁자 이용 시간','시간당 요금','소모품비','음료 판매',810,142,26,38,26,3690,.29],
'수족관':['indoor','관람객 수','관람료','해설·체험','기념품 판매',1270,374,88,166,73,12800,.65],
'워터파크':['water','입장객 수','종일권','수질·안전','튜브 대여',1680,328,124,147,89,13300,.76],
'식물원':['garden','방문객 수','관람료','원예 체험비','화분 판매',1190,202,49,79,47,7210,.57],
'전망대':['view','방문객 수','입장료','승강 전력','망원경 이용',1360,181,28,71,34,7890,.72],
'케이블카':['lift','탑승객 수','왕복 요금','운행 전력','사진 판매',1420,345,83,152,42,12700,.84],
'볼링장':['indoor','게임 수','게임 요금','핀 정비','신발 대여',1100,188,53,70,44,5890,.37],
'노래방':['night','이용 시간','시간당 요금','음원 사용료','음료 판매',890,176,47,49,38,4580,.33],
'서점':['books','판매 권수','권당 가격','도서 매입','문구 판매',920,259,163,37,31,3940,.31],
'캠핑장':['camp','숙박 일수','하루 요금','청소·폐기물','장비 대여',480,321,77,47,86,5520,.71],
'미니골프장':['outdoor','라운드 수','이용료','코스 정비','채 대여',850,218,62,61,49,6200,.62],
'낚시터':['fishing','낚시객 수','입어료','방류·미끼비','낚싯대 대여',610,260,84,44,56,5100,.66],
'오락실':['arcade','플레이 횟수','한 판 요금','전력·부품비','음료 판매',6200,24,7,51,5,3600,.28],
// sector, quantity, price, direct cost, secondary income, capacity, price, cost, fixed, secondary, capital, traffic share
'식당':['food','식사 수','식사 단가','식재료비','주류 판매',540,350,147,47,54,4900,.40],
'카페':['food','음료 수','음료 단가','원두·우유','디저트 판매',760,180,61,37,33,3700,.54],
'제과점':['bakery','판매 수','빵 단가','재료·폐기','주문 케이크',960,150,58,34,21,4100,.32],
'호텔':['stay','숙박 박수','객실 요금','객실 정비','조식·연회',720,540,136,134,82,14300,.73],
'여관':['stay','숙박 박수','객실 요금','세탁·청소','장기 숙박권',270,490,119,37,18,5100,.61],
'야영장':['stay','야영 박수','사이트 요금','시설 정비','장비 대여',450,250,60,27,58,4600,.64],
'설원 쉼터':['stay','숙박 박수','숙박 요금','제설·난방','장비 보관',180,660,195,31,49,4100,.63],
'호텔 정원':['event','행사 수','행사 요금','행사 인력','연회 판매',14,8600,3100,24,3100,5300,.53],
'축구 경기장':['event','관중 수','입장권','경기 운영','광고·후원',2400,185,83,104,56,16800,.48],
'야구장':['event','관중 수','입장권','구단 정산','식음료 판매',2800,142,65,85,43,14100,.44],
'공연장':['event','관객 수','관람료','출연료','기획 상품',860,350,178,55,44,9100,.57],
'컨벤션센터':['event','대관 일수','하루 대관료','행사 설치','전시 부스',26,11900,3520,78,2800,12900,.69],
'영화관':['cinema','관객 수','영화표','배급 정산','매점 판매',1120,215,102,47,64,8100,.41],
'쇼핑몰 영화관':['cinema','관객 수','영화표','배급 정산','매점 판매',880,230,110,40,59,7300,.55],
'전통시장':['market','입점 점포','점포 사용료','공용 관리','판매 수수료',52,2850,1030,28,850,6900,.38],
'백화점':['market','입점 매장','매장 사용료','매장 관리','판매 수수료',70,3710,1050,74,1800,15500,.54],
'쇼핑몰 본관':['market','입점 매장','매장 사용료','공용 관리','판매 수수료',62,3880,1020,70,1680,14800,.58],
'쇼핑몰 식당가':['market','입점 점포','점포 사용료','위생 관리','매출 수수료',32,4100,1370,33,1250,6500,.59],
'쇼핑몰 주차장':['traffic','주차 대수','주차 요금','차량 관리','정기 주차권',1580,72,12,22,20,4100,.89],
'물류 창고':['logistics','보관 물량','보관 단가','상하차비','출고 수수료',1140,140,55,39,67,7800,.84],
'주유소':['traffic','주유 대수','주유 단가','연료 매입','세차 판매',710,550,430,31,71,6300,.93],
'사우나':['bath','이용객 수','입장료','수도·난방','찜질방 판매',830,218,87,48,49,6100,.25],
'수영장':['bath','이용객 수','입장료','수질 관리','수영 강습',960,176,54,53,57,7400,.21],
'체육관':['member','회원 수','월 회비','강사 급여','개인 강습',260,638,198,39,115,5400,.18],
'놀이공원':['event','방문객 수','입장료','기구 가동','놀이기구 이용권',1340,310,104,115,117,18700,.69],
'미술관':['event','관람객 수','관람료','전시 비용','기념품 판매',680,237,69,42,49,6700,.35],
'병원':['medical','진료 건수','진료비','의약품비','검사 수입',720,440,144,108,126,12500,.17]
};
const fixedLabels={
 '카지노':'딜러·보안·시설','목욕탕':'보일러 유지','동물원':'사료·사육사','PC방':'회선·장비비','당구장':'당구대 관리',
 '수족관':'여과·사육비','워터파크':'시설·펌프','식물원':'온실·조경비','전망대':'구조물 점검','케이블카':'삭도 유지비',
 '볼링장':'레인 유지비','노래방':'방음·설비비','서점':'매장 인건비','캠핑장':'관리동 운영','미니골프장':'잔디 관리비',
 '낚시터':'수질·좌대 관리','오락실':'기기 임차료',
 '식당':'주방 인건비','카페':'바리스타 급여','제과점':'제빵 설비비','호텔':'시설·상근 인력','여관':'관리 인건비','야영장':'안전·시설 관리','설원 쉼터':'관리 인건비','호텔 정원':'조경 유지비',
 '축구 경기장':'잔디·경비','야구장':'구장 유지비','공연장':'무대 장비비','컨벤션센터':'전시장 유지비','영화관':'상영 설비비','쇼핑몰 영화관':'영사실 운영비',
 '전통시장':'장터 운영비','백화점':'보안·냉난방','쇼핑몰 본관':'시설 인건비','쇼핑몰 식당가':'청소·환기비','쇼핑몰 주차장':'관제 설비비','물류 창고':'창고 유지비','주유소':'안전 점검비',
 '사우나':'보일러 유지비','수영장':'안전 요원 급여','체육관':'기구 유지비','놀이공원':'안전·정비비','미술관':'소장품 관리비','병원':'의료진 급여'
};
const clean=n=>String(n||'').split(' · ')[0].trim();
const is=n=>Object.hasOwn(specs,clean(n));
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function quote(t,a){
 const b=a.business;
 if(!b||!is(b.name))return {value:0,net:0};
 if(b.name==='카지노'&&b.gaming!==1)init(t,a,b.name);
 const [kind,,,,,capacity,base,unitCost,overhead,addon,capital,weight]=specs[b.name];
 const service=clamp(Math.round(b.service),0,2),price=clamp(Math.round(b.price),b.minPrice,b.maxPrice);
 const pop=Math.max(0,+t.pop||0),traffic=Math.max(0,+t.traffic||0);
 const local=pop/(pop+3200),access=traffic/(traffic+43),flow=(1-weight)*local+weight*access;
 const condition=clamp((a.condition??90)/100,0,1),brand=clamp((t.brand||0)/100,0,1);
 const m=(kind==='fishing'||kind==='arcade'?(t.history?.at(-1)?.[0]??b.months??0):(b.months||0)+(a.tile||0))%12;
 const calendar=Math.cos((m-6)*Math.PI/6);
 // Residents and visitors share a limited customer base. Unpurchased map
 // previews are not competitors: simply opening a window cannot create demand.
 let rivals=0;
 for(const other of Object.values(t.lots||{})){
  if(other===a||other.tile!=null&&other.tile===a.tile||other.owner==null||other.owner==='public'||other.work||other.industry||other.shop?.length||((other.needsRoad||other.tourism)&&!other.connected))continue;
  const name=other.business?.name;
  if(name===b.name)rivals++;
  else if(specs[name]?.[0]===kind)rivals+=.25;
 }
 const residents=pop/(pop+1450),marketSize=1+pop/5000+access;
 let demand=.10+.41*residents+.50*flow+.23*access,elasticity=1.38;
 const closed=!!(a.tourism||a.needsRoad)&&!a.connected;
 if(a.tourism&&!closed)demand+=.08+.16*access;
 if(kind==='night'){demand+=.13*access+(m===11?.12:0);elasticity=1.6}
 if(kind==='casino'){demand+=.12*access+(m===11?.10:0);elasticity=1.42}
 if(kind==='outdoor')demand+=.19*calendar;
 if(kind==='hour'){demand+=.11*local;elasticity=1.83}
 if(kind==='indoor')demand-=.09*calendar;
 if(kind==='water')demand+=.39*calendar;
 if(kind==='garden')demand+=.19*Math.cos((m-4)*Math.PI/6);
 if(kind==='view')demand+=.12*calendar+.12*access;
 if(kind==='lift')demand+=.14*Math.cos(m*Math.PI/3)+.1*access;
 if(kind==='books'){demand+=m===2||m===8?.2:0;elasticity=2.1}
 if(kind==='camp')demand+=.28*calendar;
 // Fishing peaks in spring and autumn. During school breaks more players
 // visit arcades, but unreliable machines reduce usable play time.
 if(kind==='fishing'){demand+=.12*calendar-.18*Math.cos(m*Math.PI/3);elasticity=1.54}
 if(kind==='arcade'){demand+=([0,6,7,11].includes(m) ? .16 : 0)+.08*local-.35*(1-condition);elasticity=1.95}
 if(kind==='stay'){demand+=.14*calendar*(b.name==='설원 쉼터'?-1:1);elasticity=1.72}
 if(kind==='event'){demand+=(m%3===0?.17:-.04);elasticity=1.48}
 if(kind==='bath')demand+=.10*calendar*(b.name==='수영장'?1:-1);
 if(kind==='cinema')demand+=m%4===0?.16:-.03;
 if(kind==='traffic'){elasticity=2.18;demand+=.09*access}
 if(kind==='logistics'){demand+=(t.council?.port||t.council?.dock)?.14:0;elasticity=1.25}
 if(kind==='medical'){elasticity=.85;demand+=.08}
 if(kind==='market')elasticity=1.16;
 demand*= (.64+.4*condition)*(1+.09*brand+.13*(service-1))*clamp(1+elasticity*(1-price/base),0,1.85);
 demand*=marketSize/(marketSize+rivals);
 // Memberships and shop agreements renew in cohorts, unlike single-use tickets.
 if((kind==='member'||kind==='market')&&b.months)demand=.7*b.units/capacity+.3*demand;
 const units=closed?0:clamp(Math.round(demand*capacity),0,capacity);
 const extra=Math.round(addon*units*(.85+service*.15)*(kind==='market'?.6+flow:1));
 const revenue=units*price+extra;
 const production=closed?0:kind==='bakery'?Math.max(units,Math.ceil(capacity*.56)):units;
 const variable=Math.round((kind==='cinema'?units*price*unitCost/base:production*unitCost)*(1+.065*(service-1)));
 // Include routine upkeep and heavier replacement costs for worn facilities.
 const upkeep=Math.round(capital*K*(.006+.018*(1-condition))/12);
 const fixed=Math.round(overhead*K*(1+.19*(service-1)+.22*(1-condition)))+upkeep;
 if(kind==='casino'){
  // Only stakes retained after payouts count as gaming revenue. No ticket sales.
  const rounds=24+4*service+Math.round(6*flow);
  const handle=units*price*rounds;
  const payout=Math.round(handle*(.938+.009*Math.sin((b.months+1)*2.4+(a.tile||0))));
  const main=handle-payout,revenue=main+extra,cost=fixed+variable;
  const value=Math.round(K*(75000+12000*condition+8000*flow));
  return {price,service,units,capacity,handle,payout,main,revenue,extra,variable,fixed,upkeep,rivals,cost,net:revenue-cost,value};
 }
 const cost=fixed+variable,net=revenue-cost;
 // An unsold rate change must never instantly raise a property's resale value.
 const value=Math.round(capital*K*(.61+.31*condition+.42*flow));
 return {price,service,units,capacity,revenue,extra,variable,fixed,upkeep,rivals,cost,net,value};
}
function init(t,a,name){
 name=clean(name);
 if(!is(name))return null;
 const old=a.business?.name===name?a.business:null;
 if(old&&(name!=='카지노'||old.gaming===1))return old;
 const [,unitLabel,priceLabel,costLabel,extraLabel,capacity,price]=specs[name];
 const step=Math.max(1,Math.round(price*.05));
 a.business={name,fixedLabel:fixedLabels[name],unitLabel,priceLabel,costLabel,extraLabel,capacity,price,service:1,step,
  minPrice:price-7*step,maxPrice:price+10*step,months:0,summary:priceLabel+' · '+extraLabel+' 수입에서 '+costLabel+' 및 고정비 차감',
  units:0,revenue:0,extra:0,variable:0,fixed:0,cost:0,net:0};
 if(name==='카지노'){
  const data={...a.business,gaming:1,summary:'총 베팅액에서 당첨금을 뺀 게임 매출과 부대 매출에서 운영비 차감'};
  if(old){
   data.service=old.service??1;data.months=old.months||0;
   data.price=clamp(price+step*Math.round(((old.price||460)-460)/23),data.minPrice,data.maxPrice);
  }
  a.business=Object.assign(old||{},data);
 }
 return a.business;
}
function month(t,a){
 const b=a.business,figures=quote(t,a);
 if(!b||!is(b.name))return 0;
 Object.assign(b,figures);b.months++;
 return figures.net;
}
root.CityBusiness={is,init,quote,month,names:Object.freeze(Object.keys(specs))};
if(typeof module!=='undefined')module.exports=root.CityBusiness;
})(globalThis);
