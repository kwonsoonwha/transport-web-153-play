require('./rail.js');require('./air.js');
// SPDX-License-Identifier: GPL-2.0-only
const assert=require('node:assert/strict'),{City}=require('./city.js'),art=require('./modern.js');
let result=[],op=(...args)=>{for(let n of args)if(typeof n==='number')assert(Number.isFinite(n));result.push(args)};
let ctx=new Proxy({createLinearGradient:()=>({addColorStop:op})},{get:(o,k)=>o[k]||op});
let frames=new Set(),drawn=0,cycle=new Set();
assert.equal(art.tourist[3],'PC방');
assert.deepEqual(art.tourist.slice(15),['관광특구','낚시터','오락실']);
const air=globalThis.CityAir,drawAir=air.draw;
assert.equal(air.catalog.length,41);
let dispatched=null;
air.draw=(g,model,direction,state,x,y,variant)=>{
 dispatched=[model,direction,state,x,y,variant];return drawAir(g,model,direction,state,x,y,variant)
};
for(let id=0;id<3644+24*air.catalog.length;id++){
 let w=id>=544&&id<572?128:256,h=id>=700&&id<704?128:id>=256&&id<572?192:448;
 if(id>=1280&&id<1840){w=160;h=208}
 if(id>=1852&&id<2876){w=40;h=48}
 if(id>=2876){h=192}
 result=[];art.render(ctx,id,w,h);
 assert(result.length>5,'empty '+id);drawn++;
 if(id>=3644){
  const code=id-3644,variant=Math.floor(code/24);
  assert.deepEqual(dispatched,[variant<38?11:10,Math.floor(code%24/3),code%3,128,112,variant]);
  dispatched=null
 }
 if((id>>2)===46){
  const sign=result.find(a=>a[0]==='낚시터');
  assert(sign&&sign[3]>=100,'pond sign stays wide at normal zoom');
  assert.equal(result.filter(a=>a[2]===5.7&&a[3]===8&&a[6]===Math.PI*2).length,2,'two visible fishing floats');
 }
 if(id<256||id>=572&&id<700||id>=704&&id<1280||id>=1840&&id<1852){
  cycle.add(require('node:crypto').createHash('sha256').update(JSON.stringify(result)).digest('hex'));
  if(id%4===3){
   if([33,46,47].includes(id>>2))assert.equal(cycle.size,4,'playable venue '+(id>>2));
   if([8,9,11,13,14,26,306,311,317,319].includes(id>>2))assert.equal(cycle.size,4,'local motion '+(id>>2));
   if(id>=120&&id<192||[15,29,297,298,299,300,304,305,307,315,316,460,461,462].includes(id>>2)||id>=704&&id<1184)assert(cycle.size>=2,'animation '+(id>>2));cycle.clear()
  }
 }
 if(id<256||id>=704&&id<1280)frames.add(require('node:crypto').createHash('sha256').update(JSON.stringify(result)).digest('hex'))
}
air.draw=drawAir;
assert(frames.size>240);
for(let [names,n] of [[art.personNames,8],[art.motorNames,32],[art.speciesNames,20]])assert.equal(new Set(names).size,n);
let levels=new Set(),types=new Set(),facilities=new Set();
for(let tile=1;tile<1800;tile++){
 let first=art.house(tile,0,5,3,0,0,50,5,0,128,320,tile)>>2;
 let last=art.house(tile,0,5,3,30,4,9000,5,1,128,320,tile)>>2;
 if(first>=296||first===29||first>=30&&first<=47)facilities.add(first);if(first<176||first>=296)continue;types.add(first);
 assert(first>=176&&first<200);assert(last>=272&&last<296);
 for(let i=0;i<5;i++)levels.add(Math.floor(((art.house(tile,0,5,3,i*4,4,9000,5,2,128,320,tile)>>2)-176)/24))
}
assert.equal(levels.size,5);assert.equal(types.size,24);
assert.deepEqual([...facilities].sort((a,b)=>a-b),[29,31,33,34,40,41,42,...Array.from({length:24},(_,i)=>296+i).filter(id=>id!==309)]);
{
 const {rebuilt,branchStyle}=City;
 City.branchStyle=()=>1;
 for(const design of [15,315,304,300,320,176,309,...art.tourist.map((n,i)=>30+i)]){
  City.rebuilt=()=>design;
  const poses=new Set();
  for(let tick=0;tick<410;tick++){
   const sprite=art.house(220,0,5,3,tick,4,9000,90,tick,128,320,220);
   assert.equal(sprite>>2,design===320?29:design);poses.add(sprite%4);
  }
  if(design>=30&&design<=47)assert(art.description(220).startsWith(art.tourist[design-30]));
  if(design===309)assert(art.description(220).startsWith('학교 · '));
  assert.equal(poses.size,4);
 }
 Object.assign(City,{rebuilt,branchStyle});
}
console.log('PASS',types.size,'home designs and',facilities.size,'civic / commercial categories');
for(let [kind,expected] of [[20,16],[32,20],[40,24]]){
 let map=[0,256,1,257].map(o=>art.house(400+o,0,kind,3,8,3,5000,0,3,128,320,400)>>2);
 assert.deepEqual(map,[expected,expected+1,expected+2,expected+3])
}
for(let [kind,name] of [[39,'영화관'],[7,'호텔'],[31,'공연장'],[10,'분수 광장']]){
 art.house(100,0,kind,3,8,3,5000,0,3,128,320,100);assert(art.description(100).startsWith(name))
}
art.reset();let test=art.house(99,0,3,3,5,2,1000,50,0,128,320,99);
let rgba=new Uint8Array(256*448*4);rgba[4*1500+3]=255;ctx.getImageData=()=>({data:rgba});
global.document={createElement:()=>({getContext:()=>ctx})};
art.draw(test,0,256,448,new Uint8Array(256*448*5));assert.equal(City.findAsset(1500%256,5,0),99);assert.equal(City.findAsset(1499%256,5,8),8);
assert.deepEqual(art.schools,['유치원','초등학교','중학교','고등학교','대학교']);
assert.equal(3644+24*air.catalog.length,4628,'first school must follow last aircraft');
for(const [i,key] of ['kg','primary','middle','high','university'].entries()){
 art.reset();
 const tile=500+i,ids=new Set(),poses=new Set();
 for(let frame=0;frame<36;frame++){
  const id=art.publicSite(tile,0,key,128,320,frame);
  assert.equal(id>>2,1157+i);
  assert.equal(art.preview(tile),id);assert.equal(art.description(tile),art.schools[i]);
  if(ids.has(id))continue;
  ids.add(id);result=[];art.draw(id,0,256,448,new Uint8Array(256*448*5));drawn++;
  assert.equal(dispatched,null);
  assert(result.some(args=>args[0]===art.schools[i]),'missing school sign '+key);
  assert.equal(art.pick(1500%256,5,0),tile);assert.equal(art.pick(1499%256,5,0),0);
  poses.add(require('node:crypto').createHash('sha256').update(JSON.stringify(result)).digest('hex'))
 }
 assert.equal(ids.size,4);assert.equal(poses.size,4,'school animation '+key)
}
console.log('PASS',drawn,'sprite IDs,',frames.size,'distinct building command streams, 5 growth tiers, opacity hit test');
