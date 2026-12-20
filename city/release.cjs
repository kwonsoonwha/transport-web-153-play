// SPDX-License-Identifier: GPL-2.0-only
// Run from world/city. Inputs are sibling shared bundle & graphics, plus independently built web.
const fs=require('fs'),path=require('path');
const base=p=>fs.readFileSync('../'+p,'utf8');
for(let f of ['bundle','gfx']){fs.mkdirSync(f,{recursive:true});for(let file of fs.readdirSync('../'+f))fs.copyFileSync('../'+f+'/'+file,f+'/'+file)}
for(let f of ['languages.yml','OpenGFX-8.0-source.zip','OpenGFX-LICENSE.txt','OpenGFX-README.txt'])fs.copyFileSync('../'+f,f);
fs.writeFileSync('frame.html',base('frame.html').replace('<button id="fresh"', '<button id="backup" disabled>저장 파일</button><button id="fresh"').replace('세계 도시','도시 경제 실험판').replace('<small>15.3','<small>15.3 현대 도시').replace('transport-web-153-play"','transport-web-153-play/tree/main/city"').replaceAll('153world4','153hd16'));
const screenMode=`
const viewButton=document.getElementById('viewMode');
function showMode(){
 const full=!!document.fullscreenElement||document.body.classList.contains('wide');
 viewButton.textContent=full?'창 모드':'전체 화면';
 viewButton.setAttribute('aria-pressed',String(full))
}
const modeCSS=document.createElement('style');modeCSS.textContent='body.wide header{position:fixed;top:0;right:0;z-index:5;padding:2px;border:0}body.wide header>*:not(#viewMode){display:none}body.wide header{display:flex}body.wide #viewMode{height:23px;font-size:12px}';document.head.append(modeCSS);
viewButton.onclick=async()=>{
 if(document.body.classList.contains('wide')){document.body.classList.remove('wide');showMode();return}
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();document.getElementById('game').focus()}
 catch{document.body.classList.add('wide');showMode()}
};
document.addEventListener('fullscreenchange',showMode);showMode();
`;
fs.writeFileSync('frame.html',fs.readFileSync('frame.html','utf8').replace('<button id="fresh"', '<button id="viewMode">전체 화면</button><button id="fresh"').replace('start(fresh);',screenMode+'start(fresh);').replace('max-width:940px','max-width:1120px'));
const loader=`
async function cityAssets(){
 const img=new Image();
 img.src=asset("signs.jpg");await img.decode();City.modern.setSigns(img);
}
Module.arguments.push('-b','32bpp-anim');
`;
fs.writeFileSync('boot.js',base('boot.js').replaceAll('153world4','153hd16').replace('async function loadWorld(){',loader+'\nasync function loadWorld(){\n await cityAssets();'));
let pack=base('pack.cjs').replace("write('test.cjs',read('test.cjs'));","for(let name of ['industry.js','industry_test.cjs','rail.js','rail_test.cjs','air.js','air_test.cjs','storage.cjs','storage_test.cjs','gallery.html','detail.js','detail_test.cjs','walk.js','walk_test.cjs','city.js','modern.js','signs.jpg','modern_test.cjs','city.py','test.cjs','release.cjs','building0.png','building1.png','building2.png','building3.png'])write(name,read(name));")
 .replace("write('openttd.html',html);","write('openttd.html',html.replace('<script>'+boot,()=>'<script>'+str('industry.js')+'\\n'+str('rail.js')+'\\n'+str('air.js')+'\\n'+str('city.js')+'\\n'+str('modern.js')+'\\n'+str('detail.js')+'\\n'+str('walk.js')+'</script><script>'+boot));");
pack=pack.replace("let js=str('web/openttd.js');", `let js=str('web/openttd.js').replace('], "remote_package_size": '+base.length,marker).replace("Module.removeRunDependency('syncfs')",'Module.removeRunDependency("syncfs")');`);
pack=pack.replace('new Function(js);',"js=require('./storage.cjs')(js);new Function(js);");
fs.writeFileSync('pack.cjs',pack);
fs.writeFileSync('server.cjs',base('server.cjs').replaceAll('18755','18762').replace("const types={","const types={jpg:'image/jpeg',png:'image/png',"));
require('./pack.cjs');
