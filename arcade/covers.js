// Original, self-contained scenic illustrations for the lobby.
(()=>{'use strict';
let serial=0;
window.lobbyArt=function(id){
 if(!['city','transport','fishing'].includes(id))return '';
 let seed=3159164,defs='',scene='',prefix='arc'+(++serial)+'_';
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),n=(a,b)=>Math.round(a+(b-a)*r()),pick=a=>a[n(0,a.length-1)],U=k=>'url(#'+prefix+k+')';
 const gradient=(name,colors,vector='x2="0" y2="1"')=>{
  const type=vector==='radial'?'radialGradient':'linearGradient';
  defs+='<'+type+' id="'+prefix+name+'" '+(type==='radialGradient'?'':vector)+'>'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c.slice(0,7)+'" stop-opacity="'+(c.slice(8)||1)+'"/>').join('')+'</'+type+'>';
  return U(name)
 };
 const fill=(s,a)=>' fill="'+s+'"'+(a===1?'':' opacity="'+a+'"');
 const p=(d,s,a=1)=>scene+='<path d="'+d+'"'+fill(s,a)+'/>';
 const box=(x,y,w,h,s,a=1)=>p('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',s,a);
 const line=(d,s,w=1,a=1)=>scene+='<path d="'+d+'" stroke="'+s+'" stroke-width="'+w+'" opacity="'+a+'" fill="none"/>';
 const oval=(x,y,rx,ry,s,a=1)=>scene+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"'+fill(s,a)+'/>';
 const group=(tr,a=1)=>scene+='<g transform="'+tr+'" opacity="'+a+'">',end=()=>scene+='</g>';
 function hill(y,h,s,off=0){
  let d='M0 450',v=0;
  for(let x=0;x<=800;x+=4){v=.83*v+n(-3,3);d+='L'+x+' '+Math.round(y+v+h*(.52*Math.sin(x*.012+off)+.2*Math.sin(.029*x-off)+.09*Math.cos(.073*x)))}
  p(d+'V450Z',s)
 }
 function clouds(s,y){
  for(let i=0;i<24;i++){
   let x=n(-100,800),v=n(2,y);
   for(let j=0;j<8;j++)oval(x+n(-90,90),v+n(-8,6),n(22,69),n(2,9),s,.13)
  }
 }
 let glow=gradient('glow',['#fffbd0:1','#ffdb81:.54','#ffd073:0'],'radial');
 if(id==='fishing'){
  box(0,0,800,450,gradient('dawn',['#514575','#ea806d','#ffbf74','#fce6a4'],'x2="0" y2=".56"'));
  clouds('#ffdeb1',141);oval(505,155,250,187,glow);
  oval(505,155,47,47,'#fffbd8');oval(505,155,39,39,'#fffef0');
  hill(176,39,'#de9170',2.1);hill(202,46,'#a95f62',1.2);
  p('M0 123Q50 120 129 169T340 221L440 239L670 187L800 165V290H0Z','#67445c');
  const bank='M0 142Q64 170 118 204T342 240L444 248L621 232L738 189L800 166V264H0Z';
  p(bank,'#3f3449');
  for(let x=0;x<800;x+=3){
   let y=x<120?144+x*.5:x<350?202+(x-120)*.17:x<610?244:235-(x-610)*.34;
   let h=n(3,17);
   p('M'+x+' '+Math.round(y-h)+'l-7 '+(h+10)+'h14Z','#3f3449')
  }
  box(0,248,800,202,gradient('lake',['#ffbf85','#de7969','#9a5972','#393750'],'x2="0" y2="1"'));
  group('translate(0 475) scale(1 -.9)',.6);p(bank,'#3d304e');end();
  oval(502,259,120,252,glow,.55);
  for(let i=0;i<380;i++){
   let x=n(-30,800),y=n(249,450),w=n(4,56);
   box(x,y,w,n(1,2),pick(['#fed690','#542d4c','#ffcec0','#ffe7ae']),n(6,31)/100)
  }
  for(let i=0;i<185;i++){
   let y=n(248,450),x=509+n(-22,22)+n(-1,1)*Math.round((y-248)*r()*.47);
   box(x-n(2,29),y,n(4,38),n(1,3),'#fff7be',r()*.85)
  }
  // Angler facing the last light on the reservoir.
  const dark='#17182b';
  p('M0 347L95 361L150 382L345 388L398 450H0Z',dark);
  p('M62 385L322 369L394 393L114 409Z','#332136');
  line('M92 400L351 381M125 407L375 387M142 384L310 374','#ed9c72',2,.62);
  box(116,400,278,9,dark);box(365,408,12,42,dark);
  line('M180 323L226 388M249 326L194 386M177 317L250 319L247 336L190 338L175 279',dark,7);
  p('M190 316Q207 293 251 303L299 328L305 379L325 383Q327 391 285 388L268 342L229 332Q180 341 190 316',dark);
  p('M218 230Q206 217 212 196Q228 177 249 196L253 216L247 228L235 228L236 239Z',dark);
  p('M198 199L212 191Q214 176 234 179Q249 179 250 193L269 202L240 200Z',dark);
  p('M201 239L221 222L248 240L272 272L314 255L321 265L271 294L246 278L254 308L189 316Q186 272 201 239',gradient('coat',['#201d32','#41293a','#171729'],'x2="1" y2="0"'));
  line('M233 231L247 239L272 273L311 257M245 303L296 329L302 369M211 191L228 189L248 193','#ffbd80',2.5);
  line('M275 280Q513 123 664 179',dark,3);
  line('M338 243Q537 128 664 179L632 315','#ffedbe',1,.88);
  oval(315,264,8,7,dark);oval(327,268,7,8,'#362137');
  line('M632 306v16',dark,3);box(630,302,4,8,'#ff361a');box(630,310,4,4,'#fff7ae');
  for(let j=0;j<4;j++)oval(632,321,13+j*12,2+j*2,'none'),scene=scene.replace(/\/>$/,' stroke="#ffe395" stroke-opacity=".6"/>');
  for(let i=0;i<175;i++){
   let x=pick([n(0,161),n(713,800)]),d=n(-56,42),h=n(20,164);
   p('M'+x+' 451q'+Math.round(d*.3)+' -92 '+d+' -'+h+'l'+(6-d)+' '+h+'Z',dark,.82)
  }
  for(let x of [344,386,426,592]){let y=n(71,130);line('M'+x+' '+y+'q7 -2 11 5q5 -6 13 -6','#543442',2)}
 }else if(id==='city'){
  box(0,0,800,450,gradient('blue',['#224388','#65b1dc','#ffe1b2'],'x2="0" y2=".62"'));
  clouds('#fff9d7',136);oval(624,110,210,147,glow);
  hill(117,42,'#6087a3',1.3);
  for(let x=0;x<800;x+=9){
   let y=n(111,178);box(x,y,n(9,32),175,pick(['#829baa','#9fb5bb','#497795']));box(x,y,3,104,'#ffd69f',.55)
  }
  box(0,188,800,120,'#4198b7');
  for(let i=0;i<105;i++)box(n(0,800),n(190,274),n(6,50),1,'#b5f1fb',.6);
  p('M0 297L489 158L800 231V450H0Z','#aec6ad');
  p('M0 184L800 454H620L0 245Z','#223d54');
  p('M-45 427L739 185L800 204L31 460H-35Z','#263e54');
  for(let [d,c] of [['M0 193L800 462','#fff1c5'],['M0 239L627 448','#d4e6e5'],['M0 397L736 179','#f5f4e0'],['M59 450L806 209','#fffaf1']])line(d,c,4);
  for(let i=0;i<21;i++){box(i*34,214+11*i,18,2,'#ffce61');box(46+i*34,421-i*11,17,2,'#fff9cb')}
  const glass=gradient('glass',['#ffdeab','#6bc6e0','#316c9d','#112a51']),shadow=gradient('shadow',['#406795','#193056','#081e3c']);
  function tower(x,y,w,h){
   group('translate('+x+' '+y+')');
   group('skewY(22)');box(-w,-h,w,h,shadow);
   for(let i=-h+7;i<0;i+=10)box(-w+3,i,w-6,5,pick(['#345989','#112851','#5880a5']));
   for(let j=-w;j<=0;j+=11)box(j,-h,1,h,'#9bc5da',.53);end();
   group('skewY(-22)');box(0,-h,w,h,glass);
   for(let i=-h+5;i<0;i+=10){
    box(0,i,w,2,'#273b5e',.68);
    if(r()<.72)box(n(1,w-11),i+2,9,6,'#ffe297',.86)
   }
   for(let j=0;j<w;j+=9)box(j,-h,1,h,'#ddf5ff',.69);
   box(0,-h,3,h,'#f6e6bc');box(w-3,-h,3,h,'#fff7ce');end();
   const v=Math.round(w*.405);p('M0 '+(-h)+'l-'+w+' -'+v+'l'+w+' -'+v+'l'+w+' '+v+'Z','#d4e5dc');
   box(-w*.2,-h-v-12,w*.45,14,'#38648a');line('M0 '+(-h-v)+'v-31','#193958',2);end()
  }
  tower(51,253,53,123);tower(172,278,50,185);tower(292,296,64,213);tower(478,253,46,116);tower(392,266,36,114);
  tower(757,365,60,211);tower(665,385,62,201);tower(571,411,51,119);tower(86,520,70,157);tower(247,520,65,115);
  for(let i=0;i<48;i++){
   let x=i<24?n(0,319):n(515,800),y=i<24?257+x*.28:579-x*.32;
   line('M'+x+' '+y+'v-17','#554541',4);
   oval(x,y-19,12,14,'#104747');oval(x+4,y-23,10,11,'#53a45c');oval(x+7,y-26,6,8,'#afcf56')
  }
  group('translate(371 338) skewY(-17)');
  box(0,0,101,38,'#a11e29');box(1,3,100,12,'#ffe7a4');box(0,8,103,16,'#112848');
  for(let j=5;j<92;j+=15)box(j,9,12,13,'#497895');
  p('M0 0L-26 -16H80L101 0Z','#ffeac6');p('M-26 -16L0 0V38L-26 21Z','#e35d3e');
  p('M-24 -10L-3 4V21L-24 7Z','#1c3550');box(0,29,101,4,'#ffc850');
  for(let x of [19,80]){oval(x,37,8,9,'#112439');oval(x,37,4,4,'#91b3b7')}
  end();
  oval(353,105,88,83,glow,.75)
 }else{
  box(0,0,800,450,gradient('sunrise',['#327c9a','#95d3cf','#ffe2ac'],'x2="0" y2=".7"'));
  clouds('#fff9d9',178);oval(653,58,198,142,glow);
  hill(143,77,'#6593a1',4);hill(164,91,'#447879',2.3);hill(208,64,'#315e5a',.5);
  p('M0 150L80 111L108 130L211 265L700 250L800 160V450H0Z','#2a594a');
  box(0,363,800,87,gradient('river',['#86b8ac','#236073']));
  for(let j=0;j<100;j++)box(n(0,780),n(366,451),n(3,44),1,'#fff5ce',.5);
  for(let i=0;i<95;i++){
   let x=pick([n(-10,273),n(599,826)]),y=416-Math.round(Math.abs(400-x)*.4),sz=n(35,132);
   for(let j=0;j<4;j++)p('M'+x+' '+Math.round(y-sz+j*sz/4)+'l-'+(9+j*3)+' 47h'+(18+6*j)+'Z',pick(['#27524a','#214946','#3e754e','#639246']))
  }
  group('translate(0 219) skewY(9)');
  for(let i=0;i<8;i++){
   let x=i*115;
   p('M'+x+' 3h115l-51 67h-13Z','#284452');
   p('M'+(x+19)+' 11h77l-38 47Z','#507879');
   line('M'+x+' 3l57 67l58 -67M'+(x+58)+' 3v67','#a6b0a0',5);
   for(let j=0;j<7;j++)oval(x+5+17*j,5,2,2,'#dbc69d')
  }
  for(let x of [133,523]){p('M'+x+' 63h44l18 175h-80Z','#435766');box(x,65,22,164,'#898673');box(x-12,62,66,14,'#183348')}
  box(0,64,800,10,'#112733');box(0,0,800,11,'#1a2936');box(0,0,800,3,'#ffd588');
  for(let j=-1;j<4;j++){
   let x=150*j;
   box(x,-65,146,54,'#6f2226');box(x,-55,146,31,'#ffe2a8');box(x,-67,146,8,'#39414a');
   for(let k=0;k<8;k++)box(x+6+k*17,-50,12,21,pick(['#23334a','#4c6870','#183749']));
   for(let u of [18,127])oval(x+u,-7,11,11,'#142537')
  }
  const dark='#1b2431';
  for(let i=0;i<24;i++){
   let x=650-i*16,y=-144-Math.round(75*(1-Math.exp(-i/7)));
   for(let j=0;j<5;j++)oval(x+n(-20,25),y+n(-18,8),n(12,40),n(8,28),pick(['#fff6e4','#fff6d9','#dfddd2','#ababac']),.61)
  }
  box(468,-101,92,84,'#ac2823');box(457,-111,111,13,dark);box(458,-112,110,3,'#fff2ab');
  for(let x of [477,516])box(x,-96,33,39,dark),box(x+3,-93,26,33,'#43637a');
  box(557,-96,168,78,gradient('red',['#f56234','#a61523','#621926']));
  for(let x=562;x<720;x+=30)box(x,-96,7,74,'#3a202c'),box(x,-96,2,67,'#ffb069');
  box(639,-139,31,46,dark);box(631,-148,47,12,'#59222a');box(628,-151,52,5,'#fbb565');
  box(584,-110,24,19,'#cd4a28');oval(596,-108,12,9,'#fa8940');
  oval(725,-57,30,40,'#421c22');oval(727,-57,24,34,'#db4930');oval(728,-57,19,27,dark);
  oval(731,-62,10,11,'#fffaac');oval(732,-61,51,45,glow);
  box(458,-31,278,17,'#111d2e');box(462,-33,281,4,'#f5af52');
  for(let x of [492,541,598,656,712]){
   oval(x,-24,24,24,dark);oval(x,-24,20,20,'#bd3925');oval(x,-24,16,16,dark);
   for(let i=0;i<10;i++){let a=i*.628;line('M'+x+' -24l'+Math.round(Math.cos(a)*16)+' '+Math.round(Math.sin(a)*16),'#dc522b',2)}
   oval(x,-24,5,5,'#ffd48b')
  }
  line('M492 -27L715 -15','#c6b79b',5);
  p('M735 -32H755L783 -2H732Z','#c33b21');end();
  for(let i=0;i<63;i++){
   let x=pick([n(-10,185),n(707,810)]),y=620-Math.abs(400-x)*.74;
   oval(x,y,31,42,'#0e302e');oval(x+9,y-31,19,22,pick(['#387744','#13473c','#45894f']))
  }
 }
 const shade=gradient('edge',['#020e21:0','#020e21:0','#020e21:.39'],'radial');
 box(0,0,800,450,shade);
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>'+defs+'</defs>'+scene+'</svg>'
}
})();
