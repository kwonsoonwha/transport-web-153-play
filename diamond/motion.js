'use strict';
// The same articulated players are used from both sides of the diamond.
// Units are metres within each local skeleton, projected onto the park camera.
function DiamondMotion(T){
 if(!T)return null;
 const paint=document.createElement('canvas');
 const gl=new T.WebGLRenderer({canvas:paint,alpha:true,antialias:true,powerPreference:'high-performance',premultipliedAlpha:true});
 const world=new T.Scene(),cam=new T.OrthographicCamera(0,480,270,0,.1,2400);
 cam.position.z=1300;gl.setClearColor(0,0);
 const V=(...a)=>new T.Vector3(...a),Y=V(0,1,0),PI=Math.PI,TAU=2*PI,clamp=Physics.clamp;
 const sat=t=>clamp(t,0,1),E=t=>(t=sat(t),t*t*(3-2*t)),ramp=(v,a,b)=>E((v-a)/(b-a)),pulse=(v,a,b,c,d)=>ramp(v,a,b)*(1-ramp(v,c,d));
 const {sin,cos,abs,min,max}=Math;
 const rgb=['#154fc7','#cf103c','#e58112','#058c78','#7735c2','#c62366'];
 const edge=['#68f5ff','#ffc044','#fff39d','#5dffcf','#ffcb54','#ffe69b'];
 const deep=['#0a1b50','#530d2c','#472236','#052934','#250e50','#40103c'];
 const skin=['#ffb37b','#ee995f','#ffc28c','#f4a76c','#a35735','#c47746','#ffbc83'];
 const hairs=['#24172a','#3b1e21','#2d1830','#61311e','#161526','#261d1d'];
 const ink='#11142a',white='#f2f6ff',ice='#c1cbe3',leather='#99411d',gold='#ffb45a';
 const group=(parent,x=0,y=0,z=0)=>{const b=new T.Group();if(parent)parent.add(b);b.position.set(x,y,z);return b};
 const sphere=new T.SphereGeometry(1,16,12),small=new T.SphereGeometry(1,10,7),box=new T.BoxGeometry(),matrix=new T.Matrix4();
 const colors={},catalog=new Map(),meshCache=new Map();
 const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=3072;
 const ctx=atlas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,2048,3072);
 const tex=new T.CanvasTexture(atlas);tex.anisotropy=4;
 const mat=new T.ShaderMaterial({
  uniforms:{map:{value:tex}},
  vertexShader:`attribute vec4 dye;varying vec4 colour;varying vec3 N;varying vec2 coord;
  void main(){colour=dye;N=normalize(normalMatrix*normal);coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D map;varying vec4 colour;varying vec3 N;varying vec2 coord;
  void main(){
   vec3 n=normalize(N);vec3 a=colour.rgb*texture2D(map,coord).rgb;
   vec3 light=normalize(vec3(-.48,.83,.64));float d=dot(n,light);
   vec3 shade=mix(vec3(.49,.5,.65),vec3(.82,.85,.98),smoothstep(-.54,.08,d));
   shade+=vec3(.215,.18,.115)*smoothstep(.1,.87,d);
   float edge=pow(1.-max(n.z,0.),3.0);
   vec3 rim=vec3(.33,.53,.79)*smoothstep(.18,.86,dot(n,vec3(.72,.46,-.28)))*(.25+edge*1.2);
   float gloss=colour.a;
   float spot=pow(max(0.,dot(normalize(vec3(-.48,.68,.84)),n)),mix(12.,38.,gloss));
   vec3 col=a*shade+rim*(1.-.66*a.b)+vec3(1.,.94,.77)*spot*(.025+.53*gloss);
   col+=vec3(.48,.57,.82)*gloss*pow(max(0.,dot(normalize(vec3(.65,.45,.31)),n)),36.);
   col=mix(col,vec3(.045,.04,.12),smoothstep(.72,1.,edge)*.61);
   gl_FragColor=vec4(col,1.);
  }`
 });
 function label(id,club,no,hat=false,flip=false){
  if(flip)return [...label(id,club,no,hat,false),true];
  if(catalog.has(id))return catalog.get(id);
  const i=catalog.size,x=i%8*256,y=Math.floor(i/8)*128;
  const base=rgb[club],accent=edge[club],navy=deep[club],title=Game.brands[club][1];
  ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,256,128);ctx.clip();
  const g=ctx.createLinearGradient(0,0,0,128);
  g.addColorStop(0,base);g.addColorStop(.66,base);g.addColorStop(1,navy);
  ctx.fillStyle=g;ctx.fillRect(0,0,256,128);
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  function letters(t,x,y,size,fill,stroke,maxw){
   ctx.font='italic 1000 '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
   ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=size*.135;ctx.strokeText(t,x,y,maxw);ctx.fillText(t,x,y,maxw)
  }
  if(hat){
   for(let j=0;j<=256;j+=32){rect(j,1,1,126,'#0004');rect(j+1,1,1,126,'#fff3')}
   for(let j=16;j<256;j+=32){ctx.fillStyle=navy;ctx.beginPath();ctx.arc(j,41,2.1,0,TAU);ctx.fill()}
   rect(0,119,256,6,accent);letters(title[0],128,86,49,accent,navy,30);
   letters(no,8,98,18,white,navy,15)
  }else{
   if(club%2===0)for(let j=0;j<256;j+=8)rect(j,0,1,128,'#ccf4ff35');
   for(let j of [64,192]){rect(j-5,0,10,128,navy);rect(j-2,0,2,128,accent)}
   rect(127,0,2,128,navy);
   for(let y=18;y<120;y+=17)rect(127,y,2,2,white);
   letters(title,128,47,23,white,navy,79);letters(no,148,79,24,accent,navy,26);
   for(let x of [0,256]){letters(title,x,27,12,accent,navy,62);letters(no,x,68,67,white,navy,59)}
  }
  ctx.restore();tex.needsUpdate=true;
  const tile=[x,y];catalog.set(id,tile);return tile
 }
 // Static details on each joint share one draw call. Shape profiles and
 // normals are baked once; all movement below uses actual 3D transforms.
 function part(p,geo,color,x,y,z,w,h,d,shine=0,rot=[0,0,0],tile){
  const u=colors[color]??=new T.Color(color).convertLinearToSRGB();
  const tris=p.userData.tris??={pos:[],norm:[],uv:[],dye:[],ind:[]};
  const off=tris.pos.length/3,n=geo.attributes.position,normal=geo.attributes.normal,uv=geo.attributes.uv;
  const q=new T.Quaternion().setFromEuler(new T.Euler(...rot));
  matrix.compose(V(x,y,z),q,V(w,h,d));const nm=new T.Matrix3().getNormalMatrix(matrix);
  const tmp=V();
  for(let j=0;j<n.count;j++){
   tmp.fromBufferAttribute(n,j).applyMatrix4(matrix);tris.pos.push(tmp.x,tmp.y,tmp.z);
   tmp.fromBufferAttribute(normal,j).applyNormalMatrix(nm);tris.norm.push(tmp.x,tmp.y,tmp.z);
   tris.dye.push(u.r,u.g,u.b,shine);
   if(tile)tris.uv.push((tile[0]+1+(tile[2]?1-uv.getX(j):uv.getX(j))*254)/2048,1-(tile[1]+1+(1-uv.getY(j))*126)/3072);
   else tris.uv.push(.98,.005)
  }
  const idx=geo.index;
  for(let j=0;j<(idx?idx.count:n.count);j++)tris.ind.push(off+(idx?idx.getX(j):j))
 }
 function shape(p,c,x,y,z,a,b,d,r=0,shine=0,tilt=0,yaw=0){part(p,Math.max(a,b,d)<.071?small:sphere,c,x,y,z,a,b,d,shine,[tilt,yaw,r])}
 function block(p,c,x,y,z,w,h,d,r=0){part(p,box,c,x,y,z,w,h,d,.02,[0,0,r])}
 function profile(p,c,rows,shine=0,tile=null,count=18){
  const key=JSON.stringify([rows,count]);let geo=meshCache.get(key);
  if(!geo){
   const pos=[],uv=[],idx=[];
   rows.forEach(([y,w,d=w,z=0],i)=>{
    for(let j=0;j<=count;j++){
     const u=j/count,t=(u-.5)*TAU,k=i*(count+1)+j;
     pos.push(w*sin(t),y,z+d*cos(t));uv.push(u,(y-rows[0][0])/(rows.at(-1)[0]-rows[0][0]));
     if(j&&i)idx.push(k-count-2,k-count-1,k,k-count-2,k,k-1)
    }
   });
   geo=new T.BufferGeometry();geo.setIndex(idx);
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();meshCache.set(key,geo)
  }
  part(p,geo,c,0,0,0,1,1,1,shine,[0,0,0],tile)
 }
 function bake(root){
  const parts=[];root.traverse(p=>{if(p.userData.tris)parts.push(p)});
  for(const p of parts){
   const d=p.userData.tris,g=new T.BufferGeometry();delete p.userData.tris;
   for(const [att,name,n]of [['position','pos',3],['normal','norm',3],['uv','uv',2],['dye','dye',4]])g.setAttribute(att,new T.Float32BufferAttribute(d[name],n));
   g.setIndex(d.ind);p.add(new T.Mesh(g,mat))
  }
 }
 function athlete(p,role,low){
  const root=group(world),pelvis=group(root),body=group(root),head=group(root),eyes=group(head);
  const club=p.club,id=p.face,b=p.build,skinTone=skin[[0,1,2,3,3,4,0,1,2,5,3,6][(id+club*5)%12]],hair=hairs[(p.no+id)%6];
  const navy=deep[club],jersey=rgb[club],accent=edge[club],gear=role==='bat'||role==='run',mask=role==='catch';
  const chin=.124+.007*(id%5)+.10*(b-.89),jaw=.19+(b-1)*.1;
  const dense=low?12:28;
  profile(head,skinTone,[[-.228,0,0,.062],[-.213,chin*.67,.106,.057],[-.18,chin,.148,.046],[-.116,jaw,.183,.025],[-.048,.218,.209,.012],[.065,.221,.224],[.176,.172,.163],[.21,0]],.015,null,dense);
  shape(head,hair,0,.002,-.103,.239,.228,.172);
  for(let j of [-1,1]){
   shape(head,skinTone,j*.208,-.054,0,.05,.071,.036,.07*j);
   shape(head,'#b55539',j*.23,-.054,.026,.022,.034,.015);
   shape(head,hair,j*.201,.001,.07,.032,.096,.044,j*.07,0,-.3);
   if(gear||mask){
    shape(head,navy,j*.245,-.014,.007,.041,.158,.117,j*.08,.49,-.32);
    shape(head,accent,j*.282,-.024,.013,.01,.048,.037);
    shape(head,ink,j*.29,-.024,.013,.009,.031,.026)
   }
   if(!low){
    const angle=.24+.036*(id%7);
    shape(eyes,ink,j*.093,-.018,.198,.073,.046,.016,angle*.55*j,.03,0,.44*j);
    shape(eyes,'#fff5dd',j*.093,-.023,.203,.067,.034,.014,angle*.46*j,.01,0,.44*j);
    shape(eyes,'#542b23',j*.087,-.019,.221,.03,.035,.013,0,.03,0,.46*j);
    shape(eyes,ink,j*.085,-.018,.23,.019,.032,.011,0,.08,0,.44*j);
    shape(eyes,white,j*.086-.008,-.005,.24,.008,.009,.006);
    shape(eyes,hair,j*.094,.024,.218,.09,.018+(id%3)*.003,.016,angle*j,0,0,.43*j);
    if(id%4!==1)shape(head,ink,j*.12,-.087,.178,.047,.012,.008,j*.11,0,0,j*.58);
    if(id%5===3||p.mass>=100)shape(head,hair,j*.075,-.189,.144,.087,.046,.065,j*.29);
    for(let k=0;k<5;k++){
     const a=(k+.25)*.31*j;
     shape(head,hair,sin(a)*.186,-.083-.02*cos(id+k),-.08-cos(a)*.137,.057,.086+(id%4)*.01,.059,.23*j,0,-.35)
    }
   }
  }
  shape(head,skinTone,0,-.077,.213,.033,.039,.037);
  shape(head,'#713228',0,-.145,.21,.055+.005*(id%3),.009,.009,.08*(id%4-2));
  if(id%5===3||p.mass>=100)shape(head,hair,0,-.215,.126,.082,.034,.059);
  const lid=group(head,0,.054,-.015);
  profile(lid,'#ffffff',[[0,.249,.26],[.019,.265,.274],[.085,.264,.276],[.159,.25,.259],[.226,.211,.21],[.273,.149,.15],[.30,.078,.082],[.306,0]],gear?.81:.17,label('cap'+id,club,p.no,true,role==='bat'&&p.hand<0||role==='pitch'&&p.throwHand<0),dense);
  shape(lid,accent,0,.306,0,.024,.014,.024);
  shape(lid,navy,0,.019,.217,.247,.027,.196,0,.25,.12);
  shape(lid,jersey,0,.032,.218,.246,.024,.197,0,.45,.12);
  shape(lid,accent,0,.018,.223,.244,.012,.196,0,.1,.12);
  if(mask)for(let j of [-1,1]){
   shape(head,navy,j*.193,-.102,.207,.031,.169,.035,-j*.11,.28,.36);
   for(let k=0;k<3;k++)block(head,ink,0,-.063-k*.05,.278-k*.012,.41,.017,.02)
  }
  profile(body,'#ffffff',[[-.023,.188,.14],[.014,.213,.157],[.047,.219,.157],[.08,.207,.146],[.114,.216,.15],[.17,.215,.151],[.32,.271,.179],[.393,.268,.156],[.429,.24,.136],[.486,.134,.105],[.49,.075,.082]],.035,label('shirt'+id,club,p.no,false,role==='bat'&&p.hand<0||role==='pitch'&&p.throwHand<0),dense);
  profile(body,navy,[[.443,.206,.132],[.476,.142,.115],[.49,.129,.109]]);
  profile(body,accent,[[.46,.183,.13],[.47,.16,.125]]);
  shape(body,skinTone,0,.505,.01,.094,.121,.084);
  shape(pelvis,white,0,-.058,0,.222,.141,.167);
  profile(pelvis,navy,[[-.046,.229,.173],[.014,.224,.171]]);
  block(pelvis,ice,0,-.014,.173,.076,.042,.016);
  for(let j of [-1,1]){
   block(pelvis,white,.154*j,-.018,.121,.03,.077,.021);
   if(mask){shape(body,navy,.154*j,.258,0,.05,.305,.204,.25*j);shape(body,navy,j*.26,.398,0,.099,.091,.165,.15*j,.28)}
  }
  if(mask){block(body,navy,0,.237,-.17,.41,.081,.04);block(body,accent,0,.241,-.195,.086,.035,.017)}
  const legs=[],arms=[];
  for(let j of [-1,1]){
   let a=group(root),k=group(root),f=group(root);
   profile(a,white,[[-.12,.065],[0,.119],[.26,.131],[.53,.117],[.74,.097],[.83,.107],[.9,.099],[1,.094],[1.1,.061]],.02,null,low?10:16);
   block(a,jersey,j*.114,.37,0,.015,.55,.026);
   profile(k,navy,[[-.1,.079],[0,.092],[.4,.089],[.91,.059],[1.07,.057]]);
   profile(k,white,[[-.14,.073],[.03,.104],[.146,.094],[.188,.099],[.22,.089]]);
   profile(k,accent,[[.31,.093],[.36,.093]]);
   profile(k,jersey,[[.37,.093],[.48,.089]]);
   if(mask)shape(k,jersey,0,.375,.069,.105,.52,.074,0,.38);
   shape(f,ink,0,-.02,.058,.095,.091,.18,0,.14,.1);
   shape(f,navy,0,.013,-.005,.087,.094,.109);
   shape(f,accent,0,-.07,.063,.097,.035,.178);
   shape(f,ink,0,-.09,.063,.098,.027,.175);
   if(!low){
    for(const n of [-1,1])shape(f,white,.086*n,-.008,.059,.012,.016,.079,0,.2,.39);
    for(let t=0;t<3;t++)block(f,ice,0,.073-.01*t,.052+t*.028,.098,.012,.015);
    for(let t=0;t<4;t++)block(f,ink,j*(t%2?.047:-.047),-.107,t<2?-.022:.158,.032,.027,.035)
   }
   legs.push({a,k,f,j});
   const u=group(root),l=group(root),h=group(root);
   shape(u,jersey,0,.17,0,.11,.48,.11);
   profile(u,jersey,[[0,.102],[.32,.117],[.6,.101],[.7,.109],[.8,.099]]);
   profile(u,navy,[[.67,.11],[.82,.103],[.85,.091],[1.1,.077]]);
   profile(u,accent,[[.72,.111],[.758,.109]]);
   shape(l,navy,0,.022,0,.081,.212,.081);
   profile(l,gear||id%3===1?navy:skinTone,[[0,.079],[.21,.094],[.55,.077],[.87,.055],[1,.059]]);
   profile(l,jersey,[[.68,.081],[.91,.071]]);profile(l,accent,[[.76,.08],[.819,.077]]);
   const glove=!gear&&j===1;
   if(glove){
    shape(h,'#55261a',0,0,0,.16,.16,.093);
    for(let n=-2;n<=2;n++){
     shape(h,leather,n*.061,.08,.008,.044,.121,.074,-n*.158);
     if(!low){
      shape(h,gold,n*.063,.093,.065,.008,.084,.017,-n*.158);
      shape(h,gold,n*.063,.093,-.061,.008,.084,.015,-n*.158);
      for(let i=0;i<3;i++)shape(h,'#40211a',n*(.063+i*.004),.079+.031*i,.082,.023,.008,.012,.3)
     }
    }
    shape(h,'#41221c',0,-.003,.078,.112,.098,.027);
    shape(h,leather,-.134,-.015,.045,.064,.111,.064,.55);
    block(h,leather,0,-.02,-.085,.219,.08,.021);
    block(h,gold,0,-.02,-.099,.072,.04,.014)
   }else{
    const tint=gear?white:skinTone;
    shape(h,tint,0,0,0,.079,.073,.08);
    for(let k=0;k<4;k++)shape(h,tint,-.036+k*.025,0,.042,.022,.061,.056);
    shape(h,tint,.046*j,-.031,.049,.029,.055,.034,.8*j);
    if(gear){block(h,navy,0,.006,.087,.085,.067,.023);block(h,accent,0,.006,.1,.045,.02,.008,-.43)}
   }
   arms.push({u,l,h,j})
  }
  const bat=group(root),orb=group(root);
  if(role==='bat'){
   profile(bat,id%3===2?'#935234':'#efae64',[[-.182,.035],[-.17,.043],[-.158,.026],[.124,.026],[.22,.031],[.478,.046],[.56,.052],[.832,.052],[.848,.043],[.853,0]],.35);
   profile(bat,ink,[[-.156,.029],[.158,.03]]);
   for(let k=0;k<11;k++)profile(bat,navy,[[-.148+k*.027,.031],[-.14+k*.027,.031]]);
   for(const [y,r,col] of [[.154,.033,accent],[.497,.05,navy],[.536,.052,navy],[.559,.054,accent],[.78,.053,navy]])profile(bat,col,[[y,r],[y+.014,r]]);
  }
  shape(orb,white,0,0,0,.059,.059,.059,0,.16);
  if(!low)for(let j of [-1,1])for(let n=-4;n<=4;n++)shape(orb,'#cf1e32',j*(.024+.0009*n*n),n*.01,.053-n*n*.0012,.007,.003,.004,.55*j);
  bake(root);
  return {root,pelvis,body,head,eyes,legs,arms,bat,orb,p,role,low}
 }
 const models=new Map();
 function seg(m,a,b){
  const v=b.clone().sub(a);m.position.copy(a);m.scale.y=v.length();m.quaternion.setFromUnitVectors(Y,v.normalize())
 }
 function joint(a,b,pole,len){
  const v=b.clone().sub(a),l=v.length();v.normalize();pole.addScaledVector(v,-pole.dot(v)).normalize();
  return a.clone().lerp(b,.5).addScaledVector(pole,Math.sqrt(max(.002,len*len-l*l*.25)))
 }
 function place(p,role,x,y,size,dir,depth,low=false){
  const key=p.face+'-'+role+'-'+Number(low);
  if(!models.has(key)){
   if(models.size>=32)for(const [k,m]of models)if(!m.root.visible){
    world.remove(m.root);m.root.traverse(o=>o.geometry?.dispose());models.delete(k);break
   }
   models.set(key,athlete(p,role,low))
  }
  const m=models.get(key),r=m.root;
  r.visible=true;r.position.set(x,270-y,depth);r.scale.set(size*dir,size,size);r.rotation.x=role==='bat'?.126:role==='pitch'?.13:role==='catch'?.19:.31;
  m.orb.visible=false;
  return m
 }
 function at(m,v){
  const r=m.root,p=v.clone().multiply(r.scale).applyQuaternion(r.quaternion).add(r.position);return [p.x,270-p.y]
 }
 function link(v,o){return v.applyQuaternion(o.quaternion).add(o.position)}
 function trunk(m,pelvis,hip,yaw,lean,side,look,nod,clock){
  const p=m.p,id=p.face;
  m.pelvis.position.copy(pelvis);m.pelvis.rotation.set(lean*.22,hip,side*.4,'YXZ');
  m.pelvis.scale.set(p.build,1,.95+p.build*.07);
  m.body.position.copy(pelvis);m.body.rotation.set(lean,yaw,side,'YXZ');
  m.body.scale.set(p.build,1+.006*sin(clock*3+id),.91+p.build*.11);
  m.head.position.copy(link(V(0,.708,.045),m.body));
  m.head.rotation.set(nod,look,side*.36,'YXZ');
  m.head.scale.set(.963+(id%4)*.024+(p.build-1)*.33,1.016-(id%4)*.012,1);
  const blink=(clock+id*.613)%(2.61+(id%5)*.31);
  m.eyes.scale.y=1-.90*pulse(blink,0,.044,.078,.13)
 }
 function leg(m,i,ankle,angle,roll=0,kneeYaw=angle){
  const {a,k,f,j}=m.legs[i],hip=link(V(.113*j*m.p.build,-.05,0),m.pelvis);
  const knee=joint(hip,ankle,V(sin(kneeYaw),.13,cos(kneeYaw)),.41);
  seg(a,hip,knee);seg(k,knee,ankle);
  f.position.copy(ankle);f.rotation.set(roll,angle,0,'YXZ')
 }
 function arm(m,i,target,pole,rx=0,ry=0,rz=0){
  const {u,l,h,j}=m.arms[i],p=m.p;
  const sh=link(V(.225*j*p.build,.371,.002),m.body);
  if(m.role==='pitch'||m.role==='catch'||m.role==='field'){
   const delta=target.clone().sub(sh);
   const reach=m.low?.665:.668;
   if(delta.lengthSq()>reach*reach)target.copy(sh).add(delta.setLength(reach))
  }
  const elbow=joint(sh,target,pole,.336);
  seg(u,sh,elbow);seg(l,elbow,target);h.position.copy(target);h.rotation.set(rx,ry,rz,'YXZ');
  u.scale.x=u.scale.z=l.scale.x=l.scale.z=.97+(p.build-1)*.64
 }
 function point(m,v,x,y){
  const r=m.root;v.x=(x-r.position.x)/r.scale.x;
  v.y=((270-y-r.position.y)/r.scale.y+v.z*sin(r.rotation.x))/cos(r.rotation.x);
  return v
 }
 // Smooth measured poses using time-based interpolation. No pose index is tied to the display refresh.
 function path(t,knots){
  let n=0;while(n<knots.length-2&&knots[n+1][0]<t)n++;
  const a=knots[n],b=knots[n+1],v=sat((t-a[0])/(b[0]-a[0]));
  const l=knots[n-1]||a,r=knots[n+2]||b;
  return V(...[1,2,3].map(i=>{
   const d=(b[0]-a[0]),s=(b[i]-l[i])*d/(b[0]-l[0]),e=(r[i]-a[i])*d/(r[0]-a[0]);
   return a[i]+(b[i]-a[i])*v*v*(3-2*v)+v*(1-v)*(s*(1-v)-e*v)
  }))
 }
 function hit(g,zone,c){
  const p=g.batter,h=g.hand,n=p.face,step=p.step,b=p.build;
  const struck=g.state==='recoil',ageHit=struck?g.t:0;
  const low=struck&&g.bodyHit.part==='leg',high=struck&&g.bodyHit.part==='arm';
  const flinch=pulse(ageHit,0,.115,.165,.54),brace=pulse(ageHit,.043,.234,.32,.74);
  const retreat=pulse(ageHit,.059,.198,.227,.455),tuck=pulse(ageHit,.012,.15,.345,.745);
  const ready=g.state==='ready'||g.state==='charge',wind=g.state==='wind',flight=g.state==='pitch',impact=g.state==='impact',late=g.state==='receive'||g.state==='result'||struck;
  const clock=g.time,beat=clock*(3.18+.22*(n%6))+n*.68,load=wind?ramp(g.t/g.windTime,p.start,1):ready?0:1;
  const swing=g.swing>0,bunt=g.swing===3,power=g.swing===2;
  const follow=late?g.t+(g.state==='result'?.245:0):impact?g.t:0;
  const age=swing?((impact||late?g.plateTime:g.t)-g.swingT)/g.scale+follow:0;
  const dur=power?.134:.108;
  // The step that crossed the plate can overshoot by a fraction of
  // a tick. Anchor impact to the crossing, then finish at normal speed.
  const cut=swing?(impact?1+follow/dur:age/g.swingSpan):0;
  // Let a late bunt reach the plate sooner, without snapping the
  // barrel through the middle of its arc on a normal square-up.
  const square=bunt?sat(cut):0;
  const q=bunt?square*.72+E(square)*.28:ramp(cut,.04,1);
  const settle=swing?ramp(age,.396+.012*step,.944+.016*step):late?ramp(follow,.08,.49):0;
  const hitNow=swing?(impact?1:q)*(1-settle):0;
  const over=swing&&!bunt?ramp(cut,1,2.32)*(1-settle):0;
  const pitch=flight?g.t/g.p.t:late||impact?1:0;
  const stride=sat(ramp(pitch,[.41,.39,.31,.34,.42,.23][step],.86)+q)*(1-settle);
  const weight=load*(1-stride)*(1-settle);
  const aim=clamp(((g.side&&!swing?1:impact?g.p.h:swing?g.ah:g.h)-1)/.62,-1,1);
  const target=zone(impact?g.p.x:swing?g.ax:g.x,0,impact?g.p.h:swing?g.ah:g.h);
  const foot=g.feet,base=240-h*91,shift=g.side?0:foot.hip*h;
  const size=93*p.tall,rx=base+shift;
  const m=place(p,'bat',rx,228,size,h,155);
  const legKick=[.057,.104,.265,.084,.014,.136][step],style=p.stance;
  // A repeatable pre-pitch routine fades into the load without a pose cut.
  const free=ready?1:wind?1-ramp(g.t,0,.206):0;
  const phase=(clock+.052*(p.no%5))%(2.55+.09*(n%7));
  const act=free*pulse(phase,0,.38,.58,.99);
  const check=free*pulse(phase,.19,.433,.493,.83);
  const taps=free*(pulse(phase,0,.12,.14,.26)+pulse(phase,.32,.44,.49,.62));
  const bow=act*[.032,.12,.073,.092,.061,.012][step];
  const shake=-bow+.02*free*sin(beat*1.28);
  let rise=taps*[.078,.041,0,0,0,.089][step]+weight*(legKick+.024*(n%3));
  if(step===5&&wind)rise+=.087*pulse(g.t/g.windTime,.09,.25,.32,.48);
  const stance=.297+(step===3?.117:step===4?.083:.025)+(n%4)*.015;
  const front=-stance+.16*weight-.17*stride*(step===4?.09:1);
  const adjust=i=>g.side?0:(foot.at[i]-foot.hip)/size;
  const toe=i=>g.side||foot.moving!==i?0:foot.lift/size;
  const aft=.28+style*.03,press=power?.057:.05;
  const frontTilt=ramp(cut,.4,1.28)*(1-settle);
  // Pivot on the back cleats instead of lifting the whole shoe.
  const rearLift=.222*sin(.63*frontTilt)-.108*(1-cos(.63*frontTilt));
  const pelvis=V(.035+.051*hitNow+.06*aim+(bunt?.078*hitNow:0),.839-.048*style+.066*aim-.066*weight-press*hitNow+.041*over+.013*sin(beat)+shake,.097*weight-.138*stride-.1*hitNow+.033*sin(beat*.55));
  const turn=ramp(cut,.15,1.51)*(1-settle);
  const windBack=.39*weight+.18*load*(1-hitNow)*(1-settle);
  // Transfer weight to the back leg, turn the ribs away and draw
  // the front foot in. Both hands still share the solved handle.
  const fold=brace*(.87+p.stance*.07);
  pelvis.x-=.118*flinch+.069*fold;pelvis.y-=.048*flinch+.076*fold;
  pelvis.z+=.169*fold;
  const hip=1.48+.08*act-.21*weight+1.11*turn-.34*fold;
  const yaw=1.04+act*[.26,-.11,.12,-.22,.315,.088][step]-.074*style+.063*sin(beat)-windBack+(bunt?.77*hitNow:1.19*hitNow+1.27*over);
  const lean=.14+bow*1.45+.028*style-.065*aim+.087*weight+.065*hitNow-.13*over;
  const gaze=1.089-check*[.03,.17,.42,.16,.35,.28][step]+.041*cos(beat)+.27*weight-.142*pitch-.07*hitNow+1.39*over;
  trunk(m,pelvis,hip,yaw-(high?.84:.63)*flinch-.29*fold,lean-.19*flinch+.36*fold,.014+.17*hitNow-.14*over+.254*flinch+.094*fold,gaze-.68*flinch-.49*fold,.23*flinch+(low?.78:.46)*fold+check*[.041,.22,.39,.058,.282,.106][step]+.033+.09*weight+.123*pitch-.16*aim+.14*over,clock);
  if(struck)m.eyes.scale.y*=1-.93*pulse(ageHit,.008,.064,.18,.33);
  leg(m,0,V(adjust(0)-.22-.034*style,.113+toe(0)+rearLift,aft-.066*frontTilt),1.15+1.39*frontTilt,.63*frontTilt,1.09+1.32*frontTilt);
  leg(m,1,V(adjust(1)+.189+.021*style-.19*retreat,.113+toe(1)+rise+(low?.29:.105)*pulse(ageHit,.044,.198,.227,.47),front+.32*retreat),1.84+.39*stride-.51*brace,.15*weight+.34*brace,1.95-.57*weight+.32*turn);
  const wiggle=.5+.5*sin(beat*1.44+.31);
  const home=V(.216+.048*cos(beat)-.058*weight,1.195-.043*style+.054*weight+.057*wiggle+.048*aim,.35+.087*weight-.042*style);
  const grip=home.clone();
  const v=V(-.82-.06*style+.16*wiggle,.57-.114*wiggle+.126*weight,.26+.047*(n%4)).normalize();
  const lift=[.11,-.074,-.097,.139,-.136,.079][step];
  home.y+=lift*(1-load)+act*[.04,-.08,-.262,-.11,-.042,.112][step];
  home.x+=act*[.093,.201,.116,.039,.219,.071][step];
  home.z-=act*[.033,.151,.241,-.092,.23,-.026][step];
  grip.copy(home);
  const angles=[[-.412,.91,.13],[-.79,.59,.28],[-.31,.74,.65],[-.94,.21,.17],[-.63,.66,.31],[-.55,.73,.36]];
  const flourish=[[.06,.91,.46],[-.12,.86,-.56],[.54,.29,-.78],[-.51,.85,.11],[.65,.73,-.22],[-.906,.299,.346]];
  v.lerp(V(...angles[step]),(1-load)*.84).lerp(V(...flourish[step]),act).normalize();
  // Drop the barrel on low pitches instead of pulling the shoulders apart.
  const hitAngle=-.012+.56*aim;
  const toward=V(cos(hitAngle),sin(hitAngle),-.06).normalize();
  const pointHit=point(m,V(0,0,bunt?-.236:-.262),...target);
  const meet=pointHit.clone().addScaledVector(toward,-.622);
  if(bunt){
   // Square around the hands. A linear blend between opposing bat
   // directions can flip the barrel through the helmet in a single frame.
   grip.lerp(meet,hitNow);
   grip.x+=.118*sin(PI*hitNow);
   // Swing in a single plane through the space in front of the body.
   const arc=V(0,.68,.735).normalize();
   const start=Math.atan2(v.x,v.dot(arc)),end=Math.atan2(toward.x,toward.dot(arc));
   const angle=start+(end-start)*hitNow;
   const side=V(0,arc.z,-arc.y);
   const lift=(1-hitNow)*v.dot(side)+hitNow*toward.dot(side);
   const radius=Math.sqrt(max(0,1-lift*lift));
   v.copy(arc).multiplyScalar(radius*cos(angle)).addScaledVector(side,lift);
   v.x=radius*sin(angle)
  }else if(swing){
   const d=clamp(cut,0,2.48);
   const finishHeight=[.03,-.044,.064,.084,-.074,.006][step]+(power?.046:0);
   const coast=ramp(age,.24,.47);
   const hand=path(d,[[0,...home.toArray()],[.5,.437,1.112+.078*aim,.23],[1,...meet.toArray()],[1.48,.38,1.066+.13*aim,-.541],[1.91,.146,1.297+finishHeight,-.69],[2.48,-.19+.05*coast,1.406+finishHeight-.071*coast,-.69]]);
   const bat=path(d,[[0,...v.toArray()],[.48,.075,.372,.94],[.79,.771,.052+.23*aim,.616],[1,...toward.toArray()],[1.4,.49,.21,-.87],[1.82,-.62,.438,-.643],[2.48,-.774,.5+finishHeight-.16*coast,.33]]).normalize();
   // Recoil around the outside shoulder, then bring the handle down
   // in front of the chest before lifting the barrel back to ready.
   grip.copy(path(settle,[[0,...hand.toArray()],[.32,.266,1.092,-.574],[.64,.47,1.02,-.047],[1,...home.toArray()]]));
   v.copy(path(settle,[[0,...bat.toArray()],[.32,-.16,.93,-.36],[.64,.34,.888,.38],[1,...v.toArray()]])).normalize()
  }
  if(struck){
   grip.lerp(V(.19,1.08-.075*fold,.48),tuck);
   v.lerp(V(.07,.61,.79).normalize(),tuck).normalize()
  }
  // Solve one rigid handle for both hands. The knob and barrel never
  // detach, even when the top hand slides up for a bunt.
  const upper=.065+(bunt?.148*hitNow:0);
  const reach=m.arms.map(({j},i)=>link(V(.225*j*b,.371,.002),m.body).addScaledVector(v,i?.063:-upper));
  const offset=V(),near=V();
  for(let pass=0;pass<10;pass++){
   let moved=false;
   offset.subVectors(m.head.position,grip);
   near.copy(offset).addScaledVector(v,-clamp(offset.dot(v),-.182,.853));
   if(near.lengthSq()<.35**2){
    grip.addScaledVector(near,1-.351/max(.001,near.length()));moved=true
   }
   for(const center of reach){
    offset.subVectors(grip,center);
    if(offset.lengthSq()>.667**2){grip.copy(center).add(offset.setLength(.666));moved=true}
   }
   if(!moved)break
  }
  const knob=grip.clone().addScaledVector(v,-.063);
  const top=grip.clone().addScaledVector(v,upper);
  arm(m,0,top,V(-.13,-.41-.41*hitNow,1),.28,.14,0);
  arm(m,1,knob,V(.09,-.94,-.62),.28,.14,0);
  for(const {h} of m.arms)h.quaternion.setFromUnitVectors(Y,v);
  m.bat.position.copy(grip);m.bat.quaternion.setFromUnitVectors(Y,v);
  return {m,grip:at(m,grip),end:at(m,grip.clone().addScaledVector(v,.842)),swing,cut,power,over}
 }
 function pitchPose(g){
  const p=g.pitcher,n=p.face,clock=g.time,form=g.pitchStyle==='퀵모션'&&g.side?2:p.motionType;
  const wind=g.state==='wind',ready=g.state==='ready'||g.state==='charge',released=!wind&&!ready;
  const after=released?(g.state==='pitch'?g.t/g.scale:g.p?.t/g.scale+(g.state==='result'?.245:0)+g.t)||0:0;
  const w=wind?g.t/g.windTime:released?1:0;
  const t=w+min(after,.72);
  const size=42.7*p.tall,dir=p.throwHand||1,m=place(p,'pitch',240,108,size,dir,-60);
  const beat=clock*(2.42+(n%5)*.26)+n;
  const check=ready?pulse(g.t%2.73,.14,.46,.75,1.09):0;
  const lead=wind?ramp(w,0,.14):ready?0:1;
  const load=pulse(t,[.13,.07,.22][form],.44,.49,.83);
  const plant=ramp(t,.465,.894)*(1-ramp(t,1.38,1.72));
  const throwQ=ramp(t,.72,1.12),finish=ramp(t,1,1.31),recover=ramp(t,1.32,1.72);
  const toss=g.returnPitch?pulse(g.t,.37,.81,.85,1.025):0;
  const settle=t=>t*(1-recover);
  const knee=[.415,.641,.225][form]*load;
  const drive=settle(ramp(t,.56,1.085)),sway=.016*sin(beat);
  const hip=V(-.186*load+.093*drive+sway,.894+.025*load-.139*plant+.012*cos(beat),.449*plant-.153*load);
  const yaw=settle(1.17*load+.908*plant-1.684*throwQ-.42*finish);
  trunk(m,hip,settle(.89*load+.46*plant-1.02*ramp(t,.59,.98)),yaw,.071+settle(.673*ramp(t,.87,1.25))-.16*load,settle(-.18*plant+.249*finish),check*(g.loaded[0]?-.68:.29)+.103*load,.018+.243*check+settle(.256*finish),clock);
  const kick=pulse(t,1.01,1.24,1.3,1.63);
  leg(m,0,V(-.19+.14*kick,.113+.483*kick,-.235-.128*plant+.387*kick),-.57+.76*plant,.915*kick,-.294+.99*kick);
  leg(m,1,V(.203-.43*load+.013*plant,.113+knee,.047+.711*plant-.295*load),.28+.492*load,.36*load,1.49*load+.25);
  const set=1.126+.055*form+.032*sin(beat)-.15*check;
  const high=form===0?.467:form===1?.28:.101;
  const start=V(.03,set,.391);
  const palm=path(t,[[0,...start.toArray()],[.26,-.02,1.23+high,.28],[.445,-.09,1.28,.21],[.63,.207,1.19,.584],[.81,.195,1.257,.911],[1,.246,1.071,.668],[1.25,.203,.916,.447],[1.72,.014,1.18,.425]]);
  const hand=path(t,[[0,-.062,set,.29],[.26,-.127,1.22+high,.221],[.445,-.174,1.28,.17],[.602,-.329,.863,-.376],[.747,-.581,1.126,-.421],[.849,-.597,1.549,-.235],[.945,-.425,1.871,.342],[1,-.226,1.608,.74],[1.109,.157,1.068,1.307],[1.285,.368,.652,1.035],[1.72,-.211,1.006,.233]]);
  if(toss)palm.lerp(V(.14,1.365,.47),toss);
  const close=g.returnPitch?pulse(g.t,.85,.925,.96,1.03):0;
  m.arms[1].h.scale.set(1-.19*close,1-.065*close,1+.11*close);
  if(g.returnPitch){
   palm.y-=.068*close;
   const setAgain=ramp(g.t,.855,1.025);
   hand.lerp(V(-.062,set,.29),setAgain);palm.lerp(start,setAgain)
  }
  arm(m,0,hand,V(-1,-.69+1.75*pulse(t,.54,.82,1,1.16),-.56),-.24,.05,.18);
  arm(m,1,palm,V(.92,-.98,-.3),.10,.11,.19-.7*plant);
  m.orb.position.copy(hand).add(V(-.025,.028,.061));m.orb.visible=wind&&w>.458;
  return {m,palm:at(m,palm),release:at(m,V(-.251,1.636,.801))}
 }
 function catcherPose(g,zone){
  const p=g.f[1].player,m=place(p,'catch',240,309,92,1,313);
  const t=g.time,rec=g.state==='receive'||g.state==='result'&&g.received;
  const back=g.returnPitch,after=back?g.t:0;
  const wear=rec?g.state==='receive'?g.t:g.t+g.motion:0;
  const pointOfCatch=g.mittPoint;
  const impact=g.state==='impact'||g.state==='recoil',flight=g.state==='pitch'?g.t/g.p.t:0;
  const hold=impact?1-ramp(g.t,0,.144):1;
  // A small preshift during flight keeps the mask clear of the strike zone.
  // Blend from the plate to the incoming trajectory without snapping on a hit.
  const estimate=g.p?zone(g.p.x,0,g.p.h):[240,157];
  estimate[1]+=21;
  const dest=pointOfCatch?zone(pointOfCatch.x,pointOfCatch.y,pointOfCatch.h):estimate;
  const aim=rec?1:impact?hold:ramp(flight,.55,.98);
  const approach=rec?sat((g.mittPoint.startY-g.ball.y)/(g.mittPoint.startY-g.mittPoint.y)):0;
  if(rec){
   const read=ramp(approach,0,.68);
   for(let i=0;i<2;i++)dest[i]=estimate[i]+(dest[i]-estimate[i])*read
  }
  const lead=impact?hold:ramp(flight,.74,1);
  const reach=rec?.29+.71*ramp(approach,0,.94):.29*lead;
  const give=g.received?ramp(wear-g.mittTime,0,.128):0;
  const transfer=ramp(after,.008,.19),turn=ramp(after,.216,.338);
  const fire=ramp(after,.307,.46),follow=ramp(after,.411,.6),reset=ramp(after,.64,1.015);
  const miss=g.spill?ramp(wear-g.mittTime,0,.114):0;
  const shift=clamp((dest[0]-240)/92,-.68,.68);
  // Read the location before the ball crosses the plate. Set the outer
  // foot first, then push through the knees for a letter-high pitch.
  const lateral=clamp(dest[0]+35-240,-39,92);
  const slide=lateral*aim*(1-transfer);
  const step=ramp(abs(lateral),14,58);
  const shuffle=slide*step*.78;
  m.root.position.x+=shuffle;
  const height=clamp((309-dest[1])/92-.875,.31,1.16);
  const elevate=rec?.48+.52*ramp(approach,0,.91):.48*(impact?hold:ramp(flight,.62,1));
  const ready=.263+.016*cos(t*(3.33+.047*(p.face%6)));
  const receiveY=ready+(height-ready)*elevate-.07*give;
  const hipY=receiveY+(.746-receiveY)*transfer+.093*turn-.095*follow;
  const pelvis=V((slide-shuffle)/92+.022*sin(t*2.5),hipY+(ready-hipY)*reset,.057);
  const yaw=PI-.56*turn+.86*fire-.30*reset;
  const lean=.365-.266*elevate+.28*follow+.107*miss;
  trunk(m,pelvis,PI-.28*turn+.43*fire-.15*reset,yaw,lean+(.365-lean)*reset,.106*shift*aim*(1-transfer),PI+.258*shift*aim*(1-transfer),.04+.04*sin(t*2)+.47*miss+.115*follow-.115*reset,t);
  for(let j of [-1,1]){
   const foot=-j* Math.sign(lateral),plant=foot>0?ramp(aim,0,.66):ramp(aim,.35,1);
   const recover=foot<0?ramp(transfer,0,.69):ramp(transfer,.31,1);
   const wide=.373-.17*ramp(pelvis.y,.32,.9);
   const dx=(lateral*step*.78*plant*(1-recover)-shuffle)/92;
   const lift=step*(sin(plant*PI)+sin(recover*PI))*.084+max(0,pelvis.y-.904);
   leg(m,Number(j>0),V(-j*wide+dx,.114+lift,-.107),PI-j*.68,0,PI-j*.74)
  }
  const target=point(m,V(0,0,-.259),dest[0],dest[1]+give*9);
  target.x-=Math.sign(g.ball?.x||1)*.19*miss;
  const idle=V(-.364,.98+.04*sin(t*4),-.403);
  const pocket=V(-.074,1.169,-.365);
  const mitt=idle.clone().lerp(target,reach).lerp(pocket,transfer).lerp(V(-.336,1.056,-.413),turn).lerp(idle,reset);
  const rest=V(.178,.622,.093);
  const hand=rest.clone().lerp(pocket,transfer);
  // The throwing hand and mitt meet before the ball changes hands.
  const release=V(.392,1.543,-.414),seam=V(.026,.05,.047);
  if(after>.216)hand.copy(path(after,[[.216,...pocket.toArray()],[.309,.529,1.424,.08],[.41,...release.toArray()],[.555,.061,.974,-.49],[.79,...rest.toArray()]]));
  const squeeze=g.received&&!g.spill?ramp(wear-g.mittTime,0,.065)*(1-turn):0;
  m.arms[1].h.scale.set(1-.24*squeeze,1-.08*squeeze,1+.12*squeeze);
  arm(m,1,mitt,V(-1,-.7,.119),-.19-.48*give+.47*transfer,PI+.27*transfer,.12-.18*reach);
  arm(m,0,hand,V(1,-.6+1.2*pulse(after,.226,.333,.407,.47),.28),0,PI,0);
  if(back&&after>=.216&&after<.41){m.orb.position.copy(hand).add(seam);m.orb.visible=true}
  return {m,palm:at(m,mitt),from:at(m,release.add(seam)),after}
 }
 // A stride cycle is measured in metres. The plant phase travels back
 // under the hip, the recovery foot folds up, then swings past the knee.
 function pace(m,d){
  return (d/(3.35*m.p.tall+.004*(m.p.speed-70))+.117*m.p.face)*TAU
 }
 function stride(m,i,q){
  const j=i?1:-1,theta=q+i*PI;
  const lift=max(0,-cos(theta)),reach=-sin(theta);
  leg(m,i,V(j*.125,.113+lift*(.296-.121*reach),reach*.406-.074),.076*j,.89*lift-.25*reach);
  return V(.297*j,1.024-.219*reach,.21-.443*reach)
 }
 function runner(g,p,x,y,size,angle,distance,amount,slide=0,back=false,bank=0){
  const m=place(p,'run',x,y,size,1,2*y-251,true);
  m.root.rotation.set(.363,angle,0);
  const q=pace(m,distance),beat=g.time*(3.19+p.face%5*.19)+p.face;
  const strideQ=amount*(1-slide),swing=sin(q)*strideQ;
  // Root is the measured lead foot (or fingertips for a return dive).
  const reach=back?1.32:.881;
  const hip=V(.032*cos(beat)*(1-amount),.761+.062*strideQ-.055*cos(2*q)*strideQ+.031*sin(beat)*(1-amount),0);
  hip.lerp(V(0,.202,-reach),slide);
  trunk(m,hip,.246*swing,-.41*swing+.164*bank,.334+(back?1.061:-1.27)*slide,.062*swing-.198*bank,(1-amount)*.59*sin(beat*.66)-.066*swing+.41*bank,.115+(back?.775:-.287)*slide,g.time);
  for(let i=0;i<2;i++){
   const j=i?1:-1,hand=stride(m,i,q),foot=m.legs[i].f;
   const normal=V(j*.275,.113,j*.119).lerp(foot.position,amount);
   const goal=back?V(j*.19,.18,-reach-.765):V(j*.163,.134,i?-.155:-.647);
   const roll=foot.rotation.x*amount;
   leg(m,i,normal.lerp(goal,slide),.235*j*(1-slide),roll*(1-slide)+(back?1.25:-1.21)*slide,j*.24);
   const palm=V(.32*j,.7+.051*j*sin(beat),.398).lerp(hand,amount);
   palm.lerp(back?V(.191*j,.09,-.018-.105*i):V(.523*j,.312+i*.174,-1.36),slide);
   arm(m,i,palm,V(j*.43,-1,-.79),-.39,.13*j)
  }
 }
 function defend(g,a,x,y,size,before,out){
  const p=a.player,m=place(p,a.i===1?'catch':'field',x,y,size,1,before?y-208:y*2-252,true);
  const s=g.pass,t=g.fieldTime+(g.state==='result'?g.t:0),b=g.ball;
  const chases=!before&&a===g.active&&!g.pick&&!g.caught;
  const owns=!before&&a===g.pick,throwing=owns&&s?.thrower===a&&(!s.returning||t<s.at+.55);
  const tee=throwing?t-s.at:-5,age=owns?t-g.take:0;
  const receiving=!before&&a===g.receiver&&g.receiving;
  const taking=!before&&s?.released&&a===g.expectedGlove;
  const inbound=receiving&&!g.carry||taking;
  // Set up facing the lane. Wait for the runner before sweeping down
  // even if the ball beat the slide by several strides.
  const ready=receiving&&g.tagRunner?ramp(g.tagAge+(g.state==='result'?g.t:0),0,g.tagDelay):0;
  const tag=ready?min(ready,ramp(Math.abs(g.playBase-g.tagRunner.pos)*27.43,2.45,.78)):0;
  const bend=throwing?pulse(tee,-.245,-.104,-.086,.05):0,follow=throwing?pulse(tee,-.096,.112,.21,.554):0;
  const gap=chases?Math.hypot(b.x-a.x,b.y-a.y):Infinity;
  const aerial=chases&&b.h>1.08&&b.vh<0;
  const pickup=chases?ramp(gap,aerial?8:3.64,.91)*ramp(b.h,6,2.1):0;
  // A pivot starts in the incoming catch, not a second ground-ball scoop.
  const pivot=owns&&g.pivot?.fielder===a&&g.pivot.at===g.take;
  const gatherEnd=throwing?min(g.dove?.38:.176,max(.038,s.at-g.take-.205)):g.dove?.38:.176;
  const gathered=owns&&!pivot?1-ramp(age,.012,gatherEnd):0;
  const recoil=pivot&&!g.pivot.carry?1-ramp(age,.006,gatherEnd):0;
  const high=chases?ramp(b.h,.36,1.57):owns?ramp(g.takeSpot?.h||0,.36,1.57):0;
  const grab=max(pickup,gathered),low=grab*(1-high);
  const stretch=receiving&&g.carry?tag:inbound?(receiving?1:ramp(t-s.at-s.duration,-min(.36,s.duration),-.035)):recoil;
  const diving=before?0:max(pulse(.72-(a.dive||0),0,.216,.437,.72),g.dove?gathered:0);
  const carrying=owns&&g.carry?.holder===a;
  const plant=carrying?ramp(Math.hypot(a.x-Physics.bases[g.carry.base][0],a.y-Physics.bases[g.carry.base][1]),0,1.06):1;
  const running=before?0:(a.run?1-ramp(t-a.run,.024,.14):0)*(1-diving)*(1-stretch)*(1-grab)*plant;
  let aim=before||a.poseYaw==null?Math.atan2(-a.x,a.y):a.poseYaw;
  if(ready){
   const base=g.playBase,delta=g.picking||g.tagRunner.back?1:-1;
   const [u,v]=Physics.bases[clamp(base+delta,0,4)];
   const angle=Math.atan2(u-a.x,a.y-v)-aim;
   aim+=Math.atan2(sin(angle),cos(angle))*ready
  }
  m.root.rotation.set(before?.17:.343,aim,0);
  const beat=g.time*(2.46+.122*(p.no%9))+p.face*1.39;
  const q=pace(m,a.travel||0),swing=sin(q)*running;
  const status=before?(g.state==='ready'||g.state==='charge'?0:g.state==='wind'?ramp(g.t/g.windTime,.43+.05*(p.no%5),1):1):0;
  const scan=before?(1-status)*pulse((g.time+p.face*.493)%3.37,.2,.52,.76,1.13):0;
  const athletic=(out?.113:.184)+(p.face%4)*.027+.026*sin(beat)+.127*status;
  const intoPlay=max(grab,stretch,running,Number(owns),diving);
  const depth=athletic*(1-intoPlay)+.31*low+.226*tag+.163*stretch+.073*running+.067*follow;
  const hips=V(.076*sin(beat*.72)*(1-intoPlay),.896-depth-.055*cos(q*2)*running,.176*stretch+.167*follow).lerp(V(0,.222,-.046),diving);
  const lean=.127+athletic*(1-intoPlay)+.699*low+.396*tag+.205*stretch+.226*running+.047*bend+.396*follow-.29*high*grab;
  trunk(m,hips,.24*swing+.69*bend-.48*follow,-.409*swing+.973*bend-1.068*follow,lean*(1-diving)+1.393*diving,.045*sin(beat)+.156*stretch,scan*(a.x<0?.68:-.68),.082+.49*low-.486*grab*high+.415*tag+.39*diving,g.time);
  const hands=[],release=V(-.28,1.51,.57);
  const exchange=V(.023,1.145,.402);
  for(let i=0;i<2;i++){
   const j=i?1:-1,pump=stride(m,i,q),shoe=m.legs[i].f;
   const base=V(j*(.236+.425*depth),.113,j*(.071+.236*stretch+.289*follow));
   if(i===0&&stretch)base.lerp(V(-.049,.113,-.037),stretch);
   base.lerp(shoe.position,running).lerp(V(.13*j,.17+.188*i,-.79),diving);
   leg(m,i,base,.385*j*(1-running),shoe.rotation.x*running+diving*1.288,.53*j*(1-running));
   const hand=V(j*.226,.842-depth*1.48+j*.066*cos(beat),.464+.042*sin(beat));
   hand.lerp(pump,running).lerp(V(j*.083+.05,.163+.149*(1-i)+high*(1.37+.29*i),.764-.396*high),grab);
   if(owns){
    // Keep possession against the chest on a self-cover. Only the
    // free arm pumps while the glove moves with the upper body.
    hand.lerp(exchange,(1-gathered)*(carrying&&i?1:1-running));
    if(throwing){
     // Bring both hands together before the arm loads. Use the same
     // release point for the last held ball and the first flight sample.
     const h=i?path(tee,[[-.19,...exchange.toArray()],[-.106,.205,1.19,.56],[0,.237,.99,.409],[.24,.393,.74,.24]]):
      path(tee,[[-.19,...exchange.toArray()],[-.108,-.476,1.45,-.236],[-.05,-.413,1.77,.09],[0,...release.toArray()],[.108,.172,.896,.79],[.239,.398,.679,.42],[.568,-.279,.78,.31]]);
     hand.lerp(h,ramp(tee,-.204,-.19))
    }
   }
   if(stretch){
    hand.lerp(i?V(.192-.217*tag,1.017-.842*tag,.911-.24*tag):V(-.416,.773,.162),stretch)
   }
   hand.lerp(V(.191*j,.144+.068*i,i?1.235:.782),diving);
   arm(m,i,hand,V(.83*j,-1+(!i?bend*1.96:0),-.532),i?-.48+low*2.78+tag*2.64:.08,.134*j);
   hands.push(hand)
  }
  // The palm centre is inside the fist. Roll the ball onto the
  // fingertips as the hands separate and start the flight there.
  const fingers=V(-.042,.082,.046);
  release.add(fingers);
  if(throwing&&tee>=-.204&&!s.released){
   m.orb.position.copy(hands[0]).addScaledVector(fingers,ramp(tee,-.204,-.155));
   m.orb.visible=true
  }
  return {mitt:at(m,hands[1]),start:at(m,release),pickup,gap}
 }
 function preDefense(g,lead){
  for(let a of g.f)if(a&&a.i>1){
   const i=a.i,out=i>5;
   const x=240+(i===7?39:0)+a.x*(out?1.91:i===2?8.68:9.28);
   const y=out?54-(a.y-65)*.26:158-a.y*2.34-(i===2?5:0);
   defend(g,a,x,y,(out?11.4:17.46)*a.player.tall,true,out)
  }
  for(let i=0;i<3;i++)if(g.loaded[i]){
   const p=g.occupant(i+1),take=g.steal?.from===i+1||i===0&&g.steal?.trail;
   const d=g.steal?g.breakDistance(i+1):lead,k=sat(d/27.43);
   const x=[450,237,30][i]*(1-k)+[250,25,240][i]*k,y=[114,64,114][i]*(1-k)+[64,114,215][i]*k;
   runner(g,p,x,y,(i===1?13:16)*p.tall,[-1.88,-1.23,1.12][i],d,take?ramp(d-g.steal.lead,0,.45):ramp(g.lead-d,0,.29))
  }
 }
 // Project the current leg, never the eventual destination. The simulation
 // remains the sole owner of touches, outs and runs. All offsets below are
 // presentation only and depend on the replay clock, not render history.
 function route(g,r,t,after){
  const returning=!!(r.back||g.picking||r.slide?.back||r.appeal);
  const slide=r.slide&&!(g.flyLive&&r.slide.back)&&(returning||r.to===r.slide.base||r.out)?r.slide:null;
  const speed=r.spd||0,dir=returning?-1:1;
  const dead=r.outAt!=null||g.caught;
  const age=dead?max(0,t-(r.outAt??g.fieldTime)):0;
  const end=returning?r.start:r.deadBase??r.to;
  const gap=max(0,(end-r.pos)*dir*27.43);
  let pos=r.pos,amount=speed&&!r.waiting&&gap>.00001?1:0,exit=0;
  if(g.award)amount*=r.gait;
  if(dead){
   // Drift to a stop, then step out of the running lane. Do not remove
   // a retired runner while a second or third throw is still in progress.
   const brake=min(.86,2*gap/(speed||1)),dt=min(age,brake);
   if(brake>0)pos+=dir*speed*dt*(1-.5*dt/brake)/27.43;
   amount*=1-ramp(age,0,brake||.01);
   if(r.outAt!=null)exit=ramp(age,slide?1.36:.86,slide?2.64:2.14)
  }else if(!returning&&!slide&&speed&&(end===4||end===1&&!r.start&&g.playBase===1)){
   // A touch at third cannot start the run-through at home.
   const crossed=r.pos>=end&&r.tag===end&&r.touch!=null;
   const coast=clamp(crossed?t-r.touch:after-gap/speed,0,.85);
   const through=min(after*speed,gap)+speed*coast*(1-.5*coast/.85);
   pos+=through/27.43;
   if(through>0)amount=1-ramp(coast,.08,.85)
  }else if(!slide&&amount&&!returning&&end===Math.ceil(pos)){
   amount*=ramp(gap,0,1.55)
  }
  const bases=Physics.bases,j=clamp(Math.floor(pos),0,3);
  const [x0,y0]=bases[j],[x1,y1]=bases[j+1];
  let x=x0+(x1-x0)*(pos-j),y=y0+(y1-y0)*(pos-j);
  // Start in the actual batter's box and merge into the line over the
  // first strides. The catcher stays behind the plate until the toss.
  if(r.box){
   const side=r.box*(1-ramp(pos,0,.29));
   x+=side;y+=Math.abs(side)*.42
  }
  // Start turning the shoulders two metres before an intermediate bag.
  // At the bag the planted foot is still on the measured baseline.
  const corner=clamp(Math.round(pos),1,3);
  let leg=clamp(j,r.start,3),bank=0;
  if(slide)leg=clamp(slide.base-(slide.back?0:1),0,3);
  else if(!returning&&corner>r.start){
   leg=corner-1+(corner<end?ramp(pos,corner-.076,corner+.076):0);
   if(corner<end)bank=amount*pulse(pos,corner-.141,corner-.044,corner+.008,corner+.11)
  }
  const pivot=E(r.pivotPhase??(returning?1:0));
  let yaw=.75*PI+leg*.5*PI+pivot*PI;
  if(r.box)yaw-=Math.sign(r.box)*.51*(1-ramp(pos,0,.23));
  const side=sin(yaw)>0?1:-1;
  const angle=-side*.46*PI;
  x+=exit*2.42*sin(angle);y-=exit*2.42*cos(angle);
  yaw+=Math.atan2(sin(angle-yaw),cos(angle-yaw))*ramp(exit,0,.24);
  const walk=4*exit*(1-exit);
  const u=slide?ramp(t-slide.at,0,clamp(slide.length/(speed||6)*.68,.12,.30))*(dead?1-ramp(age,.73,1.35):1):0;
  return {x,y,yaw,bank,distance:pos*27.43+exit*2.42,amount:max(amount,.54*walk),u,slide}
 }
 function field(c,g,k,project,zoom,dust){
  begin(k);
  const layer={},s=g.pass,b=g.ball,after=g.state==='result'?g.t:0,t=g.fieldTime+after;
  const size=(y,p)=>clamp(17.87+(y-150)*.018,15.47,20.21)*zoom*p.tall;
  for(let a of g.f)if(a){
   const [x,y]=project(a.x,a.y),scale=size(y,a.player);
   if(x< -2*scale||x>480+2*scale||y< -scale||y>270+2.5*scale)continue;
   const pose=defend(g,a,x,y,scale,false,a.i>5);
   if(s?.thrower===a)layer.from=pose.start;
   if(g.pick===a)layer.held=pose.mitt;
   if(s?.released&&a===g.expectedGlove)layer.to=pose.mitt;
   if(!g.pick&&a===g.active&&pose.pickup>0){
    layer.near=pose.mitt;layer.weight=pose.pickup*ramp(pose.gap,2.6,.86)*ramp(b.h,3.2,1.96)
   }
  }
  for(const r of g.drawRunners){
   const p=r.player||(r.start?g.occupant(r.start):g.batter);
   const {x:wx,y:wy,yaw,bank,distance,amount,u,slide}=route(g,r,t,after);
   const [x,y]=project(wx,wy);
   runner(g,p,x,y,size(y,p),yaw,distance,amount,u,!!slide?.back,bank);
   if(slide||amount>.65){
    c.save();c.translate(x,y);c.scale(zoom*(slide?.67:.28),zoom*(slide?.66:.22));
    dust(0,0,slide?(t-slide.at)*1.55:distance*.57%1,-Math.sign(sin(yaw)));c.restore()
   }
  }
  for(let m of models.values())if(m.root.visible)shade(c,m);
  finish(c);
  return layer
 }
 function begin(quality){
  for(let m of models.values())m.root.visible=false;
  const k=quality||4;
  if(paint.width!==480*k)gl.setSize(480*k,270*k,false)
 }
 function shade(c,m){
  const root=m.root,s=abs(root.scale.x),x=root.position.x,y=270-root.position.y;
  const fall=(a,b,w,h,alpha)=>{
   c.save();c.translate(a,b);c.scale(w,h);
   const shadow=c.createRadialGradient(0,0,.08,0,0,1);
   shadow.addColorStop(0,'rgba(6,8,24,'+alpha+')');shadow.addColorStop(1,'rgba(6,9,25,0)');
   c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore()
  };
  fall(x+s*.085,y,.68*s,.164*s,.39);
  for(let l of m.legs){
   const foot=at(m,l.f.position);fall(foot[0],foot[1]+s*.1,.2*s,.059*s,.64*sat(1.3-l.f.position.y*2.6))
  }
 }
 function finish(c){
  gl.render(world,cam);c.drawImage(paint,0,0,480,270)
 }
 function plate(c,g,k,zone,ball,dust,stars,lead){
  begin(k);
  preDefense(g,lead);
  const a=pitchPose(g),b=hit(g,zone,c),r=catcherPose(g,zone);
  for(let m of models.values())if(m.root.visible)shade(c,m);
  finish(c);
  if(b.swing&&g.swing!==3&&b.over>0&&!g.hit&&b.power)stars(b.m.root.position.x,57,b.over);
  if(g.state==='pitch')dust(254,107,g.t/.24,1);
  if(g.state==='receive'&&(!g.received||g.spill)){
   ball(...zone(g.ball.x,g.ball.y,g.ball.h),6,g.time*19)
  }
  // Occlude the ball progressively as the two sides of the mitt close.
  // A deflection must stay visible until the field camera takes over.
  if(g.state==='receive'&&g.received&&!g.spill&&g.t-g.mittTime<.064){
   const [x,y]=r.palm,gap=7*(1-ramp(g.t-g.mittTime,0,.064));
   c.save();c.beginPath();c.rect(x-gap,y-7,2*gap,14);c.clip();
   ball(x,y,6,g.time*19);c.restore()
  }
  if(g.returnPitch&&r.after>=.41&&r.after<.85){
   const u=(r.after-.41)/.44;
   ball(r.from[0]*(1-u)+a.palm[0]*u,r.from[1]*(1-u)+a.palm[1]*u-33*sin(u*PI),5-u*2.5,g.time*15)
  }
  return {release:a.release,bat:b}
 }
 function title(c,k){
  begin(k);
  const demo=new Game(3,1,()=>{},[8,8],0,true);
  demo.line[0]=3;demo.time=demo.t=.42;
  const {m}=hit(demo,()=>[240,153],c);
  m.root.position.set(371,-8,0);m.root.scale.set(-128,128,128);m.root.rotation.set(.087,.38,0);
  shade(c,m);finish(c)
 }
 return {plate,field,title,ok:()=>!gl.getContext().isContextLost(),world,models,cam}
}

