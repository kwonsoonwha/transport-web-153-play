// OpenTTD city investments, GPL-2.0-only, 2026-12-20.
// Money is integer thousandths of a base currency unit. Engine posts are whole units, remainder carried.
(function(root){
"use strict";
const K=1000, clamp=(v,l,h)=>Math.min(h,Math.max(l,v)), sum=a=>a.reduce((x,y)=>x+y,0), values=Object.values;
const fmt=x=>(x/K).toLocaleString('en-US',{maximumFractionDigits:3}), pc=(x,y)=>y?(100*x/y).toFixed(1)+'%':'—';
const fee=x=>Math.ceil(x/500), mediaNames=['TV','라디오','신문'], costs=[25000,12000,15000];
let s, local=0, pref=0, armed=0, ui, camera=0, bytes, links={}, rendered={}, pending=null;
const blank=mode=>({version:1,mode,date:-1,month:0,seq:0,people:{public:{cash:500000*K},personal:{cash:2000*K}},companies:{},towns:{},stations:{},listings:{},orders:[],ledger:[],events:[],pending:[],dividends:[],next:1});
function reset(isNew){s=blank(isNew?armed:0);armed=0;ui={};links={};rendered={};pending=null;camera=0}
reset(false);
function note(msg){s.events.unshift([s.date,msg]);s.events.length=Math.min(s.events.length,100)}
const active=()=>s.mode>0,account=id=>s.companies[id]||s.people[id],balance=id=>account(id)?.cash||0;
const owns=(a,id=local)=>a.owner===id, qty=(stock,id)=>stock.holders[id]||0,held=(id,stock)=>sum(s.orders.filter(o=>o.id===id&&o.stock===stock.id&&!o.buy).map(o=>o.left));
const reserve=o=>{let amount=o.left*o.limit;return o.buy?amount+fee(amount+o.done)-fee(o.done):0};
function frozen(id){
 let n=sum(s.orders.filter(o=>o.id===id).map(reserve))+sum(s.pending.filter(p=>p.id===id).map(p=>p.hold));
 for(let t of values(s.towns))if(owns(t.home,id))n+=Math.ceil(t.home.deposit/5);
  for(let x of values(s.listings))if(x.tender?.id===id)n+=x.tender.hold;
 return n
}
const available=id=>balance(id)-frozen(id);
function transfer(id,amount,label){
 if(!Number.isSafeInteger(amount)||!account(id))throw Error('invalid transfer');
 if(!amount)return;
 let a=account(id);a.cash+=amount;
 if(s.companies[id])a.due-=amount;
 s.ledger.unshift([++s.seq,s.date,id,amount,label,a.cash]);
 if(s.ledger.length>500)s.ledger.pop()
}
function company(id,cash,ai,bankrupt,name,loan){
 let c=s.companies[id];
 if(!c){
  c=s.companies[id]={id,due:0,ai,profit:0,received:0};
  let h={public:10000};if(id===local)h={personal:5200,public:4800};
  s.listings[id]={id,holders:h,issued:10000,price:10000,history:[],volume:0,basis:{},controller:id===local?'personal':null,listed:true}
 }
 Object.assign(c,{cash:Math.round(cash*K)-c.due,ai,bankrupt,name:name.replace(/[|\n]/g,' '),loan});
}
function charge(id){let c=account(id);if(!c)return 0;let n=clamp(Math.ceil(c.due/K),-2000000000,2000000000);c.due-=n*K;return n}
function drop(id){
 if(!active()||!s.companies[id])return;
 for(let t of values(s.towns))for(let a of [t.home,...t.media,...values(t.startups||{})])if(owns(a,id)){a.owner='public';a.offer=null;a.ad=null}
 for(let x of values(s.listings))if(qty(x,id)){x.holders.public+=qty(x,id);delete x.holders[id];delete x.basis[id];control(x)}
 for(let x of values(s.listings))if(x.tender?.id===id)delete x.tender;
 for(let t of values(s.towns))for(let m of [...t.media,...values(t.startups||{})])if(m.ad?.id===id)m.ad=null;
 s.orders=s.orders.filter(o=>o.id!==id&&o.stock!==id);s.pending=s.pending.filter(o=>o.id!==id);
 s.dividends=s.dividends.filter(d=>d.from!==id&&d.to!==id);
 delete s.companies[id];delete s.listings[id];pending=null
}
function town(id,x,y,pop,name){
 let t=s.towns[id];
 if(!t){
  const count=Math.min(30,Math.floor(pop/4));
  const units=Array.from({length:40},(_,i)=>({rent:i<count?30000:0,deposit:i<count?200000:0,end:i<count?(i<8?1:2+i%11):0,repair:0,condition:95,open:false}));
  t=s.towns[id]={id,sites:[],traffic:0,mail:0,history:[],brand:0,loyalty:0,
   home:{owner:'public',units,deposit:count*200000,ask:100000*K,rate:30000,security:200000,loan:0,payment:0,net:0,late:0,interest:0,acc:0,auto:false,shop:false},
   media:mediaNames.map((name,j)=>({name,j,owner:'public',cost:costs[j]*K,budget:120*K,price:8000,next:8000,quality:20,reach:0,sales:0,profit:0,share:[25,25,25,25],fatigue:0,history:[],print:1000}))};
 }
 Object.assign(t,{x,y,pop,name:name.replace(/[|\n]/g,' ')});
 return t.sites.length<4?1:0
}
function site(id,tile,x,y){let t=s.towns[id];if(!links[tile]&&t.sites.length<4){t.sites.push({tile,x,y});links[tile]=[id,t.sites.length]}return +(t.sites.length<4)}
function station(id,town,x,y){
 let st=s.stations[id];if(!st||st.x!==x||st.y!==y||st.town!==town)s.stations[id]={town,x,y,visits:0,mail:0,last:0};
 s.stations[id].missing=false;
}
function deliver(id,town,n,mail,x,y){
 if(!active())return;station(id,town,x,y);let v=s.stations[id];if(mail)v.mail+=n;else if(n>0)v.visits++;
}
const occupancy=h=>h.units.filter(u=>u.rent>0||u.deposit>0),rent=h=>sum(h.units.map(u=>u.rent)),noi=h=>rent(h)-7500*(40-(h.sold||0))+(h.shop?90*K:0);
function quote(h,loan,price=h.ask){
 let due=Math.ceil(loan/120)+Math.ceil(loan/240),cap=Math.floor(price*.6)-h.deposit;
 let cash=Math.round(price*1.02)-loan-h.deposit,hold=cash+Math.ceil(h.deposit/5);
 let why=loan<0||loan>cap?'담보 한도 초과':due&&noi(h)*4<due*5?'상환배율 1.25 미달':'';
 return {price,cash,hold,due,why,ratio:due?(noi(h)/due).toFixed(2):'—'}
}
function bid(t,id,loan){
 let h=t.home,q=quote(h,loan);
 if(h.owner!=='public'||owns(h,id)||h.sold||s.pending.some(p=>p.town===t.id))return '거래 중인 매물';
 if(q.why||available(id)<q.hold)return q.why||'가용 자금 부족';
 s.pending.push({id,town:t.id,loan,hold:q.hold,when:s.date+1,price:q.price,deposit:h.deposit,seller:h.owner});
 note(t.name+' 잔금 예약 '+fmt(q.hold));return '다음 경제일 잔금'
}
function settle(p){
 let t=s.towns[p.town];if(!t)return;
 let h=t.home,q=quote(h,p.loan);
 if(h.owner!==p.seller||q.price!==p.price||h.deposit!==p.deposit||q.why||available(p.id)<q.hold)return note('조건 변경으로 잔금 중단');
 transfer(p.id,-q.cash,'매입 잔금');
 transfer(p.seller,q.price-h.deposit,'단지 양도');
 Object.assign(h,{owner:p.id,basis:Math.round(q.price*1.02),loan:p.loan,payment:Math.ceil(p.loan/120),interest:0,acc:0,late:0,since:s.month,offer:null});
 note(t.name+' 매입 완료')
}
function sale(h,price,interest=0){
 let net=Math.round(price*.99),gain=net-h.basis;
 return {cash:net-h.loan-h.deposit-interest,gain,total:gain+h.acc-interest}
}
function sell(t,id,price,forced=false){
 let h=t.home,z=sale(h,price);
 if(!owns(h,id)||h.sold||(!forced&&(!h.offer||h.offer.price!==price||h.offer.until<s.date)))return '유효한 제안 없음';
 if(available('public')<price-h.deposit || (!forced&&available(id)+Math.ceil(h.deposit/5)+z.cash<0))return '결제 자금 부족';
 transfer('public',h.deposit-price,'매수 대금');transfer(id,z.cash,'재매각 잔금');
 note(t.name+' 순수령 '+fmt(z.cash)+' · 처분손익 '+fmt(z.gain)+' · 누적 '+fmt(z.total));
 account(id).lastSale=z;Object.assign(h,{owner:'public',offer:null,loan:0,interest:0,late:0,ask:price,auto:false,acc:0,shop:false});return '매각 완료'
}
function parcel(t,id,index){
 const h=t.home,u=h.units[index],n=40-(h.sold||0);
 if(!owns(h,id)||!u||u.sold||u.rent||u.deposit||u.repair||h.loan||h.offer)return '공실·담보·매도 상태 확인';
 const price=Math.floor(h.ask/40),cost=Math.floor(h.basis/n),net=Math.round(price*.99);
 if(available('public')<price)return '분양 수요 부족';
 transfer('public',-price,'호실 매입');transfer(id,net,'개별 분양');
 u.open=false;u.sold=true;u.basis=cost;u.land=250;
 h.sold=41-n;h.land=(n-1)*250;h.basis-=cost;h.acc+=net-cost;
 return '분양 완료 · 손익 '+fmt(net-cost)
}
function commute(d,trips,hubs=1,reliability=.5){
 return trips>0?35*clamp(1-d/11,0,1)+Math.min(30,trips)+5*clamp(hubs,0,4)+15*clamp(reliability,0,1):0
}
function terms(h){
 let i=((h.contract||0)+1)%3;h.contract=i;h.security=[200000,0,2000000][i];return '새 계약 보증금 '+fmt(h.security)
}
function housing(t){
 const h=t.home,id=h.owner,live=id!=='public';
 const principal=Math.min(h.payment,h.loan),interest=Math.round(h.loan/240);
 h.net=noi(h)-interest-principal;
 if(live){
  transfer(id,noi(h),'임대 순영업');transfer(id,-interest,'담보 이자');transfer(id,-principal,'담보 원금');
  h.acc+=noi(h)-interest;h.interest+=interest;h.loan-=principal;
  h.late=available(id)<0&&h.loan?h.late+1:0;
  if(h.late===1)note(t.name+' 담보 연체 경고');
  if(h.late===3)note(t.name+' 담보 경매 공고 · 1개월 유예');
  if(h.late>=4&&account(id).bankrupt<7){let floor=Math.max(.5,.8*.9**(h.late-4));sell(t,id,Math.floor(h.ask*floor),true);return}
 }
 const demand=Math.min(40,Math.floor(t.pop/4)),fair=30000+Math.round(t.traffic*120+t.brand*55);
 let vacancies=0;
 for(const u of h.units){
  if(u.sold)continue;
  if(u.repair){if(--u.repair===0)u.condition=100;continue}
  if(u.rent||u.deposit){
   if(s.month%6===0)u.condition=Math.max(0,u.condition-1);
   if(u.end<=s.month){
    if(u.sold)continue;
    if(!u.rent||h.rate>fair*1.2||u.condition<45||occupancy(h).length>demand){
     if(live)transfer(id,-u.deposit,'보증금 반환');
     h.deposit-=u.deposit;u.rent=0;u.deposit=0;u.open=h.auto
    }else{u.end=s.month+(h.term||12);u.rent=h.rate}
   }
  }else if(!u.sold&&(h.auto||u.open)&&occupancy(h).length<demand&&(h.contract===2||h.rate<=fair*1.15)&&vacancies++<1+Math.floor((t.traffic+t.brand)/30)){
   u.rent=h.contract===2?0:h.rate;u.deposit=h.security;u.end=s.month+(h.term||12);u.open=false;h.deposit+=u.deposit;
   if(live)transfer(id,u.deposit,'신규 보증금')
  }
 }
 t.history.push([s.month,t.pop,occupancy(h).length,rent(h),t.traffic]);if(t.history.length>60)t.history.shift()
}
function audience(t){
 const roster=[...t.media,...values(t.startups||{})],ready=roster.filter(m=>!(m.wait>0));
 const pop=[.3,.35,.2].map(f=>Math.floor(t.pop*f));pop.push(t.pop-sum(pop));
 for(let m of ready){
  const q=100*m.budget/(m.budget+[500,240,120][m.j]*K);
  m.quality=.8*m.quality+.2*q;
  m.distributed=m.j===2?Math.min(m.print,Math.floor(m.print*.3+.7*t.mail)):0;
  m.fit=m.share.map(v=>.6+.006*v);
  m.scores=m.fit.map(v=>m.quality*v*(m.j===2?m.distributed/m.print:1)*(1-.5*m.fatigue));
 }
 for(let m of ready){
  const rivals=ready.filter(other=>other.j===m.j);
  m.groups=m.scores.map((v,i)=>Math.floor(pop[i]*v/(20+sum(rivals.map(r=>r.scores[i])))));
  let n=sum(m.groups);
  if(m.j===2&&n>m.distributed*1.5)m.groups=m.groups.map(g=>Math.floor(g*m.distributed*1.5/n));
  m.reach=sum(m.groups)
 }
 let budget=t.pop*60;
 for(let m of ready.sort((a,b)=>b.reach/b.price-a.reach/a.price)){
  const cap=Math.max(...m.fit)>=1.1?12000:8000;
  m.space=m.reach*[16,10,6][m.j];
  m.local=m.price<=cap?Math.min(Math.max(0,m.space-(m.ad?.count||0)),Math.floor(budget*1000/m.price)):0;
  budget-=Math.round(m.local*m.price/1000);
 }
 for(let m of roster)broadcast(t,m)
}
function broadcast(t,m){
 if(m.wait>0){m.wait--;return}
 const j=m.j,paid=m.owner!=='public',space=m.space;
 let placed=m.local;
 let own=0,earned=0;
 if(m.ad){
  let ad=m.ad;own=Math.min(space,ad.count);let due=Math.round(own*ad.price/1000);
  if(account(ad.id)&&ad.paid){if(ad.id!==m.owner){earned=due;transfer(ad.id,ad.paid-due,'광고 환불')}else transfer(ad.id,ad.paid,'내부거래 환불')}
  t.brand=Math.min(100,t.brand+20*Math.min(1,own/Math.max(1,t.pop)));
  note(m.name+' 광고 '+own+'회 제공 · '+(ad.count-own)+'회 미달');m.ad=null
 }
 placed=Math.min(placed,space-own);m.sales=Math.round(placed*m.price/1000)+earned;
 const subscription=j===2?Math.round(m.distributed*12):0;
 const expense=[350,160,90][j]*K+m.budget+(j===2?m.print*140:0);
 m.profit=m.sales+subscription-expense;
 if(paid)transfer(m.owner,m.profit,m.name+' 영업');
 m.history.push([s.month,m.reach,m.price,m.profit]);if(m.history.length>36)m.history.shift();
 m.fatigue=space?clamp(.5*(placed+own)/space+.5*Math.max(...m.share)/100,0,1):0;m.price=m.next
}
function corporate(x,kind){
 if(x.id!==local||account(local).bankrupt>=7)return '회사 권한 없음';
 if(x.tender)return '공개매수 진행 중';
 const publ=qty(x,'public')-held('public',x),old=x.price,adjust=v=>Math.max(10,10*Math.round(v/10));
 if(kind==='소각'){
  let n=Math.min(100,publ),pay=n*old;
  if(!n||n>=x.issued||available(local)<pay)return '소각 가능 물량 없음';
  transfer(local,-pay,'자사주 소각');transfer('public',pay,'주식 양도');x.issued-=n;x.holders.public-=n
 }else if(kind==='분할'){
  if(old<20||x.issued>5000000)return '분할 불가';
  for(let id in x.holders)x.holders[id]*=2;x.price=adjust(old/2);x.issued*=2
 }else if(kind==='병합'){
  let odd=Object.keys(x.holders).filter(id=>x.holders[id]%2);
  if(odd.length===x.issued||available(local)<old*odd.length||old>1e8)return '단주 정산 불가';
  for(let id of odd){transfer(local,-old,'단주 지급');transfer(isNaN(+id)?id:+id,old,'단주 정산');x.basis[id]=Math.floor((x.basis[id]||0)*(x.holders[id]-1)/x.holders[id])}
  for(let id in x.holders)x.holders[id]=Math.floor(x.holders[id]/2);x.price=old*2;x.issued=sum(values(x.holders))
 }else if(kind==='비상장화'){
  if(!values(x.holders).includes(x.issued))return '단일 주주 100% 필요';x.listed=false
 }else if(kind==='상장'){if(x.listed)return '이미 상장됨';x.listed=true}
 else return '잘못된 기업행사';
 s.orders=s.orders.filter(o=>o.stock!==x.id);control(x);note(kind+' 완료 · '+x.issued+'주');return kind+' 완료'
}
function propose(x,id,n,price){
 if(!x.listed||id===x.id||x.tender||n<=0||n>qty(x,'public')-held('public',x))return '청약 가능 수량 부족';
 let hold=n*price+fee(n*price);if(available(id)<hold)return '공개매수 가용액 부족';
 x.tender={id,n,price,hold,when:s.date+5};return '공개매수 5일간 접수'
}
function tenders(x){
 let a=x.tender;if(!a||s.date<a.when)return;
 delete x.tender;
 if(!account(a.id)||available(a.id)<a.hold||qty(x,'public')-held('public',x)<a.n||a.price<x.price)return note('공개매수 미달 · 예약 해제');
 transfer(a.id,-a.hold,'공개매수');transfer('public',a.n*a.price,'공개매수 응모');
 x.holders.public-=a.n;x.holders[a.id]=qty(x,a.id)+a.n;x.basis[a.id]=(x.basis[a.id]||0)+a.hold;control(x);note('공개매수 완료 '+a.n+'주')
}
function startup(t,j,id){
 if(t.startups?.[j]||!t.sites[j+1])return '매체 설립 부지 없음';
 const amount=[48000,22000,12000][j]*K;
 if(available(id)<amount)return '설립 자금 부족';
 transfer(id,-amount,mediaNames[j]+' 설립');
 t.startups??={};let clone=JSON.parse(JSON.stringify(t.media[j]));
 Object.assign(clone,{name:mediaNames[j]+' 신설',owner:id,cost:amount,quality:20,reach:0,sales:0,profit:0,history:[],ad:null,wait:3-j,price:8000,next:8000});
 t.startups[j]=clone;return (3-j)+'개월 후 개업'
}
function point(t,i){return t.sites[i]?.tile||0}
function order(x,id,buy,n,price,days=30){
 if(!x.listed||id===x.id||!account(id)||!Number.isInteger(n)||n<=0)return '주문 불가';
 let limit=price||Math.floor(x.price*115/1000)*10;
 if(limit<10||limit%10||limit*100<x.price*85||limit*100>x.price*115)return '호가 범위 초과';
 let o={id,stock:x.id,buy,left:n,limit,market:!price,done:0,until:s.date+days,seq:s.next++};
 if(buy&&available(id)<reserve(o))return '가용 자금 부족';
 if(!buy&&n>qty(x,id)-held(id,x))return '매도 가능 수량 부족';
 s.orders.push(o);return '주문 접수 '+n+'주'
}
function control(x){
 let who=Object.keys(x.holders).find(id=>id!=='public'&&qty(x,id)*2>x.issued);
 if(who)x.controller=who;else if(x.controller==='public'||qty(x,x.controller)*2<x.issued)x.controller=null
}
function match(x){
 let list=s.orders.filter(o=>o.stock===x.id&&(o.market||o.limit*100>=85*x.price&&o.limit*100<=115*x.price));
 let side=b=>list.filter(o=>o.buy===b).sort((a,c)=>+c.market-+a.market||(b?c.limit-a.limit:a.limit-c.limit)||a.seq-c.seq);
 let bids=side(true),asks=side(false);x.volume=0;
 while(bids.length&&asks.length){
  let a=bids[0],b=asks[0];if(!a.market&&!b.market&&a.limit<b.limit)break;
  let p=a.market?(b.market?x.price:b.limit):b.market?a.limit:a.seq<b.seq?a.limit:b.limit;
  let n=Math.min(a.left,b.left),v=n*p;
  if(a.id===b.id||a.id===local&&b.id==='personal'||b.id===local&&a.id==='personal'){
    (a.seq>b.seq?a:b).left=0;note('동일 실소유자 주문 취소')
  }else if(p>a.limit||balance(a.id)<v+fee(a.done+v)-fee(a.done)){a.left=0}
  else if(s.mode===1&&x.id===local&&b.id==='personal'&&(qty(x,'personal')-n)*2<=x.issued){b.left=0;note('보호 모드 지분 유지')}
  else{
   transfer(a.id,-v-fee(a.done+v)+fee(a.done),'주식 매입');transfer(b.id,v-fee(b.done+v)+fee(b.done),'주식 매도');
   let cost=Math.round((x.basis[b.id]||0)*n/qty(x,b.id));
   x.basis[b.id]=(x.basis[b.id]||0)-cost;x.basis[a.id]=(x.basis[a.id]||0)+v+fee(a.done+v)-fee(a.done);
   x.holders[a.id]=qty(x,a.id)+n;x.holders[b.id]-=n;
   x.price=p;x.volume+=n;a.left-=n;b.left-=n;a.done+=v;b.done+=v;
   if(a.id!=='public'||b.id!=='public')note(account(x.id).name+' '+n+'주 체결 '+fmt(p));
  }
  if(!a.left)bids.shift();if(!b.left)asks.shift()
 }
 s.orders=s.orders.filter(o=>o.stock!==x.id||o.left>0&&!o.market&&o.until>s.date);
 x.history.push([s.date,x.price,x.volume]);if(x.history.length>1800)x.history.shift();control(x)
}
function issue(x,n,p){
 let amount=n*p,cost=Math.ceil(amount/100);
 if(s.mode===1&&x.id===local&&qty(x,'personal')*2<=x.issued+n)return '보호 모드 지분 제한';
 if(available('public')<amount)return '청약 자금 부족';
 transfer('public',-amount,'증자 청약');transfer(x.id,amount-cost,'유상 증자');
 x.price=Math.max(10,Math.round((x.issued*x.price+amount-cost)/(x.issued+n)/10)*10);
 x.holders.public+=n;x.issued+=n;control(x);return '순조달 '+fmt(amount-cost)
}
function dividend(x,amount){
 if(available(x.id)<x.issued*amount)return '배당 자금 부족';
 transfer(x.id,-x.issued*amount,'배당 지급 보류');
 for(let key of Object.keys(x.holders))if(x.holders[key])s.dividends.push({to:isNaN(+key)?key:+key,from:x.id,value:x.holders[key]*amount,when:s.date+5});
 x.price=Math.max(10,x.price-amount);
 return '기준일 확정 · 5일 뒤 지급'
}
function day(date,month){
 if(!active()||date===s.date)return;
 s.date=date;
 for(let k in s.stations)if(s.stations[k].missing)delete s.stations[k];
 for(let p of [...s.pending])if(p.when<=date){s.pending.splice(s.pending.indexOf(p),1);settle(p)}
 for(let d of s.dividends)if(d.when<=date&&account(d.to))transfer(d.to,d.value,'배당 수입');
 s.dividends=s.dividends.filter(d=>d.when>date);
 for(let o of [...s.orders].reverse())if(o.buy&&available(o.id)<0)s.orders.splice(s.orders.indexOf(o),1);
 for(let x of values(s.listings)){
  tenders(x);
  if(!x.listed)continue;
  if(s.orders.some(o=>o.stock===x.id&&o.id!=='public')){
   const bid=s.orders.find(o=>o.stock===x.id&&o.id!=='public');
   let n=bid.buy?Math.min(40,qty(x,'public')-held('public',x)):40;
   if(n>0)order(x,'public',!bid.buy,n,x.price,1)
  }
  match(x)
 }
 if(!month)return;
 s.month++;
 let regions=values(s.towns);
 for(let t of regions){
  let a=t.sites[0]||t;t.mail=0;t.traffic=0;
  for(let st of values(s.stations))if(st.town===t.id){
   const d=Math.abs(st.x-a.x)+Math.abs(st.y-a.y);
   st.last=st.visits;t.mail+=st.mail;
   st.score=d<=10?commute(d,st.visits):0; t.traffic=Math.max(t.traffic,st.score);
   st.visits=0;st.mail=0
  }
  t.recent??=[];t.recent.push(t.traffic);if(t.recent.length>3)t.recent.shift();
  t.traffic=Math.round(sum(t.recent)*100/3)/100;
  t.brand*=.9;housing(t);audience(t);
  if(t.home.offer&&t.home.offer.until<s.date)t.home.offer=null
 }
 for(let c of values(s.companies)){
  if(!c.ai||c.bankrupt||!regions.length)continue;
  let t=regions[(c.id+s.month)%regions.length];
  if(s.month%6===0&&t.home.owner==='public'&&available(c.id)>150000*K)bid(t,c.id,0);
  if(s.month%3===0){let m=t.media[(s.month+c.id)%3];if(m.owner==='public'&&available(c.id)>2*m.cost)tradeMedia(m,c.id)}
  let x=s.listings[local];if(x&&available(c.id)>50000*K&&s.month%2===0)order(x,c.id,true,20,x.price)
 }
}
function tradeMedia(m,id){
 if(m.wait>0)return '개업 준비 중';
 if(owns(m,id)){
  if(available('public')<m.cost)return '매수자 자금 부족';
  transfer(id,Math.floor(.99*m.cost),'매체 양도');transfer('public',-m.cost,'매체 매입');m.owner='public';return '매각 완료'
 }
 if(m.owner!=='public'||available(id)<m.cost)return '거래 불가';
 transfer(id,-m.cost,'매체 인수');transfer('public',m.cost,'매체 양도');m.owner=id;return '인수 완료'
}
function campaign(m,id){
 if(m.wait>0)return '개업 준비 중';
 if(m.ad)return '이미 집행 예약됨';
 const paid=owns(m,id)?0:10*m.price;
 if(available(id)<paid)return '선납 자금 부족';
 transfer(id,-paid,'광고 선납');m.ad={id,paid,count:10000,price:m.price};return '광고 1만 회 예약'
}
function prepare(){
 if(!active()){bytes=null;return 0}
 bytes=new TextEncoder().encode(JSON.stringify(s));return bytes.length
}
function load(str){
 if(!str){reset(false);return 1}
 try{
  if(str.length>20000000)return 0;
  let n=JSON.parse(str);if(n.version!==1||![1,2].includes(n.mode)||!Number.isSafeInteger(n.date))return 0;
  for(let key of ['pending','orders','dividends','ledger','events'])if(!Array.isArray(n[key]))return 0;
  for(let c of values(n.companies))if(!Number.isSafeInteger(c.due)||!Number.isSafeInteger(c.cash))return 0;
  for(let t of values(n.towns))if(t.home.units.length!==40||t.home.deposit!==sum(t.home.units.map(u=>u.deposit))||t.media.length!==3||t.sites.length>4)return 0;
  for(let x of values(n.listings))if(x.issued!==sum(values(x.holders))||x.price<=0)return 0;
  for(let o of n.orders)if(!n.listings[o.stock]||o.left<=0||!Number.isSafeInteger(o.left))return 0;
  reset(false);s=n;for(let t of values(s.towns))t.sites.forEach((p,i)=>links[p.tile]=[t.id,i+1]);return 1
 }catch{return 0}
}
// Controls are drawn by the game's WWT_EMPTY cells, never by a DOM overlay.
const height=k=>[1,6,4,6,6,2,3,3,3,4][k]||0;
function build(k,id){
 const key=k+':'+id, u=ui[key]??={corporate:'증자',town:0,index:0,m:0,rate:30000,loan:40000*K,unit:30,size:100,price:10000,individual:true,slot:0,offer:112000*K,what:0,stock:0};
 const result=[],button=(label,fn)=>({label:'+'+label,fn}),line=(...cells)=>result.push(cells.map(v=>typeof v==='string'?{label:v}:v));
 const cycle=(name,field,arr)=>button(name,()=>{u[field]=(arr.indexOf(u[field])+1)%arr.length;u[field]=arr[u[field]]});
 const action=(name,fn)=>button(name,()=>{pending={key,name,fn,until:s.date+2}});
 if(!k){line(button('도시 경제   '+['사용 안 함','표준 · 지분 보호','경쟁'][pref],()=>{pref=(pref+1)%3}));return result}
 if(!active())return result;
 let regions=values(s.towns),stocks=values(s.listings),st=s.stations[id];
 let t=k===1?s.towns[id]:k===5?s.towns[st?.town]:regions[u.town%regions.length];
 if(!t||!account(local)){line(k===5?'주변 도시 정보 없음':'첫 경제일에 자료가 갱신됩니다');return result}
 let h=t.home,unit=h.units[u.unit],loc=t.sites[0],c=account(local),roster=k===9?t.media:[...t.media,...values(t.startups||{})],m=roster[u.m]||t.media[0];
 let x=k===3?s.listings[id]:stocks[u.stock%stocks.length];
 const nextTown=button(t.name+' >',()=>{u.town=(u.town+1)%regions.length;u.m=0});
 const at=(i=0)=>button('위치',()=>{camera=t.sites[i]?.tile||loc?.tile||0;return camera?'지도 이동':'건물 부지 없음'});
 const free='가용 '+fmt(available(local));
 const homeTitle='아파트 '+occupancy(h).length+'/40 · 교통 '+t.traffic;
 const own=owns(h);
 if(k===1){
  line(homeTitle,at());
  if(!own){
   const q=quote(h,u.loan),p=s.pending.find(v=>v.town===id);
   line('매물 '+fmt(h.ask)+' · 월 순익 '+fmt(noi(h)));
   line('승계 '+fmt(h.deposit)+' · 준비 '+fmt(h.deposit/5));
   line(button('대출 −',()=>{u.loan=Math.max(0,u.loan-4000*K)}),fmt(u.loan),button('＋',()=>{u.loan=Math.min(60000*K,u.loan+4000*K)}));
   line('상환 '+q.ratio+'배 · 필요 '+fmt(q.hold));
   if(p&&p.id!==local)line('다른 회사 계약 중');
   else if(p)line('잔금 예약 '+fmt(p.hold),button('취소',()=>{s.pending=s.pending.filter(v=>v!==p)}));
   else if(h.sold)line('개별 분양 중 · 일괄 거래 제한');
   else if(h.owner!=='public')line('보유 '+account(h.owner).name);
   else if(q.why||available(local)<q.hold)line('!'+(q.why||'가용 잔액 부족'));
   else line(free,action('매입',()=>bid(t,local,u.loan)))
  }else{
   const r=h.offer&&h.offer.until>=s.date?h.offer:null;
   line('월세 '+fmt(rent(h))+' · 담보 '+fmt(h.loan)+' · 연체 '+h.late);
   line(button('<',()=>{u.unit=(u.unit+39)%40}),(Math.floor(u.unit/10)+1)*100+u.unit%10+1+'호 '+(unit.sold?'분양 완료':unit.rent||unit.deposit?'임대 '+fmt(unit.rent):unit.repair?'수리 중':unit.open?'모집 중':'공실'),button('>',()=>{u.unit=(u.unit+1)%40}));
   line(cycle('월세 '+fmt(u.rate||h.rate),'rate',[30000,33000,27000,36000]),button('갱신가 적용',()=>{h.rate=u.rate||30000;return '갱신 때 '+fmt(h.rate)}),button(h.auto?'자동 켬':'수동',()=>{h.auto=!h.auto}));
   if(unit.sold)line('외부 소유 · 토지 2.5%');
   else if(unit.rent||unit.deposit)line('만기 '+unit.end+'월 · 보증금 '+fmt(unit.deposit)+' · 상태 '+unit.condition);
   else if(unit.repair)line('남은 공사 '+unit.repair+'개월');
   else line(button(unit.open?'모집 중단':'모집',()=>{unit.open=!unit.open}),action('수리 200',()=>{if(unit.rent||unit.deposit||unit.sold||unit.repair||available(local)<200*K)return '수리 불가';unit.open=false;unit.repair=1;transfer(local,-200*K,'수리비');return '수리 시작'}),h.loan?'담보 있음':action('분양 '+fmt(Math.floor(h.ask/40)),()=>parcel(t,local,u.unit)));
   if(u.lease||h.sold)line(button('보증 '+fmt(h.security),()=>terms(h)),button((h.term||12)+'개월',()=>{h.term=h.term===6?12:h.term===24?6:24}),h.sold?'지분 '+h.land/100+'%':button('매각 조건',()=>{u.lease=false}));
   else if(r)line(action('매각 '+fmt(r.price),()=>sell(t,local,r.price)),button('거절',()=>{h.offer=null}));
   else line(cycle('희망 '+fmt(u.offer),'offer',[112000*K,90000*K,100000*K]),button('매도 등록',()=>{
    let offered=Math.min(u.offer,Math.round(h.ask*(.96+Math.min(.16,(s.month-h.since)/75)+t.traffic/1000)));
    h.offer={price:offered,until:s.date+30};note(t.name+' 인수 제안 '+fmt(offered));return '30일간 유효'
   }),button('계약 조건',()=>{u.lease=true}))
  }
 }else if(k===2){
  const a=account(id);if(!a)return result;
  line('보류 '+fmt(frozen(id))+' · 가용 '+fmt(available(id)));
  let history=s.ledger.filter(r=>r[2]===id),entry=history[u.index%history.length];
  line(entry?'#'+entry[0]+' '+entry[4]+' '+fmt(entry[3]):'확장 거래 없음',button('이전',()=>{u.index++}));
  if(+id===local&&x){let z=s.listings[local];
   line(a.lastSale?'순수령 '+fmt(a.lastSale.cash)+' · 처분 '+fmt(a.lastSale.gain):'발행 '+z.issued+'주 · 지분 '+pc(qty(z,'personal'),z.issued));
   let op=u.corporate;
   line(cycle(op+' >','corporate',['증자','배당','소각','분할','병합','비상장화','상장']),action(({증자:'2천 주 × 9',배당:'주당 0.1',소각:'최대 100주',분할:'1 → 2',병합:'2 → 1'})[op]||op,()=>op==='증자'?issue(z,2000,9000):op==='배당'?dividend(z,100):corporate(z,op)))}
 }else if(k===3&&x){
  let who=u.individual?'personal':local,shares=qty(x,who);
  let open=s.orders.filter(o=>o.id===who&&o.stock===x.id);
  line('주가 '+fmt(x.price)+' · 보유 '+shares+'주 '+pc(shares,x.issued));
  line(button(u.individual?'개인':'회사',()=>{u.individual=!u.individual}), '가용 '+fmt(available(who)));
  line(cycle(u.size+'주','size',[100,500,1000,10,40,1]),cycle(u.price?'지정 '+fmt(u.price):'시장가','price',[10000,11000,9000,0]));
  let amount=u.size*(u.price||Math.floor(x.price*1.15/10)*10);
  line('매수 한도 '+fmt(amount+fee(amount))+' · 비용 '+fmt(fee(amount)));
  if(who===x.id)line('자기 회사 거래는 개인 선택');
  else line(action('매수',()=>order(x,who,true,u.size,u.price)),action('매도',()=>order(x,who,false,u.size,u.price)),x.tender?'청약 중':action('공개매수',()=>propose(x,who,u.size,u.price||x.price)));
  line('미체결 '+sum(open.map(o=>o.left))+'주',button('잔량 취소',()=>{s.orders=s.orders.filter(o=>!open.includes(o));return '예약 해제'}))
 }else if(k===4||k===9){
  line(nextTown,cycle(m.name+' >','m',roster.map((_,i)=>i)),at(m.j+1));
  line(button(u.group?'통근 '+(m.groups?.[0]||0)+' · 가족 '+(m.groups?.[1]||0)+' · 상업 '+(m.groups?.[2]||0)+' · 기타 '+(m.groups?.[3]||0):'도달 '+m.reach+'명 · 품질 '+m.quality.toFixed(1)+' · 손익 '+fmt(m.profit),()=>{u.group=!u.group}));
  if(k===9){
   const a=t.startups?.[m.j];
   line('설립비 '+fmt([48000,22000,12000][m.j]*K)+' · 준비 '+(3-m.j)+'개월');
   line(a?a.wait?'개업까지 '+a.wait+'개월':'신설 매체 영업 중':action('신규 설립',()=>startup(t,m.j,local)),m.owner==='public'?action('인수 '+fmt(m.cost),()=>tradeMedia(m,local)):'기존 매체 운영 중')
  }else if(owns(m)){
   line('현재 단가 '+fmt(m.price),button('다음 '+fmt(m.next),()=>{m.next=m.next===8000?10000:m.next===10000?6000:8000}));
   line(button('제작비 '+fmt(m.budget),()=>{m.budget=m.budget>=480*K?60*K:m.budget*2}),action('매각',()=>tradeMedia(m,local)));
   if(k===4){
    const genres=[['보도','드라마','운동','교양'],['교통','음악','시사','지역'],['지역','경제','문화','체육']][m.j];
    line(...genres.map((v,i)=>button(v+' '+m.share[i],()=>{let j=(i+1)%4;if(m.share[j]<5)return '다음 칸 비중 부족';m.share[i]+=5;m.share[j]-=5})));
    line(button('균등 편성',()=>{m.share=[25,25,25,25]}),m.j===2?button('인쇄 '+m.print,()=>{m.print=m.print>=4000?500:m.print*2}):'매출 '+fmt(m.sales),button('자사 광고',()=>campaign(m,local)))
   }
  }else{
   line('광고 단가 '+fmt(m.price)+' · 매출 '+fmt(m.sales));
   line(m.owner==='public'?action('인수 '+fmt(m.cost),()=>tradeMedia(m,local)):'소유 '+account(m.owner).name,action('광고 1만 회',()=>campaign(m,local)));
   if(k===4){line('품질 예산 '+fmt(m.budget)+' · 다음 단가 '+fmt(m.next));line('인지도 '+t.brand.toFixed(1)+' · 우편 '+t.mail)}
  }
 }else if(k===5){
  line(t.name+' · 지난달 하차 '+(st?.last||0)+'건');
  line(homeTitle,at())
 }else if(k===6){
  line(nextTown,homeTitle,at());line('입주율 '+pc(occupancy(h).length,40)+' · 월 순익 '+fmt(noi(h)));
  line('인구 '+t.pop+' · 공급 차이 '+(t.pop?((40/Math.max(1,Math.floor(t.pop/4))-1)*100).toFixed(1)+'%':'—'))
 }else if(k===7){
  let ev=s.events[u.index%s.events.length];
  line(ev?'경제일 '+ev[0]:'경제 기록 없음',button('이전',()=>{u.index++}));line(ev?ev[1]:'—');line('잔금 '+s.pending.length+'건 · 주문 '+s.orders.length+'건')
 }else if(k===8&&x){
  line(button(account(x.id).name+' >',()=>{u.stock++}),'시가총액 '+fmt(x.issued*x.price));
  line('주가 '+fmt(x.price)+' · 거래량 '+x.volume);
  line('30일 '+fmt(x.history.at(-30)?.[1]??x.price)+' · 발행 '+x.issued+'주')
 }
 if(pending?.key===key){
  let p=pending;
  result[result.length-1]=[{label:'!'+p.name},button('확정',()=>{pending=null;return p.until<s.date?'견적 만료':p.fn()}),button('취소',()=>{pending=null})];
 }else if(u.msg&&u.until>=s.date)result[0]=[button(u.msg,()=>{u.msg=null})];
 return result
}
function rows(k,id){
 let data=build(k,id);rendered[k+':'+id]=data;
 return data.map(r=>r.map(c=>c.label).join('|')).join('\n')
}
function click(k,id,row,x){
 const key=k+':'+id,prev=rendered[key]?.[row],r=build(k,id)[row];if(!r||!prev)return;
 let i=Math.floor(x*r.length/10000),target=r[i];
 if(!target?.fn||target.label!==prev[i]?.label)return;
 if(pending&&(pending.key!==key||!['+확정','+취소'].includes(target.label)))pending=null;
 let msg=target.fn();if(typeof msg==='string')Object.assign(ui[key],{msg,until:s.date+8});
}
const City={scan:()=>{for(let st of values(s.stations))st.missing=true},images:[],height,rows,click,load,prepare,copy:(heap,p)=>heap.set(bytes,p),active,reset,start:()=>{armed=pref},initial:()=>s.date<0,player:id=>{local=id},town,company,site,day,drop,station,deliver,charge,
 hold:id=>active()?Math.min(2e9,Math.ceil(frozen(id)/K)):0,focus:()=>{let n=camera;camera=0;return n},
 art:(tile,id)=>active()&&links[tile]?.[0]===id?links[tile][1]:0};
root.City=City;
if(typeof module!=='undefined'&&module.exports)module.exports={City,model:()=>s,order,issue,dividend,match,bid,available,sale,quote,sell,rent,tradeMedia,campaign,transfer,fee,frozen,noi,control,parcel,commute,terms,corporate,propose,startup};
})(globalThis);
