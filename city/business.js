/* GPL-2.0-only. Monthly operating model. Currency is kept in thousandths.
 * Each row describes a normal month's available inventory, unit price, direct
 * cost, fixed overhead, secondary receipt per sale, site capital and sensitivity
 * to traffic vs local population. Different product groups clear independently.
 */
(function(root){
'use strict';
const K=1000;
const specs={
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
 const [kind,,,,,capacity,base,unitCost,overhead,addon,capital,weight]=specs[b.name];
 const service=clamp(Math.round(b.service),0,2),price=clamp(Math.round(b.price),b.minPrice,b.maxPrice);
 const pop=Math.max(0,+t.pop||0),traffic=Math.max(0,+t.traffic||0);
 const local=pop/(pop+3200),access=traffic/(traffic+43),flow=(1-weight)*local+weight*access;
 const condition=clamp((a.condition??90)/100,0,1),brand=clamp((t.brand||0)/100,0,1);
 const m=((b.months||0)+(a.tile||0))%12;
 const calendar=Math.cos((m-6)*Math.PI/6);
 let demand=.48+.65*flow,elasticity=1.38;
 if(kind==='stay'){demand+=.14*calendar*(b.name==='설원 쉼터'?-1:1);elasticity=1.72}
 if(kind==='event'){demand+=(m%3===0?.17:-.04);elasticity=1.48}
 if(kind==='bath')demand+=.10*calendar*(b.name==='수영장'?1:-1);
 if(kind==='cinema')demand+=m%4===0?.16:-.03;
 if(kind==='traffic'){elasticity=2.18;demand+=.09*access}
 if(kind==='logistics'){demand+=(t.council?.port||t.council?.dock)?.14:0;elasticity=1.25}
 if(kind==='medical'){elasticity=.85;demand+=.08}
 if(kind==='market')elasticity=1.16;
 demand*= (.64+.4*condition)*(1+.09*brand+.13*(service-1))*clamp(1+elasticity*(1-price/base),0,1.85);
 // Memberships and shop agreements renew in cohorts, unlike single-use tickets.
 if((kind==='member'||kind==='market')&&b.months)demand=.7*b.units/capacity+.3*demand;
 const units=clamp(Math.round(demand*capacity),0,capacity);
 const extra=Math.round(addon*units*(.85+service*.15)*(kind==='market'?.6+flow:1));
 const revenue=units*price+extra;
 const production=kind==='bakery'?Math.max(units,Math.ceil(capacity*.56)):units;
 const variable=Math.round((kind==='cinema'?units*price*unitCost/base:production*unitCost)*(1+.065*(service-1)));
 const fixed=Math.round(overhead*K*(1+.19*(service-1)+.22*(1-condition)));
 const cost=fixed+variable,net=revenue-cost;
 // An unsold rate change must never instantly raise a property's resale value.
 const value=Math.round(capital*K*(.61+.31*condition+.42*flow));
 return {price,service,units,capacity,revenue,extra,variable,fixed,cost,net,value};
}
function init(t,a,name){
 name=clean(name);
 if(!is(name))return null;
 if(a.business?.name===name)return a.business;
 const [,unitLabel,priceLabel,costLabel,extraLabel,capacity,price]=specs[name];
 const step=Math.max(1,Math.round(price*.05));
 a.business={name,fixedLabel:fixedLabels[name],unitLabel,priceLabel,costLabel,extraLabel,capacity,price,service:1,step,
  minPrice:price-7*step,maxPrice:price+10*step,months:0,summary:priceLabel+' · '+extraLabel+' 수입에서 '+costLabel+' 및 고정비 차감',
  units:0,revenue:0,extra:0,variable:0,fixed:0,cost:0,net:0};
 return a.business;
}
function month(t,a){
 const b=a.business,figures=quote(t,a);
 if(!b||!is(b.name))return 0;
 Object.assign(b,figures);b.months++;
 return figures.net;
}
root.CityBusiness={is,init,quote,month};
if(typeof module!=='undefined')module.exports=root.CityBusiness;
})(globalThis);
