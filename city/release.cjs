// SPDX-License-Identifier: GPL-2.0-only
// Run from world/city. Inputs are sibling shared bundle & graphics, plus independently built web.
const fs=require('fs'),path=require('path');
const base=p=>fs.readFileSync('../'+p,'utf8');
for(let f of ['bundle','gfx']){fs.mkdirSync(f,{recursive:true});for(let file of fs.readdirSync('../'+f))fs.copyFileSync('../'+f+'/'+file,f+'/'+file)}
for(let f of ['languages.yml','OpenGFX-8.0-source.zip','OpenGFX-LICENSE.txt','OpenGFX-README.txt'])fs.copyFileSync('../'+f,f);
fs.writeFileSync('frame.html',base('frame.html').replace('<button id="fresh"', '<button id="backup" disabled>저장 파일</button><button id="fresh"').replace('세계 도시','도시 경제 실험판').replace('<small>15.3','<small>15.3 현대 도시').replace('transport-web-153-play"','transport-web-153-play/tree/main/city"').replaceAll('153world4','153hd11'));
const loader=`
async function cityAssets(){
 const img=new Image();
 img.src=asset("signs.jpg");await img.decode();City.modern.setSigns(img);
}
Module.arguments.push('-b','32bpp-anim');
`;
fs.writeFileSync('boot.js',base('boot.js').replaceAll('153world4','153hd11').replace('async function loadWorld(){',loader+'\nasync function loadWorld(){\n await cityAssets();'));
let pack=base('pack.cjs').replace("write('test.cjs',read('test.cjs'));","for(let name of ['storage.cjs','storage_test.cjs','gallery.html','detail.js','detail_test.cjs','walk.js','walk_test.cjs','city.js','modern.js','signs.jpg','modern_test.cjs','city.py','test.cjs','release.cjs','building0.png','building1.png','building2.png','building3.png'])write(name,read(name));")
 .replace("write('openttd.html',html);","write('openttd.html',html.replace('<script>'+boot,()=>'<script>'+str('city.js')+'\\n'+str('modern.js')+'\\n'+str('detail.js')+'\\n'+str('walk.js')+'</script><script>'+boot));");
pack=pack.replace("let js=str('web/openttd.js');", `let js=str('web/openttd.js').replace('], "remote_package_size": '+base.length,marker).replace("Module.removeRunDependency('syncfs')",'Module.removeRunDependency("syncfs")');`);
pack=pack.replace('new Function(js);',"js=require('./storage.cjs')(js);new Function(js);");
fs.writeFileSync('pack.cjs',pack);
fs.writeFileSync('server.cjs',base('server.cjs').replaceAll('18755','18762').replace("const types={","const types={jpg:'image/jpeg',png:'image/png',"));
require('./pack.cjs');
