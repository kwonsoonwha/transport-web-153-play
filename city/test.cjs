// GPL-2.0-only. Run with Node 22+
const assert=require("node:assert/strict"),e=require('./city.js'),C=e.City;
function init(mode=1){
 C.reset(false);C.player(0);
 for(let i=0;i<3;i++){
   C.rows(0,0);
   if(C.rows(0,0).includes(['사용 안 함','표준','경쟁'][mode]))break;
   C.click(0,0,0,10)
 }
 C.start();C.reset(true);assert.equal(C.active(),mode!==0);if(!mode)return;
 C.company(0,80000,0,0,'새길',0);C.town(0,5,5,30000,'대구');for(let i=0;i<4;i++)C.site(0,i+5,5,5+i);
 C.day(0,false);return e.model()
}
function save(){let buf=Buffer.alloc(C.prepare());C.copy(buf,0);return buf.toString()}
init(0);assert(!C.prepare());assert.equal(C.art(5,0),0);
let s=init(),t=s.towns[0],h=t.home;
assert.equal(C.art(5,0),1);assert.equal(C.art(5,1),0);
assert(e.quote(h,40000000).why);assert.equal(e.quote(h,36000000).hold,61200000);
assert.equal(e.bid(t,0,36000000),'다음 경제일 잔금');assert.equal(C.hold(0),61200);C.day(1,false);assert.equal(C.charge(0),60000);assert.equal(C.hold(0),1200);assert.equal(C.charge(0),0);
let total=0;for(let m=1;m<=12;m++){C.day(m*30,true);total-=C.charge(0);let before=save();C.day(m*30,true);assert.equal(before,save())}
assert.equal(h.loan,32400000);assert.equal(h.interest,1717500);assert.equal(h.acc,5482500);
assert.deepEqual(e.sale(h,112000000),{cash:72480000,gain:8880000,total:14362500});
assert.equal(e.sale(h,90000000).total,-7417500);
assert.equal(e.sale(h,112000000,20000).gain,8880000);
let snap=save();for(let j=0;j<3;j++){assert.equal(C.load(snap),1);assert.equal(save(),snap)}
assert.equal(C.load('{"version":8}'),0);assert.equal(save(),snap);
assert.equal(C.load('{'),0);assert.equal(save(),snap);
s=init();t=s.towns[0];h=t.home;h.rate=33000;C.day(2,true);assert.equal(e.rent(h),924000);
s=init();t=s.towns[0];h=t.home;e.bid(t,0,36000000);C.day(1,false);h.units[30].open=true;C.day(2,true);assert.equal(e.rent(h),930000);assert.equal(h.deposit,6200000);
s=init();let x=s.listings[0];e.order(x,'personal',true,100,10000);e.order(x,'public',false,40,10000);e.match(x);
assert.equal(s.people.personal.cash,1599200);assert.equal(e.frozen('personal'),601200);assert.equal(s.orders[0].left,60);
s.orders=[];assert.equal(e.available('personal'),1599200);
s=init(2);x=s.listings[0];e.issue(x,2000,9000);assert.equal(x.issued,12000);assert.equal(s.companies[0].cash,97820000);assert.equal(x.controller,null);
s=init();C.station(3,0,5,5);C.day(1,true);assert.equal(s.towns[0].traffic,0);C.deliver(3,0,40,0,5,5);C.day(2,true);assert(s.towns[0].traffic>0);
for(let k=1;k<10;k++){let before=save();C.rows(k,k===5?3:0);assert.equal(before,save())}
let m=s.towns[0].media[2];e.tradeMedia(m,0);let prev=m.quality;m.budget=240000;m.next=10000;e.campaign(m,0);C.day(3,true);assert(m.quality>prev);assert.equal(m.price,10000);assert.equal(m.ad,null);
assert.equal(e.commute(4,15,2,.8).toFixed(2),'59.27');
assert.equal((e.commute(4,15,2,.8)/3).toFixed(2),'19.76');
C.scan();C.day(4,true);assert(!s.stations[3]);
s=init();t=s.towns[0];h=t.home;e.bid(t,0,0);C.day(1,false);assert.equal(h.owner,'public');
C.company(0,180000,0,0,'새길',0);e.bid(t,0,0);C.day(2,false);assert.equal(h.owner,0);
e.terms(h);e.terms(h);h.term=6;h.units[30].open=true;C.day(3,true);assert.equal(h.units[30].rent,0);assert.equal(h.deposit,8000000);
for(let j=4;j<=9;j++)C.day(j,true);assert.equal(h.deposit,6000000);assert.equal(e.rent(h),900000);
let basis=h.basis;e.parcel(t,0,30);assert.equal(h.land+h.units[30].land,10000);assert.equal(h.basis+h.units[30].basis,basis);assert.match(e.sell(t,0,90000000),/없음/);
s=init();t=s.towns[0];assert.match(e.startup(t,2,0),/1개월/);C.day(1,true);assert.equal(t.startups[2].wait,0);assert.equal(C.load(save()),1);assert.match(C.rows(4,0),/TV/);
s=init();x=s.listings[0];assert.match(e.propose(x,'personal',100,10000),/접수/);assert.equal(e.frozen('personal'),1002000);
C.day(5,false);assert.equal(x.holders.personal,5300);assert.equal(e.frozen('personal'),0);
for(let kind of ['분할','병합','소각']){e.corporate(x,kind);assert.equal(x.issued,x.holders.personal+x.holders.public)}
assert.equal(x.issued,9900);assert.equal(e.order(x,'personal',true,500,10000),'가용 자금 부족');
for(let n of [4999,5000,5001,5000,4999]){x.holders.personal=n;x.holders.public=10000-n;x.issued=10000;if(n===4999)x.controller=null;e.control(x);assert(n===5000||!!x.controller===(n>5000))}
s=init();x=s.listings[0];e.order(x,'personal',true,50,0);e.match(x);assert.equal(e.frozen('personal'),0);
s=init();t=s.towns[0];C.deliver(1,0,429,1,5,6);C.day(31,true);
assert.equal(t.media[2].distributed,600);assert(t.media[2].reach<=900);
e.startup(t,1,0);for(let i=2;i<8;i++)C.day(31*i,true);
assert(t.media[1].reach+t.startups[1].reach<=t.pop);
assert.equal(t.media[1].reach,t.media[1].groups.reduce((a,b)=>a+b));
s=init();for(let i=1;i<125;i++){C.town(i,i,i,20000,'도시'+i);if(i<8)C.company(i,100000,1,0,'AI'+i,0)}
let ms=[];for(let i=1;i<=3600;i++){
 let st=performance.now();C.day(i,i%30===0);
 if(i%30===0){ms.push(performance.now()-st);for(let stock of Object.values(s.listings))assert.equal(Object.values(stock.holders).reduce((x,y)=>x+y,0),stock.issued)}
}
assert.equal(s.month,120);let sz=C.prepare();assert(sz<20000000);console.log('PASS: cash, lending, contracts, offers, shares, media, transport, restore, 120 months, 5000 units. bytes',sz,'model p95 ms',ms.sort((a,b)=>a-b)[113]);
