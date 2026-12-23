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
 // 8번 정규 경기와 Godot 4 도전을 같은 카드에서 제공한다.
 const practice=id==='diamond' ? meta.practice : null;
 if(practice)requireOk(/^[a-f0-9]{7,40}$/.test(practice.build)&&fs.existsSync(path.join(dir,'practice',practice.build,'index.html')),'야구 연습판 빌드 확인 필요');
 const {title,version,genre,players,description,controls,cover}=meta;
 const i=data.findIndex(x=>x.id===id);
 const number=i<0?Math.max(0,...data.map(g=>g.number))+1:data[i].number;
 const url='../'+id+'/?v='+encodeURIComponent(version);
 const entry={number,id,title,version,genre,players,url,description,controls,cover};
 if(practice){
  const {build,...challenge}=practice;
  entry.challenge={...challenge,url:'../diamond/practice/'+build+'/?v='+encodeURIComponent(practice.version)};
 }
 if(i<0)data.push(entry);else data[i]=entry;
}
for(const key of ['id','number','url']){
 requireOk(new Set(data.map(g=>g[key])).size===data.length,key+' 중복');
}
for(const g of data){
 if(g.id==='diamond'&&g.challenge){
  const p=g.challenge;
  requireOk(p.version&&p.genre&&p.description&&Array.isArray(p.controls)&&p.controls.length&&
   /^\.\.\/diamond\/practice\/[a-f0-9]{7,40}\/\?v=/.test(p.url)&&p.url.endsWith('?v='+encodeURIComponent(p.version)), '야구 도전 버전과 조작법 확인 필요');
 }
 requireOk(valid(g.id)&&Number.isInteger(g.number)&&g.number>0,g.id+' 번호 오류');
 for(const key of ['title','genre','players','version','description','url'])requireOk(typeof g[key]==='string'&&g[key].trim(),g.id+' '+key+' 누락');
 requireOk(g.url.startsWith('../')&&Array.isArray(g.controls)&&g.controls.length&&g.controls.every(r=>Array.isArray(r)&&r.length===2&&r.every(txt=>typeof txt==='string'&&txt.trim())),g.id+' 실행 주소 또는 조작법 오류');
}
for(const folder of fs.readdirSync(root,{withFileTypes:true})){
 if(!folder.isDirectory()||folder.name==='arcade'||!valid(folder.name)||!fs.existsSync(path.join(root,folder.name,'index.html')))continue;
 requireOk(data.some(g=>g.id===folder.name),'로비 미등록 게임 '+folder.name);
 if(!existing.has(folder.name)||fs.existsSync(path.join(root,folder.name,'game.json'))&&read(path.join(root,folder.name,'game.json')).settings)settingsCheck(folder.name,path.join(root,folder.name));
}
if(id!=='--check')fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n','utf8');
console.log('로비 '+data.length+'종 확인 완료');

