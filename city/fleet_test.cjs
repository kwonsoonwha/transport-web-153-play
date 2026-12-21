// SPDX-License-Identifier: GPL-2.0-only
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
globalThis.location={search:'?fleet=sunset'};
const rail=require('./rail.js'),air=require('./air.js');
assert(rail.sunset&&air.sunset);
require('./rail_test.cjs');require('./air_test.cjs');
const render=require('./modern.js').render;
const calls=[];
const ctx=new Proxy({
 createLinearGradient(){return {addColorStop:(...a)=>calls.push(a)}}
},{get:(o,k)=>o[k]||((...a)=>calls.push([k,...a])),set:(o,k,v)=>{calls.push([k,v]);return true}});
function run(id,alt){
 calls.length=0;rail.sunset=air.sunset=alt;
 render(ctx,id,256,192);return JSON.stringify(calls)
}
for(let id=352;id<544;id++)assert(run(id,true)!==run(id,false),'unchanged ID '+id);
for(const name of ['frame.html','gallery.html']){
 const text=fs.readFileSync(name,'utf8');
 assert(text.includes('id="fleet"'));
 assert(text.includes("searchParams.set('fleet',fleet.value)"));
 for(let m of text.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
}
console.log('PASS both liveries differ in 192 vehicle poses and both selectors forward fleet')

// Exercise the actual gallery script, including the aircraft preview. Only
// DOM, timers and draw destinations are stand-ins. The renderer dispatch and
// air model calls are the same as in the engine.
{
 const art=require('./modern.js'),html=fs.readFileSync('gallery.html','utf8');
 const script=html.split('<script>')[1].split('</script>')[0];
 class Node {
  constructor(){
   this.children=[];this.parentElement={};this.classList={toggle(){}};
   this.options=Array.from({length:8},(_,i)=>({text:'option '+i}));
   this.selectedIndex=0;this.value='';this.attrs={};this.open=false
  }
  append(...children){this.children.push(...children)}
  replaceChildren(...children){this.children=children}
  setAttribute(k,v){this.attrs[k]=v}
  getContext(){return {clearRect(){},drawImage(image){this.source=image}}}
  showModal(){this.open=true}close(){this.open=false}
 }
 const dom=new Map(),get=id=>{if(!dom.has(id))dom.set(id,new Node());return dom.get(id)};
 const tabs=Array.from({length:9},()=>new Node()),all=[...tabs,get('planes'),get('schools')];
 assert(html.includes('id="schools">교육시설 5종</button>'));
 const loc=new URL('https://test.invalid/city/gallery.html?lang=korean&town=world_kr#homes');
 get('header a').href=new URL('./',loc).href;
 const records=[],states=[];
 let advance,hashChange,img;
 const spy={...art,setSigns(){},render(g,id,w,h,scale=1){
  assert.equal(Number.isInteger(id),true);records.push(id);
  if(id>=3644){
   calls.length=0;art.render(ctx,id,w,h,scale);
   assert(calls.length>25,'blank aircraft or school '+id);
   if(id>=4628){
    assert(id<=4647);assert.deepEqual([w,h],[256,448]);
    assert.deepEqual(calls[0],['setTransform',scale,0,0,scale,0,0]);
   }
   if(scale===4){assert.deepEqual(calls[0],['setTransform',4,0,0,4,0,0]);states.push(id)}
  }
 }};
 const scope={URL,City:{modern:spy},CityRail:rail,CityAir:air,location:loc,
  document:{getElementById:get,querySelector:q=>get(q.replace(/^#/,'')),querySelectorAll:q=>{assert.equal(q,'nav button:not(#planes):not(#schools)');return tabs},createElement:()=>new Node()},
  window:{addEventListener(event,fn){assert.equal(event,'hashchange');hashChange=fn}},
  history:{replaceState(a,b,url){loc.href=url.href}},Image:class {constructor(){img=this}},
  matchMedia:()=>({matches:false}),setInterval(fn){advance=fn}};
 vm.runInNewContext(script,scope);
 const main=get('main'),dir=get('direction'),stage=get('stage'),fleet=get('fleet'),family=get('family');
 img.onerror();assert.equal(main.children.length,24,'a missing sign atlas must not disable the gallery');
 img.onload();
 const go=i=>{all[i].onclick();assert.equal(all.filter(t=>t.attrs['aria-pressed']==='true').length,1);
  assert.equal(all[i].attrs['aria-pressed'],'true');advance()};
 const count=[24,43,20,6,12,3,20,32,8,41];
 for(let i=0;i<count.length;i++){
  go(i);assert.equal(main.children.length,count[i],'gallery index '+i);
  assert.equal(stage.disabled,i!==0);assert.equal(fleet.disabled,i!==3&&i!==9);
  assert.equal(dir.disabled,![3,7,8,9].includes(i));
  if(!i)for(let level=0;level<5;level++){
   records.length=0;stage.selectedIndex=level;stage.onchange();
   assert.equal(records[0],704+96*level);assert.equal(records.length,24)
  }
  if(!dir.disabled){
   for(let d=0;d<(i===8?4:8);d++){
    records.length=0;dir.selectedIndex=d;dir.onchange();
    const base={3:352,7:2876,8:1852,9:3644}[i];
    assert.equal(records[0],base+(i===8?d*32:[3,5,7,1,4,6,0,2][d]*3));
    advance();const n=records.length;get('pause').onclick();advance();
    assert.equal(records.length,n,'pause must freeze the current pose');
    get('pause').onclick()
   }
  }
 }
 assert.equal(tabs[1].textContent,'도시 시설 43종');
 assert.equal(loc.hash,'#aircraft');
 records.length=0;go(10);
 assert.equal(loc.hash,'#schools');assert.equal(main.children.length,5);
 assert(stage.disabled&&fleet.disabled&&dir.disabled&&family.disabled);
 const names=['유치원','초등학교','중학교','고등학교','대학교'];
 const levels=['100','250','600','1,000','1,800'];
 for(let i=0;i<5;i++){
  const [canvas,caption]=main.children[i].children;
  assert.equal(canvas.width,256);assert.equal(canvas.height,358);
  assert.equal(caption.children[1].textContent,names[i]);
  assert.equal(caption.children[2].textContent,'인구 '+levels[i]+'명 이상');
 }
 for(let i=0;i<15;i++)advance();
 assert.deepEqual([...new Set(records)].sort((a,b)=>a-b),Array.from({length:20},(_,i)=>4628+i));
 assert.match(get('info').textContent,/매입할 수 없습니다/);
 main.children[0].onclick();assert(get('viewer').open);
 assert(get('rotate').hidden&&get('repaint').hidden);
 assert.deepEqual([get('detail').width,get('detail').height],[768,1344]);
 for(let i=0;i<5;i++){
  assert.equal(get('title').textContent,names[i]+' · 인구 '+levels[i]+'명 이상');
  assert.equal(records.at(-1),4628+i*4);get('next').onclick()
 }
 get('prev').onclick();assert.match(get('title').textContent,/대학교/);
 get('pause').onclick();const n=records.length;advance();assert.equal(records.length,n);
 get('pause').onclick();go(9);assert(!get('viewer').open);
 assert.equal(loc.hash,'#aircraft');
 for(const value of ['프로펠러기','제트기','초음속기','헬기','']){
  family.value=value;family.onchange();
  const n=air.catalog.filter(m=>!value||m.family===value).length;
  assert(n>0);assert.equal(main.children.length,n);
  main.children[0].onclick();assert(get('viewer').open);
  assert(!get('rotate').hidden&&!get('repaint').hidden);
  assert.deepEqual([get('detail').width,get('detail').height],[1024,768]);
  const first=states.at(-1);
  get('prev').onclick();get('next').onclick();assert.equal(states.at(-1),first);
  get('rotate').onclick();assert.notEqual(states.at(-1),first);
  const before=fleet.value;get('repaint').onclick();assert.notEqual(fleet.value,before);
  assert.equal(loc.hash,'#aircraft');assert.equal(new URL(get('header a').href).searchParams.get('fleet'),fleet.value);
  get('close').onclick();assert(!get('viewer').open)
 }
 loc.hash='schools';hashChange();assert.equal(main.children.length,5);
 loc.hash='parks';hashChange();assert.equal(main.children.length,12);
 console.log('PASS gallery tabs, 43 facilities, five growth levels, vehicle and pedestrian headings, 41 aircraft, 5 schools, filters, pause and 3x/4x preview')
}
