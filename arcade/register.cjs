// 실행 예: node arcade/register.cjs my-game 또는 node arcade/register.cjs --check
// 각 게임 폴더 game.json에는 title, version, genre, players, description, controls와 선택 항목 cover를 둡니다.
const fs = require('node:fs'), path = require('node:path');
const root = path.dirname(__dirname), file = path.join(__dirname,'games.json');
const read = f => JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const data = read(file);
const id = process.argv[2] || '--check';
const valid = s => /^[a-z0-9][a-z0-9-]*$/.test(s);
function requireOk(test,msg){ if(!test) throw new Error(msg) }
// Existing published releases are checked when next registered.
const existing=new Set(['skyguard','tidebreak','city','fishing','transport','emberfall']);
function settingsCheck(id,dir){
 const meta=path.join(dir,'game.json');
 requireOk(fs.existsSync(meta),id+' game.json 누락');
 const info=read(meta);
 const required=['keys','sensitivity','sound','display','restore'];
 requireOk(required.every(k=>info.settings?.[k]===true),id+' 설정 검수 누락 · '+required.filter(k=>info.settings?.[k]!==true).join(', '));
 requireOk(info.controls.some(row=>row.join(' ').includes('설정')),id+' 조작 안내에 설정 추가 필요');
 const page=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 requireOk(/설정|settings|options/i.test(page),id+' 설정 진입점 확인 필요')
}
if(id!=='--check'){
 requireOk(valid(id), '게임 식별자를 확인하세요.');
 const dir=path.join(root,id);
 requireOk(fs.existsSync(path.join(dir,'index.html')),'실행 화면이 없습니다.');
 settingsCheck(id,dir);
 const meta=read(path.join(dir,'game.json'));
 const {title,version,genre,players,description,controls,cover,languages,i18n}=meta;
 const i=data.findIndex(x=>x.id===id);
 const number=i<0?Math.max(0,...data.map(g=>g.number))+1:data[i].number;
 const url='../'+id+'/?v='+encodeURIComponent(version);
 const entry={number,id,title,version,genre,players,url,description,controls,cover,languages,i18n};
 if(i<0)data.push(entry);else data[i]=entry;
}
for(const key of ['id','number','url']){
 requireOk(new Set(data.map(g=>g[key])).size===data.length,key+' 중복');
}
for(const g of data){
 requireOk(valid(g.id)&&Number.isInteger(g.number)&&g.number>0,g.id+' 번호 오류');
 for(const key of ['title','genre','players','version','description','url'])requireOk(typeof g[key]==='string'&&g[key].trim(),g.id+' '+key+' 누락');
 requireOk(g.url.startsWith('../')&&Array.isArray(g.controls)&&g.controls.length&&g.controls.every(r=>Array.isArray(r)&&r.length===2&&r.every(txt=>typeof txt==='string'&&txt.trim())),g.id+' 실행 주소 또는 조작법 오류');
}
// 번역한 이름과 설명: 있으면 모양을 확인하고, 빠진 언어는 알리기만 한다(기존 게임은 다음 업데이트 때 넣는다)
const LANGS=['ko','en','ja','zh-Hans','zh-Hant','es','pt-BR','fr','de','ru'];
for(const g of data){
 for(const [l,o] of Object.entries(g.i18n||{})){
  requireOk(LANGS.includes(l)&&l!=='ko',g.id+' i18n 언어 코드 오류 '+l);
  for(const key of ['title','genre','description'])requireOk(typeof o[key]==='string'&&o[key].trim(),g.id+' i18n '+l+' '+key+' 누락');
  requireOk(!o.controls||Array.isArray(o.controls)&&o.controls.every(r=>Array.isArray(r)&&r.length===2),g.id+' i18n '+l+' 조작법 오류');
 }
 const miss=LANGS.filter(l=>!(g.languages||['ko']).includes(l)||l!=='ko'&&!g.i18n?.[l]);
 if(miss.length)console.log('알림 · '+g.id+' 번역 없음: '+miss.join(', '));
}
for(const folder of fs.readdirSync(root,{withFileTypes:true})){
 if(!folder.isDirectory()||folder.name==='arcade'||!valid(folder.name)||!fs.existsSync(path.join(root,folder.name,'index.html')))continue;
 requireOk(data.some(g=>g.id===folder.name),'로비 미등록 게임 '+folder.name);
 if(!existing.has(folder.name)||fs.existsSync(path.join(root,folder.name,'game.json'))&&read(path.join(root,folder.name,'game.json')).settings)settingsCheck(folder.name,path.join(root,folder.name));
}
if(id!=='--check')fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n','utf8');
console.log('로비 '+data.length+'종 확인 완료');

