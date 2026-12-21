// OpenTTD city investments, GPL-2.0-only, 2026-12-20.
// Money is integer thousandths of a base currency unit. Engine posts are whole units, remainder carried.
(function(root){
"use strict";
const K=1000, clamp=(v,l,h)=>Math.min(h,Math.max(l,v)), sum=a=>a.reduce((x,y)=>x+y,0), values=Object.values;
const fmt=x=>(x/K).toLocaleString('en-US',{maximumFractionDigits:3}), pc=(x,y)=>y?(100*x/y).toFixed(1)+'%':'—';
function stakePercent(n,total,digits=1){
 if(!total)return '—';
 const raw=100*n/total;
 for(const threshold of [50,75,100]){
  if(raw!==threshold&&Math.abs(raw-threshold)<.05){
   const precise=raw.toFixed(3);
   return Number(precise)===threshold?(raw<threshold?'<':'>')+threshold+'%':precise+'%'
  }
 }
 return raw.toFixed(digits)+'%'
}
const fee=x=>Math.ceil(x/500), mediaNames=['TV','라디오','신문'], costs=[25000,12000,15000];
let located=0;
let requested=false,hit=[],defaultCount=8,armedCount=8;
let s, local=0, pref=2, armed=0, ui, camera=0, bytes, links={}, rendered={}, pending=null;
const blank=mode=>({version:1,mode,date:-1,month:0,seq:0,people:{public:{cash:500000*K},personal:{cash:2000*K}},companies:{},towns:{},stations:{},listings:{},orders:[],ledger:[],events:[],pending:[],dividends:[],next:1});
// Rival branches use the engine's completed 1x1 house survey, never the camera.

// Only completed, one-tile sites reported by the engine may become districts.
const surveys=new Map();
const attractions=[14,17,18,19,20,21,25,26,5,11,27];
const casino=t=>values(t.lots||{}).find(a=>a.work?a.project===12:a.built===12||a.business?.name==='카지노');
const district=t=>values(t.lots||{}).find(a=>a.tourism);
function fishingLot(t){
 let fallback;
 for(const a of values(t.lots||{})){
  if(a.work||a.industry||a.shop?.length||a.built!==27&&a.business?.name!=='낚시터')continue;
  if(a.connected)return a;
  fallback??=a
 }
 return fallback
}
const specialLot=a=>a.tourism||a.needsRoad||a.built===12||a.work&&a.project===12;
function zoneTown(t){
 const sites=surveys.get(t.id),walk=root.City?.walk;
 if(!sites||!walk?.access||!walk.ready())return;
 const access=walk.access(t.x,t.y);
 const free=[...sites].filter(([tile])=>walk.house(tile)&&!offices.has(tile)&&!links[tile]&&!t.lots?.[tile]&&ui.asset?.tile!==tile);
 // A town can replace its 1x1 house under an operating business. Do not
 // leave an inaccessible paid property collecting money or blocking a slot.
 for(const a of values(t.lots||{})){
  if(!specialLot(a))continue;
  if(!sites.has(a.tile)&&!walk.house(a.tile)){
   if(a.owner==='public'&&!a.work){delete t.lots[a.tile];continue}
   if(free.length){
    free.sort((p,q)=>Number(access.has(q[0]))-Number(access.has(p[0]))||p[1]-q[1]);
    const old=a.tile;delete t.lots[old];a.tile=free.shift()[0];t.lots[a.tile]=a;
    if(ui.asset?.tile===old){ui.asset.tile=a.tile;ui.asset.ask=null}
    note(t.name+' 도시 정비 · '+old+'번지 사업장 이전 → '+a.tile+'번지')
   }else if(!a.needsRoad&&!a.tourism){a.needsRoad=true;a.tempClosure=true}
  }
  if(a.tempClosure&&walk.house(a.tile)){delete a.needsRoad;delete a.tempClosure}
  if(a.tourism||a.needsRoad)a.connected=walk.house(a.tile)&&access.has(a.tile)
 }
 if(!district(t)&&free.length){
  free.sort((a,b)=>Number(access.has(a[0]))-Number(access.has(b[0]))||b[1]-a[1]);
  const [tile]=free.shift();Object.assign(lot(t,tile),{tourism:true,design:45,connected:access.has(tile),auto:false})
 }
 if(!casino(t)&&free.length){
  const [tile]=free.sort((a,b)=>a[1]-b[1]).shift(),a=lot(t,tile);
  Object.assign(a,{built:12,auto:false});operator(t,a)
 }
 // Keep private lots and active works intact. Prefer a road-served site near the harbour.
 if(!fishingLot(t)&&!values(t.lots||{}).some(a=>a.work&&a.project===27)){
  const port=t.council?.dock||t.council?.port,w=walk.mapWidth?.();
  const distance=([tile,d])=>port&&w?Math.abs(tile%w-port%w)+Math.abs(Math.floor(tile/w)-Math.floor(port/w)):d;
  const site=free.filter(([tile])=>access.has(tile)).sort((a,b)=>distance(a)-distance(b)||a[0]-b[0])[0];
  if(site){
   const a=lot(t,site[0]);
   Object.assign(a,{built:27,auto:false,needsRoad:true,connected:true});operator(t,a)
  }
 }
}
function roadRequired(a,i){return a.tourism||[14,17,18,19,20,21,25,26,27].includes(i)}
function linked(t,a){return !!root.City?.walk?.access?.(t.x,t.y).has(a.tile)}
const rivalSites=(()=>{
 const candidates=new Map(),monthly=new Map(),locations=new Map();
 const shared=new Map(),pendingTiles=new Map(),seen=new Set();let scanning=false;
 let count=0,changed=true,serial=-1,surveyed=false;
 function scan(){surveys.clear();scanning=true;seen.clear();pendingTiles.clear();for(const x of values(s?.listings||{})){const b=x.branch;if(!b)continue;if(!pendingTiles.has(b.town))pendingTiles.set(b.town,new Set());pendingTiles.get(b.town).add(b.tile)}candidates.clear();shared.clear();count=0;changed=true;surveyed=false}
 function reset(){scan();scanning=false;serial=-1;monthly.clear();locations.clear()}
 function begin(t){
  if(scanning&&root.City?.walk?.access&&t.sites.length){
   locations.set(t.id,{missing:new Set(t.sites.map(p=>p.tile)),free:[]});
   if(!pendingTiles.has(t.id))pendingTiles.set(t.id,new Set());
   for(const p of t.sites)pendingTiles.get(t.id).add(p.tile)
  }
  // Keep scanning for bases already owned even after the rival pool fills.
  for(const a of values(t.lots||{}))if(specialLot(a)){
   if(!pendingTiles.has(t.id))pendingTiles.set(t.id,new Set());
   pendingTiles.get(t.id).add(a.tile)
  }
  // Stop collecting once there is room for all rivals plus reserve sites.
  if(!active()||count>=60&&!pendingTiles.has(t.id))return +(t.sites.length<4);
  if(!candidates.has(t.id))candidates.set(t.id,new Set());
  return 1
 }
 function observe(t,tile){
  const check=locations.get(t.id);
  if(check)check.missing.delete(tile);
  if(pendingTiles.get(t.id)?.delete(tile))seen.add(tile);
  if(links[tile]?.[0]===t.id)shared.set(tile,t.id);
  const pool=candidates.get(t.id);
  if(!pool)return +(t.sites.length<4);
  const a=t.lots?.[tile];
  if(check?.missing.size&&check.free.length<8&&!a&&!links[tile]&&ui.asset?.tile!==tile)check.free.push(tile);
  if(count<60&&pool.size<24&&!links[tile]&&!offices.has(tile)&&!pool.has(tile)&&(!a||a.owner==='public'&&!specialLot(a)&&!a.bank&&!a.business&&!a.work&&!a.shop?.length&&!a.industry&&!a.lease)){
   pool.add(tile);count++
  }
  return +(t.sites.length<4||count<60&&pool.size<24||!!pendingTiles.get(t.id)?.size)
 }
 function relocate(){
  // The engine reports only completed one-tile houses belonging to this town.
  // Keep each slot's lease, staff and finances while changing its address.
  for(const [id,{missing,free}] of locations){
   const t=s.towns[id],width=root.City.walk?.mapWidth?.();if(!t||!width)continue;
   for(const [i,p] of t.sites.entries()){
    if(!missing.has(p.tile))continue;
    const next=free.find(n=>!links[n]&&!t.lots?.[n]&&!offices.has(n));
    if(!next)continue;
    const old=p.tile;delete links[old];shared.delete(old);
    Object.assign(p,{tile:next,x:next%width,y:Math.floor(next/width)});
    links[next]=[id,i+1];shared.set(next,id);candidates.get(id)?.delete(next);
    for(const x of external())if(x.branch?.tenant&&x.branch.tile===old){
     x.branch.tile=next;seen.add(next)
    }
    if(ui.asset?.townId===id&&ui.asset.tile===old){
     ui.asset.tile=next;ui.asset.ask=null;ui.asset.msg='도시 정비로 이전했습니다';assetHits=[]
    }
    note(t.name+' '+(i?t.media[i-1].name:'아파트')+' 이전 · '+old+'번지 → '+next+'번지')
   }
  }
  locations.clear()
 }
 function allocate(complete=false){
  if(complete){
   surveyed=true;
   if(scanning)for(const x of external()){
    const b=x.branch;if(!b||seen.has(b.tile))continue;
    const lots=s.towns[b.town]?.lots;
    if(!b.tenant&&lots?.[b.tile]?.owner===x.id)delete lots[b.tile];
    delete x.branch
   }
   scanning=false
  }
  if(!surveyed||!active()||!changed&&serial===s.serial)return;
  changed=false;serial=s.serial;
  const towns=[...candidates.keys()].filter(id=>candidates.get(id).size);
  const offices=[...shared.keys()];
  for(const x of external()){
   if(account(x.id)?.bankrupt&&x.branch)continue;
   const b=x.branch;
   if(b&&!b.tenant&&s.towns[b.town]?.lots?.[b.tile]?.owner===x.id)continue;
   const seed=Number(x.id.slice(6))||0;
   let bought=false;
   for(let j=0;j<towns.length&&!bought;j++)bought=acquire(x,towns[(j+seed)%towns.length]);
   if(bought||b?.tenant&&shared.has(b.tile))continue;
   if(offices.length){
    const tile=offices[seed%offices.length];
    x.branch={town:shared.get(tile),tile,tenant:true};
    bulletin(x,s.towns[x.branch.town].name+' '+tile+'번지 사무실 임차')
   }else if(b?.tenant)delete x.branch;
  }
 }
 // Small maps can have no free buildings after the four special properties.
 // A tenant pays the actual landlord but never acquires the underlying tile.
 function operate(t,levy){
  for(const [i,p] of t.sites.entries()){
   if(!shared.has(p.tile))continue;
   const building=i?t.media[i-1]:t.home;
   for(const x of external()){
    const b=x.branch;
    if(!b?.tenant||b.town!==t.id||b.tile!==p.tile)continue;
    const landlord=building.owner;
    const rent=landlord===x.id?0:(4+Math.min(12,Math.floor(t.pop/1000)))*K;
    const demand=Math.min(60000,Math.round(t.pop*(2+x.series%3)+t.traffic*160+t.mail*20));
    const sales=Math.max(0,Math.min(available('public'),demand));
    const wages=3*K;
    transfer('public',wages-sales,'지점 서비스 이용 및 임금');
    transfer(x.id,sales-wages,t.name+' 지점 영업');
    if(rent){
     transfer(x.id,-rent,t.name+' 사무실 임차료');
     transfer(landlord,rent,t.name+' 사무실 임대 수입');
     levy(building,rent,'rent')
    }
    b.sales=sales;b.rent=rent;b.net=sales-wages-rent;
    levy({owner:x.id},b.net,'retail')
   }
  }
 }
 function acquire(x,id){
  const t=s.towns[id];if(!t)return false;
  for(const tile of candidates.get(id)){
   let a=t.lots?.[tile];
   if(links[tile]||offices.has(tile)||ui.asset?.tile===tile||a&&(a.tourism||a.bank||a.business||a.built===12||a.owner!=='public'||a.work||a.lease||a.shop?.length||a.industry||a.offer||a.listing))continue;
   const {value,fair}=appraisal(t,a||{condition:90,care:1});
   if(available(x.id)<value+3000*K)continue;
   a=lot(t,tile);
   transfer(x.id,-value,t.name+' '+tile+'번지 매입');
   transfer('public',value,'건물 매각');
   a.owner=x.id;a.care=2;a.rate=fair;a.auto=true;
   x.branch={town:id,tile};
   // Distributors stock their own stores. Other firms lease their premises.
   if(x.series>=5){
    a.auto=false;
    a.shop=[[3,4],[0,5],[1,2]][x.series-5].map(i=>({
     i,vendor:0,price:goods[i][2],stock:0,target:goods[i][3]*2,quality:70,sold:0,bought:0,demand:0
    }))
   }
   bulletin(x,t.name+' '+tile+'번지 '+(a.shop?'직영점 개점':'임대 사업 개시'));
   return true
  }
  return false
 }
 function record(a,net,tax){
  if(!s.listings[a.owner]?.sector)return;
  monthly.set(a.owner,(monthly.get(a.owner)||0)+(net||0)-tax)
 }
 // Cash has already settled through lotMonth, housing, audience and taxes.
 function profit(x){const n=monthly.get(x.id)||0;monthly.delete(x.id);return n}
 function estate(x){
  let total=0;
  for(const t of values(s.towns))for(const a of values(t.lots||{}))
   if(a.owner===x.id)total+=appraisal(t,a).sale;
  return total
 }
 return {ready:()=>surveyed,reset,scan,begin,observe,relocate,allocate,operate,record,profit,estate}
})();

const listingNews=(()=>{
 const queue=[];
 let panel,timer;
 function clear(){clearTimeout(timer);timer=null;queue.length=0;panel?.remove();panel=null}
 function show(){
  if(!queue.length){clear();return}
  if(!panel){
   panel=document.createElement('aside');
   panel.setAttribute('role','status');
   panel.style.cssText='position:fixed;z-index:2147483646;top:46px;left:50%;transform:translateX(-50%);width:max-content;max-width:92vw;box-sizing:border-box;background:#102c38f5;color:#fff;border:1px solid #72969f;border-left:5px solid #ffc65d;border-radius:7px;box-shadow:0 4px 16px #0005;padding:9px 18px;pointer-events:none;text-align:center;font:600 clamp(13px,1.55vw,18px)/1.45 system-ui,sans-serif;word-break:keep-all';
   document.body.appendChild(panel);
  }
  const [title,detail]=queue.shift(),head=document.createElement('div'),sub=document.createElement('div');
  head.textContent=title;sub.textContent=detail;sub.style.cssText='color:#ffda88;font-size:.86em;font-weight:500';
  panel.replaceChildren(head,sub);
  timer=setTimeout(show,queue.length>2?3500:6200);
 }
 function publish(x){
  const location=x.branch?s.towns[x.branch.town]?.name:'';
  const title=nameOf(x)+' 출범 · 주식시장 신규 상장';
  const detail=[location,sector(x),'상장가 '+fmt(x.price),'발행 주식 '+x.issued.toLocaleString('ko-KR')+'주'].filter(Boolean).join('  ·  ');
  bulletin(x,'출범 · 당일 상장 · '+detail);note(title+' · '+detail);
  if(typeof document==='undefined'||!document.body)return;
  queue.push([title,detail]);if(!timer)show()
 }
 return {clear,publish}
})();
function reset(isNew){root.CityBridgeReport?.reset();listingNews.clear();located=0;rivalSites.reset();root.City?.modern?.reset();root.City?.walk?.reset();root.City?.civic?.reset();s=blank(isNew?armed:0);armed=0;ui={};links={};rendered={};pending=null;camera=0;hit=[];requested=false;if(s.mode){s.target=armedCount;s.foundingVersion=1;exchangeInit()}}
reset(false);
// Independent fictional listed firms. Their operating data comes from the current map.
const universe=[
 ['한결주택','부동산',12,0],['푸른도시개발','부동산',18,1],
 ['가온방송','미디어',8,2],['온누리전파','미디어',5,3],['아침신문','미디어',4,4],
 ['다온물류','물류',9,5],['한빛광고','서비스',7,6],['해솔유통','서비스',15,7]
];
const nameOf=x=>{let n=x?.name||account(x?.id)?.name;return n&&n!=='이름 없음'?n:x?.id===local?'내 운송사':'운송사 '+(Number(x?.id)+1)};
const sector=x=>x.sector||'운송';
const lastClose=x=>x.history.at(-1)?.[1]===x.price?x.history.at(-2)?.[1]??x.price:x.history.at(-1)?.[1]??x.price;
const change=x=>(x.price/lastClose(x)-1)*100;
const sign=v=>v>0?'+':'';
const pm=v=>sign(v)+fmt(v);
const rate=v=>sign(v)+v.toFixed(2)+'%';
const tick=v=>Math.max(10,Math.round(v/10)*10);
const bookCost=(x,id)=>x.basis[id]||0;

const external=()=>values(s.listings).filter(x=>x.sector);
const keyId=v=>/^\d+$/.test(v)?+v:v;
const managesParent=()=>s.listings[local]?.controller==null||s.listings[local].controller==='personal';
const throughParent=x=>x?.controller!=null&&String(x.controller)===String(local);
const controlled=x=>!!x&&(x.controller==='personal'||throughParent(x)&&managesParent());
const strictMajority=(x,id)=>qty(x,id)*2>x.issued;
const majority75=(x,id)=>qty(x,id)*4>=3*x.issued;
const rivals=()=>values(s.listings).filter(x=>x.id!==local&&!controlled(x));
const canAct=who=>who==='personal'||(who===local?managesParent():controlled(s.listings[who])&&!!s.listings[who].sector);
function exchangeInit(){
 if(!active())return;
 s.tape??=[];s.fills??=[];s.realized??={};s.paid??={};s.serial??=0;
 s.target=clamp(Math.round(s.target||8),5,20);
 for(let x of values(s.listings))if(!x.sector&&x.id===local&&x.basis.personal===undefined)x.basis.personal=qty(x,'personal')*10000;
 replenish()
}
function replenish(){
 let n=rivals().length;
 // Count active transport rivals, never reserve places for hypothetical AI.
 if(rivalSites.ready()&&s.nextStart!=null&&s.date>=s.nextStart&&n<s.target&&account(local)&&values(s.towns).length){
  s.nextStart=s.date+7;
  const idx=s.serial++,i=idx%8,[base,industry,p]=universe[i],id='issuer'+idx;
  let name=idx<8?base:['동해','은하','새롬','이든','가람','다산','해담','서원','한울','한마음'][Math.floor(idx/8-1)%10]+base.slice(2)+(idx>=88?Math.floor(idx/8):'');
  const cash=(i<2?115000:35000)+p*500;
  s.people[id]={cash:cash*K,name,bankrupt:0,ai:true};
  const x=s.listings[id]={id,name,sector:industry,series:i,price:p*K,anchor:p*K,fair:p*K,listed:true,holders:{public:10000},issued:10000,basis:{},volume:0,history:[],controller:null,profit:0,annual:[],payout:0,policy:35,age:0,founded:s.date};
  rivalSites.allocate();
  if(!x.branch){
   delete s.people[id];delete s.listings[id];
   s.nextStart=s.date+1;
  }else{
   listingNews.publish(x);++n
  }
 }
 if(n>20){
  const excess=external().filter(x=>!controlled(x)).sort((a,b)=>qty(a,local)+qty(a,'personal')-qty(b,local)-qty(b,'personal'));
  for(let x of excess){if(n<=20)break;exitFirm(x,'시장 퇴출',true);n--}
 }
 rivalSites.allocate();if(ready)for(const x of external())x.listed=!!x.branch;
}
function closeOrders(x){
 s.orders=s.orders.filter(o=>o.stock!==x.id&&o.id!==x.id);
 s.pending=s.pending.filter(p=>p.id!==x.id);
 for(let y of values(s.listings))if(y.tender?.id===x.id)delete y.tender;
 delete x.tender;
}
function moveAssets(x,to){
 for(let t of values(s.towns)){
  for(let a of [t.home,...t.media,...values(t.startups||{}),...values(t.lots||{})]){
   if(a.ad?.id===x.id)a.ad.id=to;
   if(!owns(a,x.id))continue;
   a.owner=to;a.offer=null;delete a.listing;if(to==='public'){delete a.industry;delete a.shop}
   if(to==='public'&&a===t.home)Object.assign(a,{loan:0,payment:0,late:0,auto:false})
  }
 }
 for(let y of values(s.listings)){
  let n=qty(y,x.id);if(!n||x===y)continue;
  delete y.holders[x.id];let cost=y.basis[x.id]||0;delete y.basis[x.id];
  if(y.id===to)y.issued-=n;
  else{y.holders[to]=qty(y,to)+n;y.basis[to]=(y.basis[to]||0)+cost}
  control(y)
 }
}
function removeListing(x,to){
 closeOrders(x);moveAssets(x,to);
 for(let d of s.dividends)if(d.to===x.id)d.to=to;
 delete s.people[x.id];delete s.listings[x.id];
}
function exitFirm(x,reason,redeem=false){
 let estate=balance(x.id)+rivalSites.estate(x);
 for(let t of values(s.towns)){
  let h=t.home;if(owns(h,x.id))estate+=Math.floor(h.ask*.65*(40-(h.sold||0))/40)-h.loan-h.deposit;
  for(let m of [...t.media,...values(t.startups||{})])if(owns(m,x.id))estate+=Math.floor(m.cost*.4)-(m.ad?.paid||0)
 }
 for(let y of values(s.listings))estate+=qty(y,x.id)*y.price;
 const value=redeem?x.price:Math.max(0,Math.floor(estate/x.issued));
 for(let key in x.holders){
  let id=keyId(key),n=qty(x,id);
  if(!account(id)||!n||id==='public')continue;
  transfer(id,n*value,reason+' 잔여재산');fillLog(x,id,n,value,'청산',0,bookCost(x,id))
 }
 bulletin(x,reason+' · 상장폐지 · 주당 정산 '+fmt(value));note(nameOf(x)+' '+reason);
 removeListing(x,'public')
}
function aiBusiness(x,regions){
 let a=account(x.id);x.age++;
 if(available(x.id)<0){
  if(++a.bankrupt===1)bulletin(x,'유동성 경고');
  if(a.bankrupt>=3){
   let owned=regions.flatMap(t=>[...t.media,...values(t.startups||{})]).find(m=>owns(m,x.id));
   if(owned&&!listedMedia(owned))listMedia(owned)
  }
  if(a.bankrupt>=6&&available(x.id)<0)exitFirm(x,'파산');
  return
 }
 a.bankrupt=0;
 if(controlled(x)||!regions.length)return;
 const t=regions[(x.age*13+x.series*17+Number(x.id.slice(6)))%regions.length];
 if(x.age%4===1){
  if(x.series<2&&available(x.id)>105000*K&&t.home.owner==='public'&&!t.home.sold)bid(t,x.id,0);
  else if(x.series>=2&&x.series<=4){
   const m=t.media[x.series-2];
   if(listedMedia(m)&&!owns(m,x.id)&&available(x.id)>m.listing.price+12000*K)tradeMedia(m,x.id)
  }else if(x.series>=5&&available(x.id)>1000*K)campaign(t.media[x.series%3],x.id)
 }
 if(x.age%3===0&&available(x.id)>6000*K){
  const targets=values(s.listings).filter(y=>y!==x&&y.listed&&y.controller!==x.id);
  let y=targets[(x.age+x.series)%targets.length];
  if(y)order(y,x.id,true,40,y.price,2)
 }
}
function mergerQuote(x,id,stock){
 const parent=s.listings[id];let why='';
 if(!x?.sector||!parent||parent===x||id==='personal')return {why:'도시 상장사만 합병 가능'};
 if(!canAct(id))why='인수사 경영권 없음';
 const sister=id!==local&&majority75(parent,local)&&majority75(x,local);
 if(!majority75(x,id)&&!sister)why='법인 단독 지분 75% 필요';
 if(sister&&parent.issued*parent.price<x.issued*x.price)why='시가총액 큰 자회사로 인수';
 if(qty(parent,x.id))why='상호 보유 지분 먼저 정리';
 if(x.tender||parent.tender)why='공개매수 종료 후 가능';
 let cash=0,issue=0,parts=[];
 for(let [key,n] of Object.entries(x.holders)){
  let who=keyId(key);if(!n||who===id)continue;
  let value=n*x.price,shares=stock?Math.floor(value/parent.price):0,amount=value-shares*parent.price;
  parts.push({who,n,amount,shares,value});cash+=amount;issue+=shares
 }
 if(available(id)<cash||available(id)-cash+available(x.id)<0)why='인수 자금 부족';
 if(s.mode===1&&id===local&&(qty(parent,'personal')+(parts.find(p=>p.who==='personal')?.shares||0))*2<=parent.issued+issue)why='지분 보호 한도 초과';
 return {why,cash,issue,parts,parent,stock,stamp:JSON.stringify([x.id,x.price,parent.price,parent.issued,parts,balance(x.id)])}
}
function combine(x,id,q){
 const z=mergerQuote(x,id,q.stock);
 if(z.why||q.stamp!==z.stamp)return z.why||'합병 조건 변경 · 재확인';
 const p=z.parent;
 transfer(id,-z.cash,'합병 잔여지분');
 for(let part of z.parts){
  let {who,n,amount,shares,value}=part;
  transfer(who,amount,'합병 정산');
  if(shares){p.holders[who]=qty(p,who)+shares;p.basis[who]=bookCost(p,who)+value-amount}
  fillLog(x,who,n,x.price,'합병',0,bookCost(x,who))
 }
 p.issued+=z.issue;
 if(z.issue)s.orders=s.orders.filter(o=>o.stock!==id);
 transfer(id,balance(x.id),'피인수사 잔액');
 p.units??=[];p.units.push({series:x.series,anchor:x.anchor},...(x.units||[]));
 bulletin(x,'합병 소멸 · 존속 '+nameOf(p));removeListing(x,id);control(p);replenish();
 return '합병 완료 · '+nameOf(p)
}

function bulletin(x,msg){
 s.tape.unshift([s.date,x.id,nameOf(x)+'  '+msg]);s.tape.length=Math.min(s.tape.length,100)
}
function fillLog(x,id,n,p,side,fees,cost=0){
 if(id!=='personal'&&id!==local)return;
 const realized=['매도','합병','청산'].includes(side)?n*p-fees-cost:0;
 s.realized[id]=(s.realized[id]||0)+realized;
 s.fills.unshift({day:s.date,id,stock:x.id,name:nameOf(x),n,p,side,fees,realized});
 s.fills.length=Math.min(s.fills.length,200)
}
function closeCompanies(regions){
 const pop=sum(regions.map(t=>t.pop)),count=Math.max(1,regions.length);
 const occupied=sum(regions.map(t=>occupancy(t.home).length))/(40*count);
 const traffic=sum(regions.map(t=>t.traffic))/count/100;
 const audienceOf=j=>sum(regions.map(t=>t.media[j].reach))/Math.max(1,pop);
 const mediaSales=sum(regions.map(t=>sum(t.media.map(m=>m.sales))))/Math.max(1,pop*60);
 const scores=[occupied,.55*occupied+traffic,audienceOf(0),audienceOf(1),audienceOf(2),traffic+sum(regions.map(t=>t.mail))/Math.max(1,pop),mediaSales,Math.min(1,pop/2000/count)+traffic*.4];
 for(let x of values(s.listings)){
  if(!x.sector||!x.listed)continue;
  const i=x.series,signal=clamp(scores[i],0,1.4),cycle=Math.sin(s.month*.72+i*1.87)*.22;
  x.profit=rivalSites.profit(x);
  x.annual.push(x.profit);if(x.annual.length>12)x.annual.shift();

  const earnings=clamp(sum(x.annual.slice(-3))*4/(x.anchor*x.issued),-.5,.5);
  x.fair=tick(x.anchor*clamp(.74+signal*.56+cycle*.35+earnings*.5,.3,2));
  if((x.age+1)%12===0){
   const result=sum(x.annual.slice(-12));
   x.payout=Math.max(0,Math.floor(Math.min(available(x.id)*.8,result*x.policy/100)/x.issued));
   if(x.payout)dividend(x,x.payout);
   bulletin(x,'연간 순익 '+pm(result)+' · 주당 배당 '+fmt(x.payout))
  }
 }
}
// Stable across save/load. Market risk is shared, issuer news is independent.
function quoteSignal(day,series){
 let z=Math.imul(day+7817,1597334677)^Math.imul(series+337,3812015801);
 z=Math.imul(z^(z>>>16),0x45d9f3b);z^=z>>>16;
 return (z>>>0)/2147483648-1
}
function transportValue(x){
 const c=account(x.id);
 const months=x.office?.months||[],recent=months.slice(-6);
 const operating=recent.length?sum(recent.map(b=>b.net+(b.transport||0)))/recent.length:0;
 // Changes to borrowed cash are not earnings. Recover gradually from capital spending.
 const cap=x.referenceCapital??=x.price*x.issued;
 const netCash=c.cash-(c.loan||0)*K;
 const liquidity=clamp((netCash-(x.initialLiquidity??=netCash))/cap,-1,1);
 const earnings=clamp(operating*12/cap,-.6,.6);
 const risk=clamp((c.bankrupt||0)*.12,0,.85);
 return tick(cap/x.issued*clamp(1+.4*liquidity+.7*earnings-risk,.12,2.2))
}
function marketQuote(x){
 if(!x.listed)return;
 const transport=!x.sector;
 if(transport)x.fair=transportValue(x);
 // Keep the opening price on the first day. No synthetic orders or fills.
 if(!x.history.length&&transport)return;
 const series=transport?100000+Number(x.id):x.series;
 const flow=quoteSignal(s.date, -1)*.006+quoteSignal(s.date,series)*.012;
 const drift=clamp((x.fair/x.price-1)*.038,-.035,.035);
 const q=tick(x.price*(1+drift+flow));
 x.price=clamp(q,Math.max(10,Math.ceil(x.price*85/1000)*10),Math.floor(x.price*115/1000)*10)
}
function quoteLimits(x,who,n,p){
 const cap=p||Math.floor(x.price*115/1000)*10;
 const gross=(p||x.price)*n;
 const sellable=qty(x,who)-held(who,x);
 return {cap,gross,sellable,hold:n*cap+fee(n*cap),fees:fee(gross)}
}
function fundamentals(x){
 if(!x.sector)return {book:null,pe:null,eps:null};
 let net=balance(x.id)+rivalSites.estate(x);
 for(let t of values(s.towns)){
  const h=t.home;
  if(owns(h,x.id))net+=(h.basis||0)-h.deposit-h.loan;
  for(let m of [...t.media,...values(t.startups||{})])if(owns(m,x.id))net+=m.cost-(m.ad?.paid||0)
 }
 for(let a of values(s.listings))net+=qty(a,x.id)*a.price;
 const eps=x.annual.length===12?sum(x.annual)/x.issued:null;
 return {book:net/x.issued,eps,pe:eps>0?x.price/eps:null}
}
function position(x,who){
 const n=qty(x,who),cost=bookCost(x,who),value=n*x.price;
 return {n,cost,value,avg:n?cost/n:0,gain:value-cost,roi:cost?(value/cost-1)*100:0}
}

// Native exchange. Layout is authored in logical units, snapped to physical pixels per frame.
function pressMarket(x,y){
 const h=hit.find(c=>c.run&&x>=c.x&&y>=c.y&&x<c.x+c.w&&y<c.y+c.h);
 if(!h)return;
 let u=ui.exchange;
 if(u.ask&&!h.confirm&&!h.navigation){u.ask=null;u.msg='이전 확인을 취소했습니다';hit=[];return}
 u.msg='';const result=h.run();if(typeof result==='string')u.msg=result;
 hit=[]
}
// One navigation frame survives all content changes, including order review.
// Project the content once. Lines use absolute end coordinates in the native buffer.
function layout(width=730,height=436){
 const u=ui.exchange??={};
 const full=!(u.detail||u.operations||u.dashboard);
 const X=v=>Math.round(width*v/730),Y=v=>Math.round(height*v/436);
 const inset=full?0:X(105);
 const cells=marketBody(width-inset,height);
 // Reserve solid fills for selection and order actions. Keep labels flat on black.
 cells[0].bg=91;
 for(const c of cells){
  if(!c.label&&inset&&!u.dashboard&&(c.bg===0||c.bg===6))c.bg=-1;
  if(!c.label||c.bg<0||c.confirm)continue;
  if(!c.run){
   if(c.bg===0&&c.ink===1){c.bg=-1;c.ink=0;continue;}
   c.bg=-1;
   if(c.ink===1||c.ink===2)c.ink=0;
  }else if(c.bg===13||c.bg===10){
   c.bg=c.bg===10&&c.label!=='시장 홈'?1:-1;
   c.ink=c.bg===1?2:3;
  }else if(c.bg===6||c.bg===0){
   c.bg=-1;if(c.ink===1)c.ink=0;
  }
 }
 if(inset)for(const c of cells){c.x+=inset;if(c.bg===90)c.w+=inset}
 const rail=[];
 const draw=(x,y,w,h,label,bg,ink,run=null)=>rail.push({x:X(x),y:Y(y),w:X(x+w)-X(x),h:Y(y+h)-Y(y),label,bg,ink,run,align:0,navigation:!!run});
 const who=u.who,pick=u.pick;
 const items=['주식시장','종합 분석','회사 보고서','상세 거래','미체결 '+s.orders.filter(o=>o.id===who).length,'체결·배당','보유 손익','시장 소식','배당','경영권','인수·합병'];
 const active=u.detail||u.operations?(u.logs?[6,4,5,7][u.view]:[3,8,9,10][u.info]):u.dashboard?(u.report?2:1):0;
 const navigate=i=>{
  const logs=i>=4&&i<=7;
  ui.exchange={pick,who,dashboard:i===1||i===2,report:i===2,detail:i>=3,logs,
   view:logs?[1,2,0,3][i-4]:0,info:i>=8?i-7:0,compare:0,
   ratio:s.listings[pick]?.policy??35};
 };
 draw(0,0,104,436,'',91,0);
 items.forEach((label,i)=>{
  const y=5+35*i+Math.floor(i/4)*6;
  draw(4,y,94,32,label,active===i?1:-1,active===i?2:0,()=>navigate(i));
  if(i===active)draw(4,y,4,32,'',10,0)
 });
 for(const y of [142,288])draw(14,y,74,1,'',1,0);
 draw(4,405,94,25,'HD40',-1,3);draw(101,4,2,428,'',1,0);
 // Content background must precede the rail, but interactive rail rows take
 // priority over duplicate labels in the detailed panel.
 return [cells[0],...rail,...cells.slice(1)]
}
function marketBody(width,height){
 let u=ui.exchange??={};
 const opening=!u.init;
 if(opening&&u.operations)u.detail=true;
 if(opening)Object.assign(u,{init:true,who:u.who??'personal',pick:u.pick??local,size:10,limit:0,group:'전체',sort:0,rev:1,page:0,period:30,view:u.view??0,offset:0,info:u.info??0,ratio:u.ratio??35,kind:0});
 let list=[],sx=width/730,sy=height/436;
 const X=x=>Math.round(x*sx),Y=y=>Math.round(y*sy);
 const rect=(x,y,w,h,label='',bg=0,ink=0,run=null,align=0,confirm=false)=>list.push({x:X(x),y:Y(y),w:X(x+w)-X(x),h:Y(y+h)-Y(y),label:String(label),bg,ink,run,align,confirm});
 const line=(x,y,a,b)=>list.push({x:X(x),y:Y(y),w:X(a),h:Y(b),bg:90,ink:Math.max(1,X(1)),label:''});
 const cell=(x,row,w,label,bg=0,ink=0,run=null,align=0,confirm=false)=>rect(x,2+row*21.6,w,21.6,label,bg,ink,run,align,confirm);
 const btn=(x,row,w,label,run,on=false)=>cell(x,row,w,label,on?1:13,on?2:1,run);
 rect(0,0,730,436,'',1);
 if(!account(local)){rect(110,190,606,44,'첫 경제일에 거래가 시작됩니다',-1,3);return list}
 let all=values(s.listings).filter(z=>!z.sector||z.branch),investors=['personal',local,...external().filter(controlled).map(a=>a.id)];
 if(!investors.includes(u.who)){u.who='personal';u.ask=null;u.msg='경영권 변경 · 개인 계좌로 돌아왔습니다'}
 const who=u.who,own=a=>position(a,who),port=all.filter(a=>qty(a,who)),worth=sum(port.map(a=>own(a).value)),gain=sum(port.map(a=>own(a).gain));
 const choose=a=>{u.issuing=false;u.buyQty=u.sellQty=null;u.operations=false;u.pick=a.id;u.limit=0;u.msg='';u.ask=null;u.share=0;u.ratio=a.policy??35;if(!u.detail)u.size=10};
 function investor(id){u.issuing=false;u.buyQty=u.sellQty=null;u.who=id;u.offset=0;u.ask=null;u.msg='';u.receipt=null;if(!u.detail){u.size=10;if(u.group==='보유')u.page=0}}
 btn(2,0,62,'개인',()=>investor('personal'),who==='personal');
 btn(64,0,62,'회사',()=>investor(local),who===local);
 btn(126,0,100,typeof who==='string'&&who!=='personal'?account(who).name:'자회사 선택',()=>investors.length===2?'지배 중인 도시 기업 없음':investor(investors[2+Math.max(0,investors.indexOf(who)-1)%(investors.length-2)]),investors.indexOf(who)>1);
 cell(226,0,158,'가용 '+fmt(available(who)),1,2);cell(384,0,114,'예약 '+fmt(frozen(who)),1);
 const marketHome=()=>{ui.exchange={pick:u.pick,who}};
 cell(498,0,118,'상장 '+all.filter(a=>a.listed).length+'곳',1);btn(616,0,112,'간편 거래',marketHome);
 const filters=['전체','보유','관심','운송','부동산','미디어','물류','서비스'];
 filters.forEach((f,i)=>btn(2+i*44,1,44,f,()=>{u.group=f;u.page=0},u.group===f));
 let filtered=all.filter(a=>a.listed&&(u.group==='전체'||u.group===sector(a)||u.group==='보유'&&qty(a,who)>0||u.group==='관심'&&a.star));
 let columns=[a=>nameOf(a),a=>a.price,a=>change(a),a=>a.price*a.issued,a=>qty(a,who),a=>a.payout/a.price||0];
 if(u.stats===2)columns=[columns[0],a=>a.price,a=>fundamentals(a).pe??-1,a=>qty(a,who)/a.issued,a=>own(a).value,a=>own(a).roi];
 else if(u.stats)columns=[columns[0],a=>fundamentals(a).pe??-1,a=>fundamentals(a).eps??-1e12,a=>fundamentals(a).book??-1e12,a=>qty(a,who)/a.issued,a=>own(a).value];
 const home=!u.detail&&!u.operations&&!u.dashboard;
 if(home)columns.push(a=>fundamentals(a).pe??-1,a=>qty(a,who)/a.issued,a=>own(a).value);
 if(!columns[u.sort])u.sort=0;
 const per=home?5:9;
 if(u.sort!==0||u.rev<0)filtered.sort((a,b)=>{const f=columns[u.sort];return u.rev*(u.sort?f(a)-f(b):f(a).localeCompare(f(b),'ko'))});
 let bounds=[2,94,140,197,259,305,354];
 (u.stats===2?['종목','주가','PER','지분','평가액','수익률']:u.stats?['종목','PER','EPS','주당순자산','지분','평가액']:['종목','주가','등락','시총','보유','배당률']).forEach((l,i)=>btn(bounds[i],2,bounds[i+1]-bounds[i],l+(u.sort===i?(u.rev>0?' +':' -'):''),()=>{u.rev=u.sort===i?-u.rev:-1;u.sort=i;u.page=0},i===u.sort));
 if(opening||u.ask)u.page=Math.floor(Math.max(0,filtered.findIndex(a=>a.id===u.pick))/per);
 const pages=Math.max(1,Math.ceil(filtered.length/per));u.page=Math.min(u.page,pages-1);
 let slice=filtered.slice(u.page*per,u.page*per+per);
 if(slice.length&&!slice.some(a=>a.id===u.pick))choose(slice[0]);
 if(u.ask&&!slice.length){u.ask=null;u.msg='종목 정보 변경 · 재확인'}
 let x=s.listings[u.pick];
 if((!x||!all.includes(x))&&all.length){choose(all[0]);x=all[0]}
 const short=n=>Math.abs(n)>=1000000?(n/10000).toFixed(0)+'만':Math.abs(n)>=10000?(n/10000).toFixed(1)+'만':String(n);
 slice.forEach((a,i)=>{
  let f=u.stats?fundamentals(a):null;
  const holding=own(a);
  const vals=u.stats===2?[nameOf(a),fmt(a.price),f.pe==null?'–':f.pe.toFixed(1),stakePercent(holding.n,a.issued),short(holding.value/K),holding.cost?rate(holding.roi):'–']:u.stats?[nameOf(a),f.pe===null?'–':f.pe.toFixed(1),f.eps===null?'–':fmt(Math.round(f.eps)),f.book===null?'–':fmt(Math.round(f.book)),stakePercent(qty(a,who),a.issued),short(own(a).value/K)]:[nameOf(a),fmt(a.price),rate(change(a)),short(a.issued*a.price/K),qty(a,who)||'–',a.payout?pc(a.payout,a.price):'–'];
  vals.forEach((v,j)=>cell(bounds[j],3+i,bounds[j+1]-bounds[j],v,a===x?1:i%2?6:0,a===x?2:!u.stats&&j===2?(change(a)>0?2:change(a)<0?3:0):0,()=>choose(a),j?2:1))
 });
 if(!slice.length)cell(2,3,352,'해당 종목 없음 · 전체를 눌러 돌아가기',0,2,()=>{u.group='전체';u.page=0});
 btn(2,12,48,'이전',()=>{u.page=(u.page+pages-1)%pages});
 cell(50,12,132,filtered.length+'종목  '+(u.page+1)+' / '+pages+'쪽',1);
 btn(182,12,124,u.stats===2?'시세 보기':u.stats?'계좌별 평가':'투자 지표 보기',()=>{u.stats=((+u.stats||0)+1)%3;u.sort=0;u.rev=1});
 btn(306,12,48,'다음',()=>{u.page=(u.page+1)%pages});
 if(!x||(!slice.length&&(u.detail||u.operations))){cell(357,2,371,'선택한 분류에 종목이 없습니다',1);btn(357,3,371,'전체 종목 보기',()=>{u.group='전체';u.page=0});return list}
 const pos=own(x),pick=x.id,now=x.price;
 cell(357,1,182,sector(x)+'  '+nameOf(x),1,2);cell(539,1,123,fmt(now)+'  '+rate(change(x)),1,2);btn(662,1,66,x.star?'관심 해제':'관심 ＋',()=>{x.star=!x.star},x.star);
 const f0=fundamentals(x),show=v=>v==null?'자료 부족':fmt(Math.round(v));
 const required=Math.max(0,Math.floor(x.issued/2)+1-pos.n);
 const summary=[['발행',x.issued+'주'],['시가총액',fmt(x.issued*now)],['배당률',pc(x.payout||0,now)],['주당순자산',show(f0.book)],['주당이익',show(f0.eps)],['주가수익비율',f0.pe?.toFixed(2)??'–']];
 summary.forEach(([name,val],i)=>{let col=357+i%3*123.5,r=2+2*Math.floor(i/3);cell(col,r,123.5,name,1,3);cell(col,r+1,123.5,val,0,2)});
 const operations=u.operations&&x.office?.months?.length;
 const hist=operations?x.office.months.map(b=>[b.month,b.net]):(u.period===900?x.monthEnds||[]:u.period===10800?x.yearEnds||[]:x.history).slice(-(u.period===900||u.period===10800?30:u.period)),prices=hist.map(v=>v[1]);
 if(!prices.length)prices.push(now);
 const lo=Math.min(...prices),hi=Math.max(...prices);
 [30,180,365,900,1800,10800].forEach((p,i)=>btn(357+i*51,6,51,['30일','180일','1년','30개월','5년','30년'][i],()=>{u.operations=false;u.period=p},!operations&&u.period===p));
 if(x.office?.months?.length)btn(663,6,65,'사업손익',()=>{u.operations=true},!!operations);else cell(663,6,65,x.volume+'주',0);
 rect(357,153.2,371,86.4,'',91);
 const series=[];for(let i=0;i<Math.min(116,prices.length);i++)series.push(prices[Math.round(i*(prices.length-1)/Math.max(1,Math.min(116,prices.length)-1))]);
 if(series.length<2)cell(360,8,365,operations?'첫 결산 '+pm(prices[0])+' · 다음 달부터 추이 표시':'기간별 종가가 2개 쌓이면 차트가 표시됩니다',-1);
 else{
  const px=i=>366+293*i/(series.length-1),py=p=>hi===lo?195:232-70*(p-lo)/(hi-lo);
  for(let i=1;i<series.length;i++)line(px(i-1),py(series[i-1]),px(i),py(series[i]));
  cell(661,7,64,fmt(hi),-1,2);cell(661,10,64,fmt(lo),-1,3)
 }
 cell(357,11,371,operations?'도시사업 세후 순현금 · 최근 '+prices.length+'개월 · 합계 '+pm(sum(prices)):'기간 등락 '+rate((prices.at(-1)/prices[0]-1)*100)+' · 고가 '+fmt(hi)+' · 저가 '+fmt(lo)+' · '+hist.length+'개 종가',1,3);

 if(u.logs){
 let info=[];
 const jump=a=>{if(a){u.group='전체';u.sort=0;u.rev=1;u.page=Math.floor(all.filter(b=>b.listed).indexOf(a)/9);choose(a)}};
 if(u.view===0){
  info=port.map(a=>[nameOf(a)+'  '+qty(a,who)+'주   '+pm(own(a).gain)+'  '+rate(own(a).roi),()=>jump(a)])
 }else if(u.view===1){
  info=s.orders.filter(o=>o.id===who).map(o=>[nameOf(s.listings[o.stock])+' '+(o.buy?'매수':'매도')+' '+o.left+'주 '+(o.market?'시장가':fmt(o.limit))+'  [취소]',()=>{s.orders=s.orders.filter(z=>z!==o);return '미체결 잔량 취소'}]);
  for(let a of all)if(a.tender?.id===who)info.push([nameOf(a)+' 공개매수 '+a.tender.n+'주 · '+(a.tender.when-s.date)+'일 남음'])
 }else if(u.view===2){
  info=s.fills.filter(v=>v.id===who).map(v=>[v.name+' '+v.side+' '+(v.n||0)+'주 × '+fmt(v.p||0)+(v.realized?'  '+pm(v.realized):''),()=>jump(s.listings[v.stock])])
 }else info=s.tape.map(v=>[v[2],()=>jump(s.listings[v[1]])]);
 u.offset=Math.max(0,Math.min(u.offset,Math.max(0,info.length-3)));
 for(let i=0;i<3;i++){let l=info[u.offset+i];cell(2,14+i,352,l?.[0]||(!i?'기록 없음':''),i%2?6:0,0,l?.[1],1)}
 btn(2,17,45,'위',()=>{u.offset-=3});cell(47,17,262,'평가손익 '+pm(gain)+' · 실현 '+pm(s.realized[who]||0),1,2);btn(309,17,45,'아래',()=>{u.offset+=3});
 cell(2,18,352,'누적 수령 배당 '+fmt(s.paid[who]||0)+' · 예정 '+fmt(sum(s.dividends.filter(d=>d.to===who).map(d=>d.value))),1);
 }

 const names=['주주 구성','실적·배당','경영권','합병'];
 if(u.logs){
  cell(2,13,248,['보유 손익','미체결 주문','체결·배당','시장 소식'][u.view],-1,2,null,1);
  btn(250,13,104,'주주 구성',()=>{u.logs=false;u.info=0;u.share=0})
 }else names.forEach((l,i)=>btn(2+i*88,13,88,l,()=>{u.logs=false;u.info=i;u.share=0;u.ratio=x.policy??35},!u.logs&&u.info===i));
 const controller=x.controller==='personal'?'개인':account(x.controller)?.name||'독립 경영';
 const holders=Object.entries(x.holders).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
 const review=(label,fn)=>{u.ask={label,fn,pick,who,until:s.date+8}};
 if(!u.logs){
 const pane=(x,r,w,...args)=>cell(2+(x-357)*352/371,r+6,w*352/371,...args);
 const tab=(x,r,w,...args)=>btn(2+(x-357)*352/371,r+6,w*352/371,...args);
 if(!u.info){
  const offset=(u.share||0)%holders.length;
  for(let i=0;i<3;i++){
   const [key,n]=holders[offset+i]||[];let name=key==='personal'?'개인':key==='public'?'일반 주주':account(key)?.name||'';
   pane(357,8+i,112,name,0,0,null,1);pane(469,8+i,78,n?n+'주':'');pane(547,8+i,67,n?stakePercent(n,x.issued):'',0,2);pane(614,8+i,114,n?'평가 '+fmt(n*now):'',0)
  }
  pane(357,11,266,'경영권  '+controller,1,3);tab(623,11,105,'다음 주주',()=>{u.share=offset+3>=holders.length?0:offset+3})
 }else if(u.info===1){
  const f=fundamentals(x);
  tab(357,8,371,u.ratios?('EPS '+(f.eps===null?'자료 부족':fmt(Math.round(f.eps)))+' · PER '+(f.pe?.toFixed(2)??'–')+' · 순자산/주 '+(f.book===null?'–':fmt(Math.round(f.book)))):'시가총액 '+fmt(now*x.issued)+' · 발행 '+x.issued+'주  >',()=>{u.ratios=!u.ratios});
  pane(357,9,371,'현금 '+fmt(balance(pick))+' · '+(x.sector?'본업 월손익 '+pm(x.profit):'대출 '+fmt((account(pick).loan||0)*K)));
  pane(357,10,371,'주당 배당 '+fmt(x.payout||0)+' · 배당수익률 '+pc(x.payout||0,now));
  pane(357,11,371,x.sector?'배당성향 '+x.policy+'% · 다음 결산까지 '+(12-x.age%12)+'개월':'회사 창에서 도시사업 배당성향 설정',1,2)
 }else if(u.info===2){
  pane(357,8,371,'지배 주주  '+controller+' · '+(account(pick).bankrupt?'자금난 '+account(pick).bankrupt+'개월':'정상 영업'));
  pane(357,9,371,'개인 '+stakePercent(qty(x,'personal'),x.issued)+' · 회사 '+stakePercent(qty(x,local),x.issued)+' · 과반 인수');
  if(controlled(x)&&x.sector){
   tab(357,10,60,'− 5%',()=>{u.ratio=Math.max(0,u.ratio-5)});pane(417,10,150,'배당성향 '+u.ratio+'%');tab(567,10,60,'＋ 5%',()=>{u.ratio=Math.min(100,u.ratio+5)});
   tab(627,10,101,'적용',()=>{if(controlled(x)){x.policy=u.ratio;return '결산 시 적용'}});
   tab(357,11,181,'이 회사로 투자',()=>investor(x.id));
   tab(538,11,190,'본사 출자 1,000',()=>review('본사에서 1,000 출자',()=>inject(x)))
  }else{
   pane(357,10,371,'개인·법인 지분을 따로 계산합니다');pane(357,11,371,x.sector?'과반 지배 시 배당 정책과 투자 지시 가능':'운송사 경영은 기존 회사 창 이용',1,2)
  }
 }else{
  const z=mergerQuote(x,who,!!u.kind);
  pane(357,8,371,'인수사  '+(who==='personal'?'개인 · 법인으로 전환':account(who).name)+' · 지분 '+stakePercent(pos.n,x.issued));
  tab(357,9,185,'현금 지급',()=>{u.kind=0},!u.kind);tab(542,9,186,'신주 교환',()=>{u.kind=1},!!u.kind);
  pane(357,10,371,z.why||'현금 '+fmt(z.cash)+' · 신주 '+z.issue+'주',0,2);
  if(!z.why)tab(357,11,371,'합병 검토 · 자산과 부채 승계',()=>review('합병 '+nameOf(x)+' · '+fmt(z.cash)+' / '+z.issue+'주',()=>combine(x,who,z)));
  else pane(357,11,371,'법인 직접 지분 75%부터 합병 가능',1)
 }
 for(const [i,id] of ['personal',local].entries()){
  const label=(i?'회사 ':'개인 ')+short(Math.floor(available(id)/K))+' · '+stakePercent(qty(x,id),x.issued);
  btn(2+i*176,18,176,label,()=>investor(id),who===id)
 }
 }
 cell(357,12,371,'보유 '+pos.n+'주 ('+stakePercent(pos.n,x.issued)+') · 평단 '+fmt(Math.round(pos.avg))+' · 손익 '+pm(pos.gain),1,2);
 const limit=u.limit,n=u.size,q=quoteLimits(x,who,n,limit);
 const safeSale=s.mode===1&&pick===local&&who==='personal';
 if(safeSale)q.sellable=Math.max(0,q.sellable-Math.floor(x.issued/2)-1);
 const treasury=who===local&&pick===local;
 const denied=!canAct(who)?'경영권이 있는 계좌를 선택하세요':who===pick?'자사주 일반 주문 불가':'';
 // The company purchases public float at the displayed price and retires it.
 // This is not a regular order between accounts with the same beneficiary.
 function buybackPanel(left,top,width,height){
  const compact=width<250;
  const draw=(x,y,w,h,t,bg=-1,ink=0,run=null,confirm=false)=>rect(left+x*width/400,top+y*height/132,w*width/400,h*height/132,t,bg,ink,run,0,confirm);
  const fmtN=n=>n.toLocaleString('ko-KR');
  if(u.issuing){
   const a=u.ask?.trade==='신주 발행'?u.ask:null;
   const p=u.issuePrice??Math.max(10,Math.min(now-10,tick(now*.90))),offer=issueTerms(x,p),max=offer.limit;
   const own=qty(x,'personal'),votes=own-held('personal',x);
   const safe=clamp(votes*2-x.issued-1,0,max);
   const suggested=Math.min(2000,safe,Math.max(1,Math.floor(votes*100/51)-x.issued));
   const n=clamp(u.issueCount??suggested,0,max);
   const voteShare=total=>stakePercent(votes,total);
   const dilution=(count,base=x.issued)=>voteShare(base)+' → '+voteShare(base+count);
   const warning=count=>count>safe?'과반 상실 ':votes<own?'매도 후 지분 ':'지분 ';
   const drawRow=(i,text,ink=0)=>draw(0,i*26,400,25,text,-1,ink);
   if(a){
    const error=a.check();
    drawRow(0,'신주 '+fmtN(a.count)+'주 × '+fmt(a.quote),2);
    drawRow(1,'조달 '+fmt(a.gross)+' · 비용 '+fmt(a.cost));
    drawRow(2,'회사 순유입 '+fmt(a.gross-a.cost),2);
    drawRow(3,error||(warning(a.count)+dilution(a.count,a.issued)),error||a.risk?5:3);
    draw(0,104,198,28,error?'다시 검토':'확정',11,1,()=>{u.ask=null;if(error)return error;const msg=a.fn();u.issuing=false;u.issueCount=u.issuePrice=null;return msg},true);
    draw(202,104,198,28,'취소',8,1,()=>{u.ask=null},true);return
   }
   const move=d=>{u.issuePrice=clamp(p+d,10,Math.max(now-10,10));u.issueCount=max?n:null};
   const size=d=>{u.issueCount=clamp(n+d,0,max)};
   const gap=Math.max(10,tick(now*.05)),step=Math.max(1,Math.round(x.issued*.01));
   const why=offer.why;
   drawRow(0,why||('시세 '+fmt(now)+' · 한도 '+fmtN(max)+'주'),why?5:2);
   for(const [row,name,minus,plus,dec,inc] of [[1,'발행가 '+fmt(p),()=>move(-gap),()=>move(gap),()=>move(-10),()=>move(10)],[2,fmtN(n)+'주',()=>size(-step),()=>size(step),()=>size(-1),()=>size(1)]]){
    const y=row*26;
    draw(0,y,55,25,'−−',13,1,minus);draw(56,y,47,25,'−',13,1,dec);
    draw(104,y,192,25,name,-1,2);draw(297,y,47,25,'＋',13,1,inc);draw(345,y,55,25,'＋＋',13,1,plus)
   }
   drawRow(3,u.msg||(!n&&why?offer.hint||'지분 '+stakePercent(own,x.issued):warning(n)+dilution(n)),n>safe?5:3);
   draw(0,104,70,28,'뒤로',13,1,()=>{u.issuing=false});
   draw(71,104,103,28,'과반 유지',safe?13:0,1,safe?()=>{u.issueCount=safe}:null);
   draw(175,104,76,28,'최대',13,1,()=>{u.issueCount=max});
   draw(252,104,148,28,'발행 검토',n&&!why?12:0,1,n&&!why?()=>{
    const gross=n*p,cost=Math.ceil(gross/100),issued=x.issued,until=s.date+8,quote=p;
    const check=()=>x!==s.listings[local]||u.who!==local||u.pick!==local||s.date>until||!canAct(local)?'조건 변경 · 재확인':x.issued!==issued||qty(x,'personal')!==own||own-held('personal',x)!==votes?'지분 변경 · 재확인':n>issueLimit(x,p)?'시세·한도 변경':'';
    u.ask={pick,who,trade:'신주 발행',count:n,quote,gross,cost,issued,until,risk:n>safe,check,fn:()=>check()||issue(x,n,p)}
   }:null);return
  }
  const reason=buybackBlock(x),cap=reason?0:buybackLimit(x);
  const why=reason||(!cap?(qty(x,'public')<=held('public',x)?'일반 주주 매물 없음':'회사 가용액 부족'):'');
  const reviewOrder=u.ask?.trade==='자사주 매입'?u.ask:null;
  if(reviewOrder){
   const a=reviewOrder,changed=a.check();
   draw(0,0,400,23,'회사 · 자사주 매입',1,2);
   draw(0,24,400,24,fmtN(a.count)+'주 × '+fmt(a.quote)+' = '+fmt(a.count*a.quote));
   draw(0,48,400,24,'매입 즉시 '+fmtN(a.count)+'주 소각',-1,2);
   draw(0,72,400,24,changed||'회사 잔액 '+fmt(available(local)-a.count*a.quote),-1,changed?5:3);
   draw(0,98,198,34,changed?'다시 검토':'확정',11,1,()=>{u.ask=null;return a.fn()},true);
   draw(202,98,198,34,'취소',8,1,()=>{u.ask=null},true);
   return
  }
  const count=clamp(u.buyQty||0,0,cap),step=[.1,1,5][u.step??1],incr=Math.max(1,Math.round(x.issued*step/100));
  const size=d=>{u.buyQty=clamp(count+d,0,cap)};
  draw(0,0,compact?400:187,24,compact?'회사 · 자사주 매입':'회사 · '+nameOf(x),1,2);
  if(!compact)[.1,1,5].forEach((v,i)=>draw(190+i*70,0,69,24,v+'%',v===step?1:13,v===step?2:1,()=>{u.step=i}));
  draw(0,26,60,31,'−',count?13:0,1,count?()=>size(compact?-1:-incr):null);
  draw(60,26,160,31,fmtN(count)+'주',-1,2);
  draw(220,26,60,31,'＋',count<cap?13:0,1,count<cap?()=>size(compact?1:incr):null);
  draw(285,26,115,31,'최대',cap?13:0,1,cap?()=>{u.buyQty=cap}:null);
  draw(0,58,400,22,why||(count?'회사 지출 '+fmt(count*now):fmtN(cap)+'주 매입 가능'),-1,3);
  draw(202,82,198,26,'신주 발행',13,1,()=>{u.issuing=true;u.issueCount=u.issuePrice=null});
  draw(0,82,198,26,'자사주 매입',count?12:0,0,count?()=>{
   const quote=x.price,issued=x.issued,until=s.date+8;
   const check=()=>s.listings[local]!==x||u.who!==local||u.pick!==local||s.date>until?'조건 변경 · 재확인':x.price!==quote?'가격 변경 · 재확인':x.issued!==issued?'지분 변경 · 재확인':buybackBlock(x)||(count>buybackLimit(x)?'매입 한도 변경':'');
   const fn=()=>{
    const error=check();if(error)return error;
    retirePublic(x,count);control(x);fillLog(x,local,count,quote,'자사주 매입',0);
    u.buyQty=0;u.receipt=null;
    const msg='자사주 '+fmtN(count)+'주 매입·소각 완료';
    bulletin(x,msg);note(msg);return msg
   };
   u.ask={pick,who,until,quote,issued,count,trade:'자사주 매입',check,fn}
  }:null);
  draw(0,109,400,23,u.msg||(compact?'매입 즉시 소각':'매입 즉시 소각 · 타사 주식은 위 시세표에서 선택'),-1,2)
 }
 const saleRisk=who==='personal'&&pick===local&&pos.n*2>x.issued&&(q.sellable-n)*2<=x.issued&&!safeSale;
 const sizing=v=>{u.size=clamp(v,1,100000)};
 const max=Math.max(0,Math.min(100000,x.issued-pos.n,Math.floor(available(who)*500/501/q.cap))),possible=Math.max(0,qty(x,'public')-held('public',x));
 if(treasury&&(u.detail||u.operations)&&(!u.ask||u.ask.trade==='자사주 매입'||u.ask.trade==='신주 발행')){
  buybackPanel(357,283,371,150);return list
 }
 btn(357,13,60,u.percent?'주 단위':'지분율',()=>{u.percent=!u.percent},u.percent);if(u.percent){[1,3,5,10].forEach((v,i)=>btn(417+i*58,13,58,v+'%',()=>sizing(Math.round(x.issued*v/100)),n===Math.round(x.issued*v/100)));cell(649,13,79,n+'주')}else{btn(417,13,42,'−',()=>sizing(n-1));cell(459,13,79,n+'주');btn(538,13,40,'＋',()=>sizing(n+1));
 btn(578,13,50,'＋10',()=>sizing(n+10));btn(628,13,50,'×10',()=>sizing(n*10));btn(678,13,50,'초기',()=>sizing(1))}
 btn(357,14,94,limit?'지정가':'시장가',()=>{u.limit=limit?0:now},!limit);
 btn(451,14,56,'−1%',()=>{u.limit=tick((limit||now)*.99)});cell(507,14,105,fmt(limit||now));btn(612,14,56,'＋1%',()=>{u.limit=tick((limit||now)*1.01)});btn(668,14,60,'현재가',()=>{u.limit=now});
 btn(357,15,94,'최대 '+short(max),()=>max?sizing(max):'매수 가능 금액 부족');btn(451,15,93,'전량 '+short(q.sellable),()=>q.sellable?sizing(q.sellable):'매도할 주식 없음');btn(544,15,92,'과반까지',()=>required?sizing(required):'이미 과반 보유');
 btn(636,15,92,'75%까지',()=>pos.n*4>=x.issued*3?'이미 75% 이상 보유':sizing(Math.ceil(x.issued*.75)-pos.n));
 cell(357,16,371,'예상 '+n+'주 × '+fmt(limit||now)+' = '+fmt(q.gross)+' · 수수료 '+fmt(q.fees),0);
 // The compact view and the order desk share the same quote, review and settlement.
 if(!u.detail&&!u.operations){
  list.length=0;
  const box=(x,y,w,h,label='',bg=-1,ink=0,run=null,align=0,confirm=false)=>rect(x,y,w,h,label,bg,ink,run,align,confirm);
  const cash=v=>Math.abs(v)>=1e8?short(Math.round(v/K)):fmt(v);
  const acct=who==='personal'?'개인':who===local?'회사':account(who).name;
  const more=(i=0,logs=false)=>{u.detail=true;u.logs=logs;u.info=logs?0:i;u.view=logs?i:0;u.offset=0;u.share=0;u.ratio=x.policy??35};
  box(0,0,730,436,'',91);
  if(!u.dashboard){
   const tab=(x,y,w,h,t,action,on=false)=>box(x,y,w,h,t,on?1:13,on?2:1,action);
   const val=(x,y,w,h,t,c=0,align=2)=>box(x,y,w,h,t,-1,c,null,align);
   const bar=(x,y,w,h)=>box(x,y,w,h,'',1);
   const pct=(n,total=x.issued)=>stakePercent(n,total,2);
   const count=n=>n.toLocaleString('ko-KR');
   // Keep the comparison table on screen during every step of a trade.
   const head=(cuts,y,labels)=>{bar(cuts[0],y,cuts.at(-1)-cuts[0],22);labels.forEach((t,i)=>val(cuts[i],y,cuts[i+1]-cuts[i],22,t,0,i?2:1))};
   const row=(cuts,y,fields,active,fn,marker)=>{
    box(cuts[0],y,cuts.at(-1)-cuts[0],21,'',active?1:-1,0,fn);
    if(marker!=null)box(cuts[0]+3,y+5,8,11,'',marker);
    fields.forEach((t,i)=>{const inset=i||marker==null?0:13;val(cuts[i]+inset,y,cuts[i+1]-cuts[i]-inset,21,t,active?2:0,i?2:1)})
   };
   const cols=[107,214,273,337,385,446,520];
   head(cols,4,['회사명','현재가','등락률','PER','내 지분','평가액']);
   slice.forEach((a,i)=>{
    const f=a===x?f0:fundamentals(a),p=own(a);
    row(cols,27+22*i,[nameOf(a),fmt(a.price),rate(change(a)),f.pe==null?'—':f.pe.toFixed(1),pct(p.n,a.issued),cash(p.value)],a===x,()=>choose(a),[10,12,11,9,14,15,8][all.indexOf(a)%7])
   });
   if(!slice.length){tab(108,50,410,32,'전체 종목 보기',marketHome);return list}
   if(slice.length===1&&filtered.length===1)val(109,62,406,30,'경쟁사가 출범하면 시세표에 추가됩니다',3,0);
   val(108,137,193,22,'상장 '+filtered.length+'곳',3,1);
   if(pages>1){
    tab(304,137,68,22,'이전',()=>{u.page=(u.page+pages-1)%pages});
    val(372,137,79,22,(u.page+1)+' / '+pages,0,0);
    tab(451,137,69,22,'다음',()=>{u.page=(u.page+1)%pages})
   }
   bar(525,4,201,22);val(528,4,143,22,nameOf(x),2,1);tab(672,4,54,22,x.star?'해제':'관심',()=>{x.star=!x.star},x.star);
   const metrics=[['발행 주식',count(x.issued)+'주'],['주당순자산',show(f0.book)],['주당이익',show(f0.eps)],['주가수익비율',f0.pe==null?'—':f0.pe.toFixed(2)+'배'],['배당수익률',pc(x.payout||0,now)],['내 수익률',pos.cost?rate(pos.roi):'—']];
   metrics.forEach(([key,v],i)=>{val(527,27+22*i,94,22,key,3,1);val(621,27+22*i,104,22,v)});
   const hc=[107,244,335,407,520];
   head(hc,163,['주주명','보유 수량','지분율','평가액']);
   const offset=clamp(u.share||0,0,Math.max(0,holders.length-4));
   holders.slice(offset,offset+4).forEach(([key,num],i)=>{
    const label=key==='personal'?'개인 보유':key===String(local)?'내 회사':key==='public'?'일반 주주':account(key)?.name||'기타';
    row(hc,186+i*22,[label,count(num)+'주',pct(num),cash(num*now)],String(who)===key,null)
   });
   val(107,274,292,21,'경영권  '+controller+'   ·   '+(required?'과반까지 '+count(required)+'주':'과반 보유'),3,1);
   if(holders.length>4){tab(400,274,58,21,'위',()=>{u.share=Math.max(0,offset-4)});tab(460,274,60,21,'아래',()=>{u.share=offset+4})}
   bar(525,163,201,22);val(527,163,86,22,'주가 추이',0,1);val(613,163,112,22,fmt(now),2);
   if(series.length>1){
    const py=v=>hi===lo?227:257-60*(v-lo)/(hi-lo),px=i=>529+138*i/(series.length-1);
    for(const y of [197,227,257])bar(528,y,142,1);
    for(let i=1;i<series.length;i++)line(px(i-1),py(series[i-1]),px(i),py(series[i]));
    box(665,py(series.at(-1))-2,5,5,'',10);
    val(671,py(hi)-10,55,20,fmt(hi),2);if(hi!==lo)val(671,247,55,20,fmt(lo),3)
   }else val(526,198,200,55,'첫 종가 집계 중',3,0);
   [30,900,10800].forEach((v,i)=>tab(525+67*i,270,66,25,['30일','30개월','30년'][i],()=>{u.period=v},u.period===v));
   const ic=[107,205,319];
   head(ic,299,['투자자 선택','주문 가능 현금']);
   const ids=investors.slice(2),other=ids.includes(who)?who:ids[(u.ctrl||0)%ids.length];
   ['personal',local,...(other!=null?[other]:[])].forEach((id,i)=>{
    const next=()=>{if(i===2&&who===id&&ids.length>1){u.ctrl=(ids.indexOf(id)+1)%ids.length;investor(ids[u.ctrl])}else investor(id)};
    const liquid=available(id);
    row(ic,322+i*22,[i===0?'개인':i===1?'회사':account(id).name,fmt(liquid).length<=12?fmt(liquid):cash(liquid)],id===who,next)
   });
   val(108,389,211,21,'주문 예약금   '+cash(frozen(who)),3,1);
   val(108,410,211,21,'평가손익   '+pm(pos.gain),0,1);
   if(treasury){buybackPanel(324,299,402,132);return list}
   const depth=Math.max(40,Math.floor(x.issued*.10));
   const queued=s.orders.some(o=>o.stock===pick&&o.id===who);
   const blocked=denied||(queued?'기존 주문 처리 대기':'');
   const buyLimit=blocked?0:Math.min(max,possible,depth),sellLimit=blocked?0:Math.min(100000,depth,Math.max(0,q.sellable));
   const estimate=(buy,units)=>{
    const impact=units>40?Math.min(.1,units/x.issued*2):0;
    const end=tick(now*(1+(buy?impact:-impact)));
    const gross=units*tick((now+end)/2);
    return gross+(buy?fee(gross):-fee(gross))
   };
   bar(324,299,402,22);
   if(u.ask){
    const ask=u.ask,buy=ask.trade==='매수';
    const changed=ask.quote!==now?'가격 변경':ask.units!==pos.n||ask.issued!==x.issued||ask.pending!==held(who,x)?'지분 변경':ask.who!==who||ask.pick!==pick||ask.until<s.date?'주문 시간 만료':n>(buy?buyLimit:sellLimit)?'거래 가능 수량 변경':'';
    val(325,299,400,22,acct+' · '+nameOf(x)+' '+ask.trade+' '+count(n)+'주',2,0);
    val(325,322,400,24,(buy?'예상 결제  ':'예상 수령  ')+cash(estimate(buy,n))+'  (수수료 포함)',0,0);
    val(325,346,400,23,buy?'최대 예약금 '+cash(q.hold)+' · 체결 후 차액 반환':'매도 후 보유 '+count(pos.n-n)+'주',3,0);
    val(325,369,400,23,changed||(ask.saleRisk?'주의 · 과반 지분을 잃습니다':'지분 '+pct(pos.n)+' → '+pct(pos.n+(buy?n:-n))),changed||ask.saleRisk?5:2,0);
    box(324,395,199,36,changed?'다시 검토':'확정',11,1,()=>{u.ask=null;if(changed)return changed;u.buyQty=u.sellQty=0;return ask.fn()},0,true);
    box(526,395,200,36,'취소',8,1,()=>{u.ask=null},0,true)
   }else{
    val(326,299,201,22,acct+' · '+nameOf(x),2,1);
    const steps=[.1,1,5],step=steps[u.step??1];
    steps.forEach((v,i)=>tab(528+i*66,299,65,22,v+'%',()=>{u.step=i},step===v));
    ['매수','매도'].forEach((side,i)=>{
     const y=324+i*43,k=i?'sellQty':'buyQty',cap=i?sellLimit:buyLimit;
     const units=clamp(u[k]||0,0,cap);
     const size=d=>{u[k]=clamp(units+d*Math.max(1,Math.round(step*x.issued/100)),0,cap)};
     const hint=blocked||(i?(safeSale&&pos.n?'과반 보호 중':'매도할 주식 없음'):possible?'주문 가능 현금 부족':'일반 주주 매물 없음');
     box(324,y,28,39,'−',units?13:0,1,units?()=>size(-1):null);
     val(352,y,64,39,pct(units),units?2:3,0);
     box(416,y,28,39,'＋',units<cap?13:0,1,units<cap?()=>size(1):null);
     box(446,y,48,39,i&&q.sellable<=depth?'전량':'최대',cap?13:0,1,cap?()=>{u[k]=cap}:null);
     if(units){
      val(495,y,157,19,count(units)+'주 × '+fmt(now),3);
      val(495,y+19,157,20,(i?'수령 약 ':'결제 약 ')+cash(estimate(!i,units)))
     }else val(495,y,157,39,cap?count(cap)+'주 '+side+' 가능':hint,3,0);
     box(658,y,68,39,side,units?(i?9:12):0,units?0:1,units?()=>trade(side,units):null)
    });
    val(324,408,402,24,orderStatus()||blocked||'＋로 수량을 정하면 예상 금액이 표시됩니다',2,0)
   }
   return list
  }
  box(0,0,730,436,'',91);

  box(5,5,67,33,'개인',who==='personal'?10:13,1,()=>investor('personal'));
  box(73,5,67,33,'회사',who===local?10:13,1,()=>investor(local));
  [['개인 가용액',available('personal')],['회사 가용액',available(local)],['주식 평가액',worth],['평가 손익',gain],['받은 배당금',s.paid[who]||0]].forEach(([l,v],i)=>{
   const selected=i===0&&who==='personal'||i===1&&who===local;
   box(142+93*i,2,92,18,l,selected?1:-1,selected?2:3);
   box(142+93*i,20,92,21,(i===3?sign(v):'')+cash(v),selected?1:-1,i===3&&v<0?3:2)
  });
  box(607,3,118,38,'상장 '+all.filter(a=>a.listed).length+'곳',-1,3);
  // The three columns always refer to the same issuer and investor.
  box(5,73,220,1,'',1);
  ['전체','보유','관심'].forEach((l,i)=>box(5+i*74,44,72,29,l,u.group===l?1:13,u.group===l?2:1,()=>{u.group=l;u.page=0}));
  const mode=u.compare||0;
  const cols=mode?[11,89,139,185,225]:[11,104,158,225];
  const headers=mode===2?['회사명','월별','손익','흑자']:mode===1?['회사명','추이','등락','배당']:['회사명','주가','등락률'];
  headers.forEach((label,i)=>{
   const sort=!mode||i===0;
   box(cols[i],74,cols[i+1]-cols[i],22,label+(sort&&u.sort===i&&(i||u.rev<0)?u.rev>0?' ↑':' ↓':''),-1,3,sort?()=>{u.rev=u.sort===i?-u.rev:-1;u.sort=i;u.page=0}:null,i?2:1)
  });
  slice.forEach((a,i)=>{
   const y=97+i*25,selected=a===x;
   box(6,y,219,25,'',selected?1:-1,0,()=>choose(a));
   if(selected)box(6,y+2,4,21,'',10);
   box(11,y,cols[1]-11,25,nameOf(a),-1,selected?2:0,null,1);
   if(!mode){
    const d=change(a);
    box(104,y,54,25,fmt(a.price),-1,selected?2:0,null,2);
    box(158,y,67,25,rate(d),-1,d>0?5:d<0?3:0,null,2);
    return
   }
   const monthly=mode===2,v=monthly?(a.sector?a.annual||[]:(a.office?.months||[]).map(z=>z.net)).slice(-12):a.history.slice(-30).map(z=>z[1]);
   if(v.length<(monthly?1:2)){box(89,y,136,25,monthly?'첫 결산 전':'종가 집계 중',-1,3);return}
   const last=v.at(-1),d=monthly?last:100*(last-v[0])/v[0];
   if(monthly){
    const scale=Math.max(1,...v.map(Math.abs));
    box(90,y+12,48,1,'',8);
    v.forEach((p,k)=>{const h=Math.max(1,Math.round(Math.abs(p)*10/scale));if(p)box(90+4*(12-v.length+k),p<0?y+13:y+12-h,3,h,'',p<0?12:11)})
   }else{
    const min=Math.min(...v),span=Math.max(...v)-min;
    const px=k=>91+44*k/(v.length-1),py=k=>span?y+21-18*(v[k]-min)/span:y+12;
    for(let k=0;k<8;k++){const j=Math.round((v.length-1)*k/8),end=Math.round((v.length-1)*(k+1)/8);if(end>j)line(px(j),py(j),px(end),py(end))}
   }
   box(139,y,49,25,monthly?sign(last)+cash(last):rate(d),-1,d>0?5:d<0?3:0,null,2);
   box(188,y,37,25,monthly?v.filter(z=>z>0).length+'/'+v.length:pc(a.payout||0,a.price),-1,0,null,2)
  });
  if(!slice.length){
   box(7,112,214,30,u.group==='관심'?'관심 종목이 없습니다':'보유한 주식이 없습니다',-1,3);
   box(17,148,194,32,'전체 종목 보기',13,1,()=>{u.group='전체';u.page=0});return list
  }
  if(slice.length<=6&&u.group==='전체'){
   box(8,251,214,24,'상장 '+filtered.length+'곳   ·   보유 '+port.length+'곳',-1,3);
   if(rivals().length<s.target)box(8,276,214,24,'경쟁사는 출범과 함께 상장됩니다',-1,0)
  }
  if(pages>1){
   box(6,324,59,29,'이전',13,1,()=>{u.page=(u.page+pages-1)%pages});
   box(66,324,99,29,(u.page+1)+'/'+pages,-1,3);
   box(166,324,59,29,'다음',13,1,()=>{u.page=(u.page+1)%pages})
  }else box(6,324,219,29,filtered.length+'종목   ·   회사를 선택하세요',-1,3);
  ['주가 비교','손익 비교'].forEach((l,i)=>box(6+110*i,355,109,32,mode===i+1?'시세 복귀':l,mode===i+1?10:13,1,()=>{u.compare=mode===i+1?0:i+1}));
  box(6,390,219,41,'현재 종목  '+nameOf(x),1,2);

  box(228,44,2,387,'',1);box(523,44,2,387,'',1);
  box(233,44,287,28,'',1);
  box(238,44,208,28,nameOf(x)+' · '+sector(x),-1,2,null,1);
  box(449,44,71,28,x.star?'관심 해제':'관심 ＋',x.star?10:13,1,()=>{x.star=!x.star});
  const b=x.branch,city=s.towns[b?.town],branch=b?.tenant?b:city?.lots?.[b?.tile];
  const report=u.report;
  box(233,74,141,25,fmt(now)+'   '+rate(change(x)),-1,change(x)<0?3:2,null,1);
  [30,180,365].forEach((d,i)=>box(375+49*i,74,47,25,['30일','180일','1년'][i],u.period===d?1:13,u.period===d?2:1,()=>{u.period=d;u.report=false}));
  if(series.length>1){
   const py=p=>hi===lo?135:164-57*(p-lo)/(hi-lo),px=i=>240+210*i/(series.length-1);
   for(const y of [107,135,164])box(237,y,216,1,'',1);
   for(let i=1;i<series.length;i++)line(px(i-1),py(series[i-1]),px(i),py(series[i]));
   box(447,py(series.at(-1))-3,6,6,'',10);
   box(454,100,65,22,fmt(hi),-1,2,null,2);if(hi!==lo)box(454,150,65,22,fmt(lo),-1,3,null,2)
  }else box(234,102,285,67,'첫 종가 집계 중 · 현재가 '+fmt(now),-1,3);
   const v=(x.sector?x.annual:(x.office?.months||[]).map(z=>z.net)).slice(-12),span=Math.max(1,...v.map(Math.abs));
   // Native transport turnover and vehicle asset values do not cross the engine bridge.
   // Show only settled property turnover and label the scope of the net asset estimate.
   let debt=(account(pick)?.loan||0)*K,assets=balance(pick),sales=b?.tenant&&v.length?b.sales:null;
   for(const t of values(s.towns)){
    const h=t.home;
    if(owns(h,pick)){assets+=h.basis||0;debt+=h.loan+h.deposit}
    for(const m of [...t.media,...values(t.startups||{})])if(owns(m,pick)){assets+=m.cost;debt+=m.ad?.paid||0}
    for(const lot of values(t.lots||{}))if(lot.owner===pick){
     assets+=appraisal(t,lot).sale;
     const latest=lot.history?.[0];
     if(latest?.[0]===s.month&&Number.isFinite(latest[1]))sales=(sales??0)+latest[1]
    }
   }
   for(const a of values(s.listings))assets+=qty(a,pick)*a.price;
  const facts=[['회사 현금',balance(pick)],['사업장 월매출',sales],['도시사업 월순익',v.at(-1)],['부채·예수금',debt],['추정 순자산',assets-debt],['시가총액',x.issued*now]];
  facts.forEach(([k,z],i)=>{
   const px=233+(i%3)*96,py=173+Math.floor(i/3)*41;
   box(px,py,95,20,k,1,3);
   box(px,py+20,95,21,z==null?'미집계':cash(z),1,z<0?5:2)
  });
  box(233,256,110,28,report?'주가 차트':'회사 개요',13,1,()=>{u.report=!u.report});
  if(b&&city)box(345,256,175,28,city.name+' '+b.tile+'번지 · 지도 이동',13,1,()=>{located=camera=b.tile;return '사업장으로 지도를 이동했습니다'});
  else box(345,256,175,28,'발행 '+x.issued.toLocaleString('ko-KR')+'주',-1,0);
  const buyDisabled=denied||n>max,sellDisabled=denied||n>q.sellable;
  const block=Math.ceil(x.issued/20),blockQuote=quoteLimits(x,who,block,0);
  box(528,44,197,28,treasury?'회사 계좌 · 자사주':acct+' 계좌 · 시장가 주문',1,2);
  const pair=(y,label,value,ink=0)=>{box(531,y,83,23,label,-1,3,null,1);box(614,y,109,23,value,-1,ink,null,2)};
  pair(74,'가용액',cash(available(who)),2);
  pair(97,'보유 수량',pos.n.toLocaleString('ko-KR')+'주');
  pair(120,'내 지분',stakePercent(pos.n,x.issued,2),2);
  pair(143,'평균 단가',pos.n?fmt(Math.round(pos.avg)):'—');
  pair(166,'평가 손익',pos.n?sign(pos.gain)+cash(pos.gain):'—',pos.gain<0?3:pos.gain>0?5:0);
  pair(189,'배당률',pc(x.payout||0,now));
  if(treasury)buybackPanel(528,214,197,217);
  else{
  box(528,214,46,32,'−',13,1,()=>sizing(n-1));
  box(575,214,103,32,n+'주',1,2);
  box(679,214,46,32,'＋',13,1,()=>sizing(n+1));
  box(528,248,63,32,'＋10',13,1,()=>sizing(n+10));
  box(593,248,66,32,'최대',13,1,()=>max?sizing(max):'매수 가능 금액 부족');
  box(661,248,64,32,'전량',13,1,()=>q.sellable?sizing(q.sellable):'매도할 주식 없음');
  }
  if(!u.ask||treasury){
   if(report){
    const f=fundamentals(x);
    const ratios=[['주당이익',f.eps==null?'미집계':fmt(Math.round(f.eps))],['주당순자산',show(f.book)],['주가수익비율',f.pe==null?'—':f.pe.toFixed(1)+'배']];
    ratios.forEach(([k,z],i)=>{box(233+96*i,288,95,21,k,-1,3);box(233+96*i,309,95,21,z,-1,2)});
    box(233,334,287,23,'도시사업 월순익 · 최근 12개월',1,0);
    if(!v.length)box(233,359,287,38,'첫 결산 전',-1,3);
    else{box(238,378,275,1,'',8);v.forEach((a,i)=>{const h=Math.ceil(Math.abs(a)*17/span);if(h)box(241+(12-v.length+i)*23,a<0?379:378-h,16,h,'',a<0?12:11)})}
   }else{
    const stakes=holders.length<=4?holders:[...holders.slice(0,3),['rest',sum(holders.slice(3).map(z=>z[1]))]];
    box(233,286,287,24,'경영권  ·  '+controller,1,0);
    let start=234;
    stakes.forEach(([key,count],i)=>{
     const label=key==='personal'?'개인':key===String(local)?'내 회사':key==='public'?'일반 주주':key==='rest'?'외 '+(holders.length-3)+'곳':account(key)?.name||'기타';
     const color=[10,13,11,8][i],w=count*285/x.issued;
     if(w>=1)box(start,313,w,9,'',color);start+=w;
     const left=234+(i%2)*144,top=325+Math.floor(i/2)*33;
     box(left,top+11,8,8,'',color);
     box(left+9,top,77,33,label,-1,0,null,1);
     box(left+86,top,55,33,(count*100/x.issued).toFixed(2)+'%',-1,2,null,2)
    });
   }
   box(233,399,141,32,'주주 구성 >',13,1,()=>more(0));
   box(376,399,144,32,'경영권 >',13,1,()=>more(2));
   if(treasury)return list;
   box(528,282,197,27,(x.issued%20?'약 ':'')+'5% 예상 '+cash(blockQuote.gross+blockQuote.fees),n===block?10:13,1,()=>sizing(block));
   box(528,310,197,22,'주문 '+(100*n/x.issued).toFixed(2)+'% · 수수료 '+fmt(q.fees),-1,0);
   box(528,333,197,29,buyDisabled?(denied?'매수 제한':'매수 한도 '+max+'주'):'매수  '+cash(q.gross+q.fees),buyDisabled?0:12,buyDisabled?1:0,buyDisabled?null:()=>trade('매수'));
   box(528,364,197,29,sellDisabled?(denied?'매도 제한':q.sellable?'매도 가능 '+q.sellable+'주':'매도할 주식 없음'):'매도  '+cash(q.gross-q.fees),sellDisabled?0:13,1,sellDisabled?null:()=>trade('매도'));
   const msg=orderStatus();
   const hint=denied||(buyDisabled?'필요 예약금 '+cash(q.hold):safeSale?'과반 유지 · 최대 '+q.sellable+'주':'매수 예약금 '+cash(q.hold));
   box(528,395,197,35,msg||hint,-1,denied||buyDisabled?2:3)
  }else{
   const ask=u.ask,selling=ask.trade==='매도',stake=n=>stakePercent(n,x.issued,2);
   const expected=available(who)+(selling?q.gross:-q.gross)-q.fees;
   const changed=ask.quote!==now?'가격 변경 · 재확인':ask.units!==pos.n||ask.issued!==x.issued||ask.pending!==held(who,x)?'지분 변경 · 재확인':!selling&&available(who)<q.hold?'가용 자금 부족 · 재확인':'';
   box(324,289,401,98,'',91);
   box(326,291,397,24,acct+' 계좌  ·  '+nameOf(x)+'  ·  시장가 '+ask.trade+' '+n+'주',-1,2);
   box(326,315,397,24,(selling?'예상 수령 ':'예상 결제 ')+cash(q.gross+(selling?-q.fees:q.fees))+'  ·  수수료 '+fmt(q.fees)+(selling?' 차감':' 포함'),-1,0);
   box(326,339,397,23,'지분 '+stake(pos.n)+' → '+stake(pos.n+(selling?-n:n))+'  ·  예상 가용액 '+cash(expected),-1,2);
   box(326,362,397,23,changed||(ask.saleRisk?'주의 · 내 회사의 과반 지분을 잃습니다':selling?'다음 경제일 체결 시도 · 전량 체결 기준':'예약금 '+cash(q.hold)+'  ·  예약 후 가용액 '+cash(available(who)-q.hold)),-1,changed||ask.saleRisk?5:3);
   box(324,392,199,39,changed?'다시 검토':'확정',11,1,()=>{u.ask=null;return changed||(ask.pick!==pick||ask.who!==who||ask.until<s.date||s.listings[pick]!==x?'조건 변경 · 재확인':ask.fn())},0,true);
   box(526,392,199,39,'취소',8,1,()=>{u.ask=null},0,true)
  }
  return list
 }
 // Scope the execution notice to the submitted order, even when several orders
 // for the same stock are crossed on the same day or at multiple prices.
 function orderStatus(){
  const r=u.receipt;
  if(!u.msg?.startsWith('주문 접수')||!r||r.id!==who||r.stock!==pick)return u.msg;
  const pending=s.orders.find(o=>o.seq===r.seq);
  if(!r.filled)return pending?u.msg+' · 체결 대기':'미체결 · 주문 종료';
  const status=r.filled===r.units?'체결':'부분 체결';
  const tail=pending?' · 대기 '+pending.left+'주':r.filled<r.units?' · 잔량 종료':'';
  return r.side+' '+status+' '+r.filled+'주 · 평단 '+fmt(Math.round(r.value/r.filled))+tail
 }
 function trade(side,units=u.size){
  if(!Number.isSafeInteger(units)||units<1)return '주문 수량을 확인하세요';
  u.size=units;
  const n=units,q=quoteLimits(x,who,n,limit);
  if(safeSale)q.sellable=Math.max(0,q.sellable-Math.floor(x.issued/2)-1);
  const saleRisk=who==='personal'&&pick===local&&pos.n*2>x.issued&&(q.sellable-n)*2<=x.issued&&!safeSale;
  const pending=held(who,x),issued=x.issued;
  if(denied)return denied;
  if(side==='매도'&&n>q.sellable)return safeSale?'보호 모드 · 과반 지분을 유지해야 합니다':'매도 가능 수량 부족';
  if(side==='공개매수'&&n>possible)return '일반 주주 물량 부족';
  if(side==='매수'&&n>x.issued-pos.n)return '발행 주식 수 초과';
  let cash=side==='공개매수'?q.gross+q.fees:q.hold;
  if(side!=='매도'&&available(who)<cash)return '선택한 계좌의 가용액 부족';
  review(side+' '+n+'주 · '+(side==='매도'?'예상 수령 ':'확보액 ')+fmt(side==='매도'?q.gross-q.fees:cash),()=>{
   if(!canAct(who)||!x.listed||s.listings[pick]!==x)return '거래 권한 변경';
   if(side==='매도'&&s.mode===1&&pick===local&&who==='personal'&&(qty(x,who)-held(who,x)-n)*2<=x.issued)return '보호 모드 · 과반 지분 유지';
   if(qty(x,who)!==pos.n||x.issued!==issued||held(who,x)!==pending)return '지분 변경 · 재확인';
   if(!limit&&side!=='공개매수'&&x.price!==now)return side+' 가격 변경 · 재확인';
   if(!limit&&side==='매수'&&x.price>q.cap)return '매수 한도 초과 · 재확인';
   if(side==='공개매수')return propose(x,who,n,limit||now);
   const seq=s.next,result=order(x,who,side==='매수',n,limit,30,q.cap);
   if(s.next!==seq)u.receipt={seq,id:who,stock:pick,side,units:n,filled:0,value:0};
   return result
  })
  u.ask.trade=side;u.ask.saleRisk=side==='매도'&&saleRisk;u.ask.delta=side==='매도'?q.gross-q.fees:-cash;
  Object.assign(u.ask,{pending,issued,units:pos.n,quote:now});
 }
 cell(357,17,123,'매수',12,0,()=>trade('매수'));cell(480,17,125,'매도',8+1,0,()=>trade('매도'));
 cell(605,17,123,x.tender?'공개매수 중':'공개매수',10,1,()=>trade('공개매수'));
 const action=u.ask?.trade;
 cell(357,18,371,u.ask?.saleRisk?'주의 · 매도 후 내 회사의 과반 지분을 잃습니다':action?('전량 체결 시 '+stakePercent(pos.n+(action==='매도'?-n:n),x.issued,2)+' · '+(action==='매도'?'예상 잔액 ':'예약 후 가용 ')+fmt(available(who)+u.ask.delta)):'일반 주주 '+possible+'주 · '+(required?'과반까지 '+required+'주':'과반 보유')+' · '+(x.tender?'청약 중':'시장가 당일 한정'),1,2);
 if(u.ask){
  const ask=u.ask;
  cell(357,19,231,ask.label,6,2);
  cell(588,19,70,'확정',11,1,()=>{u.ask=null;return ask.pick!==pick||ask.who!==who||ask.until<s.date||s.listings[pick]!==x?'조건 변경 · 재확인':ask.fn()},0,true);
  cell(658,19,70,'취소',8,1,()=>{u.ask=null},0,true)
 }else cell(357,19,371,orderStatus()||'주문은 다음 경제일부터 체결 · 공개매수 5일',0,2);
 return list
}
const labelBytes=new TextEncoder();

// Match sprite opacity in world coordinates, independent of zoom and viewport scroll.
let assetHits=[];
function anchor(tile,x,y){
 let p=links[tile];if(!p)return;
 p[2]=x;p[3]=y
}
function findAsset(x,y,ground){
 if(root.City?.modern){
   const chosen=root.City.modern.pick(x,y,ground,located);
   located=0;return chosen
  }
 let front=-Infinity,selected=0;
 for(let tile in links){
  const [,kind,ax,ay]=links[tile];
  if(ay===undefined||ay<front)continue;
  const i=x-ax+128,j=y-ay+320;
  if(i<0||j<0||i>=256||j>=384)continue;
  if(City.images[kind-1]?.[(j*256+i)*5+3]>=60){selected=Number(tile);front=ay}
 }
 return selected||ground
}
function openAsset(tile,townId){
 const t=s.towns[townId];if(!active()||!t)return 0;
 if(!Number.isSafeInteger(tile)||tile<=0)return 0;
 const entry=links[tile],index=entry?.[0]===townId?entry[1]-1:-1;
 ui.asset={tile,townId,index,info:cityInfo(tile),picture:root.City?.modern?.preview(tile)??(index>=0?index*4:null),detail:false,unit:30,loan:36000*K,price:100,rate:t.home.rate,term:t.home.term||12,offer:112000*K,msg:'',newFirm:false};
 assetHits=[];
 const a=t.lots?.[tile];
 if(a&&!a.work&&!a.industry&&!a.shop?.length&&!s.listings[a.owner]?.sector&&
    (projects[a.built]?.[0]||a.business?.name)==='낚시터'&&
    (!(a.needsRoad||a.tourism)||a.connected)&&typeof root.CityVenueGames?.fishing==='function'){
  enterVenue(ui.asset,'낚시터')
 }
 return 1
}
function pressAsset(x,y){
 let u=ui.asset;if(!u)return;
 let c=assetHits.find(c=>x>=c.x&&y>=c.y&&x<c.x+c.w&&y<c.y+c.h);if(!c)return;
 assetHits=[];u.msg='';
 if(u.ask&&!c.confirm){u.ask=null;u.msg='기존 확인을 취소했습니다';return}
 const msg=c.run();if(typeof msg==='string')u.msg=msg;
 if(camera&&/^지도( 중심)?( 이동)?$/.test(c.label))u.msg='지도 중심을 옮겼습니다. 왼쪽 위 ×로 창을 닫으면 위치가 보입니다.'
}
function repairUnit(h,unit,condition){
 if(!canAct(local)||!owns(h)||!h.units.includes(unit)||unit.sold||unit.repair||unit.rent||unit.deposit||unit.condition!==condition||condition>=100)return '수리 조건 변경';
 if(available(local)<200*K)return '회사 가용 자금 부족';
 transfer(local,-200*K,'수리비');unit.open=false;unit.repair=1;return '수리 시작'
}
function housingMarket(t){return {demand:Math.min(40,Math.floor(t.pop/4)),fair:30000+Math.round(t.traffic*120+t.brand*55)}}
// A lease belongs to the selected urban lot, including after municipal redevelopment.
function lot(t,tile){
 const lots=t.lots??={};
 return lots[tile]??={tile,owner:'public',condition:90,rate:24*K,lease:0,rent:0,auto:true,care:1,net:0,total:0,history:[]}
}
// Design number, construction price, months, rent premium, operating overhead.
const projects=[['카페',304,800,2,8,2],['식당',298,1200,3,13,4],['제과점',305,950,2,10,3],['여관',299,1500,4,16,5],['호텔',300,5000,8,46,16],['영화관',297,3000,6,30,10],['사우나',320,2200,4,23,8],['백화점',307,6500,9,55,18],['주유소',316,1700,3,17,5],['주택',176,600,2,6,1],['연립주택',207,1100,3,10,2],['공연장',303,3500,6,33,11]];
projects.push(...'카지노 목욕탕 동물원 PC방 당구장 수족관 워터파크 식물원 전망대 케이블카 볼링장 노래방 서점 캠핑장 미니골프장'.split(' ').map((name,i)=>[name,30+i,[95000,1800,10500,2200,1700,13500,14400,6200,7500,13800,4100,2600,2000,3800,4900][i],[10,3,8,3,3,10,10,5,7,10,4,4,3,4,5][i],0,0]));
projects.push(['낚시터',46,3900,4,0,0],['오락실',47,2500,3,0,0]);
// Acquisition costs are conserved across redevelopment. Only earnings settled
// under the current owner can support a premium above that cost.
function pricedLot(a,q){
 let value=q.value;
 if(a.owner!=null&&a.owner!=='public'&&!a.bank){
  const legacy=a.completed!=null&&projects[a.built]?projects[a.built][2]*K+4140*K:null;
  const basis=a.lotBasis??legacy;
  if(basis!=null){
   const since=Math.max(a.basisMonth??-1,a.completed??-1);
   const settled=(a.history||[]).filter(v=>v[0]>since).slice(0,12);
   const positive=Math.max(0,sum(settled.map(v=>v[3]||0)));
   const premium=Math.floor(positive*clamp(settled.length-3,0,9)/3);
   value=Math.min(value,basis+premium)
  }
 }
 return {...q,value,sale:Math.floor(value*.98)}
}
function appraisal(t,a){
 const m=a.bank?root.CityBank:a.business?root.CityBusiness:null;if(m&&!a.shop?.length&&!a.industry)return pricedLot(a,m.quote(t,a));
 const plan=projects[a.built];const fair=((plan?.[4]||0)+14+Math.floor(a.condition/10)+Math.min(8,Math.floor(t.pop/1000))+Math.min(8,Math.floor(t.traffic/10)))*K;
 const value=fair*180;
 return pricedLot(a,{fair,value,cost:(2+a.care*2+(plan?.[5]||0))*K})
}
const goods=[['커피',180,310,150],['카메라',3600,5600,8],['필름',330,560,65],['통조림',120,210,200],['차',150,280,160],['초콜릿',220,400,125]];
function sources(t,i){
 const [,base]=goods[i],port=treasury(t).port||treasury(t).dock;
 return [['지역 도매',base,Math.ceil(base*.04),70],['전문 공급',Math.ceil(base*1.14),Math.ceil(base*.07),92],...(port?[['항구 수입',Math.ceil(base*.78),Math.ceil(base*.15),78]]:[])]
}
function retailMonth(t,a){
 let revenue=0,expenses=appraisal(t,a).cost,id=a.owner;
 for(let line of a.shop){
  const [,base,list,volume]=goods[line.i],source=sources(t,line.i)[line.vendor];
  const unit=source?source[1]+source[2]:0;
  let bought=unit&&!line.stop?Math.max(0,Math.min(line.target-line.stock,Math.floor((available(id)-expenses)/unit))):0;
  // Preserve the cost of older inventory across supplier switches. Old saves
  // have no cost basis, so wait for that stock to clear before reporting it.
  if(!line.stock)line.stockCost=0;
  // Old stock retains its quality until sold, including across supplier changes.
  const prior=line.stockQuality??line.quality;
  if(bought)line.stockQuality=(prior*line.stock+source[3]*bought)/(line.stock+bought);
  else if(line.stock)line.stockQuality=prior;
  if(Number.isFinite(line.stockCost))line.stockCost+=bought*unit;
  line.shortOrder=!!unit&&!line.stop&&line.stock+bought<line.target;
  line.stock+=bought;expenses+=bought*unit+K;
  const quality=line.stock?line.stockQuality:line.quality;
  line.demand=Math.max(0,Math.floor(volume*Math.min(2,.28+t.pop/9000+t.traffic/90)*(quality/75)*clamp(2.6-1.6*line.price/list,0,2)));
  line.sold=Math.max(0,Math.min(line.stock,line.demand,Math.floor((available('public')-revenue)/line.price)));
  const soldCost=!line.sold?0:Number.isFinite(line.stockCost)?Math.round(line.stockCost*line.sold/line.stock):null;
  line.receipts=line.sold*line.price;
  line.gross=soldCost===null?null:line.receipts-soldCost;
  if(Number.isFinite(line.stockCost))line.stockCost-=soldCost;
  line.stock-=line.sold;line.bought=bought;revenue+=line.receipts;
  (line.months??=[]).push([line.sold,line.stock,line.gross]);if(line.months.length>12)line.months.shift();
 }
 a.net=revenue-expenses;a.total+=a.net;
 transfer(id,a.net,'직영점 '+a.tile+' 순현금흐름');transfer('public',-a.net,'상품 거래 및 점포 유지');
 a.history.unshift([s.month,revenue,expenses,a.net]);a.history.length=Math.min(12,a.history.length)
}
function operator(t,a,title=''){
 if(a.work||a.shop?.length||a.industry||s.listings[a.owner]?.sector)return;
 const name=projects[a.built]?.[0]||title.split(' · ')[0];
 if(a.owner==='public'&&name&&name!=='도시 건물'&&(a.bank||a.business)&&name!==(a.bank||a.business).name){delete a.bank;delete a.business;a.history=[]}
 const model=a.bank?root.CityBank:a.business?root.CityBusiness:root.CityBank?.is(name)?root.CityBank:root.CityBusiness?.is(name)?root.CityBusiness:null;
 if(!model)return;
 if(!a.bank&&!a.business){
  model.init(t,a,name);
  if(a.owner!=='public'&&a.built==null){const pic=root.City?.modern?.preview?.(a.tile);if(pic!=null)a.design=pic>>2}
  if(a.owner!=='public'||a.lease){a.history=[];a.lease=0;a.rent=0;a.net=0;a.auto=false}
 }
 return model
}
function runVenue(t,a,m){
 const income=a.bank?m.month(t,a,Math.max(0,available('public'))):m.month(t,a);
 const b=a.bank||a.business;
 transfer('public',-income,b.name+' 결산');transfer(a.owner,income,b.name+(a.bank?' 배당금':' 영업손익'));
 a.net=income;a.total+=income;
 a.history.unshift([s.month,a.bank?b.interest+b.fees:b.revenue,a.bank?b.expense+b.loss+b.cost:b.cost,b.net,b.units||0]);
 a.history.length=Math.min(12,a.history.length)
}
function lotMonth(t,a){
 if(a.work>0){
  a.net=0;a.history=[];
  if(!--a.work){
   a.built=a.project;a.condition=100;a.rate=appraisal(t,a).fair;a.auto=a.built!==7;
   if(operator(t,a))a.auto=false;
   a.completed=s.month;note(t.name+' '+a.tile+'번지 '+projects[a.built][0]+' 준공')
  }
  return
 }
 if(a.owner==='public'){if(a.lease&&!--a.lease)a.rent=0;return}
 if(!account(a.owner))return;
 if(a.industry&&globalThis.CityIndustry)return globalThis.CityIndustry.month({a,t,s,transfer,available,K});
 if(a.shop?.length)return retailMonth(t,a);
 const m=operator(t,a,root.City?.modern?.description?.(a.tile)||'');if(m)return runVenue(t,a,m);
 const {fair,cost}=appraisal(t,a);
 const id=a.owner,code='건물 '+a.tile;
 if(!a.lease&&a.auto&&a.condition>=45&&a.rate<=fair&&available('public')>=a.rate){a.lease=12;a.rent=a.rate}
 const occupied=Number(a.lease>0);
 const paid=a.lease&&available('public')>=a.rent?a.rent:0;
 if(paid){transfer('public',-paid,code+' 월세');transfer(id,paid,code+' 임대 수입')}
 if(a.lease&&!--a.lease)a.rent=0;
 transfer(id,-cost,code+' 관리비');transfer('public',cost,code+' 관리 수입');
 a.condition=clamp(a.condition+[-3,-1,1][a.care],0,100);
 a.net=paid-cost;a.total+=a.net;a.history.unshift([s.month,paid,cost,a.net,occupied]);a.history.length=Math.min(12,a.history.length)
}
// Rental figures exclude sales of individual homes, debt service and deposits.
function rentalSummary(t,a,prop){
 if(prop){
  const leases=a.history.filter(v=>v[4]!=null).slice(0,12);
  const months=leases.length;
  const trend=months?'최근 '+months+'개월 임대 '+sum(leases.map(v=>v[4]))+'개월':'임대 이력 집계 전';
  return trend+' · '+(a.lease?'계약':'적정')+' 월세 기준 연 수익률 '+pc(12*((a.lease?a.rent:prop.fair)-prop.cost),prop.value)
 }
 const remaining=40-(a.sold||0);
 if(!remaining)return '전체 분양 완료 · 임대 가능 호실 없음';
 const count=occupancy(a).length,prev=t.history.at(-2);
 const change=prev?' · 전월 대비 '+sign(count-prev[2])+(count-prev[2])+'호':'';
 return '입주율 '+pc(count,remaining)+change+' · 잔여 평가액 기준 연 수익률 '+pc(12*noi(a),a.ask*remaining/40)
}
// Municipal ledgers are serialized with the town and use the same thousandths as firms.
const policies=['주택 공급','도로와 기반시설','균형 개발','기금 비축'];
const national=['지역 균형','주택 우선','항만 도시'];
let offices=new Map(),dockRequest=0,ready=false,lastSurvey=-1;
function treasury(t){
 return t.council??={cash:0,policy:2,rate:5,gift:0,contributions:0,spent:0,tax:0,growth:0,history:[],hall:0,port:0,palace:0,people:t.pop}
}
function country(){
 return s.state??={capital:null,policy:0,cash:0,spend:0,rate:10}
}
function taxes(t,accounts){
 const m=treasury(t),nation=country(),base=Math.round(t.pop*12);
 // The city alone sets each month's budget, including after loading an older save.
 const pressure=occupancy(t.home).length>=36 || t.pop>m.people;
 m.policy=pressure||m.cash<140*K?0:(t.pop>=1500&&m.cash>=360*K?1:2);
 m.rate=m.cash>=1000*K?3:m.cash<100*K?6:5;
 nation.rate=10;
 let business=0;
 function levy(a,net,category){
  if(a.owner==='public'||!account(a.owner))return;
  const v=net>0?Math.max(0,Math.min(Math.floor(net*m.rate/100),available(a.owner))):0;
  if(v){transfer(a.owner,-v,t.name+' 사업세');business+=v}
  const book=accounts.get(a.owner);rivalSites.record(a,net,v);
  if(book){book[category]+=net||0;book.tax+=v;book.count++}
 }
 levy(t.home,t.home.net,'rent');
 for(let a of values(t.lots||{}))levy(a,a.net,a.industry?'production':a.shop?.length||a.bank||a.business?'retail':'rent');
 for(let a of [...t.media,...values(t.startups||{})])if(!a.wait)levy(a,a.profit,'media');
 rivalSites.operate(t,levy);m.tax=business+base;m.business=business;m.resident=base;
 m.share=Math.floor(m.tax*nation.rate/100);nation.cash+=m.share;m.cash+=m.tax-m.share;
 m.delta=t.pop-m.people;m.people=t.pop
}
function develop(regions){
 let n=country();
 const shortage=regions.filter(t=>treasury(t).policy===0).length;
 const coast=regions.some(t=>treasury(t).port||treasury(t).dock);
 n.policy=shortage>regions.length/2?1:coast&&s.month%4===0?2:0;
 let eligible=regions.filter(t=>{
  let m=treasury(t);return m.policy!==3&&(n.policy===0||n.policy===1&&m.policy===0||n.policy===2&&(m.port||m.dock))
 });
 const grant=eligible.length?Math.min(250*K,Math.floor(n.cash/eligible.length)):0;
 n.spend=grant*eligible.length;n.cash-=n.spend;
 const history=n.history??=[];
 history.push([s.month,sum(regions.map(t=>t.council.share)),n.spend,n.cash]);
 if(history.length>12)history.shift();
 let chosen=new Set(eligible);
 for(let t of regions){
  const m=treasury(t);m.grant=chosen.has(t)?grant:0;m.cash+=m.grant;
  const unit=[100,180,140,1][m.policy]*K,cap=[6,8,7,0][m.policy];
  // Ordinary town growth belongs to the engine. Extra growth needs actual
  // transport service or a finite donation budget, even in a wealthy town.
  m.giftBudget=Math.min(m.cash,(m.giftBudget||0)+m.gift);
  const services=Math.min(4,Math.floor((t.traffic+Math.min(15,t.mail/30))/15));
  const gifts=Math.floor(Math.sqrt(m.giftBudget/unit));
  const boost=Math.min(cap,services+gifts,Math.floor(Math.sqrt(m.cash/unit)));
  m.giftBudget=Math.max(0,m.giftBudget-boost*unit);
  m.spent=boost*unit;m.cash-=m.spent;m.growth=boost;
  m.history.unshift([s.month,m.tax,m.gift,m.grant,m.spent,m.cash,m.delta,t.pop,t.traffic,t.mail]);m.history.length=Math.min(12,m.history.length);
  m.lastGift=m.gift;m.gift=0
 }
}
function contribute(t,amount){
 let m=treasury(t);
 if(!Number.isSafeInteger(amount)||amount<=0||!canAct(local)||available(local)<amount)return '회사 가용 자금 부족';
 transfer(local,-amount,t.name+' 도시 발전 기부');m.gift+=amount;m.cash+=amount;m.contributions+=amount;
 note(t.name+' 시청에 '+fmt(amount)+' 기부');return '기부 완료 · 다음 월간 예산 집행에 반영됩니다'
}
// Public schools use surveyed vacant land. A catchment is an estimate, not
// additional passengers, company assets, or an extra municipal subsidy.
const schools=[
 ['kg','유치원',100,30,15,'놀이와 돌봄 중심의 유아 교육','반'],
 ['primary','초등학교',250,60,22,'읽기와 수학 등 기초 교육','학급'],
 ['middle','중학교',600,30,25,'교과 수업과 진로 탐색','학급'],
 ['high','고등학교',1000,30,24,'진학 준비와 직업 교육','학급'],
 ['university','대학교',1800,40,40,'전공 교육과 연구','학과']
];
const schoolSites=new Map();
function assignSchools(){
 const towns=values(s.towns).sort((a,b)=>b.pop-a.pop||a.id-b.id);
 const relocating=new Map();
 // Reserve every still-valid campus before planning new ones in nearby towns.
 for(const t of towns){
  const old=t.schools||{},pool=schoolSites.get(t.id);t.schools={};
  for(const [k,,min] of schools){
   const a=old[k],p=pool?.get(a?.tile);
   if(t.pop<min||!a)continue;
   if(!p||offices.has(p.tile)){relocating.set(t.id+':'+k,a.history);continue}
   a.road=p.road;t.schools[k]=a;offices.set(p.tile,{id:t.id,k})
  }
 }
 for(const t of towns){
  const pool=schoolSites.get(t.id);if(!pool)continue;
  const taken=values(t.schools).map(a=>pool.get(a.tile));
  for(const [k,,min] of schools){
   if(t.pop<min||t.schools[k])continue;
   let best,score=Infinity;
   for(const p of pool.values()){
    if(offices.has(p.tile))continue;
    let cost=p.x*p.x+p.y*p.y+(p.road?0:100);
    for(const q of taken)cost+=Math.max(0,4-Math.abs(q.x-p.x)-Math.abs(q.y-p.y))*45;
    if(cost<score||cost===score&&p.tile<best.tile){best=p;score=cost}
   }
   if(!best)break;
   taken.push(best);
   t.schools[k]={tile:best.tile,road:best.road,history:relocating.get(t.id+':'+k)||[]};
   offices.set(best.tile,{id:t.id,k})
  }
 }
 schoolSites.clear()
}
function enrollment(t,info){
 const [k,,,ratio,size]=info,a=t.schools[k];
 const demand=Math.round(t.pop*ratio/1000);
 const groups=Math.max(1,Math.ceil(demand/size)),capacity=groups*size;
 const access=Math.min(1,(a.road ? .92 : .72)+Math.min(.08,Math.max(0,t.traffic)/1250));
 const students=Math.round(demand*access),teachers=Math.max(groups,Math.ceil(students/(k==='kg'?10:16)));
 return {demand,groups,capacity,students,teachers}
}
const civic={
 reset(){offices.clear();schoolSites.clear();ready=false;dockRequest=0},
 begin(){
  const towns=values(s.towns),n=country();
  if(!s.towns[n.capital])n.capital=towns.slice().sort((a,b)=>b.pop-a.pop||a.id-b.id)[0]?.id??null;
  offices.clear();schoolSites.clear();ready=true;
  for(let t of towns){let m=treasury(t);m.hall=m.palace=m.port=0}
 },
 need(id){const m=treasury(s.towns[id]);return (!m.hall||id===country().capital&&!m.palace?1:0)|(!m.port&&!m.dock?2:0)},
 claim(id,tile,type){
  const t=s.towns[id],m=treasury(t);
  if(!offices.has(tile)&&!links[tile]&&!t.lots?.[tile]){
   let k=type===2?'port':!m.hall?'hall':id===country().capital?'palace':'';
   if(k&&!m[k]){offices.set(tile,{id,k});m[k]=tile}
  }
  return civic.need(id)
 },
 campus(id,tile,x,y,road){
  if(!tile||offices.has(tile)||links[tile]||s.towns[id]?.lots?.[tile])return;
  if(!schoolSites.has(id))schoolSites.set(id,new Map());
  schoolSites.get(id).set(tile,{tile,x,y,road})
 },
 end(){rivalSites.relocate();assignSchools();for(const t of values(s.towns)){if(!surveys.has(t.id)&&district(t))surveys.set(t.id,new Map());zoneTown(t)}rivalSites.allocate(true);for(const x of external())x.listed=!!x.branch},
 get(tile){return active()?offices.get(tile):null},
 draw(tile,x,y,frame){
  const key=civic.get(tile);if(!key||!root.City.modern)return -1;
  return root.City.modern.publicSite(tile,key.id,key.k,x,y,frame)
 },
 open(tile){
  const a=civic.get(tile);if(!a||!s.towns[a.id])return 0;
  ui.asset={tile,townId:a.id,kind:a.k,amount:500*K,msg:'',ask:null};assetHits=[];return 1
 },
 boost(id){return active()?s.towns[id]?.council?.growth||0:0},
 request(){let t=dockRequest;dockRequest=0;return t},
 docked(tile,ok){
  let u=ui.asset;if(!u||u.tile!==tile)return;
  if(ok){const m=treasury(s.towns[u.townId]);m.dock=tile;m.port=0;offices.delete(tile)}
  u.msg=ok?'부두 건설 완료 · 선박의 운행 명령에 추가하세요.':'건설 불가 · 현금, 인허가와 수심을 확인하세요.'
 }
};
function cityInfo(tile){
 const d=root.City?.modern?.description(tile)||'도시 건물';
 const parts=d.split(' · '),age=parts.at(-1)?.endsWith('년')?parts.pop():'';
 const name=parts[0],title=parts.join(' · ');
 const use={
 '사우나':'목욕탕과 휴게실을 운영하는 온욕 시설입니다.',
 '축구 경기장':'축구 경기와 관중 행사가 열리는 체육 시설입니다.',
 '야구장':'다이아몬드형 경기장과 관중석을 갖춘 야구 시설입니다.',
 '영화관':'영화를 상영하는 복합 문화 시설입니다.',
 '식당':'조리 공간과 야외 좌석을 갖춘 음식점입니다.',
 '여관':'소규모 여행객이 묵는 단기 숙박시설입니다.',
 '호텔':'옥상 수영장과 객실을 갖춘 대형 숙박시설입니다.',
 '수영장':'수영 강습과 레저에 쓰이는 체육 시설입니다.',
 '공연장':'공연과 문화 행사를 위한 관람 시설입니다.',
 '카페':'음료와 간식을 판매하는 휴게 공간입니다.',
 '제과점':'빵과 디저트를 만들어 판매하는 점포입니다.',
 '전통시장':'여러 소매점이 모여 있는 장터입니다.',
 '백화점':'여러 층에 상점이 입점한 대형 판매 시설입니다.',
 '병원':'진료와 입원을 위한 의료 시설입니다.',
 '학교':'주민의 자녀들이 다니는 교육 시설입니다.',
 '도서관':'열람실과 서고를 갖춘 독서 공간입니다.',
 '미술관':'미술 작품을 전시하는 문화 시설입니다.',
 '소방서':'소방차와 구조 인력이 출동하는 안전 시설입니다.',
 '경찰서':'치안과 순찰을 담당하는 공공 시설입니다.',
 '우체국':'우편물의 접수와 배달을 담당하는 시설입니다.',
 '은행':'주민과 기업의 금융 거래를 위한 영업점입니다.',
 '주유소':'차량에 연료를 공급하는 주유 시설입니다.',
 '체육관':'실내 운동과 훈련을 위한 공간입니다.',
 '놀이공원':'관람차가 있는 가족용 여가 시설입니다.',
 '컨벤션센터':'기업 전시회와 회의를 위한 행사장입니다.',
 '업무 빌딩':'기업이 사무실을 임차하는 업무용 빌딩입니다.',
 '상가':'점포를 임대하고 매달 임대료를 받는 상가입니다.'
 };
 const text=use[name]||(root.City?.modern?.homes?.includes(name)?name+' 형태의 주거 시설입니다. 입주자에게 월세를 받습니다.':name+' 부지입니다. 매입 후 이 필지의 임대 계약을 관리합니다.');
 return {title,text,age}
}
function civicPanel(u,t,cell,row,button,out,chart){
 let m=treasury(t),n=country(),cap=s.towns[n.capital],kind=u.kind;
 const trail=i=>m.history.slice().reverse().map(v=>v[i]??null);
 const count=n=>n.toLocaleString('ko-KR');
 const dest=(what,tile)=>()=>{if(!tile)return '해당 시설을 찾지 못했습니다';camera=tile;return what+' 위치로 이동했습니다'};
 const info=schools.find(i=>i[0]===kind);
 if(info){
  const a=t.schools?.[kind];
  row(0,t.name+' '+info[1]+'    ·    공립 교육시설',1,2);
  schools.forEach(([k,name,min],i)=>{
   const p=t.schools?.[k],x=2+i*113;
   if(p)button(x,1,113,name,()=>{camera=p.tile;civic.open(p.tile)},k===kind);
   else cell(x,1,113,name+' '+(t.pop<min?min+'명':'부지 대기'),91,0)
  });
  if(!a){row(3,'현재 이 도시에 운영 중인 '+info[1]+' 시설이 없습니다.',1,3);return out}
  const {demand,groups,capacity,students,teachers}=enrollment(t,info);
  row(2,info[5]+'    ·    시청 자동 운영',1,3);
  ['재학생 추정','교원 추정',info[6]+' 수'].forEach((label,i)=>{
   cell(2+189*i,3,189,label,1,3);cell(2+189*i,4,189,[count(students)+'명',count(teachers)+'명',count(groups)+'개'][i],91,2)
  });
  row(5,'정원 '+count(capacity)+'명    ·    충원율 '+Math.round(students*100/capacity)+'%    ·    통학 수요 '+count(demand)+'명',1,0);
  if(a.history.length){
   chart(2,6,282,6,'월별 재학생 추정',a.history.map(v=>v[0]),count);
   chart(284,6,284,6,'월별 통학 수요',a.history.map(v=>v[1]),count)
  }else{
   row(6,'개교 현황    ·    정원 '+count(capacity)+'명 기준',1,2);
   for(const [i,label,n,bg] of [[7,'통학 수요',demand,5],[9,'재학생 추정',students,3]]){
    row(i,label+'  '+count(n)+'명    /    '+Math.round(n*100/capacity)+'%',1,0);
    cell(2,i+1,566,'',91);cell(2,i+1,Math.round(566*n/capacity),'',bg)
   }
   row(11,'첫 월말부터 최근 12개월 추이를 표시합니다.',1,3)
  }
  row(12,(a.road?'도로 인접':'도로 미인접')+'    ·    도시 교통 점수 '+Math.round(t.traffic)+'    ·    인구 '+count(t.pop)+'명',1,3);
  row(13,'도로가 학교 옆을 지나고 도시 교통 점수가 높을수록 통학이 쉬워집니다.');
  button(2,14,282,'학교 위치',dest(info[1],a.tile));button(284,14,284,'시청 위치',dest('시청',m.hall));
  row(15,u.msg||'도시 인구 '+count(info[2])+'명부터 운영    ·    공공시설은 매매할 수 없습니다.',1,2);
  return out
 }
 const label=kind==='hall'?t.name+' 시청':kind==='palace'?'대통령 집무청사 · '+t.name:t.name+' 항구';
 row(0,label,1,2);
 if(kind==='hall'){
  const metric=(i,title,value)=>{cell(2+i*189,1,188,title,1,3);cell(2+i*189,2,188,value,91,2)};
  metric(0,'주민 수',count(t.pop)+'명');metric(1,'시청 보유 자금',fmt(m.cash));metric(2,'도시 개발',m.growth+'단계');
  row(3,'인구 변화  '+(m.delta>0?'+':'')+(m.delta||0)+'명     ·     지난달 기부금  '+fmt(m.lastGift||0),1,0);
  cell(2,4,282,'세금 수입  '+fmt(m.tax),1,3);cell(284,4,284,'개발 지출  '+fmt(m.spent),1,3);
  cell(2,5,282,'주민세 '+fmt(m.resident||0)+'  ·  사업세 '+fmt(m.business||0),91,0);
  cell(284,5,284,'정부 지원 '+fmt(m.grant||0)+'  ·  국고 납부 '+fmt(m.share||0),91,0);
  chart(2,6,282,5,'월 세입',trail(1));
  chart(284,6,284,5,'주민 수',trail(7),count);
  row(11,'시청 자동 집행 · '+policies[m.policy]+'   ·   사업세율 '+m.rate+'%   ·   교통 '+Math.round(t.traffic),6);
  if(district(t)||casino(t)){if(district(t))button(2,12,282,'관광특구 · '+(district(t).connected?'도로 연결':'도로 필요'),dest('관광특구',district(t).tile));if(casino(t))button(284,12,284,'카지노 위치',dest('카지노',casino(t).tile))}else row(12,['주택 공급  ·  단계당 100, 최대 6단계','기반시설  ·  단계당 180, 최대 8단계','균형 개발  ·  단계당 140, 최대 7단계','개발 지출을 중단하고 다음 달로 이월합니다.'][m.policy]);
  const gifts=[100,500,1000,5000,10000],selected=u.giftIndex??1,gift=gifts[selected]*K;
  cell(2,13,228,'이달 '+fmt(m.gift)+' · 누적 '+fmt(m.contributions),1,3);
  button(230,13,144,'기부액 '+fmt(gift)+' >',()=>{u.giftIndex=(selected+1)%gifts.length});
  cell(374,13,194,'시청에 기부하기',11,1,()=>{
   if(!canAct(local))return '회사 경영권이 필요합니다';
   if(available(local)<gift)return '회사 가용 자금 부족';
   const payer=local;
   u.ask={label:t.name+' 시청 · 회사 자금 '+fmt(gift)+' 기부',fn:()=>local===payer&&t.council.hall===u.tile&&s.towns[t.id]===t?contribute(t,gift):'회사 또는 시청이 변경되었습니다'}
  });
  button(2,14,282,'대통령 집무청사 위치',dest('청사',cap?.council?.palace));
  if(m.port||m.dock)button(284,14,284,'항구 위치',dest('항구',m.dock||m.port));else cell(284,14,284,'인근에 이용 가능한 해안 없음')
 }else if(kind==='palace'){
  const towns=values(s.towns);
  row(1,'정부가 매달 자동으로 지원할 도시를 정합니다.',1,3);
  row(2,'수도 '+t.name+'   ·   도시 '+towns.length+'개   ·   인구 '+sum(towns.map(x=>x.pop)).toLocaleString('ko-KR')+'명',6);
  cell(2,3,282,'정부 보유 자금  '+fmt(n.cash),91,2);cell(284,3,284,'지난달 도시 지원금  '+fmt(n.spend),91,2);
  row(4,'각 도시의 월 세입 중 '+n.rate+'%를 국고에 모읍니다.');
  chart(2,5,282,6,'국고 수입',(n.history||[]).map(v=>v[1]));
  chart(284,5,284,6,'도시 교부금',(n.history||[]).map(v=>v[2]));
  row(11,'정부 자동 집행  ·  '+national[n.policy],6);
  row(12,['개발 중인 모든 도시에 골고루 지원합니다.','주택 공급 정책을 선택한 도시를 지원합니다.','항구가 있는 해안 도시를 지원합니다.'][n.policy]);
  row(13,'한 도시당 한 달에 최대 250까지 지원합니다.');
  button(2,14,566,'수도 시청 위치',dest('시청',m.hall))
 }else{
  row(1,m.dock===u.tile?'여객과 화물을 실어 나르는 부두입니다.':'선박을 운항하려면 먼저 부두를 건설하세요.',1,3);
  row(2,'인근 도시 '+t.name+'   ·   인구 '+t.pop+'명',6);
  row(3,'아래 그래프는 도시 전체의 실적입니다.',1,3);
  chart(2,4,282,5,'도시 교통 점수',trail(8),count);
  chart(284,4,284,5,'도시 우편량',trail(9),count);
  row(9,'회사 가용 자금 '+fmt(available(local)),1,2);
  row(12,'부두를 건설하면 실제 선박의 운항 목적지로 사용할 수 있습니다.');
  row(13,'건설비는 게임의 지형과 현재 물가에 따라 회사에서 차감됩니다.');
  if(m.dock!==u.tile)cell(2,10,566,'이 해안에 선박 부두 건설',10,1,()=>{u.ask={label:'회사 자금으로 부두 건설',fn:()=>{dockRequest=u.tile;return '부두 신청'}}});
  else row(10,'부두 운영 중',3);
  button(2,14,566,'시청 위치',dest('시청',m.hall))
 }
 if(u.ask){
  let q=u.ask;
  cell(2,15,342,q.label,6,2);cell(344,15,112,'확정',11,1,()=>{u.ask=null;return offices.get(u.tile)?.k===kind?q.fn():'부지가 변경되었습니다'},true);
  cell(456,15,112,'취소',8,1,()=>{u.ask=null;return '취소했습니다'},true)
 }else row(15,u.msg||(kind==='hall'?'회사 가용액 '+fmt(available(local))+' · 기부금은 다음 월간 예산에 반영됩니다.':'공공시설은 매매할 수 없습니다.'),1,2);
 return out
}

// Venue sessions live only in the selected window, never in the economic save.
const playVenues=new Map([['낚시터','fishing'],['오락실','arcade'],['PC방','pc']]);
function enterVenue(u,name){
 const id=playVenues.get(name);
 if(!id)return;
 const launch=root.CityVenueGames?.[id];
 if(typeof launch==='function'&&launch({id,name,townId:u.townId,tile:u.tile,townName:s.towns[u.townId]?.name})===true)return;
 const cards=['해','달','별','눈','해','달','별','눈'];
 for(let i=7;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]}
 const g=u.game={id,name,turn:0,over:false,cards,chosen:[],pairs:[],depth:1+Math.floor(Math.random()*16),used:{},lights:0};
 if(id==='arcade'){
  for(let i=0;i<5;i++)toggleLights(g,Math.floor(Math.random()*9));
  if(!g.lights)toggleLights(g,4)
 }
}
function toggleLights(g,i){
 for(let j=0;j<9;j++)if(Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))<=1)g.lights^=1<<j
}
function drawVenueGame(u,cell,row,out,Y){
 const g=u.game;
 const key=(x,r,w,h,text,run,on=false)=>{
  cell(x,r,w,text,on?10:13,1,run);out.at(-1).h=Y((r+h)*21.75+2)-out.at(-1).y
 };
 row(0,g.name+'   /   '+({fishing:'물고기 찾기',arcade:'불 끄기',pc:'같은 글자 찾기'})[g.id]+'     ·     '+g.turn+'회',1,2);
 if(g.id==='fishing'){
  row(2,'다섯 번 안에 물고기가 있는 깊이를 찾으세요.');
  for(let i=1;i<=16;i++)key(5+(i-1)%4*140,4+Math.floor((i-1)/4)*2,138,1.95,i+'미터 '+(g.used[i]||''),g.over||g.used[i]?null:()=>{
   g.turn++;g.used[i]=i===g.depth?'성공':i<g.depth?'↓':'↑';
   g.over=i===g.depth||g.turn>=5;
   g.msg=i===g.depth?'낚시 성공!  '+i+'미터에서 잡았습니다':g.over?'물고기가 달아났습니다 · 정답 '+g.depth+'미터':i<g.depth?'더 깊은 곳으로 내려보세요':'더 얕은 곳으로 올려보세요'
  },!!g.used[i])
 }else if(g.id==='arcade'){
  row(2,'누른 칸과 상하좌우가 바뀝니다. 모두 끄세요.');
  for(let i=0;i<9;i++)key(60+i%3*150,4+Math.floor(i/3)*2.6,148,2.5,g.lights>>i&1?'켜짐':'꺼짐',g.over?null:()=>{
   toggleLights(g,i);g.turn++;g.over=!g.lights;if(g.over)g.msg='성공! 모든 불을 껐습니다'
  },!!(g.lights>>i&1))
 }else{
  row(2,'카드를 뒤집어 같은 글자 네 쌍을 찾으세요.');
  for(let i=0;i<8;i++){
   const done=g.pairs.includes(i),seen=done||g.chosen.includes(i);
   key(5+i%4*140,4+Math.floor(i/4)*4,138,3.9,seen?g.cards[i]:String(i+1),done||g.chosen.length===1&&seen?null:()=>{
    if(g.chosen.length===2)g.chosen=[];
    g.chosen.push(i);g.msg='한 장 더 골라보세요';
    if(g.chosen.length===2){
     g.turn++;
     if(g.cards[g.chosen[0]]===g.cards[i]){
      g.pairs.push(...g.chosen);g.chosen=[];g.over=g.pairs.length===8;g.msg=g.over?'성공! 네 쌍을 모두 찾았습니다':g.pairs.length/2+'쌍 성공'
     }else g.msg='다른 글자입니다 · 다음 카드를 선택하세요'
    }
   },seen)
  }
 }
 row(12,g.msg||'자유 이용 · 회사 자금 차감 없음',1,2);
 key(4,13.5,279,2.3,'다시 하기',()=>enterVenue(u,g.name));
 key(286,13.5,280,2.3,'건물로 돌아가기',()=>{u.game=null},true);
 return out
}
function assetLayout(width,height){
 const u=ui.asset,t=s.towns[u?.townId],out=[];
 const X=v=>Math.round(v*width/570),Y=v=>Math.round(v*height/352);
 const cell=(x,r,w,label,bg=0,ink=0,run=null,confirm=false)=>{
  let y=r*21.75+2;
  out.push({x:X(x),y:Y(y),w:X(x+w)-X(x),h:Y(y+21.75)-Y(y),label:String(label),bg,ink,run,align:0,confirm})
 };
 const button=(x,r,w,label,run,selected=false)=>cell(x,r,w,label,selected?1:13,selected?2:1,run);
 const row=(r,label,bg=0,ink=0)=>cell(2,r,566,label,bg,ink);
 const review=(label,fn)=>{
  if(!canAct(local))return '회사 경영권이 필요합니다';
  u.ask={label,fn,owner:a?.owner,target:a,payer:local,until:s.date+12}
 };
 out.push({x:0,y:0,w:width,h:height,label:'',bg:1,ink:0});
 if(!t||!account(local)){row(0,'사업장 정보를 갱신하는 중입니다');return out}
 // Same native drawing protocol as the exchange. Each slot represents one month.
 function chart(x,r,w,rows,title,values,formatter=fmt){
  const data=values.slice(-12),ok=data.filter(Number.isFinite),last=data.at(-1);
  const lo=Math.min(0,...ok),hi=Math.max(0,...ok),span=hi-lo||1;
  const top=Y((r+1)*21.75+2),bottom=Y((r+rows)*21.75+2),left=X(x),right=X(x+w);
  const box=(x,y,w,h,bg)=>out.push({x,y,w,h,bg,ink:0,label:''});
  const y=v=>bottom-4-Math.round((v-lo)/span*(bottom-top-8));
  const delta=last-data.at(-2);
  cell(x,r,w,title+'  '+(Number.isFinite(last)?formatter(last):'집계 전')+(Number.isFinite(data.at(-2))&&Number.isFinite(last)?delta>0?' ▲':delta<0?' ▼':'':''),1,last<0?5:3);
  box(left+1,top,right-left-2,bottom-top-1,91);
  if(!ok.length){cell(x,r+1,w,'월말부터 표시',-1,0);return}
  const step=(right-left-8)/12;
  box(left+4,y(0),right-left-8,1,0);
  data.forEach((v,i)=>{
   if(!Number.isFinite(v))return;
   const xx=Math.round(left+4+(12-data.length+i)*step);
   box(xx,Math.min(y(v),y(0)),Math.max(2,Math.floor(step)-2),Math.max(2,Math.abs(y(v)-y(0))),v<0?4:v===0?6:3)
  })
 }
 if(u.kind)return civicPanel(u,t,cell,row,button,out,chart);
 const h=t.home,k=u.index,base=t.media[k-1],other=t.startups?.[k-1],a=k<0?lot(t,u.tile):k===0?h:u.newFirm&&other?other:base;
 const names=['아파트','텔레비전 방송국','라디오 방송국','신문사'];
 const owner=o=>o.owner==='public'?'일반 소유자':owns(o)?'내 회사':account(o.owner)?.name||'소유자 변경';
 const buying=!owns(a);
 const caption=k<0?(a.work?projects[a.project][0]+' 공사 중':projects[a.built]?.[0]||u.info.title):names[k]+(a===other&&other?' 신설':'');
 const explain=k<0?(projects[a.built]?'재건축한 '+projects[a.built][0]+' 건물입니다. 임대 조건과 관리비를 설정합니다.':u.info.text):[
  '40개 호실의 월세를 받고 기존 세입자와 보증금을 승계합니다.',
  '방송 프로그램을 편성하고 시청자에게 광고를 내보냅니다.',
  '라디오 프로그램을 제작하고 청취자에게 광고를 송출합니다.',
  '신문을 발행하고 우편으로 배달해 광고 수익을 얻습니다.'
 ][k];
 function finish(){
  const tenants=k>=0?external().filter(f=>f.branch?.tenant&&f.branch.tile===u.tile):[];
  if(u.ask){
   const z=u.ask;
   cell(2,15,342,z.label,91,2);
   cell(344,15,112,'확정',11,1,()=>{
    u.ask=null;
    if(z.payer!==local||!canAct(local))return '회사 경영권이 필요합니다';
    if(z.until<s.date||z.target!==a||z.owner!==a.owner||s.towns[u.townId]!==t)return '조건 변경 · 다시 확인';
    return z.fn()
   },true);
   cell(456,15,112,'취소',8,1,()=>{u.ask=null;return '거래를 취소했습니다'},true)
  }else if(tenants.length&&!u.msg){const tenant=tenants[(u.tenant||0)%tenants.length];button(2,15,410,'입주사 '+nameOf(tenant)+' · 주식시장',()=>{ui.exchange={pick:tenant.id};requested=true});button(412,15,156,'다음 입주사',()=>{u.tenant=(u.tenant||0)+1})}else row(15,u.msg||(k<0?'선택한 필지에만 적용됩니다.':k===0?'아파트의 기존 임대 계약은 유지됩니다.':'선택한 매체에만 적용됩니다.'),1,2);
  return out
 }
 if(k<0&&buying&&s.listings[a.owner]?.sector){
  const firm=s.listings[a.owner],store=a.shop?.length;
  row(0, nameOf(firm)+'  ·  '+t.name+' '+a.tile+'번지',1,2);
  row(1,store?'직영점  ·  '+a.shop.map(l=>goods[l.i][0]).join(' / '):'임대 사업장  ·  '+(a.lease?'계약 잔여 '+a.lease+'개월':'임차인 모집 중'));
  const h=a.history.slice().reverse();
  chart(2,3,282,6,store?'월 매출':'월세 수입',h.map(z=>z[1]));
  chart(286,3,282,6,'사업장 손익',h.map(z=>z[3]));
  row(10,'회사 주가  '+fmt(firm.price)+'  ·  배당수익률  '+pc(firm.payout||0,firm.price));
  row(11,'개인 지분  '+stakePercent(qty(firm,'personal'),firm.issued)+'   회사 지분  '+stakePercent(qty(firm,local),firm.issued));
  button(2,13,282,'소유 회사 주식시장',()=>{ui.exchange={pick:a.owner};requested=true});
  button(286,13,282,'지도 중심 이동',()=>{camera=u.tile});
  return finish()
 }
 if(k<0&&!a.work&&owns(a)&&globalThis.CityIndustry?.panel({chart,u,t,a,local,cell,row,button,review,available,transfer,fmt,pm,s,K}))return finish();
 if(k<0&&!a.work&&owns(a)&&(a.shop?.length||u.retail)){
  const lines=a.shop||[];
  row(0,t.name+' · '+caption+' 직영점  |  가용 자금 '+fmt(available(local)),1,2);
  if(u.supply||!lines.length){
   const i=u.good??0;
   row(1,'상품을 고르고 공급처를 선택하세요. 매입과 판매 부서가 함께 열립니다.');
   if(u.replace!=null)row(2,goods[i][0]+' · 보유 재고는 유지됩니다',1,2);else goods.forEach(([name],j)=>button(2+j*94,2,94,name,()=>{u.good=j},i===j));
   row(4,'공급처    /    매입가    /    개당 운임    /    품질    /    입고 원가',1,3);
   sources(t,i).forEach(([label,cost,ship,quality],v)=>button(2,5+v,566,label+'     '+fmt(cost)+'     '+fmt(ship)+'     '+quality+'     '+fmt(cost+ship),()=>{
    if(u.replace!=null){
     const z=lines[u.replace];if(!z||z.i!==i)return '상품 변경';
     if(z.stock)z.stockQuality??=z.quality;
     z.vendor=v;z.quality=quality;u.replace=null;u.supply=false;
     return z.stop?'구매 중지 유지 · 재개 후 첫 입고부터 적용':'다음 입고부터 적용'
    }
    if(a.lease||lines.length>=4||lines.some(z=>z.i===i))return '임대 계약, 중복 상품 또는 진열 한도를 확인하세요';
    review(goods[i][0]+' 부서 설치비 50',()=>{
     if(a.lease||a.work||!owns(a)||available(local)<50*K||!sources(t,i)[v])return '자금 또는 계약 조건 확인';
     transfer(local,-50*K,'점포 부서 설치');transfer('public',50*K,'부서 설치');
     (a.shop??=[]).push({i,vendor:v,price:goods[i][2],stock:0,target:goods[i][3]*2,quality,sold:0,bought:0,demand:0});
     a.auto=false;a.total-=50*K;u.slot=a.shop.length-1;u.supply=false;return '부서 연결 완료 · 다음 달 입고'
    })
   }));
   row(9,u.replace!=null?'공급처 변경 비용 없음':'권장가 '+fmt(goods[i][2])+' · 목표 재고 '+goods[i][3]*2+'개 · 설치비 50 · 월 부서비 1');
   row(10,'직영 중 임대가 중지됩니다. 상품은 매월 회사 자금으로 매입합니다.');
   button(2,13,566,'돌아가기',()=>{u.replace=null;u.retail=false;u.supply=false})
  }else{
   const slot=Math.min(u.slot||0,lines.length-1),z=lines[slot],name=goods[z.i][0];
   lines.forEach((l,j)=>button(2+j*113,1,113,goods[l.i][0],()=>{u.slot=j},slot===j));
   if(lines.length<4)button(454,1,114,'상품 추가',()=>{u.good=goods.findIndex((_,j)=>!lines.some(l=>l.i===j));u.supply=true});
   const src=sources(t,z.i)[z.vendor];
   row(2,name+' · '+(src?src[0]+' · 매입 '+fmt(src[1])+' · 운임 '+fmt(src[2])+' · 입고 품질 '+z.quality:'공급 중단')+' · 재고 품질 '+(z.stock?Math.round(z.stockQuality??z.quality):'—'));
   for(let j=0;j<9;j++){
    const link=[0,1,2,5,8,7,6,3,4][j],l=lines[link>>1],r=4+Math.floor(j/3);
    if(l){
     const supply=l.stop?'중지':!sources(t,l.i)[l.vendor]?'중단':l.shortOrder?'자금 부족':l.bought;
     button(2+j%3*188,r,188,(link%2?'판매 ':'구매 ')+goods[l.i][0]+' '+(link%2?l.sold:supply),()=>{u.slot=link>>1},l===z)
    }
    else cell(2+j%3*188,r,188,'빈 부서',6)
   }
   button(2,3,280,z.stop?'구매 재개':'구매 중지',()=>{z.stop=!z.stop});button(282,3,286,'공급처 변경',()=>{u.replace=slot;u.good=z.i;u.supply=true});
   const landed=src&&src[1]+src[2],gap=z.demand-z.sold;
   const warning=z.stop?'구매 중지 중':!src?'공급 중단 · 공급처 변경 필요':!z.target?'목표 재고 0':z.shortOrder?'매입 자금 부족':gap>0&&!z.stock?'품절 · 목표 재고 확인':gap>0?'구매력 부족':!z.demand&&z.receipts!=null?'수요 없음 · 가격 확인':z.price<landed?'판매가가 원가 미만':'정상';
   row(7,src?'다음 입고 원가 '+fmt(landed)+' · 개당 예상 이익 '+pm(z.price-landed)+' · 마진율 '+pc(z.price-landed,z.price):'공급처를 다시 지정하면 입고 원가와 예상 마진이 표시됩니다.',1,src&&z.price<landed?5:3);
   row(8,'공급 상태  '+warning+' · 지난달 미충족 수요 '+gap+'개',1,warning==='정상'?3:2);
   const trend=z.months||[];
   chart(2,9,188,3,'판매량',trend.map(v=>v[0]),n=>n+'개');
   chart(190,9,188,3,'잔여 재고',trend.map(v=>v[1]),n=>n+'개');
   chart(378,9,190,3,'매출총이익',trend.map(v=>v[2]));

   button(2,12,85,'가격 −',()=>{z.price=Math.max(1,Math.floor(.95*z.price))});cell(87,12,115,'판매 '+fmt(z.price));button(202,12,80,'가격 ＋',()=>{z.price=Math.min(100000,Math.ceil(1.05*z.price))});
   button(282,12,90,'재고 −',()=>{z.target=Math.max(0,z.target-10)});cell(372,12,106,'목표 '+z.target);button(478,12,90,'재고 ＋',()=>{z.target=Math.min(5000,z.target+10)});
   row(13,'입고 '+z.bought+' · 수요 '+z.demand+' · 상품 매출 '+fmt(z.receipts||0)+' · 점포 순현금 '+pm(a.net),1,3);
   button(2,14,280,'지도 중심 이동',()=>{camera=u.tile});
   button(282,14,286,'상품 철수 · 잔여 재고 폐기',()=>review(name+' 철수 · 남은 재고 폐기',()=>{lines.splice(slot,1);u.slot=0;if(!lines.length){delete a.shop;u.retail=false;u.detail=true}return '철수 완료'}))
  }
  return finish()
 }
 if(k<0&&a.work>0){
  const plan=projects[a.project];row(0,t.name+' · '+a.tile+'번지 · '+caption,1,2);
  row(3,'시공 기간 '+plan[3]+'개월 · 준공까지 '+a.work+'개월');
  for(let j=0;j<plan[3];j++)cell(2+j*566/plan[3],5,566/plan[3],(j+1)+'개월',j<plan[3]-a.work?11:6,1);
  row(8,'공사비 '+fmt(plan[2]*K)+' 지급 완료 · 공사 중 영업 중단');
  row(10,root.CityBusiness?.is(plan[0])?'준공 후 다음 달부터 영업을 시작합니다.':'준공 시 적정 월세로 자동 모집을 시작합니다.');
  button(2,13,566,'지도 중심 이동',()=>{camera=u.tile});return finish()
 }
 if(k<0&&a.tourism&&a.built==null&&!u.build){
  row(0,t.name+' 관광특구  ·  '+u.tile+'번지',1,2);
  row(2,a.connected?'도로 연결 완료 · 개발 가능':'도로 미연결 · 개발 대기',6,a.connected?3:5);
  row(4,'관광특구 바로 옆까지 시내에서 이어지는 평지 도로를 건설하세요.');
  row(5,'도로 공사 후 게임 시간을 진행하면 연결 상태를 다시 확인합니다.');
  row(7,'동물원 · 수족관 · 워터파크 · 식물원 · 전망대',1,3);
  row(8,'케이블카 · 캠핑장 · 미니골프장 · 영화관 · 공연장 · 낚시터',1,3);
  row(10,'교통이 좋아지면 방문객이 늘어납니다. 도로 단절 시 고정비가 발생합니다.');
  button(2,12,566,a.connected?'관광시설 개발':'개발 비용 미리보기',()=>{u.build=true;u.plan=14});
  button(2,14,566,'지도 중심 이동',()=>{camera=u.tile});
  if(height<390)for(const [i,c] of out.slice(-2).entries()){c.y=Y(15*21.75+2)-(2-i)*24;c.h=24}
  return finish()
 }
 if(k<0&&u.build){
  if(a.tourism&&!attractions.includes(u.plan))u.plan=14;
  const p=projects[u.plan],cost=p[2]*K,land=buying?appraisal(t,a).value:0,total=land+cost;
  const estimate=appraisal(t,{condition:100,care:a.care,built:u.plan});
  const compact=width<450||height<340;
  row(0,t.name+' · '+a.tile+'번지 '+(a.tourism?'관광특구 개발':'건설 · 재건축'),1,2);
  const groups=[Array.from({length:12},(_,i)=>i),[12,15,28,16,22,23,13,24],attractions.filter(i=>i!==27)];
  groups[2].splice(1,0,27);
  if(!a.tourism)groups[2]=groups[2].filter(i=>i!==5&&i!==11);
  const group=a.tourism?2:groups.findIndex(g=>g.includes(u.plan));
  if(a.tourism)row(1,a.connected?'시내 연결 · 관광객 유입':'개발하려면 시내 도로와 연결하세요',6,2);
  else ['생활 · 주택','여가 · PC방·오락실','관광시설 · 낚시터'].forEach((label,i)=>{
   const x=[2,158,372,568];button(x[i],1,x[i+1]-x[i],label,()=>{u.plan=groups[i][0]},i===group)
  });
  groups[group].forEach((i,j)=>button(2+j%4*141,2+Math.floor(j/4),141,projects[i][0],()=>{u.plan=i},i===u.plan));
  row(5,compact?p[0]+' · '+p[3]+'개월 · 기존 건물 철거'+(a.tourism?'':'비 포함'):a.tourism?'한 부지에 한 시설 · 재개발 시 기존 시설 철거':'착공하면 기존 건물을 철거합니다. 공사비에 철거비 포함',0,3);
  cell(2,6,450,p[0]+' · 공사 기간 '+p[3]+'개월',1,2);
  cell(2,7,450,'필지 매입 '+fmt(land)+'  ＋  건축 '+fmt(cost)+'  =  '+fmt(total));
  cell(2,8,450,'회사 가용액 '+fmt(available(local))+' · 공사 후 '+pm(available(local)-total));
  const temp={tile:a.tile,condition:100,tourism:a.tourism,connected:true};const forecast=root.CityBusiness?.is(p[0])&&root.CityBusiness.init(t,temp,p[0])&&root.CityBusiness.quote(t,temp);
  cell(2,9,450,forecast?(roadRequired(a,u.plan)?'연결 후 ':'')+'매출 '+fmt(forecast.revenue)+' · 비용 '+fmt(forecast.cost)+' · 순익 '+pm(forecast.net):'예상 월세 '+fmt(estimate.fair)+' · 관리비 '+fmt(estimate.cost)+' · 순익 '+fmt(estimate.fair-estimate.cost));
  if(width>=450&&height>=340)out.push({x:X(510),y:Y(190),w:1,h:1,label:'',bg:92,ink:(p[1]===320?29:p[1])*4,align:0});
  const blocked=()=>!canAct(local)||account(local)?.bankrupt?'회사 경영권이 필요합니다':u.plan===12&&casino(t)&&casino(t)!==a?'도시당 카지노 한 곳 · 기존 위치 '+casino(t).tile+'번지':roadRequired(a,u.plan)&&!linked(t,a)?'시내에서 건물 옆까지 평지 도로를 연결하세요':a.owner!=='public'&&!owns(a)?'다른 회사 소유':a.lease?'임대 계약 '+a.lease+'개월 남음 · 계약 종료 후 가능':available(local)<total?'회사 가용 자금 부족':'';
  row(11,blocked()||'공사 중 수입 없음 · 준공 후 다음 달부터 결산',6,2);
  button(2,13,182,'돌아가기',()=>{u.build=false});
  button(184,13,384,'착공 검토 '+fmt(total),()=>blocked()||review(p[0]+' 착공 · '+fmt(total),()=>{
   if(t.lots[u.tile]!==a||a.work||(buying&&land!==appraisal(t,a).value)||projects[u.plan]!==p)return '조건 변경 · 다시 확인';
   if(blocked())return blocked();
   // The demolished structure cannot be sold again with its replacement.
   const siteValue=buying?land:Math.min(appraisal(t,a).value,appraisal(t,{condition:90,care:1}).value);
   a.lotBasis=siteValue+cost;a.basisMonth=s.month;
   transfer(local,-total,'재건축 '+a.tile);transfer('public',total,'부지 및 시공 대금');
   a.needsRoad=roadRequired(a,u.plan);a.connected=linked(t,a);delete a.built;delete a.bank;delete a.business;delete a.design;
   Object.assign(a,{project:u.plan,work:p[3],owner:local,auto:false,rent:0,net:0,total:buying?0:a.total,history:[]});
   u.build=false;u.detail=false;return '착공 완료'
  }));
  // Keep the action bar fixed. During confirmation only the final two choices occupy it.
  const cells=finish(),top=r=>Y(r*21.75+2);
  const tabHeight=Math.max(24,Math.floor(height*.115)),action=Math.max(28,Math.floor(height*.13));
  const bottom=height-action,rows=compact?6:7,free=bottom-4*tabHeight;
  const y=n=>Math.round(free*n/rows),grid=y(1)+4*tabHeight;
  const info=compact?[5,7,8,9,11]:[5,6,7,8,9,11];
  for(let j=cells.length-1;j>0;j--){
   const c=cells[j];
   if(c.bg===92){c.y=grid+Math.round((bottom-grid)/2);continue}
   const r=[0,1,2,3,4,5,6,7,8,9,11,13,15].find(i=>top(i)===c.y);
   if(r===0){c.y=0;c.h=y(1)}
   else if(r>=1&&r<=4){c.y=y(1)+(r-1)*tabHeight;c.h=tabHeight}
   else if(info.includes(r)){
    const n=info.indexOf(r)+1;
    c.y=4*tabHeight+y(n);c.h=y(n+1)-y(n);
    if(compact)c.w=X(568)-c.x;
    if(r===11&&u.msg&&!u.ask)c.label=u.msg;
   }else if(r===(u.ask?15:13)){
    c.y=bottom;c.h=action;
    // A second tap on review must never accept an irreversible rebuild.
    if(u.ask&&c.label==='확정'){c.x=X(2);c.w=X(114)-c.x}
    if(u.ask&&!c.run){c.x=X(114);c.w=X(456)-c.x}
   }
   else cells.splice(j,1);
  }
  return cells
 }
 if(k<0&&!a.work&&!u.industry){
  const m=operator(t,a,caption),publicSite=['학교','도서관','소방서','경찰서','우체국','기념 조형물','분수 광장','시민 공원','예배당'].includes(caption.split(' · ')[0]);
  if(publicSite&&a.owner==='public'){
   row(0,t.name+' · '+caption,1,2);row(4,'지역 공공시설 · 매매 대상에서 제외됩니다.',1,3);
   button(2,12,566,'지도 중심 이동',()=>{camera=u.tile});return finish()
  }
  if(m){
   const b=a.bank||a.business,bank=!!a.bank,q=appraisal(t,a),trail=a.history.slice().reverse(),actual=bank?b.history.length>0:b.months>0&&(b.name!=='카지노'||Number.isFinite(b.handle));
   const d=actual?b:q,free=available(local),blocked=(a.tourism||a.needsRoad)&&!a.connected;
   const play=playVenues.has(b.name);
   if(u.game&&play&&u.game.name===b.name&&!blocked)return drawVenueGame(u,cell,row,out,Y);
   if(u.game)u.game=null;
   const amount=n=>Number.isFinite(n)?(n/K).toLocaleString('ko-KR',{maximumFractionDigits:Math.abs(n)<K?3:2}):'—';
   const money=n=>(n>0?'+':'')+amount(n),tone=n=>n<0?5:n>0?4:0;
   const gross=bank?d.interest+d.fees:d.revenue,expense=bank?d.expense+d.loss+d.cost:d.cost;
   const label=actual?'지난달':'예상',may=()=>canAct(local)&&!account(local)?.bankrupt;
   const wide=(x,r,w,n,bg)=>{cell(x,r,w,'',bg);out.at(-1).h=Y((r+n)*21.75+2)-Y(r*21.75+2)};
   const txt=(x,r,w,text,ink=0,align=1)=>{cell(x,r,w,text,-1,ink);out.at(-1).align=align};
   function entry(x,r,w,key,value,ink=0){
    txt(x+6,r,w*.56,key,3);txt(x+w*.51,r,w*.49-7,value,ink,2)
   }
   function metric(i,key,value,ink){
    const x=2+i*189;wide(x,1.2,187,2.2,91);
    txt(x+6,1.28,175,key,3,0);txt(x+6,2.28,175,value,ink,0)
   }
   txt(7,0,400,b.name+'   /   '+t.name+(a.tourism?' 관광특구 ':' ')+a.tile+'번지',2);
   txt(410,0,152,blocked?'도로 단절 · '+owner(a):owner(a),blocked?5:0,2);
   metric(0,'사업체 가치',amount(q.value),2);
   metric(1,'다음 달 예상 순익',money(q.net),tone(q.net));
   metric(2,buying?'인수 후 잔액':bank?'회사 수령 배당':'누적 영업손익',buying?amount(free-q.value):bank?amount(b.dividend):money(a.total),buying&&free<q.value?5:0);
   if(u.performance&&trail.length&&actual){
    chart(2,3.65,282,5,bank?'이자 및 수수료':'월 매출',trail.map(z=>z[1]),amount);
    chart(286,3.65,282,5,'월 순이익',trail.map(z=>z[3]),money);
    row(8.7,'최근 '+trail.length+'개월   ·   왼쪽부터 과거 순   ·   초록은 흑자, 빨강은 적자',-1,0)
   }else{
    wide(2,3.6,282,6.1,91);wide(286,3.6,282,6.1,91);
    const bankTrend=bank&&actual&&trail.length>=2;
    if(bankTrend){
     // Keep balances, rates and the full P&L visible under the two monthly trends.
     for(const [x,title,col] of [[2,'이자 및 수수료',1],[286,'월 순이익',3]]){
      const series=trail.slice(-12).map(z=>z[col]);
      const lo=Math.min(...series),hi=Math.max(...series),delta=series.at(-1)-series.at(-2);
      const caption=width<510?(col===1?'이자·수수료':'순이익'):title+' '+series.length+'개월';
      txt(x+6,3.75,154,caption+(delta>0?' ▲':delta<0?' ▼':''),2);
      const px=i=>X(x+161+i*112/(series.length-1)),py=v=>Y(102-(hi===lo?7:14*(v-lo)/(hi-lo)));
      for(let i=1;i<series.length;i++)out.push({x:px(i-1),y:py(series[i-1]),w:px(i),h:py(series[i]),bg:90,ink:Math.max(1,X(1)),label:''});
     }
    }else txt(9,3.75,261,label+' 손익',2);
    entry(2,4.83,282,bank?'이자 및 수수료':'매출',amount(gross));
    entry(2,5.92,282,'총비용',amount(expense));
    entry(2,7,282,'월 순이익',money(d.net),tone(d.net));
    const frac=gross>0?clamp(expense/gross,0,1):1;
    const bar=(x,w,bg)=>{if(w>2)out.push({x:X(x),y:Y(180),w:X(w),h:Math.max(3,Y(4)),bg,ink:0,label:''})};
    if(gross||expense){bar(10,264*frac,d.net<0?4:5);bar(10+264*frac,264*(1-frac),3)}
    entry(2,8.55,282,'순이익률',gross?pc(d.net,gross):'—',tone(d.net));
    if(!bankTrend)txt(293,3.75,260,bank?'은행 영업 내역':label+' 영업 내역',2);
    if(bank){
     entry(286,4.83,282,'대출이자 수익',amount(d.interest));entry(286,5.83,282,'수수료 수익',amount(d.fees));
     entry(286,6.83,282,'예금이자 비용',amount(d.expense));entry(286,7.83,282,'대손 비용',amount(d.loss));entry(286,8.73,282,'운영비',amount(d.cost))
    }else if(b.name==='카지노'){
     entry(286,4.83,282,'베팅 총액',amount(d.handle));entry(286,5.83,282,'당첨금 지급',amount(d.payout));
     entry(286,6.83,282,'게임 매출',amount(d.main),2);entry(286,7.83,282,b.extraLabel,amount(d.extra));
     entry(286,8.73,282,'이용객 수',d.units.toLocaleString('ko-KR')+'명')
    }else{
     entry(286,4.83,282,b.unitLabel,d.units.toLocaleString('ko-KR')+(b.name==='카페'?'잔':''));
     entry(286,5.91,282,b.extraLabel,amount(d.extra));entry(286,7,282,b.costLabel,amount(d.variable));
     entry(286,8.08,282,b.fixedLabel||'고정비',amount(d.fixed));
    }
   }
   const adjust=(x,r,w,key,title,step,low,high,format)=>{
    const move=delta=>()=>{if(!may()||!owns(a))return '회사 경영권이 필요합니다';b[key]=clamp(b[key]+delta*step,low,high);return '다음 월말부터 적용됩니다'};
    if(!buying){button(x,r,43,key==='loanRate'?'− 대출':'−',move(-1));button(x+w-43,r,43,key==='loanRate'?'＋ 대출':'＋',move(1))}
    txt(x+43,r,w-86,title+' '+format(b[key]),2,0)
   };
   if(bank){
    adjust(2,10,282,'depositRate','예금 연',.25,0,8,v=>v.toFixed(2)+'%');
    adjust(286,10,282,'loanRate','대출 연',.25,3,15,v=>v.toFixed(2)+'%');
    row(11,'예금 '+amount(b.deposits)+'   ·   대출 '+amount(b.loans)+'   ·   자기자본 '+amount(b.equity),-1,0)
   }else{
    adjust(2,10,282,'price',b.priceLabel,b.step,b.minPrice,b.maxPrice,fmt);
    if(buying)txt(288,10,278,'서비스 등급   '+['절약','표준','고급'][b.service],0,0);
    else ['절약','표준','고급'].forEach((label,i)=>button(286+i*94,10,93,label,()=>{if(!may()||!owns(a))return '회사 경영권이 필요합니다';b.service=i},b.service===i));
   }
   // Keep the two historical series in view alongside the operating statement.
   if(!bank&&actual&&!u.performance&&trail.length>=2){
    for(const [x,title,col] of [[2,'월 매출',1],[286,'월 순이익',3]]){
     wide(x,11,282,1,91);
     txt(x+6,11,96,title,3);
     const data=trail.map(z=>z[col]),low=Math.min(...data),high=Math.max(...data);
     const px=i=>X(x+106+i*164/(data.length-1)),py=v=>Y(253-(high===low?6:12*(v-low)/(high-low)));
     for(let i=1;i<data.length;i++)out.push({x:px(i-1),y:py(data[i-1]),w:px(i),h:py(data[i]),bg:90,ink:1,label:''})
    }
   }else if(!bank)row(11,blocked?'도로 단절 · 월 고정비 '+amount(q.fixed):actual?'다음 달 매출 '+amount(q.revenue)+'   ·   비용 '+amount(q.cost):'인구와 교통에 따른 월 예상 실적',-1,blocked?2:0);

   if(height>=390&&b.name==='카지노')row(12,'딜러·보안·시설 '+amount(d.fixed)+'   ·   접객·정산 '+amount(d.variable)+'   ·   가용액 '+amount(free),91,2);
   else if(height>=390)row(12,'회사 가용액 '+amount(free)+'    ·    '+(buying?free<q.value?'부족 금액 '+amount(q.value-free):bank?'예상 순익 중 최대 60% 배당':'예상 연 수익률 '+pc(q.net*12,q.value):bank?'순이익의 최대 60%를 회사에 배당합니다':'매각 수수료 2% 포함'),91,2);
   const showTrend=actual&&trail.length>0;
   const span=showTrend?372:566;
   if(showTrend)button(376,13,192,u.performance?'손익 요약':'월별 실적',()=>{u.performance=!u.performance});
   const primary=(x,r,w,text,run)=>cell(x,r,w,text,10,1,run);
   if(!may())cell(2,13,span,'회사 경영권이 필요합니다',91,2);
   else if(buying&&free<q.value)cell(2,13,span,'자금 부족 · 인수 보류',91,5);
   else if(buying&&a.owner==='public'&&q.value>0)primary(2,13,span,'사업체 인수  '+fmt(q.value),()=>review('인수 대금 '+fmt(q.value),()=>{
    if(!may()||a.owner!=='public'||m.quote(t,a).value!==q.value||t.lots[u.tile]!==a)return '가격 또는 소유주 변경';
    if(available(local)<q.value)return '회사 가용 자금 부족';
    transfer(local,-q.value,b.name+' 인수');transfer('public',q.value,b.name+' 양도');
    Object.assign(a,{owner:local,lotBasis:q.value,basisMonth:s.month,net:0,total:0,auto:false,lease:0,rent:0});a.design=u.picture==null?undefined:u.picture>>2;
    return '인수 완료 · 다음 월말부터 결산합니다'
   }));
   else if(!buying)button(2,13,span,'사업체 매각  '+fmt(q.sale)+' · 수수료 2% 반영',()=>review('매각 수령액 '+fmt(q.sale),()=>{
    if(!may()||!owns(a)||t.lots[u.tile]!==a||appraisal(t,a).sale!==q.sale||available('public')<q.sale)return '거래 조건 변경';
    transfer('public',-q.sale,b.name+' 인수');transfer(local,q.sale,b.name+' 매각');a.owner='public';a.net=0;u.performance=false;return '매각 완료'
   }));
   else cell(2,13,span,'인수 불가');
   if(play&&!buying&&!a.tourism){button(2,14,88,'지도',()=>{camera=u.tile});cell(90,14,90,blocked?'미연결':'게임 입장',blocked?0:10,1,blocked?null:()=>enterVenue(u,b.name))}
   else if(play)cell(2,14,180,blocked?'도로 연결 필요':'게임 입장',blocked?0:10,1,blocked?null:()=>enterVenue(u,b.name));
   else button(2,14,180,'지도 이동',()=>{camera=u.tile});
   if(play&&(buying||a.tourism))button(182,14,188,'지도 이동',()=>{camera=u.tile});
   if(!bank&&!buying&&!a.tourism&&b.name!=='카지노'&&!/백화점|시장|쇼핑몰/.test(b.name)&&globalThis.CityIndustry)button(182,14,188,'생산·연구 전환',()=>{u.industry=true});
   if(!bank&&!buying&&/백화점|시장|쇼핑몰/.test(b.name))button(182,14,188,'상품 직접 운영',()=>{u.retail=true});
   if(!buying||a.owner==='public')button(370,14,198,'건설 · 재건축',()=>{u.build=true;u.plan=0});
   if(height<390||width<330){
    const top=r=>Y(r*21.75+2);
    // Widen +/- into the value field, never across the other rate control.
    for(const x of [2,286]){
     const pair=out.filter(c=>c.y===top(10)&&c.run&&c.w<24&&c.x>=X(x)&&c.x<X(x+282));
     const value=out.find(c=>c.y===top(10)&&c.x===X(x+43)&&!c.run);
     if(!value||!pair.length)continue;
     for(const c of pair){
      if(c.x===X(x))value.x+=24-c.w;
      else c.x-=24-c.w;
      value.w-=24-c.w;c.w=24;
     }
    }
    if(height<390){
     const cells=finish(),foot=top(15);
     // Reserve the status row even before a rate change, so repeat taps stay put.
     const bottom=u.ask?height-24:foot;
     const graph=top(12)-top(11),adjustHeight=buying?top(11)-top(10):24;
     const start=Math.min(top(10),bottom-48-graph-adjustHeight);
     const trend=start+adjustHeight,first=trend+graph,second=first+Math.floor((bottom-first)/2);
     const fit=y=>Math.round(y*start/top(10));
     for(const c of cells){
      if(c.bg===90){
       const move=y=>y>=top(11)?trend+y-top(11):fit(y);
       c.y=move(c.y);c.h=move(c.h);
      }else if(c.y===top(10)){c.y=start;c.h=adjustHeight}
      else if(c.y===top(11)){c.y=trend;c.h=graph}
      else if(c.y===top(13)){c.y=first;c.h=second-first}
      else if(c.y===top(14)){c.y=second;c.h=bottom-second}
      else if(c.y===foot){c.y=bottom;c.h=height-bottom}
      else if(c.y<top(10)&&c.h!==height){c.h=fit(c.y+c.h)-fit(c.y);c.y=fit(c.y)}
     }
     return cells
    }
   }
   return finish()
  }
 }
 if(!u.detail){
  function panel(x,y,w,rows,label,bg=0,ink=0,run=null){
   cell(x,y,w,label,bg,ink,run);out.at(-1).h=Y((y+rows)*21.75+2)-Y(y*21.75+2)
  }
  function metric(x,y,key,value,ink=0){
   panel(x,y,186,1,key,1,3);panel(x,y+1,186,1,value,91,ink)
  }
  function more(){u.detail=true}
  let prop=k<0?appraisal(t,a):null;
  const listed=k>0&&listedMedia(a),reserved=k===0&&s.pending.find(b=>b.town===t.id);
  const amt=prop?prop.value:k===0?Math.round(h.ask*(40-(h.sold||0))/40):listed?a.listing.price:a.cost;
  const income=prop?(a.lease?a.rent:prop.fair)-prop.cost:k===0?noi(h):a.profit;
  const picture=projects[a.built]?(projects[a.built][1]===320?29:projects[a.built][1])*4:u.picture;
  const preview=picture!=null&&width>=450&&height>=340,side=preview?472:566;
  const status=!buying?'내 회사 보유':reserved?'잔금 처리 중':k>0?listed?'매물 등록 중':'매물 아님':k===0?h.sold?'분양 진행 중':'인수 제안':a.owner==='public'?'매입 가능':'타사 소유';
  const age=Number.isFinite(a.completed)?Math.max(0,Math.floor((s.month-a.completed)/12))+'년':u.info.age;
  panel(2,0,side-116,1,caption+' · '+t.name+' '+u.tile+'번지'+(k<0&&age?' · '+age:''),1,2);
  panel(side-114,0,116,1,status,!buying?3:listed?2:6,buying&&listed?1:0);
  panel(2,1,side,1,explain,0,1);
  panel(2,2,side,1,k<=0?rentalSummary(t,a,prop):'품질 '+a.quality.toFixed(1)+' · 도달률 '+pc(a.reach,t.pop)+' · 광고 단가 '+fmt(a.price)+' · 매출 '+fmt(a.sales),91,3);
  const history=k===0?t.history:k>0?a.history:a.history.filter(v=>v[4]!=null).slice().reverse();
  const half=side/2;
  if(k<0&&!history.length){
   chart(2,3,half,3,'도시 인구',t.history.map(v=>v[1]),n=>n+'명');
   chart(2+half,3,half,3,'도시 교통 점수',t.history.map(v=>v[4]),n=>n.toFixed(1))
  }else{
   chart(2,3,half,3,k===0?'입주율':k>0?['시청자','청취자','독자'][k-1]:'월세 수입',history.map(v=>k===0?(v[5]?100*v[2]/v[5]:null):v[1]),k===0?n=>n.toFixed(1)+'%':k>0?n=>n+'명':fmt);
   chart(2+half,3,half,3,'월 손익',history.map(v=>v[k===0?6:3]))
  }
  if(preview){
   panel(474,0,94,6,'',1);out.push({x:X(521),y:Y(78),w:1,h:1,label:'',bg:92,ink:picture,align:0})
  }
  metric(2,6,'소유자',owner(a));
  metric(192,6,k<0?'건물 상태':k===0?'입주 현황':'도달 인원',k<0?a.condition+'%  ·  '+(a.lease?'임대 중':'공실'):k===0?occupancy(h).length+' / '+(40-(h.sold||0))+'호':a.reach+'명');
  metric(382,6,k<0?'월 임대 순익 예상':k===0?'월 순영업소득':'지난달 손익',pm(income),income<0?5:4);
  const cash=available(local),proposal=k===0?Math.round(h.ask*u.price/100):amt;
  const terms=k===0?quote(h,u.loan,proposal):null;
  const due=terms?terms.hold:amt;
  const offer=buying&&!reserved&&(k<0?a.owner==='public':k===0?!h.sold:listed);
  metric(2,8,k>0?listed?'매물 가격':'매체 평가액':k===0&&offer?'제안 가격':offer?'매입 가격':'건물 평가액',fmt(offer?proposal:amt),2);
  metric(192,8,'회사 가용 자금',fmt(cash),cash<0?5:0);
  if(offer)metric(382,8,cash>=due?'필요 자금 차감 후':'부족한 자금',fmt(Math.abs(cash-due)),cash>=due?4:5);
  else if(k===0)metric(382,8,reserved?'예약 금액':'공실',reserved?fmt(reserved.hold):Math.max(0,40-(h.sold||0)-occupancy(h).length)+'호');
  else if(k<0)metric(382,8,'계약 잔여 기간',a.lease?a.lease+'개월':'공실');
  else metric(382,8,'지난달 매출',fmt(a.sales));
  if(k<0){
   panel(2,10,566,1,(a.lease?'계약 월세 '+fmt(a.rent):'적정 월세 '+fmt(prop.fair))+'  ·  월 관리비 '+fmt(prop.cost)+'  ·  '+(buying?offer?'매입 후 임대 관리 가능':'타사 소유로 매입 불가':'신규 월세 '+fmt(a.rate)),0,1);
   if(buying&&!offer)panel(2,11,566,2,'타사 소유 · 임대 현황 보기',13,1,()=>{more();u.trends=true});
   else if(buying)panel(2,11,566,2,'건물 매입  '+fmt(amt),10,1,()=>review('매입 '+fmt(amt)+' · 회사 자금',()=>{
    if(a.owner!=='public'||appraisal(t,a).value!==amt||t.lots[u.tile]!==a)return '가격 또는 소유주 변경';
    if(available(local)<amt)return '회사 가용 자금 부족';
    transfer(local,-amt,'건물 '+u.tile+' 매입');transfer('public',amt,'건물 '+u.tile+' 매입');
    Object.assign(a,{owner:local,lotBasis:amt,basisMonth:s.month,rate:prop.fair,auto:true,total:0,history:[],net:0});
    u.detail=true;return '매입 완료 · 이 건물의 임대 설정을 변경할 수 있습니다'
   }));
   else panel(2,11,566,2,'임대 · 수리 · 매각 관리',11,1,more);
   panel(2,13,182,2,'관심 건물 '+(a.star?'해제':'등록'),13,1,()=>{a.star=!a.star});
   panel(184,13,166,2,'지도 중심 이동',13,1,()=>{camera=u.tile});
   if(buying&&!offer)panel(350,13,218,2,'소유 회사 주식시장',13,1,()=>{ui.exchange={pick:a.owner};requested=true});
   else panel(350,13,218,2,'건설 · 재건축',11,1,()=>{u.build=true;u.plan=0})
  }else{
   const guide=k===0?offer?(terms.why||'대출 '+fmt(u.loan)+'  ·  필요 자금 '+fmt(due)+'  ·  보증금 승계 '+fmt(h.deposit)):'보증금 '+fmt(h.deposit)+'  ·  월 임대료 '+fmt(rent(h)):buying&&!listed?'매물 등록 전에는 광고만 신청할 수 있습니다.':'광고 단가 '+fmt(a.price)+'  ·  월 제작비 '+fmt(a.budget);
   panel(2,10,566,1,guide,0,1);
   panel(2,11,566,2,buying?(k===0?(reserved?'매입 예약 확인':h.sold?'분양 진행 중 · 호실 확인':'아파트 매입 · 대출 조건'):listed?'매체 인수 · '+listingLabel(a):'매물 아님 · 광고 및 실적 보기'):(k===0?'호실별 임대 · 수리 · 분양':'편성 · 예산 · 영업 관리'),buying?offer?10:13:11,1,more);
   if(s.listings[a.owner])panel(2,13,282,2,'소유 회사 주식시장',13,1,()=>{ui.exchange={pick:a.owner};requested=true});
   else panel(2,13,282,2,'지도 중심 이동',13,1,()=>{camera=u.tile});
   panel(286,13,282,2,k===0?'월별 입주율 · 순영업 내역':'광고 · 매체 실적',13,1,()=>{more();u.trends=k===0})
  }
  const main=finish();
  if(height<390&&main.some(c=>c.run&&c.y===Y(15*21.75+2))){
   const old=Y(11*21.75+2),top=Math.min(old,height-72),step=Math.floor((height-top)/3);
   if(top<old)for(const c of main)if(c.y<old&&c.h!==height){
    const y=Math.round(c.y*top/old);
    c.h=c.bg===90?Math.round(c.h*top/old):Math.max(1,Math.round((c.y+c.h)*top/old)-y);c.y=y
   }
   for(const c of main)if(c.y>=old&&c.run){
    const i=c.y===old?0:c.y===Y(13*21.75+2)?1:2;
    c.y=top+i*step;c.h=i===2?height-c.y:step
   }
  }
  return main
 }
 cell(2,0,395,t.name+' · '+caption,1,2);
 button(397,0,171,'건물 설명으로',()=>{u.detail=false;u.trends=false});
 if(k<=0){
  const toggle=()=>{u.trends=!u.trends};
  button(2,1,566,rentalSummary(t,a,k<0?appraisal(t,a):null)+(u.trends?' · 관리로':' · 월별 보기'),toggle);
  if(u.trends){
   const data=k===0?t.history.slice(-12).reverse():a.history.filter(v=>v[4]!=null).slice(0,12);
   row(2,k===0?'월말 기준    |    입주 호수    |    입주율    |    계약 월세    |    월 순영업':'월별 결산    |    임대 상태    |    월세 수입    |    관리비    |    순영업',1,3);
   if(!data.length)row(4,'첫 월말 결산 후 확인할 수 있습니다.');
   data.forEach((v,i)=>{
    const apt=k===0;
    const cols=apt?[v[2]+'호',pc(v[2],v[5]),fmt(v[3]),v[6]==null?'—':pm(v[6])]:[v[4]?'임대':'공실',fmt(v[1]),fmt(v[2]),pm(v[3])];
    [v[0]+'개월차',...cols].forEach((label,j)=>cell(2+113*j,3+i,113,label,i%2?6:0))
   });
   return finish()
  }
 }else row(1,explain,0,1);
 if(k===-1){
  const {fair,value,cost,sale}=appraisal(t,a),own=owns(a);
  const code='건물 '+a.tile;
  function pay(amount,label){
   const from=amount>0?local:'public',to=amount>0?'public':local;
   if(available(from)<Math.abs(amount))return false;
   transfer(from,-Math.abs(amount),code+' '+label);transfer(to,Math.abs(amount),code+' '+label);return true
  }
  row(2,owner(a)+'   ·   '+(a.lease?'임대 중  '+a.lease+'개월 남음':'공실')+'   ·   건물 상태 '+a.condition+'%   ·   평가액 '+fmt(value),6);
  cell(2,3,284,'도시 인구 '+t.pop.toLocaleString('ko-KR')+'명 · 교통 '+t.traffic);
  button(286,3,140,'지도 중심 이동',()=>{camera=u.tile});button(426,3,142,'관심 건물 '+(a.star?'해제':'등록'),()=>{a.star=!a.star},a.star);
  row(4,'적정 월세 '+fmt(fair)+'   ·   계약 월세 '+fmt(a.rent)+'   ·   월 관리비 '+fmt(cost)+'   ·   지난달 순익 '+pm(a.net),1,3);
  if(!own){
   row(5,'매입 조건과 예상 수익',1,2);
   row(6,'매입가 '+fmt(value)+'   ·   매입 후 회사 잔액 '+pm(available(local)-value));
   row(7,'적정 월세 기준 월 순익 '+pm(fair-cost)+'   ·   예상 연 수익률 '+pc((fair-cost)*12,value));
   row(8,'매입하면 이 필지의 임대료와 관리 수준을 직접 조절할 수 있습니다.');
   cell(2,9,566,'건물 매입 '+fmt(value),10,1,()=>review('매입 '+fmt(value)+' · 회사 자금',()=>{
    if(a.owner!=='public'||appraisal(t,a).value!==value)return '가격 또는 소유주 변경';
    if(!pay(value,'매입'))return '회사 가용 자금 부족';
    Object.assign(a,{owner:local,lotBasis:value,basisMonth:s.month,rate:fair,auto:true,total:0,history:[],net:0});
    return '매입 완료 · 다음 달부터 입주자를 모집합니다'
   }))
  }else{
   button(2,5,98,'월세 − 1',()=>{a.rate=Math.max(K,a.rate-K)});cell(100,5,148,'신규 월세 '+fmt(a.rate));button(248,5,94,'월세 ＋ 1',()=>{a.rate=Math.min(100*K,a.rate+K)});button(342,5,226,'적정 월세 적용 '+fmt(fair),()=>{a.rate=fair});
   button(2,6,185,'자동 모집 '+(a.auto?'켜짐':'꺼짐'),()=>{a.auto=!a.auto},a.auto);
   ['절약','보통','집중'].forEach((label,i)=>button(187+i*127,6,127,label+' 관리 '+(2+2*i),()=>{a.care=i},a.care===i));
   row(7,'매월 상태 '+['−3','−1','＋1'][a.care]+'%   ·   '+(a.lease?'새 월세는 다음 계약부터 적용':!a.auto?'입주자 모집 중단':a.condition<45?'수리 필요':a.rate>fair?'월세가 높아 모집 불가':'다음 달 12개월 계약 예정'));
   const before=a.condition,after=Math.min(100,before+20);
   if(before>=100)cell(2,8,282,'상태 100% · 수리 불필요',0,1);
   else{
    const label='수리 '+before+'% → '+after+'% · 비용 120';
    button(2,8,282,label,()=>review(label,()=>{
     if(!owns(a)||a.condition!==before||t.lots[u.tile]!==a)return '건물 상태 변경 · 다시 확인';
     if(!pay(120*K,'수리'))return '회사 가용 자금 부족';
     a.condition=after;a.total-=120*K;return '수리 완료 · 상태 '+after+'%'
    }))
   }
   cell(284,8,284,'매각 '+fmt(sale)+' · 수수료 2% 포함',12,0,()=>review('매각 수령액 '+fmt(sale),()=>{
    if(appraisal(t,a).sale!==sale)return '평가액 변경 · 다시 확인';
    if(!pay(-sale,'매각'))return '매수 자금 부족';
    a.owner='public';return '매각 완료 · 임대 계약 승계'
   }));
   cell(2,9,204,'누적 손익 '+pm(a.total));if(a.built===7||caption.includes('백화점')||caption.includes('상가')||caption.includes('시장'))button(206,9,146,'직영점 개설',()=>{if(a.lease)return '임대 계약 종료 후 가능';u.retail=true});button(352,9,216,'건설 · 재건축',()=>{u.build=true;u.plan=0})
  }
  row(10,'월별 결산      |      임대 수입      |      관리비      |      순이익',1,3);
  for(let j=0;j<3;j++){const v=a.history[j];row(11+j,v?v[0]+'개월차          '+fmt(v[1])+'               '+fmt(v[2])+'               '+pm(v[3]):'결산 전',j===1?6:0)}
  function nextLot(filter){
   let choices=values(t.lots).filter(filter);
   if(!choices.length)return '이 도시에 해당 건물이 없습니다';
   let next=choices.find(item=>item.tile>u.tile)||choices[0];
   if(next.tile===u.tile)return '이 도시에서는 현재 건물만 해당합니다';
   openAsset(next.tile,t.id);camera=next.tile
  }
  if(own&&!a.work&&!a.lease&&!a.shop?.length&&globalThis.CityIndustry)button(2,14,242,'생산·연구 사업장 개설',()=>{u.industry=true});else cell(2,14,242,'재개발 후에도 필지별 설정 유지',1,3);
  button(244,14,160,'다음 보유 건물',()=>nextLot(o=>owns(o)));
  button(404,14,164,'다음 관심 건물',()=>nextLot(o=>o.star));
 }else if(k===0){
  const own=owns(h),qUnit=h.units[u.unit],occupied=unit=>unit.rent||unit.deposit;
  const status=v=>v.sold?'분양':v.repair?'수리':occupied(v)?'임대':v.open?'모집':'공실';
  const num=i=>(Math.floor(i/10)+1)*100+i%10+1;
  row(2,owner(h)+' · 입주 '+occupancy(h).length+'/'+(40-(h.sold||0))+' · 월세 '+fmt(rent(h))+' · 순영업 '+fmt(noi(h))+' · 교통 '+t.traffic,6);
  h.units.forEach((v,i)=>{
   const y=6-Math.floor(i/10),x=2+i%10*56.6;
   cell(x,y,56.6,num(i)+' '+status(v),u.unit===i?10:v.sold?6:v.repair?4:occupied(v)?3:v.open?5:0,u.unit===i?1:0,()=>{u.unit=i})
  });
  row(7,num(u.unit)+'호 · '+status(qUnit)+' · 상태 '+qUnit.condition+' · 월세 '+fmt(qUnit.rent)+' · 보증 '+fmt(qUnit.deposit)+(occupied(qUnit)?' · 만기까지 '+Math.max(0,qUnit.end-s.month)+'개월':''),1,2);
  if(!own){
   const price=Math.round(h.ask*u.price/100),q=quote(h,u.loan,price),p=s.pending.find(b=>b.town===t.id);
   cell(2,8,196,'기준가 '+fmt(h.ask));button(198,8,65,'− 5%',()=>{u.price=Math.max(75,u.price-5)});
   cell(263,8,240,'제안 '+fmt(price)+'  ('+u.price+'%)');button(503,8,65,'＋ 5%',()=>{u.price=Math.min(150,u.price+5)});
   button(2,9,120,'대출 − 4천',()=>{u.loan=Math.max(0,u.loan-4000*K)});cell(122,9,326,'담보대출 '+fmt(u.loan)+' · 10년 원금 균등 · 연 5%');button(448,9,120,'대출 ＋ 4천',()=>{u.loan=Math.min(80000*K,u.loan+4000*K)});
   row(10,'보증금 승계 '+fmt(h.deposit)+' · 반환 준비금 '+fmt(Math.ceil(h.deposit/5))+' · 상환배율 '+q.ratio+'배');
   row(11,'첫 달 원리금 '+fmt(q.due)+' · 잔금 '+fmt(q.cash)+' · 필요 자금 '+fmt(q.hold));
   if(p){
    cell(2,12,362,p.id===local?'잔금 예약 '+fmt(p.hold):'타사 잔금 처리 중',6,2);
    if(p.id===local)button(364,12,204,'예약 취소',()=>{s.pending=s.pending.filter(v=>v!==p)})
   }else if(h.sold||q.why||available(local)<q.hold)row(12,h.sold?'일부 분양 완료 · 전체 인수 불가':q.why||'회사 가용 자금 부족',4);
   else cell(2,12,566,'아파트 매입 제안  '+fmt(price),10,1,()=>review('매입 · 필요 '+fmt(q.hold),()=>bid(t,local,u.loan,price)));
   row(13,'공실을 선택해 상태를 살펴보세요. 매입 후 호실별 모집과 수리가 열립니다.');
   row(14,'계약은 다음 경제일에 정산합니다. 기존 세입자와 보증금은 그대로 승계합니다.',1,3)
  }else{
   if(qUnit.sold||occupied(qUnit)||qUnit.repair)row(8,qUnit.sold?'이미 분양된 호실입니다':qUnit.repair?'수리 중 · '+qUnit.repair+'개월 남음':'계약 유지 중 · 갱신 시 새 월세 적용');
   else{
    button(2,8,173,qUnit.open?'모집 중단':'입주자 모집',()=>{qUnit.open=!qUnit.open});
    const condition=qUnit.condition;
    if(condition>=100)cell(175,8,173,'수리 불필요 · 100%',0,1);
    else button(175,8,173,'수리 '+condition+'% → 100% · 200',()=>review(num(u.unit)+'호 1개월 수리 · 비용 200',()=>repairUnit(h,qUnit,condition)));
    button(348,8,220,'호실 분양 '+fmt(Math.floor(h.ask/40)),()=>review('분양 시 전체 매각 제한',()=>parcel(t,local,u.unit)))
   }
   button(2,9,135,'월세 − 1',()=>{u.rate=Math.max(K,u.rate-K)});cell(137,9,150,'제시 월세 '+fmt(u.rate));button(287,9,125,'월세 ＋ 1',()=>{u.rate=Math.min(100*K,u.rate+K)});button(412,9,156,'갱신가 적용',()=>{h.rate=u.rate;return '갱신 월세 '+fmt(u.rate)});
   button(2,10,190,'보증 '+fmt(h.security),()=>terms(h));button(192,10,180,'계약 '+(h.term||12)+'개월',()=>{h.term=h.term===6?12:h.term===24?6:24});button(372,10,196,h.auto?'자동 모집 켬':'자동 모집 끔',()=>{h.auto=!h.auto},h.auto);
   cell(2,11,398,'담보 '+fmt(h.loan)+' · 연체 '+h.late+'개월 · 예치 '+fmt(h.deposit));
   if(h.loan)button(400,11,168,'원금 중도상환',()=>review('원금 전액 '+fmt(h.loan),()=>{if(!owns(h)||available(local)<h.loan)return '자금 부족';transfer(local,-h.loan,'원금 상환');h.loan=h.payment=h.late=0;return '완납'}));
   row(12,'직전 순현금 '+fmt(h.net||0)+' · 누적 영업손익 '+fmt(h.acc)+' · 납부 이자 '+fmt(h.interest));
   if(h.sold)row(13,'분양 '+h.sold+'호 · 잔여 토지 지분 '+h.land/100+'%');
   else if(h.offer&&h.offer.until>=s.date){
    const offer=h.offer.price,z=sale(h,offer);
    cell(2,13,304,'제안 '+fmt(offer)+' · 수령 '+fmt(z.cash));button(306,13,132,'매각 수락',()=>review('매각 손익 '+pm(z.total),()=>sell(t,local,offer)));button(438,13,130,'제안 거절',()=>{h.offer=null})
   }else{
    button(2,13,120,'− 1천',()=>{u.offer=Math.max(1000*K,u.offer-1000*K)});cell(122,13,178,'희망 '+fmt(u.offer));button(300,13,120,'＋ 1천',()=>{u.offer+=1000*K});
    button(420,13,148,'매도 등록',()=>{h.offer={price:Math.min(u.offer,Math.round(h.ask*(.96+Math.min(.16,(s.month-h.since)/75)+t.traffic/1000))),until:s.date+30};return '30일간 유효'})
   }
   row(14,'임대 '+occupancy(h).length+'호 · 보증금 준비 '+fmt(Math.ceil(h.deposit/5))+' · 갱신 월세 '+fmt(h.rate),1,3)
  }
 }else{
  const own=owns(a),j=k-1,people=['통근층','가족층','상업 종사층','기타'];
  const genres=[['보도','드라마','스포츠','교양'],['교통','음악','시사','지역'],['지역','경제','문화','체육']][j];
  cell(2,2,238,owner(a)+' · '+(a.wait?'준비 '+a.wait+'개월':'영업 중'),6);
  if(other){
   button(240,2,164,'기존 사업장',()=>{u.newFirm=false;u.price=100},!u.newFirm);
   button(404,2,164,'신설 사업장',()=>{u.newFirm=true;u.price=100},u.newFirm)
  }else{
   cell(240,2,328,listingLabel(a),listedMedia(a)?10:6)
  }
  row(3,'품질 '+a.quality.toFixed(1)+' · 도달 '+a.reach+'명 · 매출 '+fmt(a.sales)+' · 월손익 '+pm(a.profit),1,2);
  people.forEach((v,i)=>cell(2+i*141.5,4,141.5,v+' '+(a.groups?.[i]||0)+'명'));
  row(5,'현재 광고 단가 '+fmt(a.price)+' / 1천 회 · 다음 달 '+fmt(a.next)+' · 제작비 '+fmt(a.budget)+(j===2?' · 유통 '+(a.distributed||0)+'부':''));
  if(own){
   button(2,6,70,'− 30',()=>{a.budget=Math.max(0,a.budget-30*K)});cell(72,6,144,'예산 '+fmt(a.budget));button(216,6,70,'＋ 30',()=>{a.budget=Math.min(3000*K,a.budget+30*K)});
   button(286,6,70,'− 1',()=>{a.next=Math.max(1000,a.next-1000)});cell(356,6,142,'다음 단가 '+fmt(a.next));button(498,6,70,'＋ 1',()=>{a.next=Math.min(50000,a.next+1000)});
   genres.forEach((v,i)=>button(2+i*141.5,7,141.5,v+' '+a.share[i]+'%',()=>{
    const donors=[1,2,3].map(n=>(i+n)%4);let d=donors.find(r=>a.share[r]>=5);if(d===undefined)return '최대 비중입니다';
    a.share[d]-=5;a.share[i]+=5
   }));
   cell(2,8,415,'장르를 누르면 다른 장르에서 5%씩 가져옵니다');button(417,8,151,'균등 편성',()=>{a.share=[25,25,25,25]});
   if(j===2){
    button(2,9,115,'− 100부',()=>{a.print=Math.max(100,a.print-100)});cell(117,9,336,'인쇄 '+a.print+'부 · 예상 인쇄비 '+fmt(a.print*printCost));button(453,9,115,'＋ 100부',()=>{a.print=Math.min(50000,a.print+100)})
   }else row(9,'광고 지면 '+(a.space||0)+'회 · 지역 광고 '+(a.local||0)+'회 · 피로도 '+pc(a.fatigue,1));
   button(2,10,284,'자사 광고 1만 회',()=>review('자사 광고 · 지면만 차감',()=>campaign(a,local)));
   cell(286,10,282,listedMedia(a)?'매물 등록 취소':'매물 등록 · 실수령 '+fmt(Math.floor(.99*a.cost)),12,0,()=>review(listedMedia(a)?'매물 등록 취소':'3개월 등록 · 수수료 1%',()=>sellMedia(a)))
  }else{
   genres.forEach((v,i)=>cell(2+i*141.5,6,141.5,v+' '+a.share[i]+'%',6));
   const q=a.listing;
   row(7,listedMedia(a)?listingLabel(a)+' · 인수 후 잔액 '+pm(available(local)-q.price):'소유자가 매물로 내놓을 때만 인수할 수 있습니다.',1,3);
   if(listedMedia(a))cell(2,8,284,'매체 인수 '+fmt(q.price),10,1,()=>review('인수 대금 '+fmt(q.price),()=>tradeMedia(a,local,q)));
   else cell(2,8,284,'인수 불가 · 매물 아님',6);
   const adRate=a.price;
   button(286,8,282,'광고 1만 회 · 선납 '+fmt(10*adRate),()=>review('광고 선납 '+fmt(10*adRate)+' · 미달분 환불',()=>campaign(a,local,adRate)));
   row(9,'인수 후 제작비와 광고 단가, 편성 비율'+(j===2?', 인쇄 부수':'')+'를 조절할 수 있습니다.');
   row(10,'지면 '+(a.space||0)+'회 · 지역 광고 '+(a.local||0)+'회 · 피로도 '+pc(a.fatigue,1),1,3)
  }
  row(11,'인지도 '+t.brand.toFixed(1)+' · 우편 '+t.mail+' · '+(a.ad?'광고 예약 '+a.ad.count+'회':a.expense!=null?'지난달 광고 '+fmt(a.ads)+(j===2?' · 구독 '+fmt(a.subscriptions):'')+' · 지출 '+fmt(a.expense):'예약 중인 광고 없음'));
  chart(2,12,188,3,'도달 인원',a.history.map(v=>v[1]),n=>n+'명');
  chart(190,12,188,3,'광고 단가',a.history.map(v=>v[2]));
  chart(378,12,190,3,'월 손익',a.history.map(v=>v[3]));
 }
 return finish()
}
function listedMedia(m){
 const q=m.listing;
 return !!q&&q.seller===m.owner&&!m.wait&&q.start<=s.month&&s.month<q.end&&Number.isSafeInteger(q.price)&&q.price>0
}
function listMedia(m){
 if(m.wait||listedMedia(m))return;
 m.listing={seller:m.owner,start:s.month,end:s.month+3,price:m.cost}
}
function mediaMarket(t){
 for(const m of [...t.media,...values(t.startups||{})]){
  if(m.listing&&!listedMedia(m))delete m.listing;
  if(m.wait)continue;
  if(m.listing){
   if(m.owner!=='public'&&s.month-m.listing.start>=2&&available('public')>=m.listing.price)tradeMedia(m,'public');
   continue
  }
  if((s.month+Number(t.id)*5+12-m.j*4)%12!==1)continue;
  if(m.owner!=='public'&&(!s.listings[m.owner]?.sector||controlled(s.listings[m.owner])||m.profit>=0))continue;
  listMedia(m);if(t.sites[m.j+1])note(t.name+' '+m.name+' 매물 등록 · '+fmt(m.cost)+' · 3개월')
 }
}
function listingLabel(m){
 return listedMedia(m)?'매물 '+fmt(m.listing.price)+' · '+(m.listing.end-s.month)+'개월 남음':'매물 아님'
}
function sellMedia(m){
 if(!owns(m)||!canAct(local)||m.wait)return '매각 권한 없음';
 if(listedMedia(m)){delete m.listing;return '매물 등록 취소'}
 listMedia(m);return '3개월간 매물 등록 · 매각 시 수수료 1%'
}

function property(ptr,w,h,i32,bytes){
 const data=assetLayout(w,h);assetHits=data.filter(c=>c.run);return emitCells(data,ptr,i32,bytes)
}
function paint(ptr,w,h,i32,bytes){
 const data=layout(w,h);hit=data.filter(c=>c.run);return emitCells(data,ptr,i32,bytes)
}
function emitCells(data,ptr,i32,bytes){
 let count=0;for(let c of data){
  if(count>=512)break;
  const p=ptr+160*count++;
  i32.set([c.x,c.y,c.w,c.h,c.bg,c.ink,c.align||0],p>>2);
  let n=labelBytes.encodeInto(c.label,bytes.subarray(p+28,p+159)).written;bytes[p+28+n]=0
 }
 return count
}
function inject(x){
 if(!canAct(local)||!controlled(x)||!x.sector)return '지배 권한 없음';
 const val=1000*K,price=tick(x.price*1.05),n=Math.floor(val/price),full=qty(x,local)===x.issued;
 if(!full&&!n)return '출자 단가 초과';
 const amount=full?val:n*price;
 if(available(local)<amount)return '본사 가용액 부족';
 if(!full){x.issued+=n;x.holders[local]=qty(x,local)+n}
 x.basis[local]=bookCost(x,local)+amount;
 transfer(local,-amount,'자회사 출자');transfer(x.id,amount,'본사 납입');control(x);
 bulletin(x,'본사 출자 '+fmt(amount));return '출자 완료 '+fmt(amount)
}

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
// The engine already posted these cash flows. Mirror signed operating profit
// only for monthly performance, never through transfer() or charge().
function transport(id,amount){
 const c=s?.companies?.[id];
 if(!c||!active()||!Number.isSafeInteger(amount))return;
 const total=(c.transportPending||0)+amount*K;
 if(Number.isSafeInteger(total))c.transportPending=total
}
function company(id,cash,ai,bankrupt,name,loan){
 let c=s.companies[id];
 if(!c){
  c=s.companies[id]={id,due:0,ai,profit:0,received:0};
  let h={public:10000};if(id===local)h={personal:5200,public:4800};
  s.listings[id]={id,holders:h,issued:10000,price:10000,history:[],volume:0,basis:id===local?{personal:52000000}:{},controller:id===local?'personal':null,listed:true,founded:Math.max(0,s.date)}
 }
 if(ai&&c.name==null)c.awaitingIPO=true;
 Object.assign(c,{cash:Math.round(cash*K)-c.due,ai,bankrupt,name:name.replace(/[|\n]/g,' '),loan});
 if(c.awaitingIPO&&name&&name!=='이름 없음'){delete c.awaitingIPO;listingNews.publish(s.listings[id])}
}
function charge(id){let c=account(id);if(!c)return 0;let n=clamp(Math.ceil(c.due/K),-2000000000,2000000000);c.due-=n*K;return n}
function drop(id){
 if(!active()||!s.companies[id])return;
 for(let t of values(s.towns))for(let a of [t.home,...t.media,...values(t.startups||{}),...values(t.lots||{})])if(owns(a,id)){a.owner='public';delete a.shop;delete a.industry;delete a.listing;a.offer=null;a.ad=null}
 for(let x of values(s.listings))if(qty(x,id)){x.holders.public+=qty(x,id);delete x.holders[id];delete x.basis[id];control(x)}
 for(let x of values(s.listings))if(x.tender?.id===id)delete x.tender;
 for(let t of values(s.towns))for(let m of [...t.media,...values(t.startups||{})])if(m.ad?.id===id)m.ad=null;
 s.orders=s.orders.filter(o=>o.id!==id&&o.stock!==id);s.pending=s.pending.filter(o=>o.id!==id);
 s.dividends=s.dividends.filter(d=>d.from!==id&&d.to!==id);
 let old=s.listings[id];if(old){bulletin(old,'운송사 퇴장 · 상장폐지');for(let who of ['personal',local])if(qty(old,who))fillLog(old,who,qty(old,who),0,'청산',0,bookCost(old,who))}delete s.companies[id];delete s.listings[id];pending=null;replenish()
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
 const need=rivalSites.begin(t);if(root.City?.walk?.access&&(!district(t)||!casino(t)||!fishingLot(t)||need)){surveys.set(id,new Map());return 1}return need
}
function site(id,tile,x,y){let t=s.towns[id];if(!links[tile]&&!t.lots?.[tile]&&t.sites.length<4){t.sites.push({tile,x,y});links[tile]=[id,t.sites.length]}const pool=surveys.get(id);if(pool)pool.set(tile,Math.abs(x-t.x)+Math.abs(y-t.y));return +(rivalSites.observe(t,tile)||!!pool&&pool.size<36)}
function station(id,town,x,y){
 let st=s.stations[id];if(!st||st.x!==x||st.y!==y||st.town!==town)s.stations[id]={town,x,y,visits:0,mail:0,last:0};
 s.stations[id].missing=false;
}
function deliver(id,town,n,mail,x,y){
 if(!active()||!Number.isSafeInteger(n)||n<=0)return;
 station(id,town,x,y);let v=s.stations[id];
 if(mail)v.mail+=n;else{v.visits++;v.passengers=(v.passengers||0)+n}
}
const occupancy=h=>h.units.filter(u=>u.rent>0||u.deposit>0),rent=h=>sum(h.units.map(u=>u.rent)),noi=h=>rent(h)-7500*(40-(h.sold||0))+(h.shop?90*K:0);
function quote(h,loan,price=h.ask){
 let due=Math.ceil(loan/120)+Math.ceil(loan/240),cap=Math.floor(price*.6)-h.deposit;
 let cash=Math.round(price*1.02)-loan-h.deposit,hold=cash+Math.ceil(h.deposit/5);
 let why=loan<0||loan>cap?'담보 한도 초과':due&&noi(h)*4<due*5?'상환배율 1.25 미달':'';
 return {price,cash,hold,due,why,ratio:due?(noi(h)/due).toFixed(2):'—'}
}
function bid(t,id,loan,price=t.home.ask){
 if(id===local&&!canAct(id))return '회사 경영권이 필요합니다';
 let h=t.home,q=quote(h,loan,price);
 if(price<Math.round(h.ask*(h.owner==='public'?1:1.1)))return '제안 거절 · 제안가를 높여 보세요';
 if(owns(h,id)||h.sold||s.pending.some(p=>p.town===t.id))return '거래 중인 매물';
 if(q.why||available(id)<q.hold)return q.why||'가용 자금 부족';
 s.pending.push({id,town:t.id,loan,hold:q.hold,when:s.date+1,price:q.price,base:h.ask,deposit:h.deposit,seller:h.owner});
 note(t.name+' 잔금 예약 '+fmt(q.hold));return '다음 경제일 잔금'
}
function settle(p){
 let t=s.towns[p.town];if(!t)return;
 if(p.id===local&&!canAct(p.id))return note('경영권 변경으로 잔금 중단');
 let h=t.home,q=quote(h,p.loan,p.price);
 if(h.owner!==p.seller||h.sold||h.ask!==(p.base??p.price)||h.deposit!==p.deposit||q.why||available(p.id)<q.hold)return note('조건 변경으로 잔금 중단');
 transfer(p.id,-q.cash,'매입 잔금');
 transfer(p.seller,q.price-h.deposit-h.loan,'단지 양도');h.ask=q.price;
 Object.assign(h,{owner:p.id,basis:Math.round(q.price*1.02),loan:p.loan,payment:Math.ceil(p.loan/120),interest:0,acc:0,late:0,since:s.month,offer:null});
 note(t.name+' 매입 완료')
}
function sale(h,price,interest=0){
 let net=Math.round(price*.99),gain=net-h.basis;
 return {cash:net-h.loan-h.deposit-interest,gain,total:gain+h.acc-interest}
}
function sell(t,id,price,forced=false){
 let h=t.home,z=sale(h,price);
 if(!forced&&id===local&&!canAct(id))return '회사 경영권이 필요합니다';
 if(!owns(h,id)||h.sold||(!forced&&(!h.offer||h.offer.price!==price||h.offer.until<s.date)))return '유효한 제안 없음';
 if(available('public')<price-h.deposit || (!forced&&available(id)+Math.ceil(h.deposit/5)+z.cash<0))return '결제 자금 부족';
 transfer('public',h.deposit-price,'매수 대금');transfer(id,z.cash,'재매각 잔금');
 note(t.name+' 순수령 '+fmt(z.cash)+' · 처분손익 '+fmt(z.gain)+' · 누적 '+fmt(z.total));
 account(id).lastSale=z;Object.assign(h,{owner:'public',offer:null,loan:0,interest:0,late:0,ask:price,auto:false,acc:0,shop:false});return '매각 완료'
}
function parcel(t,id,index){
 const h=t.home,u=h.units[index],n=40-(h.sold||0);
 if(id===local&&!canAct(id))return '회사 경영권이 필요합니다';
 if(!owns(h,id)||!u||u.sold||u.rent||u.deposit||u.repair||h.loan||h.offer)return '공실·담보·매도 상태 확인';
 const price=Math.floor(h.ask/40),cost=Math.floor(h.basis/n),net=Math.round(price*.99);
 if(available('public')<price)return '분양 수요 부족';
 transfer('public',-price,'호실 매입');transfer(id,net,'개별 분양');
 u.open=false;u.sold=true;u.basis=cost;u.land=250;
 h.sold=41-n;h.land=(n-1)*250;h.basis-=cost;h.acc+=net-cost;
 return '분양 완료 · 손익 '+fmt(net-cost)
}
function trafficScore(passengers,trips,population){
 if(!(passengers>0&&trips>0))return 0;
 // Monthly passenger demand saturates with population. Frequency can only
 // improve service when vehicles actually deliver passengers.
 const base=clamp(population*.045,60,400);
 const frequency=commute(0,Math.min(30,trips),1,.5)/77.5;
 return Math.round(10000*passengers/(passengers+base)*frequency)/100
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
 const {demand,fair}=housingMarket(t);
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
 t.history.push([s.month,t.pop,occupancy(h).length,rent(h),t.traffic,40-(h.sold||0),noi(h)]);if(t.history.length>60)t.history.shift()
}
const printCost=30;
function audience(t){
 const roster=[...t.media,...values(t.startups||{})],ready=roster.filter(m=>!(m.wait>0));
 const pop=[.3,.35,.2].map(f=>Math.floor(t.pop*f));pop.push(t.pop-sum(pop));
 for(let m of ready){
  const q=100*m.budget/(m.budget+[500,240,120][m.j]*K);
  m.quality=.8*m.quality+.2*q;
  m.distributed=m.j===2?Math.min(m.print,Math.floor(m.print*.3+.7*t.mail),Math.floor(t.pop*.6)):0;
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
 // Separate monthly local ad pools. An identical outlet cannot double the
 // market, and array order cannot give a single broadcaster every advertiser.
 const budget=Math.floor(400*t.pop/(1+t.pop/3500));
 const demand=m=>m.price<=(Math.max(...m.fit)>=1.1?12000:8000)?m.reach/m.price:0;
 for(const j of [0,1,2]){
  const pool=ready.filter(m=>m.j===j),weights=sum(pool.map(demand));
  const spend=Math.floor(budget*[.39,.32,.29][j]);
  for(const m of pool){
   const share=weights?Math.floor(spend*demand(m)/weights):0;
   m.space=m.reach*[38,26,48][j];
   m.local=Math.min(Math.max(0,m.space-(m.ad?.count||0)),Math.floor(share*1000/m.price))
  }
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
 placed=Math.min(placed,space-own);m.ads=Math.round(placed*m.price/1000)+earned;
 m.subscriptions=j===2?Math.min(m.distributed,m.reach)*85:0;
 m.sales=m.ads+m.subscriptions;
 m.expense=[55,33,16][j]*K+m.budget+(j===2?m.print*printCost:0);
 m.profit=m.sales-m.expense;
 if(paid)transfer(m.owner,m.profit,m.name+' 영업');
 m.history.push([s.month,m.reach,m.price,m.profit]);if(m.history.length>36)m.history.shift();
 m.fatigue=space?clamp(.5*(placed+own)/space+.5*Math.max(...m.share)/100,0,1):0;m.price=m.next
}
function buybackBlock(x){
 if(x.id!==local||!canAct(local)||account(local).bankrupt>=7)return '회사 권한 없음';
 if(!x.listed)return '상장 종목만 가능';
 if(x.tender)return '공개매수 진행 중';
 return ''
}
function buybackLimit(x){
 return Math.max(0,Math.min(x.issued-1,qty(x,'public')-held('public',x),Math.floor(available(local)/x.price)))
}
function retirePublic(x,n){
 const pay=n*x.price,old=qty(x,'public');
 transfer(local,-pay,'자사주 소각');transfer('public',pay,'주식 양도');
 if(x.basis.public)x.basis.public=Math.floor(x.basis.public*(old-n)/old);
 x.issued-=n;x.holders.public-=n
}
// Restate price comparisons in today's share units, preserving historical cash flows.
function adjustSeries(x,ratio){
 for(const data of [x.history,x.monthEnds,x.yearEnds]){
  if(!data)continue;
  for(const bar of data)bar[1]=tick(bar[1]*ratio)
 }
 if(x.payout)x.payout=Math.round(x.payout*ratio)
}
function corporate(x,kind){
 if(!canAct(local)||x.id!==local||account(local).bankrupt>=7)return '회사 권한 없음';
 if(x.tender)return '공개매수 진행 중';
 const publ=qty(x,'public')-held('public',x),old=x.price,adjust=v=>Math.max(10,10*Math.round(v/10));
 if(kind==='소각'){
  let n=Math.min(100,publ),pay=n*old;
  if(!n||n>=x.issued||available(local)<pay)return '소각 가능 물량 없음';
  retirePublic(x,n)
 }else if(kind==='분할'){
  if(old<20||x.issued>5000000)return '분할 불가';
  for(let id in x.holders)x.holders[id]*=2;x.price=adjust(old/2);x.issued*=2;adjustSeries(x,.5)
 }else if(kind==='병합'){
  let odd=Object.keys(x.holders).filter(id=>x.holders[id]%2);
  if(odd.length===x.issued||available(local)<old*odd.length||old>1e8)return '단주 정산 불가';
  for(let id of odd){transfer(local,-old,'단주 지급');transfer(isNaN(+id)?id:+id,old,'단주 정산');x.basis[id]=Math.floor((x.basis[id]||0)*(x.holders[id]-1)/x.holders[id])}
  for(let id in x.holders)x.holders[id]=Math.floor(x.holders[id]/2);x.price=old*2;x.issued=sum(values(x.holders));adjustSeries(x,2)
 }else if(kind==='비상장화'){
  if(!values(x.holders).includes(x.issued))return '단일 주주 100% 필요';x.listed=false
 }else if(kind==='상장'){if(x.listed)return '이미 상장됨';x.listed=true}
 else return '잘못된 기업행사';
 s.orders=s.orders.filter(o=>o.stock!==x.id);control(x);note(kind+' 완료 · '+x.issued+'주');return kind+' 완료'
}
function propose(x,id,n,price){
 if(!Number.isSafeInteger(price)||price<=0||!Number.isSafeInteger(n))return '수량·가격 오류';
 if(!canAct(id)||!x.listed||id===x.id||x.tender||n<=0||n>qty(x,'public')-held('public',x))return '청약 가능 수량 부족';
 let hold=n*price+fee(n*price);if(available(id)<hold)return '공개매수 가용액 부족';
 x.tender={id,n,price,hold,when:s.date+5};return '공개매수 5일간 접수'
}
function tenders(x){
 let a=x.tender;if(!a||s.date<a.when)return;
 delete x.tender;
 if(!account(a.id)||!canAct(a.id)||available(a.id)<a.hold||qty(x,'public')-held('public',x)<a.n||a.price<x.price)return note('공개매수 미달 · 예약 해제');
 transfer(a.id,-a.hold,'공개매수');transfer('public',a.n*a.price,'공개매수 응모');
 x.holders.public-=a.n;x.holders[a.id]=qty(x,a.id)+a.n;x.basis[a.id]=(x.basis[a.id]||0)+a.hold;control(x);fillLog(x,a.id,a.n,a.price,'공개매수',fee(a.n*a.price));bulletin(x,'공개매수 완료 '+a.n+'주');note('공개매수 완료 '+a.n+'주')
}
function point(t,i){return t.sites[i]?.tile||0}
function order(x,id,buy,n,price,days=30,cap=0){
 if((id===local||id==='personal')&&!canAct(id))return '경영권 없음';
 if(!x.listed||id===x.id||!account(id)||!Number.isInteger(n)||n<=0)return '주문 불가';
 let limit=price||Math.floor(x.price*115/1000)*10;
 if(!price&&buy&&cap>0)limit=Math.min(limit,cap);
 if(limit<10||limit%10||limit*100<x.price*85||limit*100>x.price*115)return '호가 범위 초과';
 let o={id,stock:x.id,buy,left:n,limit,market:!price,done:0,until:s.date+days,seq:s.next++};
 if(buy&&available(id)<reserve(o))return '가용 자금 부족';
 if(!buy&&n>qty(x,id)-held(id,x))return '매도 가능 수량 부족';
 s.orders.push(o);return '주문 접수 '+n+'주'
}
function control(x){
 const old=x.controller;
 const hadParent=x.id===local&&managesParent();
 let who=Object.keys(x.holders).find(id=>id!=='public'&&qty(x,id)*2>x.issued);
 if(who)x.controller=who;else if(x.controller==='public'||qty(x,x.controller)*2<x.issued)x.controller=null;
 if(x.controller!==old){
   if(hadParent&&!managesParent()){
    const lost=new Set([local,...external().filter(throughParent).map(y=>y.id)]);
    s.orders=s.orders.filter(o=>!lost.has(o.id))
   }else if(old!=null&&controlled({controller:old})&&!controlled(x))s.orders=s.orders.filter(o=>o.id!==x.id);
   bulletin(x,x.controller?'경영권 인수 · '+(x.controller==='personal'?'개인':account(x.controller)?.name||'법인'):'과반 상실 · 독립 경영');if(!controlled(x)&&x.sector)x.policy=35}
}
function match(x){
 let list=s.orders.filter(o=>o.stock===x.id&&(o.market||o.limit*100>=85*x.price&&o.limit*100<=115*x.price));
 let side=b=>list.filter(o=>o.buy===b).sort((a,c)=>+c.market-+a.market||(b?c.limit-a.limit:a.limit-c.limit)||a.seq-c.seq);
 let bids=side(true),asks=side(false);x.volume=0;
 while(bids.length&&asks.length){
  let a=bids[0],b=asks[0];if(!a.market&&!b.market&&a.limit<b.limit)break;
  let p=a.market?(b.market?x.price:b.limit):b.market?a.limit:a.seq<b.seq?a.limit:b.limit;
  let n=Math.min(a.left,b.left),v=n*p;
  if(a.id===b.id||canAct(a.id)&&canAct(b.id)){
    (a.seq>b.seq?a:b).left=0;note('동일 실소유자 주문 취소')
  }else if(p>a.limit||balance(a.id)<v+fee(a.done+v)-fee(a.done)){a.left=0}
  else if(s.mode===1&&x.id===local&&b.id==='personal'&&(qty(x,'personal')-n)*2<=x.issued){b.left=0;note('보호 모드 지분 유지')}
  else{
   transfer(a.id,-v-fee(a.done+v)+fee(a.done),'주식 매입');transfer(b.id,v-fee(b.done+v)+fee(b.done),'주식 매도');
   const receipt=ui.exchange?.receipt;
   if(receipt&&(receipt.seq===a.seq||receipt.seq===b.seq)){receipt.filled+=n;receipt.value+=v}
   fillLog(x,a.id,n,p,'매수',fee(a.done+v)-fee(a.done));
   let cost=Math.round((x.basis[b.id]||0)*n/qty(x,b.id));
   fillLog(x,b.id,n,p,'매도',fee(b.done+v)-fee(b.done),cost);
   x.basis[b.id]=(x.basis[b.id]||0)-cost;x.basis[a.id]=(x.basis[a.id]||0)+v+fee(a.done+v)-fee(a.done);
   x.holders[a.id]=qty(x,a.id)+n;x.holders[b.id]-=n;
   let maker=a.id==='public'?a:b.id==='public'?b:null;x.price=maker?.depth&&p===maker.limit?tick(maker.start+(maker.end-maker.start)*(maker.depth-maker.left+n)/maker.depth):p;x.volume+=n;a.left-=n;b.left-=n;a.done+=v;b.done+=v;
   if(a.id!=='public'&&n*100>=x.issued)bulletin(x,(a.id==='personal'?'개인':account(a.id)?.name||'법인')+' 매수 '+n+'주 × '+fmt(p)+' · '+pc(qty(x,a.id),x.issued));
   if(a.id!=='public'||b.id!=='public')note(account(x.id).name+' '+n+'주 체결 '+fmt(p));
  }
  if(!a.left)bids.shift();if(!b.left)asks.shift()
 }
 s.orders=s.orders.filter(o=>o.stock!==x.id||o.left>0&&!o.market&&o.until>s.date);
 x.history.push([s.date,x.price,x.volume]);if(x.history.length>1800)x.history.shift();control(x)
}
// Underwrite in currency, not share count. Splits, retirement and relisting
// must never refill the launch allowance or erase earlier subscriptions.
const seedCapital=18000*K;
function issueTerms(x,p){
 const blocked=(why,hint='')=>({limit:0,why,hint});
 if(!x||x.id!==local||x!==s.listings[local]||!canAct(local)||!x.listed||account(local)?.bankrupt)return blocked('상장사 경영권 필요');
 if(x.tender)return blocked('공개매수 진행 중');
 const age=s.date-(x.lastIssue??-1000000);
 const votes=qty(x,'personal')-held('personal',x);
 if(age<30)return blocked((30-age)+'일 후 재발행',votes*2<=x.issued?'개인 과반 지분 필요':'');
 if(votes*2<=x.issued)return blocked('개인 과반 지분 필요',held('personal',x)?'매도 예약분 제외':'발행 전 50% 초과');
 if(x.price<=10)return blocked('최저 시세 도달');
 if(!Number.isSafeInteger(p)||p<10||p%10||p>=x.price)return blocked('발행가를 낮추세요');
 const recent=(x.office?.months||[]).slice(-12);
 const profit=sum(recent.map(r=>(r.net||0)+(r.transport||0)));
 // Legacy saves have no full issue ledger. Keep their holdings and operating
 // history, but never award a second launch allowance to an existing issuer.
 const seed=x.issueSeedLeft??(x.lastIssue==null?seedCapital:0);
 const offers=(x.subscriptions||[]).filter(r=>s.month-r.month<12);
 const headroom=seed+Math.floor(profit/2)-sum(offers.map(r=>r.growth));
 if(headroom<p)return blocked('실적 한도 소진','최근 12개월 순익 '+fmt(profit));
 const earnings=clamp(profit/(x.price*x.issued),-.1,.15);
 const discount=1-p/x.price;
 const demand=Math.floor(x.issued*clamp(.11+discount+earnings,.01,.30)*clamp(age/180,.15,1));
 const safe=s.mode===1?votes*2-1-x.issued:Infinity;
 if(safe<1)return blocked('과반 보호 한도 도달');
 const pool=Math.floor(available('public')/10);
 if(pool<p)return blocked('일반 주주 자금 부족');
 const limit=Math.max(0,Math.min(demand,safe,Math.floor(Math.min(headroom,pool)/p),100000000-x.issued));
 return limit?{limit,seed,offers,why:''}:blocked('발행 한도 없음')
}
function issueLimit(x,p){return issueTerms(x,p).limit}
function issue(x,n,p){
 const terms=issueTerms(x,p);
 if(terms.why)return terms.why;
 if(!Number.isSafeInteger(n)||n<=0||n>terms.limit)return '발행 가능 수량 초과';
 let amount=n*p,cost=Math.ceil(amount/100);
 if(s.mode===1&&x.id===local&&qty(x,'personal')*2<=x.issued+n)return '보호 모드 지분 제한';
 if(available('public')<amount)return '청약 자금 부족';
 transfer('public',-amount,'증자 청약');transfer(x.id,amount-cost,'유상 증자');
 x.issueSeedLeft=Math.max(0,terms.seed-amount);
 x.subscriptions=terms.offers;
 if(amount>terms.seed)x.subscriptions.push({month:s.month,growth:amount-terms.seed});
 x.price=Math.max(10,Math.round((x.issued*x.price+amount-cost)/(x.issued+n)/10)*10);
 x.holders.public=(x.holders.public||0)+n;x.issued+=n;x.lastIssue=s.date;
 if(x.referenceCapital!=null)x.referenceCapital+=amount-cost;
 if(x.initialLiquidity!=null)x.initialLiquidity+=amount-cost;
 control(x);bulletin(x,'신주 '+n.toLocaleString('ko-KR')+'주 발행 · 주당 '+fmt(p)+' · 순조달 '+fmt(amount-cost));
 return '순조달 '+fmt(amount-cost)
}
function dividend(x,amount){
 if(available(x.id)<x.issued*amount)return '배당 자금 부족';
 transfer(x.id,-x.issued*amount,'배당 지급 보류');
 for(let key of Object.keys(x.holders))if(x.holders[key])s.dividends.push({to:isNaN(+key)?key:+key,from:x.id,name:nameOf(x),n:x.holders[key],price:amount,value:x.holders[key]*amount,when:s.date+5});
 x.payout=amount;bulletin(x,'주당 '+fmt(amount)+' 배당 · 5일 뒤 지급');x.price=Math.max(10,x.price-amount);
 return '기준일 확정 · 5일 뒤 지급'
}
// Transport earnings are already reported by the engine. The city desk only
// distributes cash from settled city operations, after local business tax.
function settleHeadOffice(accounts){
 for(const [id,b] of accounts){
  const x=s.listings[id];if(!x)continue;
  const c=account(id);b.transport=c.transportPending||0;c.transportPending=0;
  b.month=s.month;b.net=b.rent+b.retail+b.production+b.media-b.tax;
  const q=x.office??={policy:0,months:[]};
  q.months.push(b);if(q.months.length>12)q.months.shift();
  if(s.month%12||id!==local||!q.policy)continue;
  const year=sum(q.months.map(a=>a.net));
  const perShare=canAct(id)&&!account(id).bankrupt?officeDividend(x,year,q.policy):0;
  q.last={month:s.month,year,perShare,total:perShare*x.issued};
  if(perShare>0)dividend(x,perShare);
  else {x.payout=0;bulletin(x,'본사 결산 · 배당 없음 · 손익과 가용액 확인')}
 }
}
function officeDividend(x,year,ratio){
 const cap=Math.min(available(x.id)*.8,year*ratio/100);
 return x.issued>0?Math.max(0,Math.floor(cap/x.issued)):0
}
function day(date,month){
 if(!active()||date===s.date)return;
 s.date=date;
 if(s.startDate==null){s.startDate=date;s.nextStart=date+7;if(s.foundingVersion&&s.listings[local])listingNews.publish(s.listings[local])}
 exchangeInit();
 for(let k in s.stations)if(s.stations[k].missing)delete s.stations[k];
 for(let p of [...s.pending])if(p.when<=date){s.pending.splice(s.pending.indexOf(p),1);settle(p)}
 for(let d of s.dividends)if(d.when<=date&&account(d.to)){transfer(d.to,d.value,'배당 수입');s.paid[d.to]=(s.paid[d.to]||0)+d.value;if(d.to==='personal'||d.to===local){s.fills.unshift({day:date,id:d.to,stock:d.from,name:d.name||nameOf(s.listings[d.from]),n:d.n,p:d.price,side:'배당',fees:0,realized:d.value});s.fills.length=Math.min(s.fills.length,200)}}
 s.dividends=s.dividends.filter(d=>d.when>date);
 for(let o of [...s.orders].reverse())if(o.buy&&available(o.id)<0)s.orders.splice(s.orders.indexOf(o),1);
 for(let x of values(s.listings)){
  tenders(x);marketQuote(x);
  if(!x.listed)continue;
  if(s.orders.some(o=>o.stock===x.id&&o.id!=='public')){
   const book=s.orders.filter(o=>o.stock===x.id&&o.id!=='public');
   const bid=book.find(o=>o.market)||book[0];
   const demand=bid.market?sum(book.filter(o=>o.market&&o.buy===bid.buy).map(o=>o.left)):bid.left;
   let n=Math.min(demand,Math.max(40,Math.floor(x.issued*.10)),bid.buy?qty(x,'public')-held('public',x):Infinity);
   let impact=bid.market&&n>40?Math.min(.1,n/x.issued*2):0;
   let end=tick(x.price*(1+(bid.buy?impact:-impact))),avg=tick((x.price+end)/2);
   if(n>0){let seq=s.next;order(x,'public',!bid.buy,n,avg,1);
    let offer=s.orders.at(-1);if(impact&&offer?.seq===seq)Object.assign(offer,{start:x.price,end,depth:n})}
  }
  match(x)
  if(month){
   const close=key=>{let z=x[key]??=[];z.push([s.month+1,x.price]);if(z.length>30)z.shift()};
   close('monthEnds');if((s.month+1)%12===0)close('yearEnds')
  }
 }
 replenish();if(!month)return;
 s.month++;
 let regions=values(s.towns);
 const accounts=new Map(values(s.companies).map(c=>[c.id,{rent:0,retail:0,production:0,media:0,tax:0,count:0}]));
 for(let t of regions){
  let a=t.sites[0]||t;t.mail=0;t.traffic=0;
  let arrivals=0,trips=0;
  for(let st of values(s.stations))if(st.town===t.id){
   const d=Math.abs(st.x-a.x)+Math.abs(st.y-a.y);
   st.last=st.visits;st.lastPassengers=st.passengers??st.visits;t.mail+=st.mail;
   const access=d<=10?1-d/14:0;
   arrivals+=st.lastPassengers*access;trips+=st.last*access;
   st.score=trafficScore(st.lastPassengers*access,st.last*access,t.pop);
   st.visits=0;st.passengers=0;st.mail=0
  }
  t.traffic=trafficScore(arrivals,trips,t.pop);
  t.recent??=[];t.recent.push(t.traffic);if(t.recent.length>3)t.recent.shift();
  t.traffic=Math.round(sum(t.recent)*100/3)/100;
  for(const info of schools){
   const a=t.schools?.[info[0]];if(!a)continue;
   const {students,demand}=enrollment(t,info);
   a.history.push([students,demand]);if(a.history.length>12)a.history.shift()
  }
  // The same month's research and material deliveries must be available to
  // all factories regardless of their numeric tile IDs. Settle each lot once.
  const factories=[];
  for(const a of values(t.lots||{})){
   if(a.industry?.kind===4)factories.push(a);else lotMonth(t,a)
  }
  for(const a of factories)lotMonth(t,a);
  t.brand*=.9;housing(t);audience(t);taxes(t,accounts);mediaMarket(t);
  if(t.home.offer&&t.home.offer.until<s.date)t.home.offer=null
 }
 settleHeadOffice(accounts);
 develop(regions);closeCompanies(regions);for(let x of external())aiBusiness(x,regions);replenish();
 for(let c of values(s.companies)){
  if(!c.ai||c.bankrupt||!regions.length)continue;
  let t=regions[(c.id+s.month)%regions.length];
  if(s.month%6===0&&t.home.owner==='public'&&available(c.id)>150000*K)bid(t,c.id,0);
  if(s.month%3===0){let m=t.media[(s.month+c.id)%3];if(listedMedia(m)&&!owns(m,c.id)&&available(c.id)>2*m.listing.price)tradeMedia(m,c.id)}
  let x=s.listings[local];if(x&&available(c.id)>50000*K&&s.month%2===0)order(x,c.id,true,20,x.price)
 }
}
function tradeMedia(m,id,q=m.listing){
 if(!listedMedia(m)||q!==m.listing||owns(m,id))return '거래 가능한 매물이 아닙니다';
 if(!account(id)||!account(m.owner)||id==='personal'||(id===local&&!canAct(id)))return '거래 권한 없음';
 if(id!==local&&id!=='public'&&q.start===s.month)return '다음 달부터 입찰 가능';
 if(available(id)<q.price)return '가용 자금 부족';
 const proceeds=m.owner==='public'?q.price:Math.floor(q.price*.99);
 transfer(id,-q.price,'매체 인수');transfer(m.owner,proceeds,'매체 양도');
 if(proceeds<q.price)transfer('public',q.price-proceeds,'매각 수수료');
 m.owner=id;m.cost=q.price;delete m.listing;
 note(m.name+' 매각 완료 · '+fmt(q.price));return '인수 완료 · 제작비와 편성을 조정하세요'
}
function campaign(m,id,rate=m.price){
 if(id===local&&!canAct(id))return '회사 경영권이 필요합니다';
 if(rate!==m.price)return '광고 단가 변경 · 다시 확인';
 if(m.wait>0)return '개업 준비 중';
 if(m.ad)return '이미 집행 예약됨';
 const paid=owns(m,id)?0:10*m.price;
 if(available(id)<paid)return '선납 자금 부족';
 transfer(id,-paid,'광고 선납');m.ad={id,paid,count:10000,price:m.price};return '광고 1만 회 예약'
}
function prepare(){
 if(!active()){bytes=null;return 0}
 bytes=new TextEncoder().encode(JSON.stringify({...s,streetFleet:root.City?.walk?.save?.()}));return bytes.length
}
function load(str){listingNews.clear();
 if(!str){reset(false);return 1}
 try{
  if(str.length>20000000)return 0;
  let n=JSON.parse(str);if(n.version!==1||![1,2].includes(n.mode)||!Number.isSafeInteger(n.date))return 0;
  for(let key of ['pending','orders','dividends','ledger','events'])if(!Array.isArray(n[key]))return 0;
  for(let c of values(n.companies))if(!Number.isSafeInteger(c.due)||!Number.isSafeInteger(c.cash))return 0;
  for(let t of values(n.towns))if(t.home.units.length!==40||t.home.deposit!==sum(t.home.units.map(u=>u.deposit))||t.media.length!==3||t.sites.length>4)return 0;
  for(let x of values(n.listings))if(x.issued!==sum(values(x.holders))||x.price<=0)return 0;
  for(let o of n.orders)if(!n.listings[o.stock]||o.left<=0||!Number.isSafeInteger(o.left))return 0;
  reset(false);s=n;
  for(const t of values(s.towns))for(const a of values(t.lots||{}))if(a.business?.name==='카지노')root.CityBusiness?.init(t,a,'카지노');
   if(!s.foundingVersion){
    // Preserve historical holdings, contracts and existing operating companies.
    for(const z of external())if(!z.branch&&!z.age&&qty(z,'public')===z.issued&&!s.orders.some(o=>o.stock===z.id||o.id===z.id)&&!z.tender&&!s.pending.some(p=>p.id===z.id)&&!values(s.towns).some(t=>[t.home,...t.media,...values(t.lots||{}),...values(t.startups||{})].some(a=>a.owner===z.id))) {
     delete s.listings[z.id];delete s.people[z.id]
    }
    s.foundingVersion=1
   }
   root.City?.walk?.load?.(s.streetFleet);delete s.streetFleet;exchangeInit();for(let t of values(s.towns))t.sites.forEach((p,i)=>links[p.tile]=[t.id,i+1]);return 1
 }catch{return 0}
}
// Controls are drawn by the game's WWT_EMPTY cells, never by a DOM overlay.
const height=k=>[1,6,4,7,6,2,4,3,3,4][k]||0;
function headOffice(x,u,line,button,action){
 const id=x.id,a=account(id),mine=id===local;

 const q=x.office||{policy:0,months:[]},b=q.months.at(-1);
 const ytd=sum(q.months.filter(v=>v.month>s.month-s.month%12).map(v=>v.net));
 const tab=(label,n)=>button((u.desk||0)===n?'['+label+']':label,()=>{u.desk=n;delete u.plan});
 line(tab('본사',0),tab('사업',1),tab('배당',2),button('주식시장',()=>{requested=true;ui.exchange={pick:id}}));
 if(u.desk===1){
  if(!b){line('첫 월말부터 사업 실적이 표시됩니다');return}
  const v=q.months.at(-1-((u.back||0)%q.months.length));
  line(button('이전 달',()=>{u.back=((u.back||0)+1)%q.months.length}),v.month+'개월차',button('최근',()=>{u.back=0}));
  line('임대 '+pm(v.rent),'사업·배당 '+pm(v.retail));
  line('생산·연구 '+pm(v.production),'매체 '+pm(v.media));
  line('도시 사업세 '+fmt(v.tax),'세후 '+pm(v.net));
  const gains=q.months.filter(a=>a.net>0).length;
  line('도시 흑자 '+gains+'/'+q.months.length+'개월','운송 손익 '+(v.transport==null?'미집계':pm(v.transport)));
  line('최근 '+q.months.length+'개월 순현금 '+pm(sum(q.months.map(v=>v.net))));
 }else if(u.desk===2){
  const ratio=u.plan??q.policy,amount=officeDividend(x,ytd,ratio);
  line('이익 중 배당 '+q.policy+'% · '+(12-s.month%12)+'개월 뒤 결산');
  line('올해 세후 '+pm(ytd)+' · 배당안 '+ratio+'%');
  line('예상 주당 '+fmt(amount),'총액 '+fmt(amount*x.issued));
  line(q.last?'직전 연말 주당 '+fmt(q.last.perShare)+' · 총액 '+fmt(q.last.total):'가용액의 80% 한도 · 5일 뒤 지급');
  if(!mine||!canAct(id)||a.bankrupt){line('배당 설정 권한 없음');line('주주 구성은 주식시장에서 확인');return}
  line(button('− 5%',()=>{u.plan=Math.max(0,ratio-5)}),'설정 '+ratio+'%',button('＋ 5%',()=>{u.plan=Math.min(100,ratio+5)}));
  line(button('되돌리기',()=>{delete u.plan}),action('배당성향 '+ratio+'%',()=>{
   if(id!==local||s.listings[id]!==x||!canAct(id)||account(id).bankrupt)return '경영권과 재무 상태 확인';
   (x.office??={months:[]}).policy=ratio;delete u.plan;
   bulletin(x,'도시사업 배당성향 '+ratio+'%');return '배당성향 '+ratio+'% 적용 완료'
  }));
 }else{
  line('사용 가능 '+fmt(available(id)),'대출 '+fmt((a.loan||0)*K));
  line('주가 '+fmt(x.price),'발행 '+x.issued+'주');
  const personal=qty(x,'personal');
  line('보유 지분   개인 '+stakePercent(personal,x.issued)+' · 회사 '+stakePercent(qty(x,local),x.issued));
  line(b?button('세후 '+pm(b.net)+' · 12개월 그래프',()=>{requested=true;ui.exchange={pick:id,operations:true}}):'첫 월말에 사업 실적이 나옵니다');
  line('올해 세후 '+pm(ytd),'배당성향 '+q.policy+'%');
  line('주당 배당 '+fmt(x.payout||0),'수익률 '+pc(x.payout||0,x.price))
 }
}
function build(k,id){
 const key=k+':'+id, u=ui[key]??={corporate:'증자',index:0,m:0,rate:30000,loan:40000*K,unit:30,size:100,price:10000,individual:true,slot:0,offer:112000*K,what:0,stock:0};
 const result=[],button=(label,fn)=>({label:'+'+label,fn}),line=(...cells)=>result.push(cells.map(v=>typeof v==='string'?{label:v}:v));
 const cycle=(name,field,arr)=>button(name,()=>{u[field]=(arr.indexOf(u[field])+1)%arr.length;u[field]=arr[u[field]]});
 const action=(name,fn)=>button(name,()=>{pending={key,name,fn,until:s.date+2}});
 if(!k){line(button('도시 경제  '+['사용 안 함','표준','경쟁 모드'][pref],()=>{pref=(pref+1)%3}),...(pref?[button('경쟁사 −',()=>{defaultCount=Math.max(5,defaultCount-1)}),defaultCount+'개사',button('경쟁사 ＋',()=>{defaultCount=Math.min(20,defaultCount+1)})]:[]));return result}
 if(!active())return result;
 let regions=values(s.towns),stocks=values(s.listings).filter(x=>x.listed&&(!x.sector||x.branch)),st=s.stations[id];
 // Only selector views use population order. The simulated world stays keyed by town ID.
 const chooser=k===4||k===6||k===9;
 if(chooser)regions.sort((a,b)=>b.pop-a.pop||a.id-b.id);
 const rank=chooser?Math.max(0,regions.findIndex(r=>r.id===u.selectedTown)):0;
 let t=k===1?s.towns[id]:k===5?s.towns[st?.town]:regions[rank];
 if(!t||!account(local)){line(k===5?'주변 도시 정보 없음':'첫 경제일에 자료가 갱신됩니다');return result}
 if(chooser&&u.selectedTown!==t.id){u.selectedTown=t.id;u.m=0}
 let h=t.home,unit=h.units[u.unit],loc=t.sites[0],c=account(local),roster=[...t.media,...values(t.startups||{})],m=roster[u.m]||t.media[0];
 let x=k===3?s.listings[id]:stocks[u.stock%stocks.length];
 const chooseTown=(index,media=0)=>{u.selectedTown=regions[index].id;u.m=media};
 const nextTown=button((rank+1)+'위 '+t.name+' >',()=>chooseTown((rank+1)%regions.length));
 const at=(i=0)=>button('지도 이동',()=>{camera=t.sites[i]?.tile||loc?.tile||0;return camera?'지도 이동':'건물 부지 없음'});
 const free='가용 '+fmt(available(local));
 const homeTitle='입주 '+occupancy(h).length+'/40호 · 교통 '+Math.round(t.traffic);
 const own=owns(h);
 const market=button('주식시장',()=>{requested=true;ui.exchange=undefined});
 if(k===1){
  line(homeTitle,at());
  if(!own){
   const q=quote(h,u.loan),p=s.pending.find(v=>v.town===id);
   line('매입가 '+fmt(h.ask),'월 순익 '+fmt(noi(h)));
   line('맡을 보증금 '+fmt(h.deposit),'준비금 '+fmt(h.deposit/5));
   line(button('대출 −',()=>{u.loan=Math.max(0,u.loan-4000*K)}),fmt(u.loan),button('＋',()=>{u.loan=Math.min(60000*K,u.loan+4000*K)}));
   line('매입 필요액 '+fmt(q.hold),'월 상환 '+fmt(q.due));
   if(p&&p.id!==local)line('다른 회사 계약 중');
   else if(p)line('잔금 예약 '+fmt(p.hold),button('취소',()=>{s.pending=s.pending.filter(v=>v!==p)}));
   else if(h.sold)line('개별 분양 중 · 일괄 거래 제한');
   else if(h.owner!=='public')line('보유 '+account(h.owner).name);
   else if(q.why||available(local)<q.hold)line('!'+(q.why||'가용 잔액 부족'));
   else line(free,action('매입 검토',()=>bid(t,local,u.loan)))
  }else{
   const r=h.offer&&h.offer.until>=s.date?h.offer:null;
   line('월세 '+fmt(rent(h))+' · 담보 '+fmt(h.loan)+' · 연체 '+h.late);
   line(button('이전 호실',()=>{u.unit=(u.unit+39)%40}),(Math.floor(u.unit/10)+1)*100+u.unit%10+1+'호 '+(unit.sold?'분양 완료':unit.rent||unit.deposit?'임대 '+fmt(unit.rent):unit.repair?'수리 중':unit.open?'모집 중':'공실'),button('다음 호실',()=>{u.unit=(u.unit+1)%40}));
   line(cycle('월세 '+fmt(u.rate||h.rate),'rate',[30000,33000,27000,36000]),button('갱신가 적용',()=>{h.rate=u.rate||30000;return '갱신 때 '+fmt(h.rate)}),button(h.auto?'자동 켬':'수동',()=>{h.auto=!h.auto}));
   if(unit.sold)line('외부 소유 · 토지 2.5%');
   else if(unit.rent||unit.deposit)line('만기 '+unit.end+'월 · 보증금 '+fmt(unit.deposit)+' · 상태 '+unit.condition);
   else if(unit.repair)line('남은 공사 '+unit.repair+'개월');
   else{
    const before=unit.condition,repair=before>=100?'수리 불필요 · 100%':action('수리 '+before+'% → 100% · 200',()=>repairUnit(h,unit,before));
    line(button(unit.open?'모집 중단':'모집',()=>{unit.open=!unit.open}),repair,h.loan?'담보 있음':action('분양 '+fmt(Math.floor(h.ask/40)),()=>parcel(t,local,u.unit)))
   }
   if(u.lease||h.sold)line(button('보증 '+fmt(h.security),()=>terms(h)),button((h.term||12)+'개월',()=>{h.term=h.term===6?12:h.term===24?6:24}),h.sold?'지분 '+h.land/100+'%':button('매각 조건',()=>{u.lease=false}));
   else if(r)line(action('매각 '+fmt(r.price),()=>sell(t,local,r.price)),button('거절',()=>{h.offer=null}));
   else line(cycle('희망 '+fmt(u.offer),'offer',[112000*K,90000*K,100000*K]),button('매도 등록',()=>{
    let offered=Math.min(u.offer,Math.round(h.ask*(.96+Math.min(.16,(s.month-h.since)/75)+t.traffic/1000)));
    h.offer={price:offered,until:s.date+30};note(t.name+' 인수 제안 '+fmt(offered));return '30일간 유효'
   }),button('계약 조건',()=>{u.lease=true}))
  }
 }else if(k===2){
  const a=account(id);if(!a)return result;
  line(market,'사용 가능 '+fmt(available(id)));
  let history=s.ledger.filter(r=>r[2]===id),entry=history[u.index%history.length];
  line(entry?entry[4]+' '+pm(entry[3]):'거래 내역이 없습니다',button('이전 내역',()=>{u.index++}));
  if(+id===local&&s.listings[local]){let z=s.listings[local];
   line(a.lastSale?'순수령 '+fmt(a.lastSale.cash)+' · 처분 '+fmt(a.lastSale.gain):'발행 '+z.issued+'주 · 지분 '+stakePercent(qty(z,'personal'),z.issued));
   const options=['증자','배당','소각','분할','병합',z.listed?'비상장화':'상장'];
   const op=options.includes(u.corporate)?u.corporate:options.at(-1);
   if(!u.capital)line(button('주식 발행·관리',()=>{u.capital=true}),button('배당금 지급',()=>{u.capital=true;u.corporate='배당'}));
   else{
    const labels={증자:'신주 발행',배당:'주당 0.1 지급',소각:'최대 100주 소각',분할:'1주를 2주로',병합:'2주를 1주로',비상장화:'상장 폐지',상장:'시장에 상장'};
    line(button('뒤로',()=>{u.capital=false}),button(op+' >',()=>{u.corporate=options[(options.indexOf(op)+1)%options.length]}),op==='증자'?button(labels[op],()=>{if(!z.listed||!canAct(local))return '상장 및 경영권 필요';requested=true;ui.exchange={pick:local,who:local,issuing:true}}):action(labels[op],()=>!canAct(local)?'경영권 없음':op==='배당'?dividend(z,100):corporate(z,op)))
   }
  }
 }else if(k===3&&x){
  headOffice(x,u,line,button,action);
 }else if(k===4||k===9){
  line(nextTown,cycle(m.name+' >','m',roster.map((_,i)=>i)),at(m.j+1));
  line(button(u.group?'통근 '+(m.groups?.[0]||0)+' · 가족 '+(m.groups?.[1]||0)+' · 상업 '+(m.groups?.[2]||0)+' · 기타 '+(m.groups?.[3]||0):'도달 '+m.reach+'명 · 품질 '+m.quality.toFixed(1)+' · 손익 '+fmt(m.profit),()=>{u.group=!u.group}));
  if(k===9){
   const q=m.listing,offers=regions.flatMap((r,i)=>[...r.media,...values(r.startups||{})].map((v,j)=>({v,i,j}))).filter(o=>listedMedia(o.v)&&!owns(o.v));
   line(listingLabel(m),offers.length?button('다음 매물 ('+offers.length+')',()=>{const o=offers[(offers.findIndex(o=>o.v===m)+1)%offers.length];chooseTown(o.i,o.j);camera=point(regions[o.i],o.v.j+1)}):'등록 매물 없음');
   line(owns(m)?'내 회사':listedMedia(m)?action('인수 '+fmt(q.price),()=>tradeMedia(m,local,q)):'매물 등록 시 인수 가능')
  }else if(owns(m)){
   line('현재 단가 '+fmt(m.price),button('다음 달 단가 '+fmt(m.next),()=>{m.next=m.next===8000?10000:m.next===10000?6000:8000}));
   line(button('제작비 '+fmt(m.budget),()=>{m.budget=m.budget>=480*K||!m.budget?60*K:m.budget*2}),action(listedMedia(m)?'등록 취소':'매물 등록',()=>sellMedia(m)));
   if(k===4){
    const genres=[['보도','드라마','운동','교양'],['교통','음악','시사','지역'],['지역','경제','문화','체육']][m.j];
    line(...genres.map((v,i)=>button(v+' '+m.share[i],()=>{let j=(i+1)%4;if(m.share[j]<5)return '다음 칸 비중 부족';m.share[i]+=5;m.share[j]-=5})));
    line(button('균등 편성',()=>{m.share=[25,25,25,25]}),m.j===2?button('인쇄 '+m.print,()=>{m.print=m.print>=4000?500:m.print*2}):'매출 '+fmt(m.sales),button('자사 광고',()=>campaign(m,local)))
   }
  }else{
   line('광고 단가 '+fmt(m.price)+' · 매출 '+fmt(m.sales));
   const q=m.listing,adRate=m.price;line(listedMedia(m)?action('인수 '+fmt(q.price),()=>tradeMedia(m,local,q)):'판매 중 아님',action('광고 1만 회',()=>campaign(m,local,adRate)));
   if(k===4){line('제작비 '+fmt(m.budget),'다음 단가 '+fmt(m.next));line('인지도 '+t.brand.toFixed(1),'우편 '+t.mail)}
  }
 }else if(k===5){
  line(t.name+' · 지난달 하차 '+(st?.lastPassengers??st?.last??0)+'명 · '+(st?.last||0)+'회');
  line(homeTitle,at())
 }else if(k===6){
  const population=(district(t)&&casino(t)?'':'인구 ')+t.pop.toLocaleString('ko-KR')+'명';
  line(nextTown,population,at(),...(district(t)?[jumpSite('관광특구',district(t).tile)]:[]),...(casino(t)?[jumpSite('카지노',casino(t).tile)]:[]));
  function jumpSite(label,tile){return button(label,()=>{camera=tile;return label+' '+tile+'번지'})}
  const gift=u.gift??=500*K;
  line(...(regions.length>1?[button('이전 도시',()=>chooseTown((rank+regions.length-1)%regions.length)),button('인구 1위',()=>chooseTown(0))]:[]),cycle('기부액 '+fmt(gift),'gift',[500*K,1000*K,5000*K,10000*K,100*K]),action(t.name+' 기부 '+fmt(gift),()=>contribute(t,gift)));
  const m=treasury(t),nationalTown=s.towns[country().capital];
  const jump=(name,p)=>button(name,()=>{if(!p)return '해당 부지 없음';camera=p;return name+' 위치로 이동'});
  const lake=fishingLot(t);
  const fishing=lake?[jumpSite('낚시터 위치',lake.tile),button(lake.connected?'낚시 시작':'도로 연결 필요',()=>{
   camera=lake.tile;
   if(!lake.connected)return '시내에서 낚시터까지 도로를 연결하세요';
   if(root.CityVenueGames?.fishing?.({townId:t.id,tile:lake.tile,townName:t.name})!==true)return '지도에서 낚시터를 선택하세요'
  })]:[button('낚시터 짓기',()=>{
   const area=district(t),vacant=area&&area.built==null&&!area.work;
   camera=vacant?area.tile:loc?.tile||0;
   return vacant?'관광특구 선택 → 개발 → 낚시터':'건물 선택 → 건설 · 재건축 → 관광시설 → 낚시터'
  })];
  line(jump('시청',m.hall),jump('대통령 청사',nationalTown?.council?.palace),...(m.port||m.dock?[jump('항구',m.dock||m.port)]:[]),...fishing)
  line(...schools.map(([k,name,min])=>t.schools?.[k]?jump(name,t.schools[k].tile):button(name+' '+(t.pop<min?min:'대기'),()=>t.pop<min?name+' 개교 기준은 인구 '+min+'명입니다':name+' 부지 대기 · 평평한 빈 땅 필요')))
 }else if(k===7){
  let ev=s.events[u.index%s.events.length];
  line(ev?'경제일 '+ev[0]:'경제 기록 없음',button('이전',()=>{u.index++}));line(ev?ev[1]:'—');line('매입 대기 '+s.pending.length+'건 · 주식 주문 '+s.orders.length+'건')
 }else if(k===8&&x){
  line(button(nameOf(x)+' >',()=>{u.stock++}),'시가총액 '+fmt(x.issued*x.price));
  line('주가 '+fmt(x.price)+' · 거래량 '+x.volume);
  line(button('이 종목 거래',()=>{requested=true;ui.exchange={pick:x.id}}),'발행 '+x.issued+'주')
 }
 if(pending?.key===key){
  let p=pending;
  result[result.length-1]=[{label:'!'+p.name},button('확정',()=>{pending=null;return p.until<s.date?'견적 만료':!canAct(local)?'회사 경영권이 필요합니다':p.fn()}),button('취소',()=>{pending=null})];
 }else if(u.msg&&u.until>=s.date)result[0]=[button(u.msg,()=>{u.msg=null})];
 return result
}
function rows(k,id){
 let data=build(k,id);rendered[k+':'+id]=data;
 return data.map(r=>r.map(c=>c.label).join('|')).join('\n')
}
function click(k,id,row,x){
 if(k===11){pressAsset(row,x);return}
 if(k===10){pressMarket(row,x);return}
 const key=k+':'+id,prev=rendered[key]?.[row],r=build(k,id)[row];if(!r||!prev)return;
 let i=Math.floor(x*r.length/10000),target=r[i];
 if(!target?.fn||target.label!==prev[i]?.label)return;
 if(pending&&(pending.key!==key||!['+확정','+취소'].includes(target.label)))pending=null;
 let msg=target.fn();if(typeof msg==='string')Object.assign(ui[key],{msg,until:s.date+8});
}
function goFishing(){
 if(!active()||!root.CityVenueGames?.fishing)return false;
 for(const t of values(s.towns).sort((a,b)=>b.pop-a.pop||a.id-b.id)){
  const a=fishingLot(t);
  if(a?.connected){camera=a.tile;return root.CityVenueGames.fishing({townId:t.id,tile:a.tile,townName:t.name,shortcut:true})}
 }
 return false
}
const City={goFishing,civic,paint,anchor,findAsset,openAsset,property,exchangeRequested:()=>{let q=requested;requested=false;return q},scan:()=>{rivalSites.scan();lastSurvey=s.date;for(let st of values(s.stations))st.missing=true},images:[],height,rows,click,load,prepare,copy:(heap,p)=>heap.set(bytes,p),active,reset,start:()=>{armed=pref;armedCount=defaultCount},initial:()=>s.date<0||!ready||!!root.City?.walk?.dirty?.()||s.date-lastSurvey>=7,player:id=>{local=id},town,company,site,day,drop,station,deliver,charge,
 transport,hold:id=>active()?Math.min(2e9,Math.ceil(frozen(id)/K)):0,focus:()=>{let n=camera;camera=0;return n},
 branchStyle(tile,id){
  const a=s.towns[id]?.lots?.[tile],x=a&&s.listings[a.owner];
  return x?.sector&&x.branch?.tile===tile&&!x.branch.tenant?(x.series<2?0:x.series<5?1:x.series===5?2:3):-1
 },
 rebuilt(tile,id){const a=s.towns[id]?.lots?.[tile];return !active()||!a?null:a.work?4+Math.min(2,Math.floor(3*(1-a.work/projects[a.project][3]))):projects[a.built]?.[1]??a.design},
 art:(tile,id)=>active()&&links[tile]?.[0]===id?links[tile][1]:0};
root.City=City;
if(typeof module!=='undefined'&&module.exports)module.exports={City,model:()=>s,order,issue,issueLimit,dividend,match,bid,available,sale,quote,sell,rent,tradeMedia,campaign,transfer,fee,frozen,noi,control,parcel,commute,terms,corporate,propose,listedMedia,exchangeInit,exitFirm,combine,mergerQuote,rivals,position,layout,pressMarket};
})(globalThis);
