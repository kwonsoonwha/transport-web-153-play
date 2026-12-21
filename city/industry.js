// SPDX-License-Identifier: GPL-2.0-only
// Values in scenario tables are whole currency units. Inventories are batches.
(function(root){
'use strict';
const plans=[
 ['농장',750,'밀',4,35,'파종 후 세 달째 수확합니다.'],
 ['광산',5000,'철광석',9,22,'남은 광량 안에서 철광석을 채굴합니다.'],
 ['벌목장',1500,'원목',6,27,'벌목량을 줄이면 산림을 회복할 수 있습니다.'],
 ['유정',5000,'원유',12,18,'매장량 안에서 원유를 생산합니다.'],
 ['공장',2000,'',0,20,'원료 한 묶음을 완제품 한 묶음으로 가공합니다.'],
 ['연구소',1500,'',0,0,'같은 도시의 자사 공장에 공정 기술을 제공합니다.']
];
const products=['밀가루','강판','합판','합성수지'];
const price=(f)=>f.kind===4?plans[f.line][3]+6:plans[f.kind][3];
const stockName=f=>f.kind===4?products[f.line]:plans[f.kind][2];
const bounded=(x,max)=>Math.max(0,Math.min(max,x));
function ground(a,kind){
 // Resource estimates belong to the plot even when a business closes.
 const max=1200+((a.tile*31+kind*181)%800);
 return {max,left:a.deposits?.[kind]??max,quality:55+((a.tile*17+kind*11)%36)}
}
function suppliers(t,a,line){
 return Object.values(t.lots).filter(b=>b.owner===a.owner&&b.industry?.kind===line&&b.industry.internal);
}
function research(t,id){
 const all=t.processResearch??={};
 return all[id]??=[0,0,0,0]
}
function month({a,t,s,transfer,available,K}){
 const f=a.industry,id=a.owner,k=f.kind;
 if(!f||f.settled===s.month)return;
 f.settled=s.month;
 const levels=research(t,id);
 let revenue=0,expense=(k===5?5:4)*K;
 const capacity=Math.floor(plans[k][4]*f.speed/100);
 const room=f.limit-f.stock;
 const funds=()=>Math.max(0,available(id)-expense);
 f.made=f.sold=f.demand=f.inhouse=f.imports=f.researchMonths=0;
 f.reason=f.speed?'정상':'가동 중지';
 if(k===5){
  // Each completed 12 researcher-months improves a product by one level.
  f.reason='연구 대기';
  for(let i=0;i<4;i++){
   const n=Math.min(f.staff[i],60-levels[i],Math.floor(funds()/(2*K)));
   if(!n)continue;
   levels[i]+=n;f.researchMonths+=n;expense+=2*K*n;f.reason='연구 중';
  }
 }else{
  let q=Math.min(room,capacity);
  if(k===0){
   if(f.crop){
    if(--f.crop.time===0){
     f.made=f.crop.size;f.stock+=f.made;f.crop=null;f.reason='수확 완료';
    }else f.reason='재배 중';
   }else{
    const size=Math.min(room,capacity*3,Math.floor(funds()/(K*2)));
    if(size){f.crop={time:2,size};expense+=size*K*2;f.reason='파종 완료'}
    else if(capacity)f.reason=room?'종자비 부족':'창고 가득 참';
   }
  }else if(k===4){
   const level=Math.floor(levels[f.line]/12),fee=(3*K)-level*(K/5);
   const unit=plans[f.line][3]*K;
   q=Math.min(q,Math.floor(funds()/fee));
   for(const b of suppliers(t,a,f.line)){
    const n=Math.min(q,b.industry.stock);
    b.industry.stock-=n;f.inhouse+=n;q-=n;
    if(!q)break;
   }
   expense+=fee*f.inhouse;
   if(f.external)f.imports=Math.min(q,Math.floor(funds()/(unit+fee)));
   expense+=f.imports*(unit+fee);
   f.made=f.imports+f.inhouse;f.stock+=f.made;
   if(f.made<capacity)f.reason=room<=f.made?'창고 한도':!f.external?'자사 원료 부족':'매입 자금 부족';
  }else{
   const dep=ground(a,k),unit=Math.round(price(f)*K*.55);
   f.made=Math.min(q,dep.left,Math.floor(funds()/unit));f.stock+=f.made;expense+=f.made*unit;
   (a.deposits??={})[k]=Math.min(dep.max,dep.left-f.made+(k===2?8:0));
   if(f.made<capacity)f.reason=!dep.left?'자원 소진':!room?'창고 가득 참':'생산 한도';
  }
  if(!f.internal){
   const quality=k===4?70+5*Math.floor(levels[f.line]/12):ground(a,k).quality;
   f.demand=Math.floor(plans[k][4]*(.7+Math.min(.8,t.pop/4500+t.traffic/120))*(quality/75)*Math.max(0,2.5-1.5*f.rate/100));
   const unit=price(f)*K*f.rate/100;
   f.sold=Math.min(f.stock,f.demand,Math.max(0,Math.floor(available('public')/unit)));
   f.stock-=f.sold;revenue=f.sold*unit;
  }
 }
 a.net=revenue-expense;a.total+=a.net;
 transfer(id,a.net,plans[k][0]+' '+a.tile+' 결산');transfer('public',-a.net,'생산 및 연구 정산');
 a.history.unshift([s.month,revenue,expense,a.net]);a.history.length=Math.min(12,a.history.length);
 // Keep operational records separate from the property's previous rental history.
 const series=f.series??=[];
 series.push([s.month,k===5?f.researchMonths:f.made,k===5?expense:revenue,a.net]);
 if(series.length>12)series.shift();
}
function panel({u,t,a,local,cell,row,button,review,available,transfer,fmt,pm,K,chart}){
 const f=a.industry;
 if(!f&&!u.industry)return false;
 if(!f){
  const k=u.projectKind??0,p=plans[k],cost=p[1]*K,d=ground(a,k);
  row(0,t.name+' · '+a.tile+'번지  |  생산·연구 사업장 개설',1,2);
  row(1,a.business?a.business.name+' 영업이 중단됩니다. 사업장을 닫으면 기존 영업을 재개합니다.':'직영 사업장으로 전환합니다. 운영 중에는 임대를 중단합니다.');
  plans.forEach(([n],i)=>button(2+(i%3)*188,3+Math.floor(i/3),188,n,()=>{u.projectKind=i},i===k));
  row(6,p[0]+'  |  '+p[5],1,3);
  row(7,'초기 투자 '+fmt(cost)+' · 월 고정비 '+(k===5?5:4)+' · 가용액 '+fmt(available(local)));
  row(8,k===5?'연구원 최대 9명 · 한 명당 월 2 · 연구 12인월마다 한 단계 상승':
   k===4?'밀·철광석·원목·원유 중 한 종류를 선택해 매월 최대 20묶음 가공':
   p[2]+' · 품질 '+d.quality+' · 월 생산 기준 '+p[4]+(k?' · 자원 잔량 '+d.left:' · 3개월 주기'));
  row(10,'사업을 접으면 장비와 잔여 재고는 회수되지 않습니다.');
  button(2,13,180,'돌아가기',()=>{u.industry=false});
  button(182,13,386,p[0]+' 개설 검토 '+fmt(cost),()=>review(p[0]+' 전환 비용 '+fmt(cost),()=>{
   if(t.lots[a.tile]!==a||a.owner!==local||a.lease||a.shop?.length||a.work||a.industry)return '필지 상태 변경';
   if(available(local)<cost)return '회사 자금 부족';
   transfer(local,-cost,p[0]+' 개설');transfer('public',cost,'설비 대금');
   a.auto=false;a.net=0;a.total-=cost;
   a.industry={kind:k,line:0,speed:100,rate:100,limit:240,stock:0,external:true,internal:false,staff:[3,0,0,0],
    made:0,sold:0,demand:0,inhouse:0,imports:0,reason:'다음 달 가동'};
   u.industry=false;delete u.industryPage;return '사업장 개설 완료'
  }));
  return true
 }
 const k=f.kind,levels=t.processResearch?.[local]??[0,0,0,0],p=plans[k],v=f.settled!=null?a.history[0]:null;
 row(0,t.name+' · '+a.tile+'번지 '+p[0]+'  |  '+f.reason+'  |  가용액 '+fmt(available(local)),1,2);
 const count=k===5?f.staff.reduce((x,y)=>x+y,0):0;
 const back=()=>{delete u.industryPage};
 const setup=()=>{u.industryPage='settings'};
 if(u.industryPage==='close'){
  row(2,p[0]+' 운영을 종료할까요?',1,2);
  row(4,'건물은 회사가 계속 보유합니다. '+(a.business?'다음 달부터 '+a.business.name+' 영업을 재개합니다.':'임차인 자동 모집은 꺼집니다.'));
  row(5,k===5?'연구원 배치는 해제됩니다. 도시의 기존 기술은 유지됩니다.':
    '장비와 재고 '+f.stock+'묶음'+(f.crop?' 및 재배 중인 작물':'')+'을 폐기합니다. 보상금은 없습니다.',1,5);
  row(7,'필지 누적 손익  '+pm(a.total)+'   ·   '+(a.business?'기존 영업 설정은 유지됩니다.':'철거 없이 임대 관리로 전환합니다.'));
  row(10,'아래에서 종료를 선택한 뒤 마지막으로 확정해야 합니다.');
  button(2,13,260,'운영 설정으로',setup);
  button(264,13,304,a.business?'사업 종료 후 '+a.business.name+' 영업 재개':'사업 종료 후 임대 관리로 전환',()=>review(p[0]+' 종료 · 설비 폐기',()=>{
   if(a.industry!==f||a.owner!==local||t.lots[a.tile]!==a)return '사업장 변경';
   delete a.industry;back();u.industry=false;u.detail=true;a.net=0;return a.business?a.business.name+' 영업 재개 · 다음 달 결산':'사업 종료 · 자동 모집 꺼짐'
  }));
  return true
 }
 if(u.industryPage!=='settings'){
  const lab=k===5;
  const stats=lab?['배치 인원  '+count+' / 9명','연구 투입  '+(v?f.researchMonths??0:'—')+'인월','월 연구비  '+(v?fmt(v[2]):'집계 전')]:
   ['생산  '+(v?f.made:'—')+'묶음','재고  '+f.stock+' / '+f.limit,'판매  '+(v?f.sold:'—')+'묶음'];
  stats.forEach((value,i)=>cell(2+i*189,1,188,value,1,3));
  row(2,v?'지난달   매출  '+fmt(v[1])+'    지출  '+fmt(v[2])+'    순현금흐름  '+pm(a.net):'첫 월말 결산 후 실적이 표시됩니다.',1,a.net<0?5:4);
  row(3,'최근 12개월   ·   오른쪽이 최근 결산입니다',0,0);
  if(chart){
   const history=new Map((f.series||[]).map(r=>[r[0],r]));
   const series=i=>Array.from({length:12},(_,j)=>history.get(f.settled-11+j)?.[i]??null);
   chart(2,4,188,5,lab?'연구 투입(인월)':'생산량(묶음)',series(1),String);
   chart(191,4,188,5,lab?'연구비':'판매 매출',series(2),fmt);
   chart(380,4,188,5,'순현금흐름',series(3),pm);
  }
  if(lab){
   products.forEach((name,i)=>{
    const z=levels[i],n=f.staff[i];
    cell(2+i%2*284,9+Math.floor(i/2),282,name+'  '+n+'명  ·  '+Math.floor(z/12)+'단계  ·  '+(z>=60?'완료':z%12+'/12인월'),1,n?3:0)
   });
   row(11,'연구 12인월마다 기술이 한 단계 올라 같은 도시 자사 공장의 가공비가 줄어듭니다.');
  }else{
   const d=ground(a,k);
   row(9,stockName(f)+'  ·  가동률 설정 '+f.speed+'%  ·  '+(f.internal?'자사 공장 전용':'판매 단가 '+fmt(price(f)*K*f.rate/100)+'  ·  지난달 수요 '+(v?f.demand:'—')),1,3);
   row(10,k===4?plans[f.line][2]+' 투입  ·  자사 '+f.inhouse+'  ·  외부 '+f.imports+'  ·  기술 '+Math.floor(levels[f.line]/12)+'단계':
    k?'자원 잔량  '+d.left+' / '+d.max+'  ·  품질 '+d.quality+(k===2?'  ·  매월 8 회복':''):
    f.crop?f.crop.time+'개월 후 '+f.crop.size+'묶음 수확 예정':'다음 파종을 기다리고 있습니다.');
   row(11,k===4?(f.external?'부족한 원료는 외부에서 매입합니다.':'같은 도시의 자사 원료만 사용합니다.'):p[5]);
  }
  row(12,'필지 누적 손익  '+pm(a.total),1,a.total<0?5:4);
  button(2,14,566,lab?'연구원 배치 설정':'생산·판매 설정',setup);
  return true
 }
 row(1,k===5?'연구원 배치  ·  과제별로 인원을 조정하세요.':'운영 설정  ·  변경한 조건은 다음 결산에 반영됩니다.',1,2);
 if(k===5){
  row(2,'연구원 '+count+'/9명 · 월 연구비 '+(5+count*2)+' · 기술 한 단계당 가공비 0.2 절감',1,3);
  products.forEach((name,i)=>{
   const r=3+i;
   cell(2,r,265,name+' · 기술 '+Math.floor(levels[i]/12)+'/5 · '+(levels[i]===60?'완료':levels[i]%12+'/12인월'));
   button(267,r,72,'−',()=>{if(f.staff[i])f.staff[i]--});
   cell(339,r,145,f.staff[i]+'명');
   button(484,r,84,'＋',()=>{
    if(levels[i]>=60)return '연구 완료';
    if(f.staff.reduce((x,y)=>x+y,0)>=9)return '다른 과제에서 인원을 줄이세요';
    f.staff[i]++
   })
  });
  row(7,'연구 성과는 이 도시의 자사 공장에 자동 적용됩니다.');
  row(8,'인월은 실제 투입한 연구원 수와 연구 기간의 곱입니다.');
  row(9,'배치 변경은 다음 달부터 반영됩니다.',1,3);
 }else{
  if(k===4){
   products.forEach((name,i)=>button(2+i*141,2,141,name,()=>{
    if(f.stock)return '완제품 재고를 먼저 판매하세요';
    f.line=i;f.rate=100
   },i===f.line));
   const src=suppliers(t,a,f.line);
   row(3,plans[f.line][2]+' · 자사 공급처 '+src.length+'곳 · 재고 '+src.reduce((n,b)=>n+b.industry.stock,0)+' · 외부 단가 '+plans[f.line][3]);
   button(2,4,282,f.external?'부족분 외부 매입':'자사 원료만 사용',()=>{f.external=!f.external},f.external);
   cell(284,4,284,'기술 '+Math.floor(levels[f.line]/12)+'단계 · 가공비 '+fmt(3000-200*Math.floor(levels[f.line]/12)));
   row(5,'지난달 투입  |  자사 '+f.inhouse+' · 외부 '+f.imports+' · 생산 '+f.made);
  }else{
   const d=ground(a,k);
   row(2,p[2]+' · 품질 '+d.quality+(k?' · 잔량 '+d.left+' / '+d.max+(k===2?' · 매월 8 회복':''):' · '+(f.crop?f.crop.time+'개월 후 '+f.crop.size+'묶음 수확':'파종 대기')),1,3);
   row(3,p[5]);
   button(2,4,282,f.internal?'자사 공장 전용':'외부 시장 판매',()=>{f.internal=!f.internal},f.internal);
   cell(284,4,284,'생산 단가 '+fmt(k?Math.round(price(f)*K*.55):2*K));
   row(5,'자사 전용 재고는 같은 도시의 자사 공장이 먼저 사용합니다.');
  }
  row(6,stockName(f)+'  |  생산 '+f.made+' → 재고 '+f.stock+'/'+f.limit+'  |  수요 '+f.demand+' · 판매 '+f.sold,1,3);
  [0,25,50,75,100].forEach((n,i)=>button(2+i*113,7,113,n?'가동 '+n+'%':'생산 중지',()=>{f.speed=n},f.speed===n));
  if(!f.internal){
   button(2,8,100,'가격 −',()=>{f.rate=Math.max(50,f.rate-5)});
   cell(102,8,366,'판매 단가 '+fmt(price(f)*K*f.rate/100)+' · 기준가의 '+f.rate+'%');
   button(468,8,100,'가격 ＋',()=>{f.rate=Math.min(175,f.rate+5)});
  }else row(8,'공장에 무상 이송 중 · 외부 판매 중단');
  row(9,'월 고정비 4 · '+(k===0?'가동률은 다음 파종부터 반영':'월 생산 계획 '+Math.floor(p[4]*f.speed/100)+'묶음'));
 }
 button(2,11,566,'사업 종료 안내',()=>{u.industryPage='close'});
 button(2,14,566,'운영 현황으로',back);
 return true
}
root.CityIndustry={panel,month};
})(globalThis);
