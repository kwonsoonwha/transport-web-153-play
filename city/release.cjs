// SPDX-License-Identifier: GPL-2.0-only
// Run from world/city. Inputs are sibling shared bundle & graphics, plus independently built web.
const fs=require('fs'),path=require('path');
const base=p=>fs.readFileSync('../'+p,'utf8');
for(let f of ['bundle','gfx']){fs.mkdirSync(f,{recursive:true});for(let file of fs.readdirSync('../'+f))fs.copyFileSync('../'+f+'/'+file,f+'/'+file)}
for(let f of ['languages.yml','OpenGFX-8.0-source.zip','OpenGFX-LICENSE.txt','OpenGFX-README.txt'])fs.copyFileSync('../'+f,f);
fs.writeFileSync('frame.html',base('frame.html').replace('세계 도시','도시 경제 실험판').replace('<small>15.3','<small>15.3 주식시장').replace('transport-web-153-play"','transport-web-153-play/tree/main/city"').replaceAll('153world4','153market2'));
const loader=`
async function cityAssets(){
 const pics=await Promise.all([0,1,2,3].map(async i=>{
  let response=await fetch(asset('building'+i+'.png'));if(!response.ok)throw Error('건물 원화를 받지 못했습니다.');
  let bmp=await createImageBitmap(await response.blob());
  if(bmp.width*bmp.height!==268800)throw Error('원화 크기 오류');
  let canvas=document.createElement('canvas');canvas.width=bmp.width;canvas.height=bmp.height;
  let ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bmp,0,0);
  const a=ctx.getImageData(0,0,bmp.width,bmp.height).data;
  let l=bmp.width,r=0,t=bmp.height,b=0;
  for(let y=0;y<bmp.height;y++)for(let x=0;x<bmp.width;x++)if(a[(y*bmp.width+x)*4+3]>=64){
   l=Math.min(l,x);t=Math.min(t,y);b=Math.max(b,y);r=Math.max(r,x)
  }
  let w=r-l+1,h=b-t+1,scale=Math.min(252/w,382/h),dw=Math.round(w*scale),dh=Math.round(h*scale);
  canvas.width=256;canvas.height=384;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(bmp,l,t,w,h,Math.floor((256-dw)/2),384-dh,dw,dh);bmp.close();
  let rgba=ctx.getImageData(0,0,256,384).data, pixels=new Uint8Array(256*384*5);
  for(let s=0,d=0;s<rgba.length;s+=4,d+=5){if(rgba[s+3]<60)continue;pixels.set(rgba.subarray(s,s+4),d)}
  return pixels
 }));
 City.images=pics;
}
Module.arguments.push('-b','32bpp-anim');
`;
fs.writeFileSync('boot.js',base('boot.js').replaceAll('153world4','153market2').replace('async function loadWorld(){',loader+'\nasync function loadWorld(){\n await cityAssets();'));
let pack=base('pack.cjs').replace("write('test.cjs',read('test.cjs'));","for(let name of ['city.js','city.py','test.cjs','release.cjs','building0.png','building1.png','building2.png','building3.png'])write(name,read(name));")
 .replace("write('openttd.html',html);","write('openttd.html',html.replace('<script>'+boot,()=>'<script>'+str('city.js')+'</script><script>'+boot));");
pack=pack.replace("let js=str('web/openttd.js');", `let js=str('web/openttd.js').replace('], "remote_package_size": '+base.length,marker).replace("Module.removeRunDependency('syncfs')",'Module.removeRunDependency("syncfs")');`);
fs.writeFileSync('pack.cjs',pack);
fs.writeFileSync('server.cjs',base('server.cjs').replaceAll('18755','18762').replace("const types={","const types={png:'image/png',"));
require('./pack.cjs');
